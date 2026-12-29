(() => {
const q = s => [...document.querySelectorAll(s)];
const add = html => document.body.insertAdjacentHTML('beforeend', html);
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const page = location.pathname.split('/').pop() || 'wirtschaftrechner.html';

// Sprungziele für das Mega-Menü
const menu = [
  ['wirtschaftrechner.html','Wirtschaftsrechner','Kasse, Inventar und Rechnungen',[['.kasse','Wirtschaftskasse'],['.inventory','Gegenstände'],['main','Rechnung'],['aside','Gespeichert']]],
  ['herstellung.html','Herstellungsrechner','Rezepte und Materialkosten',[['.craft>:nth-child(1)','Rezept anlegen'],['.craft>:nth-child(2)','Rezepte']]],
  ['verlauf.html','Budget Verlauf','Wer hat wem wie viel gegeben',[['.history>:nth-child(1)','Neuer Eintrag'],['.history>:nth-child(2)','Verlauf']]]
];
menu.forEach(([file,,,links]) => { if (file === page) links.forEach(([sel], n) => { const el = document.querySelector(sel); if (el) el.id = 'teil' + n; }); });

// Sticky Navigation + Mega-Menü
const nav = document.querySelector('.nav');
nav.innerHTML = menu.map(([f,t]) => `<a href="${f}" class="${f === page ? 'active' : ''}">${t}</a>`).join('')
  + '<button type="button" id="megaBtn" aria-expanded="false">☰ Menü</button><div class="mega">'
  + menu.map(([f,t,d,links]) => `<div><a class="title" href="${f}">${t}</a><p>${d}</p>${links.map(([,l],n) => `<a href="${f}#teil${n}">${l}</a>`).join('')}</div>`).join('') + '</div>';
const toggle = open => { nav.classList.toggle('open', open); document.getElementById('megaBtn').setAttribute('aria-expanded', open); };
document.getElementById('megaBtn').onclick = () => toggle(!nav.classList.contains('open'));
document.addEventListener('click', e => { if (!nav.contains(e.target) || e.target.closest('.mega a')) toggle(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });
if (location.hash) requestAnimationFrame(() => document.querySelector(location.hash)?.scrollIntoView());

// Auflösung und Designauswahl
const root = document.documentElement;
nav.insertAdjacentHTML('beforeend', '<select id="res" aria-label="Auflösung"><option value="1920">1920x1080</option><option value="3440">3440x1440</option></select><select id="theme" aria-label="Design auswählen"><option value="suiton">Suiton (Wasser)</option><option value="katon">Katon (Feuer)</option><option value="raiton">Raiton (Blitze)</option><option value="doton">Doton (Erde)</option><option value="futon">Futon (Luft)</option><option value="zenkai">Zenkai – Das Standard Design</option></select>');
const res = document.getElementById('res'), theme = document.getElementById('theme');
const keep = () => { try { localStorage.setItem('ui', JSON.stringify({res:root.dataset.res, theme:root.dataset.theme})); } catch {} };
const updateCursor = () => {
  const styles = getComputedStyle(root);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28"><path d="M3 2 L22 12 L13.5 14 L11 23 Z" fill="${styles.getPropertyValue('--accent-bright').trim()}" stroke="${styles.getPropertyValue('--ink').trim()}" stroke-width="2" stroke-linejoin="round"/></svg>`;
  root.style.setProperty('--page-cursor', `url("data:image/svg+xml,${encodeURIComponent(svg)}") 3 2, auto`);
};
res.value = root.dataset.res; theme.value = root.dataset.theme;
updateCursor();
res.onchange = () => { root.dataset.res = res.value; keep(); };
theme.onchange = () => { root.dataset.theme = theme.value; updateCursor(); keep(); };

// Zurück nach oben
add('<button type="button" id="up" aria-label="Nach oben">↑</button>');
const up = document.getElementById('up');
up.onclick = () => scrollTo({top:0, behavior: calm ? 'auto' : 'smooth'});
addEventListener('scroll', () => up.classList.toggle('show', scrollY > 120), {passive:true});

// Scroll Reveal
if (!calm){
  const seen = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting){ e.target.classList.add('in'); seen.unobserve(e.target); } }));
  q('.brand, .stat, .panel').forEach((el, n) => { el.classList.add('reveal'); el.style.transitionDelay = n * 70 + 'ms'; seen.observe(el); setTimeout(() => el.style.transitionDelay = '', 1200); });
}

if (!fine) return;

// Cursor Spotlight (der Cursor selbst kommt aus style.css)
add('<div id="spot"></div>');
const spot = document.getElementById('spot');

// Magnetische Buttons + Tilt-Karten
let magnet = null, card = null;
const reset = el => { if (el) el.style.translate = el.style.transform = ''; };
addEventListener('pointermove', e => {
  const {clientX:x, clientY:y, target:t} = e;
  spot.style.setProperty('--x', x + 'px'); spot.style.setProperty('--y', y + 'px');
  if (calm) return;
  const b = t.closest('button:not(.tile):not(:disabled), .nav a');
  if (b !== magnet) reset(magnet);
  magnet = b;
  if (b){ const r = b.getBoundingClientRect(); b.style.translate = `${Math.max(-7, Math.min(7, (x - r.left - r.width/2) * .2))}px ${(y - r.top - r.height/2) * .25}px`; }
  const c = t.closest('.tile, .stat');
  if (c !== card) reset(card);
  card = c;
  if (c){
    const r = c.getBoundingClientRect(), max = c.matches('.tile') ? 12 : 4;
    const rx = (.5 - (y - r.top) / r.height) * max, ry = ((x - r.left) / r.width - .5) * max;
    // Beim Tippen bleiben Karten ruhig
    c.style.transform = c.contains(document.activeElement) && document.activeElement.matches('input, select') ? '' : `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
  }
});
document.documentElement.addEventListener('pointerleave', () => { reset(magnet); reset(card); });
})();
