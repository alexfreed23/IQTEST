/* Проходження опитувальника: вступ → по одному запитанню → результат. */
(function () {
  const { INSTRUMENTS, scoreInstrument } = LabInstruments;
  const stage = document.getElementById('stage');
  const id = new URLSearchParams(location.search).get('t');
  const ins = INSTRUMENTS[id];

  if (!ins) {
    stage.innerHTML = '<h1>Тест не знайдено</h1><p><a href="index.html">До списку тестів</a></p>';
    return;
  }
  document.title = ins.title + ' — Лабораторія';

  let answers = [];
  let i = 0;
  let result = null;
  let saved = false;

  const SAFETY = `<div class="notice alert" role="alert"><h3>Ви не наодинці</h3>
    <p>Ви відповіли, що вам траплялися думки про смерть або про те, щоб заподіяти собі шкоду. Такі думки бувають у багатьох людей у важкий період, і з ними можна впоратися — з підтримкою.</p>
    <p><b>Якщо є безпосередня небезпека — телефонуйте 112 або 103.</b> Якщо такі думки повторюються — розкажіть близькій людині, якій довіряєте, і зверніться до сімейного лікаря, психіатра або психотерапевта найближчими днями.</p>
    <p style="margin:0"><a href="help.html">Де шукати допомогу</a></p></div>`;

  function intro() {
    const u = (typeof LAB_UI !== 'undefined' && LAB_UI[ins.id]) || { c: '#22d3ee' };
    stage.innerHTML = `<p class="mut"><a href="index.html">← Усі тести</a></p>
      <div class="card swap" style="--c:${u.c};display:inline-flex;padding:0;border:0;background:none;backdrop-filter:none"><span class="ic" style="width:64px;height:64px">${typeof labIcon === 'function' ? labIcon(ins.id) : ''}</span></div>
      <h1 class="swap">${esc(ins.title)}</h1>
      <p class="lead">${esc(ins.short)}</p>
      <p>${ins.items.length} запитань, приблизно ${ins.minutes} хв.${ins.period ? ' Відповідайте про <b>' + esc(ins.period) + '</b>.' : ''}</p>
      ${ins.clinical ? `<div class="notice"><p>Це скринінговий опитувальник для дорослих (18+). Він показує, чи варто звернутися до фахівця, але <b>не ставить діагноз</b>.</p>
        <p style="margin:0">Відповідайте так, як є насправді, а не як «правильно». Відповіді нікуди не надсилаються.</p></div>` : ''}
      ${ins.license ? `<p class="note">${esc(ins.license)}</p>` : ''}
      <div class="row" style="margin-top:20px"><button class="btn pri" id="go">Почати</button></div>
      <p class="note" style="margin-top:22px">Джерело: ${esc(ins.source)}</p>`;
    document.getElementById('go').onclick = () => {
      answers = [];
      i = 0;
      question();
    };
    document.getElementById('go').focus();
  }

  function question() {
    const it = ins.items[i];
    const prev = stage.querySelector('.progress i');
    const from = prev ? prev.style.width : '0%';
    stage.innerHTML = `<div class="qhead"><span>${esc(ins.title)}</span><span>${String(i + 1).padStart(2, '0')} / ${String(ins.items.length).padStart(2, '0')}</span></div>
      <div class="progress" aria-hidden="true"><i style="width:${from}"></i></div>
      <div class="glass qcard swap">
        <p class="mut" style="margin:0;font-size:15px">${esc(ins.prompt)}${ins.period ? ` <span class="tag">${esc(ins.period)}</span>` : ''}</p>
        <p class="q" id="qt">${esc(it.t)}</p>${it.hint ? `<p class="hint">${esc(it.hint)}</p>` : ''}
        <div class="opts" role="group" aria-labelledby="qt">
          ${ins.options.map((o, k) => `<button class="opt" data-v="${o.v}" aria-pressed="${answers[i] === o.v}"><kbd>${k + 1}</kbd>${esc(o.t)}</button>`).join('')}
        </div>
      </div>
      <div class="row" style="margin-top:18px"><button class="btn sm" id="back" ${i === 0 ? 'disabled' : ''}>← Назад</button>
        <span class="note">Клавіші 1–${ins.options.length} — відповідь, Backspace — назад</span></div>`;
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

  function pick(v) {
    answers[i] = v;
    if (i < ins.items.length - 1) {
      i++;
      question();
    } else {
      finish();
    }
  }

  document.addEventListener('keydown', (e) => {
    if (!stage.querySelector('.opt') || e.ctrlKey || e.altKey || e.metaKey) return;
    const n = Number(e.key);
    if (n >= 1 && n <= ins.options.length) {
      e.preventDefault();
      pick(ins.options[n - 1].v);
    } else if (e.key === 'Backspace' && i > 0) {
      e.preventDefault();
      i--;
      question();
    }
  });

  function meter(v, min, max) {
    const p = Math.max(0, Math.min(100, ((v - min) / (max - min)) * 100));
    return `<div class="meter" aria-hidden="true"><i data-w="${p}"></i></div>`;
  }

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

  function finish() {
    result = scoreInstrument(ins.id, answers);
    saved = false;
    const r = result;
    const safety = r.flags.includes('safety');
    const lines = r.lines.length
      ? `<div class="lines">${r.lines
          .map(
            (l) => `<div class="l"><div class="top"><span>${esc(l.name)}</span><span>${l.value} з ${l.max}</span></div>
            ${meter(l.value, l.min, l.max)}${l.text ? `<span class="note">${esc(l.text)}</span>` : ''}</div>`
          )
          .join('')}</div>`
      : '';
    const next = (r.next || []).filter((x) => INSTRUMENTS[x]);
    stage.innerHTML = `${safety ? SAFETY : ''}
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
      ${lines}
      ${next.length ? `<p>Рекомендуємо також: ${next.map((x) => `<a href="test.html?t=${x}">${esc(INSTRUMENTS[x].title)}</a>`).join(', ')}.</p>` : ''}
      ${ins.clinical ? '<p class="note">Скринінг не ставить діагноз. Обговоріть результат із сімейним лікарем, психологом або психіатром — і покажіть йому цю сторінку (кнопка «Друк» нижче).</p>' : ''}
      <div class="row no-print" style="margin-top:18px">
        <button class="btn pri" id="save">Зберегти на цьому пристрої</button>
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
      })
    );
    document.getElementById('save').onclick = save;
    document.getElementById('again').onclick = intro;
    document.getElementById('print').onclick = () => print();
    window.scrollTo(0, 0);
  }

  function save() {
    if (saved) return;
    try {
      LabStore.add({
        test: ins.id,
        value: result.value,
        max: result.max,
        label: result.label,
        level: result.level,
        details: { answers, lines: result.lines.map((l) => ({ key: l.key, name: l.name, value: l.value, max: l.max })), flags: result.flags },
      });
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
