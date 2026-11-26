const CACHE = 'profesor-shell-v159';

const SHELL = [
  './',
  './index.html',
  './styles.css',
  './cert.css',
  './app.js',
  './countries.js',
  './i18n.js',
  './cert.js',
  './markdown.js',
  './kb.js',
  './kb-process.js',
  './kb-quality.js',
  './offline-queue.js',
  './manifest.webmanifest',
  './assets/profesor-bg.jpg',
  './assets/intro/profesor-hero.jpg',
  './icons/profesor-mark.svg?v=21',
  './icons/favicon-32.png?v=21',
  './icons/favicon-16.png?v=21',
  './icons/icon-192.png?v=21',
  './icons/icon-512.png?v=21',
  './icons/icon-maskable-512.png?v=21',
  './icons/apple-touch-icon.png?v=21'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  if (req.mode === 'navigate') {
    if (url.pathname !== '/' && url.pathname !== '/index.html') return;
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});

self.addEventListener('sync', (event) => {
  if (event.tag !== 'profesor-outbox') return;
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((list) => {
        list.forEach((client) =>
          client.postMessage({ type: 'profesor-flush-queue' })
        );
      })
  );
});
