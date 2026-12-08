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

test('ASRS-6: «значущі» відповіді — від «іноді» для 1–3, від «часто» для 4–6; позитивно від 4', () => {
  assert.equal(scoreInstrument('asrs', [2, 2, 2, 2, 2, 2]).value, 3);
  assert.equal(scoreInstrument('asrs', [2, 2, 2, 2, 2, 2]).level, 'ok');
  assert.equal(scoreInstrument('asrs', [2, 2, 2, 3, 0, 0]).value, 4);
  assert.equal(scoreInstrument('asrs', [2, 2, 2, 3, 0, 0]).level, 'warn');
  assert.equal(scoreInstrument('asrs', [1, 1, 1, 4, 4, 4]).value, 3);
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

test('Велика п’ятірка: зворотні пункти й діапазон 4–20', () => {
  const ins = INSTRUMENTS.bigfive;
  // усі «точно про мене» → прямі 5, зворотні 1. У E, A, C, N по 2 прямі й 2 зворотні → 12 (середина);
  // у відкритості (Intellect/Imagination) в оригіналі 1 прямий і 3 зворотні → 5 + 1 + 1 + 1 = 8
  const mid = scoreInstrument('bigfive', fill('bigfive', 5));
  assert.ok(mid.lines.filter((l) => l.key !== 'O').every((l) => l.value === 12 && l.level === 'mid'));
  assert.equal(mid.lines.find((l) => l.key === 'O').value, 8);
  const signs = {};
  ins.items.forEach((it) => (signs[it.key] = (signs[it.key] || '') + (it.sign > 0 ? '+' : '-')));
  assert.deepEqual(signs, { E: '+-+-', A: '+-+-', C: '+-+-', N: '+-+-', O: '+---' });
  // максимальна екстраверсія: прямі E = 5, зворотні E = 1
  const a = ins.items.map((it) => (it.key === 'E' ? (it.sign > 0 ? 5 : 1) : 3));
  const e = scoreInstrument('bigfive', a).lines.find((l) => l.key === 'E');
  assert.equal(e.value, 20);
  assert.equal(e.level, 'hi');
  // висока тривожність (N) = низька емоційна стабільність
  const n = ins.items.map((it) => (it.key === 'N' ? (it.sign > 0 ? 5 : 1) : 3));
  assert.equal(scoreInstrument('bigfive', n).lines.find((l) => l.key === 'S').value, 4);
});

test('неповні або недопустимі відповіді відхиляються', () => {
  assert.throws(() => scoreInstrument('phq9', [0, 0]));
  assert.throws(() => scoreInstrument('gad7', [0, 0, 0, 0, 0, 0, 9]));
  assert.throws(() => scoreInstrument('nope', []));
});
