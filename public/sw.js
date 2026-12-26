// A tiny service worker. Browsers need one before they offer to install
// studiOne as an app. It doesn't cache anything: the app always loads fresh.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', () => {})
