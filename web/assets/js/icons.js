/* Іконки й кольори тестів (лінійні SVG у стилі Lucide). */
const LAB_UI = {
  iq: { c: '#22d3ee', i: '<path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 4.44-2.54Z"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-4.44-2.54Z"/>' },
  bigfive: { c: '#a78bfa', i: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="3.5" r="1.5"/><circle cx="20" cy="9.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/><circle cx="7" cy="19.5" r="1.5"/><circle cx="4" cy="9.5" r="1.5"/><path d="M12 5v4M18.6 10.1l-3.8 1.2M16.2 18.2l-2.4-3.4M7.8 18.2l2.4-3.4M5.4 10.1l3.8 1.2"/>' },
  temperament: { c: '#2dd4bf', i: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/><circle cx="16.5" cy="7.5" r="1.6"/><circle cx="7.5" cy="16.5" r="1.6"/>' },
  swls: { c: '#facc15', i: '<path d="M12 21s-7-4.4-9.3-9A5.2 5.2 0 0 1 12 6.6 5.2 5.2 0 0 1 21.3 12C19 16.6 12 21 12 21Z"/>' },
  rses: { c: '#e879f9', i: '<path d="m12 2 3 6.3 6.9.8-5.1 4.8 1.4 6.8L12 17.3l-6.2 3.4 1.4-6.8L2.1 9.1 9 8.3Z"/>' },
  checkup: { c: '#38bdf8', i: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v2h6V3M9 11l2 2 4-4M9 17h6"/>' },
  pss: { c: '#f87171', i: '<path d="M13 2 4 14h7l-1 8 9-12h-7Z"/>' },
  cbi: { c: '#fdba74', i: '<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2M5 10v4"/>' },
  pcl5: { c: '#93c5fd', i: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="M9 12h6"/>' },
  who5: { c: '#34d399', i: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>' },
  gad7: { c: '#fbbf24', i: '<path d="M2 12h3l2.5-6 4 13 3-9 2 4H22"/>' },
  phq9: { c: '#f472b6', i: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/><path d="M8 22l1-2M12 22l1-2M16 22l1-2"/>' },
  asrs: { c: '#fb923c', i: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/><path d="M22 2 13.5 10.5"/>' },
  aq10: { c: '#c084fc', i: '<path d="M9 3h6v4a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2Z"/><path d="M4 13a3 3 0 0 1 3-3h3v4a3 3 0 0 1-6 0ZM20 13a3 3 0 0 0-3-3h-3v4a3 3 0 0 0 6 0Z"/><path d="M12 17v4"/>' },
  /*<ocir>*/
  ocir: { c: '#60a5fa', i: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M12 8v4l3 2"/>' },
  /*</ocir>*/
};
function labIcon(id) {
  const u = LAB_UI[id] || LAB_UI.iq;
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${u.i}</svg>`;
}
