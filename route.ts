import { placeOrder } from "@/lib/checkout";
import { getBaseUrl } from "@/lib/url";

export const dynamic = "force-dynamic";

/** Creates an order with status "pending_payment". No payment is ever processed here. */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  try {
    const result = await placeOrder(body, { ip, baseUrl: await getBaseUrl() });
    return Response.json(result, { status: result.ok ? 201 : 400 });
  } catch (e) {
    console.error("[orders] failed to place order", e);
    return Response.json({ ok: false, error: "Something went wrong while placing your order. Please try again." }, { status: 500 });
  }
}
