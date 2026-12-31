const name = "orbit-" + self.registration.scope + "-";
const cacheKey = name + "v19";
const appFiles = [
  "./",
  "index.html",
  "config.js",
  "theme.js",
  "i18n.js",
  "base.css",
  "orbit.css",
  "today.css",
  "planner.css",
  "habits.css",
  "goals.css",
  "sleep.css",
  "insights.css",
  "appearance.css",
  "security.js",
  "sync.js",
  "planner.js",
  "app.js",
  "actions.js",
  "manifest.webmanifest",
  "assets/orbita-mark.svg",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "assets/manrope-latin-wght-normal.woff2",
  "assets/inter-latin-wght-normal.woff2",
  "assets/inter-cyrillic-wght-normal.woff2",
];
const urls = new Set(appFiles.map((file) => new URL(file, self.registration.scope).href));
self.addEventListener("install", (event) =>
  event.waitUntil(caches.open(cacheKey).then((c) => c.addAll(appFiles.map(file => new Request(file, {cache:"reload"}))))),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (let k of await caches.keys())
        if (k.startsWith(name) && k !== cacheKey) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const r = event.request;
  if (r.method !== "GET" || !urls.has(r.url)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheKey);
      const stored = await cache.match(r);
      if (stored) return stored;
      // On first load or a missing asset, never cache redirected or opaque content.
      const response = await fetch(r);
      if (response.ok && response.type === "basic" && !response.redirected)
        await cache.put(r, response.clone());
      return response;
    })(),
  );
});
