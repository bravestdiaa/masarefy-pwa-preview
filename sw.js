const CACHE_NAME = 'masarefy-preview-v7';
const URLS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
  './vendor/xlsx.mini.min.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(URLS_TO_CACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // طلبات مزامنة الشيت لا تُخزَّن أبداً
  try {
    const host = new URL(event.request.url).hostname;
    if (host === 'script.google.com' || host.endsWith('.googleusercontent.com')) return;
  } catch (e) {}

  event.respondWith((async () => {
    try {
      const reqUrl = new URL(event.request.url);
      // الهاش لا يُرسل للسيرفر، لكن نتجاهل أي استعلام ونقدّم الصفحة نفسها
      const isDoc = event.request.mode === 'navigate' || event.request.destination === 'document'
        || reqUrl.pathname.endsWith('/') || reqUrl.pathname.endsWith('/index.html') || reqUrl.pathname.endsWith('/index.htm');
      const cacheKey = isDoc ? new Request('./index.html', { credentials: event.request.credentials }) : event.request;
      const cached = await caches.match(cacheKey) || (isDoc ? await caches.match('./index.html') : null);
      if (cached) return cached;
      try {
        return await fetch(event.request);
      } catch (e) {
        if (isDoc) {
          const fallback = await caches.match('./index.html');
          if (fallback) return fallback;
        }
        throw e;
      }
    } catch (e) {
      const fallback = await caches.match('./index.html');
      if (fallback) return fallback;
      throw e;
    }
  })());
});
