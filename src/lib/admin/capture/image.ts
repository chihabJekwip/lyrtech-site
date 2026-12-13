/**
 * Contrôle des images reçues côté serveur : type réel (signature des octets, pas l'extension ni l'en-tête annoncé),
 * dimensions, et suppression des métadonnées (EXIF : position GPS, modèle du téléphone, date ; XMP ; IPTC ;
 * commentaires). Module pur, testé dans tests/capture-image.test.ts.
 */
import { CAPTURE_MAX_DIMENSION, CAPTURE_MIN_EDGE, type CaptureMime } from "./constants.ts";

export interface InspectedImage {
  mime: CaptureMime;
  width: number;
  height: number;
  /** Image sans métadonnées */
  bytes: Uint8Array;
}

export class ImageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImageError";
  }
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

export function sniffMime(b: Uint8Array): CaptureMime | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && PNG_SIGNATURE.every((v, i) => b[i] === v)) return "image/png";
  return null;
}

/** Contrôle complet : type, structure, dimensions ; renvoie l'image nettoyée. */
export function inspectImage(input: Uint8Array): InspectedImage {
  const mime = sniffMime(input);
  if (!mime) throw new ImageError("Format refusé : JPEG ou PNG uniquement.");
  const { bytes, width, height } = mime === "image/jpeg" ? stripJpeg(input) : stripPng(input);
  if (!width || !height) throw new ImageError("Image illisible (dimensions introuvables).");
  if (width > CAPTURE_MAX_DIMENSION || height > CAPTURE_MAX_DIMENSION) throw new ImageError(`Image trop grande (${width} × ${height} px).`);
  if (Math.max(width, height) < CAPTURE_MIN_EDGE) throw new ImageError(`Image trop petite pour être lue (${width} × ${height} px).`);
  return { mime, width, height, bytes };
}

const u16 = (b: Uint8Array, i: number) => (b[i] << 8) | b[i + 1];
const u32 = (b: Uint8Array, i: number) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;

// Segments JPEG conservés avant les données : JFIF (APP0), profil de couleur ICC (APP2), Adobe (APP14), tables, trames.
// Retirés : APP1 (EXIF, XMP), APP3 à APP13 (dont IPTC), APP15, commentaires (COM).
function keepJpegSegment(marker: number): boolean {
  if (marker === 0xfe) return false;
  if (marker >= 0xe0 && marker <= 0xef) return marker === 0xe0 || marker === 0xe2 || marker === 0xee;
  return true;
}

const SOF = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);

export function stripJpeg(b: Uint8Array): { bytes: Uint8Array; width: number; height: number } {
  const out: Uint8Array[] = [b.subarray(0, 2)];
  let i = 2;
  let width = 0;
  let height = 0;
  while (i < b.length) {
    if (b[i] !== 0xff) throw new ImageError("JPEG invalide.");
    // Octets de bourrage 0xFF
    while (i < b.length && b[i] === 0xff) i++;
    if (i >= b.length) throw new ImageError("JPEG tronqué.");
    const marker = b[i];
    const start = i - 1;
    i++;
    if (marker === 0xd9) {
      out.push(b.subarray(start, i));
      break;
    }
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      out.push(b.subarray(start, i));
      continue;
    }
    if (i + 2 > b.length) throw new ImageError("JPEG tronqué.");
    const len = u16(b, i);
    if (len < 2 || i + len > b.length) throw new ImageError("JPEG invalide.");
    if (SOF.has(marker) && len >= 7) {
      height = u16(b, i + 3);
      width = u16(b, i + 5);
    }
    if (marker === 0xda) {
      // Début des données compressées : le reste du fichier est recopié tel quel
      out.push(b.subarray(start));
      break;
    }
    if (keepJpegSegment(marker)) out.push(b.subarray(start, i + len));
    i += len;
  }
  return { bytes: concat(out), width, height };
}

const PNG_DROP = new Set(["tEXt", "zTXt", "iTXt", "eXIf", "tIME"]);

export function stripPng(b: Uint8Array): { bytes: Uint8Array; width: number; height: number } {
  const out: Uint8Array[] = [b.subarray(0, 8)];
  let i = 8;
  let width = 0;
  let height = 0;
  let ended = false;
  while (i + 12 <= b.length) {
    const len = u32(b, i);
    const type = String.fromCharCode(b[i + 4], b[i + 5], b[i + 6], b[i + 7]);
    const end = i + 12 + len;
    if (end > b.length) throw new ImageError("PNG tronqué.");
    if (type === "IHDR" && len >= 8) {
      width = u32(b, i + 8);
      height = u32(b, i + 12);
    }
    if (!PNG_DROP.has(type)) out.push(b.subarray(i, end));
    i = end;
    if (type === "IEND") {
      ended = true;
      break;
    }
  }
  if (!ended) throw new ImageError("PNG invalide.");
  return { bytes: concat(out), width, height };
}

function concat(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}
