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

/* ---------- sudoku: 9 by 9 with 3x3 boxes, or a quick 6 by 6 with 2x3 boxes ---------- */
const boxOf = n => n === 6 ? [2, 3] : [3, 3];
const okAt = (g, i, v, n = Math.sqrt(g.length)) => {
  const [bh, bw] = boxOf(n), R = i / n | 0, C = i % n, b = (R / bh | 0) * bh * n + (C / bw | 0) * bw;
  for (let k = 0; k < n; k++) if (g[R * n + k] === v || g[k * n + C] === v || g[b + (k / bw | 0) * n + k % bw] === v) return false;
  return true;
};
const countSol = (g, lim) => {
  const n = Math.sqrt(g.length);
  let best = -1, bestN = 10;
  for (let i = 0; i < g.length; i++) if (!g[i]) { let c = 0; for (let v = 1; v <= n; v++) if (okAt(g, i, v, n)) c++; if (c < bestN) { best = i; bestN = c; if (c < 2) break } }
  if (best < 0) return 1;
  let found = 0;
  for (let v = 1; v <= n && found < lim; v++) if (okAt(g, best, v, n)) { g[best] = v; found += countSol(g, lim - found); g[best] = 0 }
  return found;
};
L.sudoku = (seed, clues, n = 9) => {
  const r = L.rng(seed), g = Array(n * n).fill(0), digits = [...Array(n)].map((_, i) => i + 1);
  const fill = i => {
    if (i === n * n) return true;
    for (const v of L.shuffle(digits, r)) if (okAt(g, i, v, n)) { g[i] = v; if (fill(i + 1)) return true; g[i] = 0 }
    return false;
  };
  fill(0);
  const solution = g.slice();
  let filled = n * n;
  for (const i of L.shuffle([...Array(n * n).keys()], r)) {
    if (filled <= clues) break;
    const v = g[i]; g[i] = 0;
    if (countSol(g.slice(), 2) !== 1) g[i] = v; else filled--;
  }
  return { puzzle: g, solution };
};
L.conflicts = g => {
  const bad = new Set(), n = Math.sqrt(g.length);
  for (let i = 0; i < g.length; i++) if (g[i]) { const v = g[i]; g[i] = 0; if (!okAt(g, i, v, n)) bad.add(i); g[i] = v }
  return bad;
};
L.LEVELS = { mini: { name: 'صغير 6×6', clues: 16, pts: 2, n: 6 }, easy: { name: 'سهل', clues: 42, pts: 3, n: 9 }, mid: { name: 'متوسط', clues: 34, pts: 4, n: 9 }, hard: { name: 'صعب', clues: 28, pts: 6, n: 9 } };

/* ---------- quiz: questions are [topic, difficulty 1-3, question, right answer, wrong, wrong, wrong] ---------- */
// weights: picks / times shown for each topic; a topic nobody picks keeps a small chance so it isn't buried for good
L.suggestTopics = (topics, seed, weights = {}) => {
  const r = L.rng(seed), left = topics.slice(), out = [];
  const w = t => .15 + (weights[t] ?? .5);
  while (out.length < 3 && left.length) {
    let x = r() * left.reduce((s, t) => s + w(t), 0), i = 0;
    while (i < left.length - 1 && (x -= w(left[i])) > 0) i++;
    out.push(left.splice(i, 1)[0]);
  }
  return out;
};
L.topicWeights = picks => {
  const shown = {}, got = {};
  picks.forEach(e => { (e.shown || []).forEach(t => shown[t] = (shown[t] || 0) + 1); if (e.picked) got[e.picked] = (got[e.picked] || 0) + 1 });
  return Object.fromEntries(Object.keys(shown).map(t => [t, (got[t] || 0) / shown[t]]));
};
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

/* ---------- dots and boxes: 3, 4 or 5 boxes a side (games from before the choice are 4) ---------- */
L.DB = 4;
L.dbSize = s => [3, 4, 5].includes(s.n) ? s.n : L.DB;
L.boxLines = (r, c) => [`h${r}${c}`, `h${r + 1}${c}`, `v${r}${c}`, `v${r}${c + 1}`];
// Draws a line; returns the boxes it closed. Closing a box gives the same player another turn
L.dbMove = (s, line, who) => {
  if (s.lines[line]) return null;
  s.lines[line] = who;
  const closed = [];
  const n = L.dbSize(s);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const k = `${r}${c}`;
    if (!s.boxes[k] && L.boxLines(r, c).includes(line) && L.boxLines(r, c).every(l => s.lines[l])) { s.boxes[k] = who; closed.push(k) }
  }
  return closed;
};
L.dbDone = s => Object.keys(s.boxes).length === L.dbSize(s) ** 2;

