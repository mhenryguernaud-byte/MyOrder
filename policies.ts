import type { StoreSettings } from "@/lib/settings";
import { formatMoney } from "@/lib/utils";

export type PolicySection = { heading: string; body: string[] };
export type PolicyPage = { title: string; intro: string; sections: PolicySection[] };

export const INFO_LINKS = [
  { slug: "about", label: "About MyOder" },
  { slug: "shipping", label: "Shipping policy" },
  { slug: "returns", label: "Returns & refunds" },
  { slug: "payment", label: "How payment works" },
  { slug: "faq", label: "FAQ" },
  { slug: "contact", label: "Contact us" },
  { slug: "privacy", label: "Privacy policy" },
  { slug: "terms", label: "Terms of service" },
] as const;

export function getInfoPage(slug: string, s: StoreSettings): PolicyPage | null {
  const shipping =
    s.shippingFlatCents === 0
      ? "Shipping is free on every order."
      : s.freeShippingThresholdCents !== null
        ? `Shipping is a flat ${formatMoney(s.shippingFlatCents)} per order, and free on orders of ${formatMoney(s.freeShippingThresholdCents)} or more.`
        : `Shipping is a flat ${formatMoney(s.shippingFlatCents)} per order.`;

  const pages: Record<string, PolicyPage> = {
    about: {
      title: "About MyOder",
      intro: "MyOder is an independent online store built around one simple idea: Your Shopping, Your Way.",
      sections: [
        {
          heading: "Who we are",
          body: [
            "We are a small, customer-focused team that hand-picks trending gadgets, home essentials, fashion accessories and self-care products, and delivers them to customers across the United States.",
            s.businessInfo,
          ],
        },
        {
          heading: "How we work",
          body: [
            "Every order is reviewed personally by our team. We verify each payment manually before processing your order — no card details are ever entered or stored on our website.",
            "Once your payment is confirmed, we prepare your order with our international fulfillment partners and email you the tracking number as soon as it ships.",
          ],
        },
        { heading: "Our promise", body: ["Fair prices, honest product descriptions, real reviews from verified customers only, and friendly support whenever you need it."] },
      ],
    },
    shipping: {
      title: "Shipping policy",
      intro: "We ship to customers across the United States and selected other countries.",
      sections: [
        { heading: "Processing time", body: [`Orders are processed within ${s.processingTime} after your payment has been manually verified.`] },
        {
          heading: "Delivery time",
          body: [`Estimated delivery time is ${s.deliveryTime} after shipment. Occasional delays can happen during peak seasons or due to customs.`],
        },
        { heading: "Shipping cost", body: [shipping] },
        {
          heading: "Tracking",
          body: ["As soon as your order ships, we email you a tracking number. You can also follow your order at any time on our Track order page."],
        },
        {
          heading: "Address accuracy",
          body: ["Please double-check your shipping address at checkout. Contact us immediately if you notice a mistake — we can update it before your order ships."],
        },
      ],
    },
    returns: {
      title: "Returns & refunds",
      intro: "We want you to love your purchase. If something isn't right, we'll make it right.",
      sections: [
        {
          heading: "Damaged, defective or wrong item",
          body: ["If your item arrives damaged, defective or different from its description, contact us within 15 days of delivery with your order number and photos. We will send a replacement or issue a refund."],
        },
        {
          heading: "Change of mind",
          body: ["Unused items in their original packaging may be returned within 15 days of delivery. Return shipping costs are the customer's responsibility unless the item is defective."],
        },
        {
          heading: "Refunds",
          body: ["Approved refunds are sent back using the original payment method (or an agreed alternative for cryptocurrency payments) within 5–10 business days."],
        },
        { heading: "Lost packages", body: ["If your tracking shows no movement for an extended period, contact us — we will investigate with the carrier and find a solution."] },
        { heading: "Cancellations", body: ["You can cancel your order free of charge before it has been processed. Contact us as soon as possible with your order number."] },
      ],
    },
    payment: {
      title: "How payment works",
      intro: "MyOder uses a secure, manual payment process. No card details are ever entered or stored on our website.",
      sections: [
        {
          heading: "1. Place your order",
          body: ["Add your items to the cart, enter your shipping details and choose your preferred payment method: Visa, Mastercard, USDT, Bitcoin or Ethereum. Placing an order does not charge you anything."],
        },
        {
          heading: "2. Receive your payment instructions",
          body: [
            "Card payments (Visa, Mastercard): we email you a secure payment link from a trusted payment provider.",
            "Crypto payments (USDT, BTC, ETH): you immediately receive the wallet address and the exact network to use. Always double-check both before sending.",
          ],
        },
        {
          heading: "3. We verify your payment",
          body: ["Our team verifies every payment manually. Your order only moves to “Payment confirmed” once the funds have actually been received — and we email you right away."],
        },
        { heading: "4. We ship, you track", body: ["We prepare and ship your order, then email you the tracking number."] },
        {
          heading: "Your security",
          body: ["MyOder will never ask for your card number, CVV/security code, PIN or online banking credentials by email, phone or chat. Never share them with anyone."],
        },
      ],
    },
    faq: {
      title: "Frequently asked questions",
      intro: "Can't find your answer? Our team is happy to help.",
      sections: [
        { heading: "Do I pay when I place my order?", body: ["No. Placing an order is free. You'll receive payment instructions right away, and we process your order once your payment has been verified."] },
        { heading: "Which payment methods do you accept?", body: ["Visa, Mastercard, USDT (Tether), Bitcoin and Ethereum."] },
        { heading: "How long does delivery take?", body: [`Orders are processed within ${s.processingTime} after payment verification, then delivered within ${s.deliveryTime}.`] },
        { heading: "How can I track my order?", body: ["Use the Track order page with your order number and email address. We also email you the tracking number as soon as your order ships."] },
        { heading: "Can I change or cancel my order?", body: ["Yes, as long as it hasn't been processed yet. Contact us with your order number as soon as possible."] },
        { heading: "Are the reviews on your site real?", body: ["Yes. We only publish reviews submitted by customers who received their order through MyOder."] },
      ],
    },
    contact: {
      title: "Contact us",
      intro: "We're here to help with orders, payments, shipping and returns.",
      sections: [
        { heading: "Email", body: [`Write to us at ${s.supportEmail}. We usually reply within 24 hours, Monday to Saturday. Please include your order number.`] },
        { heading: "Order questions", body: ["You can follow your order at any time on the Track order page using your order number and email address."] },
        { heading: "Company", body: [s.businessInfo] },
      ],
    },
    privacy: {
      title: "Privacy policy",
      intro: "Your privacy matters. Here is how MyOder collects, uses and protects your personal information.",
      sections: [
        {
          heading: "Information we collect",
          body: ["When you place an order we collect your name, email address, phone number, shipping address and order details. We never collect or store card numbers or banking credentials."],
        },
        { heading: "How we use it", body: ["To process and deliver your order, send order updates, provide customer support and meet our legal obligations."] },
        {
          heading: "Sharing",
          body: ["Your shipping details are shared only with the fulfillment and shipping partners required to deliver your order. We never sell your personal data."],
        },
        { heading: "Security", body: ["Access to customer data is restricted to authorized staff through a password-protected administration area, over secure connections."] },
        { heading: "Your rights", body: [`You can request access to, correction of, or deletion of your personal data at any time by emailing ${s.supportEmail}.`] },
        { heading: "Cookies & storage", body: ["We use essential browser storage to remember your cart. We do not use advertising trackers."] },
      ],
    },
    terms: {
      title: "Terms of service",
      intro: "By placing an order on MyOder, you agree to the following terms.",
      sections: [
        { heading: "Orders", body: ["Placing an order is a request to purchase. Your order is confirmed once we have verified your payment. Unpaid orders may be cancelled after 7 days."] },
        { heading: "Prices", body: ["All prices are in US dollars (USD). The price applicable is the one displayed at the time your order is placed."] },
        { heading: "Payment", body: ["Payments are verified manually. An order is considered paid only once our team has confirmed that the funds have been received."] },
        { heading: "Shipping & returns", body: ["Shipping and returns are governed by our Shipping policy and Returns & refunds policy."] },
        { heading: "Liability", body: ["MyOder is not liable for delays caused by carriers, customs or events beyond our reasonable control, but we will always do our best to help."] },
        { heading: "Contact", body: [`Questions about these terms? Email ${s.supportEmail}.`] },
      ],
    },
  };
  return pages[slug] ?? null;
}
