// Bulletproof Offline Service Worker for Cyberpunk RED Adventurenator PWA
// - Cache-First + Background Revalidate for static app shell & SRD data (0ms offline launch on iOS/Android!)
// - ALWAYS bypasses /api/, /assets/, and /exports/ so PC Python Server mode stays 100% live.

const CACHE_NAME = "cpr-adventurenator-v4";
const PRECACHE_URLS = [
  "./index.html",
  "./manifest.json",
  "./css/studio.css",
  "./js/api.js",
  "./js/app.js",
  "./js/art_catalog.js",
  "./js/beat_chart.js",
  "./js/book_compiler.js",
  "./js/editors.js",
  "./js/offline_engine.js",
  "./js/pdf_studio.js",
  "./js/reference_drawer.js",
  "./js/session_combat.js",
  "./js/session_manager.js",
  "./js/state.js",
  "./js/world_editors.js",
  "./data/srd_bundle.json",
  "./data/seed_projects.json",
  "./img/hero_nightcity.webp",
  "./img/hero_live_table.webp",
  "./img/hero_firefight.webp",
  "./img/hero_netrun.webp",
  "./img/cover_redline.webp",
  "./img/cover_glen.webp",
  "./img/cover_badlands.webp",
  "./img/portrait_solo.webp",
  "./img/portrait_netrunner.webp",
  "./img/portrait_fixer.webp",
  "./img/portrait_corp.webp",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
];

// Clone response cleanly if redirected (prevents Chrome/Safari navigation crash on cached redirects)
async function cleanResponse(res) {
  if (!res || !res.redirected) return res;
  const body = await res.clone().arrayBuffer();
  return new Response(body, {
    status: res.status,
    statusText: res.statusText,
    headers: res.headers,
  });
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await Promise.all(
        PRECACHE_URLS.map(async (relPath) => {
          const absUrl = new URL(relPath, self.registration.scope).href;
          const res = await fetch(absUrl, { cache: "reload" });
          if (!res.ok) throw new Error(`Precache HTTP ${res.status} for ${absUrl}`);
          await cache.put(absUrl, await cleanResponse(res));
        })
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never intercept local PC Python server endpoints
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/assets/") ||
    url.pathname.startsWith("/exports/")
  ) {
    return;
  }

  // Navigation requests (opening app, reload, Home Screen launch with or without trailing slash)
  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const indexUrl = new URL("./index.html", self.registration.scope).href;
        const cached = await cache.match(indexUrl, { ignoreSearch: true });

        // Kick off background refresh when online
        const networkPromise = fetch(indexUrl, { cache: "no-cache" })
          .then(async (res) => {
            if (res && res.ok) {
              const cleaned = await cleanResponse(res);
              await cache.put(indexUrl, cleaned.clone());
              return cleaned;
            }
            return null;
          })
          .catch(() => null);

        // Serve cached index.html IMMEDIATELY for instant 0ms offline startup!
        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        const net = await networkPromise;
        return net || new Response("Offline — open once while online to cache app.", { status: 503 });
      })()
    );
    return;
  }

  // Static assets & JSON bundles: Cache-First + Stale-While-Revalidate
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(req, { ignoreSearch: true });

      const networkPromise = fetch(req)
        .then(async (res) => {
          if (res && res.ok) {
            const cleaned = await cleanResponse(res);
            await cache.put(req, cleaned.clone());
            return cleaned;
          }
          return res;
        })
        .catch(() => null);

      if (cached) {
        event.waitUntil(networkPromise);
        return cached;
      }
      const net = await networkPromise;
      return net || new Response("", { status: 504, statusText: "Offline" });
    })()
  );
});
