const cacheName = "krishi-offline-shell-v2";
const offlinePages = ["/farms", "/cultivation-guide"];

function pagePath(pathname) {
  return offlinePages.find((path) => pathname === path || pathname.startsWith(`${path}/`));
}

async function savePageAndAssets(path) {
  try {
    const response = await fetch(path, { cache: "reload", credentials: "omit" });
    if (!response.ok) return;

    const html = await response.clone().text();
    const cache = await caches.open(cacheName);
    await cache.put(path, response);

    const assets = [...new Set(
      [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)]
        .map((match) => match[1])
        .filter((asset) => asset.startsWith("/_next/static/")),
    )];
    await Promise.allSettled(assets.map(async (asset) => {
      const assetResponse = await fetch(asset, { cache: "reload", credentials: "omit" });
      if (assetResponse.ok) await cache.put(asset, assetResponse);
    }));
  } catch {
    // Keep the worker installable if a page or optional asset cannot be cached.
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    await Promise.all(offlinePages.map(savePageAndAssets));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("krishi-offline-shell-") && key !== cacheName)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    const path = pagePath(url.pathname);
    if (!path) return;
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(cacheName);
          await cache.put(path, response.clone());
        }
        return response;
      } catch {
        return (await caches.match(path, { ignoreSearch: true })) ?? Response.error();
      }
    })());
    return;
  }

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith((async () => {
      const cached = await caches.match(request, { cacheName });
      if (cached) return cached;
      return fetch(request);
    })());
  }
});
