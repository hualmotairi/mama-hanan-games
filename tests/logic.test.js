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
  const t = Date.now(), a = L.sudoku('2026-12-03' + k, lv.clues), b = L.sudoku('2026-12-03' + k, lv.clues);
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

// dots and boxes: closing a box claims it
const s = { lines: {}, boxes: {} };
['h00', 'h10', 'v00'].forEach(l => assert.deepStrictEqual(L.dbMove(s, l, 'a'), []));
assert.deepStrictEqual(L.dbMove(s, 'v01', 'b'), ['00']);
assert.strictEqual(L.dbMove(s, 'v01', 'a'), null, 'taken line');
assert.strictEqual(s.boxes['00'], 'b');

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
assert.deepStrictEqual(lg.map(r => [r.name, r.total]), [['B', 7], ['A', 6]]);
assert.strictEqual(L.bestStreak(['2026-12-01', '2026-12-02', '2026-12-02', '2026-12-04']), 2);
console.log('all tests pass');
