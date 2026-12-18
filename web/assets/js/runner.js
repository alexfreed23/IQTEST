/* Проходження опитувальника: вступ → по одному запитанню → результат. */
(function () {
  const { INSTRUMENTS, scoreInstrument, pageOf } = LabInstruments;
  const stage = document.getElementById('stage');
  const params = new URLSearchParams(location.search);
  const id = document.body.dataset.test || params.get('t');
  let ins = INSTRUMENTS[id];

  if (!ins) {
    stage.innerHTML = '<h1>Тест не знайдено</h1><p><a href="index.html">До списку тестів</a></p>';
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

  const SAFETY = `<div class="notice alert" role="alert"><h3>Ви не наодинці</h3>
    <p>Ви відповіли, що вам траплялися думки про смерть або про те, щоб заподіяти собі шкоду. Такі думки бувають у багатьох людей у важкий період, і з ними можна впоратися — з підтримкою.</p>
    <p><b>Якщо є безпосередня небезпека — телефонуйте 112 або 103.</b> Якщо такі думки повторюються — розкажіть близькій людині, якій довіряєте, і зверніться до сімейного лікаря, психіатра або психотерапевта найближчими днями.</p>
    <p style="margin:0"><a href="help.html">Де шукати допомогу</a></p></div>`;

  const SUPPORT = `<div class="notice"><h3>Подбайте про себе</h3>
    <p>Реакції на травматичні події — спогади, тривога, напруження, проблеми зі сном — це нормальна реакція психіки на ненормальні обставини. Вони добре піддаються лікуванню, і просити про допомогу — нормально.</p>
    <p style="margin:0">Якщо зараз дуже важко — телефонуйте <b>112</b>. <a href="help.html">Де шукати допомогу</a></p></div>`;

  const setMode = (m) => document.body.classList.toggle('testing', m !== 'intro');
  const optsOf = (it) => it.options || ins.options;

  function intro() {
    setMode('intro');
    const icoId = LAB_UI[ins.id] ? ins.id : ins.family;
    const u = (typeof LAB_UI !== 'undefined' && LAB_UI[icoId]) || { c: '#22d3ee' };
    const chooser = family.length > 1
      ? `<div class="variants" role="radiogroup" aria-label="Довжина тесту">${family
          .slice()
          .sort((a, b) => a.items.length - b.items.length)
          .map((x) => `<button class="variant${x.id === ins.id ? ' on' : ''}" role="radio" aria-checked="${x.id === ins.id}" data-id="${x.id}"><b>${esc(x.variant)}</b><span>${x.items.length} запитань · ≈${x.minutes} хв</span></button>`)
          .join('')}</div>`
      : '';
    stage.innerHTML = `<p class="mut"><a href="index.html">← Усі тести</a></p>
      <div class="card swap" style="--c:${u.c};display:inline-flex;padding:0;border:0;background:none;backdrop-filter:none"><span class="ic" style="width:64px;height:64px">${typeof labIcon === 'function' ? labIcon(icoId) : ''}</span></div>
      <h1 class="swap">${esc(family.length ? INSTRUMENTS[ins.family].title : ins.title)}</h1>
      <p class="lead">${esc(ins.short)}</p>
      ${chooser}
      <p>${ins.items.length} запитань, приблизно ${ins.minutes} хв.${ins.period ? ' Відповідайте про <b>' + esc(ins.period) + '</b>.' : ''}</p>
      ${ins.intro ? `<div class="notice"><p style="margin:0">${esc(ins.intro)}</p></div>` : ''}
      ${ins.clinical ? `<div class="notice"><p>Це скринінговий опитувальник для дорослих (18+). Він показує, чи варто звернутися до фахівця, але <b>не ставить діагноз</b>.</p>
        <p style="margin:0">Відповідайте так, як є насправді, а не як «правильно». Відповіді нікуди не надсилаються.</p></div>` : ''}
      ${ins.license ? `<p class="note">${esc(ins.license)}</p>` : ''}
      <div class="row" style="margin-top:20px"><button class="btn pri" id="go">Почати</button></div>
      <p class="note" style="margin-top:22px">Джерело: ${esc(ins.source)}</p>`;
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
      <div class="row" style="margin-top:18px"><button class="btn sm" id="back" ${i === 0 ? 'disabled' : ''}>← Назад</button>
        <span class="note">Клавіші 1–${opts.length} — відповідь, Backspace — назад</span></div>`;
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
        (l) => `<div class="l"><div class="top"><span>${esc(l.name)}</span><span>${l.value} з ${l.max}</span></div>
            ${meter(l.value, l.min, l.max)}${l.text ? `<span class="note">${esc(l.text)}</span>` : ''}</div>`
      )
      .join('')}</div>`;

  const LVL = { ok: '#34d399', mild: '#facc15', warn: '#fb923c', alert: '#fb7185', info: '#22d3ee' };
  const LVL_NAME = { ok: 'у межах норми', mild: 'легкий рівень', warn: 'варто звернути увагу', alert: 'потрібна увага фахівця', info: 'профіль' };

  function gauge(r) {
    const C = 2 * Math.PI * 88;
    const p = r.value === null ? 1 : Math.max(0.02, Math.min(1, r.value / r.max));
    const col = LVL[r.level] || LVL.info;
    return `<div class="gauge"><svg viewBox="0 0 200 200" aria-hidden="true">
        <defs><linearGradient id="gg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22d3ee"/><stop offset=".6" stop-color="#8b5cf6"/><stop offset="1" stop-color="${col}"/></linearGradient></defs>
        <circle cx="100" cy="100" r="88" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="12"/>
        <circle id="arc" cx="100" cy="100" r="88" fill="none" stroke="url(#gg)" stroke-width="12" stroke-linecap="round"
          stroke-dasharray="${C}" stroke-dashoffset="${C}" data-off="${C * (1 - p)}" style="transition:stroke-dashoffset 1.2s cubic-bezier(.2,.8,.2,1);filter:drop-shadow(0 0 8px ${col})"/></svg>
      <div class="val">${r.value === null ? `<b style="font-size:${(r.badge || '').length > 8 ? 22 : 28}px">${esc(r.badge || '')}</b>` : `<b id="cnt">0</b><span>${esc((r.unit || ' з ' + r.max).trim())}</span>`}</div></div>`;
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
    return `<figure class="glass tcircle reveal"><svg viewBox="0 0 400 300" role="img" aria-label="Ваше положення на колі темпераментів">
      <circle cx="${cx}" cy="${cy}" r="${R}" fill="rgba(139,92,246,.06)" stroke="rgba(140,160,255,.3)"/>
      <path d="M${cx - R} ${cy}H${cx + R}M${cx} ${cy - R}V${cy + R}" stroke="rgba(140,160,255,.3)"/>
      ${q('Меланхолік', cx - 60, cy - 50, '#a78bfa')}${q('Холерик', cx + 60, cy - 50, '#fb923c')}
      ${q('Флегматик', cx - 60, cy + 58, '#2dd4bf')}${q('Сангвінік', cx + 60, cy + 58, '#facc15')}
      <text x="${cx}" y="${cy - R - 8}" fill="#97a0c3" font-size="11" text-anchor="middle">емоційний, чутливий</text>
      <text x="${cx}" y="${cy + R + 18}" fill="#97a0c3" font-size="11" text-anchor="middle">врівноважений</text>
      <text x="${cx - R - 6}" y="${cy + 4}" fill="#97a0c3" font-size="11" text-anchor="end">інтроверт</text>
      <text x="${cx + R + 6}" y="${cy + 4}" fill="#97a0c3" font-size="11">екстраверт</text>
      ${p ? `<path d="M${f(p[0])} ${f(p[1])}L${f(x)} ${f(y)}" stroke="#97a0c3" stroke-dasharray="4 4"/><circle cx="${f(p[0])}" cy="${f(p[1])}" r="6" fill="#5d6690"/>` : ''}
      <circle cx="${f(x)}" cy="${f(y)}" r="10" fill="#22d3ee" style="filter:drop-shadow(0 0 8px #22d3ee)"/>
    </svg><figcaption class="note">Ваша точка — блакитна.${
      p
        ? ` Сіра — збережений результат від ${new Date(prev.date).toLocaleDateString('uk-UA', { dateStyle: 'medium' }).replace(/\.$/, '')}.`
        : ' Збережіть результат — наступного разу тут буде видно, як він змінився.'
    } Що ближче точка до центру, то менше виражений тип.</figcaption></figure>`;
  }

  /** «Простою мовою»: що означає результат, що робити, міфи й факти (assets/js/explain.js). */
  function explain(r) {
    const ex = typeof LAB_EXPLAIN !== 'undefined' && (LAB_EXPLAIN[ins.id] || LAB_EXPLAIN[ins.family]);
    if (!ex) return '';
    const steps = r.level === 'ok' ? ex.ok : ex.help;
    return `<section class="glass explain reveal"><h3>Простою мовою</h3><p>${esc(ex.what)}</p>
      <h4>${r.level === 'ok' ? 'Що варто знати' : 'Що можна зробити'}</h4><ul>${steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      ${ex.myths && ex.myths.length ? `<h4>Міфи й факти</h4>${ex.myths.map(([m, f]) => `<p class="myth"><s>${esc(m)}</s><br>${esc(f)}</p>`).join('')}` : ''}</section>`;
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
      <p class="mut"><a href="index.html">← Усі тести</a></p>
      <div class="glass result swap">
        ${gauge(r)}
        <div>
          <span class="eyebrow">${esc(ins.title)} · результат</span><br>
          <span class="chip lvl ${r.level}">${esc(LVL_NAME[r.level] || '')}</span>
          <h2 class="lvl ${r.level}">${esc(r.label)}</h2>
          ${r.text ? `<p>${esc(r.text)}</p>` : ''}
        </div>
      </div>
      ${r.lines.length ? lineList(r.lines) : ''}
      ${r.parts ? `<p class="note">Докладно про кожен результат: ${r.parts.map((x) => `<a href="${pageOf(x.test)}">${esc(INSTRUMENTS[x.test].title)}</a>`).join(', ')}. Під час збереження кожен із трьох результатів записується окремо — так у «Моїх результатах» видно, як змінюється кожен.</p>` : ''}
      ${groups ? `<h3>30 аспектів</h3><p class="note">Кожна риса складається з шести аспектів — розгорніть, щоб побачити подробиці.</p>${groups}` : ''}
      ${r.circle ? circle(r.circle) : ''}
      ${explain(r)}
      ${next.length ? `<p>Рекомендуємо також: ${next.map((x) => `<a href="${pageOf(x)}">${esc(INSTRUMENTS[x].title)}</a>`).join(', ')}.</p>` : ''}
      ${ins.clinical ? '<p class="note">Скринінг не ставить діагноз. Обговоріть результат із сімейним лікарем, психологом або психіатром — і покажіть йому цю сторінку (кнопка «Друк» нижче).</p>' : ''}
      <div class="row no-print" style="margin-top:18px">
        <button class="btn pri" id="save">Зберегти на цьому пристрої</button>
        ${ins.share && window.LabShare ? '<button class="btn" id="share">Поділитися</button>' : ''}
        <button class="btn" id="again">Пройти ще раз</button>
        <button class="btn" id="print">Друк / PDF</button>
      </div>
      <p class="note no-print" id="smsg">Збережений результат видно лише вам — у розділі «Мої результати» на цьому пристрої.</p>
      <p class="note" style="margin-top:18px">Дата: ${new Date().toLocaleString('uk-UA', { dateStyle: 'long', timeStyle: 'short' })}. Джерело: ${esc(ins.source)}</p>`;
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
    document.getElementById('print').onclick = () => print();
    const sh = document.getElementById('share');
    if (sh) sh.onclick = share;
    window.scrollTo(0, 0);
  }

  function share() {
    const r = result;
    const s = r.share || { big: r.label, lines: [] };
    const fam = ins.family ? INSTRUMENTS[ins.family] : ins;
    const temp = ins.id === 'temperament';
    const name = temp ? 'Мій темперамент' : 'Мій тип особистості';
    LabShare.open({
      url: LabShare.SITE + pageOf(fam.id).replace(/\.html$/, ''),
      text: `${name}: ${s.big.toLowerCase()}. А який у тебе? Тест «${fam.title}» на «Пізнай себе»:`,
      card: { kicker: temp ? 'Мій темперамент' : 'Мій тип особистості · Велика п’ятірка', big: s.big, sub: temp ? r.text.split(':')[0] : r.label, lines: s.lines },
    });
  }

  function save() {
    if (saved) return;
    try {
      const rec = (test, r, ans) =>
        LabStore.add({
          test,
          value: r.value,
          max: r.max,
          label: r.label,
          level: r.level,
          details: { answers: ans, lines: r.lines.map((l) => ({ key: l.key, name: l.name, value: l.value, max: l.max })), flags: r.flags },
        });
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
      b.textContent = 'Збережено';
      document.getElementById('smsg').innerHTML = 'Збережено на цьому пристрої. <a href="history.html">Мої результати</a>';
    } catch (e) {
      document.getElementById('smsg').textContent = 'Не вдалося зберегти: браузер не дозволяє запис (можливо, приватний режим).';
    }
  }

  intro();
})();
