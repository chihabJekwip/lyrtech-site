/**
 * File d'attente des photos sur le téléphone (navigateur uniquement) : IndexedDB, base « lyrtech-admin ».
 * Une photo prise sans réseau y reste jusqu'à son envoi ; elle est effacée du téléphone dès que le serveur l'a reçue.
 * Le service worker (public/lyrtechadmin/sw.js) lit la même base pour l'envoi en arrière-plan.
 */
import {
  CAPTURE_MAX_BYTES,
  CAPTURE_MAX_EDGE,
  CAPTURE_MIN_EDGE,
  CAPTURE_UPLOAD_URL,
  QUEUE_DB,
  QUEUE_DB_VERSION,
  QUEUE_STORE,
  type CaptureKind,
} from "./constants.ts";

export type QueueState = "en_attente" | "envoi" | "refusee";

export interface QueuedCapture {
  /** Identifiant unique de l'envoi (client_key côté serveur) */
  id: string;
  blob: Blob;
  kind: CaptureKind;
  note: string | null;
  createdAt: number;
  state: QueueState;
  error: string | null;
  attempts: number;
}

export const QUEUE_EVENT = "lyrtech-capture-queue";
const SYNC_TAG = "lyrtech-captures";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(QUEUE_DB, QUEUE_DB_VERSION);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(QUEUE_STORE)) req.result.createObjectStore(QUEUE_STORE, { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await openDb();
  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const t = db.transaction(QUEUE_STORE, mode);
      const req = fn(t.objectStore(QUEUE_STORE));
      t.oncomplete = () => resolve(req ? req.result : undefined);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
  } finally {
    db.close();
  }
}

function notify() {
  window.dispatchEvent(new Event(QUEUE_EVENT));
}

export function queueSupported(): boolean {
  return typeof indexedDB !== "undefined";
}

export async function listQueue(): Promise<QueuedCapture[]> {
  if (!queueSupported()) return [];
  const items = (await run<QueuedCapture[]>("readonly", (s) => s.getAll())) ?? [];
  return items.sort((a, b) => a.createdAt - b.createdAt);
}

export async function enqueue(item: Omit<QueuedCapture, "state" | "error" | "attempts">): Promise<void> {
  await run("readwrite", (s) => s.put({ ...item, state: "en_attente", error: null, attempts: 0 } satisfies QueuedCapture));
  // Demande au navigateur de ne pas effacer ces données sous la pression d'espace (sans effet si refusé)
  navigator.storage?.persist?.().catch(() => {});
  notify();
  registerBackgroundSync();
}

export async function removeFromQueue(id: string): Promise<void> {
  await run("readwrite", (s) => s.delete(id));
  notify();
}

async function update(item: QueuedCapture): Promise<void> {
  await run("readwrite", (s) => s.put(item));
  notify();
}

export async function retryItem(id: string): Promise<void> {
  const item = (await listQueue()).find((i) => i.id === id);
  if (item) await update({ ...item, state: "en_attente", error: null });
}

/** Envoi en arrière-plan quand le réseau revient, même application fermée (Chrome / Android ; absent sur iOS). */
function registerBackgroundSync() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.ready
    .then((reg) => (reg as ServiceWorkerRegistration & { sync?: { register(tag: string): Promise<void> } }).sync?.register(SYNC_TAG))
    .catch(() => {});
}

export interface FlushResult {
  sent: { id: string; captureId: string }[];
  authRequired: boolean;
  offline: boolean;
}

let flushing: Promise<FlushResult> | null = null;

/** Envoie les photos en attente, une par une. Un seul envoi à la fois dans la page. */
export function flushQueue(): Promise<FlushResult> {
  flushing ??= doFlush().finally(() => {
    flushing = null;
  });
  return flushing;
}

async function doFlush(): Promise<FlushResult> {
  const result: FlushResult = { sent: [], authRequired: false, offline: false };
  if (!queueSupported()) return result;
  if (!navigator.onLine) return { ...result, offline: true };
  for (const item of await listQueue()) {
    if (item.state === "refusee") continue;
    await update({ ...item, state: "envoi" });
    const form = new FormData();
    form.append("photo", item.blob, "capture.jpg");
    form.append("client_key", item.id);
    form.append("kind", item.kind);
    if (item.note) form.append("note", item.note);
    let response: Response;
    try {
      // redirect manual : une session expirée renvoie vers la connexion, ce qui ne doit pas passer pour un succès
      response = await fetch(CAPTURE_UPLOAD_URL, { method: "POST", body: form, credentials: "same-origin", redirect: "manual" });
    } catch {
      await update({ ...item, state: "en_attente", error: "Pas de réseau : nouvel essai au retour de la connexion.", attempts: item.attempts + 1 });
      return { ...result, offline: true };
    }
    if (response.type === "opaqueredirect" || response.status === 401) {
      await update({ ...item, state: "en_attente", error: "Session expirée : reconnectez-vous, la photo partira ensuite." });
      return { ...result, authRequired: true };
    }
    const body = (await response.json().catch(() => ({}))) as { id?: string; error?: string };
    if (response.ok && body.id) {
      await removeFromQueue(item.id);
      result.sent.push({ id: item.id, captureId: body.id });
    } else if (response.status >= 400 && response.status < 500) {
      await update({ ...item, state: "refusee", error: body.error ?? "Photo refusée par le serveur." });
    } else {
      await update({ ...item, state: "en_attente", error: body.error ?? "Serveur indisponible : nouvel essai plus tard.", attempts: item.attempts + 1 });
      return result;
    }
  }
  return result;
}

// ---------------------------------------------------------------------------------------------
// Préparation de la photo sur le téléphone : orientation appliquée, réduction à 2 000 px, JPEG.
// Le nouvel encodage ne garde aucune métadonnée (position GPS, modèle du téléphone, date).
// ---------------------------------------------------------------------------------------------

async function decode(file: Blob): Promise<{ source: CanvasImageSource; width: number; height: number; close(): void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
    } catch {
      // Repli sur un élément image (certains formats ou anciens navigateurs)
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
  } catch {
    URL.revokeObjectURL(url);
    throw new Error("Image illisible sur ce téléphone. Prenez la photo avec l'appareil photo ou choisissez un JPEG ou un PNG.");
  }
}

export async function prepareImage(file: Blob): Promise<{ blob: Blob; width: number; height: number }> {
  const img = await decode(file);
  try {
    if (Math.max(img.width, img.height) < CAPTURE_MIN_EDGE) throw new Error("Image trop petite pour être lue.");
    const scale = Math.min(1, CAPTURE_MAX_EDGE / Math.max(img.width, img.height));
    const width = Math.round(img.width * scale);
    const height = Math.round(img.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Traitement de l'image impossible sur ce téléphone.");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img.source, 0, 0, width, height);
    for (const quality of [0.85, 0.72, 0.6]) {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (blob && blob.size <= CAPTURE_MAX_BYTES) return { blob, width, height };
    }
    throw new Error("Photo trop lourde, même compressée.");
  } finally {
    img.close();
  }
}
