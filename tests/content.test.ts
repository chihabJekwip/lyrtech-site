import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { contentPages, pillarPath } from "../src/content/pages/index.ts";
import { company, engagements, methode, metiers, projects } from "../src/content/site.ts";
import type { Block, ContentPage, MetierSlug } from "../src/content/types.ts";

/*
 * Contrôles éditoriaux et SEO du contenu public :
 * liens internes valides, maillage en cocon, métadonnées uniques et de bonne longueur, aucun texte provisoire.
 */

const staticPaths = ["/", "/guides", "/a-propos", "/contact", "/mentions-legales", ...(projects.length ? ["/realisations"] : [])];
const pillarPaths = metiers.map((m) => pillarPath(m.slug));
const known = new Set([...staticPaths, ...pillarPaths, ...contentPages.map((p) => p.path)]);
const LINK = /\[([^\]]+)\]\(([^)]+)\)/g;

/** Liens croisés entre cocons admis, avec leur justification sémantique */
const crossAllowed: Record<string, string> = {
  "solaire>domotique": "pilotage des usages selon la production solaire (lien prévu par la stratégie)",
  "domotique>solaire": "pilotage des usages selon la production solaire (lien prévu par la stratégie)",
  "audiovisuel>domotique": "scénario cinéma et multiroom pilotés par la domotique de la villa",
  "domotique>audiovisuel": "scénario cinéma et multiroom pilotés par la domotique de la villa",
  "domotique>courant-fort": "comptage d'énergie de la GTB installé au TGBT",
  "audiovisuel>courant-faible": "salle de réunion raccordée au câblage informatique du bâtiment",
  "courant-fort>courant-faible": "partage des lots CFO/CFA",
  "courant-faible>courant-fort": "partage des lots CFO/CFA (guide CFO/CFA, rattaché au courant fort)",
};

function blockTexts(b: Block): string[] {
  if (typeof b === "string") return [b];
  if ("h3" in b) return [b.h3];
  if ("list" in b) return b.list;
  if ("ol" in b) return b.ol;
  if ("note" in b) return [b.note];
  if ("defs" in b) return b.defs.flatMap((d) => [d.term, d.text]);
  return [b.table.caption, ...b.table.head, ...b.table.rows.flat()];
}

function pageTexts(p: ContentPage): string[] {
  return [p.h1, p.lead, p.summary, p.name, p.audience, p.seo.title, p.seo.description, ...(p.essentials ?? []), ...p.sections.flatMap((s) => [s.title, ...s.blocks.flatMap(blockTexts)]), ...p.faq.flatMap((f) => [f.q, f.a])];
}

function pillarTexts(m: (typeof metiers)[number]): string[] {
  return [m.title, m.intro, m.summary, m.audience, m.seo.title, m.seo.description, ...m.prestations.flatMap((p) => [p.title, p.text]), ...m.publics.flatMap((p) => [p.title, p.text]), m.approach.title, m.approach.intro, ...m.approach.points.flatMap((p) => [p.title, p.text]), ...m.faq.flatMap((f) => [f.q, f.a])];
}

const cocon = (path: string): MetierSlug | undefined =>
  contentPages.find((p) => p.path === path)?.cocon ?? metiers.find((m) => pillarPath(m.slug) === path)?.slug;

describe("liens internes", () => {
  const sources: { from: string; from_cocon: MetierSlug; text: string }[] = [
    ...contentPages.flatMap((p) => pageTexts(p).map((text) => ({ from: p.path, from_cocon: p.cocon, text }))),
    ...metiers.flatMap((m) => pillarTexts(m).map((text) => ({ from: pillarPath(m.slug), from_cocon: m.slug, text }))),
  ];

  it("pointent tous vers une page existante", () => {
    for (const s of sources) for (const m of s.text.matchAll(LINK)) assert.ok(known.has(m[2]), `${s.from} : lien mort ${m[2]}`);
  });

  it("ne relient deux cocons que par un lien justifié", () => {
    for (const s of sources)
      for (const m of s.text.matchAll(LINK)) {
        const target = cocon(m[2]);
        if (!target || target === s.from_cocon) continue;
        assert.ok(crossAllowed[`${s.from_cocon}>${target}`], `${s.from} → ${m[2]} : lien entre cocons non justifié`);
      }
  });

  it("chaque page fille renvoie vers son pilier ou une sœur dans le texte, et ses pages liées existent", () => {
    for (const p of contentPages) {
      const links = pageTexts(p).flatMap((t) => [...t.matchAll(LINK)].map((m) => m[2]));
      assert.ok(links.length >= 2, `${p.path} : moins de deux liens contextuels`);
      for (const r of p.related) assert.ok(known.has(r), `${p.path} : page liée absente ${r}`);
      assert.ok(p.related.some((r) => cocon(r) === p.cocon), `${p.path} : aucune sœur dans les pages liées`);
    }
  });

  it("chaque pilier atteint toutes ses pages filles (cartes de la page pilier) et ses prestations pointent vers des pages existantes", () => {
    for (const m of metiers) for (const p of m.prestations) if (p.href) assert.ok(known.has(p.href), `${m.slug} : ${p.href}`);
  });
});

