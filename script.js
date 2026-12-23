// ---------- Mobile nav toggle ----------
const navToggle = document.getElementById('navtoggle');
const chapterNav = document.getElementById('chapternav');
navToggle.addEventListener('click', () => {
  chapterNav.classList.toggle('open');
});

// ---------- Scrollspy ----------
const navItems = document.querySelectorAll('#navlist li');
const sections = Array.from(navItems).map(item =>
  document.getElementById(item.dataset.target)
);

navItems.forEach(item => {
  item.addEventListener('click', () => {
    const target = document.getElementById(item.dataset.target);
    if (target) target.scrollIntoView({ behavior: 'smooth' });
    chapterNav.classList.remove('open');
  });
});

const spyObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    const idx = sections.indexOf(entry.target);
    if (idx === -1) return;
    if (entry.isIntersecting) {
      navItems.forEach(i => i.classList.remove('active'));
      navItems[idx].classList.add('active');
    }
  });
}, { rootMargin: '-40% 0px -50% 0px', threshold: 0 });

sections.forEach(sec => { if (sec) spyObserver.observe(sec); });

// ---------- Score calculator ----------
const pillars = [
  { key: 'ernaehrung', label: 'Ernährung' },
  { key: 'bewegung', label: 'Bewegung' },
  { key: 'schlaf', label: 'Schlaf' },
  { key: 'zellgifte', label: 'Zellgifte meiden' },
  { key: 'stress', label: 'Stressmanagement' },
  { key: 'soziales', label: 'Soziale Bindungen' },
];

const scoreNumberEl = document.getElementById('scoreNumber');
const scoreVerdictEl = document.getElementById('scoreVerdict');
const gaugeFillEl = document.getElementById('gaugeFill');
const pillarBarsEl = document.getElementById('pillarBars');

// build pillar bar rows once
pillars.forEach(p => {
  const row = document.createElement('div');
  row.className = 'pillar-bar-row';
  row.innerHTML = `
    <span class="pillar-bar-label">${p.label}</span>
    <span class="pillar-bar-track"><span class="pillar-bar-fill" id="fill_${p.key}"></span></span>
    <span class="pillar-bar-val" id="val_${p.key}"></span>
  `;
  pillarBarsEl.appendChild(row);
});

const GAUGE_CIRCUMFERENCE = 251; // matches path length approximation for the semicircle

function computeScore() {
  let total = 0;
  pillars.forEach(p => {
    const input = document.getElementById(`q_${p.key}`);
    const val = parseInt(input.value, 10); // 0..4
    const pct = Math.round((val / 4) * 100);
    total += val;

    const fill = document.getElementById(`fill_${p.key}`);
    const valLabel = document.getElementById(`val_${p.key}`);
    if (fill) fill.style.width = pct + '%';
    if (valLabel) valLabel.textContent = pct + '%';
  });

  const maxTotal = pillars.length * 4; // 24
  const score = Math.round((total / maxTotal) * 100);

  scoreNumberEl.textContent = score;

  const offset = GAUGE_CIRCUMFERENCE - (GAUGE_CIRCUMFERENCE * score / 100);
  gaugeFillEl.style.strokeDashoffset = offset;

  let color = 'var(--coral)';
  let verdict = 'Hier liegt einiges an Potenzial — schon kleine Änderungen in ein bis zwei Bereichen können viel bewirken.';
  if (score >= 80) {
    color = 'var(--teal)';
    verdict = 'Ein starkes Exposom. Deine sechs Hebel arbeiten größtenteils für deine Zellen, nicht gegen sie.';
  } else if (score >= 55) {
    color = 'var(--gold)';
    verdict = 'Solide Basis mit Luft nach oben — such dir den schwächsten Bereich unten als nächsten Fokus aus.';
  } else if (score >= 35) {
    color = 'var(--gold)';
    verdict = 'Dein Exposom liegt im Mittelfeld — es gibt konkrete Stellschrauben in den Bereichen unten.';
  }
  gaugeFillEl.style.stroke = color;
  scoreVerdictEl.textContent = verdict;
}

document.querySelectorAll('#scoreForm input[type="range"]').forEach(input => {
  input.addEventListener('input', computeScore);
});

