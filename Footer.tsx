import Link from "next/link";
import { Logo } from "@/components/Logo";
import { PaymentBadges } from "@/components/store/ui";
import { INFO_LINKS } from "@/lib/policies";

export function Footer({
  supportEmail,
  businessInfo,
  categories,
}: {
  supportEmail: string;
  businessInfo: string;
  categories: { name: string; slug: string }[];
}) {
  const year = new Date().getFullYear();
  const care = INFO_LINKS.filter((l) => ["shipping", "returns", "payment", "faq", "contact"].includes(l.slug));
  const company = INFO_LINKS.filter((l) => ["about", "privacy", "terms"].includes(l.slug));
  return (
    <footer className="mt-24 bg-ink text-slate-300">
      <div className="container-x grid gap-10 py-16 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo light />
          <p className="mt-3 text-sm font-semibold text-coral">Your Shopping, Your Way.</p>
          <p className="mt-4 text-sm leading-relaxed text-slate-400">{businessInfo}</p>
          <a href={`mailto:${supportEmail}`} className="mt-4 inline-block text-sm font-medium text-white hover:text-coral">
            ✉ {supportEmail}
          </a>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Shop</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/shop" className="hover:text-white">
                All products
              </Link>
            </li>
            <li>
              <Link href="/shop?filter=new" className="hover:text-white">
                New arrivals
              </Link>
            </li>
            <li>
              <Link href="/shop?filter=sale" className="hover:text-white">
                Deals
              </Link>
            </li>
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={`/shop?category=${c.slug}`} className="hover:text-white">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Customer care</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/track" className="hover:text-white">
                Track your order
              </Link>
            </li>
            {care.map((l) => (
              <li key={l.slug}>
                <Link href={`/info/${l.slug}`} className="hover:text-white">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Company</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {company.map((l) => (
              <li key={l.slug}>
                <Link href={`/info/${l.slug}`} className="hover:text-white">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <h3 className="mt-8 text-sm font-semibold uppercase tracking-wider text-white">We accept</h3>
          <PaymentBadges className="mt-4" />
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-2 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} MyOder. All rights reserved.</p>
          <p>🔒 No card details are ever collected on this website.</p>
        </div>
      </div>
    </footer>
  );
}
