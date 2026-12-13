/**
 * Capture photo de documents : constantes partagées par le téléphone (file d'attente), le serveur et les tests.
 * Module sans dépendance serveur.
 */

export type CaptureKind = "bc_client" | "liste" | "plan" | "devis_fournisseur" | "autre";

export const CAPTURE_KINDS: { value: CaptureKind; label: string; hint: string }[] = [
  { value: "bc_client", label: "Bon de commande client", hint: "BC reçu d'un client" },
  { value: "liste", label: "Liste manuscrite", hint: "Liste de matériel ou de travaux" },
  { value: "plan", label: "Plan annoté", hint: "Plan avec repères et quantités" },
  { value: "devis_fournisseur", label: "Devis fournisseur", hint: "Prix d'achat : appliquez votre marge" },
  { value: "autre", label: "Autre document", hint: "" },
];

export function isCaptureKind(v: unknown): v is CaptureKind {
  return typeof v === "string" && CAPTURE_KINDS.some((k) => k.value === v);
}

export function captureKindLabel(v: string): string {
  return CAPTURE_KINDS.find((k) => k.value === v)?.label ?? "Document";
}

export type CaptureStatus = "recue" | "en_cours" | "extraite" | "echec" | "convertie";

export const CAPTURE_STATUS_LABELS: Record<CaptureStatus, string> = {
  recue: "Reçue",
  en_cours: "Lecture en cours",
  extraite: "À relire",
  echec: "Lecture impossible",
  convertie: "Brouillon créé",
};

export const CAPTURE_STATUS_TONES: Record<CaptureStatus, "neutral" | "info" | "success" | "warning" | "danger"> = {
  recue: "neutral",
  en_cours: "info",
  extraite: "warning",
  echec: "danger",
  convertie: "success",
};

/** Taille maximale acceptée par le serveur (la photo est réduite sur le téléphone avant l'envoi : ~0,3 à 1,5 Mo). */
export const CAPTURE_MAX_BYTES = 6 * 1024 * 1024;
/** Côté le plus long après réduction sur le téléphone (pixels). 2 000 px suffisent à lire une liste manuscrite. */
export const CAPTURE_MAX_EDGE = 2000;
/** En dessous, la photo est illisible pour l'extraction. */
export const CAPTURE_MIN_EDGE = 200;
/** Au-delà, refus (limite de l'API d'Anthropic : 8 000 px). */
export const CAPTURE_MAX_DIMENSION = 8000;
export const CAPTURE_MIME_TYPES = ["image/jpeg", "image/png"] as const;
export type CaptureMime = (typeof CAPTURE_MIME_TYPES)[number];

/** Base IndexedDB de la file d'attente hors ligne (même nom dans le service worker). */
export const QUEUE_DB = "lyrtech-admin";
export const QUEUE_STORE = "captures";
export const QUEUE_DB_VERSION = 1;
/** URL d'envoi d'une photo */
export const CAPTURE_UPLOAD_URL = "/lyrtechadmin/captures/envoi";
