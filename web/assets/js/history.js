/* «Мої результати»: таблиця, графіки, копія у файл, звіт для лікаря. */
(function () {
  const U = LAB_LANG.ui;
  const TXT = U.history;
  const { INSTRUMENTS, labelOf } = LabInstruments;
  const list = document.getElementById('list');
  const msg = (t) => (document.getElementById('msg').textContent = t);
  const title = (t) => (t === 'iq' ? TXT.iq : INSTRUMENTS[t] ? INSTRUMENTS[t].title : t);

  const periodDays = () => Number(document.getElementById('period').value);
  const inPeriod = (r) => !periodDays() || Date.now() - new Date(r.date).getTime() <= periodDays() * 864e5;
  const fmtD = (d) => new Date(d).toLocaleDateString(U.locale, { dateStyle: 'medium' }).replace(/\.$/, '');

  /** Графік бала в часі для одного тесту (лише числові результати, від двох записів). */
  function chart(test, recs) {
    const pts = recs.slice().reverse();
    const max = pts[0].max || Math.max(...pts.map((r) => r.value), 1);
    const W = 640, H = 170, L = 34, B = 26, T = 12, Rr = 14;
    const t0 = new Date(pts[0].date).getTime(), t1 = new Date(pts[pts.length - 1].date).getTime();
    const x = (r) => L + (t1 === t0 ? (W - L - Rr) / 2 : ((new Date(r.date).getTime() - t0) / (t1 - t0)) * (W - L - Rr));
    const y = (v) => T + (1 - v / max) * (H - T - B);
    const COL = { ok: '#34d399', mild: '#facc15', warn: '#fb923c', alert: '#fb7185', info: '#22d3ee' };
    const path = pts.map((r, k) => (k ? 'L' : 'M') + x(r).toFixed(1) + ' ' + y(r.value).toFixed(1)).join('');
    const first = pts[0].value, last = pts[pts.length - 1].value;
    const d = last - first;
    return `<figure class="glass hchart"><figcaption><b>${esc(title(test))}</b>
        <span class="note">${TXT.trend(pts.length, esc(last), pts[0].max, d, fmtD(pts[0].date))}</span></figcaption>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${TXT.chartLabel(esc(title(test)))}">
        ${[0, 0.5, 1].map((f) => `<line x1="${L}" x2="${W - Rr}" y1="${y(max * f)}" y2="${y(max * f)}" stroke="rgba(140,160,255,.15)"/><text x="${L - 6}" y="${y(max * f) + 4}" text-anchor="end" font-size="11" fill="#97a0c3">${Math.round(max * f)}</text>`).join('')}
        <path d="${path}" fill="none" stroke="#8b5cf6" stroke-width="2.5"/>
        ${pts.map((r) => `<circle cx="${x(r).toFixed(1)}" cy="${y(r.value).toFixed(1)}" r="5" fill="${COL[r.level] || COL.info}"><title>${esc(fmtD(r.date))}: ${esc(r.value)} — ${esc(labelOf(r) || '')}</title></circle>`).join('')}
        <text x="${L}" y="${H - 6}" font-size="11" fill="#97a0c3">${esc(fmtD(pts[0].date))}</text>
        <text x="${W - Rr}" y="${H - 6}" font-size="11" fill="#97a0c3" text-anchor="end">${esc(fmtD(pts[pts.length - 1].date))}</text>
      </svg></figure>`;
  }

  function renderCharts(rows) {
    const by = {};
    rows.filter((r) => typeof r.value === 'number').forEach((r) => (by[r.test] = by[r.test] || []).push(r));
    const html = Object.keys(by).filter((t) => by[t].length >= 2).map((t) => chart(t, by[t])).join('');
    document.getElementById('charts').innerHTML = html
      ? TXT.chartsHead + '<div class="hgrid">' + html + '</div>'
      : '';
  }

  function render() {
    const rows = LabStore.all().filter(inPeriod);
    renderCharts(rows);
    if (!rows.length) {
      list.innerHTML = '<div class="notice"><p style="margin:0">' + (LabStore.all().length ? TXT.emptyPeriod : TXT.empty) + '</p></div>';
      return;
    }
    list.innerHTML = `<table class="hist"><thead><tr><th>${TXT.cols.date}</th><th>${TXT.cols.test}</th><th>${TXT.cols.score}</th><th>${TXT.cols.verdict}</th><th class="no-print"></th></tr></thead><tbody>
      ${rows
        .map((r) => {
          const d = new Date(r.date).toLocaleString(U.locale, { dateStyle: 'medium', timeStyle: 'short' });
          const v = r.value === null || r.value === undefined ? '—' : r.max ? U.of(r.value, r.max) : r.value;
          return `<tr><td>${esc(d)}</td><td><a href="${r.test === 'iq' ? 'iq.html' : LabInstruments.pageOf(r.test)}">${esc(title(r.test))}</a></td>
            <td>${esc(v)}</td><td class="lvl ${esc(r.level || '')}">${esc(labelOf(r) || '')}</td>
            <td class="no-print acts"><button class="btn sm" data-pdf="${esc(r.id)}" aria-label="${TXT.pdfLabel}">${TXT.pdf}</button> <button class="btn sm" data-del="${esc(r.id)}" aria-label="${TXT.deleteLabel}">${TXT.delete}</button></td></tr>`;
        })
        .join('')}</tbody></table>`;
    list.querySelectorAll('[data-pdf]').forEach(
      (b) =>
        (b.onclick = () => {
          const r = rows.find((x) => String(x.id) === b.dataset.pdf);
          msg(U.report.hint);
          LabReport.print(r, { answers: document.getElementById('pdfAns').checked });
        })
    );
    list.querySelectorAll('[data-del]').forEach(
      (b) =>
        (b.onclick = () => {
          LabStore.remove(b.dataset.del);
          render();
          msg(TXT.deleted);
        })
    );
  }

  document.getElementById('export').onclick = () => {
    const blob = new Blob([LabStore.exportJson()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = TXT.file + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    URL.revokeObjectURL(a.href);
    msg(TXT.exported);
  };
  document.getElementById('import').onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const n = LabStore.importJson(await f.text());
      render();
      msg(n ? TXT.restored(n) : TXT.nothingNew);
    } catch (err) {
      msg(TXT.readFailed + err.message);
    }
    e.target.value = '';
  };
  document.getElementById('clear').onclick = () => {
    if (confirm(TXT.confirmClear)) {
      LabStore.clear();
      render();
      msg(TXT.cleared);
    }
  };
  document.getElementById('period').onchange = render;
  document.getElementById('report').onclick = () => {
    const sel = document.getElementById('period');
    document.getElementById('rhead').innerHTML = `<h2>${TXT.reportTitle}</h2>
      <p>${TXT.period(esc(sel.options[sel.selectedIndex].text), esc(new Date().toLocaleString(U.locale, { dateStyle: 'long', timeStyle: 'short' })))}</p>
      <p class="note">${TXT.reportNote}</p>`;
    print();
  };
  render();
})();
