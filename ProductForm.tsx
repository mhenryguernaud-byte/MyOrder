"use client";

import Link from "next/link";
import { startTransition, useActionState, useRef, useState, type FormEvent } from "react";
import { saveProduct } from "@/app/admin/actions/catalog";
import { AVAILABILITY } from "@/lib/constants";
import type { FormState, ProductOption } from "@/lib/types";
import { centsToInput, formatMoney, parseMoneyToCents } from "@/lib/utils";

export type ProductFormValue = {
  id: number;
  name: string;
  slug: string;
  categoryId: number | null;
  shortDescription: string;
  description: string;
  priceCents: number;
  salePriceCents: number | null;
  availability: string;
  featured: boolean;
  active: boolean;
  images: string[];
  options: ProductOption[];
  aliexpressUrl: string | null;
  supplierCostCents: number | null;
  supplierNotes: string | null;
};

const initial: FormState = {};
const box = "rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200";

export function ProductForm({ product, categories }: { product?: ProductFormValue; categories: { id: number; name: string }[] }) {
  const [state, formAction, pending] = useActionState(saveProduct, initial);
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [options, setOptions] = useState<{ name: string; values: string }[]>(
    () => product?.options.map((o) => ({ name: o.name, values: o.values.join(", ") })) ?? [],
  );
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [price, setPrice] = useState(centsToInput(product?.priceCents));
  const [salePrice, setSalePrice] = useState(centsToInput(product?.salePriceCents));
  const [cost, setCost] = useState(centsToInput(product?.supplierCostCents));
  const [aliUrl, setAliUrl] = useState(product?.aliexpressUrl ?? "");
  const fileRef = useRef<HTMLInputElement>(null);

  const sellCents = parseMoneyToCents(salePrice) ?? parseMoneyToCents(price);
  const costCents = parseMoneyToCents(cost);
  const margin = sellCents !== null && costCents !== null ? sellCents - costCents : null;

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  }

  function addImageUrl() {
    const u = imageUrl.trim();
    if (!u) return;
    if (!/^https?:\/\//i.test(u) && !u.startsWith("/")) {
      setUploadError("Le lien doit commencer par https://");
      return;
    }
    setImages((prev) => [...prev, u].slice(0, 12));
    setImageUrl("");
    setUploadError(null);
  }

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setUploadError(null);
    try {
      for (const file of Array.from(files).slice(0, 12)) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
        const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
        if (!res.ok || !data.url) throw new Error(data.error || "Échec du téléversement");
        const url = data.url;
        setImages((prev) => [...prev, url].slice(0, 12));
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Échec du téléversement");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const move = (i: number, dir: -1 | 1) =>
    setImages((prev) => {
      const j = i + dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const optionsJson = JSON.stringify(
    options
      .map((o) => ({ name: o.name.trim(), values: o.values.split(",").map((v) => v.trim()).filter(Boolean) }))
      .filter((o) => o.name && o.values.length > 0),
  );

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {product && <input type="hidden" name="id" value={product.id} />}
      <input type="hidden" name="images" value={JSON.stringify(images)} />
      <input type="hidden" name="options" value={optionsJson} />

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className={box}>
            <h2 className="mb-4 font-bold text-ink">Informations (en anglais pour les clients)</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label">Nom du produit *</label>
                <input name="name" required defaultValue={product?.name} maxLength={160} className="input" />
              </div>
              <div>
                <label className="label">Identifiant URL (slug)</label>
                <input name="slug" defaultValue={product?.slug} placeholder="généré automatiquement" maxLength={100} className="input" />
              </div>
              <div>
                <label className="label">Catégorie</label>
                <select name="categoryId" defaultValue={product?.categoryId ?? ""} className="input">
                  <option value="">— Aucune —</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="label">Description courte (fiches produits)</label>
                <input name="shortDescription" defaultValue={product?.shortDescription} maxLength={200} className="input" />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Description complète</label>
                <textarea
                  name="description"
                  defaultValue={product?.description}
                  rows={9}
                  maxLength={8000}
                  placeholder="Utilisez des retours à la ligne et des puces (•) pour structurer le texte."
                  className="input"
                />
              </div>
            </div>
          </section>

          <section className={box}>
            <h2 className="font-bold text-ink">Images</h2>
            <p className="mb-4 text-xs text-slate-500">La première image est l&apos;image principale. JPG, PNG, WEBP ou GIF — 5 Mo maximum par image.</p>
            {images.length > 0 && (
              <div className="mb-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
                {images.map((src, i) => (
                  <div key={src + i} className="relative overflow-hidden rounded-xl ring-1 ring-slate-200">
                    <img src={src} alt="" className="aspect-square w-full object-cover" />
                    {i === 0 && <span className="absolute top-1.5 left-1.5 rounded bg-ink px-1.5 py-0.5 text-[10px] font-bold text-white">Principale</span>}
                    <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/55 p-1">
                      <button type="button" onClick={() => move(i, -1)} className="rounded px-1.5 text-xs text-white" aria-label="Déplacer à gauche">
                        ←
                      </button>
                      <button type="button" onClick={() => setImages((prev) => prev.filter((_, j) => j !== i))} className="rounded px-1.5 text-xs text-white">
                        Retirer
                      </button>
                      <button type="button" onClick={() => move(i, 1)} className="rounded px-1.5 text-xs text-white" aria-label="Déplacer à droite">
                        →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <input
                ref={fileRef}
                id="file-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                onChange={(e) => onFiles(e.target.files)}
                className="hidden"
              />
              <label htmlFor="file-upload" className="btn-sm cursor-pointer bg-ink px-4 py-2.5 text-white">
                {uploading ? "Téléversement…" : "⬆ Téléverser des images"}
              </label>
              <input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addImageUrl();
                  }
                }}
                placeholder="ou collez un lien d'image https://…"
                className="input min-w-0 flex-1"
              />
              <button type="button" onClick={addImageUrl} className="btn-sm bg-slate-100 px-4 text-ink">
                Ajouter
              </button>
            </div>
            {uploadError && <p className="mt-2 text-sm text-red-600">{uploadError}</p>}
          </section>

          <section className={box}>
            <h2 className="font-bold text-ink">Variantes (couleurs, tailles…)</h2>
            <p className="mb-4 text-xs text-slate-500">Le client devra choisir une valeur pour chaque variante. Séparez les valeurs par des virgules (en anglais : Black, White…).</p>
            <div className="space-y-3">
              {options.map((o, i) => (
                <div key={i} className="grid gap-2 sm:grid-cols-[170px_1fr_auto]">
                  <input
                    value={o.name}
                    onChange={(e) => setOptions((prev) => prev.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                    placeholder="Nom (ex. Color)"
                    className="input"
                  />
                  <input
                    value={o.values}
                    onChange={(e) => setOptions((prev) => prev.map((x, j) => (j === i ? { ...x, values: e.target.value } : x)))}
                    placeholder="Valeurs (ex. Black, White, Pink)"
                    className="input"
                  />
                  <button type="button" onClick={() => setOptions((prev) => prev.filter((_, j) => j !== i))} className="btn-sm bg-red-50 text-red-700">
                    Retirer
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => setOptions((p) => [...p, { name: "Color", values: "" }])} className="btn-sm bg-slate-100 text-ink">
                + Couleur
              </button>
              <button type="button" onClick={() => setOptions((p) => [...p, { name: "Size", values: "S, M, L, XL" }])} className="btn-sm bg-slate-100 text-ink">
                + Taille
              </button>
              <button type="button" onClick={() => setOptions((p) => [...p, { name: "", values: "" }])} className="btn-sm bg-slate-100 text-ink">
                + Autre variante
              </button>
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section className={box}>
            <h2 className="mb-4 font-bold text-ink">Prix (USD)</h2>
            <div className="space-y-3">
              <div>
                <label className="label">Prix de vente *</label>
                <input name="price" value={price} onChange={(e) => setPrice(e.target.value)} required inputMode="decimal" placeholder="29.99" className="input" />
              </div>
              <div>
                <label className="label">Prix promotionnel (facultatif)</label>
                <input
                  name="salePrice"
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  inputMode="decimal"
                  placeholder="Vide = pas de promotion"
                  className="input"
                />
              </div>
            </div>
          </section>

          <section className={box}>
            <h2 className="mb-4 font-bold text-ink">Disponibilité & visibilité</h2>
            <select name="availability" defaultValue={product?.availability ?? "in_stock"} className="input">
              {Object.entries(AVAILABILITY).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.fr}
                </option>
              ))}
            </select>
            <label className="mt-4 flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" name="active" defaultChecked={product ? product.active : true} className="h-4 w-4" />
              Publié (visible dans la boutique)
            </label>
            <label className="mt-2 flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" name="featured" defaultChecked={product?.featured ?? false} className="h-4 w-4" />
              Mettre en avant (« Produits populaires »)
            </label>
          </section>

          <section className="rounded-2xl bg-[#fff5f3] p-6 ring-1 ring-[#ffd5cc]">
            <h2 className="font-bold text-ink">🔒 Fournisseur AliExpress (privé)</h2>
            <p className="mb-4 text-xs text-slate-600">Ces informations ne sont jamais visibles par les clients.</p>
            <div className="space-y-3">
              <div>
                <label className="label">Lien du produit sur AliExpress</label>
                <input
                  name="aliexpressUrl"
                  type="url"
                  value={aliUrl}
                  onChange={(e) => setAliUrl(e.target.value)}
                  placeholder="https://www.aliexpress.com/item/…"
                  className="input"
                />
              </div>
              {/^https?:\/\//i.test(aliUrl) && (
                <a href={aliUrl} target="_blank" rel="noopener noreferrer" className="btn-sm bg-[#ff4747] text-white hover:bg-[#e63e3e]">
                  Ouvrir sur AliExpress ↗
                </a>
              )}
              <div>
                <label className="label">Coût fournisseur estimé (USD)</label>
                <input name="supplierCost" value={cost} onChange={(e) => setCost(e.target.value)} inputMode="decimal" placeholder="ex. 8.50" className="input" />
              </div>
              {margin !== null && (
                <p className={`text-sm font-semibold ${margin >= 0 ? "text-emerald-700" : "text-red-600"}`}>Marge brute estimée : {formatMoney(margin)} / unité</p>
              )}
              <div>
                <label className="label">Notes fournisseur</label>
                <textarea
                  name="supplierNotes"
                  defaultValue={product?.supplierNotes ?? ""}
                  rows={3}
                  maxLength={2000}
                  placeholder="Vendeur, variante à choisir, délai…"
                  className="input"
                />
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="sticky bottom-0 z-10 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white/95 px-4 py-4 backdrop-blur sm:px-6">
        <button type="submit" disabled={pending || uploading} className="btn-primary">
          {pending ? "Enregistrement…" : product ? "Enregistrer les modifications" : "Créer le produit"}
        </button>
        <Link href="/admin/products" className="btn-outline">
          Annuler
        </Link>
        {state.error && <p className="text-sm font-medium text-red-600">⚠ {state.error}</p>}
      </div>
    </form>
  );
}
