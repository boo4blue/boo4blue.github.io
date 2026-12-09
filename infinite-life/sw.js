const CACHE = "infinite-life-v5";
const APP_ROOT = new URL("./", self.registration.scope);
const APP_INDEX = new URL("index.html", APP_ROOT);
const APP_MANIFEST = new URL("manifest.webmanifest", APP_ROOT);
const APP_THREE = new URL("three.min.js", APP_ROOT);

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll([APP_ROOT.href, APP_INDEX.href, APP_MANIFEST.href, APP_THREE.href]))
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => key.startsWith("infinite-life-") && key !== CACHE).map(key => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const isAppNavigation =
    request.mode === "navigate" &&
    url.origin === self.location.origin &&
    url.pathname.startsWith(APP_ROOT.pathname);

  if (isAppNavigation) {
    event.respondWith(
      fetch(request).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE).then(cache => cache.put(APP_INDEX.href, copy)));
        }
        return response;
      }).catch(() => caches.match(APP_INDEX.href))
    );
    return;
  }

  // Leave CDN and other cross-origin requests to the browser. In particular,
  // never answer a failed JavaScript or stylesheet request with index.html.
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE).then(cache => cache.put(request, copy)));
        }
        return response;
      });
    })
  );
});
