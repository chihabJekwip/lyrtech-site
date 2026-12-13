"use client";

import { formatCents, percentOf } from "@/lib/admin/money.ts";
import { parseScaled, scaledToString } from "@/lib/admin/decimal.ts";
import {
  SCHEDULE_MODEL_LABELS,
  SCHEDULE_TRIGGER_LABELS,
  scheduleForModel,
  scheduleTotalBp,
  type ScheduleLine,
  type ScheduleModel,
  type ScheduleTrigger,
} from "@/lib/admin/schedule.ts";
import { buttonClass, inputClass } from "./ui";

export interface ScheduleState {
  model: ScheduleModel | "";
  lines: ScheduleLine[];
}

const pctInput = (v: string | number | null | undefined) => {
  const s = parseScaled(v ?? "", 2);
  return s === null ? "" : scaledToString(s, 2).replace(".", ",");
};

export function scheduleStateFrom(model: ScheduleModel | null | undefined, lines: ScheduleLine[] | null | undefined): ScheduleState {
  return {
    model: lines?.length ? (model ?? "personnalise") : "",
    lines: (lines ?? []).map((l) => ({ ...l, percent: pctInput(l.percent), trigger_percent: l.trigger_percent ? pctInput(l.trigger_percent) : null })),
  };
}

/** Saisie de l'échéancier : modèle prédéfini ou lignes libres ; total exactement 100 % exigé à l'enregistrement */
export function ScheduleEditor({ value, onChange, ttcCents, invalid }: { value: ScheduleState; onChange: (v: ScheduleState) => void; ttcCents: number; invalid?: boolean }) {
  const total = scheduleTotalBp(value.lines);
  const custom = value.model === "personnalise";
  const setModel = (model: ScheduleModel | "") => {
    if (model === "") onChange({ model, lines: [] });
    else if (model === "personnalise") onChange({ model, lines: value.lines.length ? value.lines : [{ percent: "", trigger: "commande" }] });
    else onChange({ model, lines: scheduleForModel(model) });
  };
  const update = (i: number, patch: Partial<ScheduleLine>) => onChange({ ...value, lines: value.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) });

  return (
    <fieldset className="grid gap-3 rounded-[2px] border border-beton-3 p-4" aria-invalid={invalid || undefined}>
      <legend className="px-1 font-semibold">Conditions de paiement : échéancier</legend>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {(["", "integral", "moitie", "personnalise"] as const).map((m) => (
          <label key={m || "aucun"} className="flex items-center gap-2">
            <input type="radio" name="schedule_model" className="accent-lime" checked={value.model === m} onChange={() => setModel(m)} />
            {m ? SCHEDULE_MODEL_LABELS[m] : "Aucun échéancier"}
          </label>
        ))}
      </div>
      {value.lines.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] border-collapse text-left">
            <thead className="text-xs text-encre-2">
              <tr>
                <th className="w-24 px-1 py-1 text-right font-medium">%</th>
                <th className="w-56 px-1 py-1 font-medium">Échéance</th>
                <th className="px-1 py-1 font-medium">Précision</th>
                <th className="w-32 px-1 py-1 text-right font-medium">Montant TTC</th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {value.lines.map((l, i) => (
                <tr key={i} className="border-t border-beton-3/70 align-top">
                  <td className="px-1 py-1">
                    <input
                      aria-label={`Pourcentage de l'échéance ${i + 1}`}
                      inputMode="decimal"
                      className={`${inputClass} text-right tabular-nums`}
                      value={l.percent}
                      disabled={!custom}
                      onChange={(e) => update(i, { percent: e.target.value })}
                    />
                  </td>
                  <td className="px-1 py-1">
                    <select
                      aria-label={`Déclencheur de l'échéance ${i + 1}`}
                      className={inputClass}
                      value={l.trigger}
                      disabled={!custom}
                      onChange={(e) => update(i, { trigger: e.target.value as ScheduleTrigger, trigger_percent: null, trigger_days: null })}
                    >
                      {Object.entries(SCHEDULE_TRIGGER_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-1 py-1">
                    <div className="flex gap-2">
                      {l.trigger === "avancement" ? (
                        <input
                          aria-label="Avancement déclencheur en pourcentage"
                          inputMode="decimal"
                          placeholder="X %"
                          className={`${inputClass} w-24 text-right`}
                          value={l.trigger_percent ?? ""}
                          disabled={!custom}
                          onChange={(e) => update(i, { trigger_percent: e.target.value })}
                        />
                      ) : null}
                      {l.trigger === "jours" ? (
                        <input
                          aria-label="Nombre de jours"
                          inputMode="numeric"
                          placeholder="N jours"
                          className={`${inputClass} w-24 text-right`}
                          value={l.trigger_days ?? ""}
                          disabled={!custom}
                          onChange={(e) => update(i, { trigger_days: e.target.value })}
                        />
                      ) : null}
                      <input
                        aria-label="Précision"
                        className={inputClass}
                        placeholder={l.trigger === "libre" ? "Texte de l'échéance (obligatoire)" : "Précision facultative"}
                        value={l.label ?? ""}
                        disabled={!custom}
                        onChange={(e) => update(i, { label: e.target.value })}
                      />
                    </div>
                  </td>
                  <td className="px-1 py-2 text-right tabular-nums text-encre-2">{parseScaled(l.percent, 2) !== null ? formatCents(percentOf(ttcCents, l.percent)) : ""}</td>
                  <td className="px-1 py-1">
                    {custom ? (
                      <button type="button" className={buttonClass.ghost} aria-label="Supprimer l'échéance" onClick={() => onChange({ ...value, lines: value.lines.filter((_, j) => j !== i) })}>
                        ✕
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {value.lines.length ? (
        <div className="flex flex-wrap items-center gap-3">
          {custom ? (
            <button type="button" className={buttonClass.secondary} onClick={() => onChange({ ...value, lines: [...value.lines, { percent: "", trigger: "livraison" }] })}>
              + Échéance
            </button>
          ) : null}
          <span className={`ml-auto tabular-nums ${total === 10000 ? "text-lime" : "text-red-300"}`}>
            Total : {total === null ? "—" : `${scaledToString(BigInt(total), 2).replace(".", ",")} %`}
            {total !== 10000 ? " (doit faire exactement 100 %)" : ""}
          </span>
        </div>
      ) : null}
    </fieldset>
  );
}
