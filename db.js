/* db.js: Firebase Realtime Database. Each phone signs in anonymously; data lives under f/<family code>, which the rules only open to signed-in phones that know the code. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { getDatabase, ref, get, set, update, onValue, runTransaction } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js';

// Web config is public by design; the family code is the secret
const app = initializeApp({
  apiKey: 'AIzaSyDQbn0_S3snj66U0yDd-6csDP0KnW_q5pQ',
  authDomain: 'mama-hanan-games.firebaseapp.com',
  databaseURL: 'https://mama-hanan-games-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'mama-hanan-games',
  appId: '1:738240729049:web:0e1d429fefbd31768613c8'
});
const auth = getAuth(app), db = getDatabase(app);
const signedIn = new Promise((ok, fail) => {
  const off = onAuthStateChanged(auth, u => { if (u) { off(); ok(u) } });
  signInAnonymously(auth).catch(fail);
});
const r = p => ref(db, `f/${cfg.code}/${p}`);
const duelOf = d => d && { ...d, lines: d.lines || {}, boxes: d.boxes || {} }; // Firebase drops empty objects

const DB = {
  all: async () => (await get(ref(db, `f/${cfg.code}`))).val() || {},
  exists: async code => (await get(ref(db, `f/${code}/family`))).exists(),
  // Family list changes go through a transaction, so two phones adding names at once both land
  editFamily: fn => runTransaction(r('family'), cur => fn(cur || [])).then(x => x.snapshot.val() || []),
  // Each event has its own id, so sending the same one twice just overwrites it
  addEvents: events => update(ref(db, `f/${cfg.code}`), Object.fromEntries(events.map(e => [`log/${L.weekOf(e.day)}/${e.id}`, e]))),
  duels: async () => Object.values((await get(r('duels'))).val() || {}).map(duelOf),
  createDuel: d => set(r('duels/' + d.id), d),
  watchDuel: (id, cb) => onValue(r('duels/' + id), s => cb(duelOf(s.val()))),
  // fn gets the latest game and returns it changed, or undefined to cancel (not your turn, line taken)
  moveDuel: (id, fn) => runTransaction(r('duels/' + id), d => d ? fn(duelOf(d)) : d).then(x => x.committed)
};
signedIn.then(() => resolveDB(DB), e => rejectDB(e));
