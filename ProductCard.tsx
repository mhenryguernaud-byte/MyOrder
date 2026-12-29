import Link from "next/link";
import { Stars } from "@/components/store/ui";
import type { PublicProduct } from "@/lib/types";
import { discountPercent, effectivePriceCents, formatMoney } from "@/lib/utils";

export function ProductCard({ product, rating }: { product: PublicProduct; rating?: { avg: number; count: number } }) {
  const price = effectivePriceCents(product);
  const off = discountPercent(product);
  return (
    <Link
      href={`/product/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/70 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-300/40"
    >
      <div className="relative aspect-square overflow-hidden bg-mist">
        {product.images[0] ? (
          <img
            src={product.images[0]}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full place-items-center text-sm text-slate-400">No image</div>
        )}
        {off > 0 && <span className="absolute top-3 left-3 rounded-full bg-coral px-2.5 py-1 text-xs font-bold text-white">-{off}%</span>}
        {product.availability === "out_of_stock" && (
          <span className="absolute top-3 right-3 rounded-full bg-ink/85 px-2.5 py-1 text-xs font-semibold text-white">Sold out</span>
        )}
        {product.availability === "low_stock" && (
          <span className="absolute top-3 right-3 rounded-full bg-amber-400 px-2.5 py-1 text-xs font-semibold text-ink">Few left</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <h3 className="line-clamp-2 font-semibold leading-snug text-ink">{product.name}</h3>
        {rating && rating.count > 0 && (
          <span className="flex items-center gap-1.5 text-xs text-slate-500">
            <Stars value={rating.avg} className="h-3.5 w-3.5" /> ({rating.count})
          </span>
        )}
        <p className="line-clamp-2 text-sm text-slate-500">{product.shortDescription}</p>
        <div className="mt-auto flex items-baseline gap-2 pt-2">
          <span className="text-lg font-bold text-ink">{formatMoney(price)}</span>
          {off > 0 && <span className="text-sm text-slate-400 line-through">{formatMoney(product.priceCents)}</span>}
        </div>
      </div>
    </Link>
  );
}
