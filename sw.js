const CACHE_NAME = "hera-pwa-v34";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon-maskable-512.png",
  "./assets/den_bg.jpg",
  "./assets/logo_wm.png",
  "./assets/lock_hera.jpg",
  "./assets/chibi/idle.png",
  "./assets/chibi/listening.png",
  "./assets/chibi/focus_thinking.png",
  "./assets/chibi/speaking.png",
  "./assets/chibi/poked.png",
  "./assets/chibi/sleep.png",
  "./assets/chibi/walk.png",
  "./assets/chibi/bored.png",
  "./assets/chibi/punch_icon.png",
  "./assets/chibi/bonked.png",
  "./assets/chibi/dizzy.png",
  "./assets/chibi/fainted.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Never intercept cross-origin API calls (Railway / Render / Google)
  if (url.origin !== self.location.origin) return;

  // Network-first for HTML & manifest so git push updates appear immediately
  if (req.mode === "navigate" || url.pathname.endsWith(".html") || url.pathname.endsWith("manifest.json")) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match("./index.html")))
    );
    return;
  }

  // Cache-first for static images/assets
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      });
    })
  );
});
