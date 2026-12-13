/**
 * Contrôle des photos reçues : type réel, dimensions, suppression des métadonnées (EXIF/GPS, XMP, commentaires).
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ImageError, inspectImage, sniffMime } from "../src/lib/admin/capture/image.ts";
import { matchCatalog, matchClient, similarity } from "../src/lib/admin/capture/matching.ts";

const seg = (marker: number, payload: number[]) => [0xff, marker, ((payload.length + 2) >> 8) & 0xff, (payload.length + 2) & 0xff, ...payload];
const ascii = (s: string) => [...Buffer.from(s, "latin1")];

function jpeg(width: number, height: number, extra: number[][] = []) {
  return new Uint8Array([
    0xff, 0xd8,
    ...seg(0xe0, ascii("JFIF\0\x01\x01\0\0\x01\0\x01\0\0")),
    ...extra.flat(),
    ...seg(0xdb, new Array(65).fill(1)),
    ...seg(0xc0, [8, height >> 8, height & 0xff, width >> 8, width & 0xff, 1, 1, 0x11, 0]),
    ...seg(0xda, [1, 1, 0, 0, 0x3f, 0]),
    0x12, 0x34, 0xff, 0x00, 0x56,
    0xff, 0xd9,
  ]);
}

function pngChunk(type: string, data: number[]) {
  const len = data.length;
  return [(len >>> 24) & 0xff, (len >>> 16) & 0xff, (len >>> 8) & 0xff, len & 0xff, ...ascii(type), ...data, 0, 0, 0, 0];
}

function png(width: number, height: number, extra: number[][] = []) {
  const be = (n: number) => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
  return new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ...pngChunk("IHDR", [...be(width), ...be(height), 8, 2, 0, 0, 0]),
    ...extra.flat(),
    ...pngChunk("IDAT", [1, 2, 3]),
    ...pngChunk("IEND", []),
  ]);
}

const contains = (hay: Uint8Array, needle: string) => Buffer.from(hay).includes(Buffer.from(needle, "latin1"));

describe("capture : contrôle de l'image reçue", () => {
  it("reconnaît le type par la signature des octets", () => {
    assert.equal(sniffMime(jpeg(800, 600)), "image/jpeg");
    assert.equal(sniffMime(png(800, 600)), "image/png");
    assert.equal(sniffMime(new Uint8Array(ascii("GIF89a......"))), null);
    assert.equal(sniffMime(new Uint8Array(ascii("<svg xmlns=..."))), null);
  });

  it("retire EXIF (GPS), XMP et commentaires d'un JPEG en gardant l'image", () => {
    const exif = seg(0xe1, ascii("Exif\0\0GPSLatitude 33.5731 -7.5898 iPhone"));
    const xmp = seg(0xe1, ascii("http://ns.adobe.com/xap/1.0/\0<x:xmpmeta>auteur</x:xmpmeta>"));
    const iptc = seg(0xed, ascii("Photoshop 3.0\0IPTC auteur"));
    const com = seg(0xfe, ascii("Commentaire prive"));
    const icc = seg(0xe2, ascii("ICC_PROFILE\0profil"));
    const input = jpeg(2000, 1500, [exif, xmp, iptc, com, icc]);
    const out = inspectImage(input);
    assert.equal(out.mime, "image/jpeg");
    assert.equal(out.width, 2000);
    assert.equal(out.height, 1500);
    for (const s of ["Exif", "GPSLatitude", "xmpmeta", "IPTC", "Commentaire"]) assert.equal(contains(out.bytes, s), false, s);
    assert.equal(contains(out.bytes, "ICC_PROFILE"), true, "le profil de couleur est conservé");
    assert.equal(contains(out.bytes, "JFIF"), true);
    // Données compressées et fin d'image recopiées telles quelles
    assert.deepEqual([...out.bytes.slice(-7)], [0x12, 0x34, 0xff, 0x00, 0x56, 0xff, 0xd9]);
    assert.equal(out.bytes.length, jpeg(2000, 1500, [icc]).length);
  });

  it("retire les blocs de texte et EXIF d'un PNG", () => {
    const out = inspectImage(png(1200, 900, [pngChunk("tEXt", ascii("Author\0Karim")), pngChunk("eXIf", ascii("MM\0*GPS")), pngChunk("tIME", [7, 234, 12, 13, 10, 0, 0])]));
    assert.equal(out.mime, "image/png");
    assert.equal(out.width, 1200);
    assert.equal(out.height, 900);
    assert.equal(contains(out.bytes, "Karim"), false);
    assert.equal(contains(out.bytes, "eXIf"), false);
    assert.equal(contains(out.bytes, "IDAT"), true);
    assert.equal(contains(out.bytes, "IEND"), true);
  });

  it("refuse les formats, tailles et fichiers invalides", () => {
    assert.throws(() => inspectImage(new Uint8Array(ascii("<svg><script>alert(1)</script></svg>"))), ImageError);
    assert.throws(() => inspectImage(new Uint8Array(ascii("%PDF-1.7 ..."))), ImageError);
    assert.throws(() => inspectImage(jpeg(9000, 600)), /trop grande/);
    assert.throws(() => inspectImage(jpeg(150, 100)), /trop petite/);
    assert.throws(() => inspectImage(jpeg(800, 600).slice(0, 30)), ImageError);
    assert.throws(() => inspectImage(png(800, 600).slice(0, 40)), ImageError);
    const noSof = new Uint8Array([0xff, 0xd8, ...seg(0xe0, ascii("JFIF\0")), ...seg(0xda, [1]), 0xff, 0xd9]);
    assert.throws(() => inspectImage(noSof), /dimensions/);
  });
});

describe("capture : rapprochement avec le catalogue et les clients", () => {
  const catalog = [
    { id: "a", designation: "Câble U1000 R2V 3G2.5 mm²" },
    { id: "b", designation: "Câble U1000 R2V 3G1.5 mm²" },
    { id: "c", designation: "Disjoncteur divisionnaire 16 A" },
    { id: "d", designation: "Spot LED encastrable 7 W" },
  ];

  it("retrouve l'article malgré accents, abréviations et casse", () => {
    assert.equal(matchCatalog("cable u1000 r2v 3g2.5", catalog)?.item.id, "a");
    assert.equal(matchCatalog("Disjoncteur 16A", catalog)?.item.id, "c");
    assert.equal(matchCatalog("spots led encastrés 7w", catalog)?.item.id, "d");
  });

  it("ne confond pas deux sections de câble", () => {
    assert.ok(similarity("Câble 3G2.5", "Câble 3G1.5") < similarity("Câble 3G2.5", "Câble 3G2.5 mm²"));
    assert.equal(matchCatalog("cable 3G1.5 mm²", catalog)?.item.id, "b");
  });

  it("ne propose rien quand rien ne ressemble", () => {
    assert.equal(matchCatalog("Climatiseur split 12000 BTU", catalog), null);
    assert.equal(matchCatalog("x", []), null);
  });

  it("rapproche le client par ICE, puis par nom", () => {
    const clients = [
      { id: "1", name: "Riad Atlas SARL", ice: "001234567000089" },
      { id: "2", name: "Société Générale des Travaux du Maroc", ice: null },
    ];
    assert.deepEqual(matchClient({ name: "Autre nom", ice: "001234567000089" }, clients)?.client.id, "1");
    assert.equal(matchClient({ name: "RIAD ATLAS", ice: null }, clients)?.client.id, "1");
    assert.equal(matchClient({ name: "Hôtel Kenzi", ice: null }, clients), null);
    assert.equal(matchClient({ name: null, ice: null }, clients), null);
  });
});
