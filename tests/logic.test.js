// Run: node tests/logic.test.js
const assert = require('assert');
const L = require('../logic.js'), WORDS = require('../words.js'), { QUESTIONS, TOPICS } = require('../questions.js');

// word scoring with repeated letters
assert.deepStrictEqual(L.score('ككككك', 'مكتبة'), [0, 2, 0, 0, 0]);
assert.deepStrictEqual(L.score('بتكمة', 'مكتبة'), [1, 1, 1, 1, 2]);
assert.deepStrictEqual(L.score('مكتبة', 'مكتبة'), [2, 2, 2, 2, 2]);
assert.strictEqual(L.norm('أإآى'), 'ااAي'.replace('A', 'ا'));
assert(WORDS.every(w => w.length === 5 && /^[ضصثقفغعهخحجشسيبلاتنمكطذرةوزظد]+$/.test(w)), 'every answer is 5 keyboard letters');
assert.strictEqual(L.wordOfDay(WORDS, '2026-12-03'), L.wordOfDay(WORDS, '2026-12-03'));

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
assert.deepStrictEqual(L.slide([2, 2, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 0), { grid: [4, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], gained: 4 });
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
console.log('all tests pass');
