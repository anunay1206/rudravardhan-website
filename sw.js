/* RNPL service worker (built from tools/sw-template.js; version 68f74e7f).
   Pages: network first, so customers always get the latest prices; the saved copy is used only when offline.
   Images, styles and scripts: served from the saved copy and refreshed in the background.
   Only this website's own files are handled; Firebase, Google and payment requests go straight to the network. */
const CACHE = "rnpl-68f74e7f";
const CORE = ["./", "index.html", "offline.html", "shop.html", "assets/css/site.css?v=68f74e7f", "assets/js/settings.js?v=68f74e7f",
  "assets/js/products.js?v=68f74e7f", "assets/js/site.js?v=68f74e7f", "assets/img/logo-sm.webp", "assets/img/icon-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("rnpl-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match("offline.html"))));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => {
    const net = fetch(req).then((res) => {
      if (res.ok && res.type === "basic") { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
