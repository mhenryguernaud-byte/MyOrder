import { eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, paymentMethods, products, storeSettings } from "@/db/schema";

/**
 * Inserts the initial store data (settings, payment methods, categories, starter products)
 * the very first time the application runs against an empty database.
 */
const g = globalThis as typeof globalThis & { __myoderSeed?: Promise<void> };

export function ensureSeeded(): Promise<void> {
  if (!g.__myoderSeed) {
    g.__myoderSeed = runSeed().catch((err) => {
      g.__myoderSeed = undefined;
      throw err;
    });
  }
  return g.__myoderSeed;
}

const img = (file: string) => `/images/products/${file}`;
const ali = (q: string) => `https://www.aliexpress.us/w/wholesale-${q}.html`;

type SeedProduct = Omit<typeof products.$inferInsert, "categoryId"> & { category: string };

const CATEGORIES: (typeof categories.$inferInsert)[] = [
  { name: "Electronics & Gadgets", slug: "electronics", description: "Smart tech that makes everyday life easier.", image: img("earbuds.jpg"), sortOrder: 1 },
  { name: "Home & Living", slug: "home-living", description: "Cozy, useful finds for every room.", image: img("sunset-lamp.jpg"), sortOrder: 2 },
  { name: "Fashion & Accessories", slug: "fashion", description: "Timeless accessories with everyday style.", image: img("sunglasses.jpg"), sortOrder: 3 },
  { name: "Beauty & Self-Care", slug: "beauty", description: "Little rituals that feel like a spa day.", image: img("jade-roller.jpg"), sortOrder: 4 },
  { name: "Sports & Outdoors", slug: "sports-outdoors", description: "Gear up for an active lifestyle.", image: img("water-bottle.jpg"), sortOrder: 5 },
];

const PAYMENT_METHODS: (typeof paymentMethods.$inferInsert)[] = [
  {
    code: "visa",
    kind: "card",
    name: "Visa",
    sortOrder: 1,
    instructions:
      "After reviewing your order, we will email you a secure payment link from our payment partner. Open the link to pay with your Visa card. MyOder will never ask you to send card details by email.",
  },
  {
    code: "mastercard",
    kind: "card",
    name: "Mastercard",
    sortOrder: 2,
    instructions:
      "After reviewing your order, we will email you a secure payment link from our payment partner. Open the link to pay with your Mastercard. MyOder will never ask you to send card details by email.",
  },
  {
    code: "usdt",
    kind: "crypto",
    name: "USDT (Tether)",
    network: "TRC20 (Tron)",
    sortOrder: 3,
    instructions:
      "Send the exact order total in USDT to the wallet address above, using the network shown. Then submit your transaction ID (hash) on your order page so we can verify it faster.",
  },
  {
    code: "btc",
    kind: "crypto",
    name: "Bitcoin (BTC)",
    network: "Bitcoin network (BTC)",
    sortOrder: 4,
    instructions:
      "Send the equivalent of your order total in BTC at the current market rate. Then submit your transaction ID (hash) on your order page so we can verify it faster.",
  },
  {
    code: "eth",
    kind: "crypto",
    name: "Ethereum (ETH)",
    network: "Ethereum mainnet (ERC20)",
    sortOrder: 5,
    instructions:
      "Send the equivalent of your order total in ETH at the current market rate. Then submit your transaction ID (hash) on your order page so we can verify it faster.",
  },
];

