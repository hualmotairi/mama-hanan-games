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
// Firebase's own connection takes about 1.3 s to open on every page: a sign-in check, then a new secure connection, then the request.
// A plain request with the sign-in key the last page saved (db.js) reuses the browser's open connection: one round trip.
// shortcut: reads only; live updates and saving still go through Firebase. The key lasts an hour, so the first page after a long break takes the slow way
// (renewing the key first measured no faster). Requests run side by side: one at a time measured slower (0.43 s against 0.24 s).
const RTDB = 'https://mama-hanan-games-default-rtdb.europe-west1.firebasedatabase.app/f/';
async function read(path, from) { // from: only keys from this one on (ids and weeks sort by time)
  const t = JSON.parse(LS('mh_tok') || 'null');
  if (cfg.code && t && t.exp > Date.now() + 6e4) try {
    const q = from ? '&orderBy=%22$key%22&startAt=' + encodeURIComponent(JSON.stringify(from)) : '';
    const res = await fetch(`${RTDB}${encodeURIComponent(cfg.code)}/${path}.json?auth=${t.v}${q}`);
    if (res.ok) return await res.json();
  } catch {}
  return (await dbReady).read(path, from);
}
// Match ids are Date.now() in base 36, so a key range is a time range
const since = days => (Date.now() - days * 864e5).toString(36);
const me = () => LS('mh_player');
// A result belongs to the day its puzzle was dealt, even if the game ends after midnight
const PAGE_DAY = L.today();
// Arabic counted nouns: 3 to 10 take the plural
// two of something is one word in Arabic: نقطتين، مباراتين
const DUAL = { 'نقطة': 'نقطتين', 'مباراة': 'مباراتين', 'حركة': 'حركتين', 'لعبة': 'لعبتين', 'يوم': 'يومين', 'دقيقة': 'دقيقتين', 'مرة': 'مرتين', 'غلطة': 'غلطتين', 'نتيجة': 'نتيجتين', 'تعادل': 'تعادلين', 'شخص': 'شخصين', 'سفينة': 'سفينتين' };
const pl = (n, one, many) => n === 2 && DUAL[one] ? DUAL[one] : `${AR(n)} ${n >= 3 && n <= 10 ? many : one}`;
// how many people: واحد، اثنين، 3 أشخاص…
const ppl = n => n === 1 ? 'واحد' : n === 2 ? 'اثنين' : pl(n, 'شخص', 'أشخاص');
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
const GAMES = {
  word: 'كلمة اليوم', sudoku: 'سودوكو', quiz: 'سؤال وجواب', race: 'سباق السؤال',
  search: 'دوّر الكلمات', scramble: 'رتّب الحروف', memory: 'لعبة الذاكرة', merge: 'دمج الأرقام',
  groups: 'أربع مجموعات', emoji: 'خمّن من الإيموجي', target: 'اوصل للرقم', flags: 'خمّن العلم', estimate: 'أقرب رقم',
  duel: 'المربعات', c4: 'أربعة ورا بعض', ships: 'حرب السفن', rps: 'حجر ورقة مقص',
  vote: 'تصويت اليوم', whosaid: 'منو قالها؟', predict: 'توقّع النتيجة'
};
// Two-phone games all live under duels/<id>; dots and boxes games from before have no type
const MATCHES = ['duel', 'c4', 'ships', 'rps'];
const typeOf = d => MATCHES.includes(d.type) ? d.type : 'duel';

/* ---------- results: kept on the phone first, then added to this player's weekly log, so nothing is lost offline ---------- */
const queue = () => JSON.parse(LS('mh_queue') || '[]');
function track(t, g, extra = {}) {
  const e = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), t, g, by: me(), day: PAGE_DAY, at: new Date().toISOString(), ...extra };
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
const doneKey = g => `mh_done:${me()}:${g}:${PAGE_DAY}`;
const doneToday = g => JSON.parse(LS(doneKey(g)) || 'null');
// Solo games opened today and not finished yet: the home page lists them, and each game keeps its own progress on this phone
const startedKey = () => `mh_started:${me()}:${L.today()}`, started = () => JSON.parse(LS(startedKey()) || '[]');
const markStarted = (g, on) => LSset(startedKey(), JSON.stringify(started().filter(x => x !== g).concat(on ? [g] : [])));
function finish(g, result) {
  markStarted(g, false);
  const first = !doneToday(g);
  const e = track('play', g, result);
  if (first) LSset(doneKey(g), JSON.stringify(e));
  flush().catch(() => {});
  return first;
}

