import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { orderEvents, orderItems, orders, paymentMethods, storeSettings } from "@/db/schema";
import { sendEmail, type SendResult } from "@/lib/email";
import * as T from "@/lib/email-templates";

export type CustomerNotice = "payment_instructions" | "payment_confirmed" | "shipped" | "tracking" | "delivered";

const LABELS: Record<CustomerNotice | "order_received", string> = {
  order_received: "Commande reçue",
  payment_instructions: "Instructions de paiement",
  payment_confirmed: "Paiement confirmé",
  shipped: "Commande expédiée",
  tracking: "Numéro de suivi disponible",
  delivered: "Commande livrée",
};

async function loadContext(orderId: number, baseUrl: string): Promise<T.EmailCtx | null> {
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order) return null;
  const [items, methodRows, settingsRows] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, orderId)).orderBy(asc(orderItems.id)),
    db.select().from(paymentMethods).where(eq(paymentMethods.code, order.paymentMethod)).limit(1),
    db.select().from(storeSettings).where(eq(storeSettings.id, 1)).limit(1),
  ]);
  const settings = settingsRows[0];
  if (!settings) return null;
  return {
    order,
    items,
    method: methodRows[0] ?? null,
    settings,
    orderUrl: `${baseUrl}/order/${encodeURIComponent(order.orderNumber)}?token=${order.accessToken}`,
  };
}

async function logEvent(orderId: number, message: string) {
  try {
    await db.insert(orderEvents).values({ orderId, type: "email", message, actor: "system" });
  } catch (e) {
    console.error("[notifications] failed to log event", e);
  }
}

const statusText = (r: SendResult) =>
  r.ok ? "envoyé" : r.status === "not_configured" ? "non envoyé (SMTP non configuré)" : `échec d'envoi (${r.error ?? "erreur"})`;

export function describeSend(r: SendResult) {
  return r.ok ? "e-mail envoyé au client" : r.status === "not_configured" ? "e-mail non envoyé : SMTP non configuré" : "échec de l'envoi de l'e-mail";
}

/** New order: notification to the administrator + confirmation to the customer. */
export async function notifyNewOrder(orderId: number, baseUrl: string) {
  const c = await loadContext(orderId, baseUrl);
  if (!c) return;
  const adminTpl = T.adminNewOrder({ ...c, adminUrl: `${baseUrl}/admin/orders/${orderId}` });
  const ra = await sendEmail({
    to: c.settings.adminNotificationEmail,
    subject: adminTpl.subject,
    html: adminTpl.html,
    template: "admin_new_order",
    orderId,
    replyTo: c.order.email,
  });
  await logEvent(orderId, `E-mail administrateur « Nouvelle commande » ${statusText(ra)} (${c.settings.adminNotificationEmail})`);

  const tpl = T.customerOrderReceived(c);
  const rc = await sendEmail({ to: c.order.email, subject: tpl.subject, html: tpl.html, template: "order_received", orderId, replyTo: c.settings.supportEmail });
  await logEvent(orderId, `E-mail client « ${LABELS.order_received} » ${statusText(rc)}`);
}

/** Customer notifications — only triggered right after the matching admin action. */
export async function notifyCustomer(kind: CustomerNotice, orderId: number, baseUrl: string): Promise<SendResult> {
  const c = await loadContext(orderId, baseUrl);
  if (!c) return { ok: false, status: "failed", error: "Commande introuvable" };
  const tpl =
    kind === "payment_instructions"
      ? T.paymentInstructions(c)
      : kind === "payment_confirmed"
        ? T.paymentConfirmed(c)
        : kind === "shipped"
          ? T.shipped(c)
          : kind === "tracking"
            ? T.trackingAvailable(c)
            : T.delivered(c);
  const r = await sendEmail({ to: c.order.email, subject: tpl.subject, html: tpl.html, template: kind, orderId, replyTo: c.settings.supportEmail });
  await logEvent(orderId, `E-mail client « ${LABELS[kind]} » ${statusText(r)}`);
  return r;
}

export async function notifyAdminPaymentReported(orderId: number, baseUrl: string) {
  const c = await loadContext(orderId, baseUrl);
  if (!c) return;
  const tpl = T.adminPaymentReported({ ...c, adminUrl: `${baseUrl}/admin/orders/${orderId}` });
  const r = await sendEmail({
    to: c.settings.adminNotificationEmail,
    subject: tpl.subject,
    html: tpl.html,
    template: "admin_payment_reported",
    orderId,
    replyTo: c.order.email,
  });
  await logEvent(orderId, `E-mail administrateur « Paiement déclaré » ${statusText(r)}`);
}
