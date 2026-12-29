export function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="14" fill="#0B1F3A" />
      <path d="M18 18v-3a6 6 0 0 1 12 0v3" fill="none" stroke="#FF6B4A" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M12.5 19.5h23l-1.7 16.4a3.2 3.2 0 0 1-3.2 2.9H17.4a3.2 3.2 0 0 1-3.2-2.9L12.5 19.5Z" fill="#FFFFFF" />
      <path
        d="M18.6 33.5v-8.2l5.4 5.6 5.4-5.6v8.2"
        fill="none"
        stroke="#0B1F3A"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** MyOder logo: shopping-bag monogram + wordmark. */
export function Logo({ light = false, size = "md" }: { light?: boolean; size?: "sm" | "md" | "lg" }) {
  const mark = size === "lg" ? "h-12 w-12" : size === "sm" ? "h-8 w-8" : "h-10 w-10";
  const text = size === "lg" ? "text-3xl" : size === "sm" ? "text-xl" : "text-2xl";
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark className={`${mark} ${light ? "rounded-[14px] ring-1 ring-white/25" : ""}`} />
      <span className={`${text} font-extrabold leading-none tracking-tight ${light ? "text-white" : "text-ink"}`}>
        My<span className="text-coral">Oder</span>
      </span>
    </span>
  );
}
