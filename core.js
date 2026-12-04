/* core.js: shared by every page. Data lives in Firebase (db.js); the family code is saved once on each phone. */
const SITE = 'https://hualmotairi.github.io/mama-hanan-games/';
const $ = s => document.querySelector(s);
const AR = n => String(n); // English digits: the owner finds Arabic ٢ and ٣ too alike
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = k => { try { return localStorage.getItem(k) } catch { return null } };
const LSset = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch {} };
// iOS can paste invisible direction marks into an RTL page, so keep only code characters
const cleanCode = s => (s || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
const cfg = { code: cleanCode(LS('mh_code')) || null };
// db.js (a module, loaded after this file) resolves this once the phone is signed in
let resolveDB, rejectDB;
const dbReady = new Promise((ok, fail) => { resolveDB = ok; rejectDB = fail });
const me = () => LS('mh_player');
// Arabic counted nouns: 3 to 10 take the plural
const pl = (n, one, many) => `${AR(n)} ${n >= 3 && n <= 10 ? many : one}`;
const mmss = s => AR(`${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`);
// Family profiles: [{ n: name, e: emoji, c: colour }], cached on the phone so game pages can draw names offline
const EMOJIS = ['👑','🌸','🦋','🌙','🌟','🔥','⚡','🎮','🎧','📚','☕','🍰','🌴','🐪','🦅','🐱','🐶','🦁','🐼','🌊','⚽','🏀','🎨','🧠','😎','🤓','💎','🌹','🍉','🚗'];
const COLORS = ['#A3242B','#2F4B7C','#19694F','#7A3E9D','#9C4615','#A0306E','#0F6E80','#5A4A2F'];
let FAM = JSON.parse(LS('mh_family') || '[]');
const setFam = f => { FAM = f; LSset('mh_family', JSON.stringify(f)); if (me()) applyTheme(prof(me())) }; // the player's own theme follows their profile
// the family list is editable by anyone with the family code, so only known emoji and colours reach the page
const okAvatar = a => typeof a === 'string' && a.startsWith('data:image/svg+xml') && a.length < 60000; // shown only inside <img>, where SVG can't run scripts
const prof = n => {
  const p = FAM.find(p => p.n === n) || {};
  return { n, e: EMOJIS.includes(p.e) ? p.e : '🙂', c: COLORS.includes(p.c) ? p.c : COLORS[1], a: okAvatar(p.a) ? p.a : null, t: p.t, tc: p.tc };
};
const face = p => p.a ? `<img class="av" src="${esc(p.a)}" alt="">` : `<span aria-hidden="true">${p.e}</span>`;
const who = n => { const p = prof(n); return `<span class="nm" style="color:${p.c}">${face(p)} ${esc(n)}</span>` };
const whoTxt = n => prof(n).e + ' ' + n;
const GAMES = { word: 'كلمة اليوم', sudoku: 'سودوكو', quiz: 'سؤال وجواب', duel: 'المربعات', search: 'دوّر الكلمات', scramble: 'رتّب الحروف', memory: 'لعبة الذاكرة', merge: 'دمج الأرقام' };

/* ---------- results: kept on the phone first, then added to this player's weekly log, so nothing is lost offline ---------- */
const queue = () => JSON.parse(LS('mh_queue') || '[]');
function track(t, g, extra = {}) {
  const e = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), t, g, by: me(), day: L.today(), at: new Date().toISOString(), ...extra };
  LSset('mh_queue', JSON.stringify([...queue(), e]));
  return e;
}
let flushing = null;
function flush() { return flushing ||= doFlush().finally(() => { flushing = null }) }
async function doFlush() {
  const q = queue().map(e => ({ ...e, id: e.id || (Date.parse(e.at) || Date.now()).toString(36) + Math.random().toString(36).slice(2, 7) })); // results saved before the move to Firebase have no id
  if (!cfg.code || !q.length) return;
  LSset('mh_queue', JSON.stringify(q));
  const db = await dbReady;
  await db.addEvents(q);
  const sent = new Set(q.map(e => e.id));
  LSset('mh_queue', JSON.stringify(queue().filter(e => !sent.has(e.id))));
}
const doneKey = g => `mh_done:${me()}:${g}:${L.today()}`;
const doneToday = g => JSON.parse(LS(doneKey(g)) || 'null');
function finish(g, result) {
  const first = !doneToday(g);
  const e = track('play', g, result);
  if (first) LSset(doneKey(g), JSON.stringify(e));
  flush().catch(() => {});
  return first;
}

/* ---------- "your turn" notifications, sent by the Cloudflare Worker in worker/notify.js ---------- */
const PUSH_URL = 'https://mama-hanan-notify.mama-hanan.workers.dev';
const notify = (to, title, body, url) => fetch(PUSH_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: cfg.code, to, title, body, url }) }).catch(() => {}); // a missed nudge is not worth an error on screen
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent), installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;

/* ---------- page parts ---------- */
function gamePage(g) {
  if (!me()) { location.replace('./'); return false }
  document.title = GAMES[g] + ' · ألعاب بيت أمي حنان';
  document.body.insertAdjacentHTML('afterbegin', `<header class="top small"><a href="./" class="back">الرئيسية</a>
    <h1>${GAMES[g]}</h1><span class="who">${face(prof(me()))} ${esc(me())}</span></header><div class="band" aria-hidden="true"></div>`);
  flush().catch(() => {});
  return true;
}
// One tap after each game: this is how we learn which games are fun
function askFun(el, g) {
  el.innerHTML = `<p class="fun-q" id="funq">عجبتك؟</p><div class="fun" role="group" aria-labelledby="funq">
    ${[[3, '😍', 'وايد'], [2, '🙂', 'عادي'], [1, '😴', 'لا']].map(([v, e, t]) => `<button class="btn" data-v="${v}"><span aria-hidden="true">${e}</span> ${t}</button>`).join('')}</div>`;
  el.querySelectorAll('button').forEach(b => b.onclick = () => {
    track('rate', g, { v: +b.dataset.v }); flush().catch(() => {});
    el.innerHTML = '<p class="fun-q">وصل رأيك، شكرًا.</p>';
  });
}
// Short result to send to the family chat
async function shareText(text, btn) {
  try {
    if (navigator.share) await navigator.share({ text });
    else { await navigator.clipboard.writeText(text); if (btn) { btn.textContent = 'انتسخت، الصقها في القروب'; setTimeout(() => btn.textContent = 'شارك النتيجة', 2500) } }
  } catch {}
}
