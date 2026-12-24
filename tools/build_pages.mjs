// Збирає web/ у dist-pages/ для Cloudflare Pages.
// OCI-R вилучено з публічної версії до отримання письмового дозволу правовласника (ROADMAP, етап 0).
// Запуск: node tools/build_pages.mjs
import { cpSync, rmSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { generate, loadInstruments } from './test_pages.mjs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'web');
const out = join(root, 'dist-pages');
const HIDDEN = ['ocir'];

rmSync(out, { recursive: true, force: true });
cpSync(src, out, { recursive: true, filter: (p) => !p.replace(src, '').startsWith('\\tests') && !p.replace(src, '').startsWith('/tests') });

// у файлах сценаріїв прихований тест обгорнуто мітками /*<id>*/ … /*</id>*/ — однаково для всіх мов
const jsDir = join(out, 'assets/js');
const jsFiles = readdirSync(jsDir, { recursive: true }).map(String).filter((f) => f.endsWith('.js'));
const langs = readdirSync(join(jsDir, 'lang'));
for (const id of HIDDEN) {
  const re = new RegExp(`[ \\t]*/\\*<${id}>\\*/[\\s\\S]*?/\\*</${id}>\\*/\\n?`, 'g');
  for (const f of ['instruments.js', 'icons.js', ...langs.map((l) => `lang/${l}/tests.js`)]) {
    const p = join(jsDir, f);
    const js = readFileSync(p, 'utf8');
    if (js.search(re) < 0) throw new Error(`Немає міток <${id}> у ${f}`);
    writeFileSync(p, js.replace(re, ''));
  }
}

// перевірка: модуль вантажиться кожною мовою, прихованих тестів немає
for (const l of langs) for (const id of HIDDEN) if (loadInstruments(jsDir, l).INSTRUMENTS[id]) throw new Error(`${id} лишився (${l})`);
for (const f of jsFiles) if (/OCI-R|\bFoa\b|T\.ocir|'ocir'/i.test(readFileSync(join(jsDir, f), 'utf8'))) throw new Error('Згадка OCI-R лишилась у ' + f);
const api = loadInstruments(jsDir);

// окремі сторінки тестів, sitemap.xml, robots.txt — лише для опублікованих тестів
const webSlugs = loadInstruments(join(src, 'assets/js')).SLUGS;
for (const id of HIDDEN) rmSync(join(out, webSlugs[id] + '.html'), { force: true });
const pages = generate(out, { sitemap: true });
const idx = join(out, 'index.html');
writeFileSync(idx, readFileSync(idx, 'utf8').replace(/, нав’язливості\./, '.').replace('тривогу, РДУГ чи нав’язливості', 'тривогу чи РДУГ'));
for (const f of readdirSync(out).filter((f) => f.endsWith('.html'))) {
  if (/OCI-R|нав’язлив|okr-ocir/i.test(readFileSync(join(out, f), 'utf8'))) throw new Error('Згадка OCI-R / нав’язливостей лишилась у ' + f);
}

// кількість тестів на головній — і без JS, і до завантаження скриптів (картки сімей рахуються один раз, + тест IQ)
const nTests = Object.values(api.INSTRUMENTS).filter((x) => !x.family || x.family === x.id).length + 1;
writeFileSync(idx, readFileSync(idx, 'utf8').replace(/id="ntests">\d+</, `id="ntests">${nTests}<`));

// мітка версії до посилань на JS/CSS: assets кешуються на 7 днів, а нова версія має підхоплюватись одразу
const ver = {};
const stamp = (rel) => (ver[rel] ??= createHash('sha1').update(readFileSync(join(out, rel))).digest('hex').slice(0, 8));
for (const f of readdirSync(out).filter((f) => f.endsWith('.html'))) {
  const p = join(out, f);
  writeFileSync(p, readFileSync(p, 'utf8').replace(/((?:src|href)=")(\/?)(assets\/[^"?#]+\.(?:js|css))"/g, (m, a, slash, rel) => `${a}${slash}${rel}?v=${stamp(rel)}"`));
}

writeFileSync(join(out, '_headers'), `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: DENY
  Permissions-Policy: camera=(), microphone=(), geolocation=()
/assets/*
  Cache-Control: public, max-age=604800
`);
console.log('тестів на головній:', nTests, '· версії файлів:', Object.keys(ver).length);
console.log('dist-pages готово; тести:', Object.keys(api.INSTRUMENTS).join(', '));
console.log('сторінки:', pages.join(', '));