computeScore();

// ---------- Anmeldung mit Kalender ----------
const BOOKING_EMAIL = 'daniel64@bluewin.ch';
const form = document.getElementById('bookingForm');
const statusEl = document.getElementById('bookingStatus');
const pad = n => String(n).padStart(2, '0');
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = new Date(); today.setHours(0, 0, 0, 0);
let month = new Date(today.getFullYear(), today.getMonth(), 1);
let day = null, time = null;

function freeSlots(d) {
  if (d <= today || BELEGT.includes(key(d))) return [];
  return (ZEITEN[d.getDay()] || []).filter(t => t >= '08:00' && t < '17:00' && !BELEGT.includes(`${key(d)} ${t}`));
}
function button(text, pressed, onClick) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = text;
  b.setAttribute('aria-pressed', pressed);
  b.addEventListener('click', onClick);
  return b;
}
function render() {
  document.getElementById('calTitle').textContent = month.toLocaleDateString('de-CH', { month: 'long', year: 'numeric' });
  document.getElementById('calPrev').disabled = month <= today;
  const grid = document.getElementById('calGrid');
  grid.replaceChildren(...['Mo','Di','Mi','Do','Fr','Sa','So'].map(n => Object.assign(document.createElement('span'), { textContent: n })));
  for (let i = (month.getDay() + 6) % 7; i > 0; i--) grid.append(document.createElement('span'));
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  for (let n = 1; n <= days; n++) {
    const d = new Date(month.getFullYear(), month.getMonth(), n);
    const b = button(n, day !== null && key(d) === key(day), () => { day = d; time = null; render(); });
    b.disabled = freeSlots(d).length === 0;
    grid.append(b);
  }
  if (!day) return;
  document.getElementById('slotTitle').textContent = 'Freie Zeiten am ' + day.toLocaleDateString('de-CH', { weekday: 'long', day: 'numeric', month: 'long' });
  document.getElementById('slots').replaceChildren(...freeSlots(day).map(t => button(t, t === time, () => { time = t; statusEl.textContent = ''; render(); })));
}
[['calPrev', -1], ['calNext', 1]].forEach(([id, step]) => document.getElementById(id).addEventListener('click', () => {
  month = new Date(month.getFullYear(), month.getMonth() + step, 1); render();
}));
form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!time) { statusEl.textContent = 'Bitte wähle noch einen Tag und eine Uhrzeit.'; return; }
  const body = [`Termin: ${day.toLocaleDateString('de-CH')} um ${time}`, ...Array.from(new FormData(form), ([k, v]) => `${k}: ${v || '-'}`)].join('\n');
  window.location.href = `mailto:${BOOKING_EMAIL}?subject=${encodeURIComponent('Terminanfrage Zellwerk')}&body=${encodeURIComponent(body)}`;
  statusEl.textContent = 'Dein E-Mail-Programm sollte sich öffnen. Die Anfrage ist erst verschickt, wenn du dort auf «Senden» klickst.';
});
render();

// ---------- Deutsche Fehlermeldungen ----------
function meldung(el) {
  if (el.validity.badInput) return 'Bitte gib ein vollständiges, gültiges Datum ein.';
  if (el.validity.valueMissing) {
    if (el.type === 'radio') return 'Bitte wähle Behandlung oder Gespräch.';
    if (el.type === 'checkbox') return 'Bitte bestätige dein Einverständnis.';
    return 'Bitte fülle dieses Feld aus.';
  }
  if (el.validity.typeMismatch && el.type === 'email') return 'Bitte gib eine gültige E-Mail-Adresse ein.';
  return 'Bitte prüfe deine Eingabe.';
}
form.querySelectorAll('input, textarea').forEach(el => {
  el.addEventListener('invalid', () => {
    el.setCustomValidity('');
    if (!el.validity.valid) el.setCustomValidity(meldung(el));
  });
  ['input', 'change'].forEach(typ => el.addEventListener(typ, () => {
    const gruppe = el.type === 'radio' ? form.querySelectorAll(`[name="${el.name}"]`) : [el];
    gruppe.forEach(x => x.setCustomValidity(''));
  }));
});
