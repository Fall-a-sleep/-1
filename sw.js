// Service Worker：缓存核心文件，实现离线使用
const CACHE = 'rate-widget-v1';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);

  // 汇率 API 请求：始终走网络，不缓存（保证实时性）
  if (url.hostname.includes('er-api.com') || url.hostname.includes('exchangerate-api.com')) {
    return; // 交给浏览器默认处理
  }

  // 其余：缓存优先，回退网络（离线可用）
  e.respondWith(
    caches.match(req).then((cached) => cached || fetch(req).then((res) => {
      // 同源静态资源顺便更新缓存
      if (res.ok && url.origin === self.location.origin) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    }).catch(() => cached))
  );
});
