// Run: node tests/logic.test.js
const assert = require('assert');
const L = require('../logic.js'), { WORDS, WORDS_KW, WORDS_EASY } = require('../words.js'), { QUESTIONS, TOPICS } = require('../questions.js');

// word scoring with repeated letters
assert.deepStrictEqual(L.score('ككككك', 'مكتبة'), [0, 2, 0, 0, 0]);
assert.deepStrictEqual(L.score('بتكمة', 'مكتبة'), [1, 1, 1, 1, 2]);
assert.deepStrictEqual(L.score('مكتبة', 'مكتبة'), [2, 2, 2, 2, 2]);
assert.strictEqual(L.norm('أإآى'), 'ااAي'.replace('A', 'ا'));
assert(WORDS.every(w => w.length === 5 && /^[ضصثقفغعهخحجشسيبلاتنمكطذرةوزظد]+$/.test(w)), 'every answer is 5 keyboard letters');
{ const days = [...Array(3 * WORDS_KW.length)].map((_, k) => new Date(Date.UTC(2027, 0, 1 + k)).toISOString().slice(0, 10)), got = days.map(d => L.wordOfDay(WORDS_KW, WORDS_EASY, d));
  assert.strictEqual(got.filter(w => WORDS_KW.includes(w)).length, 2 * WORDS_KW.length, 'Kuwaiti words two days out of three');
  assert.strictEqual(new Set(got.filter(w => WORDS_KW.includes(w))).size, WORDS_KW.length, 'every Kuwaiti word once per lap'); }

// dates: week starts Sunday
assert.strictEqual(L.weekOf('2026-12-03'), '2026-11-29');
assert.strictEqual(L.weekOf('2026-11-29'), '2026-11-29');

// sudoku: same seed same puzzle, unique solution, clues as asked, solution valid
for (const [k, lv] of Object.entries(L.LEVELS)) {
  const t = Date.now(), a = L.sudoku('2026-12-03' + k, lv.clues, lv.n), b = L.sudoku('2026-12-03' + k, lv.clues, lv.n);
  assert.strictEqual(a.puzzle.length, lv.n * lv.n);
  assert.deepStrictEqual(a.puzzle, b.puzzle);
  const clues = a.puzzle.filter(Boolean).length;
  assert(clues >= lv.clues && clues <= lv.clues + 4, k + ' clues ' + clues);
  assert.strictEqual(L.conflicts(a.solution.slice()).size, 0);
  a.puzzle.forEach((v, i) => v && assert.strictEqual(v, a.solution[i]));
  console.log(k, clues, 'clues', Date.now() - t, 'ms');
}
const g = Array(81).fill(0); g[0] = 5; g[1] = 5;
assert.deepStrictEqual([...L.conflicts(g)], [0, 1]);

// quiz: 6 questions, one topic, right answer among options, no repeats
for (const t of TOPICS) {
  const r = L.quizRound(QUESTIONS, t, 'x' + t);
  const h = L.quizRound(QUESTIONS, t, 'x' + t, new Set(), L.QUIZ_MIX.hard);
  assert(h.length === 6 && h.filter(q => q.d === 3).length >= 3 && !h.some(q => q.d === 1), 'hard round ' + t);
  assert.strictEqual(r.length, 6, t);
  assert.strictEqual(new Set(r.map(q => q.id)).size, 6);
  r.forEach(q => { assert(q.options.includes(q.right)); assert.strictEqual(QUESTIONS[q.id][0], t) });
}
assert(QUESTIONS.every(q => q.length === 7 && new Set(q.slice(3)).size === 4), 'four different answers each');
assert.strictEqual(L.suggestTopics(TOPICS, 's').length, 3);
// topics the family picks come up more often, skipped ones still come up
const wts = L.topicWeights([{ shown: ['A', 'B', 'C'], picked: 'A' }, { shown: ['A', 'B', 'D'], picked: 'A' }]);
assert.deepStrictEqual(wts, { A: 1, B: 0, C: 0, D: 0 });
const hits = { A: 0, B: 0 };
for (let i = 0; i < 400; i++) L.suggestTopics(['A', 'B', 'C', 'D', 'E', 'F'], 'w' + i, wts).forEach(t => t in hits && hits[t]++);
assert(hits.A > 2 * hits.B && hits.B > 0, JSON.stringify(hits));
assert.strictEqual(new Set(L.suggestTopics(TOPICS, 'q', wts)).size, 3);

// dots and boxes: closing a box claims it
const s = { lines: {}, boxes: {} };
['h00', 'h10', 'v00'].forEach(l => assert.deepStrictEqual(L.dbMove(s, l, 'a'), []));
assert.deepStrictEqual(L.dbMove(s, 'v01', 'b'), ['00']);
assert.strictEqual(L.dbMove(s, 'v01', 'a'), null, 'taken line');
assert.strictEqual(s.boxes['00'], 'b');
const s3 = { n: 3, lines: {}, boxes: {} };
assert(!L.dbDone(s3)); ['00','01','02','10','11','12','20','21','22'].forEach(k => s3.boxes[k] = 'a'); assert(L.dbDone(s3));
assert.strictEqual(L.dbSize({}), 4);

