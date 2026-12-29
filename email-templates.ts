import type { orderItems, orders, paymentMethods, storeSettings } from "@/db/schema";
import { firstName, formatDate, formatMoney, optionsLabel, trackingHref } from "@/lib/utils";

type Order = typeof orders.$inferSelect;
type Item = typeof orderItems.$inferSelect;
type Method = typeof paymentMethods.$inferSelect;
type Settings = typeof storeSettings.$inferSelect;

export type EmailCtx = { order: Order; items: Item[]; method: Method | null; settings: Settings; orderUrl: string };
export type EmailOut = { subject: string; html: string };

const NAVY = "#0b1f3a";
const CORAL = "#ff6b4a";

export const esc = (v: unknown) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
const nl2br = (v: string) => esc(v).replace(/\n/g, "<br/>");
const p = (html: string) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#1f2a44">${html}</p>`;
const h2 = (t: string) =>
  `<h2 style="margin:26px 0 10px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#64748b">${esc(t)}</h2>`;

function button(href: string, label: string) {
  return `<a href="${esc(href)}" style="display:inline-block;background:${CORAL};color:#ffffff;text-decoration:none;font-weight:700;padding:13px 24px;border-radius:999px;font-size:14px">${esc(label)}</a>`;
}

function box(inner: string, tone: "info" | "warn" | "ok" = "info") {
  const c =
    tone === "warn" ? ["#fff7ed", "#9a3412", "#fed7aa"] : tone === "ok" ? ["#ecfdf5", "#065f46", "#a7f3d0"] : ["#f1f5f9", NAVY, "#e2e8f0"];
  return `<div style="background:${c[0]};color:${c[1]};border:1px solid ${c[2]};border-radius:14px;padding:16px 18px;margin:16px 0;font-size:14px;line-height:1.65">${inner}</div>`;
}

function layout(o: { title: string; preheader: string; body: string; settings: Settings; lang?: "en" | "fr" }) {
  const fr = o.lang === "fr";
  return `<!doctype html>
<html lang="${fr ? "fr" : "en"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(o.title)}</title></head>
<body style="margin:0;padding:0;background:#f7f3ee;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${NAVY}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(o.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f3ee;padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;background:#ffffff;border-radius:18px;overflow:hidden">
<tr><td style="background:${NAVY};padding:22px 30px">
<div style="font-size:26px;font-weight:800;letter-spacing:-.5px;color:#ffffff">My<span style="color:${CORAL}">Oder</span></div>
<div style="font-size:12px;color:#c6d0de;margin-top:2px">Your Shopping, Your Way.</div>
</td></tr>
<tr><td style="padding:30px">
<h1 style="margin:0 0 18px;font-size:22px;line-height:1.3;color:${NAVY}">${esc(o.title)}</h1>
${o.body}
</td></tr>
<tr><td style="background:#f8fafc;padding:20px 30px;font-size:12px;line-height:1.7;color:#64748b">
${fr ? "Notification interne MyOder — tableau de bord administrateur." : `Questions? Contact us at <a href="mailto:${esc(o.settings.supportEmail)}" style="color:${NAVY}">${esc(o.settings.supportEmail)}</a> and include your order number.`}<br/>
© ${new Date().getFullYear()} MyOder — Your Shopping, Your Way.
</td></tr></table>
</td></tr></table></body></html>`;
}

function addressHtml(o: Order) {
  return [
    esc(o.customerName),
    esc(o.address),
    o.address2 ? esc(o.address2) : "",
    `${esc(o.city)}, ${esc(o.state)} ${esc(o.postalCode)}`,
    esc(o.country),
  ]
    .filter(Boolean)
    .join("<br/>");
}

