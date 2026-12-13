import { parseScaled, scaledToString } from "./decimal.ts";

/**
 * Échéancier de paiement d'un devis (recopié sur le BC et les factures). Module sans dépendance serveur.
 * Règles identiques à la base (migrations 20261214000500 et 20261214000510) :
 * - chaque ligne : pourcentage > 0 et ≤ 100 (deux décimales) + déclencheur ;
 * - total exactement 100 % (contrôle bloquant aussi en base, en fin de transaction).
 */

export type ScheduleModel = "integral" | "moitie" | "personnalise";

export type ScheduleTrigger = "commande" | "demarrage" | "avancement" | "livraison" | "reception_provisoire" | "jours" | "libre";

export interface ScheduleLine {
  percent: string;
  trigger: ScheduleTrigger;
  /** Déclencheur « à X % d'avancement » */
  trigger_percent?: string | null;
  /** Déclencheur « à N jours » */
  trigger_days?: number | string | null;
  /** Précision libre (obligatoire pour le déclencheur « texte libre ») */
  label?: string | null;
}

export const SCHEDULE_MODEL_LABELS: Record<ScheduleModel, string> = {
  integral: "Paiement intégral à la confirmation de commande",
  moitie: "50 % à la commande, 50 % à la livraison",
  personnalise: "Échéancier personnalisé",
};

export const SCHEDULE_TRIGGER_LABELS: Record<ScheduleTrigger, string> = {
  commande: "À la commande",
  demarrage: "Au démarrage des travaux",
  avancement: "À X % d'avancement",
  livraison: "À la livraison",
  reception_provisoire: "À la réception provisoire",
  jours: "À N jours",
  libre: "Texte libre",
};

/** Lignes d'un modèle prédéfini */
export function scheduleForModel(model: ScheduleModel): ScheduleLine[] {
  if (model === "integral") return [{ percent: "100", trigger: "commande" }];
  if (model === "moitie") {
    return [
      { percent: "50", trigger: "commande" },
      { percent: "50", trigger: "livraison" },
    ];
  }
  return [];
}

function pct(value: string | number | null | undefined): string {
  const v = parseScaled(value ?? "", 2);
  return v === null ? "" : scaledToString(v, 2).replace(".", ",");
}

/** Libellé imprimé du déclencheur : « à la commande », « à 50 % d'avancement (gros œuvre) »… (même texte que la base) */
export function scheduleTriggerLabel(line: Pick<ScheduleLine, "trigger" | "trigger_percent" | "trigger_days" | "label">): string {
  const extra = line.label?.trim();
  let base: string;
  switch (line.trigger) {
    case "commande":
      base = "à la commande";
      break;
    case "demarrage":
      base = "au démarrage des travaux";
      break;
    case "avancement":
      base = `à ${pct(line.trigger_percent)} % d'avancement`;
      break;
    case "livraison":
      base = "à la livraison";
      break;
    case "reception_provisoire":
      base = "à la réception provisoire";
      break;
    case "jours":
      base = `à ${Number(line.trigger_days)} jours`;
      break;
    case "libre":
      return extra ?? "";
  }
  return extra ? `${base} (${extra})` : base;
}

/** « 30 % à la commande » */
export function scheduleLineLabel(line: ScheduleLine): string {
  return `${pct(line.percent)} % ${scheduleTriggerLabel(line)}`;
}

/** Somme des pourcentages, en centièmes de point (10000 = 100 %) ; null si une valeur est illisible */
export function scheduleTotalBp(lines: Pick<ScheduleLine, "percent">[]): number | null {
  let total = 0n;
  for (const l of lines) {
    const v = parseScaled(l.percent, 2);
    if (v === null) return null;
    total += v;
  }
  return Number(total);
}

export interface ScheduleError {
  index: number | null;
  field?: "percent" | "trigger_percent" | "trigger_days" | "label";
  message: string;
}

/** Contrôle d'un échéancier : liste vide autorisée (pas d'échéancier), sinon total exactement 100 %. */
export function validateSchedule(lines: ScheduleLine[]): ScheduleError[] {
  const errors: ScheduleError[] = [];
  if (lines.length > 50) errors.push({ index: null, message: "50 échéances au maximum." });
  lines.forEach((l, i) => {
    const p = parseScaled(l.percent, 2);
    if (p === null || p <= 0n || p > 10000n) errors.push({ index: i, field: "percent", message: `Échéance ${i + 1} : pourcentage entre 0 et 100.` });
    if (!(l.trigger in SCHEDULE_TRIGGER_LABELS)) errors.push({ index: i, message: `Échéance ${i + 1} : déclencheur invalide.` });
    if (l.trigger === "avancement") {
      const t = parseScaled(l.trigger_percent ?? "", 2);
      if (t === null || t <= 0n || t > 10000n) errors.push({ index: i, field: "trigger_percent", message: `Échéance ${i + 1} : avancement entre 0 et 100 %.` });
    }
    if (l.trigger === "jours") {
      const d = Number(l.trigger_days);
      if (!Number.isInteger(d) || d < 0 || d > 3650) errors.push({ index: i, field: "trigger_days", message: `Échéance ${i + 1} : nombre de jours invalide.` });
    }
    if (l.trigger === "libre" && !l.label?.trim()) errors.push({ index: i, field: "label", message: `Échéance ${i + 1} : texte requis.` });
  });
  if (lines.length && !errors.length) {
    const total = scheduleTotalBp(lines);
    if (total !== 10000) {
      errors.push({ index: null, message: `L'échéancier doit totaliser exactement 100 % (actuellement ${pct(scaledToString(BigInt(total ?? 0), 2))} %).` });
    }
  }
  return errors;
}

/** Normalise une échéance pour la base (pourcentages « 33.33 », champs inutiles vidés) */
export function normalizeScheduleLine(l: ScheduleLine): ScheduleLine {
  const p = parseScaled(l.percent, 2);
  const t = parseScaled(l.trigger_percent ?? "", 2);
  return {
    percent: p === null ? "" : scaledToString(p, 2),
    trigger: l.trigger,
    trigger_percent: l.trigger === "avancement" && t !== null ? scaledToString(t, 2) : null,
    trigger_days: l.trigger === "jours" ? Number(l.trigger_days) : null,
    label: l.label?.trim() ? l.label.trim().slice(0, 300) : null,
  };
}
