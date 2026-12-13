"use client";

import { useMemo, useState, useTransition } from "react";
import { createDraftFromCapture, type CaptureDraftInput } from "@/lib/admin/actions/captures.ts";
import { parseScaled } from "@/lib/admin/decimal.ts";
import { UNITS, VAT_RATES } from "@/lib/admin/documents.ts";
import { centsToInput, formatCents, parseCents } from "@/lib/admin/money.ts";
import { computeTotals } from "@/lib/admin/totals.ts";
import { Alert, buttonClass, inputClass } from "../ui";

export interface ReviewLine {
  include: boolean;
  designation: string;
  quantity: string;
  unit: string;
  price: string;
  vat: string;
  catalogId: string;
  /** Texte et prix lus sur la photo (rappel) */
  read: { designation: string; quantity: string | null; priceCents: number | null } | null;
  /** Ressemblance avec l'article proposé (0 à 1) */
  score: number | null;
}

export interface ReviewCatalogItem {
  id: string;
  designation: string;
  unit: string;
  unit_price_cents: number;
  vat_rate: string;
}

export interface ReviewNewClient {
  kind: "societe" | "particulier";
  name: string;
  ice: string;
  phone: string;
  email: string;
  address: string;
  city: string;
}

const decimalInput = (v: string) => v.replace(".", ",");

let seed = 0;
const key = () => `r${++seed}`;