function itemsTable(items: Item[], o: Order, lang: "en" | "fr" = "en") {
  const L =
    lang === "fr"
      ? { product: "Produit", qty: "Qté", unit: "Prix unitaire", total: "Total", subtotal: "Sous-total", shipping: "Frais de livraison", grand: "Montant total", free: "Gratuite" }
      : { product: "Item", qty: "Qty", unit: "Unit price", total: "Total", subtotal: "Subtotal", shipping: "Shipping", grand: "Total", free: "Free" };
  const th = (align: string) =>
    `style="text-align:${align};padding:8px 6px;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#64748b;border-bottom:2px solid #e2e8f0"`;
  const td = (align: string) => `style="text-align:${align};padding:10px 6px;border-bottom:1px solid #eef2f7;font-size:14px;vertical-align:top"`;
  const rows = items
    .map((i) => {
      const opt = optionsLabel(i.options);
      return `<tr><td ${td("left")}><div style="font-weight:600">${esc(i.productName)}</div>${opt ? `<div style="font-size:12px;color:#64748b">${esc(opt)}</div>` : ""}</td><td ${td("center")}>${i.quantity}</td><td ${td("right")}>${formatMoney(i.unitPriceCents)}</td><td ${td("right")}><b>${formatMoney(i.lineTotalCents)}</b></td></tr>`;
    })
    .join("");
  const sum = (label: string, value: string, strong = false) =>
    `<tr><td colspan="3" style="text-align:right;padding:6px;font-size:${strong ? 16 : 14}px;${strong ? "font-weight:800" : "color:#475569"}">${label}</td><td style="text-align:right;padding:6px;font-size:${strong ? 16 : 14}px;${strong ? "font-weight:800" : ""}">${value}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">
<tr><th ${th("left")}>${L.product}</th><th ${th("center")}>${L.qty}</th><th ${th("right")}>${L.unit}</th><th ${th("right")}>${L.total}</th></tr>
${rows}
${sum(L.subtotal, formatMoney(o.subtotalCents))}
${sum(L.shipping, o.shippingCents === 0 ? L.free : formatMoney(o.shippingCents))}
${sum(L.grand, formatMoney(o.totalCents), true)}
</table>`;
}

const securityNote = () =>
  `<p style="margin:18px 0 0;font-size:12px;line-height:1.6;color:#64748b">🔒 For your security, MyOder will <b>never</b> ask for your card number, CVV/security code, PIN or online banking credentials by email, phone or chat. Never share them with anyone.</p>`;

function paymentBlock({ order, method }: EmailCtx) {
  const amount = formatMoney(order.totalCents);
  if (!method) return box(`We'll email you payment instructions shortly.`);
  if (method.kind === "crypto") {
    if (!method.walletAddress) {
      return box(`<b>Payment method: ${esc(method.name)}</b><br/>We'll email you the wallet address and network for your payment of <b>${amount}</b> shortly.`);
    }
    return box(
      `<b>How to pay with ${esc(method.name)}</b><br/>
Amount due: <b>${amount}</b> (equivalent in ${esc(method.name)})<br/>
Network: <b>${esc(method.network ?? "")}</b><br/>
Wallet address:<br/><span style="display:inline-block;margin:6px 0;padding:8px 10px;background:#ffffff;border-radius:8px;font-family:Menlo,Consolas,monospace;font-size:13px;word-break:break-all">${esc(method.walletAddress)}</span><br/>
Reference: <b>${esc(order.orderNumber)}</b>
${method.instructions ? `<br/><br/>${nl2br(method.instructions)}` : ""}
<br/><br/><span style="color:#9a3412">⚠ Only send ${esc(method.name)} on the <b>${esc(method.network ?? "")}</b> network. Funds sent on another network cannot be recovered.</span>`,
    );
  }
  const link = order.paymentLink || method.paymentLink;
  return box(
    `<b>Payment method: ${esc(method.name)}</b><br/>` +
      (link
        ? `Pay <b>${amount}</b> securely on our payment partner's page:<br/><br/>${button(link, `Pay ${amount} securely`)}`
        : `We'll email you a <b>secure payment link</b> for <b>${amount}</b> shortly (usually within a few hours).`) +
      (method.instructions ? `<br/><br/>${nl2br(method.instructions)}` : ""),
  );
}

function trackingBlock(o: Order) {
  if (!o.trackingNumber) return "";
  const href = trackingHref(o);
  return box(
    `<b>Tracking information</b><br/>Carrier: ${esc(o.carrier || "—")}<br/>Tracking number: <b>${esc(o.trackingNumber)}</b>${href ? `<br/><br/>${button(href, "Track my package")}` : ""}`,
  );
}

/* --------------------------------- Customer -------------------------------- */

export function customerOrderReceived(c: EmailCtx): EmailOut {
  const { order } = c;
  const body = [
    p(`Hi ${esc(firstName(order.customerName))},`),
    p(`Thank you for shopping with <b>MyOder</b>! We've received your order <b>${esc(order.orderNumber)}</b>.`),
    box(
      `<b>Status: Awaiting payment</b><br/>No payment has been taken yet. Please follow the payment instructions below. Your order will be processed as soon as our team has <b>manually verified</b> that your payment was received.`,
      "warn",
    ),
    paymentBlock(c),
    p(`Already paid? You can submit your transaction reference on your order page to help us verify it faster.`),
    h2("Order summary"),
    itemsTable(c.items, order, "en"),
    h2("Shipping address"),
    `<div style="font-size:14px;line-height:1.6">${addressHtml(order)}</div>`,
    `<div style="margin:26px 0 6px">${button(c.orderUrl, "View my order")}</div>`,
    securityNote(),
  ].join("");
  return {
    subject: `Order ${order.orderNumber} received — awaiting payment`,
    html: layout({ title: "We've received your order!", preheader: `Order ${order.orderNumber} — awaiting payment`, body, settings: c.settings }),
  };
}

