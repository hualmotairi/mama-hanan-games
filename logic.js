/* logic.js: pure game rules and stats. Used by the pages and by tests/logic.test.js */
const L = {};

/* ---------- dates (the phone's local day) ---------- */
L.today = (d = new Date()) => d.toLocaleDateString('en-CA');
L.dayNum = day => Math.round(Date.parse(day + 'T00:00:00Z') / 864e5);
L.weekOf = day => { const t = new Date(day + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() - t.getUTCDay()); return t.toISOString().slice(0, 10) }; // weeks start on Sunday

/* ---------- seeded randomness, so everyone gets the same daily puzzle ---------- */
L.rng = seed => {
  let h = 1779033703 ^ seed.length;
  for (const c of seed) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = h << 13 | h >>> 19 }
  return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
};
L.shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]] } return a };

/* ---------- word of the day ---------- */
L.norm = s => s.replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي');
L.wordOfDay = (words, day) => { const w = L.shuffle(words, L.rng('words')); return w[L.dayNum(day) % w.length] };
// 2 = right place, 1 = in the word elsewhere, 0 = not in the word; repeated letters count only as often as they appear
L.score = (guess, ans) => {
  const g = [...guess], a = [...ans], res = Array(g.length).fill(0), left = {};
  a.forEach((c, i) => { if (g[i] === c) res[i] = 2; else left[c] = (left[c] || 0) + 1 });
  g.forEach((c, i) => { if (res[i] !== 2 && left[c]) { res[i] = 1; left[c]-- } });
  return res;
};
L.wordPts = (n, win) => win ? 7 - n : 0;

/* ---------- sudoku ---------- */
const okAt = (g, i, v) => {
  const R = i / 9 | 0, C = i % 9, b = (R / 3 | 0) * 27 + (C / 3 | 0) * 3;
  for (let k = 0; k < 9; k++) if (g[R * 9 + k] === v || g[k * 9 + C] === v || g[b + (k / 3 | 0) * 9 + k % 3] === v) return false;
  return true;
};
const countSol = (g, lim) => {
  let best = -1, bestN = 10;
  for (let i = 0; i < 81; i++) if (!g[i]) { let n = 0; for (let v = 1; v <= 9; v++) if (okAt(g, i, v)) n++; if (n < bestN) { best = i; bestN = n; if (n < 2) break } }
  if (best < 0) return 1;
  let found = 0;
  for (let v = 1; v <= 9 && found < lim; v++) if (okAt(g, best, v)) { g[best] = v; found += countSol(g, lim - found); g[best] = 0 }
  return found;
};
L.sudoku = (seed, clues) => {
  const r = L.rng(seed), g = Array(81).fill(0);
  const fill = i => {
    if (i === 81) return true;
    for (const v of L.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], r)) if (okAt(g, i, v)) { g[i] = v; if (fill(i + 1)) return true; g[i] = 0 }
    return false;
  };
  fill(0);
  const solution = g.slice();
  let filled = 81;
  for (const i of L.shuffle([...Array(81).keys()], r)) {
    if (filled <= clues) break;
    const v = g[i]; g[i] = 0;
    if (countSol(g.slice(), 2) !== 1) g[i] = v; else filled--;
  }
  return { puzzle: g, solution };
};
L.conflicts = g => {
  const bad = new Set();
  for (let i = 0; i < 81; i++) if (g[i]) { const v = g[i]; g[i] = 0; if (!okAt(g, i, v)) bad.add(i); g[i] = v }
  return bad;
};
L.LEVELS = { easy: { name: 'سهل', clues: 42, pts: 3 }, mid: { name: 'متوسط', clues: 34, pts: 4 }, hard: { name: 'صعب', clues: 28, pts: 6 } };

/* ---------- quiz: questions are [topic, difficulty 1-3, question, right answer, wrong, wrong, wrong] ---------- */
L.suggestTopics = (topics, seed) => L.shuffle(topics, L.rng(seed)).slice(0, 3);
L.quizRound = (qs, topic, seed, seen = new Set()) => {
  const r = L.rng(seed), pool = qs.map((q, id) => ({ id, q })).filter(x => x.q[0] === topic);
  const pick = (d, n, taken) => {
    const fresh = L.shuffle(pool.filter(x => x.q[1] === d && !taken.has(x.id)), r);
    return fresh.sort((a, b) => seen.has(a.id) - seen.has(b.id)).slice(0, n); // unseen questions first
  };
  const taken = new Set(), out = [];
  for (const [d, n] of [[1, 2], [2, 3], [3, 1]]) pick(d, n, taken).forEach(x => { taken.add(x.id); out.push(x) });
  for (const x of L.shuffle(pool, r)) if (out.length < 6 && !taken.has(x.id)) { taken.add(x.id); out.push(x) } // top up when a level runs short
  return out.map(({ id, q }) => ({ id, d: q[1], text: q[2], right: q[3], options: L.shuffle(q.slice(3), r) }));
};

/* ---------- dots and boxes, 4 by 4 boxes ---------- */
L.DB = 4;
L.boxLines = (r, c) => [`h${r}${c}`, `h${r + 1}${c}`, `v${r}${c}`, `v${r}${c + 1}`];
// Draws a line; returns the boxes it closed. Closing a box gives the same player another turn
L.dbMove = (s, line, who) => {
  if (s.lines[line]) return null;
  s.lines[line] = who;
  const closed = [];
  for (let r = 0; r < L.DB; r++) for (let c = 0; c < L.DB; c++) {
    const k = `${r}${c}`;
    if (!s.boxes[k] && L.boxLines(r, c).includes(line) && L.boxLines(r, c).every(l => s.lines[l])) { s.boxes[k] = who; closed.push(k) }
  }
  return closed;
};
L.dbDone = s => Object.keys(s.boxes).length === L.DB * L.DB;

/* ---------- league: a player's first result per game per day counts ---------- */
L.counted = events => {
  const seen = new Set();
  return events.filter(e => e.t === 'play').sort((a, b) => a.at < b.at ? -1 : 1)
    .filter(e => { const k = e.by + '|' + e.g + '|' + e.day; if (seen.has(k)) return false; seen.add(k); return true });
};
// Each finished duel as one result per player: win 4, draw 2, loss 1
L.duelResults = duels => duels.filter(d => d.done).flatMap(d => [d.a, d.b].map(p => ({
  t: 'play', g: 'duel', by: p, vs: p === d.a ? d.b : d.a, day: d.endDay, at: d.endAt,
  win: d.winner == null ? null : d.winner === p, pts: d.winner == null ? 2 : d.winner === p ? 4 : 1
})));
L.league = (events, duels, week) => {
  const t = {};
  for (const e of L.counted(events.concat(L.duelResults(duels)))) {
    if (L.weekOf(e.day) !== week) continue;
    const row = t[e.by] ||= { name: e.by, total: 0, word: 0, sudoku: 0, quiz: 0, duel: 0 };
    row[e.g] += e.pts; row.total += e.pts;
  }
  return Object.values(t).sort((a, b) => b.total - a.total);
};
// Longest run of days in a row with at least one game
L.bestStreak = days => {
  const n = [...new Set(days)].map(L.dayNum).sort((a, b) => a - b);
  let best = 0, run = 0;
  n.forEach((d, i) => { run = i && d === n[i - 1] + 1 ? run + 1 : 1; best = Math.max(best, run) });
  return best;
};

if (typeof module !== 'undefined') module.exports = L;
