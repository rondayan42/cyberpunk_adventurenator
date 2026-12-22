// Offline Service Worker for Cyberpunk RED Adventurenator PWA
// Caches all static assets & SRD data for 100% offline phone use,
// while ALWAYS passing /api/, /assets/, and /exports/ straight through to the Python PC server.

const CACHE_NAME = "cpr-adventurenator-v1";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/studio.css",
  "./js/api.js",
  "./js/app.js",
  "./js/beat_chart.js",
  "./js/book_compiler.js",
  "./js/editors.js",
  "./js/offline_engine.js",
  "./js/pdf_studio.js",
  "./js/reference_drawer.js",
  "./js/state.js",
  "./js/world_editors.js",
  "./data/srd_bundle.json",
  "./data/seed_projects.json",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  // Never cache local Python server API calls or uploads/exports
  if (
    event.request.method !== "GET" ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/assets/") ||
    url.pathname.startsWith("/exports/")
  ) {
    return;
  }

  // Network-first with cache fallback so updates apply immediately when online & work offline in airplane mode
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200 && url.origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request).then((hit) => hit || caches.match("./index.html")))
  );
});
