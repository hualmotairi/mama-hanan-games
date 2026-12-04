/* db.js: Firebase Realtime Database. Each phone signs in anonymously; data lives under f/<family code>, which the rules only open to signed-in phones that know the code. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, signInAnonymously, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { getDatabase, ref, get, set, update, onValue, runTransaction, query, orderByKey, startAt } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js';

// Web config is public by design; the family code is the secret
const app = initializeApp({
  apiKey: 'AIzaSyDQbn0_S3snj66U0yDd-6csDP0KnW_q5pQ',
  authDomain: 'mama-hanan-games.firebaseapp.com',
  databaseURL: 'https://mama-hanan-games-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'mama-hanan-games',
  messagingSenderId: '738240729049',
  appId: '1:738240729049:web:0e1d429fefbd31768613c8'
});
const VAPID = 'BIxbYLNgeZX29lu2xC_jvYWFrvfHZcyuKiP95-Q41CiQEaT69nwyJbCpiEEORZ3Qw55SY4pVVikKSKkTfuvYzpI'; // public half of the push key
// initializeAuth without a popup resolver skips the 40 KB sign-in frame that anonymous sign-in never uses; same storage as before, so phones keep their sign-in
// Firebase marks the live connection as failed until it has been open 30 s. Leaving a page sooner (we do all the time) made the next page
// start in slow long-polling mode, about 2 s more per page. Clear the mark so every page tries the live connection first.
try { localStorage.removeItem('firebase:previous_websocket_failure') } catch {}
const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] }), db = getDatabase(app);
// No network at first: keep trying when it comes back instead of leaving the page stuck on an error
const signedIn = new Promise(ok => {
  const off = onAuthStateChanged(auth, u => { if (u) { off(); ok(u) } });
  let wait = null; // one retry at a time: whichever comes first, the signal or 15 s
  const again = () => { clearTimeout(wait); removeEventListener('online', again); tryIn() };
  const tryIn = () => signInAnonymously(auth).catch(() => { addEventListener('online', again, { once: true }); wait = setTimeout(again, 15000) });
  tryIn();
});
const r = p => ref(db, `f/${cfg.code}/${p}`);
const duelOf = d => d && { ...d, lines: d.lines || {}, boxes: d.boxes || {} }; // Firebase drops empty objects

const DB = {
  // The home page needs the family, recent weeks of results and recent matches, not the whole history
  home: async () => {
    const ago = d => new Date(Date.now() - d * 864e5);
    const [family, predict, duels, log] = await Promise.all([
      get(r('family')), get(r('predict')), get(query(r('duels'), orderByKey(), startAt(DB.since(70)))),
      get(query(r('log'), orderByKey(), startAt(L.weekOf(L.today(ago(63))))))]);
    return { family: family.val(), predict: predict.val(), duels: duels.val(), log: log.val() };
  },
  // Match ids are Date.now() in base 36, so a key range is a time range
  since: days => (Date.now() - days * 864e5).toString(36),
  recentDuels: async (days = 60) => Object.values((await get(query(r('duels'), orderByKey(), startAt(DB.since(days))))).val() || {}).map(duelOf),
  watchRecentDuels: (days, cb) => onValue(query(r('duels'), orderByKey(), startAt(DB.since(days))), s => cb(s.val())),
  exists: async code => (await get(ref(db, `f/${code}/family`))).exists(),
  // Family list changes go through a transaction, so two phones adding names at once both land
  editFamily: fn => runTransaction(r('family'), cur => fn(cur || [])).then(x => x.snapshot.val() || []),
  // Each event has its own id, so sending the same one twice just overwrites it
  addEvents: events => update(ref(db, `f/${cfg.code}`), Object.fromEntries(events.map(e => [`log/${L.weekOf(e.day)}/${e.id}`, e]))),
  duels: async () => Object.values((await get(r('duels'))).val() || {}).map(duelOf),
  createDuel: d => set(r('duels/' + d.id), d),
  watchDuel: (id, cb) => onValue(r('duels/' + id), s => cb(duelOf(s.val()))),
  // fn gets the latest game and returns it changed, or undefined to cancel (not your turn, line taken)
  moveDuel: (id, fn) => runTransaction(r('duels/' + id), d => d ? fn(duelOf(d)) : d).then(x => x.committed),
  // Generic access under the family code, for the newer games
  get: async p => (await get(r(p))).val(),
  set: (p, v) => set(r(p), v),
  update: (p, v) => update(r(p), v),
  watch: (p, cb) => onValue(r(p), s => cb(s.val())),
  tx: (p, fn) => runTransaction(r(p), fn).then(x => x.committed),
  // Turns on "your turn" notifications for a player on this phone; returns false when the phone can't do them
  pushOn: async name => {
    const { getMessaging, getToken, isSupported } = await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-messaging.js');
    if (!(await isSupported()) || await Notification.requestPermission() !== 'granted') return false;
    const reg = await navigator.serviceWorker.register('firebase-messaging-sw.js');
    const token = await getToken(getMessaging(app), { vapidKey: VAPID, serviceWorkerRegistration: reg });
    await set(r(`push/${name}/${token.slice(-40).replace(/[.#$\[\]\/]/g, '_')}`), token);
    return true;
  }
};
signedIn.then(() => resolveDB(DB));
