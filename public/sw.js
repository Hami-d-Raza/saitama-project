// Saitama Project Service Worker — v3
const CACHE_NAME = "saitama-project-v3-7a1d7f3cdc";
const PRECACHE_URLS = [
  "/",
  "/404.html",
  "/404/",
  "/404/index.html",
  "/_next/static/_kK4-85C0r1P8vPdb0qdP/_buildManifest.js",
  "/_next/static/_kK4-85C0r1P8vPdb0qdP/_clientMiddlewareManifest.js",
  "/_next/static/_kK4-85C0r1P8vPdb0qdP/_ssgManifest.js",
  "/_next/static/chunks/05oc_kcy0whib.js",
  "/_next/static/chunks/0cz1d0mv5g_q7.js",
  "/_next/static/chunks/0g6t6p91v5oi6.js",
  "/_next/static/chunks/0pcalpooqrsn2.js",
  "/_next/static/chunks/197p190j-mprb.js",
  "/_next/static/chunks/1afks9yeey_wz.js",
  "/_next/static/chunks/1cuzfy-3ly8py.js",
  "/_next/static/chunks/1w998bag4a2ul.js",
  "/_next/static/chunks/2-ue40fbvxqhl.js",
  "/_next/static/chunks/2eix_qyf4kbpy.js",
  "/_next/static/chunks/2ihvb8xteazbe.js",
  "/_next/static/chunks/2io0cvxo_-6o3.js",
  "/_next/static/chunks/2u033ds_jetqp.js",
  "/_next/static/chunks/3b2e2hlmp0878.js",
  "/_next/static/chunks/3va00uurqwlvv.js",
  "/_next/static/chunks/433g33hljiwhd.css",
  "/_next/static/chunks/turbopack-2lihmh2pdnr2x.js",
  "/_next/static/media/1b6340a83cf1ecee-s.3ji57o093q1kd.woff2",
  "/_next/static/media/22a701959b157a82-s.p.2o7m9ogm38dql.woff2",
  "/_next/static/media/41c98a3b1bc68f3a-s.2b_sldcwg6mn_.woff2",
  "/_next/static/media/599675dea67dcb8d-s.0ynx40_3oa9rk.woff2",
  "/_next/static/media/6bafae418e8a1b08-s.p.3o_v2fun1jzxk.woff2",
  "/_next/static/media/707978d2a38e183d-s.p.1w_qz2ahumqmz.woff2",
  "/_next/static/media/7081c0a9d77d68b2-s.1hiu0hj9qpr9g.woff2",
  "/_next/static/media/76e9fd951b869c7b-s.p.3bh2vc0w-r-ll.woff2",
  "/_next/static/media/b0b9e5e07c9deaa9-s.3go-kn2r40gie.woff2",
  "/_next/static/media/c0743afb7b1f57bc-s.11ypmpdlzqdb_.woff2",
  "/_next/static/media/cdf6f527ee34c972-s.1975l3y3401x_.woff2",
  "/_next/static/media/d89abe7e263475e6-s.19xuq3td7fwu_.woff2",
  "/_next/static/media/dd9dfc3601372168-s.p.43zbiuwnnoiok.woff2",
  "/_next/static/media/e84c5cd1ffbefa6f-s.1emuuracu50qd.woff2",
  "/_not-found/",
  "/_not-found/index.html",
  "/athlete.jpeg",
  "/calendar/",
  "/calendar/index.html",
  "/favicon.ico",
  "/icons/apple-touch-icon.png",
  "/icons/favicon-16.png",
  "/icons/favicon-32.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
  "/index.html",
  "/levels/",
  "/levels/index.html",
  "/manifest.json",
  "/settings/",
  "/settings/index.html",
  "/stats/",
  "/stats/index.html",
  "/today/",
  "/today/index.html"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("saitama-project-") && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Navigation requests: network-first with cached route fallback
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(req, { ignoreSearch: true });
          if (cached) return cached;
          const cleanPath = url.pathname.endsWith("/") ? url.pathname : url.pathname + "/";
          const byTrail = await caches.match(cleanPath, { ignoreSearch: true });
          if (byTrail) return byTrail;
          const byIndex = await caches.match(cleanPath + "index.html", { ignoreSearch: true });
          if (byIndex) return byIndex;
          return (await caches.match("/")) || Response.error();
        })
    );
    return;
  }

  // Static assets: cache-first (ignore ?v= cache-bust query so precached icons match)
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match("/") || Response.error());
    })
  );
});
