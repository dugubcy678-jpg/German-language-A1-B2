const CACHE_NAME = "deutsch-trainer-v4";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./words-a1.json",
  "./sentences.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      for (const asset of ASSETS) {
        try {
          const res = await fetch(asset, { cache: "no-store" });
          if (res.ok) await cache.put(asset, res.clone());
        } catch (_) {}
      }
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(event.request);

    try {
      const networkRes = await fetch(event.request);
      if (networkRes && networkRes.ok) {
        cache.put(event.request, networkRes.clone());
      }
      return networkRes;
    } catch (_) {
      if (cached) return cached;

      if (url.pathname.endsWith(".json")) {
        return new Response("[]", {
          status: 200,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      }

      const fallbackIndex = await cache.match("./index.html");
      return fallbackIndex || new Response("Offline", { status: 503 });
    }
  })());
});
