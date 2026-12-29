import { and, eq } from "drizzle-orm";
import { after } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { orderEvents, orderItems, orders, paymentMethods } from "@/db/schema";
import { notifyNewOrder } from "@/lib/notifications";
import { buildQuote, generateOrderNumber, generateToken, isUniqueViolation } from "@/lib/orders";
import { rateLimit } from "@/lib/rate-limit";
import type { PlaceOrderResult } from "@/lib/types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const checkoutSchema = z
  .object({
    customerName: z.string().trim().min(2, "Please enter your full name").max(120, "Name is too long"),
    email: z.string().trim().toLowerCase().max(200, "Email is too long").regex(EMAIL_RE, "Please enter a valid email address"),
    phone: z.string().trim().regex(/^[+()\-.\s\d]{7,30}$/, "Please enter a valid phone number"),
    country: z.string().trim().min(2, "Please select your country").max(60),
    state: z.string().trim().min(2, "Please enter your state or region").max(60),
    city: z.string().trim().min(2, "Please enter your city").max(80),
    address: z.string().trim().min(5, "Please enter your full street address").max(200),
    address2: z.string().trim().max(120).optional().default(""),
    postalCode: z.string().trim().min(3, "Please enter your ZIP / postal code").max(12),
    deliveryInstructions: z.string().trim().max(500, "500 characters maximum").optional().default(""),
    paymentMethod: z.string().trim().min(2, "Please choose a payment method").max(30),
    website: z.string().max(0).optional(), // honeypot — must stay empty
    items: z
      .array(
        z.object({
          productId: z.number().int().positive(),
          options: z.record(z.string().max(60), z.string().max(80)).optional().default({}),
          quantity: z.number().int().min(1).max(20),
        }),
      )
      .min(1, "Your cart is empty")
      .max(30),
  })
  .superRefine((d, ctx) => {
    if (d.country === "United States" && !/^\d{5}(-\d{4})?$/.test(d.postalCode)) {
      ctx.addIssue({ code: "custom", path: ["postalCode"], message: "Please enter a valid 5-digit ZIP code" });
    }
  });

export async function placeOrder(raw: unknown, ctx: { ip: string; baseUrl: string }): Promise<PlaceOrderResult> {
  if (!rateLimit(`order:${ctx.ip}`, 10, 15 * 60_000)) {
    return { ok: false, error: "Too many attempts from your network. Please wait a few minutes and try again." };
  }

  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    if (fieldErrors.website) return { ok: false, error: "We couldn't process your order." };
    if (fieldErrors.items) return { ok: false, error: "Your cart is empty or contains invalid items." };
    return { ok: false, error: "Please check the highlighted fields.", fieldErrors };
  }
  const data = parsed.data;

  const [method] = await db
    .select()
    .from(paymentMethods)
    .where(and(eq(paymentMethods.code, data.paymentMethod), eq(paymentMethods.enabled, true)))
    .limit(1);
  if (!method) {
    const msg = "Please choose an available payment method.";
    return { ok: false, error: msg, fieldErrors: { paymentMethod: msg } };
  }

  const quote = await buildQuote(data.items);
  const bad = quote.lines.find((l) => !l.ok);
  if (bad) return { ok: false, error: `"${bad.name}": ${bad.issue ?? "unavailable"}. Please update your cart.` };
  if (quote.subtotalCents <= 0) return { ok: false, error: "Your cart is empty." };

  const token = generateToken();
  let created: { id: number; orderNumber: string } | null = null;

  for (let attempt = 0; attempt < 5 && !created; attempt++) {
    const orderNumber = generateOrderNumber();
    try {
      created = await db.transaction(async (tx) => {
        const [o] = await tx
          .insert(orders)
          .values({
            orderNumber,
            accessToken: token,
            status: "pending_payment",
            customerName: data.customerName,
            email: data.email,
            phone: data.phone,
            country: data.country,
            state: data.state,
            city: data.city,
            address: data.address,
            address2: data.address2 || null,
            postalCode: data.postalCode.toUpperCase(),
            deliveryInstructions: data.deliveryInstructions || null,
            paymentMethod: method.code,
            paymentMethodName: method.name,
            subtotalCents: quote.subtotalCents,
            shippingCents: quote.shippingCents,
            totalCents: quote.totalCents,
          })
          .returning({ id: orders.id, orderNumber: orders.orderNumber });

        await tx.insert(orderItems).values(
          quote.lines.map((l) => ({
            orderId: o.id,
            productId: l.productId,
            productName: l.name,
            productSlug: l.slug,
            image: l.image,
            options: l.options,
            unitPriceCents: l.unitPriceCents,
            quantity: l.quantity,
            lineTotalCents: l.lineTotalCents,
            aliexpressUrl: l.aliexpressUrl,
            supplierCostCents: l.supplierCostCents,
          })),
        );

        await tx.insert(orderEvents).values({
          orderId: o.id,
          type: "created",
          toStatus: "pending_payment",
          message: "Commande passée par le client — en attente de paiement",
          visibleToCustomer: true,
          actor: "client",
        });
        return o;
      });
    } catch (e) {
      if (isUniqueViolation(e)) continue;
      throw e;
    }
  }

  if (!created) return { ok: false, error: "We couldn't create your order. Please try again." };

  const orderId = created.id;
  after(async () => {
    try {
      await notifyNewOrder(orderId, ctx.baseUrl);
    } catch (e) {
      console.error("[orders] notification failed", e);
    }
  });

  return { ok: true, orderNumber: created.orderNumber, token };
}
