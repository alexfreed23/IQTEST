/* Головна: малюнок у першому екрані й каталог тестів. */
(function () {
  // нейромережа в першому екрані: вузли на кільцях і зв'язки, що пульсують
  const net = document.getElementById('net');
  const nodes = [];
  [[96, 6, 0], [132, 9, 0.3], [172, 12, 0.1]].forEach(([r, n, off]) => {
    for (let k = 0; k < n; k++) {
      const a = (k / n + off) * Math.PI * 2;
      nodes.push([Math.cos(a) * r, Math.sin(a) * r, r]);
    }
  });
  const colors = ['#22d3ee', '#8b5cf6', '#f472b6'];
  let h = '';
  nodes.forEach(([x, y, r], k) => {
    const near = nodes.map((m, j) => [j, Math.hypot(m[0] - x, m[1] - y)]).filter(([j, d]) => j > k && d < 82).slice(0, 2);
    near.forEach(([j]) => {
      const dur = (3 + (k % 5)).toFixed(1);
      h += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${nodes[j][0].toFixed(1)}" y2="${nodes[j][1].toFixed(1)}" stroke="url(#hg)" stroke-width=".9" opacity=".35"><animate attributeName="opacity" values=".12;.7;.12" dur="${dur}s" begin="${(k * 0.37).toFixed(2)}s" repeatCount="indefinite"/></line>`;
    });
    const c = colors[k % 3];
    h += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r > 150 ? 3 : 4}" fill="${c}"><animate attributeName="r" values="${r > 150 ? '2.4;4;2.4' : '3;5.5;3'}" dur="${(2.4 + (k % 4) * 0.7).toFixed(1)}s" begin="${(k * 0.21).toFixed(2)}s" repeatCount="indefinite"/></circle>`;
  });
  net.innerHTML = h;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) document.querySelectorAll('.hero-art animate, .hero-art animateTransform').forEach((a) => a.remove());

  // каталог
  const C = LAB_LANG.ui.home;
  const { INSTRUMENTS, GROUPS, pageOf } = LabInstruments;
  const listed = Object.values(INSTRUMENTS).filter((x) => !x.family || x.family === x.id);
  document.getElementById('ntests').textContent = listed.length + 1;
  const arrow = '<svg class="go" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const card = (href, id, title, text, meta) =>
    `<a class="card reveal" href="${href}" style="--c:${LAB_UI[id].c}"><span class="ic">${labIcon(id)}</span>${arrow}<h3>${esc(title)}</h3><p>${esc(text)}</p><div class="meta">${meta}</div></a>`;
  document.getElementById('catalog').innerHTML = GROUPS.map((g, gi) => {
    let cards = '';
    if (g.id === 'mind') {
      cards += card('iq.html', 'iq', C.iq.title, C.iq.text, C.iq.meta);
    }
    for (const ins of listed.filter((x) => x.group === g.id)) {
      const fam = ins.family ? Object.values(INSTRUMENTS).filter((x) => x.family === ins.family).map((x) => x.items.length).sort((a, b) => a - b) : null;
      cards += card(pageOf(ins.id), ins.id, ins.title, ins.short,
        `<span>${C.minutes(ins.minutes)}</span><span>${fam ? C.versions(fam) : C.questions(ins.items.length)}</span>${ins.adult ? '<span class="tag">18+</span>' : ''}${ins.clinical ? `<span class="tag hot">${C.screening}</span>` : ''}`);
    }
    return `<div class="group"><div class="group-head reveal"><div><span class="eyebrow">${String(gi + 1).padStart(2, '0')}</span><h2>${esc(g.title)}</h2></div><p>${esc(g.text)}</p></div><div class="grid">${cards}</div></div>`;
  }).join('');
  labReveal();
})();
