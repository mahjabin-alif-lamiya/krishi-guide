const cacheName = "krishi-farm-shell-v1";
const farmPage = "/farms";

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const response = await fetch(farmPage, { cache: "reload", credentials: "omit" });
    if (!response.ok) throw new Error("Farm page unavailable");
    const html = await response.clone().text();
    const assets = [...new Set(html.match(/\/_next\/static\/[^"'<>\s\\]+?\.(?:js|css|woff2)(?=["'<>\s\\])/g) ?? [])];
    const cache = await caches.open(cacheName);
    await cache.addAll(assets);
    await cache.put(farmPage, response);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate" && url.pathname === farmPage) {
    event.respondWith(fetch(request).catch(async () => (await caches.match(farmPage, { cacheName })) ?? Response.error()));
  } else if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(caches.match(request, { cacheName }).then((saved) => saved ?? fetch(request)));
  }
});