/* ---------- "your turn" notifications, sent by the Cloudflare Worker in worker/notify.js ---------- */
const PUSH_URL = 'https://mama-hanan-notify.mama-hanan.workers.dev';
// tag: a newer notification with the same tag replaces the older one on the phone (one per game)
const notify = (to, title, body, url, tag) => fetch(PUSH_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: cfg.code, to, title, body, url, tag }) }).catch(() => {}); // a missed nudge is not worth an error on screen
// Opening a game clears its notifications from the phone
const clearNotes = tag => navigator.serviceWorker?.getRegistration().then(r => r?.getNotifications({ tag })).then(ns => (ns || []).forEach(n => n.close())).catch(() => {});
// One service worker does both jobs: notifications, and keeping the pages so the app opens without a signal
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('firebase-messaging-sw.js').catch(() => {});
const offlineNote = () => toast('ما في نت. تقدر تلعب، وبنرسل نتايجك أول ما يرجع النت.');
addEventListener('offline', offlineNote);
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent), installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;

/* ---------- page parts ---------- */
function gamePage(g) {
  if (!me()) { location.replace('./'); return false }
  document.title = GAMES[g] + ' · ألعاب بيت أمي حنان';
  document.body.insertAdjacentHTML('afterbegin', `<header class="top small"><a href="./" class="back">الرئيسية</a>
    <h1>${GAMES[g]}</h1><button class="tut" id="tut" aria-label="طريقة اللعب">؟</button><button class="snd" id="snd" aria-pressed="${FX.on}" aria-label="الصوت">${FX.on ? '🔊' : '🔇'}</button><span class="who">${face(prof(me()))} ${esc(me())}</span></header><div class="band" aria-hidden="true"></div>`);
  $('#snd').onclick = () => { const on = FX.toggle(); $('#snd').textContent = on ? '🔊' : '🔇'; $('#snd').setAttribute('aria-pressed', on) };
  // tutorial.js loads only when needed: on a first visit to this game, or when ؟ is pressed
  const tut = () => { if (window.tutorial) return tutorial(g);
    const s = document.createElement('script'); s.src = 'tutorial.js'; s.onload = () => tutorial(g); document.head.append(s) };
  $('#tut').onclick = tut;
  if (!LS('mh_tut:' + g)) tut();
  flush().catch(() => {});
  const rm = document.createElement('aside'); rm.id = 'ratemid'; document.querySelector('main').after(rm); askFun(rm, g, false);
  if (!doneToday(g) && !MATCHES.includes(g) && !['duel', 'predict', 'vote', 'whosaid'].includes(g)) markStarted(g, true);
  watchTurns(g);
  if (!navigator.onLine) setTimeout(offlineNote, 500);
  return true;
}

/* ---------- in-app popups: while someone has the site open, a turn shows here instead of as a phone notification ---------- */
function toast(html, href) {
  document.querySelector('.toast')?.remove();
  const el = document.createElement(href ? 'a' : 'div');
  el.className = 'toast'; el.setAttribute('role', 'status'); el.innerHTML = html;
  if (href) el.href = href;
  document.body.append(el); FX.pop();
  setTimeout(() => el.classList.add('out'), 6000); setTimeout(() => el.remove(), 6600);
}
// Draws the phone's last copy at once, then the fresh one when Firebase answers (a new page needs about 2 s to reach it)
async function fastDraw(key, load, draw) {
  const old = JSON.parse(LS(key) || 'null');
  if (old) draw(old);
  const v = await load();
  LSset(key, JSON.stringify(v)); draw(v);
}
const myGoing = async () => {
  const [family, recent] = await Promise.all([read('family'), read('duels', since(60))]);
  return { family, going: Object.values(recent || {}).filter(d => !d.done && (d.a === me() || d.b === me())) };
};
let turnsSeen = null, watching = false;
async function watchTurns(page) {
  if (!cfg.code || !me() || watching || LS('mh_push:' + me())) return; // with notifications on, the phone shows the turn itself
  watching = true;
  const here = new URLSearchParams(location.search).get('id');
  (await dbReady).watchRecentDuels(21, all => { // only matches from the last 3 weeks, so this stays small
    const mine = Object.values(all || {}).filter(d => d && !d.done && (d.turn === me() || d.turn === '*') && (d.a === me() || d.b === me()));
    const now = new Set(mine.map(d => d.id + ':' + (d.at || '')));
    if (turnsSeen) mine.filter(d => !turnsSeen.has(d.id + ':' + (d.at || '')) && d.id !== here).forEach(d => {
      const t = typeOf(d), o = d.a === me() ? d.b : d.a;
      toast(`<b>${GAMES[t]}</b> دورك ضد ${esc(whoTxt(o))}. اضغط هني.`, `${t}.html?id=${encodeURIComponent(d.id)}`);
    });
    turnsSeen = now;
  });
}

