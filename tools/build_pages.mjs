// Збирає web/ у dist-pages/ для Cloudflare Pages.
// OCI-R вилучено з публічної версії до отримання письмового дозволу правовласника (ROADMAP, етап 0).
// Запуск: node tools/build_pages.mjs
import { cpSync, rmSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'web');
const out = join(root, 'dist-pages');
const HIDDEN = ['ocir'];

rmSync(out, { recursive: true, force: true });
cpSync(src, out, { recursive: true, filter: (p) => !p.replace(src, '').startsWith('\\tests') && !p.replace(src, '').startsWith('/tests') });

const insPath = join(out, 'assets/js/instruments.js');
let js = readFileSync(insPath, 'utf8');
for (const id of HIDDEN) {
  const re = new RegExp(`\\n    ${id}: \\{[\\s\\S]*?\\n    \\},\\n(?=  \\};|    [a-z0-9]+: \\{)`);
  if (!re.test(js)) throw new Error(`Не знайдено блок ${id} в instruments.js`);
  js = js.replace(re, '\n');
}
js = js.replace("title: 'Увага й нав’язливості', text: 'Скринінги РДУГ та обсесивно-компульсивних симптомів.'",
                "title: 'Увага', text: 'Скринінг РДУГ (синдрому дефіциту уваги).'");
writeFileSync(insPath, js);

// перевірка: модуль вантажиться й прихованих тестів немає
const mod = { exports: {} };
new Function('module', 'globalThis', js)(mod, {});
const api = mod.exports;
for (const id of HIDDEN) if (api.INSTRUMENTS[id]) throw new Error(`${id} лишився`);
if (/OCI-R|Foa/i.test(js)) throw new Error('Згадка OCI-R лишилась у instruments.js');

const icons = join(out, 'assets/js/icons.js');
if (existsSync(icons)) writeFileSync(icons, readFileSync(icons, 'utf8').replace(/^\s*ocir:.*\n/m, ''));

writeFileSync(join(out, '_headers'), `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: DENY
  Permissions-Policy: camera=(), microphone=(), geolocation=()
/assets/*
  Cache-Control: public, max-age=604800
`);
console.log('dist-pages готово; тести:', Object.keys(api.INSTRUMENTS).join(', '));
