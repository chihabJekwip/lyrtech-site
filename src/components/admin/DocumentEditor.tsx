"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { saveDocumentAction, type DraftInput } from "@/lib/admin/actions/documents.ts";
import {
  DOCUMENT_TYPES,
  INVOICE_KIND_LABELS,
  PAYMENT_METHOD_LABELS,
  TRADE_LABELS,
  UNITS,
  VAT_RATES,
  type DocumentType,
  type InvoiceKind,
  type Trade,
} from "@/lib/admin/documents.ts";
import { RETENTION_BASE_LABELS, type RetentionBase } from "@/lib/admin/retention.ts";
import { validateSchedule } from "@/lib/admin/schedule.ts";
import { addDays } from "@/lib/admin/format.ts";
import { centsToInput, formatCents, formatRate, parseCents } from "@/lib/admin/money.ts";
import { parseScaled, scaledToString } from "@/lib/admin/decimal.ts";
import { computeTotals, type LineKind } from "@/lib/admin/totals.ts";
import type { CatalogItemRow } from "@/lib/admin/types.ts";
import { ScheduleEditor, scheduleStateFrom } from "./ScheduleEditor";
import { Alert, Field, buttonClass, inputClass } from "./ui";

export interface EditorLine {
  kind: LineKind;
  designation: string;
  description: string | null;
  quantity: string;
  unit: string | null;
  unit_price_cents: number;
  discount_pct: string;
  vat_rate: string;
  catalog_item_id: string | null;
}

export interface EditorInitial extends Omit<DraftInput, "lines"> {
  number: string | null;
  lines: EditorLine[];
  /** Facture calculée par la base (acompte, situation, solde) : lignes en lecture seule */
  invoiceKind?: InvoiceKind | null;
  /** Avenant : chantier et client fixés par le devis d'origine */
  amendmentOf?: string | null;
  /** Facture d'un marché : retenue prévue au devis d'origine */
  contractRetention?: { pct: string; capPct: string | null; base: RetentionBase } | null;
}

interface LineState {
  key: string;
  kind: LineKind;
  designation: string;
  description: string;
  showDescription: boolean;
  quantity: string;
  unit: string;
  price: string;
  discount: string;
  vat: string;
  catalogItemId: string | null;
}

let keySeed = 0;
const newKey = () => `l${++keySeed}`;
/** « 1.500 » -> « 1,5 » ; « 20.00 » -> « 20 » */
const decimalInput = (v: string | number) => {
  const s = parseScaled(v, 3);
  return s === null ? "" : scaledToString(s, 3).replace(".", ",");
};

function toState(l: EditorLine): LineState {
  return {
    key: newKey(),
    kind: l.kind,
    designation: l.designation,
    description: l.description ?? "",
    showDescription: !!l.description,
    quantity: l.kind === "article" || l.kind === "deduction" ? decimalInput(l.quantity) : "1",
    unit: l.unit ?? "",
    price: l.kind === "article" || l.kind === "deduction" ? centsToInput(l.unit_price_cents) : "",
    discount: Number(l.discount_pct) ? decimalInput(l.discount_pct) : "",
    vat: decimalInput(l.vat_rate),
    catalogItemId: l.catalog_item_id,
  };
}

const blank = (kind: LineKind, vat = "20"): LineState => ({
  key: newKey(),
  kind,
  designation: "",
  description: "",
  showDescription: kind === "texte",
  quantity: "1",
  unit: kind === "article" ? "u" : "",
  price: "",
  discount: "",
  vat,
  catalogItemId: null,
});

const cell = "rounded-[2px] border border-transparent bg-transparent px-1.5 py-1 hover:border-beton-3 focus:border-lime focus:bg-beton-2 focus:outline-none aria-[invalid=true]:border-red-400";

