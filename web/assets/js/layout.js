/* Спільні шапка й підвал сторінок. */
(function () {
  const here = location.pathname.split('/').pop() || 'index.html';
  const links = [
    ['index.html', 'Тести'],
    ['history.html', 'Мої результати'],
    ['help.html', 'Де шукати допомогу'],
  ];
  const nav = document.createElement('nav');
  nav.className = 'top';
  nav.innerHTML =
    '<div class="wrap"><b><a href="index.html">Лабораторія</a></b>' +
    links.map(([h, t]) => `<a href="${h}"${h === here ? ' aria-current="page"' : ''}>${t}</a>`).join('') +
    '</div>';
  document.body.prepend(nav);

  const f = document.createElement('footer');
  f.className = 'band';
  f.innerHTML =
    '<div class="wrap"><p>Лабораторія — освітній проєкт для самоперевірки. Результати не є діагнозом і не замінюють консультацію лікаря чи психолога. ' +
    'Відповіді й результати зберігаються лише на цьому пристрої, якщо ви самі їх збережете, і нікуди не надсилаються.</p>' +
    '<p>Якщо вам загрожує небезпека або ви думаєте про те, щоб заподіяти собі шкоду, — телефонуйте <b>112</b> або <b>103</b>. <a href="help.html">Де ще шукати допомогу</a></p></div>';
  document.body.append(f);
})();

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
