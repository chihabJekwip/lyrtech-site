/*
 * Service worker de l'administration Lyrtech, limité à la portée /lyrtechadmin (le site public n'est pas concerné).
 *
 * Ce qu'il met en cache, et seulement cela :
 * - les fichiers /_next/static (code et styles publics, noms à empreinte, identiques pour tout visiteur) ;
 * - les icônes de l'application ;
 * - la page de capture /lyrtechadmin/capture, qui ne contient aucune donnée (ni client, ni montant, ni e-mail) :
 *   elle permet de photographier un document sans réseau.
 * Jamais : les autres pages, les données Supabase, les PDF, les photos envoyées, les réponses des actions.
 * Les photos prises hors ligne attendent dans IndexedDB (base « lyrtech-admin ») jusqu'au retour du réseau.
 *
 * Connexion Google : les navigations vers Google et Supabase (autres origines) ne passent pas par ce fichier,
 * et /lyrtechadmin/auth/* va toujours au réseau.
 */

const VERSION = "2026-12-14.1";
const PREFIX = "lyrtech-admin-";
const STATIC_CACHE = PREFIX + "static";
const PAGE_CACHE = PREFIX + "pages-" + VERSION;
const SCOPE = "/lyrtechadmin";
const CAPTURE_PAGE = "/lyrtechadmin/capture";
const MAX_STATIC_ENTRIES = 400;
const SYNC_TAG = "lyrtech-captures";
const UPLOAD_URL = "/lyrtechadmin/captures/envoi";
const QUEUE_DB = "lyrtech-admin";
const QUEUE_STORE = "captures";

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = [STATIC_CACHE, PAGE_CACHE];
      for (const name of await caches.keys()) {
        if (name.startsWith(PREFIX) && !keep.includes(name)) await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Déconnexion : les caches de l'administration sont vidés, la requête suit son cours normalement
  if (request.method === "POST" && url.pathname === SCOPE + "/auth/deconnexion") {
    event.waitUntil(clearCaches());
    return;
  }
  if (request.method !== "GET") return;
  if (url.pathname.startsWith(SCOPE + "/auth/")) return;

  if (url.pathname.startsWith("/_next/static/") || /^\/lyrtechadmin\/icons\/[a-z0-9-]+\.png$/.test(url.pathname)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (request.mode === "navigate" && (url.pathname === SCOPE || url.pathname.startsWith(SCOPE + "/"))) {
    event.respondWith(navigate(request, url));
  }
});

/** Fichiers à empreinte : le cache d'abord, le réseau sinon (puis mis en cache) */
async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok && response.type === "basic") {
    await cache.put(request, response.clone());
    trim(cache);
  }
  return response;
}

async function trim(cache) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - MAX_STATIC_ENTRIES; i++) await cache.delete(keys[i]);
}

/** Pages : toujours le réseau. Sans réseau : la page de capture si elle a déjà été chargée, sinon une page d'attente. */
async function navigate(request, url) {
  try {
    const response = await fetch(request);
    if (url.pathname === CAPTURE_PAGE && isCacheablePage(response)) {
      const cache = await caches.open(PAGE_CACHE);
      await cache.put(CAPTURE_PAGE, response.clone());
    }
    return response;
  } catch {
    if (url.pathname === CAPTURE_PAGE) {
      const cached = await caches.match(CAPTURE_PAGE, { cacheName: PAGE_CACHE });
      if (cached) return cached;
    }
    const hasCapture = !!(await caches.match(CAPTURE_PAGE, { cacheName: PAGE_CACHE }));
    return offlinePage(hasCapture);
  }
}

/** Seule une vraie page (pas une redirection vers la connexion) est gardée */
function isCacheablePage(response) {
  return response.ok && response.type === "basic" && !response.redirected && (response.headers.get("content-type") || "").includes("text/html");
}