export function paymentInstructions(c: EmailCtx): EmailOut {
  const { order } = c;
  const body = [
    p(`Hi ${esc(firstName(order.customerName))},`),
    p(`Here are the instructions to complete the payment of <b>${formatMoney(order.totalCents)}</b> for your order <b>${esc(order.orderNumber)}</b>.`),
    paymentBlock(c),
    p(`Once our team has verified that the funds were received, we'll confirm your payment by email and start preparing your order.`),
    `<div style="margin:22px 0 6px">${button(c.orderUrl, "View my order")}</div>`,
    securityNote(),
  ].join("");
  return {
    subject: `Payment instructions for order ${order.orderNumber}`,
    html: layout({ title: "Your payment instructions", preheader: `Complete the payment for order ${order.orderNumber}`, body, settings: c.settings }),
  };
}

export function paymentConfirmed(c: EmailCtx): EmailOut {
  const { order } = c;
  const body = [
    p(`Hi ${esc(firstName(order.customerName))},`),
    box(`<b>Great news — your payment has been verified.</b><br/>We received <b>${formatMoney(order.amountReceivedCents ?? order.totalCents)}</b> for order <b>${esc(order.orderNumber)}</b>.`, "ok"),
    p(`We're now preparing your order. Estimated processing time: <b>${esc(c.settings.processingTime)}</b>. We'll email you the tracking number as soon as it ships.`),
    h2("Order summary"),
    itemsTable(c.items, order, "en"),
    `<div style="margin:26px 0 6px">${button(c.orderUrl, "Track my order")}</div>`,
  ].join("");
  return {
    subject: `Payment confirmed — order ${order.orderNumber}`,
    html: layout({ title: "Payment confirmed ✔", preheader: `We've verified your payment for order ${order.orderNumber}`, body, settings: c.settings }),
  };
}

export function shipped(c: EmailCtx): EmailOut {
  const { order } = c;
  const body = [
    p(`Hi ${esc(firstName(order.customerName))},`),
    p(`Good news — your order <b>${esc(order.orderNumber)}</b> is on its way! 📦`),
    trackingBlock(order) || box(`We'll send you the tracking number as soon as it's available.`),
    p(`Estimated delivery time: <b>${esc(c.settings.deliveryTime)}</b>. Tracking updates may take 24–72 hours to appear.`),
    h2("Shipping to"),
    `<div style="font-size:14px;line-height:1.6">${addressHtml(order)}</div>`,
    `<div style="margin:26px 0 6px">${button(c.orderUrl, "View my order")}</div>`,
  ].join("");
  return {
    subject: `Your order ${order.orderNumber} has shipped!`,
    html: layout({ title: "Your order has shipped", preheader: `Order ${order.orderNumber} is on its way`, body, settings: c.settings }),
  };
}

export function trackingAvailable(c: EmailCtx): EmailOut {
  const { order } = c;
  const body = [
    p(`Hi ${esc(firstName(order.customerName))},`),
    p(`The tracking number for your order <b>${esc(order.orderNumber)}</b> is now available.`),
    trackingBlock(order),
    p(`Tracking updates may take 24–72 hours to appear on the carrier's website.`),
    `<div style="margin:22px 0 6px">${button(c.orderUrl, "View my order")}</div>`,
  ].join("");
  return {
    subject: `Tracking number for order ${order.orderNumber}`,
    html: layout({ title: "Your tracking number is ready", preheader: `Follow your MyOder package`, body, settings: c.settings }),
  };
}

export function delivered(c: EmailCtx): EmailOut {
  const { order } = c;
  const body = [
    p(`Hi ${esc(firstName(order.customerName))},`),
    box(`<b>Your order ${esc(order.orderNumber)} has been delivered.</b> We hope you love it! 🎉`, "ok"),
    p(`If anything isn't right, simply reply to this email within 15 days and we'll make it right.`),
    p(`Would you share your experience? Your honest review helps other shoppers — it only takes a minute.`),
    `<div style="margin:22px 0 6px">${button(c.orderUrl + "#review", "Leave a review")}</div>`,
  ].join("");
  return {
    subject: `Your order ${order.orderNumber} has been delivered`,
    html: layout({ title: "Delivered!", preheader: `Your MyOder package has arrived`, body, settings: c.settings }),
  };
}

