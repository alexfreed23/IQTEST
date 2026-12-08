// Запуск: node --test web/tests
const test = require('node:test');
const assert = require('node:assert/strict');
const { INSTRUMENTS, scoreInstrument } = require('../assets/js/instruments.js');

const fill = (id, v) => INSTRUMENTS[id].items.map(() => v);

test('кожен опитувальник має пункти, варіанти, джерело', () => {
  for (const ins of Object.values(INSTRUMENTS)) {
    assert.ok(ins.items.length > 0, ins.id);
    assert.ok(ins.options.length >= 4, ins.id);
    assert.ok(ins.source && ins.source.length > 20, ins.id);
    assert.equal(new Set(ins.items.map((i) => i.t)).size, ins.items.length, ins.id + ': дубль пункту');
  }
});

test('PHQ-9: межі рівнів 4/5, 9/10, 14/15, 19/20 і максимум 27', () => {
  const at = (total) => {
    const a = Array(9).fill(0);
    for (let i = 0; i < 8 && total > 0; i++) { const x = Math.min(3, total); a[i] = x; total -= x; }
    return scoreInstrument('phq9', a);
  };
  assert.equal(at(4).level, 'ok');
  assert.equal(at(5).level, 'mild');
  assert.equal(at(9).level, 'mild');
  assert.equal(at(10).level, 'warn');
  assert.equal(at(15).level, 'alert');
  assert.equal(at(20).label, 'Тяжкі ознаки депресії');
  assert.equal(scoreInstrument('phq9', fill('phq9', 3)).value, 27);
});

test('PHQ-9: будь-яка відповідь, крім «зовсім ні», на 9-й пункт вмикає блок безпеки', () => {
  const a = Array(9).fill(0);
  assert.deepEqual(scoreInstrument('phq9', a).flags, []);
  a[8] = 1;
  const r = scoreInstrument('phq9', a);
  assert.deepEqual(r.flags, ['safety']);
  assert.equal(r.level, 'alert');
});

test('GAD-7: поріг 10 балів', () => {
  assert.equal(scoreInstrument('gad7', [3, 3, 3, 0, 0, 0, 0]).level, 'mild');
  assert.equal(scoreInstrument('gad7', [3, 3, 3, 1, 0, 0, 0]).level, 'warn');
  assert.equal(scoreInstrument('gad7', fill('gad7', 3)).value, 21);
});

test('WHO-5: відсоток і пороги 28/50', () => {
  assert.equal(scoreInstrument('who5', fill('who5', 5)).value, 100);
  assert.equal(scoreInstrument('who5', [1, 1, 1, 2, 2]).value, 28);
  assert.equal(scoreInstrument('who5', [1, 1, 1, 2, 2]).level, 'alert');
  assert.equal(scoreInstrument('who5', [3, 3, 3, 2, 1]).level, 'warn'); // 48 %
  assert.equal(scoreInstrument('who5', [3, 3, 3, 2, 2]).level, 'ok');   // 52 %
  assert.deepEqual(scoreInstrument('who5', [0, 0, 0, 0, 0]).next, ['phq9']);
});

test('ASRS-v1.1: результат лише за частиною A (пороги «іноді» для 1–3, «часто» для 4–6), позитивно від 4', () => {
  const A = (a) => scoreInstrument('asrs', a.concat(Array(12).fill(0)));
  assert.equal(A([2, 2, 2, 2, 2, 2]).value, 3);
  assert.equal(A([2, 2, 2, 2, 2, 2]).level, 'ok');
  assert.equal(A([2, 2, 2, 3, 0, 0]).value, 4);
  assert.equal(A([2, 2, 2, 3, 0, 0]).level, 'warn');
  assert.equal(A([1, 1, 1, 4, 4, 4]).value, 3);
  // частина B на скринінг не впливає
  const onlyB = scoreInstrument('asrs', Array(6).fill(0).concat(Array(12).fill(4)));
  assert.equal(onlyB.value, 0);
  assert.equal(onlyB.level, 'ok');
});

