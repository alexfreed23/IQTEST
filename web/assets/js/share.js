/*
 * «Поділитися результатом»: картинка-картка 1080×1080 (canvas, без сторонніх бібліотек) і кнопки
 * Telegram / Viber / Facebook / копіювати посилання. Нічого не надсилається, доки людина сама не поділиться.
 * Лише для неклінічних тестів (IQ, особистість, темперамент).
 */
(function () {
  const SITE = 'https://piznai-sebe.pages.dev/';

  /** card: { kicker, big, sub, lines: [[name, value, min, max]], color } → Promise<Blob> */
  function drawCard(card) {
    const W = 1080, H = 1080;
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const g = cv.getContext('2d');
    const font = (w, s) => `${w} ${s}px Manrope, "Segoe UI", system-ui, sans-serif`;

    // фон
    g.fillStyle = '#070912';
    g.fillRect(0, 0, W, H);
    const orb = (x, y, r, c) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, c);
      gr.addColorStop(1, 'rgba(7,9,18,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
    };
    orb(160, 140, 520, 'rgba(34,211,238,.28)');
    orb(980, 300, 560, 'rgba(139,92,246,.30)');
    orb(620, 1100, 600, 'rgba(244,114,182,.22)');

    const grad = g.createLinearGradient(80, 0, 1000, 0);
    grad.addColorStop(0, '#22d3ee');
    grad.addColorStop(0.55, '#8b5cf6');
    grad.addColorStop(1, '#f472b6');

    // заголовок
    g.fillStyle = '#97a0c3';
    g.font = font(700, 34);
    g.fillText('ПІЗНАЙ СЕБЕ', 80, 120);
    g.fillStyle = '#eef1ff';
    g.font = font(600, 40);
    g.fillText(card.kicker, 80, 200);

    // головний результат
    let size = 150;
    g.font = font(800, size);
    while (g.measureText(card.big).width > 920 && size > 60) g.font = font(800, (size -= 6));
    g.fillStyle = grad;
    g.fillText(card.big, 76, 200 + size + 20);
    let y = 200 + size + 90;
    if (card.sub) {
      g.fillStyle = '#c9cff0';
      g.font = font(500, 38);
      y = wrap(g, card.sub, 80, y, 920, 50) + 30;
    }

    // смуги рис
    const lines = (card.lines || []).slice(0, 6);
    const room = 900 - y;
    const step = lines.length ? Math.min(110, room / lines.length) : 0;
    lines.forEach(([name, v, min, max], k) => {
      const ly = y + k * step + 30;
      g.fillStyle = '#eef1ff';
      g.font = font(600, 32);
      g.fillText(name, 80, ly);
      g.fillStyle = '#97a0c3';
      g.textAlign = 'right';
      g.fillText(String(v), 1000, ly);
      g.textAlign = 'left';
      g.fillStyle = 'rgba(255,255,255,.09)';
      round(g, 80, ly + 16, 920, 16, 8);
      g.fill();
      g.fillStyle = grad;
      round(g, 80, ly + 16, Math.max(16, (920 * (v - min)) / (max - min)), 16, 8);
      g.fill();
    });

    // підвал
    g.fillStyle = '#eef1ff';
    g.font = font(700, 36);
    g.fillText('А який результат у тебе?', 80, 990);
    g.fillStyle = '#22d3ee';
    g.font = font(600, 32);
    g.fillText(SITE.replace(/^https:\/\/|\/$/g, ''), 80, 1036);
    return new Promise((res) => cv.toBlob(res, 'image/png'));
  }

  function wrap(g, text, x, y, w, lh) {
    let line = '';
    for (const word of text.split(' ')) {
      const t = line ? line + ' ' + word : word;
      if (g.measureText(t).width > w && line) {
        g.fillText(line, x, y);
        line = word;
        y += lh;
      } else line = t;
    }
    if (line) g.fillText(line, x, y);
    return y;
  }

  function round(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  /** opts: { text, url, card } — відкриває вікно «Поділитися». */
  async function open(opts) {
    const url = opts.url || SITE;
    const text = opts.text;
    const blob = await drawCard(opts.card);
    const file = new File([blob], 'piznai-sebe.png', { type: 'image/png' });
    const img = URL.createObjectURL(blob);
    const enc = encodeURIComponent;
    const dlg = document.createElement('dialog');
    dlg.className = 'share-dlg glass';
    const canFiles = navigator.canShare && navigator.canShare({ files: [file] });
    dlg.innerHTML = `<form method="dialog" class="share-x"><button class="btn sm" aria-label="Закрити">✕</button></form>
      <h2>Поділитися результатом</h2>
      <img src="${img}" alt="Картка з результатом" width="540" height="540">
      <div class="row share-row">
        ${canFiles ? '<button class="btn pri" data-a="native">Поділитися картинкою</button>' : ''}
        <a class="btn" target="_blank" rel="noopener" href="https://t.me/share/url?url=${enc(url)}&text=${enc(text)}">Telegram</a>
        <a class="btn" href="viber://forward?text=${enc(text + ' ' + url)}">Viber</a>
        <a class="btn" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${enc(url)}">Facebook</a>
        <button class="btn" data-a="copy">Копіювати текст</button>
        <a class="btn" download="piznai-sebe.png" href="${img}">Завантажити картинку</a>
      </div>
      <p class="note" data-msg>Діліться лише тим, чим хочете: ваші відповіді не потрапляють ні в картинку, ні в посилання.</p>`;
    document.body.append(dlg);
    const msg = (t) => (dlg.querySelector('[data-msg]').textContent = t);
    dlg.addEventListener('click', async (e) => {
      const a = e.target.dataset && e.target.dataset.a;
      if (e.target === dlg) dlg.close();
      if (a === 'copy') {
        navigator.clipboard.writeText(text + ' ' + url).then(() => msg('Скопійовано — вставте в чат чи допис.'), () => msg(text + ' ' + url));
      } else if (a === 'native') {
        try {
          await navigator.share({ files: [file], text: text + ' ' + url });
        } catch (err) {
          /* скасовано */
        }
      }
    });
    dlg.addEventListener('close', () => {
      URL.revokeObjectURL(img);
      dlg.remove();
    });
    dlg.showModal();
  }

  window.LabShare = { open, drawCard, SITE };
})();
