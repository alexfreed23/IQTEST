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

test('Велика п’ятірка: три версії однієї шкали 10–50 (20 / 50 / 120 запитань)', () => {
  const { pageOf } = require('../assets/js/instruments.js');
  assert.deepEqual(['bigfive20', 'bigfive', 'bigfive120'].map((id) => INSTRUMENTS[id].items.length), [20, 50, 120]);
  for (const id of ['bigfive20', 'bigfive120']) {
    const ins = INSTRUMENTS[id];
    assert.equal(ins.family, 'bigfive');
    assert.equal(pageOf(id), 'velyka-pyatirka.html');
    assert.ok(scoreInstrument(id, fill(id, 3)).lines.every((l) => l.value === 30));
    const max = (k) => ins.items.map((it) => (it.key === k ? (it.sign > 0 ? 5 : 1) : 3));
    const min = (k) => ins.items.map((it) => (it.key === k ? (it.sign > 0 ? 1 : 5) : 3));
    for (const k of ['E', 'A', 'C', 'O']) {
      assert.equal(scoreInstrument(id, max(k)).lines.find((l) => l.key === k).value, 50, id + ' ' + k);
      assert.equal(scoreInstrument(id, min(k)).lines.find((l) => l.key === k).value, 10, id + ' ' + k);
    }
    assert.equal(scoreInstrument(id, max('N')).lines.find((l) => l.key === 'S').value, 10);
  }
  // Mini-IPIP — по 4 пункти на рису: 2 прямі й 2 зворотні, у відкритості (уяві) 1 прямий і 3 зворотні
  const n = {};
  INSTRUMENTS.bigfive20.items.forEach((it) => (n[it.key] = (n[it.key] || 0) + it.sign));
  assert.deepEqual(n, { E: 0, A: 0, C: 0, N: 0, O: -2 });
});

test('IPIP-NEO-120: 30 аспектів по 4 пункти, аспекти в групах рис', () => {
  const ins = INSTRUMENTS.bigfive120;
  const c = {};
  ins.items.forEach((it) => (c[it.f] = (c[it.f] || 0) + 1));
  assert.equal(Object.keys(c).length, 30);
  assert.ok(Object.values(c).every((x) => x === 4));
  assert.ok(ins.items.every((it) => it.f[0] === it.key));
  const r = scoreInstrument('bigfive120', ins.items.map((it) => (it.f === 'C5' ? (it.sign > 0 ? 5 : 1) : 3)));
  const c5 = r.groups.flatMap((g) => g.lines).find((l) => l.key === 'C5');
  assert.equal(c5.name, 'Самодисципліна');
  assert.equal(c5.value, 50);
  assert.equal(r.groups.length, 5);
  assert.ok(r.groups.every((g) => g.lines.length === 6));
});

test('Темперамент і Велика п’ятірка дають точку для кола (E, S)', () => {
  const r = scoreInstrument('temperament', fill('temperament', 3));
  assert.deepEqual(r.circle, { E: 30, S: 30 });
  assert.deepEqual(scoreInstrument('bigfive', fill('bigfive', 3)).circle, { E: 30, S: 30 });
});

test('SWLS: 5–35, межі рівнів за Pavot & Diener', () => {
  const at = (v) => scoreInstrument('swls', [v, v, v, v, v]);
  assert.equal(at(7).value, 35);
  assert.equal(at(7).label, 'Дуже задоволені життям');
  assert.equal(at(4).label, 'Нейтрально');
  assert.equal(at(1).label, 'Дуже незадоволені життям');
  assert.equal(scoreInstrument('swls', [5, 5, 5, 5, 5]).label, 'Скоріше задоволені'); // 25
  assert.equal(scoreInstrument('swls', [5, 5, 5, 5, 6]).label, 'Задоволені життям'); // 26
});

test('Розенберг: 0–30, зворотні пункти 2, 5, 6, 8, 9; межа 15', () => {
  const ins = INSTRUMENTS.rses;
  assert.deepEqual(ins.items.map((it, i) => (it.sign < 0 ? i + 1 : 0)).filter(Boolean), [2, 5, 6, 8, 9]);
  const best = ins.items.map((it) => (it.sign > 0 ? 3 : 0));
  assert.equal(scoreInstrument('rses', best).value, 30);
  assert.equal(scoreInstrument('rses', best.map((v) => 3 - v)).value, 0);
  assert.equal(scoreInstrument('rses', fill('rses', 3)).value, 15);
  assert.equal(scoreInstrument('rses', fill('rses', 3)).level, 'ok');
  const low = best.map((v) => 3 - v);
  low[0] = 3; low[2] = 3; low[3] = 3; low[6] = 3; // 12
  assert.equal(scoreInstrument('rses', low).value, 12);
  assert.equal(scoreInstrument('rses', low).level, 'warn');
});

test('кожен тест, крім версій, має окрему сторінку', () => {
  const { SLUGS } = require('../assets/js/instruments.js');
  for (const ins of Object.values(INSTRUMENTS)) {
    if (ins.family && ins.family !== ins.id) continue;
    assert.ok(SLUGS[ins.id], ins.id);
  }
});

