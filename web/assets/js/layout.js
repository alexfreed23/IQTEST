/* Спільні шапка, фон, підвал і анімації сторінок. */
(function () {
  const here = location.pathname.split('/').pop() || 'index.html';
  const links = [
    ['index.html', 'Тести'],
    ['istoriia.html', 'Історія й норма'],
    ['history.html', 'Мої результати'],
    ['help.html', 'Допомога'],
  ];
  const logo = `<svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22d3ee"/><stop offset=".6" stop-color="#8b5cf6"/><stop offset="1" stop-color="#f472b6"/></linearGradient></defs>
    <circle cx="13" cy="13" r="11.5" fill="none" stroke="url(#lg)" stroke-width="1.6"/><circle cx="13" cy="13" r="3.2" fill="url(#lg)"/>
    <circle cx="13" cy="4" r="1.6" fill="#22d3ee"/><circle cx="21" cy="17" r="1.6" fill="#8b5cf6"/><circle cx="5" cy="17" r="1.6" fill="#f472b6"/>
    <path d="M13 5.6v4.2M19.6 16.2l-3.6-1.9M6.4 16.2l3.6-1.9" stroke="url(#lg)" stroke-width="1.2"/></svg>`;

  const orbs = document.createElement('div');
  orbs.className = 'orbs';
  orbs.setAttribute('aria-hidden', 'true');
  orbs.innerHTML = '<i></i><i></i><i></i>';
  document.body.prepend(orbs);

  const nav = document.createElement('nav');
  nav.className = 'top';
  nav.innerHTML =
    `<div class="wrap"><a class="logo" href="index.html">${logo}Пізнай себе</a>` +
    links.map(([h, t]) => `<a class="l" href="${h}"${h === here ? ' aria-current="page"' : ''}>${t}</a>`).join('') +
    '</div>';
  const warn = document.createElement('div');
  warn.className = 'notpro';
  warn.innerHTML = '<div class="wrap"><b>Не професійний тест.</b> Тести для інтересу й самоперевірки, а не професійна психологічна чи медична діагностика. Результати орієнтовні: IQ-бал не нормований на вибірці людей, переклади опитувальників неофіційні. <a href="privacy.html">Докладніше</a></div>';
  document.body.prepend(nav);
  nav.after(warn);

  const f = document.createElement('footer');
  f.className = 'band';
  f.innerHTML =
    '<div class="wrap"><p>Пізнай себе — пізнавальний проєкт для самоперевірки, не професійний тест. Результати орієнтовні, не є діагнозом і не замінюють консультацію лікаря чи психолога. ' +
    'Відповіді нікуди не надсилаються; результати зберігаються лише на цьому пристрої. <a href="privacy.html">Конфіденційність і умови</a></p>' +
    '<p style="margin:0">Якщо вам загрожує небезпека або ви думаєте про те, щоб заподіяти собі шкоду, — телефонуйте <b>112</b> або <b>103</b>. <a href="help.html">Де ще шукати допомогу</a></p></div>';
  document.body.append(f);

  // поява блоків під час прокручування
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))), { threshold: 0.12 })
    : null;
  window.labReveal = (root) => {
    (root || document).querySelectorAll('.reveal:not(.in)').forEach((el, k) => {
      el.style.transitionDelay = Math.min(k % 6, 5) * 60 + 'ms';
      io ? io.observe(el) : el.classList.add('in');
    });
  };
  // підсвітка картки за курсором
  document.addEventListener('pointermove', (e) => {
    const c = e.target.closest && e.target.closest('.card');
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', e.clientX - r.left + 'px');
    c.style.setProperty('--my', e.clientY - r.top + 'px');
  });
  document.addEventListener('DOMContentLoaded', () => window.labReveal());
})();

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* Плавний відлік числа від 0 до значення. */
function countUp(el, to, ms = 1100) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return (el.textContent = to);
  const t0 = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - t0) / ms);
    el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
