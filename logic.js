/* logic.js: pure game rules and stats. Used by the pages and by tests/logic.test.js */
const L = {};

/* ---------- dates (the phone's local day) ---------- */
// The family day runs on Kuwait time, so a phone abroad gets the same puzzle and league day
L.today = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kuwait' });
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
// Kuwaiti words two days out of three, everyday words on the third; each list goes round in a fixed shuffled order
L.wordOfDay = (kw, easy, day) => {
  const n = L.dayNum(day), third = n % 3 === 0, list = L.shuffle(third ? easy : kw, L.rng('words'));
  return list[(third ? n / 3 : n - Math.floor(n / 3) - 1) % list.length];
};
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
// How many easy, medium and hard questions: players who got 80% or more right in their last 3 rounds get harder ones
L.QUIZ_MIX = { easy: [[1, 2], [2, 3], [3, 1]], mid: [[1, 1], [2, 3], [3, 2]], hard: [[2, 2], [3, 4]] };
L.quizLevel = hist => {
  const last = hist.slice(-3), ok = last.reduce((s, h) => s + h.ok, 0), of = last.reduce((s, h) => s + h.of, 0);
  return last.length < 2 ? 'easy' : ok / of >= .8 ? 'hard' : ok / of >= .6 ? 'mid' : 'easy';
};
L.quizRound = (qs, topic, seed, seen = new Set(), mix = L.QUIZ_MIX.easy) => {
  const r = L.rng(seed), pool = qs.map((q, id) => ({ id, q })).filter(x => x.q[0] === topic);
  const pick = (d, n, taken) => {
    const fresh = L.shuffle(pool.filter(x => x.q[1] === d && !taken.has(x.id)), r);
    return fresh.sort((a, b) => seen.has(a.id) - seen.has(b.id)).slice(0, n); // unseen questions first
  };
  const taken = new Set(), out = [];
  for (const [d, n] of mix) pick(d, n, taken).forEach(x => { taken.add(x.id); out.push(x) });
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
// to[i] = the cell the tile at i slides into (for the animation); merged = cells where two tiles became one
L.slide = (g, dir) => {
  const out = Array(16).fill(0), to = {}, merged = []; let gained = 0;
  for (let k = 0; k < 4; k++) {
    const idx = [0, 1, 2, 3].map(i => dir < 2 ? k * 4 + (dir ? 3 - i : i) : (dir === 3 ? 3 - i : i) * 4 + k);
    const from = idx.filter(i => g[i]), res = [];
    for (let i = 0; i < from.length; i++) {
      const d = idx[res.length];
      to[from[i]] = d;
      if (g[from[i]] === g[from[i + 1]]) { to[from[i + 1]] = d; merged.push(d); res.push(g[from[i]] * 2); gained += g[from[i]] * 2; i++ } else res.push(g[from[i]]);
    }
    idx.forEach((i, j) => out[i] = res[j] || 0);
  }
  return out.every((v, i) => v === g[i]) ? null : { grid: out, gained, to, merged };
};
L.spawn = (g, r) => { const free = g.map((v, i) => v ? -1 : i).filter(i => i >= 0); if (free.length) g[free[r() * free.length | 0]] = r() < .9 ? 2 : 4; return g };
L.canMove = g => [0, 1, 2, 3].some(d => L.slide(g, d));
L.mergePts = top => top >= 1024 ? 4 : top >= 512 ? 3 : top >= 256 ? 2 : 1;

/* ---------- league: a player's first result per game per day counts ---------- */
L.counted = events => {
  const seen = new Set();
  return events.filter(e => e.t === 'play').sort((a, b) => a.at < b.at ? -1 : 1)
    .filter(e => { const k = e.by + '|' + e.g + '|' + e.day + '|' + (e.m || ''); if (seen.has(k)) return false; seen.add(k); return true }); // m: each predicted match counts on its own
};
// Each finished duel as one result per player: win 4, draw 2, loss 1
L.duelResults = duels => duels.filter(d => d.done).flatMap(d => [d.a, d.b].map(p => ({
  t: 'play', g: ['c4', 'ships', 'rps'].includes(d.type) ? d.type : 'duel', by: p, vs: p === d.a ? d.b : d.a, day: d.endDay, at: d.endAt,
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

/* ---------- newer daily games ---------- */
// Daily pick from a list: the same item for everyone, a fresh order each lap through the list
L.daily = (list, tag, day, n = 1) => { const lap = Math.floor(L.dayNum(day) * n / list.length), w = L.shuffle(list, L.rng(tag + lap)), at = L.dayNum(day) * n % list.length; return [...Array(n)].map((_, k) => w[(at + k) % w.length]) };
// Multiple choice: the right answer plus wrong ones from the same pool, in a seeded order
L.choices = (right, pool, r, n = 4) => L.shuffle([right, ...L.shuffle(pool.filter(x => x !== right), r).slice(0, n - 1)], r);
// Four groups: 4 points, minus one per mistake; 0 if four mistakes end the game first
L.groupsPts = (solved, mistakes) => solved === 4 ? Math.max(1, 4 - mistakes) : 0;
// Reach the number: six numbers and a goal that the numbers can surely make
L.targetPuzzle = seed => {
  const r = L.rng(seed), big = L.shuffle([25, 50, 75, 100], r), small = L.shuffle([1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10], r);
  const nb = r() < .5 ? 1 : 2, nums = [...big.slice(0, nb), ...small.slice(0, 6 - nb)].sort((a, b) => a - b);
  for (;;) {
    const order = L.shuffle(nums, r), steps = 3 + (r() * 3 | 0);
    let acc = order[0];
    for (let k = 1; k <= steps && k < order.length; k++) {
      const x = order[k], op = r() * 4 | 0;
      acc = op === 0 ? acc + x : op === 1 && acc > x ? acc - x : op === 2 && acc * x < 1000 ? acc * x : op === 3 && acc % x === 0 ? acc / x : acc + x;
    }
    if (acc >= 101 && acc <= 999) return { nums, goal: acc };
  }
};
// Subtraction and division work either way round (3 − 7 gives 4); the result must stay a whole number above zero
L.calc = (a, op, b) => { const [x, y] = op === '-' || op === '÷' ? [Math.max(a, b), Math.min(a, b)] : [a, b];
  return op === '+' ? x + y : op === '-' ? (x > y ? x - y : null) : op === '×' ? x * y : y && x % y === 0 ? x / y : null };
L.targetPts = gap => gap === 0 ? 3 : gap <= 5 ? 2 : gap <= 10 ? 1 : 0;
// Closest number: a point when the guess is within 20% of the answer
// Years (no unit) must be within 5 years; anything else within 20%
L.near = (guess, ans, unit) => Math.abs(guess - ans) <= (unit === '' ? 5 : Math.abs(ans) * .2);

/* ---------- two-phone games beyond dots and boxes ---------- */
// Four in a row: 7 columns, 6 rows, row 0 at the top; cells hold 'a', 'b' or ''
L.c4Drop = (cells, col) => { for (let r = 5; r >= 0; r--) if (!cells[r * 7 + col]) return r * 7 + col; return -1 };
L.c4Line = cells => {
  for (let i = 0; i < 42; i++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const r = i / 7 | 0, c = i % 7, line = [0, 1, 2, 3].map(k => [r + dr * k, c + dc * k]);
    if (cells[i] && line.every(([y, x]) => y >= 0 && y < 6 && x >= 0 && x < 7 && cells[y * 7 + x] === cells[i])) return line.map(([y, x]) => y * 7 + x);
  }
  return null;
};
// Battleships: ships laid out at random on a 6x6 sea, straight and without overlapping
L.fleet = (seed, n = 6, sizes = [4, 3, 2, 2]) => {
  const r = L.rng(seed), used = new Set(), out = [];
  for (const len of sizes) for (;;) {
    const across = r() < .5, row = r() * (across ? n : n - len + 1) | 0, col = r() * (across ? n - len + 1 : n) | 0;
    const cells = [...Array(len)].map((_, k) => across ? row * n + col + k : (row + k) * n + col);
    if (cells.some(c => used.has(c))) continue;
    cells.forEach(c => used.add(c)); out.push(cells); break;
  }
  return out;
};
L.sunk = (ship, shots) => ship.every(c => shots.includes(c));
// Rock paper scissors: first to 3 round wins; a round is [a's pick, b's pick]
L.RPS = { r: 's', p: 'r', s: 'p' };
L.rpsScore = rounds => rounds.reduce((t, [a, b]) => (L.RPS[a] === b ? t.a++ : L.RPS[b] === a && t.b++, t), { a: 0, b: 0 });

/* ---------- family games ---------- */
// Predict the score: 3 for the exact score, 1 for the right winner or draw
L.predictPts = ([x, y], [fx, fy]) => x === fx && y === fy ? 3 : Math.sign(x - y) === Math.sign(fx - fy) ? 1 : 0;
L.predictResults = matches => matches.filter(m => m.final).flatMap(m => Object.entries(m.picks || {}).map(([by, p]) => ({
  t: 'play', g: 'predict', m: m.id, by, day: m.endDay, at: m.endAt, pts: L.predictPts(p, m.final)
})));

if (typeof module !== 'undefined') module.exports = L;
