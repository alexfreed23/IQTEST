/*
 * Результат у PDF: окремий світлий документ для друку з одного запису (щойно пройдений тест або збережений).
 * PDF створює сам браузер («Зберегти як PDF»), тож текст можна виділити, а дані нікуди не надсилаються.
 * Запис може бути з чужого файлу-копії, тому все, що взято з нього, екранується.
 */
(function (root) {
  const U = root.LAB_LANG.ui;
  const T = U.report;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v) => typeof v === 'number' && Number.isFinite(v);

  /** Повний результат із відповідей. null — відповідей немає або підрахунок відтоді змінився: тоді показуємо збережене. */
  function rescore(rec) {
    try {
      const r = root.LabInstruments.scoreInstrument(rec.test, rec.details.answers);
      return (r.value ?? null) === (rec.value ?? null) ? r : null;
    } catch (e) {
      return null;
    }
  }

  function linesTable(lines) {
    const ok = (Array.isArray(lines) ? lines : []).filter((l) => l && num(l.value) && num(l.max));
    if (!ok.length) return '';
    return `<table class="d-lines">${ok
      .map((l) => {
        const min = num(l.min) ? l.min : 0;
        const p = Math.max(0, Math.min(100, ((l.value - min) / (l.max - min || 1)) * 100));
        return `<tr><td>${esc(l.name || l.key || '')}${l.text ? `<small>${esc(l.text)}</small>` : ''}</td><td class="d-bar"><i><b style="width:${p.toFixed(0)}%"></b></i></td><td class="d-n">${U.of(l.value, l.max)}</td></tr>`;
      })
      .join('')}</table>`;
  }

  function answersTable(ins, answers) {
    let prompt = null;
    const rows = ins.items.map((it, i) => {
      const o = (it.options || ins.options).find((x) => x.v === answers[i]);
      const p = it.prompt || ins.prompt;
      const head = p && p !== prompt ? `<tr><th colspan="3">${esc(p)}</th></tr>` : '';
      prompt = p;
      return `${head}<tr><td class="d-n">${i + 1}</td><td>${esc(it.t)}</td><td class="d-a">${esc(o ? o.t : '—')}</td></tr>`;
    });
    return `<h2>${T.answers}</h2><table class="d-answers">${rows.join('')}</table>`;
  }

  const page = (rec, title, sub, score, label, body, note) => `<header><span>${T.brand}</span><span>${esc(new Date(rec.date).toLocaleString(U.locale, { dateStyle: 'long', timeStyle: 'short' }))}</span></header>
    <h1>${esc(title)}</h1>${sub ? `<p class="d-sub">${esc(sub)}</p>` : ''}
    <div class="d-score">${score === '' ? '' : `<b>${esc(score)}</b>`}<span>${esc(label || '')}</span></div>
    ${body}
    <div class="d-foot">${note ? `<p>${note}</p>` : ''}<p>${T.note}</p></div>`;

  function iqHtml(rec) {
    const Q = root.LAB_LANG.iq;
    const G = root.IQGen;
    const d = rec.details || {};
    const v = Number(rec.value);
    const mode = Object.prototype.hasOwnProperty.call(G.MODES, d.mode) ? G.MODES[d.mode].label : '';
    const lines = (Array.isArray(d.lines) ? d.lines : []).map((l) => Object.assign({}, l, { name: l && Object.prototype.hasOwnProperty.call(Q.domains, l.key) ? Q.domains[l.key].n : l && l.name }));
    const table = linesTable(lines);
    return page(rec, U.history.iq, mode && T.mode(mode), Number.isFinite(v) ? v : '', Number.isFinite(v) ? G.band(v) : rec.label,
      (Number.isFinite(v) ? `<p>${T.percentile(G.pct(v).toFixed(0))}</p>` : '') + (table ? `<h2>${T.abilities}</h2>${table}<p class="d-sub">${Q.result.scaleNote}</p>` : ''), Q.result.note);
  }

  function testHtml(rec, opts) {
    const L = root.LabInstruments;
    const ins = Object.prototype.hasOwnProperty.call(L.INSTRUMENTS, rec.test) ? L.INSTRUMENTS[rec.test] : null;
    const r = ins && rescore(rec);
    const src = r || { text: '', lines: (rec.details && rec.details.lines) || [], flags: (rec.details && rec.details.flags) || [] };
    const has = (f) => Array.isArray(src.flags) && src.flags.includes(f);
    const R = U.run;
    const care = has('safety') ? R.safety : has('support') ? R.support : null;
    const all = root.LAB_LANG.explain || {};
    const ex = ins && (all[ins.id] || all[ins.family]);
    const level = rec.level || (r && r.level);
    const score = num(rec.value) ? (num(rec.max) ? U.of(rec.value, rec.max) : rec.value) : '';
    const body = [
      src.text ? `<p>${esc(src.text)}</p>` : '',
      care ? `<div class="d-care"><b>${care.title}</b><p>${care.text}</p><p>${care.act}</p></div>` : '',
      linesTable(src.lines),
      ...((r && r.groups) || []).map((g) => `<section><h2>${esc(g.name)}</h2>${linesTable(g.lines)}</section>`),
      ex ? `<h2>${R.plain}</h2><p>${esc(ex.what)}</p><h3>${level === 'ok' ? R.knowTitle : R.doTitle}</h3><ul>${(level === 'ok' ? ex.ok : ex.help).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '',
      opts.answers && r ? answersTable(ins, rec.details.answers) : '',
    ].join('');
    return page(rec, ins ? ins.title : rec.test, ins && ins.period ? T.period(ins.period) : '', score, L.labelOf(rec), body, ins ? R.source(esc(ins.source)) : '');
  }

  /** HTML документа. opts.answers — додати запитання й відповіді (типово ні). */
  const html = (rec, opts = {}) => (rec.test === 'iq' ? iqHtml(rec) : testHtml(rec, opts));

  let title = null;
  const clear = () => {
    const el = document.getElementById('print-doc');
    if (el) el.remove();
    document.body.classList.remove('doc-print');
    if (title !== null) document.title = title;
    title = null;
  };
  function mount(rec, opts) {
    clear();
    const el = document.createElement('div');
    el.id = 'print-doc';
    el.innerHTML = html(rec, opts);
    document.body.append(el);
    document.body.classList.add('doc-print');
    // браузер пропонує заголовок сторінки як назву файлу
    title = document.title;
    document.title = `${T.file} — ${el.querySelector('h1').textContent.replace(/[\\/:*?"<>|\s]+/g, ' ')} — ${new Date(rec.date).toLocaleDateString('sv-SE')}`;
  }

  const LabReport = {
    html,
    clear,
    print(rec, opts) {
      mount(rec, opts);
      root.print();
    },
  };
  // Прибираємо документ на наступну дію людини, а не на afterprint: на телефонах ця подія приходить ще до побудови PDF.
  if (typeof document !== 'undefined') for (const e of ['pointerdown', 'keydown']) document.addEventListener(e, clear, true);

  if (typeof module !== 'undefined' && module.exports) module.exports = LabReport;
  root.LabReport = LabReport;
})(typeof window !== 'undefined' ? window : globalThis);