export function DocumentEditor({
  initial,
  clients,
  projects,
  catalog,
  defaults,
}: {
  initial: EditorInitial;
  clients: { id: string; name: string; archived: boolean }[];
  projects: { id: string; name: string; client_id: string }[];
  catalog: CatalogItemRow[];
  defaults: { quoteValidityDays: number; invoiceDueDays: number };
}) {
  const type = initial.type as DocumentType;
  const config = DOCUMENT_TYPES[type];
  const [header, setHeader] = useState({
    client_id: initial.client_id ?? "",
    project_id: initial.project_id ?? "",
    title: initial.title ?? "",
    issue_date: initial.issue_date ?? "",
    valid_until: initial.valid_until ?? "",
    due_date: initial.due_date ?? "",
    service_date: initial.service_date ?? "",
    payment_method: initial.payment_method ?? "",
    client_reference: initial.client_reference ?? "",
    intro: initial.intro ?? "",
    conditions: initial.conditions ?? "",
    payment_terms: initial.payment_terms ?? "",
    notes: initial.notes ?? "",
    internal_note: initial.internal_note ?? "",
  });
  const [touched, setTouched] = useState({ valid_until: !!initial.id, due_date: !!initial.id });
  const computedKind = initial.invoiceKind && initial.invoiceKind !== "standard" ? initial.invoiceKind : null;
  const locked = !!initial.amendmentOf || !!computedKind;
  const withSchedule = (type === "devis" || type === "bon_commande" || (type === "facture" && !computedKind));
  const [schedule, setSchedule] = useState(() => scheduleStateFrom(initial.schedule_model, initial.schedule));
  const [retention, setRetention] = useState({
    enabled: !!initial.retention_pct,
    pct: initial.retention_pct ? decimalInput(initial.retention_pct) : "",
    cap: initial.retention_cap_pct ? decimalInput(initial.retention_cap_pct) : "",
    base: (initial.retention_base ?? "ttc") as RetentionBase,
  });
  const [retentionEnabled, setRetentionEnabled] = useState(!!initial.retention_enabled);
  const [order, setOrder] = useState({ number: initial.client_order_number ?? "", date: initial.client_order_date ?? "" });
  const [lines, setLines] = useState<LineState[]>(() => (initial.lines.length ? initial.lines.map(toState) : [blank("article")]));
  const [error, setError] = useState<string | null>(null);
  const [invalid, setInvalid] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const [catalogPick, setCatalogPick] = useState("");

  const set = (name: keyof typeof header, value: string) => {
    setHeader((h) => {
      const next = { ...h, [name]: value };
      if (name === "client_id" && !projects.some((p) => p.id === h.project_id && p.client_id === value)) next.project_id = "";
      if (name === "issue_date" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
        if (type === "devis" && !touched.valid_until) next.valid_until = addDays(value, defaults.quoteValidityDays);
        if (type === "facture" && !touched.due_date) next.due_date = addDays(value, defaults.invoiceDueDays);
      }
      return next;
    });
  };

  const amounts = useMemo(
    () =>
      lines.map((l) => ({
        kind: l.kind,
        quantity: parseScaled(l.quantity, 3) === null ? "0" : l.quantity,
        unitPriceCents: l.kind === "deduction" ? (parseCents(l.price) ?? 0) : Math.max(0, parseCents(l.price) ?? 0),
        discountPct: parseScaled(l.discount || "0", 2) === null ? "0" : l.discount || "0",
        vatRate: parseScaled(l.vat || "0", 2) === null ? "0" : l.vat || "0",
      })),
    [lines],
  );
  const totals = useMemo(() => computeTotals(amounts), [amounts]);

  const update = (key: string, patch: Partial<LineState>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const remove = (key: string) => setLines((ls) => (ls.length > 1 ? ls.filter((l) => l.key !== key) : ls));
  const move = (index: number, delta: number) =>
    setLines((ls) => {
      const j = index + delta;
      if (j < 0 || j >= ls.length) return ls;
      const next = [...ls];
      [next[index], next[j]] = [next[j], next[index]];
      return next;
    });
  const duplicate = (index: number) => setLines((ls) => [...ls.slice(0, index + 1), { ...ls[index], key: newKey() }, ...ls.slice(index + 1)]);
  const append = (line: LineState) => setLines((ls) => [...ls, line]);

  const addFromCatalog = (id: string) => {
    const item = catalog.find((c) => c.id === id);
    if (!item) return;
    const line: LineState = {
      ...blank("article"),
      designation: item.designation,
      description: item.description ?? "",
      showDescription: !!item.description,
      unit: item.unit,
      price: centsToInput(item.unit_price_cents),
      vat: decimalInput(item.vat_rate),
      catalogItemId: item.id,
    };
    // Remplace la première ligne si elle est encore vide
    setLines((ls) => (ls.length === 1 && ls[0].kind === "article" && !ls[0].designation && !ls[0].price ? [line] : [...ls, line]));
    setCatalogPick("");
  };

  const catalogGroups = useMemo(() => {
    const groups = new Map<string, CatalogItemRow[]>();
    for (const item of catalog) {
      const g = item.trade ? TRADE_LABELS[item.trade as Trade] : "Sans métier";
      groups.set(g, [...(groups.get(g) ?? []), item]);
    }
    return [...groups.entries()];
  }, [catalog]);

  const clientProjects = projects.filter((p) => p.client_id === header.client_id);

  function validate(): string | null {
    const bad = new Set<string>();
    if (!header.client_id) bad.add("client_id");
    if (!computedKind) lines.forEach((l) => {
      if (l.kind !== "texte" && !l.designation.trim()) bad.add(`${l.key}:designation`);
      if (l.kind === "article") {
        const q = parseScaled(l.quantity, 3);
        if (q === null || q < 0n) bad.add(`${l.key}:quantity`);
        const p = parseCents(l.price);
        if (p === null || p < 0) bad.add(`${l.key}:price`);
        const d = parseScaled(l.discount || "0", 2);
        if (d === null || d < 0n || d > 10000n) bad.add(`${l.key}:discount`);
        const v = parseScaled(l.vat || "0", 2);
        if (v === null || v < 0n || v > 10000n) bad.add(`${l.key}:vat`);
      }
    });
    setInvalid(bad);
    if (bad.has("client_id")) return "Choisissez un client.";
    if (bad.size) return "Vérifiez les cellules signalées en rouge.";
    if (!computedKind && !lines.some((l) => l.kind === "article")) return "Ajoutez au moins une ligne chiffrée.";
    if (withSchedule) {
      const errors = validateSchedule(schedule.lines);
      if (errors.length) return errors[0].message;
    }
    if (retention.enabled && type === "devis" && !initial.amendmentOf) {
      const p = parseScaled(retention.pct, 2);
      if (p === null || p <= 0n || p > 10000n) return "Retenue de garantie : taux entre 0,01 et 100 %.";
      const c = retention.cap ? parseScaled(retention.cap, 2) : 1n;
      if (c === null || c <= 0n || c > 10000n) return "Retenue de garantie : plafond entre 0,01 et 100 %.";
    }
    return null;
  }

  function submit() {
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    const payload: DraftInput = {
      id: initial.id ?? null,
      type,
      ...header,
      project_id: header.project_id || null,
      ...(withSchedule ? { schedule: schedule.lines, schedule_model: schedule.model || null } : {}),
      ...(type === "devis" && !initial.amendmentOf
        ? { retention_pct: retention.enabled ? retention.pct : null, retention_cap_pct: retention.enabled ? retention.cap || null : null, retention_base: retention.base }
        : {}),
      ...(initial.contractRetention ? { retention_enabled: retentionEnabled } : {}),
      client_order_number: order.number || null,
      client_order_date: order.date || null,
      lines: computedKind ? null : lines.map((l) => ({
        kind: l.kind,
        designation: l.designation,
        description: l.showDescription ? l.description : null,
        quantity: l.kind === "article" ? l.quantity : "0",
        unit: l.unit || null,
        unit_price_cents: l.kind === "article" ? (parseCents(l.price) ?? 0) : 0,
        discount_pct: l.discount || "0",
        vat_rate: l.vat || "0",
        catalog_item_id: l.catalogItemId,
      })),
    };
    start(async () => {
      const result = await saveDocumentAction(payload);
      if (result?.error) setError(result.error);
    });
  }

  const bad = (k: string) => invalid.has(k) || undefined;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") e.preventDefault();
      }}
      className="grid gap-5"
      noValidate
    >
      <div className="grid gap-4 lg:grid-cols-3">
        <Field label="Client *" name="client_id" hint={<Link href="/lyrtechadmin/clients/nouveau" target="_blank" className="underline">Nouveau client (nouvel onglet)</Link>}>
          <select id="client_id" className={inputClass} value={header.client_id} aria-invalid={bad("client_id")} onChange={(e) => set("client_id", e.target.value)} disabled={locked}>
            <option value="">Choisir…</option>
            {clients
              .filter((c) => !c.archived || c.id === header.client_id)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>
        </Field>
        <Field label="Chantier" name="project_id" hint={header.client_id && !clientProjects.length ? "Aucun chantier pour ce client." : undefined}>
          <select id="project_id" className={inputClass} value={header.project_id} onChange={(e) => set("project_id", e.target.value)} disabled={!header.client_id || locked}>
            <option value="">—</option>
            {clientProjects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Objet" name="title">
          <input id="title" className={inputClass} value={header.title} onChange={(e) => set("title", e.target.value)} placeholder="Ex. : Électricité de la villa" />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Field label={type === "facture" || type === "avoir" ? "Date d'émission" : "Date"} name="issue_date">
          <input id="issue_date" type="date" className={inputClass} value={header.issue_date} onChange={(e) => set("issue_date", e.target.value)} />
        </Field>
        {type === "devis" ? (
          <Field label="Valable jusqu'au" name="valid_until">
            <input
              id="valid_until"
              type="date"
              className={inputClass}
              value={header.valid_until}
              onChange={(e) => {
                setTouched((t) => ({ ...t, valid_until: true }));
                set("valid_until", e.target.value);
              }}
            />
          </Field>
        ) : null}
        {type === "facture" ? (
          <>
            <Field label="Échéance" name="due_date">
              <input
                id="due_date"
                type="date"
                className={inputClass}
                value={header.due_date}
                onChange={(e) => {
                  setTouched((t) => ({ ...t, due_date: true }));
                  set("due_date", e.target.value);
                }}
              />
            </Field>
            <Field label="Date de réalisation" name="service_date" hint="Livraison ou fin des travaux">
              <input id="service_date" type="date" className={inputClass} value={header.service_date} onChange={(e) => set("service_date", e.target.value)} />
            </Field>
          </>
        ) : null}
        {type === "facture" || type === "bon_commande" ? (
          <Field label="Mode de paiement" name="payment_method">
            <select id="payment_method" className={inputClass} value={header.payment_method} onChange={(e) => set("payment_method", e.target.value)}>
              <option value="">—</option>
              {Object.entries(PAYMENT_METHOD_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
        ) : null}
        <Field label="Référence client" name="client_reference" hint="Référence interne du client">
          <input id="client_reference" className={inputClass} value={header.client_reference} onChange={(e) => set("client_reference", e.target.value)} />
        </Field>
      </div>

      {type === "bon_commande" || type === "facture" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Field label="N° du bon de commande du client" name="client_order_number">
            <input id="client_order_number" className={inputClass} value={order.number} onChange={(e) => setOrder((o) => ({ ...o, number: e.target.value }))} />
          </Field>
          <Field label="Date du bon de commande" name="client_order_date">
            <input id="client_order_date" type="date" className={inputClass} value={order.date} onChange={(e) => setOrder((o) => ({ ...o, date: e.target.value }))} />
          </Field>
        </div>
      ) : null}

      <Field label="Introduction (imprimée avant les lignes)" name="intro">
        <textarea id="intro" rows={2} className={inputClass} value={header.intro} onChange={(e) => set("intro", e.target.value)} />
      </Field>

      {computedKind ? (
        <Alert tone="info">
          {INVOICE_KIND_LABELS[computedKind]} : les lignes et les montants sont calculés à partir du devis
          {computedKind === "situation" ? " et de l'avancement saisi" : computedKind === "acompte" ? " et de son échéancier" : ", de ses avenants et des factures déjà émises"} ; seuls
          l&apos;en-tête, les textes et la retenue se modifient ici.
        </Alert>
      ) : null}

      <section aria-label="Lignes" className={`rounded-[2px] border border-beton-3 ${computedKind ? "hidden" : ""}`}>
        <div className="overflow-x-auto">
          <table className="admin-lines w-full min-w-[56rem] border-collapse text-left">
            <thead className="bg-beton-2 text-xs text-encre-2">
              <tr>
                <th className="w-14 px-2 py-2 font-medium" />
                <th className="px-2 py-2 font-medium">Désignation</th>
                <th className="w-20 px-2 py-2 text-right font-medium">Qté</th>
                <th className="w-20 px-2 py-2 font-medium">Unité</th>
                <th className="w-28 px-2 py-2 text-right font-medium">PU HT</th>
                <th className="w-20 px-2 py-2 text-right font-medium">Remise %</th>
                <th className="w-20 px-2 py-2 text-right font-medium">TVA %</th>
                <th className="w-28 px-2 py-2 text-right font-medium">Total HT</th>
                <th className="w-24 px-2 py-2" />
              </tr>
            </thead>
            <tbody>
              {lines.map((l, i) => (
                <tr key={l.key} data-kind={l.kind} className={`border-t border-beton-3/70 align-top ${l.kind === "section" ? "bg-beton-2/80" : ""}`}>
                  <td className="px-1 py-1.5">
                    <div className="flex items-center justify-center text-[0.625rem] text-encre-2">
                      <button type="button" className={`${buttonClass.ghost} px-1 disabled:opacity-30`} onClick={() => move(i, -1)} aria-label="Monter la ligne" disabled={i === 0}>
                        ▲
                      </button>
                      <button type="button" className={`${buttonClass.ghost} px-1 disabled:opacity-30`} onClick={() => move(i, 1)} aria-label="Descendre la ligne" disabled={i === lines.length - 1}>
                        ▼
                      </button>
                    </div>
                  </td>
                  {l.kind === "article" ? (
                    <>
                      <td className="px-1 py-1.5">
                        <input
                          aria-label="Désignation"
                          className={`${cell} w-full`}
                          value={l.designation}
                          aria-invalid={bad(`${l.key}:designation`)}
                          onChange={(e) => update(l.key, { designation: e.target.value })}
                        />
                        {l.showDescription ? (
                          <textarea
                            aria-label="Description"
                            rows={2}
                            className={`${cell} mt-1 w-full text-xs text-encre-2`}
                            value={l.description}
                            placeholder="Description détaillée"
                            onChange={(e) => update(l.key, { description: e.target.value })}
                          />
                        ) : null}
                      </td>
                      <td className="px-1 py-1.5">
                        <input aria-label="Quantité" inputMode="decimal" className={`${cell} w-full text-right tabular-nums`} value={l.quantity} aria-invalid={bad(`${l.key}:quantity`)} onChange={(e) => update(l.key, { quantity: e.target.value })} />
                      </td>
                      <td className="px-1 py-1.5">
                        <input aria-label="Unité" list="editor-units" className={`${cell} w-full`} value={l.unit} onChange={(e) => update(l.key, { unit: e.target.value })} />
                      </td>
                      <td className="px-1 py-1.5">
                        <input aria-label="Prix unitaire HT" inputMode="decimal" className={`${cell} w-full text-right tabular-nums`} value={l.price} placeholder="0,00" aria-invalid={bad(`${l.key}:price`)} onChange={(e) => update(l.key, { price: e.target.value })} />
                      </td>
                      <td className="px-1 py-1.5">
                        <input aria-label="Remise en pourcentage" inputMode="decimal" className={`${cell} w-full text-right tabular-nums`} value={l.discount} placeholder="0" aria-invalid={bad(`${l.key}:discount`)} onChange={(e) => update(l.key, { discount: e.target.value })} />
                      </td>
                      <td className="px-1 py-1.5">
                        <input aria-label="Taux de TVA" inputMode="decimal" list="editor-vat" className={`${cell} w-full text-right tabular-nums`} value={l.vat} aria-invalid={bad(`${l.key}:vat`)} onChange={(e) => update(l.key, { vat: e.target.value })} />
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums">{formatCents(totals.lineHtCents[i] ?? 0)}</td>
                    </>
                  ) : l.kind === "section" ? (
                    <>
                      <td className="px-1 py-1.5" colSpan={6}>
                        <input
                          aria-label="Titre du lot"
                          className={`${cell} w-full font-semibold`}
                          value={l.designation}
                          placeholder="Titre du lot (ex. : Lot 1 – Courant fort)"
                          aria-invalid={bad(`${l.key}:designation`)}
                          onChange={(e) => update(l.key, { designation: e.target.value })}
                        />
                      </td>
                      <td className="px-2 py-2.5 text-right text-xs text-encre-2 tabular-nums">
                        Sous-total
                        <br />
                        <span className="text-sm text-encre">{formatCents(totals.sectionSubtotals[i] ?? 0)}</span>
                      </td>
                    </>
                  ) : (
                    <td className="px-1 py-1.5" colSpan={7}>
                      <textarea
                        aria-label="Texte libre"
                        rows={2}
                        className={`${cell} w-full text-encre-2`}
                        value={l.description}
                        placeholder="Texte libre (commentaire, précision technique…)"
                        onChange={(e) => update(l.key, { description: e.target.value })}
                      />
                    </td>
                  )}
                  <td className="px-1 py-1.5">
                    <div className="flex justify-end gap-0.5">
                      {l.kind === "article" ? (
                        <button type="button" className={buttonClass.ghost} title="Description" aria-label="Afficher ou masquer la description" onClick={() => update(l.key, { showDescription: !l.showDescription })}>
                          ¶
                        </button>
                      ) : null}
                      <button type="button" className={buttonClass.ghost} title="Dupliquer" aria-label="Dupliquer la ligne" onClick={() => duplicate(i)}>
                        ⧉
                      </button>
                      <button type="button" className={buttonClass.ghost} title="Supprimer" aria-label="Supprimer la ligne" onClick={() => remove(l.key)} disabled={lines.length === 1}>
                        ✕
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <datalist id="editor-units">
            {UNITS.map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>
          <datalist id="editor-vat">
            {VAT_RATES.map((r) => (
              <option key={r} value={r} />
            ))}
          </datalist>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-beton-3 bg-beton-2/60 px-3 py-2.5">
          <button type="button" className={buttonClass.secondary} onClick={() => append(blank("article", lines.findLast((l) => l.kind === "article")?.vat ?? "20"))}>
            + Ligne
          </button>
          <button type="button" className={buttonClass.secondary} onClick={() => append(blank("section"))}>
            + Lot
          </button>
          <button type="button" className={buttonClass.secondary} onClick={() => append(blank("texte"))}>
            + Texte
          </button>
          {catalog.length ? (
            <label className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto">
              <span className="text-xs text-encre-2">Depuis le catalogue</span>
              <select
                className={`${inputClass} w-full sm:w-72`}
                value={catalogPick}
                onChange={(e) => {
                  setCatalogPick(e.target.value);
                  addFromCatalog(e.target.value);
                }}
              >
                <option value="">Choisir un article…</option>
                {catalogGroups.map(([group, items]) => (
                  <optgroup key={group} label={group}>
                    {items.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.designation} — {formatCents(item.unit_price_cents)} / {item.unit}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
          ) : (
            <Link href="/lyrtechadmin/catalogue/nouveau" className="ml-auto text-xs text-encre-2 underline">
              Créer des articles de catalogue
            </Link>
          )}
        </div>
      </section>

      {withSchedule ? <ScheduleEditor value={schedule} onChange={setSchedule} ttcCents={totals.ttcCents} /> : null}

      {type === "devis" && !initial.amendmentOf ? (
        <fieldset className="grid gap-3 rounded-[2px] border border-beton-3 p-4">
          <legend className="px-1 font-semibold">Retenue de garantie</legend>
          <label className="flex items-center gap-2">
            <input type="checkbox" className="accent-lime" checked={retention.enabled} onChange={(e) => setRetention((r) => ({ ...r, enabled: e.target.checked }))} />
            Prévoir une retenue de garantie sur les factures de ce marché
          </label>
          {retention.enabled ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Taux (%)" name="retention_pct">
                <input id="retention_pct" inputMode="decimal" className={inputClass} value={retention.pct} onChange={(e) => setRetention((r) => ({ ...r, pct: e.target.value }))} />
              </Field>
              <Field label="Plafond (% du marché, facultatif)" name="retention_cap_pct">
                <input id="retention_cap_pct" inputMode="decimal" className={inputClass} value={retention.cap} onChange={(e) => setRetention((r) => ({ ...r, cap: e.target.value }))} />
              </Field>
              <Field label="Base de calcul" name="retention_base" hint="TTC par défaut : la retenue est prélevée sur la somme payée par le client.">
                <select id="retention_base" className={inputClass} value={retention.base} onChange={(e) => setRetention((r) => ({ ...r, base: e.target.value as RetentionBase }))}>
                  {Object.entries(RETENTION_BASE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          ) : (
            <p className="text-xs text-encre-2">Aucune retenue tant que la case n&apos;est pas cochée.</p>
          )}
        </fieldset>
      ) : null}

      {initial.contractRetention ? (
        <label className="flex items-center gap-2 rounded-[2px] border border-beton-3 p-3">
          <input type="checkbox" className="accent-lime" checked={retentionEnabled} onChange={(e) => setRetentionEnabled(e.target.checked)} />
          Appliquer la retenue de garantie du marché sur cette facture ({formatRate(initial.contractRetention.pct)}, base{" "}
          {initial.contractRetention.base === "ht" ? "HT" : "TTC"}
          {initial.contractRetention.capPct ? `, plafond ${formatRate(initial.contractRetention.capPct)} du marché` : ""})
        </label>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="grid gap-4">
          {type === "devis" || type === "bon_commande" ? (
            <Field label="Conditions" name="conditions">
              <textarea id="conditions" rows={3} className={inputClass} value={header.conditions} onChange={(e) => set("conditions", e.target.value)} />
            </Field>
          ) : null}
          <Field label="Conditions de paiement" name="payment_terms">
            <textarea id="payment_terms" rows={2} className={inputClass} value={header.payment_terms} onChange={(e) => set("payment_terms", e.target.value)} />
          </Field>
          <Field label="Remarques (imprimées)" name="notes">
            <textarea id="notes" rows={2} className={inputClass} value={header.notes} onChange={(e) => set("notes", e.target.value)} />
          </Field>
          <Field label="Note interne (non imprimée)" name="internal_note">
            <textarea id="internal_note" rows={2} className={inputClass} value={header.internal_note} onChange={(e) => set("internal_note", e.target.value)} />
          </Field>
        </div>
        <aside className="h-fit rounded-[2px] border border-beton-3 bg-beton-2/60 p-4 tabular-nums">
          <dl className="grid gap-1.5">
            <div className="flex justify-between">
              <dt>Total HT</dt>
              <dd>{formatCents(totals.htCents)}</dd>
            </div>
            {totals.vat.map((b) => (
              <div key={b.rate} className="flex justify-between text-encre-2">
                <dt>
                  TVA {formatRate(b.rate)} <span className="text-xs">sur {formatCents(b.baseCents)}</span>
                </dt>
                <dd>{formatCents(b.vatCents)}</dd>
              </div>
            ))}
            <div className="mt-1 flex justify-between border-t border-beton-3 pt-2 text-base font-semibold">
              <dt>Total TTC</dt>
              <dd>{formatCents(totals.ttcCents)} MAD</dd>
            </div>
          </dl>
        </aside>
      </div>

      {error ? <Alert>{error}</Alert> : null}
      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-2 border-t border-beton-3 bg-beton/95 px-4 py-3 backdrop-blur">
        <button type="submit" className={buttonClass.primary} disabled={pending}>
          {pending ? "Enregistrement…" : "Enregistrer le brouillon"}
        </button>
        <Link href={initial.id ? `/lyrtechadmin/documents/${initial.id}` : `/lyrtechadmin/${config.path}`} className={buttonClass.secondary}>
          Annuler
        </Link>
        <span className="ml-auto text-xs text-encre-2">
          {initial.number ? `${config.label} ${initial.number}` : type === "devis" ? "Le numéro est attribué à l'enregistrement." : "Le numéro est attribué à l'émission."}
        </span>
      </div>
    </form>
  );
}
