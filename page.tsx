import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/client";
import { Logo } from "@/components/Logo";
import { getAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Connexion administrateur | MyOder", robots: { index: false, follow: false } };

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <div className="grid min-h-screen place-items-center bg-ink px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <Logo light size="lg" />
          <p className="mt-3 text-sm text-slate-300">Espace administrateur sécurisé</p>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
          <h1 className="mb-6 text-xl font-bold text-ink">Connexion</h1>
          <LoginForm />
        </div>
        <p className="mt-6 text-center text-xs text-slate-400">Accès réservé à l&apos;administrateur. Toutes les connexions sont enregistrées.</p>
      </div>
    </div>
  );
}
