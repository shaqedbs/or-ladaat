const CACHE_NAME = 'or-ladaat-v3.2.2-r4';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/avatar-eliav.jpg',
  './assets/avatar-hodaya.jpg',
  './assets/avatar-tehila.jpg',
  './assets/hero-shabbat.jpg',
  './assets/hero-chessed.jpg',
  './assets/hero-detective.jpg',
  './assets/hero-inventor.jpg',
  './assets/hero-navigator.jpg',
  './assets/hero-captain.jpg',
  './assets/hero-eliav-inventor.jpg',
  './assets/hero-eliav-astro.jpg',
  './assets/hero-hodaya-detective.jpg',
  './assets/hero-hodaya-navigator.jpg',
  './assets/hero-hodaya-artist.jpg',
  './assets/hero-hodaya-captain.jpg',
  './assets/hero-tehila-butterfly.jpg',
  './assets/hero-tehila-letters.svg',
  './assets/hero-tehila-painter.svg',
  './assets/hero-tehila-shabbat.svg',
  './assets/hero-tehila-rainbow.svg',
  './assets/world-space-hq.jpg',
  './assets/world-inventor-lab.jpg',
  './assets/world-jerusalem-citadel.jpg',
  './assets/world-nature-sanctuary.jpg',
  './assets/world-starlight-conservatory.jpg',
  './assets/world-kinder-meadow.jpg',
  './assets/world-kinder-palace.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => Promise.allSettled(STATIC_ASSETS.map((asset) => cache.add(asset))))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Never cache cloud sync, external AI/TTS APIs, update checks, or Whisper speech model CDN requests
  if (
    url.pathname.endsWith('/version.json') ||
    url.pathname === '/version.json' ||
    url.hostname.includes('api.github.com') ||
    url.hostname.includes('github.com') ||
    url.hostname.includes('drive.google.com') ||
    url.hostname.includes('firebaseio.com') ||
    url.hostname.includes('firebasedatabase.app') ||
    url.hostname.includes('supabase.co') ||
    url.hostname.includes('generativelanguage.googleapis.com') ||
    url.hostname.includes('texttospeech.googleapis.com') ||
    url.hostname.includes('api.openai.com') ||
    url.hostname.includes('huggingface.co') ||
    url.hostname.includes('hf.co') ||
    url.hostname.includes('cdn.jsdelivr.net') ||
    url.hostname.includes('translate.google.com')
  ) {
    return;
  }

  // Network-first for HTML navigation so updates (like new profiles/features) apply immediately,
  // with resilient offline fallback to ./index.html even when query parameters are present.
  if (req.mode === 'navigate' || req.destination === 'document') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', clone));
          }
          return res;
        })
        .catch(() =>
          caches
            .match(req, { ignoreSearch: true })
            .then((hit) => hit || caches.match('./index.html') || caches.match('./'))
        )
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
