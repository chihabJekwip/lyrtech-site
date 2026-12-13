"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { captureKindLabel } from "@/lib/admin/capture/constants.ts";
import { flushQueue, listQueue, QUEUE_EVENT, removeFromQueue, retryItem, type QueuedCapture } from "@/lib/admin/capture/queue.ts";
import { formatDateTime } from "@/lib/admin/format.ts";
import { Badge, buttonClass } from "../ui";

/** Photos en attente sur ce téléphone, tenues à jour à chaque changement de la file. */
export function useQueue() {
  const [items, setItems] = useState<QueuedCapture[] | null>(null);
  const reload = useCallback(() => {
    listQueue()
      .then(setItems)
      .catch(() => setItems([]));
  }, []);
  useEffect(() => {
    reload();
    window.addEventListener(QUEUE_EVENT, reload);
    return () => window.removeEventListener(QUEUE_EVENT, reload);
  }, [reload]);
  return items;
}

function subscribeOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

/** État du réseau (true côté serveur) */
export function useOnline() {
  return useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );
}

function Thumb({ blob }: { blob: Blob }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const u = URL.createObjectURL(blob);
    // L'URL est créée ici et libérée au démontage
    queueMicrotask(() => setUrl(u));
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  // eslint-disable-next-line @next/next/no-img-element -- image locale (blob), sans optimisation possible
  return url ? <img src={url} alt="" className="h-16 w-16 shrink-0 rounded-[2px] object-cover" /> : <span className="h-16 w-16 shrink-0 bg-beton-3" />;
}

export function LocalQueue({ sentLinks = {} }: { sentLinks?: Record<string, string> }) {
  const items = useQueue();
  const online = useOnline();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (!items) return null;
  if (!items.length) return null;

  const sendNow = async () => {
    setBusy(true);
    setMessage(null);
    const r = await flushQueue().catch(() => null);
    setBusy(false);
    if (!r) setMessage("Envoi impossible.");
    else if (r.authRequired) setMessage("Session expirée : reconnectez-vous, les photos partiront ensuite.");
    else if (r.offline) setMessage("Toujours pas de réseau.");
    else if (r.sent.length) setMessage(`${r.sent.length} photo${r.sent.length > 1 ? "s" : ""} envoyée${r.sent.length > 1 ? "s" : ""}.`);
  };

  return (
    <section aria-label="Photos en attente sur ce téléphone" className="rounded-[2px] border border-ambre/40 bg-ambre/5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ambre/30 px-4 py-2.5">
        <h2 className="font-semibold">
          En attente sur ce téléphone <span className="text-encre-2">({items.length})</span>
        </h2>
        <button type="button" className={buttonClass.secondary} onClick={sendNow} disabled={busy || !online}>
          {busy ? "Envoi…" : online ? "Envoyer maintenant" : "Hors ligne"}
        </button>
      </div>
      {message ? <p className="px-4 pt-2 text-encre-2" role="status">{message}</p> : null}
      <ul className="divide-y divide-beton-3/70">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-3 px-4 py-3">
            <Thumb blob={item.blob} />
            <div className="min-w-0 flex-1">
              <p className="font-medium">{captureKindLabel(item.kind)}</p>
              <p className="text-xs text-encre-2">
                {formatDateTime(new Date(item.createdAt).toISOString())} · {Math.round(item.blob.size / 1024)} Ko
              </p>
              {item.note ? <p className="truncate text-xs text-encre-2">{item.note}</p> : null}
              {item.error ? <p className={`text-xs ${item.state === "refusee" ? "text-red-300" : "text-ambre"}`}>{item.error}</p> : null}
              {sentLinks[item.id] ? (
                <Link href={sentLinks[item.id]} className="text-xs underline">
                  Voir
                </Link>
              ) : null}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <Badge tone={item.state === "refusee" ? "danger" : item.state === "envoi" ? "info" : "warning"}>
                {item.state === "refusee" ? "Refusée" : item.state === "envoi" ? "Envoi…" : "En attente"}
              </Badge>
              {item.state === "refusee" ? (
                <button type="button" className={buttonClass.ghost} onClick={() => retryItem(item.id)}>
                  Réessayer
                </button>
              ) : null}
              <button
                type="button"
                className={`${buttonClass.ghost} text-xs`}
                onClick={() => {
                  if (window.confirm("Supprimer cette photo du téléphone ? Elle n'a pas été envoyée.")) removeFromQueue(item.id);
                }}
              >
                Supprimer
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
