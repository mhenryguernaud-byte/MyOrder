import Link from "next/link";

export function Stars({ value, className = "h-4 w-4" }: { value: number; className?: string }) {
  const rounded = Math.round(value);
  return (
    <span className="inline-flex" role="img" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className={`${className} ${i <= rounded ? "text-amber-400" : "text-slate-200"}`}>
          <path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8L10 1.6z" />
        </svg>
      ))}
    </span>
  );
}

export function PaymentBadges({ className = "" }: { className?: string }) {
  const base = "inline-flex h-8 items-center gap-1 rounded-md bg-white px-2.5 text-xs font-bold shadow-sm ring-1 ring-slate-200";
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <span className={`${base} italic tracking-tight text-[#1a1f71]`}>VISA</span>
      <span className={base}>
        <span className="flex">
          <span className="h-4 w-4 rounded-full bg-[#eb001b]" />
          <span className="-ml-2 h-4 w-4 rounded-full bg-[#f79e1b] opacity-90" />
        </span>
        <span className="text-slate-800">mastercard</span>
      </span>
      <span className={`${base} text-[#26a17b]`}>₮ USDT</span>
      <span className={`${base} text-[#f7931a]`}>₿ Bitcoin</span>
      <span className={`${base} text-[#627eea]`}>Ξ Ethereum</span>
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  href,
  linkLabel = "View all",
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="text-sm font-semibold uppercase tracking-[0.14em] text-coral">{eyebrow}</p>}
        <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{title}</h2>
        {subtitle && <p className="mt-2 max-w-2xl text-slate-600">{subtitle}</p>}
      </div>
      {href && (
        <Link href={href} className="text-sm font-semibold text-ink underline-offset-4 hover:text-coral hover:underline">
          {linkLabel} →
        </Link>
      )}
    </div>
  );
}
