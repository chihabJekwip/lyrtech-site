"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { saveProgressInvoice } from "@/lib/admin/actions/documents.ts";
import { parseScaled, scaledToString } from "@/lib/admin/decimal.ts";
import { formatCents, formatRate } from "@/lib/admin/money.ts";
import { computeSituation, type SituationSourceLine } from "@/lib/admin/situation.ts";
import { Alert, buttonClass, inputClass } from "./ui";

export interface SituationEditorLine extends SituationSourceLine {
  section: string | null;
  documentLabel: string;
}

const pctInput = (v: string | number) => {
  const s = parseScaled(v, 2);
  return s === null ? "" : scaledToString(s, 2).replace(".", ",");
};

/**
 * Saisie de l'avancement cumulé d'une situation : global, par lot ou ligne par ligne. L'aperçu applique la même
 * règle que la base, qui recalcule tout à l'enregistrement et refuse un avancement en recul.
 */
export function SituationEditor({
  contractId,
  invoiceId,
  lines,
  deposits,
  previousDeductions,
  initialMode,
  initialProgress,
  backHref,
}: {
  contractId: string;
  invoiceId: string | null;
  lines: SituationEditorLine[];
  deposits: Record<string, number>;
  previousDeductions: Record<string, number>;
  initialMode: "global" | "ligne";
  initialProgress: Record<string, string>;
  backHref: string;
}) {
  const [mode, setMode] = useState<"global" | "ligne">(initialMode);
  const [global, setGlobal] = useState(() => {
    const first = lines[0];
    return first ? pctInput(initialProgress[first.id] ?? first.previousPct) : "0";
  });
  const [progress, setProgress] = useState<Record<string, string>>(() =>
    Object.fromEntries(lines.map((l) => [l.id, pctInput(initialProgress[l.id] ?? l.previousPct)])),
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const effective = useMemo(() => (mode === "global" ? Object.fromEntries(lines.map((l) => [l.id, global])) : progress), [mode, global, progress, lines]);
  const result = useMemo(() => computeSituation(lines, effective, deposits, previousDeductions), [lines, effective, deposits, previousDeductions]);
  const backwards = result.lines.filter((l) => l.backwards).length;
  const sections = [...new Set(lines.map((l) => l.section ?? ""))];

  function setSection(section: string, value: string) {
    setProgress((p) => ({ ...p, ...Object.fromEntries(lines.filter((l) => (l.section ?? "") === section).map((l) => [l.id, value])) }));
  }

  function submit() {
    setError(null);
    const bad = Object.values(effective).some((v) => {
      const s = parseScaled(v, 2);
      return s === null || s < 0n || s > 10000n;
    });
    if (bad) return setError("Chaque avancement est compris entre 0 et 100 %.");
    if (backwards) return setError("L'avancement ne peut pas reculer par rapport à la situation précédente.");
    start(async () => {
      const r = await saveProgressInvoice(
        contractId,
        invoiceId,
        mode === "global" ? { mode, pct: global } : { mode, lines: lines.map((l) => ({ line_id: l.id, pct: progress[l.id] ?? "0" })) },
      );
      if (r?.error) setError(r.error);
    });
  }

  const cell = `${inputClass} w-20 text-right tabular-nums`;
  return (
    <div className="grid gap-5">
      <fieldset className="flex flex-wrap items-end gap-5">
        <legend className="mb-2 text-xs font-medium text-encre-2">Saisie de l&apos;avancement cumulé</legend>
        <label className="flex items-center gap-2">
          <input type="radio" className="accent-lime" checked={mode === "global"} onChange={() => setMode("global")} />
          Global (même pourcentage pour tout le marché)
        </label>
        <label className="flex items-center gap-2">
          <input type="radio" className="accent-lime" checked={mode === "ligne"} onChange={() => setMode("ligne")} />
          Par lot ou ligne par ligne
        </label>
        {mode === "global" ? (
          <label className="flex items-center gap-2">
            Avancement global
            <input aria-label="Avancement global en pourcentage" inputMode="decimal" className={cell} value={global} onChange={(e) => setGlobal(e.target.value)} /> %
          </label>
        ) : null}
      </fieldset>

      <div className="overflow-x-auto rounded-[2px] border border-beton-3">
        <table className="w-full min-w-[52rem] border-collapse text-left [&_td]:border-t [&_td]:border-beton-3/70 [&_td]:px-2 [&_td]:py-1.5 [&_th]:bg-beton-2 [&_th]:px-2 [&_th]:py-2 [&_th]:text-xs [&_th]:font-medium [&_th]:text-encre-2">
          <thead>
            <tr>
              <th>Désignation</th>
              <th className="text-right">Marché HT</th>
              <th className="text-right">TVA</th>
              <th className="text-right">Précédent</th>
              <th className="text-right">Cumulé</th>
              <th className="text-right">Cumul HT</th>
              <th className="text-right">Période HT</th>
            </tr>
          </thead>
          <tbody>
            {sections.map((section) => (
              <SectionRows
                key={section || "sans-lot"}
                section={section}
                editable={mode === "ligne"}
                onSection={(v) => setSection(section, v)}
                rows={lines
                  .map((l, i) => ({ l, r: result.lines[i] }))
                  .filter(({ l }) => (l.section ?? "") === section)}
                progress={progress}
                onLine={(id, v) => setProgress((p) => ({ ...p, [id]: v }))}
                cell={cell}
              />
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_24rem]">
        <div className="text-encre-2">
          <p>Avancement global cumulé : {formatRate(result.globalBp / 100)}</p>
          <p className="mt-1 text-xs">
            Montant de la période = travaux cumulés − situations précédentes ; les acomptes émis sont remboursés au prorata de l&apos;avancement, taux par
            taux. La base recalcule tout à l&apos;enregistrement et refuse un avancement en recul.
          </p>
        </div>
        <dl className="grid gap-1.5 rounded-[2px] border border-beton-3 bg-beton-2/60 p-4 tabular-nums">
          <div className="flex justify-between">
            <dt>Travaux de la période HT</dt>
            <dd>{formatCents(result.lines.reduce((s, l) => s + l.periodHtCents, 0))}</dd>
          </div>
          {result.deductions.map((d) => (
            <div key={d.rate} className="flex justify-between text-encre-2">
              <dt>Remboursement des acomptes ({formatRate(d.rate)})</dt>
              <dd>{formatCents(-d.cents)}</dd>
            </div>
          ))}
          <div className="flex justify-between border-t border-beton-3 pt-2">
            <dt>Total HT</dt>
            <dd>{formatCents(result.totals.htCents)}</dd>
          </div>
          {result.totals.vat.map((b) => (
            <div key={b.rate} className="flex justify-between text-encre-2">
              <dt>TVA {formatRate(b.rate)}</dt>
              <dd>{formatCents(b.vatCents)}</dd>
            </div>
          ))}
          <div className="flex justify-between text-base font-semibold">
            <dt>Total TTC</dt>
            <dd>{formatCents(result.totals.ttcCents)} MAD</dd>
          </div>
        </dl>
      </div>

      {backwards ? <Alert tone="warning">{backwards} ligne(s) en recul par rapport à la situation précédente : corrigez avant d&apos;enregistrer.</Alert> : null}
      {error ? <Alert>{error}</Alert> : null}
      <div className="flex gap-2">
        <button type="button" className={buttonClass.primary} onClick={submit} disabled={pending}>
          {pending ? "Calcul…" : invoiceId ? "Recalculer la situation" : "Créer la situation (brouillon)"}
        </button>
        <Link href={backHref} className={buttonClass.secondary}>
          Annuler
        </Link>
      </div>
    </div>
  );
}

function SectionRows({
  section,
  rows,
  editable,
  onSection,
  progress,
  onLine,
  cell,
}: {
  section: string;
  rows: { l: SituationEditorLine; r: ReturnType<typeof computeSituation>["lines"][number] }[];
  editable: boolean;
  onSection: (v: string) => void;
  progress: Record<string, string>;
  onLine: (id: string, v: string) => void;
  cell: string;
}) {
  const [lot, setLot] = useState("");
  return (
    <>
      {section || rows.some(({ l }) => l.documentLabel) ? (
        <tr className="bg-beton-2/80">
          <td colSpan={4} className="font-semibold">
            {[rows[0]?.l.documentLabel, section].filter(Boolean).join(" · ")}
          </td>
          <td className="text-right" colSpan={3}>
            {editable ? (
              <span className="inline-flex items-center gap-1 text-xs text-encre-2">
                Tout le lot à
                <input aria-label={`Avancement du lot ${section}`} inputMode="decimal" className={cell} value={lot} onChange={(e) => setLot(e.target.value)} /> %
                <button type="button" className={buttonClass.ghost} onClick={() => lot && onSection(lot)}>
                  Appliquer
                </button>
              </span>
            ) : null}
          </td>
        </tr>
      ) : null}
      {rows.map(({ l, r }) => (
        <tr key={l.id} className={r.backwards ? "bg-red-500/10" : ""}>
          <td>{l.designation}</td>
          <td className="text-right tabular-nums">{formatCents(l.lineHtCents)}</td>
          <td className="text-right tabular-nums">{formatRate(l.vatRate)}</td>
          <td className="text-right tabular-nums">{formatRate(l.previousPct)}</td>
          <td className="text-right">
            {editable ? (
              <input aria-label={`Avancement cumulé de ${l.designation}`} aria-invalid={r.backwards || undefined} inputMode="decimal" className={cell} value={progress[l.id] ?? ""} onChange={(e) => onLine(l.id, e.target.value)} />
            ) : (
              <span className="tabular-nums">{formatRate(r.progressPct)}</span>
            )}
          </td>
          <td className="text-right tabular-nums">{formatCents(r.cumulHtCents)}</td>
          <td className="text-right tabular-nums">{formatCents(r.periodHtCents)}</td>
        </tr>
      ))}
    </>
  );
}
