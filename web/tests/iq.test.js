// Тести генераторів завдань тесту на мислення. Запуск: node --test web/tests
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../assets/js/iq-gen.js');

const N = 400; // спроб на кожен рівень
G.useRandom(G.seeded(20261218));

test('матриці: 8 різних варіантів, рівно один збігається з пропущеною клітинкою', () => {
  for (let L = 1; L <= 5; L++)
    for (let k = 0; k < N; k++) {
      const m = G.genMatrix(L);
      const keys = m.opts.map(G.cellKey);
      assert.equal(new Set(keys).size, 8);
      assert.equal(keys.filter((x) => x === G.cellKey(m.cells[8])).length, 1);
      assert.equal(keys.indexOf(G.cellKey(m.cells[8])), m.correct);
    }
});

test('матриці: кожне значення ознаки — рівно в половині варіантів (відповідь не вгадати за частотою)', () => {
  for (let L = 1; L <= 5; L++)
    for (let k = 0; k < N; k++) {
      const m = G.genMatrix(L);
      for (const a of ['s', 'n', 'f']) {
        const cnt = {};
        m.opts.forEach((o) => (cnt[o[a]] = (cnt[o[a]] || 0) + 1));
        assert.deepEqual(Object.values(cnt), [4, 4]);
      }
    }
});

test('матриці: правило виконується в кожному рядку (латинські квадрати з рівня 4)', () => {
  for (let k = 0; k < N; k++) {
    const m = G.genMatrix(5);
    for (const a of ['s', 'n', 'f'])
      for (let r = 0; r < 3; r++) assert.equal(new Set([0, 1, 2].map((c) => m.cells[r * 3 + c][a])).size, 3);
  }
});

test('числові ряди: 5 різних цілих варіантів, правильний — один', () => {
  for (let L = 1; L <= 5; L++)
    for (let k = 0; k < N; k++) {
      const s = G.genSeries(L);
      assert.equal(s.opts.length, 5);
      assert.equal(new Set(s.opts).size, 5);
      assert.ok(s.opts.every(Number.isInteger));
      assert.ok(s.why);
    }
});

test('вербальні: без повторів у межах тесту, 4 різні варіанти', () => {
  const used = new Set();
  const ids = [];
  for (let k = 0; k < G.VERB.length; k++) {
    const v = G.genVerbal(1 + (k % 5), used);
    ids.push(v.id);
    assert.equal(new Set(v.opts).size, 4);
    assert.equal(v.opts[v.correct], G.VERB[v.id][2][0]);
  }
  assert.equal(new Set(ids).size, G.VERB.length);
  assert.ok(G.VERB.length >= 8 * 3, 'повний режим (8 раундів) не повинен вичерпувати банк');
});

test('обертання: рівно один варіант — поворот фігури, решта — дзеркала або інші фігури', () => {
  for (let L = 1; L <= 5; L++)
    for (let k = 0; k < 120; k++) {
      const p = G.genSpatial(L);
      const target = G.canon(p.base);
      const hits = p.opts.map((o, i) => (G.canon(o) === target ? i : -1)).filter((i) => i >= 0);
      assert.deepEqual(hits, [p.correct]);
      assert.equal(p.opts.length, L >= 3 ? 6 : 4);
      assert.equal(new Set(p.opts.map(G.canon)).size, p.opts.length, 'варіанти не повторюються з точністю до повороту');
      assert.ok(p.opts.every(G.connected));
      // у кожного варіанта є «дзеркальна пара» — правильний не виділяється
      for (const o of p.opts) assert.ok(p.opts.some((q) => G.canon(q) === G.canon(G.mir(o))));
      // правильний варіант не збігається з показаною фігурою без повороту
      assert.notEqual(JSON.stringify(p.opts[p.correct]), JSON.stringify(p.base));
    }
});

test('пам’ять: довжина рівень + 2, без двох однакових клітинок поспіль', () => {
  for (let L = 1; L <= 5; L++)
    for (let k = 0; k < N; k++) {
      const m = G.genMemory(L);
      assert.equal(m.seq.length, L + 2);
      assert.ok(m.seq.every((c, i) => c >= 0 && c < m.g * m.g && c !== m.seq[i - 1]));
    }
});

test('швидкість: у ряду є ціль рівно тоді, коли has', () => {
  for (let k = 0; k < N; k++) {
    const t = G.speedTrial();
    assert.equal(t.row.some((s) => t.targets.includes(s)), t.has);
  }
});

test('режими й підрахунок', () => {
  assert.equal(G.plan('short').length, 16);
  assert.equal(G.plan('standard').length, 21);
  assert.equal(G.plan('full').length, 41);
  assert.equal(G.theta([]), 0);
  assert.equal(G.theta([{ l: 5, ok: true }]), 5.5);
  assert.equal(G.speedTheta(10, 1, 25), 3);
  assert.equal(G.speedTheta(20, 2, 50), 3); // довший блок — та сама шкала
  assert.equal(G.iqScore({ a: 2.5, b: 2.5 }), 100);
  assert.equal(G.iqScore({ a: 6 }), 145);
  assert.equal(Math.round(G.pct(115)), 84);
  assert.equal(G.band(100), 'Середній');
});
