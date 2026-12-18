/*
 * Тест на мислення: генератори завдань, режими й підрахунок. Без інтерфейсу — перевіряється тестами
 * (node --test web/tests). Інтерфейс — assets/js/iq.js.
 *
 * Принцип варіантів відповіді: правильну не можна вгадати, не розв'язавши завдання.
 *  - матриці: варіанти — повний перебір «правильне / інше значення» для трьох ознак (2×2×2 = 8),
 *    тож кожне значення кожної ознаки трапляється рівно в половині варіантів;
 *  - обертання: варіанти — пари «фігура + її дзеркальне відображення» для основної й схожих фігур,
 *    тож правильна не виділяється тим, що вона «єдина інша».
 */
(function (root) {
  let rnd = Math.random;
  const R = (n) => Math.floor(rnd() * n);
  const shuf = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = R(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  /** Відтворюваний генератор для тестів (mulberry32). */
  function seeded(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /** Перемішує варіанти й повертає індекс правильного (у вихідному масиві він перший). */
  function mix(opts) {
    const order = shuf(opts.map((_, i) => i));
    return { opts: order.map((i) => opts[i]), correct: order.indexOf(0) };
  }

  // ───────────── матриці 3×3: форма s (0–4), кількість n (1–3), заливка f (0–2) ─────────────
  const cellKey = (c) => c.s + '-' + c.n + '-' + c.f;
  const RULES = [
    'Форма змінюється за стовпцями.',
    'Форма — за стовпцями, кількість — за рядками.',
    'Форма — за стовпцями, кількість — за рядками, заливка повторюється по діагоналях.',
    'У кожному рядку й стовпці кожна форма, кількість і заливка трапляються рівно один раз (латинський квадрат), форма зсувається по діагоналі.',
    'Усі три ознаки утворюють латинські квадрати зі зсувом у різні боки.',
  ];
  function genMatrix(L) {
    const S = shuf([0, 1, 2, 3, 4]).slice(0, 3), N = shuf([1, 2, 3]), F = shuf([0, 1, 2]), k = R(3), kf = R(3);
    const f = (r, c) => {
      if (L <= 1) return { s: S[c], n: N[k], f: F[kf] };
      if (L === 2) return { s: S[c], n: N[r], f: F[kf] };
      if (L === 3) return { s: S[c], n: N[r], f: F[(r + c) % 3] };
      if (L === 4) return { s: S[(r + c) % 3], n: N[r], f: F[(r + 2 * c) % 3] };
      return { s: S[(r + 2 * c) % 3], n: N[(2 * r + c) % 3], f: F[(r + c) % 3] };
    };
    const cells = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) cells.push(f(r, c));
    const ans = cells[8];
    // інше значення кожної ознаки — з тих, що є в матриці (правдоподібніше), інакше будь-яке
    const other = (key, all) => {
      const inM = [...new Set(cells.map((c) => c[key]))].filter((v) => v !== ans[key]);
      const pool = inM.length ? inM : all.filter((v) => v !== ans[key]);
      return pool[R(pool.length)];
    };
    const alt = { s: other('s', [0, 1, 2, 3, 4]), n: other('n', [1, 2, 3]), f: other('f', [0, 1, 2]) };
    const opts = [];
    for (let m = 0; m < 8; m++) opts.push({ s: m & 1 ? alt.s : ans.s, n: m & 2 ? alt.n : ans.n, f: m & 4 ? alt.f : ans.f });
    return Object.assign({ cells, rule: RULES[Math.min(Math.max(L, 1), 5) - 1] }, mix(opts));
  }

  // ───────────── числові ряди ─────────────
  function genSeries(L) {
    let seq = [], ans, why;
    const t = R(2);
    if (L <= 1) {
      const a = 1 + R(9), d = 2 + R(8);
      seq = [0, 1, 2, 3, 4].map((i) => a + i * d);
      ans = a + 5 * d;
      why = `щоразу +${d}`;
    } else if (L === 2) {
      if (t) {
        const a = 1 + R(4), q = 2 + R(2);
        seq = [0, 1, 2, 3, 4].map((i) => a * q ** i);
        ans = a * q ** 5;
        why = `щоразу ×${q}`;
      } else {
        const p = 3 + R(6), q = 1 + R(p - 1);
        let x = 10 + R(20);
        seq = [x];
        for (let i = 1; i < 6; i++) {
          x += i % 2 ? p : -q;
          seq.push(x);
        }
        ans = x + p;
        why = `по черзі +${p} та −${q}`;
      }
    } else if (L === 3) {
      if (t) {
        let x = 1 + R(10);
        const d = 1 + R(3);
        seq = [x];
        for (let i = 0; i < 5; i++) {
          x += d + i;
          seq.push(x);
        }
        ans = x + d + 5;
        why = 'різниця щоразу зростає на 1';
      } else {
        const k = 1 + R(3), b = R(5);
        seq = [0, 1, 2, 3, 4].map((i) => (i + k) ** 2 + b);
        ans = (5 + k) ** 2 + b;
        why = `квадрати чисел${b ? ` плюс ${b}` : ''}`;
      }
    } else if (L === 4) {
      if (t) {
        const a = 1 + R(9), d1 = 2 + R(5), b = 20 + R(20), d2 = -(1 + R(4));
        seq = [];
        for (let i = 0; i < 3; i++) seq.push(a + i * d1, b + i * d2);
        ans = a + 3 * d1;
        why = `два переплетені ряди: +${d1} і ${d2}`;
      } else {
        const m = R(2) ? 1 : -1;
        let x = 2 + R(4);
        seq = [x];
        for (let i = 0; i < 4; i++) {
          x = 2 * x + m;
          seq.push(x);
        }
        ans = 2 * x + m;
        why = `кожне число ×2 ${m > 0 ? '+' : '−'} 1`;
      }
    } else {
      const v = R(3);
      if (v === 0) {
        let a = 1 + R(4), b = a + 1 + R(4);
        seq = [a, b];
        for (let i = 0; i < 4; i++) {
          [a, b] = [b, a + b];
          seq.push(b);
        }
        ans = a + b;
        why = 'кожне число — сума двох попередніх';
      } else if (v === 1) {
        let x = 1 + R(4);
        seq = [x];
        for (let i = 0; i < 5; i++) {
          x = i % 2 ? x + 3 : x * 2;
          seq.push(x);
        }
        ans = x * 2;
        why = 'по черзі ×2 та +3';
      } else {
        const b = R(3);
        seq = [1, 2, 3, 4, 5].map((i) => i ** 3 - b);
        ans = 216 - b;
        why = `куби чисел${b ? ` мінус ${b}` : ''}`;
      }
    }
    const last = seq[seq.length - 1] - seq[seq.length - 2], seen = new Set([ans]), opts = [ans];
    for (const v of shuf([ans + 1, ans - 1, ans + 2, ans - 2, ans + last, ans - last, ans + 10, ans - 10, seq[seq.length - 1] + last]))
      if (opts.length < 5 && !seen.has(v)) {
        seen.add(v);
        opts.push(v);
      }
    return Object.assign({ seq, why }, mix(opts));
  }

  // ───────────── вербальні завдання: [рівень, запитання, варіанти — правильний перший] ─────────────
  const VERB = [
    [1, 'Гарячий : холодний = високий : ?', ['низький', 'довгий', 'теплий', 'великий']],
    [1, 'Риба : вода = птах : ?', ['повітря', 'гніздо', 'крило', 'дерево']],
    [1, 'Яке слово зайве?', ['морква', 'яблуко', 'груша', 'слива']],
    [1, 'Ранок : вечір = початок : ?', ['кінець', 'день', 'середина', 'час']],
    [1, 'Вовк : зграя = бджола : ?', ['рій', 'мед', 'вулик', 'квітка']],
    [1, 'Яке слово зайве?', ['тарілка', 'стілець', 'стіл', 'шафа']],
    [2, 'Лікар : лікарня = вчитель : ?', ['школа', 'урок', 'учень', 'книга']],
    [2, 'Яке слово зайве?', ['флейта', 'скрипка', 'віолончель', 'контрабас']],
    [2, 'Сторінка : книга = цеглина : ?', ['стіна', 'глина', 'будівельник', 'дах']],
    [2, 'Годинник : час = термометр : ?', ['температура', 'градус', 'ртуть', 'погода']],
    [2, 'Пензель : художник = скальпель : ?', ['хірург', 'лікарня', 'ніж', 'пацієнт']],
    [2, 'Яке слово зайве?', ['Карпати', 'Київ', 'Львів', 'Одеса']],
    [3, 'Яке слово зайве?', ['Місяць', 'Меркурій', 'Венера', 'Марс']],
    [3, 'Насіння : дерево = ікринка : ?', ['риба', 'вода', 'ікра', 'луска']],
    [3, 'Скульптор : мармур = гончар : ?', ['глина', 'круг', 'ваза', 'піч']],
    [3, 'Слово : речення = нота : ?', ['мелодія', 'звук', 'скрипка', 'ключ']],
    [3, 'Посуха : дощ = голод : ?', ['їжа', 'спрага', 'спека', 'втома']],
    [3, 'Яке число зайве?', ['27', '17', '23', '29']],
    [4, 'Сміливий : боягузливий = щедрий : ?', ['скупий', 'багатий', 'добрий', 'бідний']],
    [4, 'Яке слово зайве?', ['коло', 'ромб', 'квадрат', 'трапеція']],
    [4, 'Ескіз : картина = чернетка : ?', ['рукопис', 'олівець', 'папір', 'помилка']],
    [4, 'Позика : борг = обіцянка : ?', ['зобов’язання', 'слово', 'довіра', 'брехня']],
    [4, 'Архітектор : креслення = композитор : ?', ['партитура', 'оркестр', 'рояль', 'концерт']],
    [4, 'Яке слово зайве?', ['втома', 'радість', 'смуток', 'гнів']],
    [5, 'Ефемерний : тривкий = поверховий : ?', ['ґрунтовний', 'мілкий', 'швидкий', 'легкий']],
    [5, 'Какофонія : гармонія = хаос : ?', ['порядок', 'шум', 'безлад', 'всесвіт']],
    [5, 'Емпіричний : досвід = апріорний : ?', ['розум', 'факт', 'експеримент', 'звичка']],
    [5, 'Яке слово зайве?', ['ретроспектива', 'прогноз', 'передбачення', 'перспектива']],
    [5, 'Ностальгія : минуле = тривога : ?', ['майбутнє', 'страх', 'теперішнє', 'спогад']],
    [5, 'Яке слово зайве?', ['рима', 'метафора', 'епітет', 'гіпербола']],
  ];
  /** used — Set уже показаних номерів; бере найближчий за рівнем невикористаний пункт. */
  function genVerbal(L, used) {
    let best = null;
    VERB.forEach((v, i) => {
      if (used.has(i)) return;
      const d = Math.abs(v[0] - L);
      if (!best || d < best.d || (d === best.d && rnd() < 0.5)) best = { d, i };
    });
    if (!best) {
      used.clear();
      return genVerbal(L, used);
    }
    used.add(best.i);
    const v = VERB[best.i];
    return Object.assign({ q: v[1], id: best.i }, mix(v[2].slice()));
  }

  // ───────────── просторове обертання: поліоміно ─────────────
  const norm = (cs) => {
    const mx = Math.min(...cs.map((c) => c[0])), my = Math.min(...cs.map((c) => c[1]));
    return cs.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  };
  const K = (cs) => norm(cs).map((c) => c.join(',')).join(';');
  const rot = (cs) => cs.map(([x, y]) => [y, -x]);
  const mir = (cs) => cs.map(([x, y]) => [-x, y]);
  const rotN = (cs, n) => {
    let r = cs;
    for (let i = 0; i < n; i++) r = rot(r);
    return norm(r);
  };
  /** Ключ фігури з точністю до повороту (не дзеркала). */
  const canon = (cs) => [0, 1, 2, 3].map((i) => K(rotN(cs, i))).sort()[0];
  const chiral = (cs) => canon(cs) !== canon(mir(cs));
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function connected(cs) {
    const has = new Set(cs.map((c) => c.join(','))), seen = new Set([cs[0].join(',')]), st = [cs[0]];
    while (st.length) {
      const [x, y] = st.pop();
      for (const [dx, dy] of DIRS) {
        const k = x + dx + ',' + (y + dy);
        if (has.has(k) && !seen.has(k)) {
          seen.add(k);
          st.push([x + dx, y + dy]);
        }
      }
    }
    return seen.size === cs.length;
  }
  function polyomino(n) {
    for (;;) {
      const cs = [[0, 0]], has = new Set(['0,0']);
      while (cs.length < n) {
        const [x, y] = cs[R(cs.length)], [dx, dy] = DIRS[R(4)], k = x + dx + ',' + (y + dy);
        if (!has.has(k)) {
          has.add(k);
          cs.push([x + dx, y + dy]);
        }
      }
      // асиметрична: 4 різні повороти, і дзеркало не збігається з жодним
      if (new Set([0, 1, 2, 3].map((i) => K(rotN(cs, i)))).size === 4 && chiral(cs)) return norm(cs);
    }
  }
  /** Схожа фігура: одна клітинка переставлена в інше місце, фігура лишається цілою й асиметричною. */
  function mutate(base, taken) {
    for (let guard = 0; guard < 500; guard++) {
      const c = base.map((p) => [...p]);
      const j = R(c.length), [x, y] = c[R(c.length)], [dx, dy] = DIRS[R(4)];
      if (c.some((p) => p[0] === x + dx && p[1] === y + dy)) continue;
      c.splice(j, 1, [x + dx, y + dy]);
      if (!connected(c) || !chiral(c)) continue;
      const k = canon(c), km = canon(mir(c));
      if (taken.has(k) || taken.has(km)) continue;
      return norm(c);
    }
    return null;
  }
  function genSpatial(L) {
    for (;;) {
      const n = Math.min(4 + L, 9), base = polyomino(n), pairs = L >= 3 ? 3 : 2;
      const shapes = [base], taken = new Set([canon(base), canon(mir(base))]);
      while (shapes.length < pairs) {
        const m = mutate(base, taken);
        if (!m) break;
        shapes.push(m);
        taken.add(canon(m));
        taken.add(canon(mir(m)));
      }
      if (shapes.length < pairs) continue;
      // правильна — поворот основної (не на 0°), далі її дзеркало й пари «фігура + дзеркало» для схожих
      const opts = [rotN(base, 1 + R(3)), rotN(mir(base), R(4))];
      for (const s of shapes.slice(1)) opts.push(rotN(s, R(4)), rotN(mir(s), R(4)));
      return Object.assign({ base }, mix(opts));
    }
  }

  // ───────────── робоча пам’ять і швидкість ─────────────
  function genMemory(L) {
    const g = L <= 2 ? 3 : 4, len = L + 2, seq = [];
    while (seq.length < len) {
      const c = R(g * g);
      if (seq[seq.length - 1] !== c) seq.push(c);
    }
    return { g, seq };
  }
  const SYM = ['◆', '▲', '●', '■', '★', '✚', '◐', '⬢', '▼', '◑', '✦', '⬟'];
  function speedTrial() {
    const t = shuf([...SYM]).slice(0, 2), rest = SYM.filter((s) => !t.includes(s)), has = rnd() < 0.5;
    const row = shuf([...rest]).slice(0, 5);
    if (has) row[R(5)] = t[R(2)];
    return { targets: t, row, has };
  }

  // ───────────── режими й підрахунок ─────────────
  const ORDER = ['mat', 'ser', 'ver', 'spa', 'mem'];
  const MODES = {
    short: { label: 'Швидкий', rounds: 3, spd: 25, minutes: 10 },
    standard: { label: 'Стандарт', rounds: 4, spd: 25, minutes: 15 },
    full: { label: 'Повний', rounds: 8, spd: 50, minutes: 30 },
  };
  function plan(mode) {
    const m = MODES[mode] || MODES.standard, p = [];
    for (let r = 0; r < m.rounds; r++) p.push(...ORDER);
    p.push('spd');
    return p;
  }
  /** Здібність 0–6 з досягнутих рівнів: правильна відповідь на рівні l — l + 0.5, помилка — l − 1.5. */
  function theta(rec) {
    if (!rec.length) return 0;
    return Math.max(0, Math.min(6, rec.reduce((s, r) => s + (r.ok ? r.l + 0.5 : r.l - 1.5), 0) / rec.length));
  }
  /** Швидкість 0–6, приведена до 25 с, щоб довший блок не давав вищого бала. */
  const speedTheta = (right, wrong, sec) => Math.max(0, Math.min(6, ((right - wrong) / 3) * (25 / sec)));
  const iqScore = (th) => {
    const all = Object.values(th), m = all.reduce((a, b) => a + b, 0) / all.length;
    return Math.round(Math.max(60, Math.min(145, 100 + (m - 2.5) * 13)));
  };
  const erf = (x) => {
    const t = 1 / (1 + 0.3275911 * Math.abs(x)),
      y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return x >= 0 ? y : -y;
  };
  const pct = (iq) => 50 * (1 + erf((iq - 100) / 15 / Math.SQRT2));
  const BAND = [[130, 'Дуже високий'], [120, 'Високий'], [110, 'Вище середнього'], [90, 'Середній'], [80, 'Нижче середнього'], [0, 'Низький']];
  const band = (iq) => BAND.find((b) => iq >= b[0])[1];

  const api = {
    useRandom: (f) => (rnd = f || Math.random),
    seeded,
    genMatrix,
    genSeries,
    genVerbal,
    genSpatial,
    genMemory,
    speedTrial,
    cellKey,
    canon,
    mir,
    rotN,
    connected,
    VERB,
    SYM,
    ORDER,
    MODES,
    plan,
    theta,
    speedTheta,
    iqScore,
    pct,
    band,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.IQGen = api;
})(typeof window !== 'undefined' ? window : globalThis);
