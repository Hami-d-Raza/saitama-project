import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const OUT_DIR = path.resolve("out");
const PUBLIC_SW = path.resolve("public/sw.js");
const OUT_SW = path.join(OUT_DIR, "sw.js");

function collectFiles(dir, base = dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full, base));
    } else {
      const rel = "/" + path.relative(base, full).replace(/\\/g, "/");
      if (rel === "/sw.js" || rel.endsWith(".map") || rel.endsWith(".txt")) continue;
      if (rel.endsWith("/index.html")) {
        results.push(rel.slice(0, -10));
      }
      results.push(rel);
    }
  }
  return results;
}

const defaultUrls = [
  "/",
  "/today/",
  "/calendar/",
  "/stats/",
  "/settings/",
  "/levels/",
  "/manifest.json",
  "/athlete.jpeg",
  "/favicon.ico",
  "/icons/favicon-16.png",
  "/icons/favicon-32.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
  "/icons/apple-touch-icon.png",
];

const hasOut = fs.existsSync(OUT_DIR);
const urls = hasOut
  ? Array.from(new Set([...defaultUrls, ...collectFiles(OUT_DIR)])).sort()
  : defaultUrls;

const hash = crypto
  .createHash("sha256")
  .update(urls.join("|") + "|" + Date.now())
  .digest("hex")
  .slice(0, 10);

const swSource = `// Saitama Project Service Worker — v3
const CACHE_NAME = "saitama-project-v3-${hash}";
const PRECACHE_URLS = ${JSON.stringify(urls, null, 2)};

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
`;

fs.mkdirSync(path.dirname(PUBLIC_SW), { recursive: true });
fs.writeFileSync(PUBLIC_SW, swSource, "utf8");
if (hasOut) {
  fs.writeFileSync(OUT_SW, swSource, "utf8");
}
console.log(`Generated service worker (v3-${hash}) with ${urls.length} precached URLs.`);
