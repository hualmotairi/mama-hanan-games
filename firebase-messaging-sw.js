/* Shows "your turn" notifications while the site is closed (Firebase shows the notification part of each message itself),
   and keeps a copy of the site's pages and fonts so the Home Screen app still opens without a signal. */
importScripts('https://www.gstatic.com/firebasejs/13.4.0/firebase-app-compat.js', 'https://www.gstatic.com/firebasejs/13.4.0/firebase-messaging-compat.js');
firebase.initializeApp({
  apiKey: 'AIzaSyDQbn0_S3snj66U0yDd-6csDP0KnW_q5pQ',
  projectId: 'mama-hanan-games',
  messagingSenderId: '738240729049',
  appId: '1:738240729049:web:0e1d429fefbd31768613c8'
});
firebase.messaging();

// Network first, so a new version shows at once; the saved copy is only for when there is no network
const KEEP = 'site-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  const ours = u.origin === location.origin || u.host === 'fonts.googleapis.com' || u.host === 'fonts.gstatic.com' || (u.host === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/'));
  if (e.request.method !== 'GET' || !ours) return;
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(KEEP).then(c => c.put(e.request, copy)) }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html'))));
});