// word search: every word sits on its cells in a straight line
const WS = L.wordSearch(['برتقال', 'تفاح', 'موز', 'عنب', 'رمان', 'مشمش'], 'd1');
WS.words.forEach(({ w, cells }) => { assert.strictEqual(cells.map(i => WS.grid[i]).join(''), w); assert.deepStrictEqual(L.lineBetween(cells[0], cells.at(-1), 8), cells) });
assert.deepStrictEqual(L.wordSearch(['برتقال', 'تفاح'], 'x').grid, L.wordSearch(['برتقال', 'تفاح'], 'x').grid);
assert.strictEqual(L.lineBetween(0, 10, 8), null);
// scramble: letters mixed, same letters
L.scramble(WORDS, 'z').forEach(({ w, mix }) => { assert.notStrictEqual(mix.join(''), w); assert.strictEqual([...mix].sort().join(''), [...w].sort().join('')) });
// memory: 8 pairs
const deck = L.memoryDeck([...'abcdefghij'], 'm');
assert.strictEqual(deck.length, 16); assert(Object.values(deck.reduce((o, x) => (o[x] = (o[x] || 0) + 1, o), {})).every(n => n === 2));
// number merge
{ const m = L.slide([2, 2, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 0);
  assert.deepStrictEqual([m.grid, m.gained, m.to, m.merged], [[4, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 4, { 0: 0, 1: 0, 2: 1 }, [0]]);
  assert.deepStrictEqual(L.slide([0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2], 3).to, { 5: 13, 15: 15 }); }
assert.deepStrictEqual(L.slide([2, 2, 2, 2, ...Array(12).fill(0)], 1).grid.slice(0, 4), [0, 0, 4, 4]);
assert.deepStrictEqual(L.slide([2, 0, 0, 0, 2, 0, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0], 2).grid.filter((v, i) => i % 4 === 0), [4, 4, 0, 0]);
assert.strictEqual(L.slide([2, 4, 8, 16, ...Array(12).fill(0)], 0), null);
assert(!L.canMove([2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2]));

// league: first result per game per day counts, duels give 4/1 or 2/2
const ev = [
  { t: 'play', g: 'word', by: 'A', day: '2026-12-01', at: '2026-12-01T10:00', pts: 5 },
  { t: 'play', g: 'word', by: 'A', day: '2026-12-01', at: '2026-12-01T11:00', pts: 6 },
  { t: 'play', g: 'quiz', by: 'B', day: '2026-12-02', at: '2026-12-02T10:00', pts: 3 },
  { t: 'rate', g: 'quiz', by: 'B', day: '2026-12-02', at: '2026-12-02T10:01', v: 3 }
];
const duels = [{ a: 'A', b: 'B', done: true, winner: 'B', endDay: '2026-12-02', endAt: '2026-12-02T12:00' },
  { a: 'A', b: 'B', done: true, winner: null, endDay: '2026-12-02', endAt: '2026-12-02T13:00' }];
const lg = L.league(ev, duels, '2026-11-29');
assert.deepStrictEqual(lg.map(r => [r.name, r.total, r.games]), [['B', 7, 2], ['A', 6, 2]]);
assert.strictEqual(L.bestStreak(['2026-12-01', '2026-12-02', '2026-12-02', '2026-12-04']), 2);
/* ---------- newer games ---------- */
{ const list = [...Array(10)].map((_, i) => i), seen = new Set();
  for (let d = 0; d < 10; d++) seen.add(L.daily(list, 'x', new Date(Date.UTC(2027, 0, 2 + d)).toISOString().slice(0, 10))[0]);
  assert.strictEqual(seen.size, 10, 'one lap (days 0..9 of a 10-item list) shows every item once');
  assert.deepStrictEqual(L.daily(list, 'x', '2027-01-05', 3), L.daily(list, 'x', '2027-01-05', 3)); }
{ const c = L.choices('b', ['a', 'b', 'c', 'd', 'e'], L.rng('q')); assert.strictEqual(c.length, 4); assert(c.includes('b')); assert.strictEqual(new Set(c).size, 4); }
assert.deepStrictEqual([L.groupsPts(4, 0), L.groupsPts(4, 3), L.groupsPts(3, 4)], [4, 1, 0]);
for (let k = 0; k < 50; k++) {
  const p = L.targetPuzzle('t' + k);
  assert(p.goal >= 101 && p.goal <= 999 && p.nums.length === 6, 'target puzzle in range');
}
assert.deepStrictEqual([L.calc(7, '-', 9), L.calc(9, '÷', 2), L.calc(8, '÷', 2), L.calc(6, '×', 7), L.calc(2, '÷', 8), L.calc(5, '-', 5)], [2, null, 4, 42, 4, null]);
assert.deepStrictEqual([L.targetPts(0), L.targetPts(4), L.targetPts(10), L.targetPts(11)], [3, 2, 1, 0]);
assert(L.near(110, 100) && !L.near(121, 100) && L.near(1966, 1961, '') && !L.near(1967, 1961, ''));
assert.strictEqual(L.today(new Date('2026-12-04T22:30:00Z')), '2026-12-05', 'family day is Kuwait time');
{ const cells = Array(42).fill('');
  assert.strictEqual(L.c4Drop(cells, 3), 38);
  [38, 39, 40].forEach(i => cells[i] = 'a'); assert.strictEqual(L.c4Line(cells), null);
  cells[41] = 'a'; assert.deepStrictEqual(L.c4Line(cells), [38, 39, 40, 41]);
  const d = Array(42).fill(''); [35, 29, 23, 17].forEach(i => d[i] = 'b'); assert.deepStrictEqual(L.c4Line(d), [17, 23, 29, 35]);
  const full = Array(42).fill('a'); for (let r = 0; r < 6; r++) full[r * 7] = ''; assert.strictEqual(L.c4Drop(full, 0), 35); }
for (let k = 0; k < 30; k++) {
  const f = L.fleet('f' + k), cells = f.flat();
  assert.strictEqual(new Set(cells).size, 11); assert(cells.every(c => c >= 0 && c < 36));
  f.forEach(s => { const rows = new Set(s.map(c => c / 6 | 0)), cols = new Set(s.map(c => c % 6)); assert(rows.size === 1 || cols.size === 1, 'ships are straight') });
}
assert(L.sunk([1, 2], [2, 5, 1]) && !L.sunk([1, 2], [1]));
assert.deepStrictEqual(L.rpsScore([['r', 's'], ['p', 'p'], ['s', 'r'], ['p', 'r']]), { a: 2, b: 1 });
assert.deepStrictEqual([L.predictPts([2, 1], [2, 1]), L.predictPts([3, 0], [1, 0]), L.predictPts([1, 1], [0, 0]), L.predictPts([0, 1], [1, 0])], [3, 1, 1, 0]);
{ const ev = L.predictResults([{ id: 'm1', final: [1, 0], endDay: '2027-01-04', endAt: 'x', picks: { 'أ': [1, 0], 'ب': [0, 2] } }, { picks: { 'أ': [1, 1] } }]);
  assert.deepStrictEqual(ev.map(e => [e.by, e.pts, e.g]), [['أ', 3, 'predict'], ['ب', 0, 'predict']]);
  const two = L.predictResults([{ id: 'm1', final: [1, 0], endDay: '2027-01-04', endAt: 'x', picks: { 'أ': [1, 0] } }, { id: 'm2', final: [2, 2], endDay: '2027-01-04', endAt: 'y', picks: { 'أ': [1, 1] } }]);
  assert.strictEqual(L.counted(two).length, 2, 'two matches on one day both count'); }
assert.strictEqual(L.duelResults([{ type: 'c4', done: true, a: 'x', b: 'y', winner: 'x' }])[0].g, 'c4');
console.log('all tests pass');

/* ---------- content checks ---------- */
{ const C = require('../content.js');
  C.GROUPS.forEach((p, i) => { assert.strictEqual(p.length, 4, 'puzzle ' + i); assert(p.every(g => g.length === 5)); const w = p.flatMap(g => g.slice(1)); assert.strictEqual(new Set(w).size, 16, 'words repeat in puzzle ' + i) });
  const kinds = {}; C.EMOJI.forEach(([k, , a]) => (kinds[k] ||= new Set()).add(a));
  Object.entries(kinds).forEach(([k, s]) => assert(s.size >= 4, k));
  assert.strictEqual(new Set(C.EMOJI.map(e => e[2])).size, C.EMOJI.length, 'emoji answers repeat');
  assert(C.FLAGS.every(([c, n]) => /^[A-Z]{2}$/.test(c) && n)); assert.strictEqual(new Set(C.FLAGS.map(f => f[0])).size, C.FLAGS.length);
  assert(C.ESTIMATES.every(([q, a]) => q.endsWith('؟') && a > 0));
  console.log(`content: ${C.GROUPS.length} groups, ${C.EMOJI.length} emoji, ${C.FLAGS.length} flags, ${C.ESTIMATES.length} estimates, ${C.VOTES.length} votes, ${C.PROMPTS.length} prompts`); }
assert(L.quizLevel([]) === 'easy' && L.quizLevel([{ ok: 6, of: 6 }]) === 'easy', 'one round is not enough');
assert(L.quizLevel([{ ok: 5, of: 6 }, { ok: 5, of: 6 }]) === 'hard' && L.quizLevel([{ ok: 4, of: 6 }, { ok: 4, of: 6 }]) === 'mid', 'quiz levels');
