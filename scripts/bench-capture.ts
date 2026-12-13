/**
 * Banc d'essai de la capture photo : compare plusieurs fournisseurs / modèles sur les mêmes photos.
 *
 *   node scripts/bench-capture.ts --images bench-images [--config bench.config.json] [--sortie bench-out]
 *                                 [--type liste] [--seulement nom1,nom2] [--repetitions 1] [--delai 110]
 *
 * Pour chaque image JPEG ou PNG du dossier (et sa vérité terrain facultative « <nom>.attendu.json ») et chaque
 * configuration active de bench.config.json dont la variable de clé est définie : appel du modèle avec exactement
 * les consignes, le schéma et la validation de l'application (src/lib/admin/capture/providers.ts), mesure du temps,
 * des jetons, du coût estimé, de la validité du JSON et, avec une vérité terrain, du score (lignes trouvées, manquées,
 * en trop ; quantités, unités et prix exacts ; ressemblance des désignations).
 * Sorties dans --sortie : rapport-<date>.md, resultats-<date>.csv et les réponses brutes (<date>/<config>/<image>.json).
 *
 * Node 22.18 ou plus récent (TypeScript exécuté directement), aucune dépendance. Les clés ne sont lues que dans les
 * variables d'environnement nommées par la configuration ; elles ne sont jamais écrites dans les sorties.
 * ATTENTION : chaque appel est facturé par le fournisseur, et les photos partent chez lui (voir supabase/README.md).
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, extname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { CAPTURE_MAX_EDGE, isCaptureKind, type CaptureKind } from "../src/lib/admin/capture/constants.ts";
import { ImageError, inspectImage, type InspectedImage } from "../src/lib/admin/capture/image.ts";
import { formatUsd } from "../src/lib/admin/capture/pricing.ts";
import { extractWithProvider, PROVIDER_TIMEOUT_MS, type ProviderConfig } from "../src/lib/admin/capture/providers.ts";
import { BenchError, parseBenchConfig, parseExpected, renderCsv, renderMarkdown, scoreLines, type BenchConfig, type BenchRow, type Expected } from "./bench-capture-lib.ts";

const USAGE = "Usage : node scripts/bench-capture.ts --images <dossier> [--config bench.config.json] [--sortie bench-out] [--type autre] [--seulement nom1,nom2] [--repetitions 1] [--delai 110]";

function fail(message: string): never {
  console.error(message);
  process.exit(2);
}

interface BenchImage {
  name: string;
  image: InspectedImage | null;
  error: string | null;
  note: string | null;
  expected: Expected | null;
  expectedError: string | null;
}

function loadImages(dir: string): BenchImage[] {
  if (!existsSync(dir)) fail(`Dossier d'images introuvable : ${dir}`);
  const files = readdirSync(dir)
    .filter((f) => /\.(jpe?g|png)$/i.test(f))
    .sort();
  if (!files.length) fail(`Aucune image JPEG ou PNG dans ${dir}`);
  return files.map((name) => {
    const item: BenchImage = { name, image: null, error: null, note: null, expected: null, expectedError: null };
    try {
      item.image = inspectImage(new Uint8Array(readFileSync(join(dir, name))));
      if (Math.max(item.image.width, item.image.height) > CAPTURE_MAX_EDGE) {
        item.note = `${item.image.width} × ${item.image.height} px : plus grande que les photos envoyées par le téléphone (${CAPTURE_MAX_EDGE} px au plus) ; jetons et coût surestimés. Réduire l'image pour un essai représentatif.`;
      }
    } catch (e) {
      item.error = e instanceof ImageError ? e.message : "image illisible";
      item.note = `refusée : ${item.error}`;
    }
    const expectedPath = join(dir, `${basename(name, extname(name))}.attendu.json`);
    if (existsSync(expectedPath)) {
      try {
        item.expected = parseExpected(JSON.parse(readFileSync(expectedPath, "utf8")));
      } catch (e) {
        item.expectedError = e instanceof BenchError ? e.message : `vérité terrain illisible (${e instanceof Error ? e.message : String(e)})`;
        item.note = [item.note, item.expectedError].filter(Boolean).join(" ; ");
      }
    }
    return item;
  });
}

const safeName = (s: string) => s.replace(/[^\w.@+-]+/g, "_").slice(0, 100);

async function main() {
  let args;
  try {
    args = parseArgs({
      options: {
        images: { type: "string" },
        config: { type: "string", default: "bench.config.json" },
        sortie: { type: "string", default: "bench-out" },
        type: { type: "string", default: "autre" },
        seulement: { type: "string" },
        repetitions: { type: "string", default: "1" },
        delai: { type: "string" },
        aide: { type: "boolean", short: "h" },
      },
      allowPositionals: true,
    });
  } catch (e) {
    fail(`${e instanceof Error ? e.message : String(e)}\n${USAGE}`);
  }
  const { values, positionals } = args;
  if (values.aide) {
    console.log(USAGE);
    return;
  }
  const imagesDir = values.images ?? positionals[0];
  if (!imagesDir) fail(USAGE);
  const defaultKind = values.type as string;
  if (!isCaptureKind(defaultKind)) fail("--type : bc_client, liste, plan, devis_fournisseur ou autre.");
  const repetitions = Number(values.repetitions);
  if (!Number.isInteger(repetitions) || repetitions < 1 || repetitions > 10) fail("--repetitions : entier de 1 à 10.");
  const timeoutMs = values.delai ? Number(values.delai) * 1000 : PROVIDER_TIMEOUT_MS;
  if (!Number.isFinite(timeoutMs) || timeoutMs < 1000 || timeoutMs > 600_000) fail("--delai : secondes, de 1 à 600.");

  let configs: BenchConfig[];
  try {
    configs = parseBenchConfig(JSON.parse(readFileSync(resolve(values.config as string), "utf8")));
  } catch (e) {
    fail(e instanceof BenchError ? e.message : `Configuration illisible (${values.config}) : ${e instanceof Error ? e.message : String(e)}`);
  }
  if (values.seulement) {
    const wanted = new Set(values.seulement.split(",").map((s) => s.trim()).filter(Boolean));
    const unknown = [...wanted].filter((n) => !configs.some((c) => c.nom === n));
    if (unknown.length) fail(`--seulement : configuration(s) inconnue(s) : ${unknown.join(", ")}`);
    configs = configs.filter((c) => wanted.has(c.nom));
  }

  const images = loadImages(resolve(imagesDir));
  const startedAt = new Date();
  const stamp = startedAt.toISOString().replace(/[:.]/g, "-").replace(/Z$/, "");
  const outDir = resolve(values.sortie as string);
  const rawDir = join(outDir, stamp);
  mkdirSync(rawDir, { recursive: true });

  const rows: BenchRow[] = [];
  for (const config of configs) {
    const apiKey = process.env[config.variableCle]?.trim();
    if (!apiKey) {
      console.error(`[${config.nom}] ignorée : variable ${config.variableCle} absente.`);
      for (const img of images) rows.push({ config, image: img.name, repetition: 1, skipped: `variable ${config.variableCle} absente`, outcome: null, score: null, expectedError: null });
      continue;
    }
    const providerConfig: ProviderConfig = {
      provider: config.fournisseur,
      baseUrl: config.baseUrl,
      apiKey,
      apiKeyVar: config.variableCle,
      model: config.modele,
      jsonMode: config.modeJson,
    };
    for (const img of images) {
      for (let rep = 1; rep <= repetitions; rep++) {
        if (!img.image) {
          rows.push({ config, image: img.name, repetition: rep, skipped: `image refusée (${img.error})`, outcome: null, score: null, expectedError: null });
          continue;
        }
        const kind: CaptureKind = img.expected?.kind ?? defaultKind;
        const outcome = await extractWithProvider(providerConfig, { bytes: img.image.bytes, mime: img.image.mime }, kind, { timeoutMs, priceOverride: config.prix });
        const score = img.expected && outcome.ok ? scoreLines(img.expected.lines, outcome.extraction.lines) : img.expected ? scoreLines(img.expected.lines, []) : null;
        rows.push({ config, image: img.name, repetition: rep, skipped: null, outcome, score, expectedError: img.expectedError });
        const dir = join(rawDir, safeName(config.nom));
        mkdirSync(dir, { recursive: true });
        writeFileSync(
          join(dir, `${safeName(basename(img.name, extname(img.name)))}${repetitions > 1 ? `-${rep}` : ""}.json`),
          JSON.stringify(
            {
              image: img.name,
              configuration: config.nom,
              modele: config.modele,
              ok: outcome.ok,
              etape_echec: outcome.ok ? null : outcome.stage,
              erreur: outcome.ok ? null : outcome.error.message,
              statut_http: outcome.ok ? null : outcome.httpStatus,
              duree_ms: outcome.durationMs,
              usage: outcome.usage,
              mode_json: outcome.jsonMode,
              extraction: outcome.ok ? outcome.extraction : null,
              score,
              reponse_brute: outcome.rawText?.slice(0, 50_000) ?? null,
            },
            null,
            2,
          ),
        );
        const status = outcome.ok ? `OK, ${outcome.extraction.lines.length} ligne(s)` : `échec (${outcome.stage}) : ${outcome.error.message}`;
        const scoreText = score ? `, ${score.found}/${score.expected} trouvée(s), ${score.extra} en trop` : "";
        console.error(`[${config.nom}] ${img.name}${repetitions > 1 ? ` #${rep}` : ""} : ${status}${scoreText}, ${(outcome.durationMs / 1000).toFixed(1)} s, ${formatUsd(outcome.usage.costUsd)}`);
      }
    }
  }

  const md = renderMarkdown({
    startedAt,
    imagesDir,
    images: images.map((i) => ({ name: i.name, note: i.note, hasExpected: !!i.expected })),
    configs,
    rows,
  });
  const mdPath = join(outDir, `rapport-${stamp}.md`);
  const csvPath = join(outDir, `resultats-${stamp}.csv`);
  writeFileSync(mdPath, md);
  writeFileSync(csvPath, renderCsv(rows));
  console.log(`Rapport : ${mdPath}`);
  console.log(`CSV : ${csvPath}`);
  console.log(`Réponses brutes : ${rawDir}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