export function CaptureReview({
  captureId,
  initialLines,
  clients,
  catalog,
  suggestedClientId,
  suggestion,
  newClient,
  initialTitle,
  initialReference,
}: {
  captureId: string;
  initialLines: ReviewLine[];
  clients: { id: string; name: string }[];
  catalog: ReviewCatalogItem[];
  suggestedClientId: string | null;
  suggestion: string | null;
  newClient: ReviewNewClient;
  initialTitle: string;
  initialReference: string;
}) {
  const [lines, setLines] = useState(() => initialLines.map((l) => ({ ...l, key: key() })));
  const [clientMode, setClientMode] = useState<"existing" | "new">(suggestedClientId || !newClient.name ? "existing" : "new");
  const [clientId, setClientId] = useState(suggestedClientId ?? "");
  const [nc, setNc] = useState(newClient);
  const [title, setTitle] = useState(initialTitle);
  const [reference, setReference] = useState(initialReference);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const byId = useMemo(() => new Map(catalog.map((c) => [c.id, c])), [catalog]);

  const included = lines.filter((l) => l.include);
  const totals = useMemo(
    () =>
      computeTotals(
        included.map((l) => ({
          kind: "article" as const,
          quantity: parseScaled(l.quantity, 3) === null ? "0" : l.quantity,
          unitPriceCents: Math.max(0, parseCents(l.price) ?? 0),
          vatRate: parseScaled(l.vat, 2) === null ? "0" : l.vat,
        })),
      ),
    [included],
  );

  const update = (k: string, patch: Partial<ReviewLine>) => setLines((ls) => ls.map((l) => (l.key === k ? { ...l, ...patch } : l)));

  const pickCatalog = (k: string, id: string) => {
    const item = byId.get(id);
    update(
      k,
      item
        ? { catalogId: id, designation: item.designation, unit: item.unit, price: centsToInput(item.unit_price_cents), vat: decimalInput(item.vat_rate) }
        : { catalogId: "" },
    );
  };

  function submit() {
    setError(null);
    if (!included.length) return setError("Gardez au moins une ligne.");
    for (const [i, l] of included.entries()) {
      if (!l.designation.trim()) return setError(`Ligne ${i + 1} : désignation requise.`);
      const q = parseScaled(l.quantity, 3);
      if (q === null || q <= 0n) return setError(`Ligne ${i + 1} (« ${l.designation.slice(0, 40)} ») : quantité invalide.`);
      const p = l.price.trim() ? parseCents(l.price) : 0;
      if (p === null || p < 0) return setError(`Ligne ${i + 1} : prix invalide.`);
      const v = parseScaled(l.vat, 2);
      if (v === null || v < 0n || v > 10000n) return setError(`Ligne ${i + 1} : taux de TVA invalide.`);
    }
    if (clientMode === "existing" && !clientId) return setError("Choisissez le client, ou créez-le.");
    if (clientMode === "new" && !nc.name.trim()) return setError("Nom du nouveau client requis.");

    const payload: CaptureDraftInput = {
      captureId,
      client:
        clientMode === "existing"
          ? { mode: "existing", id: clientId }
          : { mode: "new", kind: nc.kind, name: nc.name, ice: nc.ice || null, phone: nc.phone || null, email: nc.email || null, address: nc.address || null, city: nc.city || null },
      title: title || null,
      clientReference: reference || null,
      lines: included.map((l) => ({
        designation: l.designation,
        quantity: l.quantity,
        unit: l.unit || null,
        unit_price_cents: l.price.trim() ? (parseCents(l.price) ?? 0) : 0,
        vat_rate: l.vat,
        catalog_item_id: l.catalogId || null,
      })),
    };
    start(async () => {
      const result = await createDraftFromCapture(payload);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <form
      className="grid gap-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <section className="grid gap-3 rounded-[2px] border border-beton-3 bg-beton-2/60 p-4">
        <h2 className="font-semibold">Client</h2>
        {suggestion ? <p className="text-xs text-encre-2">{suggestion}</p> : null}
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2">
            <input type="radio" className="accent-lime" checked={clientMode === "existing"} onChange={() => setClientMode("existing")} /> Client existant
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" className="accent-lime" checked={clientMode === "new"} onChange={() => setClientMode("new")} /> Nouveau client
          </label>
        </div>
        {clientMode === "existing" ? (
          <select aria-label="Client" className={inputClass} value={clientId} onChange={(e) => setClientId(e.target.value)}>
            <option value="">Choisir…</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 sm:col-span-2">
              <span className="text-xs text-encre-2">Nom ou raison sociale *</span>
              <input className={inputClass} value={nc.name} onChange={(e) => setNc({ ...nc, name: e.target.value })} />
            </label>
            <label className="grid gap-1">
              <span className="text-xs text-encre-2">Type</span>
              <select className={inputClass} value={nc.kind} onChange={(e) => setNc({ ...nc, kind: e.target.value === "particulier" ? "particulier" : "societe" })}>
                <option value="societe">Société</option>
                <option value="particulier">Particulier</option>
              </select>
            </label>
            <label className="grid gap-1">
              <span className="text-xs text-encre-2">ICE (15 chiffres)</span>
              <input className={inputClass} inputMode="numeric" value={nc.ice} onChange={(e) => setNc({ ...nc, ice: e.target.value })} />
            </label>
            <label className="grid gap-1">
              <span className="text-xs text-encre-2">Téléphone</span>
              <input className={inputClass} type="tel" value={nc.phone} onChange={(e) => setNc({ ...nc, phone: e.target.value })} />
            </label>
            <label className="grid gap-1">
              <span className="text-xs text-encre-2">E-mail</span>
              <input className={inputClass} type="email" value={nc.email} onChange={(e) => setNc({ ...nc, email: e.target.value })} />
            </label>
            <label className="grid gap-1">
              <span className="text-xs text-encre-2">Adresse</span>
              <input className={inputClass} value={nc.address} onChange={(e) => setNc({ ...nc, address: e.target.value })} />
            </label>
            <label className="grid gap-1">
              <span className="text-xs text-encre-2">Ville</span>
              <input className={inputClass} value={nc.city} onChange={(e) => setNc({ ...nc, city: e.target.value })} />
            </label>
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1">
            <span className="text-xs text-encre-2">Objet du devis</span>
            <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="grid gap-1">
            <span className="text-xs text-encre-2">Référence client (n° de BC…)</span>
            <input className={inputClass} value={reference} onChange={(e) => setReference(e.target.value)} />
          </label>
        </div>
      </section>

      <section aria-label="Lignes lues" className="grid gap-2">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">
            Lignes <span className="text-encre-2">({included.length} retenue{included.length > 1 ? "s" : ""} sur {lines.length})</span>
          </h2>
        </div>
        <ol className="grid gap-2">
          {lines.map((l, i) => {
            const qtyBad = parseScaled(l.quantity, 3) === null || (parseScaled(l.quantity, 3) ?? 0n) <= 0n;
            const priceBad = l.price.trim() !== "" && parseCents(l.price) === null;
            return (
              <li key={l.key} className={`rounded-[2px] border p-3 ${l.include ? "border-beton-3 bg-beton-2/60" : "border-beton-3/50 opacity-60"}`}>
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    aria-label={`Garder la ligne ${i + 1}`}
                    className="mt-2.5 size-5 shrink-0 accent-lime"
                    checked={l.include}
                    onChange={(e) => update(l.key, { include: e.target.checked })}
                  />
                  <div className="grid min-w-0 flex-1 gap-2">
                    <input aria-label="Désignation" className={inputClass} value={l.designation} onChange={(e) => update(l.key, { designation: e.target.value })} />
                    {l.read ? (
                      <p className="text-xs text-encre-2">
                        Lu sur la photo : « {l.read.designation} »{l.read.quantity ? ` · qté ${decimalInput(l.read.quantity)}` : ""}
                        {l.read.priceCents !== null ? ` · ${formatCents(l.read.priceCents)} MAD` : ""}
                      </p>
                    ) : null}
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <label className="grid gap-0.5">
                        <span className="text-xs text-encre-2">Quantité{qtyBad ? " (à vérifier)" : ""}</span>
                        <input className={inputClass} inputMode="decimal" aria-invalid={qtyBad || undefined} value={l.quantity} onChange={(e) => update(l.key, { quantity: e.target.value })} />
                      </label>
                      <label className="grid gap-0.5">
                        <span className="text-xs text-encre-2">Unité</span>
                        <input className={inputClass} list="review-units" value={l.unit} onChange={(e) => update(l.key, { unit: e.target.value })} />
                      </label>
                      <label className="grid gap-0.5">
                        <span className="text-xs text-encre-2">PU HT{l.price.trim() ? "" : " (à compléter)"}</span>
                        <input className={inputClass} inputMode="decimal" placeholder="0,00" aria-invalid={priceBad || undefined} value={l.price} onChange={(e) => update(l.key, { price: e.target.value })} />
                      </label>
                      <label className="grid gap-0.5">
                        <span className="text-xs text-encre-2">TVA %</span>
                        <input className={inputClass} inputMode="decimal" list="review-vat" value={l.vat} onChange={(e) => update(l.key, { vat: e.target.value })} />
                      </label>
                    </div>
                    {catalog.length ? (
                      <label className="grid gap-0.5">
                        <span className="text-xs text-encre-2">
                          Article du catalogue
                          {l.catalogId && l.score !== null ? ` (proposé, ressemblance ${Math.round(l.score * 100)} %)` : ""}
                        </span>
                        <select className={inputClass} value={l.catalogId} onChange={(e) => pickCatalog(l.key, e.target.value)}>
                          <option value="">— Aucun (ligne libre) —</option>
                          {catalog.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.designation} — {formatCents(c.unit_price_cents)} / {c.unit}
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        <button
          type="button"
          className={`${buttonClass.secondary} justify-self-start`}
          onClick={() =>
            setLines((ls) => [...ls, { key: key(), include: true, designation: "", quantity: "1", unit: "u", price: "", vat: "20", catalogId: "", read: null, score: null }])
          }
        >
          + Ajouter une ligne
        </button>
        <datalist id="review-units">
          {UNITS.map((u) => (
            <option key={u} value={u} />
          ))}
        </datalist>
        <datalist id="review-vat">
          {VAT_RATES.map((r) => (
            <option key={r} value={r} />
          ))}
        </datalist>
      </section>

      <div className="flex flex-wrap items-baseline justify-end gap-x-4 gap-y-1 tabular-nums">
        <span className="text-encre-2">Total HT {formatCents(totals.htCents)}</span>
        <span className="text-base font-semibold">Total TTC {formatCents(totals.ttcCents)} MAD</span>
      </div>

      {error ? <Alert>{error}</Alert> : null}
      <div className="sticky bottom-0 -mx-4 grid gap-1 border-t border-beton-3 bg-beton/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
        <button type="submit" className={`${buttonClass.primary} py-3 text-base`} disabled={pending}>
          {pending ? "Création…" : "Créer le brouillon de devis"}
        </button>
        <p className="text-center text-xs text-encre-2">Brouillon uniquement (il reçoit son numéro DEV à la création) : vous le relisez dans l&apos;éditeur, rien n&apos;est envoyé au client.</p>
      </div>
    </form>
  );
}
