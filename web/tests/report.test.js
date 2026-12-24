// Документ для PDF: вміст, відповіді лише за бажанням, екранування даних із файлу. Запуск: node --test web/tests
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = { LAB_LANG: {} };
for (const f of ['lang/uk/ui.js', 'lang/uk/tests.js', 'lang/uk/explain.js', 'lang/uk/iq.js', 'instruments.js', 'iq-gen.js', 'report.js'])
  new Function('module', 'globalThis', 'window', 'document', fs.readFileSync(path.join(__dirname, '../assets/js', f), 'utf8'))({ exports: {} }, root, undefined, undefined);
const { LabReport, LabInstruments, LAB_LANG } = root;
const DATE = '2026-12-24T10:00:00.000Z';
const recOf = (id, answers) => {
  const r = LabInstruments.scoreInstrument(id, answers);
  return { test: id, date: DATE, value: r.value, max: r.max, label: r.label, level: r.level, details: { answers, lines: r.lines, flags: r.flags } };
};

test('документ будується для кожного тесту: назва, висновок, джерело, «не діагноз»', () => {
  for (const [id, ins] of Object.entries(LabInstruments.INSTRUMENTS))
    for (const last of [false, true]) {
      const rec = recOf(id, ins.items.map((it) => { const o = it.options || ins.options; return o[last ? o.length - 1 : 0].v; }));
      const h = LabReport.html(rec, { answers: true });
      for (const s of ['<h1>', 'Джерело: ', 'не діагноз', LAB_LANG.ui.report.answers]) assert.ok(h.includes(s), `${id}: ${s}`);
      assert.ok(!/undefined|NaN|\[object|null/.test(h), id);
    }
});

test('відповіді потрапляють у PDF лише за бажанням', () => {
  const rec = recOf('gad7', Array(7).fill(1));
  const q = LabInstruments.INSTRUMENTS.gad7.items[0].t.slice(0, 15);
  assert.ok(!LabReport.html(rec).includes(q));
  assert.ok(LabReport.html(rec, { answers: true }).includes(q));
  assert.ok(LabReport.html(rec).includes('7 з 21'));
});

test('PHQ-9 з думками про смерть: у документі є телефони допомоги', () => {
  assert.ok(LabReport.html(recOf('phq9', [0, 0, 0, 0, 0, 0, 0, 0, 1])).includes('112'));
  assert.ok(!LabReport.html(recOf('phq9', Array(9).fill(0))).includes('112'));
});

test('IQ: бал, рівень, здібності; старий запис без подробиць теж друкується', () => {
  const h = LabReport.html({ test: 'iq', date: DATE, value: 112, label: 'x', details: { mode: 'short', lines: [{ key: 'mat', name: 'x', value: 3.5, max: 6 }] } });
  for (const s of ['112', root.IQGen.band(112), LAB_LANG.iq.domains.mat.n, '3.5 з 6']) assert.ok(h.includes(s), s);
  assert.ok(LabReport.html({ test: 'iq', date: DATE, value: 100 }).includes('100'));
});

test('дані з чужого файлу не стають розміткою', () => {
  const x = '<img src=x onerror=alert(1)>';
  const bad = [
    { test: x, value: x, max: x, label: x, level: x, details: { lines: [{ name: x, value: 1, max: 2 }, { name: 'a', value: x, max: x }, null], flags: x } },
    { test: 'gad7', value: 5, max: 21, label: x, level: x, details: { answers: [x], lines: x } },
    { test: 'iq', value: x, label: x, details: { mode: x, lines: [{ key: x, name: x, value: 1, max: 6 }, null] } },
    { test: 'constructor', label: 'L' },
  ];
  for (const r of bad) assert.ok(!LabReport.html(Object.assign({ date: DATE }, r), { answers: true }).includes('<img'), r.test);
});
