/** Pièces jointes : utilitaires sans dépendance serveur. */

/** Nom de fichier sûr pour une clé de stockage : lettres sans accents, chiffres, tirets, points */
export function storageFileName(name: string): string {
  const cleaned = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .slice(-120);
  return cleaned || "fichier";
}

/** 1 536 000 -> « 1,5 Mo » */
export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} Mo`;
}

export function isImage(mime: string | null | undefined): boolean {
  return !!mime && mime.startsWith("image/");
}