const PRODUCTS: SeedProduct[] = [
  {
    slug: "airpulse-pro-wireless-earbuds",
    name: "AirPulse Pro Wireless Earbuds",
    category: "electronics",
    shortDescription: "Active noise cancelling, 30-hour battery and crystal-clear calls.",
    description:
      "Enjoy rich, immersive sound without the wires. AirPulse Pro combines active noise cancellation with a transparency mode, so you can focus on your music or stay aware of your surroundings with a single tap.\n\n• Active noise cancellation (ANC) + transparency mode\n• Up to 30 hours of total playtime with the charging case\n• Bluetooth 5.3 for fast, stable pairing with iPhone and Android\n• IPX5 sweat & splash resistance — perfect for workouts\n• Intuitive touch controls and dual microphones for clear calls\n\nIn the box: earbuds, charging case, USB-C cable, 3 sizes of silicone ear tips.",
    priceCents: 4999,
    salePriceCents: 3499,
    images: [img("earbuds.jpg")],
    options: [{ name: "Color", values: ["White", "Black"] }],
    featured: true,
    aliexpressUrl: ali("anc-wireless-earbuds"),
    supplierCostCents: 1250,
  },
  {
    slug: "fittrack-smart-watch",
    name: "FitTrack Smart Watch",
    category: "electronics",
    shortDescription: "Heart rate, sleep tracking, 100+ sport modes and a 7-day battery.",
    description:
      "Your personal health coach on your wrist. FitTrack monitors heart rate, blood oxygen, sleep and activity around the clock, and keeps you connected with call and message notifications.\n\n• 1.85\" HD touchscreen with customizable watch faces\n• 24/7 heart rate, SpO2 and sleep monitoring\n• 100+ sport modes with step, distance and calorie tracking\n• Up to 7 days of battery life on a single charge\n• IP68 water resistance\n• Compatible with iOS and Android",
    priceCents: 5999,
    salePriceCents: null,
    images: [img("smartwatch.jpg")],
    options: [
      { name: "Color", values: ["Black", "Pink", "Silver"] },
      { name: "Band size", values: ["S/M", "M/L"] },
    ],
    featured: true,
    aliexpressUrl: ali("smart-fitness-watch"),
    supplierCostCents: 1600,
  },
  {
    slug: "3-in-1-wireless-charging-station",
    name: "3-in-1 Wireless Charging Station",
    category: "electronics",
    shortDescription: "Charge your phone, watch and earbuds at once — clutter-free.",
    description:
      "Declutter your nightstand and charge everything at once. This foldable 3-in-1 station powers up your phone, smartwatch and earbuds simultaneously.\n\n• Up to 15W fast wireless charging for compatible phones\n• Dedicated pads for your smartwatch and earbuds\n• Foldable, travel-friendly design\n• Smart protection against overheating and overcharging\n• Soft LED indicator that won't disturb your sleep\n\nIncludes USB-C cable and wall adapter.",
    priceCents: 3999,
    salePriceCents: 2999,
    images: [img("charger.jpg")],
    options: [{ name: "Color", values: ["White", "Black"] }],
    featured: false,
    aliexpressUrl: ali("3-in-1-wireless-charger-stand"),
    supplierCostCents: 1100,
  },
  {
    slug: "golden-hour-sunset-lamp",
    name: "Golden Hour Sunset Lamp",
    category: "home-living",
    shortDescription: "Bring a warm sunset glow to any room — 16 colors with remote.",
    description:
      "Turn any room into a cozy golden-hour retreat. The sunset projection lamp casts a dreamy halo of warm light — perfect for photos, relaxing evenings or a calming bedroom ambiance.\n\n• 180° rotating head to project on walls or ceilings\n• 16 colors and adjustable brightness with remote control\n• USB powered, energy-efficient LED\n• Ideal for bedrooms, living rooms, content creation and gifts",
    priceCents: 2999,
    salePriceCents: 1999,
    images: [img("sunset-lamp.jpg")],
    options: [{ name: "Style", values: ["Sunset Red", "Rainbow", "Sun Yellow"] }],
    featured: true,
    aliexpressUrl: ali("sunset-projection-lamp"),
    supplierCostCents: 600,
  },
  {
    slug: "blendgo-portable-blender",
    name: "BlendGo Portable Blender",
    category: "home-living",
    shortDescription: "Fresh smoothies anywhere. USB-C rechargeable with 6 stainless blades.",
    description:
      "Fresh smoothies, shakes and juices — wherever you go. BlendGo's powerful motor and six stainless steel blades crush fruit and ice in seconds.\n\n• 6 stainless steel blades\n• USB-C rechargeable — up to 15 blends per charge\n• 13 oz (380 ml) BPA-free bottle you can drink from\n• Safety lock: only blends when correctly assembled\n• Easy to clean: add water and a drop of soap, then blend",
    priceCents: 3499,
    salePriceCents: null,
    images: [img("blender.jpg")],
    options: [{ name: "Color", values: ["Pink", "White", "Sage Green"] }],
    featured: true,
    aliexpressUrl: ali("portable-blender-usb"),
    supplierCostCents: 950,
  },
  {
    slug: "slim-rfid-leather-wallet",
    name: "Slim RFID Leather Wallet",
    category: "fashion",
    shortDescription: "Genuine leather, ultra-slim, with RFID-blocking protection.",
    description:
      "Carry less, look sharp. Crafted from genuine leather, this ultra-slim wallet holds your essentials and protects your cards from wireless skimming.\n\n• Genuine leather with a soft, premium finish\n• RFID-blocking lining protects contactless cards\n• Holds up to 8 cards plus folded bills\n• Slim profile fits comfortably in front pockets\n• Arrives in a gift-ready box",
    priceCents: 2499,
    salePriceCents: 1899,
    images: [img("wallet.jpg")],
    options: [{ name: "Color", values: ["Brown", "Black"] }],
    featured: false,
    aliexpressUrl: ali("slim-rfid-leather-wallet"),
    supplierCostCents: 500,
  },
  {
    slug: "coastline-polarized-sunglasses",
    name: "Coastline Polarized Sunglasses",
    category: "fashion",
    shortDescription: "UV400 polarized lenses in a timeless tortoiseshell frame.",
    description:
      "Timeless style meets everyday protection. Polarized lenses cut glare from water, roads and snow while blocking 100% of UVA/UVB rays.\n\n• Polarized UV400 lenses\n• Lightweight, durable frame with spring hinges\n• Unisex classic shape that suits most faces\n• Includes a protective case and cleaning cloth",
    priceCents: 2299,
    salePriceCents: null,
    images: [img("sunglasses.jpg")],
    options: [{ name: "Frame", values: ["Tortoise", "Matte Black"] }],
    featured: false,
    aliexpressUrl: ali("polarized-sunglasses-tortoise"),
    supplierCostCents: 450,
  },
  {
    slug: "jade-roller-gua-sha-set",
    name: "Jade Roller & Gua Sha Set",
    category: "beauty",
    shortDescription: "Natural jade for a soothing, de-puffing skincare ritual.",
    description:
      "Bring a spa moment into your daily routine. This natural jade set helps de-puff, boost circulation and help your serums absorb.\n\n• Dual-ended jade roller (large & small stone)\n• Contoured gua sha stone for face and neck\n• Silent, squeak-free roller frame\n• Tip: store it in the fridge for an extra cooling effect\n• Comes in an elegant gift box",
    priceCents: 1999,
    salePriceCents: 1499,
    images: [img("jade-roller.jpg")],
    options: [],
    featured: true,
    aliexpressUrl: ali("jade-roller-gua-sha-set"),
    supplierCostCents: 380,
  },
  {
    slug: "hydropeak-insulated-bottle-32oz",
    name: "HydroPeak Insulated Bottle 32 oz",
    category: "sports-outdoors",
    shortDescription: "Keeps drinks cold for 24h or hot for 12h. Leak-proof straw lid.",
    description:
      "Stay hydrated in style, all day long. Double-wall vacuum insulation keeps drinks ice-cold for 24 hours or hot for 12.\n\n• 32 oz (946 ml) capacity\n• 18/8 food-grade stainless steel, BPA-free\n• Leak-proof straw lid with carry handle\n• Sweat-free, powder-coated grip finish\n• Fits most car cup holders",
    priceCents: 2799,
    salePriceCents: null,
    images: [img("water-bottle.jpg")],
    options: [{ name: "Color", values: ["Sage", "Black", "Sky Blue", "Blush"] }],
    featured: false,
    aliexpressUrl: ali("insulated-water-bottle-32oz-straw"),
    supplierCostCents: 700,
  },
];

async function runSeed() {
  const existing = await db.select({ id: storeSettings.id }).from(storeSettings).where(eq(storeSettings.id, 1)).limit(1);
  if (existing.length > 0) return;

  const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL || process.env.ADMIN_EMAIL || "admin@myoder.com";
  const supportEmail = process.env.SUPPORT_EMAIL || process.env.ADMIN_EMAIL || "support@myoder.com";

  await db.transaction(async (tx) => {
    const inserted = await tx
      .insert(storeSettings)
      .values({ id: 1, supportEmail, adminNotificationEmail: adminEmail })
      .onConflictDoNothing()
      .returning({ id: storeSettings.id });
    if (inserted.length === 0) return; // seeded concurrently by another process

    await tx.insert(paymentMethods).values(PAYMENT_METHODS).onConflictDoNothing();
    const cats = await tx
      .insert(categories)
      .values(CATEGORIES)
      .onConflictDoNothing()
      .returning({ id: categories.id, slug: categories.slug });
    const catId = new Map(cats.map((c) => [c.slug, c.id]));
    await tx
      .insert(products)
      .values(PRODUCTS.map(({ category, ...p }) => ({ ...p, categoryId: catId.get(category) ?? null })))
      .onConflictDoNothing();
  });
}
