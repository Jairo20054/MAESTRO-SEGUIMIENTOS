const CACHE = "maestro-shell-v3";
const OFFLINE = "/offline.html";
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.add(OFFLINE)));
  self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("maestro-shell-") && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || request.method !== "GET" || request.mode !== "navigate" || url.pathname.startsWith("/seguimientos/")) return;
  // Never cache account pages, session responses, or private data.
  event.respondWith(fetch(request).catch(async () => (await caches.match(OFFLINE)) || new Response("Sin conexión. Vuelve a intentarlo cuando tengas internet.", {status:503, headers:{"Content-Type":"text/plain; charset=utf-8"}})));
});
