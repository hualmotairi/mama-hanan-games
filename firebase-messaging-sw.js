/* Shows "your turn" notifications while the site is closed,
   and keeps a copy of the site's pages and fonts so the Home Screen app still opens without a signal. */
importScripts('https://www.gstatic.com/firebasejs/13.4.0/firebase-app-compat.js', 'https://www.gstatic.com/firebasejs/13.4.0/firebase-messaging-compat.js');
firebase.initializeApp({
  apiKey: 'AIzaSyDQbn0_S3snj66U0yDd-6csDP0KnW_q5pQ',
  projectId: 'mama-hanan-games',
  messagingSenderId: '738240729049',
  appId: '1:738240729049:web:0e1d429fefbd31768613c8'
});
// Messages carry data only and this worker shows them: iPhones ignore the tag, so the older note from the same game is closed here first
firebase.messaging().onBackgroundMessage(async ({ data = {} }) => {
  const reg = self.registration;
  if (data.tag) try { (await reg.getNotifications({ tag: data.tag })).forEach(n => n.close()) } catch {}
  return reg.showNotification(data.title || 'ألعاب بيت أمي حنان', { body: data.body || '', tag: data.tag || undefined, icon: 'icon.png', data: { link: data.link || './' } });
});
self.addEventListener('notificationclick', e => {
  const link = e.notification.data?.link;
  if (!link) return; // Firebase's own notes (from before) handle their own taps
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async cs => {
    for (const c of cs) try { const w = await c.navigate(link); if (w) return w.focus() } catch {}
    return clients.openWindow(link);
  }));
});

// Online, the browser loads pages itself: on iPhones a service worker in the way made every page about 1 s slower (measured 2026-12-04).
// The copy below is only for opening the Home Screen app without a signal. It is refreshed in the background once each time this worker starts.
const KEEP = 'site-v5';
const FILES = `index.html allowed.js c4.html content.js core.js db.js duel.html emoji.html estimate.html flags.html fx.js groups.html icon.png logic.js
  manifest.webmanifest match.js memory.html merge.html predict.html questions.js quiz.html race.html rps.html scramble.html search.html ships.html
  style.css sudoku.html target.html themes.js tutorial.js vote.html whosaid.html word.html words.js
  fonts/playpen-arabic.woff2 fonts/playpen-latin.woff2`.split(/\s+/)
  .concat(['app', 'auth', 'database'].map(m => `https://www.gstatic.com/firebasejs/13.4.0/firebase-${m}.js`));
let fresh = null;
const refresh = () => fresh ||= caches.open(KEEP).then(c => c.addAll(FILES)).catch(() => { fresh = null });
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(refresh()) });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== KEEP).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (navigator.onLine) { if (e.request.mode === 'navigate') e.waitUntil(refresh()); return } // no respondWith: the browser's own fast path
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request, { ignoreSearch: true })
    .then(hit => hit || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
