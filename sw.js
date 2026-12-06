const CACHE_NAME = 'masarefy-preview-v11';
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
      // cache: 'reload' = نجيب نسخة جديدة من السيرفر مش من كاش المتصفح
      .then((cache) => cache.addAll(URLS_TO_CACHE.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const isUpgrade = keys.some((key) => key !== CACHE_NAME);
    await Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
    // تحديث من نسخة أقدم: نعيد تحميل الصفحات المفتوحة مرة واحدة علشان تظهر النسخة الجديدة فوراً (البيانات ما بتتلمسش)
    if (isUpgrade) {
      // مهم: ما نستناش اكتمال التنقل هنا، لأن التنقل نفسه بيستنى انتهاء التفعيل (كان هيعلّق)
      const wins = await self.clients.matchAll({ type: 'window' });
      wins.forEach((c) => { c.navigate(c.url).catch(() => {}); });
    }
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }

  // أي طلب خارج موقع التطبيق (Tailwind، الخطوط، سكريبت الشيت...) نتركه للمتصفح بدون تدخل
  if (url.origin !== self.location.origin) return;

  // فتح الصفحة (حتى لو معاها هاش أو استعلام): نقدّم index.html المخزّن
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html').then((cached) =>
        cached || fetch(req).catch(() => caches.match('./index.html'))
      )
    );
    return;
  }

  // باقي ملفات التطبيق: من الكاش أولاً
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req))
  );
});
