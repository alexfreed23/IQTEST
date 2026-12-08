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
    stage.innerHTML = `<p class="mut"><a href="index.html">← Усі тести</a></p>
      <h1>${esc(ins.title)}</h1>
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
    stage.innerHTML = `<div class="row" style="justify-content:space-between"><span class="mut">Запитання ${i + 1} з ${ins.items.length}</span>
        ${ins.period ? `<span class="mut">${esc(ins.period)}</span>` : ''}</div>
      <div class="progress" aria-hidden="true"><i style="width:${(i / ins.items.length) * 100}%"></i></div>
      <p class="mut" style="margin:0">${esc(ins.prompt)}</p>
      <p class="q" id="qt">${esc(it.t)}</p>
      <div class="opts" role="group" aria-labelledby="qt">
        ${ins.options.map((o, k) => `<button class="opt" data-v="${o.v}" aria-pressed="${answers[i] === o.v}"><kbd>${k + 1}</kbd>${esc(o.t)}</button>`).join('')}
      </div>
      <div class="row" style="margin-top:18px"><button class="btn sm" id="back" ${i === 0 ? 'disabled' : ''}>← Назад</button>
        <span class="note">Можна відповідати клавішами 1–${ins.options.length}</span></div>`;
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
    return `<div class="meter" aria-hidden="true"><i style="width:${p}%"></i></div>`;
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
      <p class="mut" style="margin:0">${esc(ins.title)} · результат</p>
      ${r.value !== null ? `<div class="score"><span class="num">${r.value}</span><span class="mut">${r.unit || ' з ' + r.max}</span></div>${meter(r.value, 0, r.max)}` : ''}
      <h2 class="lvl ${r.level}" style="margin-top:10px">${esc(r.label)}</h2>
      ${r.text ? `<p>${esc(r.text)}</p>` : ''}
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
