import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <Link href="/" aria-label="MyOder home">
          <Logo size="lg" />
        </Link>
        <p className="mt-10 text-sm font-semibold uppercase tracking-[0.14em] text-coral">Error 404</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Page not found</h1>
        <p className="mx-auto mt-3 max-w-md text-slate-600">The page you&apos;re looking for doesn&apos;t exist or has been moved.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/" className="btn-primary">
            Back to home
          </Link>
          <Link href="/shop" className="btn-outline">
            Browse the shop
          </Link>
        </div>
      </div>
    </div>
  );
}