/* ---------------------------------- Admin ---------------------------------- */

function kvTable(rows: [string, string][]) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:14px">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 10px 8px 0;color:#64748b;vertical-align:top;white-space:nowrap;border-bottom:1px solid #eef2f7">${esc(k)}</td><td style="padding:8px 0;vertical-align:top;border-bottom:1px solid #eef2f7">${v}</td></tr>`,
    )
    .join("")}</table>`;
}

export function adminNewOrder(c: EmailCtx & { adminUrl: string }): EmailOut {
  const { order } = c;
  const rows: [string, string][] = [
    ["N° de commande", `<b>${esc(order.orderNumber)}</b>`],
    ["Date de commande", esc(formatDate(order.createdAt, "fr"))],
    ["Client", esc(order.customerName)],
    ["E-mail", `<a href="mailto:${esc(order.email)}">${esc(order.email)}</a>`],
    ["Téléphone", esc(order.phone)],
    ["Adresse de livraison", addressHtml(order)],
    ["Instructions", order.deliveryInstructions ? nl2br(order.deliveryInstructions) : "—"],
    ["Moyen de paiement", `<b>${esc(order.paymentMethodName)}</b>`],
    ["Frais de livraison", order.shippingCents === 0 ? "Gratuite" : formatMoney(order.shippingCents)],
    ["Montant total", `<b>${formatMoney(order.totalCents)}</b>`],
    ["Statut", "En attente de paiement"],
  ];
  const body = [
    p(`Une nouvelle commande vient d'être passée sur <b>MyOder</b>.`),
    kvTable(rows),
    h2("Produits commandés"),
    itemsTable(c.items, order, "fr"),
    box(
      `⚠ <b>Rappel :</b> ne confirmez le paiement qu'après avoir vérifié vous-même la réception réelle des fonds sur votre compte ou portefeuille. Une déclaration du client ne suffit pas.`,
      "warn",
    ),
    `<div style="margin:22px 0 6px">${button(c.adminUrl, "Ouvrir la commande dans le tableau de bord")}</div>`,
  ].join("");
  return {
    subject: `🛒 Nouvelle commande ${order.orderNumber} — ${formatMoney(order.totalCents)} (${order.paymentMethodName})`,
    html: layout({ title: `Nouvelle commande ${order.orderNumber}`, preheader: `${order.customerName} — ${formatMoney(order.totalCents)}`, body, settings: c.settings, lang: "fr" }),
  };
}

export function adminPaymentReported(c: EmailCtx & { adminUrl: string }): EmailOut {
  const { order } = c;
  const body = [
    p(`Le client <b>${esc(order.customerName)}</b> indique avoir payé la commande <b>${esc(order.orderNumber)}</b> (${formatMoney(order.totalCents)} — ${esc(order.paymentMethodName)}).`),
    kvTable([["Référence déclarée", `<b>${esc(order.customerPaymentReference ?? "—")}</b>`]]),
    box(
      `⚠ Ceci <b>n'est pas</b> une confirmation de paiement. Vérifiez personnellement votre compte bancaire ou votre portefeuille crypto avant de confirmer le paiement dans le tableau de bord.`,
      "warn",
    ),
    `<div style="margin:22px 0 6px">${button(c.adminUrl, "Vérifier la commande")}</div>`,
  ].join("");
  return {
    subject: `💬 Paiement déclaré (à vérifier) — ${order.orderNumber}`,
    html: layout({ title: "Paiement déclaré par un client", preheader: `À vérifier : ${order.orderNumber}`, body, settings: c.settings, lang: "fr" }),
  };
}

export function testEmail(settings: Settings): EmailOut {
  const body = [
    p(`Ceci est un e-mail de test envoyé depuis votre tableau de bord <b>MyOder</b>.`),
    box(`✅ Si vous lisez ce message, la configuration SMTP fonctionne : les notifications de commandes seront bien envoyées.`, "ok"),
    p(`Date : ${esc(formatDate(new Date(), "fr"))}`),
  ].join("");
  return { subject: "MyOder — e-mail de test", html: layout({ title: "E-mail de test", preheader: "La configuration e-mail fonctionne", body, settings, lang: "fr" }) };
}
