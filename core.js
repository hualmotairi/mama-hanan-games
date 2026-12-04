/* core.js: shared by every page. Results go to a private GitHub repo, written with a token saved once on each phone. */
const REPO = 'hualmotairi/mama-hanan-games-data';
const SITE = 'https://hualmotairi.github.io/mama-hanan-games/';
const $ = s => document.querySelector(s);
const AR = n => String(n); // English digits: the owner finds Arabic ٢ and ٣ too alike
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = k => { try { return localStorage.getItem(k) } catch { return null } };
const LSset = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch {} };
// iOS can paste invisible direction marks into an RTL page, which breaks fetch
const cleanTok = s => (s || '').replace(/[^\w]/g, '');
const cfg = { token: cleanTok(LS('mh_token')) || null };
const me = () => LS('mh_player');
// Arabic counted nouns: 3 to 10 take the plural
const pl = (n, one, many) => `${AR(n)} ${n >= 3 && n <= 10 ? many : one}`;
const mmss = s => AR(`${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`);
// Family profiles: [{ n: name, e: emoji, c: colour }], cached on the phone so game pages can draw names offline
const EMOJIS = ['👑','🌸','🦋','🌙','🌟','🔥','⚡','🎮','🎧','📚','☕','🍰','🌴','🐪','🦅','🐱','🐶','🦁','🐼','🌊','⚽','🏀','🎨','🧠','😎','🤓','💎','🌹','🍉','🚗'];
const COLORS = ['#A3242B','#2F4B7C','#19694F','#7A3E9D','#9C4615','#A0306E','#0F6E80','#5A4A2F'];
let FAM = JSON.parse(LS('mh_family') || '[]');
const setFam = f => { FAM = f; LSset('mh_family', JSON.stringify(f)) };
// family.json is editable by anyone holding the token, so only known emoji and colours reach the page
const prof = n => { const p = FAM.find(p => p.n === n) || {}; return { n, e: EMOJIS.includes(p.e) ? p.e : '🙂', c: COLORS.includes(p.c) ? p.c : COLORS[1] } };
const who = n => { const p = prof(n); return `<span class="nm" style="color:${p.c}"><span aria-hidden="true">${p.e}</span> ${esc(n)}</span>` };
const whoTxt = n => prof(n).e + ' ' + n;
const GAMES = { word: 'كلمة اليوم', sudoku: 'سودوكو', quiz: 'سؤال وجواب', duel: 'المربعات' };

/* ---------- GitHub contents API ---------- */
const enc = p => p.split('/').map(encodeURIComponent).join('/');
const api = (path, opt = {}) => fetch(`https://api.github.com/repos/${REPO}/${path}`, {
  ...opt, cache: 'no-store', headers: { Authorization: `Bearer ${cfg.token}`, Accept: 'application/vnd.github+json' }
});
const b64dec = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, '')), c => c.charCodeAt(0)));
const b64enc = s => { const b = new TextEncoder().encode(s); let r = ''; for (let i = 0; i < b.length; i += 0x8000) r += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(r) };
async function getFile(path) {
  const r = await api('contents/' + enc(path) + '?ref=main').catch(() => { throw new Error('ما في اتصال بالإنترنت.') });
  if (r.status === 404) return { data: null, sha: null };
  if (r.status === 401) throw Object.assign(new Error('رمز الدخول غير صالح أو انتهت مدته.'), { auth: true });
  if (!r.ok) throw new Error('تعذّر التحميل (' + r.status + ').');
  const j = await r.json();
  return { data: JSON.parse(b64dec(j.content)), sha: j.sha };
}
const putFile = (path, data, sha, msg) => api('contents/' + enc(path), {
  method: 'PUT', body: JSON.stringify({ message: msg, sha: sha || undefined, branch: 'main', content: b64enc(JSON.stringify(data)) })
}).catch(() => null);

/* ---------- results: kept on the phone first, then added to this player's weekly log, so nothing is lost offline ---------- */
const queue = () => JSON.parse(LS('mh_queue') || '[]');
const evKey = e => e.at + e.t + e.g + e.by;
function track(t, g, extra = {}) {
  const e = { t, g, by: me(), day: L.today(), at: new Date().toISOString(), ...extra };
  LSset('mh_queue', JSON.stringify([...queue(), e]));
  return e;
}
let flushing = null;
function flush() { return flushing ||= doFlush().finally(() => { flushing = null }) }
async function doFlush() {
  const q = queue();
  if (!cfg.token || !q.length) return;
  const groups = {};
  q.forEach(e => (groups[`log/${L.weekOf(e.day)}/${e.by}.json`] ||= []).push(e));
  for (const [path, items] of Object.entries(groups)) {
    for (let i = 0; i < 3; i++) { // another phone may write the same file first: reread and retry
      const { data, sha } = await getFile(path);
      const have = new Set((data || []).map(evKey)); // a send cut off by leaving the page may have arrived already
      const r = await putFile(path, (data || []).concat(items.filter(e => !have.has(evKey(e)))), sha, `${items[0].by}: ${items.map(e => e.t + ' ' + e.g).join('، ')}`);
      if (r && r.ok) { const sent = new Set(items.map(evKey)); LSset('mh_queue', JSON.stringify(queue().filter(e => !sent.has(evKey(e))))); break }
      if (!r || (r.status !== 409 && r.status !== 422)) break;
    }
  }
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

/* ---------- page parts ---------- */
function gamePage(g) {
  if (!me()) { location.replace('./'); return false }
  document.title = GAMES[g] + ' · ألعاب بيت أمي حنان';
  document.body.insertAdjacentHTML('afterbegin', `<header class="top small"><a href="./" class="back">الرئيسية</a>
    <h1>${GAMES[g]}</h1><span class="who">${prof(me()).e} ${esc(me())}</span></header><div class="band" aria-hidden="true"></div>`);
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