/* ---------- word search: words go right to left, top to bottom, or diagonally down-left ---------- */
const AR_LETTERS = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
L.wordSearch = (words, seed, size = 8) => {
  const r = L.rng(seed), dirs = [[0, -1], [1, 0], [1, -1]];
  for (let tries = 0; tries < 50; tries++) {
    const g = Array(size * size).fill(''), placed = [];
    for (const w of L.shuffle(words, r).sort((a, b) => b.length - a.length)) {
      let ok = false;
      for (let k = 0; k < 200 && !ok; k++) {
        const [dr, dc] = dirs[r() * 3 | 0], row = r() * size | 0, col = r() * size | 0, ch = [...w];
        const cells = ch.map((_, i) => [row + dr * i, col + dc * i]);
        if (cells.some(([y, x]) => y < 0 || x < 0 || y >= size || x >= size)) continue;
        if (cells.some(([y, x], i) => g[y * size + x] && g[y * size + x] !== ch[i])) continue;
        cells.forEach(([y, x], i) => g[y * size + x] = ch[i]);
        placed.push({ w, cells: cells.map(([y, x]) => y * size + x) }); ok = true;
      }
      if (!ok) break;
    }
    if (placed.length === words.length) return { grid: g.map(c => c || AR_LETTERS[r() * AR_LETTERS.length | 0]), words: placed, size };
  }
  throw new Error('word search: no layout');
};
// The cells between two taps, if they make a straight line (any of 8 directions)
L.lineBetween = (a, b, size) => {
  const dy = (b / size | 0) - (a / size | 0), dx = b % size - a % size, n = Math.max(Math.abs(dy), Math.abs(dx));
  if (!n || (dy && dx && Math.abs(dy) !== Math.abs(dx))) return null;
  return [...Array(n + 1)].map((_, i) => a + (dy / n * i) * size + dx / n * i);
};

/* ---------- letter scramble: the same 5 words for everyone, letters mixed ---------- */
L.scramble = (words, seed, count = 5) => {
  const r = L.rng(seed);
  return L.shuffle(words, r).slice(0, count).map(w => {
    let mix = [...w];
    for (let k = 0; k < 20 && mix.join('') === w; k++) mix = L.shuffle([...w], r);
    return { w, mix };
  });
};

/* ---------- memory: 8 pairs ---------- */
L.memoryDeck = (pics, seed) => { const r = L.rng(seed), p = L.shuffle(pics, r).slice(0, 8); return L.shuffle(p.concat(p), r) };
L.memoryPts = moves => moves <= 14 ? 3 : moves <= 20 ? 2 : 1;

/* ---------- number merge, 4 by 4: slide, equal tiles join ---------- */
// dir: 0 left, 1 right, 2 up, 3 down. Returns the new grid and the points made, or null when nothing moves
L.slide = (g, dir) => {
  const out = Array(16).fill(0); let gained = 0;
  for (let k = 0; k < 4; k++) {
    const idx = [0, 1, 2, 3].map(i => dir < 2 ? k * 4 + (dir ? 3 - i : i) : (dir === 3 ? 3 - i : i) * 4 + k);
    const vals = idx.map(i => g[i]).filter(Boolean), res = [];
    for (let i = 0; i < vals.length; i++) if (vals[i] === vals[i + 1]) { res.push(vals[i] * 2); gained += vals[i] * 2; i++ } else res.push(vals[i]);
    idx.forEach((i, j) => out[i] = res[j] || 0);
  }
  return out.every((v, i) => v === g[i]) ? null : { grid: out, gained };
};
L.spawn = (g, r) => { const free = g.map((v, i) => v ? -1 : i).filter(i => i >= 0); if (free.length) g[free[r() * free.length | 0]] = r() < .9 ? 2 : 4; return g };
L.canMove = g => [0, 1, 2, 3].some(d => L.slide(g, d));
L.mergePts = top => top >= 1024 ? 4 : top >= 512 ? 3 : top >= 256 ? 2 : 1;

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
    const row = t[e.by] ||= { name: e.by, total: 0, games: 0 };
    row[e.g] = (row[e.g] || 0) + e.pts; row.total += e.pts; row.games++;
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
