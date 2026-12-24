/* Тест на мислення: інтерфейс (генератори й підрахунок — assets/js/iq-gen.js). */
(function () {
  const U = LAB_LANG.ui;
  const Q = LAB_LANG.iq;
  const G = IQGen;
  const $ = (s) => document.querySelector(s);
  const LET = Q.letters;
  const stage = $('#stage');

  // ───────────── малювання ─────────────
  function shp(t, x, y, s, f) {
    const st = `fill="${f}" stroke="currentColor" stroke-width="3" stroke-linejoin="round"`;
    const poly = (n, a0) =>
      Array.from({ length: n }, (_, i) => {
        const a = a0 + (i * 2 * Math.PI) / n;
        return (x + s * Math.cos(a)).toFixed(1) + ',' + (y + s * Math.sin(a)).toFixed(1);
      }).join(' ');
    if (t === 0) return `<circle cx="${x}" cy="${y}" r="${s * 0.92}" ${st}/>`;
    if (t === 1) return `<rect x="${x - s * 0.8}" y="${y - s * 0.8}" width="${s * 1.6}" height="${s * 1.6}" ${st}/>`;
    if (t === 2) return `<polygon points="${poly(3, -Math.PI / 2)}" ${st}/>`;
    if (t === 3) return `<polygon points="${poly(4, 0)}" ${st}/>`;
    return `<polygon points="${poly(6, 0)}" ${st}/>`;
  }
  const POS = { 1: [[50, 50]], 2: [[29, 50], [71, 50]], 3: [[50, 27], [27, 71], [73, 71]] };
  const SIZE = { 1: 25, 2: 17, 3: 15 };
  const FILL = ['none', 'url(#hat)', 'currentColor'];
  const cellSVG = (c) => `<svg viewBox="0 0 100 100" aria-hidden="true">${POS[c.n].map(([x, y]) => shp(c.s, x, y, SIZE[c.n], FILL[c.f])).join('')}</svg>`;
  const matrixHTML = (m) => `<div class="iq-mx">${m.cells.map((c, i) => (i === 8 ? '<div class="iq-q">?</div>' : `<div>${cellSVG(c)}</div>`)).join('')}</div>`;
  function polySVG(cs) {
    const w = Math.max(...cs.map((c) => c[0])) + 1, h = Math.max(...cs.map((c) => c[1])) + 1, u = 84 / Math.max(w, h), ox = (100 - w * u) / 2, oy = (100 - h * u) / 2;
    return `<svg viewBox="0 0 100 100" aria-hidden="true">${cs
      .map(([x, y]) => `<rect x="${(ox + x * u).toFixed(1)}" y="${(oy + y * u).toFixed(1)}" width="${u.toFixed(1)}" height="${u.toFixed(1)}" fill="currentColor" fill-opacity=".85" stroke="#070912" stroke-width="2"/>`)
      .join('')}</svg>`;
  }

  // ───────────── вступ ─────────────
  const TIME = { mat: 60, ser: 45, ver: 30, spa: 40, mem: 0, spd: 25 }; // с на завдання
  const DOM = Q.domains;
  let S = null, tok = 0, raf = 0;
  let mode = new URLSearchParams(location.search).get('m');
  if (!G.MODES[mode]) mode = 'standard';
  const setTesting = (on) => document.body.classList.toggle('testing', on);

  function intro() {
    cancelAnimationFrame(raf);
    tok++;
    S = null;
    setTesting(false);
    const M = G.MODES[mode];
    stage.innerHTML = `<div class="iq-hero"><div>
      <span class="eyebrow">${Q.intro.eyebrow}</span>
      <h1>${Q.intro.title}</h1>
      <p class="lead">${Q.intro.lead}</p>
      <div class="variants" role="radiogroup" aria-label="${Q.intro.length}">${Object.entries(G.MODES)
        .map(([k, m]) => `<button class="variant${k === mode ? ' on' : ''}" role="radio" aria-checked="${k === mode}" data-m="${k}"><b>${m.label}</b><span>${Q.intro.plan(G.plan(k).length, m.minutes)}</span></button>`)
        .join('')}</div>
      <p class="note">${Q.intro.modes[mode]}</p>
      <div class="row" style="margin-top:14px"><button class="btn pri" id="go">${Q.intro.start(M.minutes)}</button><a class="btn" href="#what">${Q.intro.read}</a></div>
      <p class="note" style="margin-top:14px">${Q.intro.keys}</p>
      <div id="histBox" class="note"></div></div>
      <div class="glass iq-plate"><div class="cap"><span>${Q.sample.title}</span><button class="btn sm" id="newS">${Q.sample.another}</button></div><div id="sample"></div></div></div>`;
    stage.querySelectorAll('.variant').forEach(
      (b) =>
        (b.onclick = () => {
          mode = b.dataset.m;
          history.replaceState(null, '', location.pathname + (mode === 'standard' ? '' : '?m=' + mode) + location.hash);
          intro();
        })
    );
    $('#go').onclick = start;
    $('#newS').onclick = sample;
    sample();
    renderHist();
  }

  function sample() {
    const m = G.genMatrix(2), box = $('#sample');
    box.innerHTML =
      matrixHTML(m) +
      `<div class="iq-opts">${m.opts.map((o, i) => `<button class="iq-opt" data-i="${i}" aria-label="${Q.option(LET[i])}"><i>${LET[i]}</i>${cellSVG(o)}</button>`).join('')}</div><div class="iq-fb">${Q.sample.ask}</div>`;
    box.querySelectorAll('.iq-opt').forEach(
      (b) =>
        (b.onclick = () => {
          const i = +b.dataset.i, all = box.querySelectorAll('.iq-opt');
          all.forEach((x) => x.classList.remove('ok', 'bad'));
          all[m.correct].classList.add('ok');
          if (i !== m.correct) b.classList.add('bad');
          box.querySelector('.iq-fb').textContent = (i === m.correct ? Q.sample.right : Q.sample.wrong(LET[m.correct])) + m.rule;
        })
    );
  }

  function renderHist() {
    const box = $('#histBox');
    if (!box) return;
    let h = [];
    try {
      h = LabStore.all().filter((r) => r.test === 'iq').slice(0, 5);
    } catch (e) {
      /* немає localStorage */
    }
    box.innerHTML = h.length
      ? `<p style="margin-top:18px">${Q.attempts(h
          .map((x) => `${esc(new Date(x.date).toLocaleDateString(U.locale, { dateStyle: 'medium' }))} — <b>${+x.value}</b>`)
          .join(' · '))}</p>`
      : '';
  }

  // ───────────── хід тесту ─────────────
  function start() {
    const plan = G.plan(mode);
    S = { i: 0, plan, lvl: {}, rec: {}, used: new Set(), spd: null, t0: Date.now(), mode };
    G.ORDER.forEach((d) => ((S.lvl[d] = 2), (S.rec[d] = [])));
    setTesting(true);
    show();
    $('#test').scrollIntoView();
  }

  function frame(d, body) {
    const pct = (S.i / S.plan.length) * 100;
    stage.innerHTML = `<div class="iq-test"><div class="qhead"><h2>${DOM[d].n}</h2><span>${Q.step(S.i + 1, S.plan.length, d !== 'spd' && S.lvl[d])}</span></div>
      <div class="progress" aria-hidden="true"><i style="width:${pct}%"></i></div><div class="iq-timer"><b id="tb" style="width:0"></b></div>
      <p class="iq-help">${DOM[d].h}</p>${body}
      <div class="row" style="justify-content:space-between;margin-top:22px"><button class="btn sm" id="quit">${Q.quit}</button><span class="note" id="tl"></span></div></div>`;
    $('#quit').onclick = intro;
  }

  function timer(sec, onEnd) {
    const my = ++tok, t0 = performance.now();
    const step = (now) => {
      if (my !== tok) return;
      const e = (now - t0) / 1000, tb = $('#tb'), tl = $('#tl');
      if (tb) tb.style.width = Math.min(100, (e / sec) * 100) + '%';
      if (tl) tl.textContent = Q.left(Math.max(0, Math.ceil(sec - e)));
      if (e >= sec) {
        tok++;
        onEnd();
        return;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  function choice(d, item) {
    const box = stage.querySelector('.iq-opts');
    const pick = (i) => {
      if (!S || box.dataset.done) return;
      box.dataset.done = 1;
      tok++;
      const b = box.children[i];
      if (b) b.classList.add('ok');
      setTimeout(() => answer(d, i === item.correct), 220);
    };
    box.querySelectorAll('.iq-opt').forEach((b) => (b.onclick = () => pick(+b.dataset.i)));
    S.keys = (e) => {
      const n = +e.key;
      if (n >= 1 && n <= box.children.length) pick(n - 1);
    };
    timer(TIME[d], () => pick(-1));
    const first = box.querySelector('.iq-opt');
    if (first) first.focus({ preventScroll: true });
  }

  const optBtns = (arr, f, cls = '') =>
    `<div class="iq-opts ${cls}">${arr.map((o, i) => `<button class="iq-opt ${f ? '' : 'txt'}" data-i="${i}" aria-label="${Q.option(i + 1)}"><i>${i + 1}</i>${f ? f(o) : esc(o)}</button>`).join('')}</div>`;

  function show() {
    S.keys = null;
    const d = S.plan[S.i];
    if (!d) return finish();
    const L = S.lvl[d];
    if (d === 'mat') {
      const m = G.genMatrix(L);
      frame(d, `<div class="glass iq-plate" style="margin-top:10px">${matrixHTML(m)}${optBtns(m.opts, cellSVG)}</div>`);
      choice(d, m);
    } else if (d === 'ser') {
      const s = G.genSeries(L);
      frame(d, `<div class="iq-stem">${s.seq.join(', ')}, ?</div>${optBtns(s.opts, null, 'c5')}`);
      choice(d, s);
    } else if (d === 'ver') {
      const v = G.genVerbal(L, S.used);
      frame(d, `<div class="iq-stem words">${esc(v.q)}</div>${optBtns(v.opts, null, 'c4w')}`);
      choice(d, v);
    } else if (d === 'spa') {
      const p = G.genSpatial(L);
      frame(d, `<div class="iq-base"><div class="iq-opt">${polySVG(p.base)}</div></div>${optBtns(p.opts, polySVG, p.opts.length === 6 ? 'c6' : '')}`);
      choice(d, p);
    } else if (d === 'mem') memory(L);
    else speed();
  }

  function answer(d, ok) {
    S.rec[d].push({ l: S.lvl[d], ok });
    S.lvl[d] = Math.max(1, Math.min(5, S.lvl[d] + (ok ? 1 : -1)));
    S.i++;
    show();
  }

  function memory(L) {
    const { g, seq } = G.genMemory(L);
    frame(
      'mem',
      `<div class="iq-grid" style="grid-template-columns:repeat(${g},minmax(0,1fr))">${Array.from({ length: g * g }, (_, i) => `<button class="iq-cell" data-i="${i}" aria-label="${Q.cell(i + 1)}" disabled></button>`).join('')}</div><p class="iq-help" id="mh" style="text-align:center">${Q.memory.watch(seq.length)}</p>`
    );
    const cells = [...stage.querySelectorAll('.iq-cell')], my = ++tok;
    let k = 0;
    const flash = () => {
      if (my !== tok) return;
      if (k >= seq.length) {
        $('#mh').textContent = Q.memory.turn;
        cells.forEach((c) => (c.disabled = false));
        return;
      }
      const c = cells[seq[k]];
      c.classList.add('on');
      setTimeout(() => {
        c.classList.remove('on');
        k++;
        setTimeout(flash, 260);
      }, 650);
    };
    setTimeout(flash, 700);
    const got = [];
    cells.forEach(
      (c) =>
        (c.onclick = () => {
          if (my !== tok) return;
          got.push(+c.dataset.i);
          c.classList.add('pick');
          setTimeout(() => c.classList.remove('pick'), 220);
          if (got[got.length - 1] !== seq[got.length - 1]) {
            tok++;
            setTimeout(() => answer('mem', false), 300);
          } else if (got.length === seq.length) {
            tok++;
            setTimeout(() => answer('mem', true), 300);
          }
        })
    );
  }

  function speed() {
    const sec = G.MODES[S.mode].spd;
    frame(
      'spd',
      `<div class="iq-sym tg" id="tg"></div><div class="iq-sym" id="sr"></div><div class="iq-row"><button class="btn pri" id="yes">${Q.speed.yes}</button><button class="btn" id="no">${Q.speed.no}</button></div><p class="iq-help" style="text-align:center" id="sc"></p>`
    );
    let right = 0, wrong = 0, cur = null;
    const next = () => {
      cur = G.speedTrial();
      $('#tg').innerHTML = cur.targets.map((s) => `<span>${s}</span>`).join('');
      $('#sr').innerHTML = cur.row.map((s) => `<span>${s}</span>`).join('');
      $('#sc').textContent = Q.speed.score(right);
    };
    const ans = (v) => {
      if (v === cur.has) right++;
      else wrong++;
      next();
    };
    $('#yes').onclick = () => ans(true);
    $('#no').onclick = () => ans(false);
    S.keys = (e) => {
      if (e.key === 'ArrowLeft') ans(true);
      if (e.key === 'ArrowRight') ans(false);
    };
    next();
    timer(sec, () => {
      S.spd = { right, wrong, sec };
      S.keys = null;
      S.i++;
      show();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (S && S.keys && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey) S.keys(e);
  });

  // ───────────── результат ─────────────
  function finish() {
    tok++;
    setTesting(false);
    const th = {};
    G.ORDER.forEach((d) => (th[d] = G.theta(S.rec[d])));
    const sp = S.spd || { right: 0, wrong: 0, sec: 25 };
    th.spd = G.speedTheta(sp.right, sp.wrong, sp.sec);
    const iq = G.iqScore(th), p = G.pct(iq), mins = Math.max(1, Math.round((Date.now() - S.t0) / 60000)), band = G.band(iq);
    const keys = [...G.ORDER, 'spd'];
    const best = keys.reduce((a, b) => (th[b] > th[a] ? b : a)), low = keys.reduce((a, b) => (th[b] < th[a] ? b : a));
    const M = G.MODES[S.mode];
    const S0 = S;
    let saved = false;
    const txt = Q.result.copy(M.label, iq, band, p.toFixed(0), DOM[best].n);
    stage.innerHTML = `<div class="iq-res"><div><span class="eyebrow">${Q.result.head(esc(M.label))}</span><div class="iq-big">${iq}</div><h2 style="margin-top:8px">${Q.result.level(band)}</h2>
      <p>${Q.result.percentile(p.toFixed(0), mins)}</p>
      <p>${Q.result.sides(DOM[best].n, DOM[low].n)}</p>
      <p class="note">${Q.result.note}${S.mode !== 'full' ? Q.result.fuller : ''}</p>
      <div class="row"><button class="btn pri" id="save">${U.common.save}</button><button class="btn" id="share">${U.common.share}</button><button class="btn" id="again">${U.common.again}</button><button class="btn" id="copy">${Q.result.copyBtn}</button><button class="btn" id="print">${U.run.print}</button></div><p class="note" id="cmsg"></p></div>
      <div><div class="iq-fig" id="bell"><svg role="img" aria-label="${Q.result.bell}"></svg></div>
      <div class="iq-bars" style="margin-top:14px">${keys.map((d) => `<div><span>${DOM[d].n}</span><s><b style="width:${((th[d] / 6) * 100).toFixed(0)}%"></b></s><em>${th[d].toFixed(1)}</em></div>`).join('')}</div>
      <p class="note">${Q.result.scaleNote}</p></div></div>`;
    const rec = { test: 'iq', value: iq, label: band, level: 'info', details: { th, mode: S0.mode, lines: keys.map((d) => ({ key: d, name: DOM[d].n, value: +th[d].toFixed(1), max: 6 })) } };
    const date = new Date().toISOString();
    $('#print').onclick = () => {
      $('#cmsg').textContent = U.report.hint;
      LabReport.print(Object.assign({ date, lang: U.lang }, rec));
    };
    $('#save').onclick = () => {
      if (saved) return;
      try {
        LabStore.add(rec);
        saved = true;
        $('#save').disabled = true;
        $('#save').textContent = U.common.saved;
        $('#cmsg').innerHTML = U.common.savedNote;
      } catch (e) {
        $('#cmsg').textContent = U.common.saveFailed;
      }
    };
    $('#again').onclick = intro;
    $('#share').onclick = () =>
      LabShare.open({
        url: LabShare.SITE + 'iq',
        text: Q.share.text(iq, band),
        card: { kicker: Q.share.kicker, big: String(iq), sub: Q.share.sub(band, DOM[best].n), lines: keys.map((d) => [DOM[d].n, +th[d].toFixed(1), 0, 6]) },
      });
    $('#copy').onclick = () => navigator.clipboard.writeText(txt).then(() => ($('#cmsg').textContent = Q.result.copied), () => ($('#cmsg').textContent = txt));
    drawBell($('#bell svg'), iq);
    S = null;
    window.scrollTo(0, $('#test').offsetTop - 70);
  }

  // ───────────── графіки ─────────────
  function watch(svg, draw) {
    if (!svg) return;
    new ResizeObserver(() => draw()).observe(svg.parentElement);
  }
  function drawBell(svg, iq) {
    const draw = () => {
      const W = svg.clientWidth, H = svg.clientHeight;
      if (!W) return;
      const m = { l: 16, r: 16, t: 30, b: 30 }, x = (v) => m.l + ((v - 55) / 90) * (W - m.l - m.r), y = (v) => H - m.b - v * (H - m.t - m.b);
      const f = (v) => Math.exp(-(((v - 100) / 15) ** 2) / 2);
      let p = '', a = '';
      for (let v = 55; v <= 145; v++) p += (v === 55 ? 'M' : 'L') + x(v).toFixed(1) + ',' + y(f(v)).toFixed(1);
      for (let v = 55; v <= iq; v++) a += (v === 55 ? 'M' : 'L') + x(v).toFixed(1) + ',' + y(f(v)).toFixed(1);
      a += `L${x(iq)},${y(0)}L${x(55)},${y(0)}Z`;
      const ticks = (W < 520 ? [70, 100, 130] : [55, 70, 85, 100, 115, 130, 145]).map((v) => `<text x="${x(v)}" y="${H - 8}" text-anchor="middle">${v}</text>`).join('');
      svg.innerHTML = `<path d="${a}" fill="#22d3ee" fill-opacity=".18"/><path d="${p}" fill="none" stroke="#eef1ff" stroke-width="2"/><line x1="${x(iq)}" x2="${x(iq)}" y1="${m.t - 6}" y2="${y(0)}" stroke="#f472b6" stroke-width="3"/><text x="${x(iq)}" y="${m.t - 12}" text-anchor="middle" style="fill:#f472b6;font-weight:600">${Q.charts.you(iq)}</text><line x1="${m.l}" x2="${W - m.r}" y1="${y(0)}" y2="${y(0)}" stroke="rgba(140,160,255,.3)"/>${ticks}`;
    };
    watch(svg, draw);
    draw();
  }
  function lineChart(svg, { xs, series, xlab, note }) {
    const draw = () => {
      const W = svg.clientWidth, H = svg.clientHeight;
      if (!W) return;
      const m = { l: 14, r: W < 520 ? 14 : 150, t: 24, b: 34 }, x0 = xs[0], x1 = xs[xs.length - 1];
      const all = series.flatMap((s) => s.v), lo = Math.min(...all), hi = Math.max(...all);
      const X = (v) => m.l + ((v - x0) / (x1 - x0)) * (W - m.l - m.r), Y = (v) => H - m.b - ((v - lo) / (hi - lo || 1)) * (H - m.t - m.b);
      let out = `<line x1="${m.l}" x2="${W - m.r}" y1="${H - m.b}" y2="${H - m.b}" stroke="currentColor" stroke-opacity=".35"/>`;
      xlab.filter((_, i) => W >= 520 || i % 2 === 0).forEach(([v, t]) => (out += `<text x="${X(v)}" y="${H - 12}" text-anchor="middle">${t}</text>`));
      series.forEach((s) => {
        const d = s.v.map((v, i) => (i ? 'L' : 'M') + X(xs[i]).toFixed(1) + ',' + Y(v).toFixed(1)).join(''), li = s.v.length - 1, lab = s.li ?? li;
        out += `<path d="${d}" fill="none" stroke="${s.c}" stroke-width="3.5" stroke-linecap="round"/>`;
        out += W < 520 ? `<text x="${X(xs[lab])}" y="${Y(s.v[lab]) - 12}" text-anchor="middle" style="fill:${s.c};font-weight:600">${s.n}</text>` : `<text x="${X(xs[li]) + 8}" y="${Y(s.v[li]) + 4}" style="fill:${s.c};font-weight:600">${s.n}</text>`;
      });
      if (note) out += note(X, Y, W, H);
      svg.innerHTML = out;
    };
    watch(svg, draw);
    draw();
  }

  lineChart($('#ageFig svg'), {
    xs: [20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80],
    xlab: [[20, '20'], [30, '30'], [40, '40'], [50, '50'], [60, '60'], [70, '70'], [80, Q.charts.age80]],
    series: [
      { n: Q.charts.fluid, c: '#f472b6', v: [98, 100, 98, 95, 92, 88, 84, 80, 76, 71, 66, 61, 55], li: 1 },
      { n: Q.charts.crystal, c: '#22d3ee', v: [78, 83, 87, 90, 93, 95, 97, 98, 99, 98, 96, 93, 89], li: 8 },
    ],
  });
  lineChart($('#flynnFig svg'), {
    xs: [1950, 1955, 1960, 1962, 1965, 1970, 1975, 1980, 1985, 1991],
    xlab: [[1950, '1950'], [1960, '1960'], [1970, '1970'], [1975, '1975'], [1980, '1980'], [1991, Q.charts.born]],
    series: [{ n: Q.charts.mean, c: '#eef1ff', v: [92, 94, 96, 97, 98, 99.5, 100.5, 99.5, 98, 96.5], li: 6 }],
    note: (X, Y) =>
      `<line x1="${X(1975)}" x2="${X(1975)}" y1="${Y(100.5) + 8}" y2="${Y(92)}" stroke="#f472b6" stroke-dasharray="4 4"/><text x="${X(1975) + 8}" y="${Y(92) - 4}" style="fill:#f9a8d4">${Q.charts.reversal}</text>`,
  });

  const MYTHS = Q.myths;
  $('#mythList').innerHTML = MYTHS.map((m) => `<div class="iq-myth"><small>${m[1]}</small><b>${m[0]}</b><p>${m[2]}</p></div>`).join('');
  $('#scale').innerHTML = Q.scale
    .map(([v, t]) => `<tr><td class="n">${v}</td><td>${t}</td><td class="n">${G.pct(v) < 99 ? G.pct(v).toFixed(0) : G.pct(v).toFixed(1)}%</td></tr>`)
    .join('');

  intro();
})();
