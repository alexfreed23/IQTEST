/*
 * Опитувальники та їх підрахунок. Дані окремо від інтерфейсу, щоб їх можна було перевіряти тестами
 * (node --test web/tests). Пороги — з оригінальних публікацій, посилання в полі source.
 *
 * Тут лише структура: ключі, бали, пороги. Усі тексти — у lang/<мова>/tests.js (LAB_LANG.tests),
 * тож підрахунок спільний для всіх мов. Тест, прихований до дозволу правовласника, обгорнуто
 * мітками <id>…</id>: публічна збірка його вирізає (tools/build_pages.mjs).
 */
(function (root) {
  const T = (root.LAB_LANG && root.LAB_LANG.tests) || require('./lang/uk/tests.js');

  const FREQ_2W = [
    { v: 0, t: T.scales.freq2w[0] },
    { v: 1, t: T.scales.freq2w[1] },
    { v: 2, t: T.scales.freq2w[2] },
    { v: 3, t: T.scales.freq2w[3] },
  ];

  const AGREE5 = [
    { v: 1, t: T.scales.agree5[0] },
    { v: 2, t: T.scales.agree5[1] },
    { v: 3, t: T.scales.agree5[2] },
    { v: 4, t: T.scales.agree5[3] },
    { v: 5, t: T.scales.agree5[4] },
  ];

  // IPIP Big-Five Factor Markers (50), порядок і ключі оригіналу. key: риса, sign: +1 пряме, -1 зворотне.
  const IPIP50 = [
    { t: T.ipip50.items[0], key: 'E', sign: 1 },
    { t: T.ipip50.items[1], key: 'A', sign: -1 },
    { t: T.ipip50.items[2], key: 'C', sign: 1 },
    { t: T.ipip50.items[3], key: 'N', sign: 1 },
    { t: T.ipip50.items[4], key: 'O', sign: 1 },
    { t: T.ipip50.items[5], key: 'E', sign: -1 },
    { t: T.ipip50.items[6], key: 'A', sign: 1 },
    { t: T.ipip50.items[7], key: 'C', sign: -1 },
    { t: T.ipip50.items[8], key: 'N', sign: -1 },
    { t: T.ipip50.items[9], key: 'O', sign: -1 },
    { t: T.ipip50.items[10], key: 'E', sign: 1 },
    { t: T.ipip50.items[11], key: 'A', sign: -1, hint: T.ipip50.hints[11] },
    { t: T.ipip50.items[12], key: 'C', sign: 1 },
    { t: T.ipip50.items[13], key: 'N', sign: 1 },
    { t: T.ipip50.items[14], key: 'O', sign: 1 },
    { t: T.ipip50.items[15], key: 'E', sign: -1, hint: T.ipip50.hints[15] },
    { t: T.ipip50.items[16], key: 'A', sign: 1 },
    { t: T.ipip50.items[17], key: 'C', sign: -1 },
    { t: T.ipip50.items[18], key: 'N', sign: -1 },
    { t: T.ipip50.items[19], key: 'O', sign: -1, hint: T.ipip50.hints[19] },
    { t: T.ipip50.items[20], key: 'E', sign: 1 },
    { t: T.ipip50.items[21], key: 'A', sign: -1 },
    { t: T.ipip50.items[22], key: 'C', sign: 1 },
    { t: T.ipip50.items[23], key: 'N', sign: 1 },
    { t: T.ipip50.items[24], key: 'O', sign: 1 },
    { t: T.ipip50.items[25], key: 'E', sign: -1 },
    { t: T.ipip50.items[26], key: 'A', sign: 1 },
    { t: T.ipip50.items[27], key: 'C', sign: -1 },
    { t: T.ipip50.items[28], key: 'N', sign: 1 },
    { t: T.ipip50.items[29], key: 'O', sign: -1 },
    { t: T.ipip50.items[30], key: 'E', sign: 1 },
    { t: T.ipip50.items[31], key: 'A', sign: -1 },
    { t: T.ipip50.items[32], key: 'C', sign: 1 },
    { t: T.ipip50.items[33], key: 'N', sign: 1 },
    { t: T.ipip50.items[34], key: 'O', sign: 1 },
    { t: T.ipip50.items[35], key: 'E', sign: -1 },
    { t: T.ipip50.items[36], key: 'A', sign: 1 },
    { t: T.ipip50.items[37], key: 'C', sign: -1 },
    { t: T.ipip50.items[38], key: 'N', sign: 1 },
    { t: T.ipip50.items[39], key: 'O', sign: 1 },
    { t: T.ipip50.items[40], key: 'E', sign: 1 },
    { t: T.ipip50.items[41], key: 'A', sign: 1 },
    { t: T.ipip50.items[42], key: 'C', sign: 1 },
    { t: T.ipip50.items[43], key: 'N', sign: 1 },
    { t: T.ipip50.items[44], key: 'O', sign: 1 },
    { t: T.ipip50.items[45], key: 'E', sign: -1 },
    { t: T.ipip50.items[46], key: 'A', sign: 1 },
    { t: T.ipip50.items[47], key: 'C', sign: 1 },
    { t: T.ipip50.items[48], key: 'N', sign: 1 },
    { t: T.ipip50.items[49], key: 'O', sign: 1 },
  ];

  // Mini-IPIP (Donnellan et al., 2006): 20 пунктів — підмножина IPIP-50 у порядку оригіналу.
  const MINI20 = [0, 16, 22, 38, 14, 5, 21, 27, 8, 19, 30, 41, 32, 28, 9, 15, 31, 17, 18, 29].map((i) => IPIP50[i]);

  // IPIP-NEO-120 (Johnson, 2014): 120 пунктів, порядок оригіналу. Пункт i: риса — [N,E,O,A,C][i % 5],
  // аспект — floor((i % 30) / 5) + 1 (N1, E1, O1, A1, C1, N2, …). Знаки: + пряме, - зворотне.
  const NEO120_SIGNS = [
    '++++++++-+++++++++-++++-+++++-',
    '++++++++--+++++++--+-+--+++++-',
    '+-++++----++---++----+---++---',
    '+-+-+----------------+----+---',
  ].join('');
  const NEO120 = T.neo120.items.map((t, i) => {
    const key = 'NEOAC'[i % 5];
    const it = { t, key, f: key + (Math.floor((i % 30) / 5) + 1), sign: NEO120_SIGNS[i] === '+' ? 1 : -1 };
    if (T.neo120.hints[i]) it.hint = T.neo120.hints[i];
    return it;
  });

  // Аспекти IPIP-NEO (Johnson, 2014). Для N — високий бал означає більше вираженості (тривоги, гніву…).
  const FACETS = T.facets;

  const TRAITS = Object.fromEntries(['E', 'A', 'C', 'S', 'O'].map((k) => [k, T.traits[k]])); // порядок показу

  /**
   * Бали рис за однією шкалою 10–50 (середня відповідь × 10) для будь-якої довжини тесту:
   * у IPIP-50 це збігається із сумою 10 пунктів. Емоційна стабільність S — зворотний нейротизм.
   * field: 'key' — риси, 'f' — аспекти.
   */
  function traitScores(items, ans, field = 'key') {
    const sum = {}, n = {};
    items.forEach((it, i) => {
      const k = it[field];
      sum[k] = (sum[k] || 0) + (it.sign > 0 ? ans[i] : 6 - ans[i]);
      n[k] = (n[k] || 0) + 1;
    });
    const t = {};
    for (const k of Object.keys(sum)) t[k] = Math.round((sum[k] / n[k]) * 10);
    if (field === 'key' && 'N' in t) {
      t.S = 60 - t.N;
      delete t.N;
    }
    return t;
  }

  const levelOf = (v) => (v <= 22 ? 'lo' : v >= 38 ? 'hi' : 'mid');

  function traitLine(k, v) {
    const level = levelOf(v);
    const d = TRAITS[k];
    return {
      key: k,
      name: d.n,
      value: v,
      min: 10,
      max: 50,
      level,
      text: level === 'mid' ? T.traitMid(d.lo.split(',')[0], d.hi.split(',')[0]) : level === 'hi' ? d.hi : d.lo,
    };
  }

  const FACET_LVL = T.facetLevels;
  const DOMAIN_OF_FACET = { N: 'S', E: 'E', O: 'O', A: 'A', C: 'C' };

  /** Результат Великої п’ятірки для будь-якої версії (20 / 50 / 120 пунктів). */
  function bigFiveResult(items, ans, withFacets) {
    const t = traitScores(items, ans);
    const lines = Object.keys(TRAITS).map((k) => traitLine(k, t[k]));
    const strong = lines.filter((l) => l.level !== 'mid');
    const label = strong.length
      ? strong.map((l) => T.traitPhrase(l.name, l.level === 'hi')).join(', ')
      : T.traitsBalanced;
    const tm = temperament(t.E, t.S);
    const r = {
      value: null,
      badge: T.traitsBadge,
      label: label[0].toUpperCase() + label.slice(1),
      level: 'info',
      text: T.temperamentLine(tm),
      lines,
      flags: [],
      circle: { E: t.E, S: t.S },
      share: { big: tm.name, lines: lines.map((l) => [l.name, l.value, l.min, l.max]) },
      next: ['temperament'],
    };
    if (withFacets) {
      const f = traitScores(items, ans, 'f');
      r.groups = Object.keys(TRAITS).map((k) => {
        const dom = Object.keys(DOMAIN_OF_FACET).find((d) => DOMAIN_OF_FACET[d] === k);
        return {
          name: T.facetGroup(TRAITS[k].n, k === 'S'),
          lines: [1, 2, 3, 4, 5, 6].map((j) => {
            const key = dom + j;
            return { key, name: FACETS[key], value: f[key], min: 10, max: 50, text: FACET_LVL[levelOf(f[key])] };
          }),
        };
      });
    }
    return r;
  }

  const TEMPERAMENTS = T.temperaments;

  /** Темперамент за Айзенком: екстраверсія × стабільність (обидві 10–50, середина 30). */
  function temperament(E, S) {
    const k = E >= 30 ? (S >= 30 ? 'sanguine' : 'choleric') : S >= 30 ? 'phlegmatic' : 'melancholic';
    const tm = Object.assign({ key: k }, TEMPERAMENTS[k]);
    if (Math.abs(E - 30) <= 3 && Math.abs(S - 30) <= 3) {
      Object.assign(tm, T.temperamentMixed(TEMPERAMENTS[k]));
    }
    return tm;
  }

  const sum = (a) => a.reduce((s, x) => s + x, 0);
  const band = (bands, x) => bands.find((b) => x >= b.min && x <= b.max);

  // Copenhagen Burnout Inventory (Kristensen et al., 2005): відповіді 100 / 75 / 50 / 25 / 0,
  // бал шкали — середнє її пунктів (0–100). Частина пунктів — про частоту, частина — про ступінь.
  const CBI_FREQ = [
    { v: 100, t: T.scales.cbiFreq[0] },
    { v: 75, t: T.scales.cbiFreq[1] },
    { v: 50, t: T.scales.cbiFreq[2] },
    { v: 25, t: T.scales.cbiFreq[3] },
    { v: 0, t: T.scales.cbiFreq[4] },
  ];
  const CBI_DEG = [
    { v: 100, t: T.scales.cbiDegree[0] },
    { v: 75, t: T.scales.cbiDegree[1] },
    { v: 50, t: T.scales.cbiDegree[2] },
    { v: 25, t: T.scales.cbiDegree[3] },
    { v: 0, t: T.scales.cbiDegree[4] },
  ];
  const CBI_PERSONAL = [
    T.cbi.personal[0],
    T.cbi.personal[1],
    T.cbi.personal[2],
    T.cbi.personal[3],
    T.cbi.personal[4],
    T.cbi.personal[5],
  ].map((t) => ({ t, s: 'personal' }));
  const CBI_WORK = [
    { t: T.cbi.work[0], options: CBI_DEG },
    { t: T.cbi.work[1], options: CBI_DEG },
    { t: T.cbi.work[2], options: CBI_DEG },
    { t: T.cbi.work[3] },
    { t: T.cbi.work[4] },
    { t: T.cbi.work[5] },
    { t: T.cbi.work[6], sign: -1 },
  ].map((it) => Object.assign({ s: 'work', hint: T.cbi.workHint }, it));
  const CBI_CLIENT = [
    { t: T.cbi.client[0], options: CBI_DEG },
    { t: T.cbi.client[1], options: CBI_DEG },
    { t: T.cbi.client[2], options: CBI_DEG },
    { t: T.cbi.client[3], options: CBI_DEG },
    { t: T.cbi.client[4] },
    { t: T.cbi.client[5] },
  ].map((it) => Object.assign({ s: 'client' }, it));
  const CBI_SOURCE = T.cbi.source;
  const CBI_SCALES = T.cbiScales;

  function cbiResult(items, ans) {
    const by = {};
    items.forEach((it, i) => (by[it.s] = by[it.s] || []).push(it.sign < 0 ? 100 - ans[i] : ans[i]));
    const lvl = (v) => (v >= 75 ? 'warn' : v >= 50 ? 'mild' : 'ok');
    const lines = Object.keys(by).map((s) => {
      const v = Math.round(by[s].reduce((a, b) => a + b, 0) / by[s].length);
      return { key: s, name: CBI_SCALES[s], value: v, min: 0, max: 100, level: lvl(v), text: T.cbiLevels[lvl(v)] };
    });
    const worst = lines.reduce((a, b) => (b.value > a.value ? b : a));
    const level = lvl(worst.value);
    return {
      value: worst.value,
      max: 100,
      label: T.cbiLabels[level],
      level,
      text: T.cbiTexts(worst.name)[level],
      lines,
      flags: [],
      next: level === 'warn' ? ['phq9', 'pss'] : level === 'mild' ? ['pss'] : [],
    };
  }

  const INSTRUMENTS = {
    // ───────────── Особистість ─────────────
    bigfive: {
      id: 'bigfive',
      group: 'personality',
      title: T.bigfive.title,
      short: T.bigfive.short,
      minutes: 8,
      adult: false,
      clinical: false,
      period: null,
      prompt: T.bigfive.prompt,
      options: AGREE5,
      items: IPIP50,
      traits: TRAITS,
      source: T.bigfive.source,
      family: 'bigfive',
      variant: T.bigfive.variant,
      share: true,
      score(ans) {
        return bigFiveResult(this.items, ans, false);
      },
    },

    bigfive20: {
      id: 'bigfive20',
      group: 'personality',
      title: T.bigfive20.title,
      short: T.bigfive20.short,
      minutes: 3,
      adult: false,
      clinical: false,
      period: null,
      prompt: T.bigfive.prompt,
      options: AGREE5,
      items: MINI20,
      source: T.bigfive20.source,
      family: 'bigfive',
      variant: T.bigfive20.variant,
      share: true,
      score(ans) {
        return bigFiveResult(this.items, ans, false);
      },
    },

    bigfive120: {
      id: 'bigfive120',
      group: 'personality',
      title: T.bigfive120.title,
      short: T.bigfive120.short,
      minutes: 20,
      adult: false,
      clinical: false,
      period: null,
      prompt: T.bigfive.prompt,
      options: AGREE5,
      items: NEO120,
      source: T.bigfive120.source,
      family: 'bigfive',
      variant: T.bigfive120.variant,
      share: true,
      score(ans) {
        return bigFiveResult(this.items, ans, true);
      },
    },

    temperament: {
      id: 'temperament',
      group: 'personality',
      title: T.temperament.title,
      short: T.temperament.short,
      minutes: 3,
      adult: false,
      clinical: false,
      period: null,
      prompt: T.bigfive.prompt,
      options: AGREE5,
      items: IPIP50.filter((it) => it.key === 'E' || it.key === 'N'),
      source: T.temperament.source,
      score(ans) {
        const t = traitScores(this.items, ans);
        const tm = temperament(t.E, t.S);
        return {
          value: null,
          badge: tm.name,
          label: tm.name,
          level: 'info',
          text: tm.text,
          lines: [traitLine('E', t.E), traitLine('S', t.S)],
          flags: [],
          circle: { E: t.E, S: t.S },
          share: { big: tm.name, lines: [[TRAITS.E.n, t.E, 10, 50], [TRAITS.S.n, t.S, 10, 50]] },
          next: ['bigfive'],
        };
      },
      share: true,
    },

    // ───────────── Самооцінка й життя ─────────────
    swls: {
      id: 'swls',
      group: 'self',
      title: T.swls.title,
      short: T.swls.short,
      minutes: 1,
      adult: false,
      clinical: false,
      period: null,
      prompt: T.swls.prompt,
      options: [
        { v: 1, t: T.swls.options[0] },
        { v: 2, t: T.swls.options[1] },
        { v: 3, t: T.swls.options[2] },
        { v: 4, t: T.swls.options[3] },
        { v: 5, t: T.swls.options[4] },
        { v: 6, t: T.swls.options[5] },
        { v: 7, t: T.swls.options[6] },
      ],
      items: [
        { t: T.swls.items[0] },
        { t: T.swls.items[1] },
        { t: T.swls.items[2] },
        { t: T.swls.items[3] },
        { t: T.swls.items[4] },
      ],
      source: T.swls.source,
      score(ans) {
        const v = sum(ans);
        const b = band(
          [
            { min: 31, max: 35, level: 'ok', label: T.swls.bands[0].label, text: T.swls.bands[0].text },
            { min: 26, max: 30, level: 'ok', label: T.swls.bands[1].label, text: T.swls.bands[1].text },
            { min: 21, max: 25, level: 'ok', label: T.swls.bands[2].label, text: T.swls.bands[2].text },
            { min: 20, max: 20, level: 'mild', label: T.swls.bands[3].label, text: T.swls.bands[3].text },
            { min: 15, max: 19, level: 'mild', label: T.swls.bands[4].label, text: T.swls.bands[4].text },
            { min: 10, max: 14, level: 'warn', label: T.swls.bands[5].label, text: T.swls.bands[5].text },
            { min: 5, max: 9, level: 'warn', label: T.swls.bands[6].label, text: T.swls.bands[6].text },
          ],
          v
        );
        return { value: v, max: 35, label: b.label, level: b.level, text: b.text, lines: [], flags: [], next: v <= 19 ? ['who5', 'phq9'] : ['rses'] };
      },
    },

    rses: {
      id: 'rses',
      group: 'self',
      title: T.rses.title,
      short: T.rses.short,
      minutes: 2,
      adult: false,
      clinical: false,
      period: null,
      prompt: T.rses.prompt,
      options: [
        { v: 3, t: T.rses.options[0] },
        { v: 2, t: T.rses.options[1] },
        { v: 1, t: T.rses.options[2] },
        { v: 0, t: T.rses.options[3] },
      ],
      items: [
        { t: T.rses.items[0], sign: 1 },
        { t: T.rses.items[1], sign: -1 },
        { t: T.rses.items[2], sign: 1 },
        { t: T.rses.items[3], sign: 1 },
        { t: T.rses.items[4], sign: -1 },
        { t: T.rses.items[5], sign: -1, hint: T.rses.hints[5] },
        { t: T.rses.items[6], sign: 1 },
        { t: T.rses.items[7], sign: -1 },
        { t: T.rses.items[8], sign: -1 },
        { t: T.rses.items[9], sign: 1 },
      ],
      source: T.rses.source,
      score(ans) {
        const v = sum(ans.map((a, i) => (this.items[i].sign > 0 ? a : 3 - a)));
        let level, label, text;
        if (v < 15) {
          level = 'warn';
          label = T.rses.results.low.label;
          text = T.rses.results.low.text;
        } else if (v <= 25) {
          level = 'ok';
          label = T.rses.results.mid.label;
          text = T.rses.results.mid.text;
        } else {
          level = 'ok';
          label = T.rses.results.high.label;
          text = T.rses.results.high.text;
        }
        return { value: v, max: 30, label, level, text, lines: [], flags: [], next: v < 15 ? ['who5', 'phq9'] : ['swls'] };
      },
    },

    // ───────────── Емоційний стан ─────────────
    checkup: {
      id: 'checkup',
      group: 'mood',
      title: T.checkup.title,
      short: T.checkup.short,
      minutes: 6,
      adult: true,
      clinical: true,
      period: T.checkup.period,
      battery: ['who5', 'gad7', 'phq9'],
      source: T.checkup.source,
      score(ans) {
        const parts = [];
        let k = 0;
        for (const id of this.battery) {
          const p = INSTRUMENTS[id];
          parts.push(Object.assign({ test: id }, p.score(ans.slice(k, k + p.items.length))));
          k += p.items.length;
        }
        const ORDER = ['ok', 'mild', 'warn', 'alert'];
        const level = parts.reduce((w, r) => (ORDER.indexOf(r.level) > ORDER.indexOf(w) ? r.level : w), 'ok');
        const flags = [...new Set(parts.flatMap((r) => r.flags))];
        const LABEL = {
          ok: T.checkup.labels.ok,
          mild: T.checkup.labels.mild,
          warn: T.checkup.labels.warn,
          alert: T.checkup.labels.alert,
        };
        const TEXT = {
          ok: T.checkup.texts.ok,
          mild: T.checkup.texts.mild,
          warn: T.checkup.texts.warn,
          alert: T.checkup.texts.alert,
        };
        return {
          value: null,
          badge: T.checkup.badge,
          label: LABEL[level],
          level,
          text: TEXT[level],
          lines: parts.map((r) => ({ key: r.test, name: INSTRUMENTS[r.test].title, value: r.value, min: 0, max: r.max, text: r.label, level: r.level })),
          parts,
          flags,
        };
      },
    },

    who5: {
      id: 'who5',
      group: 'mood',
      title: T.who5.title,
      short: T.who5.short,
      minutes: 1,
      adult: false,
      clinical: false,
      period: T.who5.period,
      prompt: T.who5.prompt,
      options: [
        { v: 5, t: T.who5.options[0] },
        { v: 4, t: T.who5.options[1] },
        { v: 3, t: T.who5.options[2] },
        { v: 2, t: T.who5.options[3] },
        { v: 1, t: T.who5.options[4] },
        { v: 0, t: T.who5.options[5] },
      ],
      items: [
        { t: T.who5.items[0] },
        { t: T.who5.items[1] },
        { t: T.who5.items[2] },
        { t: T.who5.items[3] },
        { t: T.who5.items[4] },
      ],
      source: T.who5.source,
      score(ans) {
        const pct = sum(ans) * 4;
        let level, label, text;
        if (pct <= 28) {
          level = 'alert';
          label = T.who5.results.alert.label;
          text = T.who5.results.alert.text;
        } else if (pct <= 50) {
          level = 'warn';
          label = T.who5.results.warn.label;
          text = T.who5.results.warn.text;
        } else {
          level = 'ok';
          label = T.who5.results.ok.label;
          text = T.who5.results.ok.text;
        }
        return { value: pct, max: 100, unit: '%', label, level, text, lines: [], flags: [], next: pct <= 50 ? ['phq9'] : [] };
      },
    },

    gad7: {
      id: 'gad7',
      group: 'mood',
      title: T.gad7.title,
      short: T.gad7.short,
      minutes: 2,
      adult: true,
      clinical: true,
      period: T.gad7.period,
      prompt: T.gad7.prompt,
      options: FREQ_2W,
      items: [
        { t: T.gad7.items[0] },
        { t: T.gad7.items[1], hint: T.gad7.hints[1] },
        { t: T.gad7.items[2] },
        { t: T.gad7.items[3] },
        { t: T.gad7.items[4] },
        { t: T.gad7.items[5] },
        { t: T.gad7.items[6] },
      ],
      bands: [
        { min: 0, max: 4, level: 'ok', label: T.gad7.bands[0].label, text: T.gad7.bands[0].text },
        { min: 5, max: 9, level: 'mild', label: T.gad7.bands[1].label, text: T.gad7.bands[1].text },
        { min: 10, max: 14, level: 'warn', label: T.gad7.bands[2].label, text: T.gad7.bands[2].text },
        { min: 15, max: 21, level: 'alert', label: T.gad7.bands[3].label, text: T.gad7.bands[3].text },
      ],
      source: T.gad7.source,
      score(ans) {
        const v = sum(ans);
        const b = band(this.bands, v);
        return { value: v, max: 21, label: b.label, level: b.level, text: b.text, lines: [], flags: [] };
      },
    },

    phq9: {
      id: 'phq9',
      group: 'mood',
      title: T.phq9.title,
      short: T.phq9.short,
      minutes: 3,
      adult: true,
      clinical: true,
      period: T.phq9.period,
      prompt: T.phq9.prompt,
      options: FREQ_2W,
      items: [
        { t: T.phq9.items[0], hint: T.phq9.hints[0] },
        { t: T.phq9.items[1] },
        { t: T.phq9.items[2] },
        { t: T.phq9.items[3] },
        { t: T.phq9.items[4] },
        { t: T.phq9.items[5] },
        { t: T.phq9.items[6] },
        { t: T.phq9.items[7], hint: T.phq9.hints[7] },
        { t: T.phq9.items[8], safety: true },
      ],
      bands: [
        { min: 0, max: 4, level: 'ok', label: T.phq9.bands[0].label, text: T.phq9.bands[0].text },
        { min: 5, max: 9, level: 'mild', label: T.phq9.bands[1].label, text: T.phq9.bands[1].text },
        { min: 10, max: 14, level: 'warn', label: T.phq9.bands[2].label, text: T.phq9.bands[2].text },
        { min: 15, max: 19, level: 'alert', label: T.phq9.bands[3].label, text: T.phq9.bands[3].text },
        { min: 20, max: 27, level: 'alert', label: T.phq9.bands[4].label, text: T.phq9.bands[4].text },
      ],
      source: T.phq9.source,
      score(ans) {
        const v = sum(ans);
        const b = band(this.bands, v);
        const flags = ans[8] > 0 ? ['safety'] : [];
        return { value: v, max: 27, label: b.label, level: flags.length ? 'alert' : b.level, text: b.text, lines: [], flags };
      },
    },

    pcl5: {
      id: 'pcl5',
      group: 'mood',
      title: T.pcl5.title,
      short: T.pcl5.short,
      minutes: 5,
      adult: true,
      clinical: true,
      period: T.pcl5.period,
      intro: T.pcl5.intro,
      prompt: T.pcl5.prompt,
      options: [
        { v: 0, t: T.pcl5.options[0] },
        { v: 1, t: T.pcl5.options[1] },
        { v: 2, t: T.pcl5.options[2] },
        { v: 3, t: T.pcl5.options[3] },
        { v: 4, t: T.pcl5.options[4] },
      ],
      items: [
        { t: T.pcl5.items[0], c: 'B' },
        { t: T.pcl5.items[1], c: 'B' },
        { t: T.pcl5.items[2], c: 'B' },
        { t: T.pcl5.items[3], c: 'B' },
        { t: T.pcl5.items[4], c: 'B' },
        { t: T.pcl5.items[5], c: 'C' },
        { t: T.pcl5.items[6], c: 'C' },
        { t: T.pcl5.items[7], c: 'D' },
        { t: T.pcl5.items[8], c: 'D' },
        { t: T.pcl5.items[9], c: 'D' },
        { t: T.pcl5.items[10], c: 'D' },
        { t: T.pcl5.items[11], c: 'D' },
        { t: T.pcl5.items[12], c: 'D' },
        { t: T.pcl5.items[13], c: 'D' },
        { t: T.pcl5.items[14], c: 'E' },
        { t: T.pcl5.items[15], c: 'E' },
        { t: T.pcl5.items[16], c: 'E' },
        { t: T.pcl5.items[17], c: 'E', hint: T.pcl5.hints[17] },
        { t: T.pcl5.items[18], c: 'E' },
        { t: T.pcl5.items[19], c: 'E' },
      ],
      source: T.pcl5.source,
      score(ans) {
        const v = sum(ans);
        const CL = {
          B: { need: 1 },
          C: { need: 1 },
          D: { need: 2 },
          E: { need: 2 },
        };
        const lines = Object.keys(CL).map((c) => {
          const idx = this.items.map((it, i) => (it.c === c ? i : -1)).filter((i) => i >= 0);
          const val = sum(idx.map((i) => ans[i]));
          const sym = idx.filter((i) => ans[i] >= 2).length;
          return { key: c, name: T.pcl5.clusters[c], value: val, min: 0, max: idx.length * 4, text: T.pcl5.symptoms(sym, idx.length), sym, need: CL[c].need };
        });
        const pattern = lines.every((l) => l.sym >= l.need);
        let level, label, text;
        if (v >= 33) {
          level = 'alert';
          label = T.pcl5.results.alert.label;
          text = T.pcl5.results.alert.text;
        } else if (v >= 31) {
          level = 'warn';
          label = T.pcl5.results.warn.label;
          text = T.pcl5.results.warn.text;
        } else if (v >= 15 || pattern) {
          level = 'mild';
          label = T.pcl5.results.mild.label;
          text = T.pcl5.results.mild.text;
        } else {
          level = 'ok';
          label = T.pcl5.results.ok.label;
          text = T.pcl5.results.ok.text;
        }
        if (pattern && v < 33) text += T.pcl5.pattern;
        return { value: v, max: 80, label, level, text, lines: lines.map(({ sym, need, ...l }) => l), flags: level === 'ok' ? [] : ['support'] };
      },
    },

    pss: {
      id: 'pss',
      group: 'mood',
      title: T.pss.title,
      short: T.pss.short,
      minutes: 2,
      adult: false,
      clinical: false,
      period: T.pss.period,
      prompt: T.pss.prompt,
      options: [
        { v: 0, t: T.pss.options[0] },
        { v: 1, t: T.pss.options[1] },
        { v: 2, t: T.pss.options[2] },
        { v: 3, t: T.pss.options[3] },
        { v: 4, t: T.pss.options[4] },
      ],
      items: [
        { t: T.pss.items[0], sign: 1 },
        { t: T.pss.items[1], sign: 1 },
        { t: T.pss.items[2], sign: 1 },
        { t: T.pss.items[3], sign: -1 },
        { t: T.pss.items[4], sign: -1 },
        { t: T.pss.items[5], sign: 1 },
        { t: T.pss.items[6], sign: -1 },
        { t: T.pss.items[7], sign: -1 },
        { t: T.pss.items[8], sign: 1 },
        { t: T.pss.items[9], sign: 1 },
      ],
      source: T.pss.source,
      score(ans) {
        const v = sum(ans.map((a, i) => (this.items[i].sign > 0 ? a : 4 - a)));
        let level, label, text;
        if (v <= 13) {
          level = 'ok';
          label = T.pss.results.ok.label;
          text = T.pss.results.ok.text;
        } else if (v <= 26) {
          level = 'mild';
          label = T.pss.results.mild.label;
          text = T.pss.results.mild.text;
        } else {
          level = 'warn';
          label = T.pss.results.warn.label;
          text = T.pss.results.warn.text;
        }
        return { value: v, max: 40, label, level, text, lines: [], flags: [], next: v > 13 ? ['gad7', 'cbi'] : [] };
      },
    },

    cbi: {
      id: 'cbi',
      group: 'mood',
      title: T.cbi.title,
      short: T.cbi.short,
      minutes: 3,
      adult: false,
      clinical: false,
      period: null,
      prompt: T.cbi.prompt,
      options: CBI_FREQ,
      items: CBI_PERSONAL.concat(CBI_WORK),
      source: CBI_SOURCE,
      family: 'cbi',
      variant: T.cbi.variant,
      score(ans) {
        return cbiResult(this.items, ans);
      },
    },

    cbi19: {
      id: 'cbi19',
      group: 'mood',
      title: T.cbi19.title,
      short: T.cbi19.short,
      minutes: 4,
      adult: false,
      clinical: false,
      period: null,
      prompt: T.cbi.prompt,
      options: CBI_FREQ,
      items: CBI_PERSONAL.concat(CBI_WORK, CBI_CLIENT),
      source: CBI_SOURCE,
      family: 'cbi',
      variant: T.cbi19.variant,
      score(ans) {
        return cbiResult(this.items, ans);
      },
    },

    // ───────────── Увага й нав’язливості ─────────────
    asrs: {
      id: 'asrs',
      group: 'attention',
      title: T.asrs.title,
      short: T.asrs.short,
      minutes: 5,
      adult: true,
      clinical: true,
      period: T.asrs.period,
      prompt: T.asrs.prompt,
      options: [
        { v: 0, t: T.asrs.options[0] },
        { v: 1, t: T.asrs.options[1] },
        { v: 2, t: T.asrs.options[2] },
        { v: 3, t: T.asrs.options[3] },
        { v: 4, t: T.asrs.options[4] },
      ],
      // part: A — скринер (визначає результат), B — додаткові симптоми; d: i — неуважність, h — гіперактивність/імпульсивність
      // cut: з якої відповіді пункт «значущий» (затемнена зона бланка ВООЗ)
      items: [
        { t: T.asrs.items[0], cut: 2, part: 'A', d: 'i' },
        { t: T.asrs.items[1], cut: 2, part: 'A', d: 'i' },
        { t: T.asrs.items[2], cut: 2, part: 'A', d: 'i' },
        { t: T.asrs.items[3], cut: 3, part: 'A', d: 'i' },
        { t: T.asrs.items[4], cut: 3, part: 'A', d: 'h' },
        { t: T.asrs.items[5], cut: 3, part: 'A', d: 'h' },
        { t: T.asrs.items[6], cut: 3, part: 'B', d: 'i' },
        { t: T.asrs.items[7], cut: 3, part: 'B', d: 'i' },
        { t: T.asrs.items[8], cut: 2, part: 'B', d: 'i' },
        { t: T.asrs.items[9], cut: 3, part: 'B', d: 'i' },
        { t: T.asrs.items[10], cut: 3, part: 'B', d: 'i' },
        { t: T.asrs.items[11], cut: 2, part: 'B', d: 'h' },
        { t: T.asrs.items[12], cut: 3, part: 'B', d: 'h' },
        { t: T.asrs.items[13], cut: 3, part: 'B', d: 'h' },
        { t: T.asrs.items[14], cut: 3, part: 'B', d: 'h' },
        { t: T.asrs.items[15], cut: 2, part: 'B', d: 'h' },
        { t: T.asrs.items[16], cut: 3, part: 'B', d: 'h', hint: T.asrs.hints[16] },
        { t: T.asrs.items[17], cut: 2, part: 'B', d: 'h' },
      ],
      source: T.asrs.source,
      score(ans) {
        const hit = (it, i) => ans[i] >= it.cut;
        const hits = this.items.reduce((n, it, i) => n + (it.part === 'A' && hit(it, i) ? 1 : 0), 0);
        const dom = { i: 0, h: 0 };
        this.items.forEach((it, i) => hit(it, i) && dom[it.d]++);
        const pos = hits >= 4;
        return {
          value: hits,
          max: 6,
          unit: T.asrs.unit,
          label: pos ? T.asrs.results.pos.label : T.asrs.results.neg.label,
          level: pos ? 'warn' : 'ok',
          text: pos
            ? T.asrs.results.pos.text
            : T.asrs.results.neg.text,
          lines: [
            { key: 'i', name: T.asrs.lines.i, value: dom.i, min: 0, max: 9, text: T.asrs.linesNote },
            { key: 'h', name: T.asrs.lines.h, value: dom.h, min: 0, max: 9 },
          ],
          flags: [],
        };
      },
    },

    aq10: {
      id: 'aq10',
      group: 'attention',
      title: T.aq10.title,
      short: T.aq10.short,
      minutes: 2,
      adult: true,
      clinical: true,
      period: null,
      prompt: T.aq10.prompt,
      options: [
        { v: 0, t: T.aq10.options[0] },
        { v: 1, t: T.aq10.options[1] },
        { v: 2, t: T.aq10.options[2] },
        { v: 3, t: T.aq10.options[3] },
      ],
      // key: A — бал за згоду, D — за незгоду (ключ оригіналу)
      items: [
        { t: T.aq10.items[0], key: 'A' },
        { t: T.aq10.items[1], key: 'D' },
        { t: T.aq10.items[2], key: 'D' },
        { t: T.aq10.items[3], key: 'D' },
        { t: T.aq10.items[4], key: 'D', hint: T.aq10.hints[4] },
        { t: T.aq10.items[5], key: 'D' },
        { t: T.aq10.items[6], key: 'A' },
        { t: T.aq10.items[7], key: 'A' },
        { t: T.aq10.items[8], key: 'D' },
        { t: T.aq10.items[9], key: 'A' },
      ],
      source: T.aq10.source,
      score(ans) {
        const v = ans.filter((a, i) => (this.items[i].key === 'A' ? a <= 1 : a >= 2)).length;
        const pos = v >= 6;
        return {
          value: v,
          max: 10,
          label: pos ? T.aq10.results.pos.label : T.aq10.results.neg.label,
          level: pos ? 'warn' : 'ok',
          text: pos
            ? T.aq10.results.pos.text
            : T.aq10.results.neg.text,
          lines: [],
          flags: [],
          next: pos ? ['asrs'] : [],
        };
      },
    },

    /*<ocir>*/
    ocir: {
      id: 'ocir',
      group: 'attention',
      title: T.ocir.title,
      short: T.ocir.short,
      minutes: 4,
      adult: true,
      clinical: true,
      period: T.ocir.period,
      license: T.ocir.license,
      prompt: T.ocir.prompt,
      options: [
        { v: 0, t: T.ocir.options[0] },
        { v: 1, t: T.ocir.options[1] },
        { v: 2, t: T.ocir.options[2] },
        { v: 3, t: T.ocir.options[3] },
        { v: 4, t: T.ocir.options[4] },
      ],
      items: [
        { t: T.ocir.items[0], key: 'hoard' },
        { t: T.ocir.items[1], key: 'check' },
        { t: T.ocir.items[2], key: 'order' },
        { t: T.ocir.items[3], key: 'neutral', hint: T.ocir.hints[3] },
        { t: T.ocir.items[4], key: 'wash' },
        { t: T.ocir.items[5], key: 'obsess' },
        { t: T.ocir.items[6], key: 'hoard' },
        { t: T.ocir.items[7], key: 'check' },
        { t: T.ocir.items[8], key: 'order' },
        { t: T.ocir.items[9], key: 'neutral' },
        { t: T.ocir.items[10], key: 'wash' },
        { t: T.ocir.items[11], key: 'obsess' },
        { t: T.ocir.items[12], key: 'hoard' },
        { t: T.ocir.items[13], key: 'check' },
        { t: T.ocir.items[14], key: 'order' },
        { t: T.ocir.items[15], key: 'neutral', hint: T.ocir.hints[15] },
        { t: T.ocir.items[16], key: 'wash' },
        { t: T.ocir.items[17], key: 'obsess' },
      ],
      subscales: T.ocir.subscales,
      source: T.ocir.source,
      score(ans) {
        const v = sum(ans);
        const sub = {};
        this.items.forEach((it, i) => (sub[it.key] = (sub[it.key] || 0) + ans[i]));
        const lines = Object.keys(this.subscales).map((k) => ({
          key: k,
          name: this.subscales[k],
          value: sub[k],
          min: 0,
          max: 12,
          level: sub[k] >= 6 ? 'hi' : sub[k] >= 3 ? 'mid' : 'lo',
        }));
        const pos = v >= 21;
        return {
          value: v,
          max: 72,
          label: pos ? T.ocir.results.pos.label : T.ocir.results.neg.label,
          level: pos ? 'warn' : 'ok',
          text: pos
            ? T.ocir.results.pos.text
            : T.ocir.results.neg.text,
          lines,
          flags: [],
        };
      },
    },
    /*</ocir>*/
  };

  // «Батареї» (кілька тестів за одне проходження): пункти складаються з тестів-частин без змін,
  // у кожного пункту свої варіанти відповідей і запитання-підказка.
  for (const ins of Object.values(INSTRUMENTS)) {
    if (!ins.battery) continue;
    ins.items = ins.battery.flatMap((id) =>
      INSTRUMENTS[id].items.map((it) => Object.assign({}, it, { options: it.options || INSTRUMENTS[id].options, prompt: INSTRUMENTS[id].prompt, part: id }))
    );
    ins.options = ins.items[0].options;
    ins.prompt = ins.items[0].prompt;
  }

  const GROUPS = ['mind', 'personality', 'self', 'mood', 'attention'].map((id) => ({
    id,
    title: T.groups[id].title,
    text: (INSTRUMENTS.ocir && T.groups[id].textOcir) || T.groups[id].text,
  }));

  /** Перевіряє відповіді й рахує результат. answers — масив значень у порядку пунктів. */
  function scoreInstrument(id, answers) {
    const ins = INSTRUMENTS[id];
    if (!ins) throw new Error(T.errors.unknown + id);
    if (!Array.isArray(answers) || answers.length !== ins.items.length) throw new Error(T.errors.incomplete);
    answers.forEach((a, i) => {
      const opts = ins.items[i].options || ins.options;
      if (!opts.some((o) => o.v === a)) throw new Error(T.errors.invalid + (i + 1));
    });
    return ins.score(answers);
  }

  /** Адреси сторінок тестів (без .html): для пошуку й посилань. Версії тесту ведуть на сторінку сімейства. */
  const SLUGS = T.slugs;
  function pageOf(id) {
    const ins = INSTRUMENTS[id];
    const s = SLUGS[(ins && ins.family) || id];
    return s ? s + '.html' : 'test.html?t=' + encodeURIComponent(id);
  }

  /**
   * Підпис збереженого результату мовою сторінки. Записи іншою мовою перераховуються з відповідей;
   * якщо їх немає — лишається підпис, з яким результат зберегли. Записи без поля lang — українські.
   */
  function labelOf(rec) {
    if ((rec.lang || 'uk') === T.lang) return rec.label;
    try {
      return rec.test === 'iq' ? root.IQGen.band(rec.value) : scoreInstrument(rec.test, rec.details.answers).label;
    } catch (e) {
      return rec.label;
    }
  }

  const api = { INSTRUMENTS, GROUPS, SLUGS, pageOf, scoreInstrument, labelOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LabInstruments = api;
})(typeof window !== 'undefined' ? window : globalThis);
