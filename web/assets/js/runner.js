/* Проходження опитувальника: вступ → по одному запитанню → результат. */
(function () {
  const { INSTRUMENTS, scoreInstrument, pageOf } = LabInstruments;
  const U = LAB_LANG.ui;
  const TXT = U.run;
  const stage = document.getElementById('stage');
  const params = new URLSearchParams(location.search);
  const id = document.body.dataset.test || params.get('t');
  let ins = INSTRUMENTS[id];

  if (!ins) {
    stage.innerHTML = TXT.notFound;
    return;
  }
  // стара адреса test.html?t=… → окрема сторінка тесту
  if (!document.body.dataset.test && /^[a-z0-9-]+\.html$/.test(pageOf(id))) {
    location.replace(pageOf(id) + (ins.family && ins.family !== id ? '?v=' + id : ''));
    return;
  }
  const family = ins.family ? Object.values(INSTRUMENTS).filter((x) => x.family === ins.family) : [];
  const v = params.get('v');
  if (family.length && v && INSTRUMENTS[v] && INSTRUMENTS[v].family === ins.family) ins = INSTRUMENTS[v];

  let answers = [];
  let i = 0;
  let result = null;
  let saved = false;

  const SAFETY = `<div class="notice alert" role="alert"><h3>${TXT.safety.title}</h3>
    <p>${TXT.safety.text}</p>
    <p>${TXT.safety.act}</p>
    <p style="margin:0"><a href="help.html">${TXT.help}</a></p></div>`;

  const SUPPORT = `<div class="notice"><h3>${TXT.support.title}</h3>
    <p>${TXT.support.text}</p>
    <p style="margin:0">${TXT.support.act}</p></div>`;

  const setMode = (m) => document.body.classList.toggle('testing', m !== 'intro');
  const optsOf = (it) => it.options || ins.options;

  function intro() {
    setMode('intro');
    const icoId = LAB_UI[ins.id] ? ins.id : ins.family;
    const u = (typeof LAB_UI !== 'undefined' && LAB_UI[icoId]) || { c: '#22d3ee' };
    const chooser = family.length > 1
      ? `<div class="variants" role="radiogroup" aria-label="${TXT.length}">${family
          .slice()
          .sort((a, b) => a.items.length - b.items.length)
          .map((x) => `<button class="variant${x.id === ins.id ? ' on' : ''}" role="radio" aria-checked="${x.id === ins.id}" data-id="${x.id}"><b>${esc(x.variant)}</b><span>${TXT.meta(x.items.length, x.minutes)}</span></button>`)
          .join('')}</div>`
      : '';
    stage.innerHTML = `<p class="mut"><a href="index.html">${TXT.all}</a></p>
      <div class="card swap" style="--c:${u.c};display:inline-flex;padding:0;border:0;background:none;backdrop-filter:none"><span class="ic" style="width:64px;height:64px">${typeof labIcon === 'function' ? labIcon(icoId) : ''}</span></div>
      <h1 class="swap">${esc(family.length ? INSTRUMENTS[ins.family].title : ins.title)}</h1>
      <p class="lead">${esc(ins.short)}</p>
      ${chooser}
      <p>${TXT.about(ins.items.length, ins.minutes, ins.period && esc(ins.period))}</p>
      ${ins.intro ? `<div class="notice"><p style="margin:0">${esc(ins.intro)}</p></div>` : ''}
      ${ins.clinical ? `<div class="notice"><p>${TXT.clinical}</p>
        <p style="margin:0">${TXT.honest}</p></div>` : ''}
      ${ins.license ? `<p class="note">${esc(ins.license)}</p>` : ''}
      <div class="row" style="margin-top:20px"><button class="btn pri" id="go">${TXT.start}</button></div>
      <p class="note" style="margin-top:22px">${TXT.source(esc(ins.source))}</p>`;
    stage.querySelectorAll('.variant').forEach(
      (b) =>
        (b.onclick = () => {
          ins = INSTRUMENTS[b.dataset.id];
          history.replaceState(null, '', location.pathname + (ins.id === ins.family ? '' : '?v=' + ins.id));
          intro();
        })
    );
    document.getElementById('go').onclick = () => {
      answers = [];
      i = 0;
      question();
    };
    document.getElementById('go').focus();
  }

  function question() {
    setMode('q');
    const it = ins.items[i];
    const opts = optsOf(it);
    const part = it.part ? INSTRUMENTS[it.part] : null;
    const prev = stage.querySelector('.progress i');
    const from = prev ? prev.style.width : '0%';
    stage.innerHTML = `<div class="qhead"><span>${esc(part ? ins.title.split(':')[0] + ' · ' + part.title : ins.title)}</span><span>${String(i + 1).padStart(2, '0')} / ${String(ins.items.length).padStart(2, '0')}</span></div>
      <div class="progress" aria-hidden="true"><i style="width:${from}"></i></div>
      <div class="glass qcard swap">
        <p class="mut" style="margin:0;font-size:15px">${esc(it.prompt || ins.prompt)}${ins.period ? ` <span class="tag">${esc(ins.period)}</span>` : ''}</p>
        <p class="q" id="qt">${esc(it.t)}</p>${it.hint ? `<p class="hint">${esc(it.hint)}</p>` : ''}
        <div class="opts" role="group" aria-labelledby="qt">
          ${opts.map((o, k) => `<button class="opt" data-v="${o.v}" aria-pressed="${answers[i] === o.v}"><kbd>${k + 1}</kbd>${esc(o.t)}</button>`).join('')}
        </div>
      </div>
      <div class="row" style="margin-top:18px"><button class="btn sm" id="back" ${i === 0 ? 'disabled' : ''}>${TXT.back}</button>
        <span class="note">${TXT.keys(opts.length)}</span></div>`;
    const bar = stage.querySelector('.progress i');
    const w = (i / ins.items.length) * 100 + '%';
    requestAnimationFrame(() => requestAnimationFrame(() => (bar.style.width = w)));
    stage.querySelectorAll('.opt').forEach((b) => (b.onclick = () => pick(Number(b.dataset.v))));
    document.getElementById('back').onclick = () => {
      if (i > 0) {
        i--;
        question();
      }
    };
    const cur = stage.querySelector('.opt[aria-pressed=true]') || stage.querySelector('.opt');
    cur.focus();
  }

  function pick(val) {
    answers[i] = val;
    if (i < ins.items.length - 1) {
      i++;
      question();
    } else {
      finish();
    }
  }

  document.addEventListener('keydown', (e) => {
    if (!stage.querySelector('.opt') || e.ctrlKey || e.altKey || e.metaKey) return;
    const opts = optsOf(ins.items[i]);
    const n = Number(e.key);
    if (n >= 1 && n <= opts.length) {
      e.preventDefault();
      pick(opts[n - 1].v);
    } else if (e.key === 'Backspace' && i > 0) {
      e.preventDefault();
      i--;
      question();
    }
  });

  function meter(val, min, max) {
    const p = Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
    return `<div class="meter" aria-hidden="true"><i data-w="${p}"></i></div>`;
  }

  const lineList = (ls) =>
    `<div class="lines">${ls
      .map(
        (l) => `<div class="l"><div class="top"><span>${esc(l.name)}</span><span>${U.of(l.value, l.max)}</span></div>
            ${meter(l.value, l.min, l.max)}${l.text ? `<span class="note">${esc(l.text)}</span>` : ''}</div>`
      )
      .join('')}</div>`;

  const LVL = { ok: '#34d399', mild: '#facc15', warn: '#fb923c', alert: '#fb7185', info: '#22d3ee' };
  const LVL_NAME = { ok: TXT.levels.ok, mild: TXT.levels.mild, warn: TXT.levels.warn, alert: TXT.levels.alert, info: TXT.levels.info };

  function gauge(r) {
    const C = 2 * Math.PI * 88;
    const p = r.value === null ? 1 : Math.max(0.02, Math.min(1, r.value / r.max));
    const col = LVL[r.level] || LVL.info;
    return `<div class="gauge"><svg viewBox="0 0 200 200" aria-hidden="true">
        <defs><linearGradient id="gg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22d3ee"/><stop offset=".6" stop-color="#8b5cf6"/><stop offset="1" stop-color="${col}"/></linearGradient></defs>
        <circle cx="100" cy="100" r="88" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="12"/>
        <circle id="arc" cx="100" cy="100" r="88" fill="none" stroke="url(#gg)" stroke-width="12" stroke-linecap="round"
          stroke-dasharray="${C}" stroke-dashoffset="${C}" data-off="${C * (1 - p)}" style="transition:stroke-dashoffset 1.2s cubic-bezier(.2,.8,.2,1);filter:drop-shadow(0 0 8px ${col})"/></svg>
      <div class="val">${r.value === null ? `<b style="font-size:${(r.badge || '').length > 8 ? 22 : 28}px">${esc(r.badge || '')}</b>` : `<b id="cnt">0</b><span>${esc((r.unit || U.outOf + r.max).trim())}</span>`}</div></div>`;
  }

  /** Останній збережений результат з екстраверсією й стабільністю (темперамент або Велика п’ятірка). */
  function previousES() {
    try {
      for (const rec of LabStore.all()) {
        const ls = (rec.details && rec.details.lines) || [];
        const E = ls.find((l) => l.key === 'E');
        const S = ls.find((l) => l.key === 'S');
        if (E && S) return { E: E.value, S: S.value, date: rec.date };
      }
    } catch (e) {
      /* localStorage недоступний */
    }
    return null;
  }

  /** Коло темпераментів (Айзенк): ліворуч інтроверсія, праворуч екстраверсія; угорі емоційність, унизу врівноваженість. */
  function circle(c) {
    const R = 120, cx = 200, cy = 150;
    // точка в межах кола: кути квадрата (обидві риси крайні) притягуються до краю
    const pos = (E, S) => {
      let dx = (E - 30) / 20, dy = (30 - S) / 20;
      const d = Math.hypot(dx, dy);
      if (d > 1) (dx /= d), (dy /= d);
      return [cx + dx * R, cy - dy * R];
    };
    const [x, y] = pos(c.E, c.S);
    const prev = previousES();
    const p = prev && (prev.E !== c.E || prev.S !== c.S) ? pos(prev.E, prev.S) : null;
    const q = (t, tx, ty, col) => `<text x="${tx}" y="${ty}" fill="${col}" font-size="13" font-weight="700" text-anchor="middle">${t}</text>`;
    const f = (n) => n.toFixed(1);
    return `<figure class="glass tcircle reveal"><svg viewBox="0 0 400 300" role="img" aria-label="${TXT.circle.label}">
      <circle cx="${cx}" cy="${cy}" r="${R}" fill="rgba(139,92,246,.06)" stroke="rgba(140,160,255,.3)"/>
      <path d="M${cx - R} ${cy}H${cx + R}M${cx} ${cy - R}V${cy + R}" stroke="rgba(140,160,255,.3)"/>
      ${q(LAB_LANG.tests.temperaments.melancholic.name, cx - 60, cy - 50, '#a78bfa')}${q(LAB_LANG.tests.temperaments.choleric.name, cx + 60, cy - 50, '#fb923c')}
      ${q(LAB_LANG.tests.temperaments.phlegmatic.name, cx - 60, cy + 58, '#2dd4bf')}${q(LAB_LANG.tests.temperaments.sanguine.name, cx + 60, cy + 58, '#facc15')}
      <text x="${cx}" y="${cy - R - 8}" fill="#97a0c3" font-size="11" text-anchor="middle">${TXT.circle.top}</text>
      <text x="${cx}" y="${cy + R + 18}" fill="#97a0c3" font-size="11" text-anchor="middle">${TXT.circle.bottom}</text>
      <text x="${cx - R - 6}" y="${cy + 4}" fill="#97a0c3" font-size="11" text-anchor="end">${TXT.circle.left}</text>
      <text x="${cx + R + 6}" y="${cy + 4}" fill="#97a0c3" font-size="11">${TXT.circle.right}</text>
      ${p ? `<path d="M${f(p[0])} ${f(p[1])}L${f(x)} ${f(y)}" stroke="#97a0c3" stroke-dasharray="4 4"/><circle cx="${f(p[0])}" cy="${f(p[1])}" r="6" fill="#5d6690"/>` : ''}
      <circle cx="${f(x)}" cy="${f(y)}" r="10" fill="#22d3ee" style="filter:drop-shadow(0 0 8px #22d3ee)"/>
    </svg><figcaption class="note">${TXT.circle.you}${
      p
        ? TXT.prev(new Date(prev.date).toLocaleDateString(U.locale, { dateStyle: 'medium' }).replace(/\.$/, ''))
        : TXT.circle.saveHint
    } ${TXT.circle.centre}</figcaption></figure>`;
  }

  /** «Простою мовою»: що означає результат, що робити, міфи й факти (assets/js/lang/<мова>/explain.js). */
  function explain(r) {
    const ex = LAB_LANG.explain && (LAB_LANG.explain[ins.id] || LAB_LANG.explain[ins.family]);
    if (!ex) return '';
    const steps = r.level === 'ok' ? ex.ok : ex.help;
    return `<section class="glass explain reveal"><h3>${TXT.plain}</h3><p>${esc(ex.what)}</p>
      <h4>${r.level === 'ok' ? TXT.knowTitle : TXT.doTitle}</h4><ul>${steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      ${ex.myths && ex.myths.length ? `<h4>${TXT.myths}</h4>${ex.myths.map(([m, f]) => `<p class="myth"><s>${esc(m)}</s><br>${esc(f)}</p>`).join('')}` : ''}</section>`;
  }

  function finish() {
    setMode('result');
    result = scoreInstrument(ins.id, answers);
    saved = false;
    const r = result;
    const safety = r.flags.includes('safety');
    const next = (r.next || []).filter((x) => INSTRUMENTS[x]);
    const groups = (r.groups || []).map((g) => `<details class="facets glass"><summary>${esc(g.name)}</summary>${lineList(g.lines)}</details>`).join('');
    stage.innerHTML = `${safety ? SAFETY : r.flags.includes('support') ? SUPPORT : ''}
      <p class="mut"><a href="index.html">${TXT.all}</a></p>
      <div class="glass result swap">
        ${gauge(r)}
        <div>
          <span class="eyebrow">${esc(ins.title)} ${TXT.result}</span><br>
          <span class="chip lvl ${r.level}">${esc(LVL_NAME[r.level] || '')}</span>
          <h2 class="lvl ${r.level}">${esc(r.label)}</h2>
          ${r.text ? `<p>${esc(r.text)}</p>` : ''}
        </div>
      </div>
      ${r.lines.length ? lineList(r.lines) : ''}
      ${r.parts ? `<p class="note">${TXT.details(r.parts.map((x) => `<a href="${pageOf(x.test)}">${esc(INSTRUMENTS[x.test].title)}</a>`).join(', '))}</p>` : ''}
      ${groups ? `<h3>${TXT.facets}</h3><p class="note">${TXT.facetsNote}</p>${groups}` : ''}
      ${r.circle ? circle(r.circle) : ''}
      ${explain(r)}
      ${next.length ? `<p>${TXT.next(next.map((x) => `<a href="${pageOf(x)}">${esc(INSTRUMENTS[x].title)}</a>`).join(', '))}</p>` : ''}
      ${ins.clinical ? TXT.clinicalNote : ''}
      <div class="row no-print" style="margin-top:18px">
        <button class="btn pri" id="save">${U.common.save}</button>
        ${ins.share && window.LabShare ? `<button class="btn" id="share">${U.common.share}</button>` : ''}
        <button class="btn" id="again">${U.common.again}</button>
        <button class="btn" id="print">${TXT.print}</button>
      </div>
      <label class="note no-print pdf-opt"><input type="checkbox" id="pdfAns"> ${U.report.withAnswers}</label>
      <p class="note no-print" id="smsg">${TXT.savedHint}</p>
      <p class="note" style="margin-top:18px">${TXT.stamp(new Date().toLocaleString(U.locale, { dateStyle: 'long', timeStyle: 'short' }), esc(ins.source))}</p>`;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const arc = document.getElementById('arc');
        if (arc) arc.style.strokeDashoffset = arc.dataset.off;
        stage.querySelectorAll('.meter i').forEach((m) => (m.style.width = m.dataset.w + '%'));
        const cnt = document.getElementById('cnt');
        if (cnt) countUp(cnt, r.value);
        if (window.labReveal) labReveal(stage);
      })
    );
    document.getElementById('save').onclick = save;
    document.getElementById('again').onclick = intro;
    const date = new Date().toISOString();
    document.getElementById('print').onclick = () => {
      document.getElementById('smsg').textContent = U.report.hint;
      LabReport.print(Object.assign({ date, lang: U.lang }, record(ins.id, r, answers)), { answers: document.getElementById('pdfAns').checked });
    };
    const sh = document.getElementById('share');
    if (sh) sh.onclick = share;
    window.scrollTo(0, 0);
  }

  function share() {
    const r = result;
    const s = r.share || { big: r.label, lines: [] };
    const fam = ins.family ? INSTRUMENTS[ins.family] : ins;
    const temp = ins.id === 'temperament';
    const name = temp ? TXT.myTemperament : TXT.myType;
    LabShare.open({
      url: LabShare.SITE + pageOf(fam.id).replace(/\.html$/, ''),
      text: TXT.shareText(name, s.big, fam.title),
      card: { kicker: temp ? TXT.myTemperament : TXT.myTypeCard, big: s.big, sub: temp ? r.text.split(':')[0] : r.label, lines: s.lines },
    });
  }

  const record = (test, r, ans) => ({
    test,
    value: r.value,
    max: r.max,
    label: r.label,
    level: r.level,
    details: { answers: ans, lines: r.lines.map((l) => ({ key: l.key, name: l.name, value: l.value, max: l.max })), flags: r.flags },
  });

  function save() {
    if (saved) return;
    try {
      const rec = (test, r, ans) => LabStore.add(record(test, r, ans));
      if (result.parts) {
        let k = 0;
        for (const part of result.parts) {
          const n = INSTRUMENTS[part.test].items.length;
          rec(part.test, part, answers.slice(k, k + n));
          k += n;
        }
      } else rec(ins.id, result, answers);
      saved = true;
      const b = document.getElementById('save');
      b.disabled = true;
      b.textContent = U.common.saved;
      document.getElementById('smsg').innerHTML = U.common.savedNote;
    } catch (e) {
      document.getElementById('smsg').textContent = U.common.saveFailed;
    }
  }

  intro();
})();
