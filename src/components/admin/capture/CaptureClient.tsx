"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { CAPTURE_KINDS, type CaptureKind } from "@/lib/admin/capture/constants.ts";
import { enqueue, flushQueue, prepareImage, queueSupported } from "@/lib/admin/capture/queue.ts";
import { Alert, buttonClass, inputClass } from "../ui";
import { LocalQueue, useOnline } from "./LocalQueue";

type Phase = { kind: "idle" } | { kind: "busy"; label: string } | { kind: "done"; captureId?: string; queued: boolean; message: string } | { kind: "error"; message: string };

/**
 * Capture d'un document : appareil photo du téléphone (champ fichier avec « capture »), réduction de l'image,
 * mise en file d'attente locale, puis envoi immédiat si le réseau le permet. Fonctionne hors ligne : la photo
 * attend sur le téléphone et part au retour de la connexion.
 */
export function CaptureClient() {
  const [docKind, setDocKind] = useState<CaptureKind>("liste");
  const [note, setNote] = useState("");
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [sentLinks, setSentLinks] = useState<Record<string, string>>({});
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const online = useOnline();

  async function handle(file: File | undefined) {
    if (!file) return;
    if (!queueSupported()) {
      setPhase({ kind: "error", message: "Ce navigateur ne permet pas d'enregistrer la photo sur le téléphone." });
      return;
    }
    try {
      setPhase({ kind: "busy", label: "Préparation de la photo…" });
      const { blob } = await prepareImage(file);
      const id = crypto.randomUUID();
      await enqueue({ id, blob, kind: docKind, note: note.trim() || null, createdAt: Date.now() });
      setNote("");
      if (!navigator.onLine) {
        setPhase({ kind: "done", queued: true, message: "Pas de réseau : la photo est gardée sur le téléphone et partira au retour de la connexion." });
        return;
      }
      setPhase({ kind: "busy", label: "Envoi de la photo…" });
      const result = await flushQueue();
      const sent = result.sent.find((s) => s.id === id);
      if (sent) {
        setSentLinks((l) => ({ ...l, [id]: `/lyrtechadmin/captures/${sent.captureId}` }));
        setPhase({ kind: "done", captureId: sent.captureId, queued: false, message: "Photo envoyée. La lecture par l'IA prend en général moins d'une minute." });
      } else if (result.authRequired) {
        setPhase({ kind: "done", queued: true, message: "Session expirée : la photo est gardée sur le téléphone. Reconnectez-vous pour l'envoyer." });
      } else {
        setPhase({ kind: "done", queued: true, message: "Envoi impossible pour l'instant : la photo est gardée sur le téléphone et partira dès que possible." });
      }
    } catch (e) {
      setPhase({ kind: "error", message: e instanceof Error ? e.message : "Photo impossible à traiter." });
    } finally {
      if (camera.current) camera.current.value = "";
      if (gallery.current) gallery.current.value = "";
    }
  }

  const busy = phase.kind === "busy";

  return (
    <div className="grid gap-5">
      {!online ? (
        <Alert tone="warning">Hors ligne : vous pouvez photographier, les photos partiront au retour du réseau.</Alert>
      ) : null}

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-xs font-medium text-encre-2">Type de document</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {CAPTURE_KINDS.map((k) => (
            <label
              key={k.value}
              className={`flex cursor-pointer flex-col rounded-[2px] border px-3 py-2.5 transition-colors ${
                docKind === k.value ? "border-lime bg-lime/10" : "border-beton-3 bg-beton-2/60 hover:border-encre-2"
              }`}
            >
              <input type="radio" name="kind" value={k.value} checked={docKind === k.value} onChange={() => setDocKind(k.value)} className="sr-only" />
              <span className="font-medium">{k.label}</span>
              {k.hint ? <span className="text-xs text-encre-2">{k.hint}</span> : null}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="grid gap-1">
        <span className="text-xs font-medium text-encre-2">Note pour vous (facultative, non transmise à l&apos;IA)</span>
        <input className={inputClass} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} placeholder="Ex. : chantier villa Anfa, 2e étage" />
      </label>

      <div className="grid gap-2 sm:grid-cols-2">
        <button type="button" className={`${buttonClass.primary} py-4 text-base`} disabled={busy} onClick={() => camera.current?.click()}>
          Prendre une photo
        </button>
        <button type="button" className={`${buttonClass.secondary} py-4 text-base`} disabled={busy} onClick={() => gallery.current?.click()}>
          Choisir une image
        </button>
        {/* capture="environment" : ouvre directement l'appareil photo arrière sur Android et iOS */}
        <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handle(e.target.files?.[0])} />
        <input ref={gallery} type="file" accept="image/jpeg,image/png,image/heic,image/heif,image/webp" className="hidden" onChange={(e) => handle(e.target.files?.[0])} />
      </div>
      <p className="text-xs text-encre-2">
        Document à plat, bien éclairé, cadré en entier. Un document long se photographie en plusieurs fois. La photo est réduite et
        débarrassée de ses métadonnées (position GPS) sur le téléphone avant l&apos;envoi.
      </p>

      {phase.kind === "busy" ? <Alert tone="info">{phase.label}</Alert> : null}
      {phase.kind === "error" ? <Alert>{phase.message}</Alert> : null}
      {phase.kind === "done" ? (
        <Alert tone={phase.queued ? "warning" : "success"}>
          {phase.message}{" "}
          {phase.captureId ? (
            <Link href={`/lyrtechadmin/captures/${phase.captureId}`} className="font-semibold underline">
              Relire la capture
            </Link>
          ) : null}
        </Alert>
      ) : null}

      <LocalQueue sentLinks={sentLinks} />
    </div>
  );
}
