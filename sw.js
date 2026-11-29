// Minimal service worker: it only makes the game installable. (v3.172) It no longer handles fetches at all - every
// request goes straight to the network as if it weren't here. Passing them through it (respondWith(fetch(...)))
// added nothing and was one more thing that could stall the loading screen on a phone.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
