"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActionState, useEffect, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { login, logout } from "@/app/admin/actions/auth";
import { Logo } from "@/components/Logo";
import type { FormState } from "@/lib/types";

const LINKS = [
  { href: "/admin", label: "Tableau de bord", icon: "📊" },
  { href: "/admin/orders", label: "Commandes", icon: "🧾" },
  { href: "/admin/finance", label: "Finances", icon: "💰" },
  { href: "/admin/products", label: "Produits", icon: "🛍️" },
  { href: "/admin/categories", label: "Catégories", icon: "🗂️" },
  { href: "/admin/payments", label: "Moyens de paiement", icon: "💳" },
  { href: "/admin/reviews", label: "Avis clients", icon: "⭐" },
  { href: "/admin/activity", label: "Historique & e-mails", icon: "🕘" },
  { href: "/admin/settings", label: "Paramètres", icon: "⚙️" },
];

export function AdminNav({ email }: { email: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <>
      <div className="flex items-center justify-between bg-ink px-4 py-3 lg:hidden">
        <Link href="/admin">
          <Logo light size="sm" />
        </Link>
        <button type="button" onClick={() => setOpen((v) => !v)} className="rounded-lg px-3 py-2 text-sm font-semibold text-white ring-1 ring-white/20" aria-expanded={open}>
          {open ? "Fermer" : "Menu"}
        </button>
      </div>
      <aside className={`${open ? "block" : "hidden"} bg-ink text-slate-300 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:overflow-y-auto`}>
        <div className="hidden px-6 pt-7 pb-4 lg:block">
          <Link href="/admin">
            <Logo light />
          </Link>
          <p className="mt-2 text-xs text-slate-400">Espace administrateur</p>
        </div>
        <nav className="space-y-1 px-3 py-3">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive(l.href) ? "bg-white/10 text-white" : "hover:bg-white/5 hover:text-white"}`}
            >
              <span aria-hidden="true">{l.icon}</span>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto border-t border-white/10 px-6 py-5 text-xs">
          <p className="truncate text-slate-400">Connecté : {email}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/" target="_blank" className="rounded-lg bg-white/10 px-3 py-2 font-semibold text-white hover:bg-white/20">
              Voir la boutique ↗
            </Link>
            <form action={logout}>
              <button className="rounded-lg px-3 py-2 font-semibold text-slate-300 ring-1 ring-white/20 hover:text-white">Déconnexion</button>
            </form>
          </div>
        </div>
      </aside>
    </>
  );
}

export function SubmitButton({
  children,
  className = "btn-sm bg-ink text-white hover:bg-ink-soft",
  pendingText = "Enregistrement…",
  name,
  value,
  disabled,
}: {
  children: ReactNode;
  className?: string;
  pendingText?: string;
  name?: string;
  value?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" name={name} value={value} disabled={pending || disabled} className={className}>
      {pending ? pendingText : children}
    </button>
  );
}

export function ConfirmButton({
  children,
  message,
  className = "btn-sm bg-red-50 text-red-700 hover:bg-red-100",
}: {
  children: ReactNode;
  message: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {pending ? "…" : children}
    </button>
  );
}

export function CopyButton({ text, label = "Copier" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          /* clipboard unavailable */
        }
      }}
      className="shrink-0 rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
    >
      {copied ? "Copié ✓" : label}
    </button>
  );
}

const initial: FormState = {};

export function LoginForm() {
  const [state, action, pending] = useActionState(login, initial);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="email" className="label">
          E-mail
        </label>
        <input id="email" name="email" type="email" autoComplete="username" required className="input" />
      </div>
      <div>
        <label htmlFor="password" className="label">
          Mot de passe
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
      </div>
      {state.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <button disabled={pending} className="btn-dark w-full">
        {pending ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
