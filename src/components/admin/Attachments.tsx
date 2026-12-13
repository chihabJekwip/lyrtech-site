"use client";

import { createClient } from "@supabase/supabase-js";
import { useRef, useState, useTransition } from "react";
import { deleteAttachment, prepareUpload, registerAttachment } from "@/lib/admin/actions/attachments.ts";
import { formatBytes, isImage } from "@/lib/admin/attachments.ts";
import { ATTACHMENT_CATEGORY_LABELS, ATTACHMENT_MAX_BYTES, ATTACHMENT_MIME_TYPES, type AttachmentCategory } from "@/lib/admin/documents.ts";
import { formatDate } from "@/lib/admin/format.ts";
import type { AttachmentRow } from "@/lib/admin/types.ts";
import { ActionButton } from "./ActionButton";
import { Alert, Field, buttonClass, inputClass } from "./ui";

export interface AttachmentItem extends AttachmentRow {
  /** URL signée de courte durée pour la miniature (images) */
  thumbUrl?: string | null;
  /** Pièce liée à une facture ou un avoir émis : non supprimable */
  locked?: boolean;
}

/**
 * Pièces jointes d'un chantier ou d'un document. Le fichier part directement vers le compartiment privé
 * « documents » de Supabase Storage avec un jeton de dépôt signé, puis la pièce est enregistrée en base.
 */
export function Attachments({
  items,
  target,
  categories,
  supabase,
  readOnly = false,
}: {
  items: AttachmentItem[];
  target: { projectId?: string | null; documentId?: string | null };
  categories: AttachmentCategory[];
  supabase: { url: string; anonKey: string } | null;
  readOnly?: boolean;
}) {
  const [category, setCategory] = useState<AttachmentCategory>(categories[0]);
  const [docDate, setDocDate] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  function upload() {
    const file = fileRef.current?.files?.[0];
    setError(null);
    setMessage(null);
    if (!file) return setError("Choisissez un fichier.");
    if (file.size > ATTACHMENT_MAX_BYTES) return setError("Fichier trop volumineux (25 Mo au maximum).");
    if (!(ATTACHMENT_MIME_TYPES as readonly string[]).includes(file.type)) return setError("Type de fichier non accepté (PDF, images, Word, Excel).");
    if (!supabase) return setError("Stockage non configuré.");
    const meta = { ...target, category, fileName: file.name, size: file.size, mimeType: file.type };
    start(async () => {
      const prepared = await prepareUpload(meta);
      if (!prepared.ok) return setError(prepared.error);
      const client = createClient(supabase.url, supabase.anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
      const { error: uploadError } = await client.storage.from("documents").uploadToSignedUrl(prepared.path, prepared.token, file, { contentType: file.type });
      if (uploadError) return setError(`Envoi du fichier impossible : ${uploadError.message}`);
      const saved = await registerAttachment({ ...meta, path: prepared.path, documentDate: docDate || null, note: note || null });
      if (saved?.error) return setError(saved.error);
      setMessage(saved?.message ?? "Pièce enregistrée.");
      setNote("");
      setDocDate("");
      if (fileRef.current) fileRef.current.value = "";
    });
  }

  return (
    <div className="grid gap-4">
      {items.length ? (
        <ul className="grid gap-2">
          {items.map((a) => (
            <li key={a.id} className="flex items-start gap-3 rounded-[2px] border border-beton-3/70 p-2">
              {isImage(a.mime_type) && a.thumbUrl ? (
                // Miniature servie par une URL signée de courte durée (compartiment privé)
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.thumbUrl} alt="" className="h-14 w-14 shrink-0 rounded-[2px] object-cover" />
              ) : (
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[2px] bg-beton-3 text-xs text-encre-2">
                  {(a.file_name.split(".").pop() ?? "").toUpperCase().slice(0, 4)}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <a href={`/lyrtechadmin/pieces/${a.id}`} target="_blank" rel="noopener" className="block truncate font-medium hover:text-lime">
                  {a.file_name}
                </a>
                <p className="text-xs text-encre-2">
                  {[ATTACHMENT_CATEGORY_LABELS[a.category], a.document_date ? formatDate(a.document_date) : null, formatBytes(a.size_bytes)].filter(Boolean).join(" · ")}
                </p>
                {a.note ? <p className="text-xs text-encre-2">{a.note}</p> : null}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <a href={`/lyrtechadmin/pieces/${a.id}?telecharger`} className={buttonClass.ghost}>
                  Télécharger
                </a>
                {!readOnly && !a.locked ? (
                  <ActionButton action={deleteAttachment.bind(null, a.id)} variant="ghost" confirm={`Supprimer définitivement « ${a.file_name} » ?`}>
                    Supprimer
                  </ActionButton>
                ) : a.locked ? (
                  <span className="text-xs text-encre-2" title="Pièce liée à une pièce comptable émise">
                    Conservée
                  </span>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-encre-2">Aucune pièce jointe.</p>
      )}

      {!readOnly ? (
        <div className="grid gap-3 border-t border-beton-3 pt-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Nature" name="attachment_category">
              <select id="attachment_category" className={inputClass} value={category} onChange={(e) => setCategory(e.target.value as AttachmentCategory)}>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {ATTACHMENT_CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={category.startsWith("pv_") ? "Date de signature du PV" : "Date de la pièce"} name="attachment_date">
              <input id="attachment_date" type="date" className={inputClass} value={docDate} onChange={(e) => setDocDate(e.target.value)} />
            </Field>
            <Field label="Fichier (PDF, image, Word, Excel ; 25 Mo max.)" name="attachment_file">
              <input id="attachment_file" ref={fileRef} type="file" accept={ATTACHMENT_MIME_TYPES.join(",")} className={`${inputClass} py-1`} />
            </Field>
          </div>
          <Field label="Note" name="attachment_note">
            <input id="attachment_note" className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          {category === "pv_reception_provisoire" ? <p className="text-xs text-encre-2">Le dépôt du PV signé et cacheté passe le chantier en « réceptionné ».</p> : null}
          {category === "pv_reception_definitive" ? <p className="text-xs text-encre-2">Le PV de réception définitive permet ensuite de libérer la retenue de garantie.</p> : null}
          {error ? <Alert>{error}</Alert> : null}
          {message ? <Alert tone="success">{message}</Alert> : null}
          <div>
            <button type="button" className={buttonClass.secondary} onClick={upload} disabled={pending}>
              {pending ? "Envoi…" : "Joindre la pièce"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