test('ASRS-v1.1: 18 пунктів, по 9 неуважності й гіперактивності; пороги частини B', () => {
  const ins = INSTRUMENTS.asrs;
  assert.equal(ins.items.length, 18);
  assert.equal(ins.items.filter((i) => i.part === 'A').length, 6);
  assert.equal(ins.items.filter((i) => i.d === 'i').length, 9);
  // «іноді» значуще для пунктів 1, 2, 3, 9, 12, 16, 18 (бланк ВООЗ)
  assert.deepEqual(ins.items.map((it, i) => (it.cut === 2 ? i + 1 : 0)).filter(Boolean), [1, 2, 3, 9, 12, 16, 18]);
  const r = scoreInstrument('asrs', fill('asrs', 4));
  assert.deepEqual(r.lines.map((l) => l.value), [9, 9]);
});

test('OCI-R: поріг 21, шість підшкал по 3 пункти (0–12)', () => {
  const ins = INSTRUMENTS.ocir;
  const counts = {};
  ins.items.forEach((it) => (counts[it.key] = (counts[it.key] || 0) + 1));
  assert.deepEqual(Object.values(counts), [3, 3, 3, 3, 3, 3]);
  const a = Array(18).fill(1);
  assert.equal(scoreInstrument('ocir', a).value, 18);
  assert.equal(scoreInstrument('ocir', a).level, 'ok');
  a[0] = a[1] = a[2] = 2;
  assert.equal(scoreInstrument('ocir', a).value, 21);
  assert.equal(scoreInstrument('ocir', a).level, 'warn');
  const r = scoreInstrument('ocir', fill('ocir', 4));
  assert.ok(r.lines.every((l) => l.value === 12));
});

test('Велика п’ятірка (IPIP-50): ключі оригіналу, діапазон 10–50', () => {
  const ins = INSTRUMENTS.bigfive;
  assert.equal(ins.items.length, 50);
  const plus = {}, n = {};
  ins.items.forEach((it) => { n[it.key] = (n[it.key] || 0) + 1; plus[it.key] = (plus[it.key] || 0) + (it.sign > 0 ? 1 : 0); });
  assert.deepEqual(n, { E: 10, A: 10, C: 10, N: 10, O: 10 });
  assert.deepEqual(plus, { E: 5, A: 6, C: 6, N: 8, O: 7 });
  // «ні так, ні ні» скрізь → середина 30
  assert.ok(scoreInstrument('bigfive', fill('bigfive', 3)).lines.every((l) => l.value === 30 && l.level === 'mid'));
  const max = (k) => ins.items.map((it) => (it.key === k ? (it.sign > 0 ? 5 : 1) : 3));
  const e = scoreInstrument('bigfive', max('E')).lines.find((l) => l.key === 'E');
  assert.equal(e.value, 50);
  assert.equal(e.level, 'hi');
  // високий нейротизм = низька емоційна стабільність
  const s = scoreInstrument('bigfive', max('N')).lines.find((l) => l.key === 'S');
  assert.equal(s.value, 10);
  assert.equal(s.level, 'lo');
});

test('Темперамент: квадранти екстраверсія × стабільність', () => {
  const ins = INSTRUMENTS.temperament;
  assert.equal(ins.items.length, 20);
  const at = (E, N) => scoreInstrument('temperament', ins.items.map((it) => {
    const hi = it.key === 'E' ? E : N; // true → максимум риси
    return hi ? (it.sign > 0 ? 5 : 1) : it.sign > 0 ? 1 : 5;
  }));
  assert.equal(at(true, false).label, 'Сангвінік');
  assert.equal(at(true, true).label, 'Холерик');
  assert.equal(at(false, false).label, 'Флегматик');
  assert.equal(at(false, true).label, 'Меланхолік');
  assert.equal(scoreInstrument('temperament', fill('temperament', 3)).label, 'Змішаний тип');
  // Велика п'ятірка теж показує темперамент
  assert.match(scoreInstrument('bigfive', fill('bigfive', 3)).text, /^Темперамент: змішаний тип/);
});

test('неповні або недопустимі відповіді відхиляються', () => {
  assert.throws(() => scoreInstrument('phq9', [0, 0]));
  assert.throws(() => scoreInstrument('gad7', [0, 0, 0, 0, 0, 0, 9]));
  assert.throws(() => scoreInstrument('nope', []));
});