/* ---------- quick multiple-choice rounds (emoji, flags, the race): items are { show: html, right, options } ---------- */
function choiceRound(g, items, { intro = '', timer = 0, share, onEnd } = {}) {
  const K = `mh_${g}:${me()}:${PAGE_DAY}`, S = JSON.parse(LS(K) || 'null') || { i: 0, marks: [], sec: 0 };
  const save = () => LSset(K, JSON.stringify(S));
  // The clock only runs while the page is on screen: S.used keeps the time spent on this question, so leaving (a notification,
  // another game, a reload) pauses it, and coming back carries on from there
  let clock, since = 0, live = false;
  const used = () => (S.used || 0) + (since ? Date.now() - since : 0);
  const run = () => {
    if (!live || since || document.hidden) return;
    since = Date.now();
    if (!timer) return;
    const left = timer * 1000 - used(); if (left <= 0) return answer(null);
    $('#bar').style.animationPlayState = 'running'; clock = setTimeout(() => answer(null), left);
  };
  const pause = () => { if (!since) return; S.used = used(); since = 0; clearTimeout(clock); save(); if ($('#bar')) $('#bar').style.animationPlayState = 'paused' };
  addEventListener('visibilitychange', () => document.hidden ? pause() : run());
  addEventListener('pagehide', pause);
  if (!S.i && !doneToday(g)) track('open', g);
  const dots = () => `<div class="dots" aria-label="${AR(Math.min(S.i + 1, items.length))} من ${AR(items.length)}">${items.map((_, k) => `<i class="${k < S.marks.length ? S.marks[k] ? 'ok' : 'no' : k === S.i ? 'now' : ''}"></i>`).join('')}</div>`;
  function ask() {
    if (S.i >= items.length) return end();
    const q = items[S.i];
    $('#app').innerHTML = `${dots()}${S.i ? '' : intro}<div class="show" id="qt">${q.show}</div>
      ${timer ? '<div class="bar" aria-hidden="true"><i id="bar"></i></div>' : ''}
      <div class="opts" role="group" aria-labelledby="qt">${q.options.map(o => `<button class="btn" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>
      <p class="msg" id="msg" role="status"></p><div id="nx"></div>`;
    document.querySelectorAll('[data-o]').forEach(b => b.onclick = () => answer(b));
    if (timer) Object.assign($('#bar').style, { animationDuration: timer + 's', animationDelay: -(S.used || 0) / 1000 + 's', animationPlayState: 'paused' });
    live = true; since = 0; run();
  }
  function answer(b) {
    if (!live) return;
    clearTimeout(clock); live = false;
    const q = items[S.i], ok = !!b && b.dataset.o === q.right;
    S.sec += Math.min(timer || 600, used() / 1000); S.marks.push(ok); S.i++; delete S.used; delete S.qt; since = 0; save();
    document.querySelectorAll('[data-o]').forEach(x => { x.disabled = true; if (x.dataset.o === q.right) x.classList.add('right') });
    $('#bar')?.classList.add('stop');
    if (ok) { FX.good(); FX.anim(b, 'pop') } else { FX.bad(); if (b) { b.classList.add('wrong'); FX.anim(b, 'shake') } }
    $('#msg').textContent = ok ? 'صح!' : `${b ? '' : 'خلص الوقت! '}الجواب: ${q.right}`;
    $('#nx').innerHTML = `<button class="btn main wide" id="next">${S.i < items.length ? 'اللي بعده' : 'النتيجة'}</button>`;
    $('#next').focus(); $('#next').onclick = ask;
  }
  function end() {
    const ok = S.marks.filter(Boolean).length, sec = Math.round(S.sec), replay = S.done;
    S.done = true; save();
    $('#app').innerHTML = `${dots()}<div id="after"></div><div id="more"></div>`;
    if (replay) $('#after').innerHTML = `<p class="msg">خلصتها اليوم: ${AR(ok)} من ${AR(items.length)}. ترجع بكرة.</p>`;
    else {
      const first = finish(g, { ok, of: items.length, sec, pts: ok }), good = ok * 2 >= items.length;
      endScreen(g, `${AR(ok)} من ${AR(items.length)}`, `${share} ${AR(ok)}/${AR(items.length)}\n‏${S.marks.map(m => m ? '🟦' : '🟥').join('')}`, first, ok, $('#after'), good ? (ok === items.length ? 'كاملة! 🏆' : 'كفو! 🎉') : null);
      if (!good) FX.lose();
    }
    onEnd?.();
  }
  ask();
}
// A row of today's results for one game from the whole family, best first
async function todayBoard(g, better, line) {
  const day = L.today(), log = await read('log/' + L.weekOf(day)) || {};
  const have = new Set(Object.keys(log)), rows = L.counted(Object.values(log).concat(queue().filter(e => !have.has(e.id)))).filter(e => e.g === g && e.day === day).sort(better);
  return rows.length ? `<h2>ترتيب اليوم</h2><ol class="facts board">${rows.map(e => `<li><span>${who(e.by)}</span><span>${line(e)}</span></li>`).join('')}</ol>` : '';
}

/* ---------- the end of a game: result, share, rating ---------- */
// party: the celebration title, or null for none (a round with nothing to cheer)
function endScreen(g, line, text, first, pts, el = $('#after'), party = 'كفو! 🎉') {
  if (party) FX.celebrate(party, line.replace(/<[^>]+>/g, ''));
  el.innerHTML = `<div id="fun"></div><p class="msg">${line}${first ? ` · ${pl(pts, 'نقطة', 'نقاط')}` : ''}</p>
    <p class="row"><button class="btn main" id="sh">شارك النتيجة</button><a class="btn" href="./">الرئيسية</a></p>`;
  $('#sh').onclick = () => shareText(text + '\n' + SITE, $('#sh'));
  askFun($('#fun'), g);
}
// One tap tells us which games are fun. It works mid-game too (someone may quit a dull game), and a later tap replaces the earlier one:
// the home page counts each player's last rating per game per day
const rateKey = g => `mh_rate:${me()}:${g}:${L.today()}`;
function askFun(el, g, end = true) {
  if (end) { el.parentNode.prepend(el); $('#ratemid')?.remove() } // at the end it goes above the result
  const now = +LS(rateKey(g)) || 0;
  el.className = end ? 'rate-card' : 'rate-mid';
  el.innerHTML = `${end ? '<p class="fun-q" id="funq">عجبتك؟</p><p class="muted">رأيك يفرق: على أساسه نقرر أي ألعاب نخليها وأي ألعاب نغيّرها.</p>' : '<p class="fun-q" id="funq">شنو رأيك في اللعبة لين الحين؟</p>'}
    <div class="fun" role="group" aria-labelledby="funq">${[[3, '😍', 'حبيتها'], [2, '🙂', 'عادي'], [1, '😴', 'لا']].map(([v, e, t]) =>
      `<button class="btn" data-v="${v}" aria-pressed="${v === now}"><span aria-hidden="true">${e}</span> ${t}</button>`).join('')}</div>
    <p class="muted" role="status">${now ? 'وصل رأيك. تقدر تغيّره بأي وقت.' : ''}</p>`;
  el.querySelectorAll('[data-v]').forEach(b => b.onclick = () => {
    LSset(rateKey(g), b.dataset.v);
    track('rate', g, { v: +b.dataset.v, mid: !end }); flush().catch(() => {});
    askFun(el, g, end);
  });
}
// Short result to send to the family chat
async function shareText(text, btn) {
  try {
    if (navigator.share) await navigator.share({ text });
    else { await navigator.clipboard.writeText(text); if (btn) { btn.textContent = 'نسخناها، الصقها في القروب'; setTimeout(() => btn.textContent = 'شارك النتيجة', 2500) } }
  } catch {}
}
