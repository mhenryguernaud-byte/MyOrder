import { statusInfo } from "@/lib/constants";

export function StatusBadge({ status, lang = "fr" }: { status: string; lang?: "fr" | "en" }) {
  const s = statusInfo(status);
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${s.badge}`}>
      {lang === "fr" ? s.fr : s.en}
    </span>
  );
}