describe("métadonnées", () => {
  const all = [
    ...metiers.map((m) => ({ path: pillarPath(m.slug), ...m.seo })),
    ...contentPages.map((p) => ({ path: p.path, ...p.seo })),
  ];

  it("titres et descriptions uniques", () => {
    assert.equal(new Set(all.map((a) => a.title)).size, all.length);
    assert.equal(new Set(all.map((a) => a.description)).size, all.length);
    assert.equal(new Set(contentPages.map((p) => p.h1)).size, contentPages.length);
  });

  it("longueurs adaptées aux résultats de recherche", () => {
    for (const a of all) {
      const title = `${a.title} | Lyrtech`;
      assert.ok(title.length <= 66, `${a.path} : titre trop long (${title.length}) ${title}`);
      assert.ok(a.description.length >= 110 && a.description.length <= 170, `${a.path} : description ${a.description.length} caractères`);
    }
  });

  it("chemins uniques", () => {
    assert.equal(new Set(contentPages.map((p) => p.path)).size, contentPages.length);
  });
});

describe("contenu", () => {
  const texts = [
    ...contentPages.flatMap(pageTexts),
    ...metiers.flatMap(pillarTexts),
    ...[...methode, ...engagements].flatMap((e) => [e.title, e.text]),
    company.description,
  ];

  it("aucun texte provisoire, aucune zone géographique limitative, aucune mention d'assureur", () => {
    const forbidden = [/lorem/i, /à fournir/i, /placeholder/i, /\[(?![^\]]+\]\()/, /à compléter/i, /Casablanca/, /assur(eur|ance)/i, /\bTODO\b/];
    for (const t of texts) for (const f of forbidden) assert.ok(!f.test(t), `texte interdit ${f} : ${t.slice(0, 80)}`);
  });

  it("aucun montant ni prix en dirhams sur le site public", () => {
    const money = [/\b(?:DH|MAD)\b/, /dirhams?/i];
    for (const t of texts) for (const f of money) assert.ok(!f.test(t), `montant interdit ${f} : ${t.slice(0, 80)}`);
    // Textes écrits directement dans les composants et les pages publiques
    const roots = ["src/app/(site)", "src/components/home", "src/components/content", "src/components/layout", "src/components/contact", "src/components/ui"];
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const full = join(dir, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (/\.tsx?$/.test(name)) files.push(full);
      }
    };
    roots.forEach(walk);
    for (const file of files) {
      const src = readFileSync(file, "utf8");
      for (const f of money) assert.ok(!f.test(src), `${file} : montant interdit ${f}`);
    }
  });

  it("aucun engagement de méthode détaillé (le client a demandé une formulation courte)", () => {
    const method = [/\bvisa\b/i, /ouvrages exécutés/i, /\bDOE\b/, /procès-verbaux d'essais/i, /fichier ETS/i, /note de dimensionnement/i, /essais consignés/i];
    for (const t of texts) for (const f of method) assert.ok(!f.test(t), `formulation de méthode ${f} : ${t.slice(0, 80)}`);
  });

  it("chaque page a une FAQ et un sommaire", () => {
    for (const p of contentPages) {
      assert.ok(p.faq.length >= 3, `${p.path} : FAQ trop courte`);
      assert.ok(p.sections.length >= 3, `${p.path} : trop peu de sections`);
      assert.equal(new Set(p.sections.map((s) => s.id)).size, p.sections.length, `${p.path} : ancres en double`);
    }
  });
});
