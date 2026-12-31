const name = "orbit-" + self.registration.scope + "-";
const cacheKey = name + "v15";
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
  "sync.js",
  "planner.js",
  "app.js",
  "actions.js",
  "manifest.webmanifest",
  "assets/dusk.png",
  "assets/morning.png",
  "assets/day.png",
  "assets/night.png",
  "assets/orbit.svg",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "assets/manrope-latin-wght-normal.woff2",
  "assets/inter-latin-wght-normal.woff2",
  "assets/inter-cyrillic-wght-normal.woff2",
];
const urls = new Set(appFiles.map((file) => new URL(file, self.registration.scope).href));
self.addEventListener("install", (event) =>
  event.waitUntil(caches.open(cacheKey).then((c) => c.addAll(appFiles))),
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
      if (r.destination === "image") {
        const image = await cache.match(r);
        if (image) return image;
      }
      try {
        const response = await fetch(r);
        if (response.ok) await cache.put(r, response.clone());
        return response;
      } catch {
        return (await cache.match(r)) || Response.error();
      }
    })(),
  );
});