function offlinePage(hasCapture) {
  const action = hasCapture
    ? '<a class="b" href="' + CAPTURE_PAGE + '">Photographier un document</a><p>Les photos restent sur le téléphone et partent au retour du réseau.</p>'
    : "<p>Ouvrez une fois la page « Capturer » avec du réseau pour pouvoir photographier des documents hors ligne.</p>";
  const html =
    '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
    '<meta name="robots" content="noindex"><title>Hors ligne · Lyrtech Admin</title>' +
    "<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#06110d;color:#eef2ed;font:16px/1.5 system-ui,sans-serif;padding:24px;box-sizing:border-box}" +
    "main{max-width:24rem}h1{font-size:1.25rem;margin:0 0 .5rem}p{color:#a3b3aa}a{color:#eef2ed}" +
    ".b{display:block;margin:1.25rem 0 .5rem;padding:.9rem 1rem;background:#b5d334;color:#06110d;font-weight:600;text-align:center;text-decoration:none;border-radius:2px}</style>" +
    "</head><body><main><h1>Pas de connexion</h1><p>L'administration a besoin du réseau pour afficher les devis, factures et clients.</p>" +
    action +
    '<p><a href="">Réessayer</a></p></main></body></html>';
  return new Response(html, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

async function clearCaches() {
  for (const name of await caches.keys()) if (name.startsWith(PREFIX)) await caches.delete(name);
}

/** Prépare le fonctionnement hors ligne : page de capture et ses fichiers, chargés en tâche de fond (connecté) */
async function warm() {
  let response;
  try {
    response = await fetch(CAPTURE_PAGE, { credentials: "same-origin" });
  } catch {
    return;
  }
  if (!isCacheablePage(response)) return;
  const html = await response.clone().text();
  const pages = await caches.open(PAGE_CACHE);
  await pages.put(CAPTURE_PAGE, response);
  const assets = new Set(html.match(/\/_next\/static\/[^"'\s\\)<>]+/g) || []);
  const cache = await caches.open(STATIC_CACHE);
  let n = 0;
  for (const path of assets) {
    if (n++ >= 80) break;
    const url = path.replace(/&amp;/g, "&");
    if (await cache.match(url)) continue;
    try {
      const r = await fetch(url, { credentials: "same-origin" });
      if (r.ok && r.type === "basic") await cache.put(url, r);
    } catch {
      return;
    }
  }
  trim(cache);
}

self.addEventListener("message", (event) => {
  if (event.origin && event.origin !== self.location.origin) return;
  const type = event.data && event.data.type;
  if (type === "warm") event.waitUntil(warm());
  if (type === "clear") event.waitUntil(clearCaches());
});

// ---------------------------------------------------------------------------------------------
// File d'attente hors ligne : envoi en arrière-plan (Background Sync, Android / Chrome).
// Si une page de l'administration est ouverte, c'est elle qui envoie (même code que l'interface) ;
// sinon le service worker envoie lui-même. Un envoi répété est sans effet (client_key unique côté serveur).
// ---------------------------------------------------------------------------------------------

self.addEventListener("sync", (event) => {
  if (event.tag === SYNC_TAG) event.waitUntil(syncQueue());
});

async function syncQueue() {
  const windows = await self.clients.matchAll({ type: "window" });
  if (windows.length) {
    for (const w of windows) w.postMessage({ type: "flush-queue" });
    return;
  }
  const db = await openQueue();
  try {
    const items = await all(db);
    for (const item of items) {
      if (item.state === "refusee") continue;
      const form = new FormData();
      form.append("photo", item.blob, "capture.jpg");
      form.append("client_key", item.id);
      form.append("kind", item.kind || "autre");
      if (item.note) form.append("note", item.note);
      let response;
      try {
        response = await fetch(UPLOAD_URL, { method: "POST", body: form, credentials: "same-origin", redirect: "manual" });
      } catch {
        // Toujours pas de réseau : le navigateur relancera la synchronisation
        throw new Error("hors ligne");
      }
      if (response.type === "opaqueredirect" || response.status === 401) return;
      if (response.ok) await remove(db, item.id);
      else if (response.status >= 400 && response.status < 500) {
        const body = await response.json().catch(() => ({}));
        await put(db, Object.assign({}, item, { state: "refusee", error: body.error || "Photo refusée par le serveur." }));
      } else throw new Error("serveur indisponible");
    }
  } finally {
    db.close();
  }
}

function openQueue() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(QUEUE_DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(QUEUE_STORE)) req.result.createObjectStore(QUEUE_STORE, { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx(db, mode, fn) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(QUEUE_STORE, mode);
    const req = fn(t.objectStore(QUEUE_STORE));
    t.oncomplete = () => resolve(req && req.result);
    t.onerror = () => reject(t.error);
  });
}

const all = (db) => tx(db, "readonly", (s) => s.getAll());
const remove = (db, id) => tx(db, "readwrite", (s) => s.delete(id));
const put = (db, item) => tx(db, "readwrite", (s) => s.put(item));
