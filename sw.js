// Precaches the app. A new version waits until the landing page asks it to take over.
const VERSION = "alibi-v1";
const SHELL = [
  "./", "index.html", "tv.html", "phone.html", "offline.html", "manifest.webmanifest", "data/story.json", "assets/manifest.json",
  "css/tokens.css", "css/base.css", "css/fonts.css", "css/tv.css", "css/phone.css", "css/evidence.css",
  "js/story.js", "js/state.js", "js/engine.js", "js/scoring.js", "js/audio.js", "js/ui.js", "js/art.js",
  "js/transport/index.js", "js/transport/local.js", "js/transport/firebase.js",
  "js/tv/main.js", "js/tv/stage.js", "js/tv/backdrops.js", "js/tv/lobby.js", "js/tv/finale.js",
  "js/phone/main.js", "js/phone/inbox.js", "js/phone/evidence.js", "js/phone/suspects.js", "js/phone/interviews.js",
  "js/phone/board.js", "js/phone/timeline.js", "js/phone/notes.js", "js/phone/puzzles.js", "js/phone/accusation.js",
  "js/vendor/qrcode.js", "js/vendor/firebase/firebase-app.js", "js/vendor/firebase/firebase-auth.js", "js/vendor/firebase/firebase-database.js",
  "assets/fonts/ShipporiMincho-400.woff2", "assets/fonts/ShipporiMincho-700.woff2", "assets/fonts/NotoSansJP-400.woff2",
  "assets/fonts/NotoSansJP-700.woff2", "assets/fonts/KleeOne-400.woff2", "assets/fonts/Kalam-400.woff2", "assets/fonts/Caveat-400.woff2",
  "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/icon-maskable-512.png", "assets/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then(async (cache) => {
    await cache.addAll(SHELL.map((url) => new Request(url, { cache: "reload" })));
    await cache.add(new Request("js/config.js", { cache: "reload" })).catch(() => {});
  }));
});

self.addEventListener("message", (event) => { if (event.data === "skip-waiting") self.skipWaiting(); });

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith("alibi-") && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  // Firebase and any other origin are never intercepted.
  if (request.method !== "GET" || url.origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    if (url.pathname.endsWith("/js/config.js")) {
      try {
        const fresh = await fetch(request);
        if (fresh.ok) cache.put(request, fresh.clone());
        return fresh;
      } catch {
        return (await cache.match(request)) || Response.error();
      }
    }
    const hit = await cache.match(request, { ignoreSearch: true });
    if (hit) return hit;
    try {
      return await fetch(request);
    } catch {
      return request.mode === "navigate" ? cache.match("offline.html") : Response.error();
    }
  })());
});
