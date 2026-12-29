import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export type ProductOption = { name: string; values: string[] };

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

const ts = (name: string) => timestamp(name, { withTimezone: true });

/* -------------------------------------------------------------------------- */
/*                                  Catalogue                                 */
/* -------------------------------------------------------------------------- */

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull().default(""),
  image: text("image"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    shortDescription: text("short_description").notNull().default(""),
    description: text("description").notNull().default(""),
    priceCents: integer("price_cents").notNull(),
    salePriceCents: integer("sale_price_cents"),
    images: jsonb("images").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    options: jsonb("options").$type<ProductOption[]>().notNull().default(sql`'[]'::jsonb`),
    categoryId: integer("category_id").references(() => categories.id, { onDelete: "set null" }),
    availability: text("availability").notNull().default("in_stock"),
    featured: boolean("featured").notNull().default(false),
    active: boolean("active").notNull().default(true),
    // Private supplier data (admin only — never sent to the storefront)
    aliexpressUrl: text("aliexpress_url"),
    supplierCostCents: integer("supplier_cost_cents"),
    supplierNotes: text("supplier_notes"),
    createdAt: ts("created_at").notNull().defaultNow(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [index("products_category_idx").on(t.categoryId), index("products_active_idx").on(t.active)],
);

/* -------------------------------------------------------------------------- */
/*                                   Orders                                   */
/* -------------------------------------------------------------------------- */

export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    orderNumber: text("order_number").notNull().unique(),
    accessToken: text("access_token").notNull(),
    status: text("status").notNull().default("pending_payment"),
    // Customer & shipping
    customerName: text("customer_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    country: text("country").notNull(),
    state: text("state").notNull(),
    city: text("city").notNull(),
    address: text("address").notNull(),
    address2: text("address2"),
    postalCode: text("postal_code").notNull(),
    deliveryInstructions: text("delivery_instructions"),
    // Amounts
    paymentMethod: text("payment_method").notNull(),
    paymentMethodName: text("payment_method_name").notNull(),
    subtotalCents: integer("subtotal_cents").notNull(),
    shippingCents: integer("shipping_cents").notNull(),
    totalCents: integer("total_cents").notNull(),
    currency: text("currency").notNull().default("USD"),
    // Manual payment
    paymentLink: text("payment_link"),
    paymentInstructionsSentAt: ts("payment_instructions_sent_at"),
    customerPaymentReference: text("customer_payment_reference"),
    customerPaymentReportedAt: ts("customer_payment_reported_at"),
    paidAt: ts("paid_at"),
    amountReceivedCents: integer("amount_received_cents"),
    paymentFeeCents: integer("payment_fee_cents").notNull().default(0),
    transactionReference: text("transaction_reference"),
    paymentConfirmedBy: text("payment_confirmed_by"),
    // Supplier (AliExpress) — manual
    supplierOrderNumber: text("supplier_order_number"),
    supplierCostCents: integer("supplier_cost_cents"),
    supplierShippingCents: integer("supplier_shipping_cents"),
    supplierOrderedAt: ts("supplier_ordered_at"),
    // Shipping
    carrier: text("carrier"),
    trackingNumber: text("tracking_number"),
    trackingUrl: text("tracking_url"),
    shippedAt: ts("shipped_at"),
    deliveredAt: ts("delivered_at"),
    refundedCents: integer("refunded_cents").notNull().default(0),
    createdAt: ts("created_at").notNull().defaultNow(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("orders_status_idx").on(t.status),
    index("orders_email_idx").on(t.email),
    index("orders_created_idx").on(t.createdAt),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
    productName: text("product_name").notNull(),
    productSlug: text("product_slug"),
    image: text("image"),
    options: jsonb("options").$type<Record<string, string>>().notNull().default(sql`'{}'::jsonb`),
    unitPriceCents: integer("unit_price_cents").notNull(),
    quantity: integer("quantity").notNull(),
    lineTotalCents: integer("line_total_cents").notNull(),
    aliexpressUrl: text("aliexpress_url"),
    supplierCostCents: integer("supplier_cost_cents"),
  },
  (t) => [index("order_items_order_idx").on(t.orderId)],
);

/** Order timeline: status changes, internal notes, e-mails, payments… */
export const orderEvents = pgTable(
  "order_events",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    fromStatus: text("from_status"),
    toStatus: text("to_status"),
    message: text("message").notNull().default(""),
    visibleToCustomer: boolean("visible_to_customer").notNull().default(false),
    actor: text("actor").notNull().default("system"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("order_events_order_idx").on(t.orderId)],
);

/* -------------------------------------------------------------------------- */
/*                         Payments & finance (manual)                        */
/* -------------------------------------------------------------------------- */

export const paymentMethods = pgTable("payment_methods", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  kind: text("kind").notNull(), // "card" | "crypto"
  name: text("name").notNull(),
  enabled: boolean("enabled").notNull().default(true),
  instructions: text("instructions").notNull().default(""),
  paymentLink: text("payment_link"),
  walletAddress: text("wallet_address"),
  network: text("network"),
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

export const transactions = pgTable(
  "transactions",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id").references(() => orders.id, { onDelete: "set null" }),
    type: text("type").notNull(),
    amountCents: integer("amount_cents").notNull(),
    method: text("method"),
    reference: text("reference"),
    note: text("note"),
    occurredAt: ts("occurred_at").notNull().defaultNow(),
    createdBy: text("created_by").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("transactions_occurred_idx").on(t.occurredAt), index("transactions_order_idx").on(t.orderId)],
);

/* -------------------------------------------------------------------------- */
/*                                   Reviews                                  */
/* -------------------------------------------------------------------------- */

export const reviews = pgTable(
  "reviews",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    orderId: integer("order_id").references(() => orders.id, { onDelete: "set null" }),
    customerName: text("customer_name").notNull(),
    location: text("location"),
    rating: integer("rating").notNull(),
    title: text("title").notNull().default(""),
    body: text("body").notNull(),
    status: text("status").notNull().default("pending"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("reviews_order_product_uq").on(t.orderId, t.productId),
    index("reviews_product_idx").on(t.productId),
  ],
);

/* -------------------------------------------------------------------------- */
/*                                  Settings                                  */
/* -------------------------------------------------------------------------- */

export const storeSettings = pgTable("store_settings", {
  id: integer("id").primaryKey(),
  supportEmail: text("support_email").notNull(),
  adminNotificationEmail: text("admin_notification_email").notNull(),
  shippingFlatCents: integer("shipping_flat_cents").notNull().default(499),
  freeShippingThresholdCents: integer("free_shipping_threshold_cents").default(4900),
  processingTime: text("processing_time").notNull().default("1–3 business days"),
  deliveryTime: text("delivery_time").notNull().default("7–15 business days"),
  announcement: text("announcement").notNull().default("Free shipping on orders over $49 · Secure manual payment · Tracked delivery"),
  businessInfo: text("business_info")
    .notNull()
    .default("MyOder is an independent online store operated from Haiti, serving customers across the United States."),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

/* -------------------------------------------------------------------------- */
/*                              Admin & security                              */
/* -------------------------------------------------------------------------- */

export const adminUsers = pgTable("admin_users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull().default("Administrateur"),
  passwordHash: text("password_hash").notNull(),
  createdAt: ts("created_at").notNull().defaultNow(),
  lastLoginAt: ts("last_login_at"),
});

export const adminSessions = pgTable(
  "admin_sessions",
  {
    id: text("id").primaryKey(), // sha256(token) — the raw token only lives in the httpOnly cookie
    userId: integer("user_id")
      .notNull()
      .references(() => adminUsers.id, { onDelete: "cascade" }),
    expiresAt: ts("expires_at").notNull(),
    ip: text("ip"),
    userAgent: text("user_agent"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("admin_sessions_user_idx").on(t.userId)],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: serial("id").primaryKey(),
    actor: text("actor").notNull(),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    details: jsonb("details").$type<Record<string, unknown>>(),
    ip: text("ip"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("audit_logs_created_idx").on(t.createdAt)],
);

export const emailLogs = pgTable(
  "email_logs",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id").references(() => orders.id, { onDelete: "set null" }),
    recipient: text("recipient").notNull(),
    subject: text("subject").notNull(),
    template: text("template").notNull(),
    status: text("status").notNull(), // sent | failed | not_configured
    error: text("error"),
    html: text("html"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("email_logs_order_idx").on(t.orderId)],
);

/** Product images uploaded from the admin (stored in the database for durability). */
export const images = pgTable("images", {
  id: uuid("id").primaryKey().defaultRandom(),
  mimeType: text("mime_type").notNull(),
  data: bytea("data").notNull(),
  size: integer("size").notNull(),
  createdAt: ts("created_at").notNull().defaultNow(),
});