test('Перевірка стану: WHO-5 + GAD-7 + PHQ-9 без змін, підрахунок кожного окремо', () => {
  const ins = INSTRUMENTS.checkup;
  assert.equal(ins.items.length, 21);
  assert.deepEqual(ins.items.map((it) => it.part), [...Array(5).fill('who5'), ...Array(7).fill('gad7'), ...Array(9).fill('phq9')]);
  const who = [5, 5, 5, 5, 5], gad = [3, 3, 3, 1, 0, 0, 0], phq = [0, 0, 0, 0, 0, 0, 0, 0, 1];
  const r = scoreInstrument('checkup', who.concat(gad, phq));
  assert.deepEqual(r.parts.map((p) => p.value), [100, scoreInstrument('gad7', gad).value, scoreInstrument('phq9', phq).value]);
  assert.deepEqual(r.flags, ['safety']); // 9-й пункт PHQ-9 і тут вмикає блок безпеки
  assert.equal(r.level, 'alert');
  // варіанти WHO-5 (0–5) на пунктах GAD-7 недопустимі
  assert.throws(() => scoreInstrument('checkup', who.concat([5, 0, 0, 0, 0, 0, 0], phq)));
});

test('PCL-5: 0–80, поріг 31–33, кластери B/C/D/E за DSM-5', () => {
  const ins = INSTRUMENTS.pcl5;
  assert.equal(ins.items.length, 20);
  assert.equal(ins.items.map((it) => it.c).join(''), 'BBBBBCCDDDDDDDEEEEEE');
  const at = (total) => {
    const a = Array(20).fill(0);
    for (let i = 0; total > 0; i++) { const x = Math.min(4, total); a[i] = x; total -= x; }
    return scoreInstrument('pcl5', a);
  };
  assert.notEqual(at(30).level, 'warn');
  assert.notEqual(at(30).level, 'alert');
  assert.equal(at(31).level, 'warn');
  assert.equal(at(33).level, 'alert');
  assert.equal(scoreInstrument('pcl5', Array(20).fill(4)).value, 80);
  assert.equal(scoreInstrument('pcl5', Array(20).fill(0)).level, 'ok');
  assert.deepEqual(scoreInstrument('pcl5', Array(20).fill(0)).flags, []);
  assert.deepEqual(scoreInstrument('pcl5', Array(20).fill(4)).lines.map((l) => l.max), [20, 8, 28, 24]);
});

test('PSS-10: зворотні пункти 4, 5, 7, 8; 0–40', () => {
  const ins = INSTRUMENTS.pss;
  assert.deepEqual(ins.items.map((it, i) => (it.sign < 0 ? i + 1 : 0)).filter(Boolean), [4, 5, 7, 8]);
  assert.equal(scoreInstrument('pss', fill('pss', 2)).value, 20);
  assert.equal(scoreInstrument('pss', ins.items.map((it) => (it.sign > 0 ? 4 : 0))).value, 40);
  assert.equal(scoreInstrument('pss', ins.items.map((it) => (it.sign > 0 ? 0 : 4))).level, 'ok');
});

test('CBI: шкали 0–100, 13 і 19 пунктів, зворотний пункт про сили на родину', () => {
  assert.equal(INSTRUMENTS.cbi.items.length, 13);
  assert.equal(INSTRUMENTS.cbi19.items.length, 19);
  const top = (id) => INSTRUMENTS[id].items.map((it) => (it.sign < 0 ? 0 : 100));
  const r = scoreInstrument('cbi19', top('cbi19'));
  assert.deepEqual(r.lines.map((l) => l.value), [100, 100, 100]);
  assert.equal(r.level, 'warn');
  const mid = scoreInstrument('cbi', fill('cbi', 50));
  assert.ok(mid.lines.every((l) => l.value === 50));
  assert.equal(mid.level, 'mild');
  // пункти про ступінь мають свої варіанти відповідей
  assert.equal(INSTRUMENTS.cbi.items[6].options[0].t, 'Дуже сильно');
});

test('AQ-10: ключ оригіналу (згода — пункти 1, 7, 8, 10), поріг 6', () => {
  const ins = INSTRUMENTS.aq10;
  assert.deepEqual(ins.items.map((it, i) => (it.key === 'A' ? i + 1 : 0)).filter(Boolean), [1, 7, 8, 10]);
  const all = (agree) => ins.items.map((it) => ((it.key === 'A') === agree ? 0 : 3));
  assert.equal(scoreInstrument('aq10', all(true)).value, 10);
  assert.equal(scoreInstrument('aq10', all(false)).value, 0);
  // «скоріше» рахується так само, як «цілком»
  assert.equal(scoreInstrument('aq10', ins.items.map((it) => (it.key === 'A' ? 1 : 2))).value, 10);
  const six = ins.items.map((it, i) => (i < 6 ? (it.key === 'A' ? 1 : 2) : it.key === 'A' ? 3 : 0));
  assert.equal(scoreInstrument('aq10', six).value, 6);
  assert.equal(scoreInstrument('aq10', six).level, 'warn');
});

test('пояснення простою мовою є для кожного клінічного тесту', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../assets/js/explain.js'), 'utf8');
  const LAB_EXPLAIN = new Function(src + '; return LAB_EXPLAIN;')();
  for (const ins of Object.values(INSTRUMENTS)) {
    if (!ins.clinical || ins.id === 'ocir') continue;
    const ex = LAB_EXPLAIN[ins.id] || LAB_EXPLAIN[ins.family];
    assert.ok(ex && ex.what && ex.ok.length && ex.help.length, ins.id);
  }
});
