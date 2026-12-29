import { and, asc, count, desc, eq, ilike, inArray, isNotNull, lt, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { categories, orderItems, products, reviews } from "@/db/schema";
import { ensureSeeded } from "@/lib/seed";
import type { PublicProduct } from "@/lib/types";

/** Public product fields only — supplier links & costs are never selected for the storefront. */
const publicFields = {
  id: products.id,
  slug: products.slug,
  name: products.name,
  shortDescription: products.shortDescription,
  priceCents: products.priceCents,
  salePriceCents: products.salePriceCents,
  images: products.images,
  availability: products.availability,
  featured: products.featured,
  categoryId: products.categoryId,
};

export type ListOptions = {
  q?: string;
  categorySlug?: string;
  categoryId?: number;
  excludeId?: number;
  sort?: string;
  filter?: string;
  limit?: number;
};

export async function listProducts(opts: ListOptions = {}): Promise<PublicProduct[]> {
  await ensureSeeded();
  const conds: SQL[] = [eq(products.active, true)];
  if (opts.q) {
    const term = `%${opts.q.replace(/[\\%_]/g, (m) => "\\" + m)}%`;
    conds.push(or(ilike(products.name, term), ilike(products.shortDescription, term), ilike(products.description, term))!);
  }
  if (opts.categorySlug) {
    conds.push(sql`${products.categoryId} = (select ${categories.id} from ${categories} where ${categories.slug} = ${opts.categorySlug})`);
  }
  if (opts.categoryId) conds.push(eq(products.categoryId, opts.categoryId));
  if (opts.excludeId) conds.push(sql`${products.id} <> ${opts.excludeId}`);
  if (opts.filter === "sale") conds.push(and(isNotNull(products.salePriceCents), lt(products.salePriceCents, products.priceCents))!);
  if (opts.filter === "featured") conds.push(eq(products.featured, true));

  const effective = sql`least(${products.salePriceCents}, ${products.priceCents})`;
  const sold = sql`(select coalesce(sum(${orderItems.quantity}), 0) from ${orderItems} where ${orderItems.productId} = ${products.id})`;
  const orderBy =
    opts.sort === "price_asc"
      ? [asc(effective), asc(products.id)]
      : opts.sort === "price_desc"
        ? [desc(effective), asc(products.id)]
        : opts.sort === "name"
          ? [asc(products.name)]
          : opts.sort === "popular"
            ? [desc(products.featured), desc(sold), desc(products.createdAt), desc(products.id)]
            : [desc(products.createdAt), desc(products.id)];

  return db
    .select(publicFields)
    .from(products)
    .where(and(...conds))
    .orderBy(...orderBy)
    .limit(opts.limit ?? 100);
}

export async function listCategories() {
  await ensureSeeded();
  return db
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      description: categories.description,
      image: categories.image,
      productCount: sql<number>`(select count(*) from ${products} where ${products.categoryId} = ${categories.id} and ${products.active} = true)`.mapWith(Number),
    })
    .from(categories)
    .orderBy(asc(categories.sortOrder), asc(categories.name));
}

export async function getProductBySlug(slug: string) {
  await ensureSeeded();
  const [row] = await db
    .select({
      ...publicFields,
      description: products.description,
      options: products.options,
      categoryName: categories.name,
      categorySlug: categories.slug,
    })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.slug, slug), eq(products.active, true)))
    .limit(1);
  return row ?? null;
}

export async function getRatingSummaries(ids: number[]) {
  const map = new Map<number, { avg: number; count: number }>();
  if (ids.length === 0) return map;
  const rows = await db
    .select({
      productId: reviews.productId,
      avg: sql<number>`avg(${reviews.rating})`.mapWith(Number),
      count: count(),
    })
    .from(reviews)
    .where(and(inArray(reviews.productId, ids), eq(reviews.status, "approved")))
    .groupBy(reviews.productId);
  for (const r of rows) map.set(r.productId, { avg: r.avg, count: r.count });
  return map;
}

/** Only approved reviews — the storefront never displays fabricated reviews. */
export async function listApprovedReviews(opts: { productId?: number; limit?: number } = {}) {
  const conds: SQL[] = [eq(reviews.status, "approved")];
  if (opts.productId) conds.push(eq(reviews.productId, opts.productId));
  return db
    .select({
      id: reviews.id,
      customerName: reviews.customerName,
      location: reviews.location,
      rating: reviews.rating,
      title: reviews.title,
      body: reviews.body,
      createdAt: reviews.createdAt,
      productName: products.name,
      productSlug: products.slug,
      verified: sql<boolean>`${reviews.orderId} is not null`,
    })
    .from(reviews)
    .innerJoin(products, eq(reviews.productId, products.id))
    .where(and(...conds))
    .orderBy(desc(reviews.createdAt))
    .limit(opts.limit ?? 12);
}
