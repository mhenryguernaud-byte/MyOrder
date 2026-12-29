export type ProductOption = { name: string; values: string[] };

export type PublicProduct = {
  id: number;
  slug: string;
  name: string;
  shortDescription: string;
  priceCents: number;
  salePriceCents: number | null;
  images: string[];
  availability: string;
  featured: boolean;
  categoryId: number | null;
};

export type CartInput = { productId: number; options: Record<string, string>; quantity: number };

export type PublicQuoteLine = {
  key: string;
  productId: number;
  slug: string;
  name: string;
  image: string | null;
  options: Record<string, string>;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
  ok: boolean;
  issue?: string;
};

export type PublicQuote = {
  lines: PublicQuoteLine[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  shippingFlatCents: number;
  freeShippingThresholdCents: number | null;
};

export type CheckoutPaymentMethod = {
  code: string;
  kind: string;
  name: string;
  network: string | null;
};

export type PlaceOrderResult =
  | { ok: true; orderNumber: string; token: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export type FormState = { ok?: boolean; error?: string; message?: string };

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
