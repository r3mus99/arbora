/* Arbora Service Worker: offline app shell precache + Web Share Target (.ged) receiver. */
const CACHE_NAME = "arbora-__CACHE_VERSION__";
const PRECACHE_URLS = __PRECACHE_URLS__;
const DB_NAME = "arbora";
const DB_STORE = "files";
const SHARED_KEY = "shared";

function saveSharedFile(name, bytes) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(DB_STORE)) {
        req.result.createObjectStore(DB_STORE);
      }
    };
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction(DB_STORE, "readwrite");
      tx.objectStore(DB_STORE).put({ name, bytes }, SHARED_KEY);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      if (Array.isArray(PRECACHE_URLS) && PRECACHE_URLS.length > 0) {
        const cache = await caches.open(CACHE_NAME);
        await cache.addAll(PRECACHE_URLS);
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k.startsWith("arbora-") && k !== CACHE_NAME).map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Android / PWA Web Share Target: receive a shared .ged file, store it in IndexedDB, and redirect into the app.
  if (request.method === "POST" && url.origin === self.location.origin && url.pathname.endsWith("/share-target")) {
    event.respondWith(
      (async () => {
        try {
          const form = await request.formData();
          const file = form.get("file");
          if (file && typeof file.arrayBuffer === "function") {
            const bytes = await file.arrayBuffer();
            await saveSharedFile(file.name || "shared.ged", bytes);
            return Response.redirect("./?shared=1", 303);
          }
        } catch {
          // fall through to app root if reading the shared payload fails
        }
        return Response.redirect("./", 303);
      })(),
    );
    return;
  }

  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  // Navigation requests: network-first so updates arrive promptly when online, falling back to cached app shell offline.
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const res = await fetch(request);
          if (res && res.ok) await cache.put("./index.html", res.clone());
          return res;
        } catch {
          return (await cache.match("./index.html")) || (await cache.match("./")) || Response.error();
        }
      })(),
    );
    return;
  }

  // Static assets: cache-first, then network with runtime cache fill.
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      if (cached) return cached;
      const res = await fetch(request);
      if (res && res.ok && res.type === "basic") {
        await cache.put(request, res.clone());
      }
      return res;
    })(),
  );
});
