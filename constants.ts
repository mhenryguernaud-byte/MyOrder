export const BRAND = { name: "MyOder", slogan: "Your Shopping, Your Way." } as const;

/** Order statuses — labels in French (admin) and English (customers). */
export const ORDER_STATUSES = [
  { code: "new", fr: "Nouvelle commande", en: "Order received", badge: "bg-slate-100 text-slate-700 ring-slate-300" },
  { code: "pending_payment", fr: "En attente de paiement", en: "Awaiting payment", badge: "bg-amber-50 text-amber-800 ring-amber-300" },
  { code: "payment_confirmed", fr: "Paiement confirmé", en: "Payment confirmed", badge: "bg-emerald-50 text-emerald-800 ring-emerald-300" },
  { code: "payment_not_received", fr: "Paiement non reçu", en: "Payment not received", badge: "bg-red-50 text-red-700 ring-red-300" },
  { code: "supplier_ordered", fr: "Commande fournisseur effectuée", en: "Processing", badge: "bg-indigo-50 text-indigo-700 ring-indigo-300" },
  { code: "preparing", fr: "En préparation", en: "Preparing your order", badge: "bg-violet-50 text-violet-700 ring-violet-300" },
  { code: "shipped", fr: "Expédiée", en: "Shipped", badge: "bg-sky-50 text-sky-700 ring-sky-300" },
  { code: "in_transit", fr: "En transit", en: "In transit", badge: "bg-cyan-50 text-cyan-700 ring-cyan-300" },
  { code: "delivered", fr: "Livrée", en: "Delivered", badge: "bg-green-100 text-green-800 ring-green-300" },
  { code: "cancelled", fr: "Annulée", en: "Cancelled", badge: "bg-gray-100 text-gray-600 ring-gray-300" },
  { code: "refunded", fr: "Remboursée", en: "Refunded", badge: "bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-300" },
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number]["code"];
export const STATUS_CODES: readonly string[] = ORDER_STATUSES.map((s) => s.code);
export const AWAITING_PAYMENT: readonly string[] = ["new", "pending_payment", "payment_not_received"];

export function statusInfo(code: string | null | undefined) {
  return ORDER_STATUSES.find((s) => s.code === code) ?? ORDER_STATUSES[0];
}

export const PROGRESS_STEPS = ["Order placed", "Payment verified", "Processing", "Shipped", "Delivered"] as const;

export function progressIndex(status: string): number {
  switch (status) {
    case "new":
    case "pending_payment":
    case "payment_not_received":
      return 0;
    case "payment_confirmed":
      return 1;
    case "supplier_ordered":
    case "preparing":
      return 2;
    case "shipped":
    case "in_transit":
      return 3;
    case "delivered":
      return 4;
    default:
      return -1;
  }
}

export const AVAILABILITY: Record<string, { en: string; fr: string; tone: string }> = {
  in_stock: { en: "In stock — ready to order", fr: "En stock", tone: "text-emerald-700" },
  low_stock: { en: "Only a few left", fr: "Stock faible", tone: "text-amber-700" },
  out_of_stock: { en: "Out of stock", fr: "Rupture de stock", tone: "text-red-600" },
};

export const TRANSACTION_TYPES: Record<string, { fr: string; sign: 1 | -1 }> = {
  payment_received: { fr: "Paiement client reçu", sign: 1 },
  refund: { fr: "Remboursement client", sign: -1 },
  supplier_payment: { fr: "Achat fournisseur (AliExpress)", sign: -1 },
  shipping_cost: { fr: "Livraison fournisseur", sign: -1 },
  payment_fee: { fr: "Frais de paiement", sign: -1 },
  other_expense: { fr: "Autre dépense", sign: -1 },
};

export const MANUAL_TRANSACTION_TYPES = ["other_expense", "supplier_payment", "shipping_cost", "payment_fee", "refund"] as const;

export const CARRIERS = ["USPS", "UPS", "FedEx", "DHL", "YunExpress", "Cainiao", "4PX", "YANWEN", "China Post", "AliExpress Standard Shipping"];

export const COUNTRIES = [
  "United States",
  "Canada",
  "Puerto Rico",
  "United Kingdom",
  "Australia",
  "Haiti",
  "Dominican Republic",
  "France",
  "Germany",
  "Spain",
  "Italy",
  "Netherlands",
  "Belgium",
  "Switzerland",
  "Mexico",
  "Brazil",
];

export const US_STATES = [
  "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware",
  "District of Columbia", "Florida", "Georgia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas",
  "Kentucky", "Louisiana", "Maine", "Maryland", "Massachusetts", "Michigan", "Minnesota", "Mississippi",
  "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire", "New Jersey", "New Mexico", "New York",
  "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island",
  "South Carolina", "South Dakota", "Tennessee", "Texas", "Utah", "Vermont", "Virginia", "Washington",
  "West Virginia", "Wisconsin", "Wyoming",
];

export const COLOR_SWATCHES: Record<string, string> = {
  black: "#111827",
  "matte black": "#1f2937",
  white: "#ffffff",
  pink: "#f9a8d4",
  blush: "#f4c2c2",
  silver: "#c0c4cc",
  brown: "#8b5a2b",
  sage: "#9caf88",
  "sage green": "#9caf88",
  "sky blue": "#7dd3fc",
  blue: "#3b82f6",
  navy: "#1e3a8a",
  red: "#ef4444",
  green: "#22c55e",
  gray: "#9ca3af",
  grey: "#9ca3af",
  beige: "#e8dcc4",
  gold: "#d4af37",
  "rose gold": "#e0bfb8",
  purple: "#a855f7",
  yellow: "#facc15",
  orange: "#fb923c",
  tortoise: "#7a4a24",
};
