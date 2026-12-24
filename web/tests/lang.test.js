// Мовні файли: повнота, однакова структура й спільний підрахунок. Запуск: node --test web/tests
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const JS = path.join(__dirname, '../assets/js');
const PARTS = ['ui', 'tests', 'explain', 'iq'];
const LANGS = fs.readdirSync(path.join(JS, 'lang'));
const CYRILLIC = /[а-яіїєґ]/i;

const run = (file, root) => {
  const mod = { exports: {} };
  new Function('module', 'globalThis', 'window', fs.readFileSync(path.join(JS, file), 'utf8'))(mod, root, undefined);
  return mod.exports;
};
const load = (lang) => {
  const root = {};
  PARTS.forEach((p) => run(`lang/${lang}/${p}.js`, root));
  return root;
};
const withCode = (root) => ({ ins: run('instruments.js', root), iq: run('iq-gen.js', root) });

/** Розбіжності структури двох мовних файлів: ключі, довжини списків, функція чи рядок. */
function shapeDiff(a, b, at = '', out = []) {
  const kind = (x) => (Array.isArray(x) ? 'список' : typeof x);
  if (kind(a) !== kind(b)) out.push(`${at}: ${kind(a)} ≠ ${kind(b)}`);
  else if (typeof a === 'function' && a.length !== b.length) out.push(`${at}: різна кількість аргументів`);
  else if (typeof a === 'string' && a.trim() && !b.trim()) out.push(`${at}: порожній текст`);
  else if (a && typeof a === 'object') for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) shapeDiff(a[k], b[k], `${at}.${k}`, out);
  return out;
}

/** Вигадана мова: кожен рядок замінено латинською міткою — видно все, що лишилося в коді українською. */
function pseudo(v, at = 'x') {
  if (typeof v === 'string') return `[${at}]`;
  if (typeof v === 'function') return (...args) => `[${at}(${args.map((x) => (x && x.name) || x).join(',')})]`;
  if (v && typeof v === 'object') return Array.isArray(v) ? v.map((x, i) => pseudo(x, `${at}.${i}`)) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, pseudo(x, `${at}.${k}`)]));
  return v;
}
const pseudoRoot = () => {
  const L = pseudo(load('uk').LAB_LANG);
  L.tests.temperamentMixed = (near) => ({ name: 'mixed', short: 's', text: near.name });
  L.tests.cbiTexts = () => ({ ok: 'o', mild: 'm', warn: 'w' });
  L.tests.lang = L.ui.lang = 'xx';
  return { LAB_LANG: L };
};
/** Числова частина результату — без текстів. */
const numbers = (r) => JSON.stringify(r, (k, v) => (['label', 'text', 'name', 'badge', 'unit', 'share'].includes(k) ? undefined : v));

test('усі мови мають ту саму структуру текстів, що й українська', () => {
  assert.ok(LANGS.includes('uk'));
  const uk = load('uk').LAB_LANG;
  for (const l of LANGS) {
    const x = load(l).LAB_LANG;
    assert.equal(x.ui.lang, l);
    assert.equal(x.tests.lang, l);
    assert.deepEqual(shapeDiff(uk, x), [], l);
    if (l !== 'uk') assert.ok(!CYRILLIC.test(JSON.stringify(x)), l + ': лишився український текст');
  }
});

test('у коді немає українських текстів: з вигаданою мовою вони ніде не з’являються', () => {
  const { ins, iq } = withCode(pseudoRoot());
  const seen = [JSON.stringify([ins.INSTRUMENTS, ins.GROUPS, ins.SLUGS])];
  for (const [id, t] of Object.entries(ins.INSTRUMENTS))
    for (const pick of [() => 0, (o) => o.length - 1, (o, i) => i % o.length])
      seen.push(JSON.stringify(ins.scoreInstrument(id, t.items.map((it, i) => { const o = it.options || t.options; return o[pick(o, i)].v; }))));
  for (let L = 1; L <= 5; L++) for (let k = 0; k < 60; k++) seen.push(JSON.stringify([iq.genMatrix(L), iq.genSeries(L), iq.genVerbal(L, new Set())]));
  for (const v of [145, 125, 115, 100, 85, 60]) seen.push(iq.band(v));
  const bad = seen.find((s) => CYRILLIC.test(s));
  assert.equal(bad && bad.slice(Math.max(0, bad.search(CYRILLIC) - 40), bad.search(CYRILLIC) + 60), undefined);
  // інтерфейс: українське — лише в коментарях
  for (const f of fs.readdirSync(JS).filter((x) => x.endsWith('.js'))) {
    const code = fs.readFileSync(path.join(JS, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '');
    assert.ok(!CYRILLIC.test(code), `${f}: ${(code.match(/.*[а-яіїєґ].*/i) || [''])[0].trim().slice(0, 90)}`);
  }
});

test('підрахунок не залежить від мови', () => {
  const a = withCode(load('uk')).ins;
  const others = [withCode(pseudoRoot()).ins, ...LANGS.filter((l) => l !== 'uk').map((l) => withCode(load(l)).ins)];
  for (const b of others)
    for (const [id, t] of Object.entries(a.INSTRUMENTS)) {
      const opts = (x, it) => (it.options || x.options).map((o) => o.v);
      assert.equal(b.INSTRUMENTS[id].items.length, t.items.length, id);
      t.items.forEach((it, i) => assert.deepEqual(opts(b.INSTRUMENTS[id], b.INSTRUMENTS[id].items[i]), opts(t, it), id));
      for (let k = 0; k < 60; k++) {
        const ans = t.items.map((it, i) => { const o = opts(t, it); return o[(i * (k % 7) + k) % o.length]; });
        assert.equal(numbers(b.scoreInstrument(id, ans)), numbers(a.scoreInstrument(id, ans)), id);
      }
    }
});

test('підпис збереженого результату показується мовою сторінки', () => {
  const uk = withCode(load('uk')).ins;
  const root = pseudoRoot();
  const xx = withCode(root).ins;
  const answers = Array(7).fill(3);
  const rec = { test: 'gad7', value: 21, label: 'Виражена тривожність', details: { answers } };
  assert.equal(uk.labelOf(rec), 'Виражена тривожність'); // старий запис без lang — українська
  assert.equal(xx.labelOf(rec), xx.scoreInstrument('gad7', answers).label);
  assert.equal(uk.labelOf({ test: 'gad7', lang: 'xx', label: 'x', details: { answers } }), 'Виражена тривожність');
  assert.equal(xx.labelOf({ test: 'iq', value: 100, label: 'Середній' }), root.LAB_LANG.iq.bands.average);
  // відповідей немає або тест невідомий — лишається збережений підпис
  assert.equal(xx.labelOf({ test: 'gad7', label: 'L' }), 'L');
  assert.equal(xx.labelOf({ test: 'nope', label: 'L', details: { answers: [] } }), 'L');
});
