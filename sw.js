/**
 * CarZoo — Offline Progressive Web App (PWA) Service Worker
 * Enables standalone fullscreen mobile app installation on Android and iOS.
 */

const CACHE_NAME = 'carzoo-pwa-v10';
const PRECACHE_ASSETS = [
  '/',
  '/buyer',
  '/showroom',
  '/static/css/style.css',
  '/static/js/i18n.js',
  '/static/js/icons.js',
  '/static/js/firebase-auth.js',
  '/static/js/buyer.js',
  '/static/js/showroom.js',
  '/static/js/compress.js',
  '/static/js/mockData.js',
  '/static/img/carzoo_logo.png',
  '/static/img/icon_buyer_192.png',
  '/static/img/icon_showroom_192.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS).catch((err) => {
        console.warn('PWA Precache warning:', err);
      });
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((k) => {
          if (k !== CACHE_NAME) return caches.delete(k);
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Skip non-GET, external origins, restricted control/health paths, API calls, and APK binary downloads
  if (
    req.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/') ||
    url.pathname === '/health' ||
    url.pathname.endsWith('.apk') ||
    url.pathname.includes('/download/')
  ) {
    return;
  }

  event.respondWith(
    fetch(req)
      .then((networkRes) => {
        if (networkRes && networkRes.status === 200) {
          const clone = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return networkRes;
      })
      .catch(() => {
        return caches.match(req).then((cachedRes) => {
          if (cachedRes) return cachedRes;
          if (req.mode === 'navigate') {
            if (url.pathname.includes('showroom')) {
              return caches.match('/showroom');
            }
            return caches.match('/');
          }
        });
      })
  );
});
