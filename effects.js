(() => {
const q = s => [...document.querySelectorAll(s)];
const add = html => document.body.insertAdjacentHTML('beforeend', html);
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const page = location.pathname.split('/').pop() || 'wirtschaftrechner.html';

add('<div class="element-vfx" aria-hidden="true"><canvas class="weather-canvas"></canvas><span class="vfx vfx-raiton"></span><span class="vfx vfx-katon"></span><span class="vfx vfx-suiton"></span><span class="vfx vfx-futon"></span><span class="vfx vfx-doton"></span><i class="vfx-stone stone-a"></i><i class="vfx-stone stone-b"></i><i class="vfx-stone stone-c"></i><i class="vfx-stone stone-d"></i></div>');

// Sprungziele für das Mega-Menü
const menu = [
  ['wirtschaftrechner.html','Wirtschaft','Waren, Kasse und Rechnungen',[['.kasse','Wirtschaftskasse'],['.inventory','Warenlager'],['main','Rechnung'],['aside','Gespeicherte Rechnungen']]],
  ['herstellung.html','Werkstatt','Rezepte und Materialkosten',[['.craft>:nth-child(1)','Rezept anlegen'],['.craft>:nth-child(2)','Rezepte']]],
  ['verlauf.html','Kassenbuch','Budgetbewegungen nachvollziehen',[['.history>:nth-child(1)','Neuer Eintrag'],['.history>:nth-child(2)','Verlauf']]]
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

// Designauswahl
const root = document.documentElement;
nav.insertAdjacentHTML('beforeend', '<select id="theme" aria-label="Design auswählen"><option value="suiton">Suiton (Wasser)</option><option value="katon">Katon (Feuer)</option><option value="raiton">Raiton (Blitze)</option><option value="doton">Doton (Erde)</option><option value="futon">Futon (Luft)</option><option value="zenkai">Zenkai – Das Standard Design</option></select>');
const theme = document.getElementById('theme');
const keep = () => { try { localStorage.setItem('ui', JSON.stringify({theme:root.dataset.theme})); } catch {} };
const updateCursor = () => {
  const styles = getComputedStyle(root);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18"><path d="M2 1 L15 8 L9 10 L7 16 Z" fill="${styles.getPropertyValue('--accent-bright').trim()}" stroke="${styles.getPropertyValue('--ink').trim()}" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
  root.style.setProperty('--page-cursor', `url("data:image/svg+xml,${encodeURIComponent(svg)}") 2 1, auto`);
};
theme.value = root.dataset.theme;
updateCursor();
theme.onchange = () => { root.dataset.theme = theme.value; updateCursor(); keep(); };

const weatherCanvas = document.querySelector('.weather-canvas');
const weatherContext = weatherCanvas.getContext('2d');
if (weatherContext) {
  let width = 0, height = 0, scene = '', particles = [], lastFrame = 0, frameId = 0;
  let nextFlash = 0, flashStarted = 0, flashEnds = 0, lightning = null;
  const random = (min, max) => min + Math.random() * (max - min);
  const particleCounts = {raiton:90, suiton:58, katon:42, futon:56, doton:68};
  const makeParticle = initial => {
    const rain = scene === 'raiton' || scene === 'suiton';
    const ember = scene === 'katon';
    return {
      x:random(0, width),
      y:initial ? random(0, height) : (rain ? -20 : height + random(0, 80)),
      speed:rain ? random(5, 13) : ember ? random(.45, 1.7) : random(.2, 1.2),
      drift:rain ? random(-2, 1) : random(.2, 1.1),
      length:random(8, 19),
      size:ember ? random(.7, 2.1) : scene === 'futon' ? random(.8, 2.3) : random(.5, 1.8),
      alpha:scene === 'futon' ? random(.12, .28) : random(.08, .24),
      warmth:random(105, 190),
      phase:random(0, Math.PI * 2)
    };
  };
  const setScene = now => {
    scene = root.dataset.theme;
    particles = Array.from({length:particleCounts[scene] || 0}, () => makeParticle(true));
    nextFlash = now + random(1600, 3200);
    flashStarted = flashEnds = 0;
    lightning = null;
  };
  const resizeWeather = () => {
    width = Math.max(innerWidth, 1);
    height = Math.max(innerHeight, 1);
    const pixelRatio = Math.min(devicePixelRatio || 1, 1.5);
    weatherCanvas.width = Math.round(width * pixelRatio);
    weatherCanvas.height = Math.round(height * pixelRatio);
    weatherContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    setScene(performance.now());
    drawWeather(performance.now(), 1);
  };
  const drawClouds = (now, color, amount, speed = .008) => {
    const ctx = weatherContext;
    ctx.save();
    ctx.filter = `blur(${Math.max(14, height * .025)}px)`;
    ctx.fillStyle = color;
    for (let i = 0; i < amount; i++) {
      const x = (now * speed + i * width / amount) % (width * 1.5) - width * .25;
      const y = height * (.12 + (i % 3) * .12);
      ctx.beginPath();
      ctx.ellipse(x, y, width * .22, height * .055, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };
  const drawRain = (delta, color) => {
    const ctx = weatherContext;
    ctx.lineWidth = .8;
    for (const drop of particles) {
      drop.x += drop.drift * delta;
      drop.y += drop.speed * delta;
      if (drop.y > height + drop.length) {
        drop.y = -drop.length;
        drop.x = random(0, width);
      }
      ctx.strokeStyle = `${color}${drop.alpha})`;
      ctx.beginPath();
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x + drop.drift * 1.7, drop.y + drop.length);
      ctx.stroke();
    }
  };
  const makeLightning = () => {
    const points = [];
    let x = random(width * .2, width * .8), y = -10;
    while (y < height * .66) {
      points.push([x, y]);
      x = Math.max(0, Math.min(width, x + random(-width * .06, width * .06)));
      y += random(35, 90);
    }
    const branches = points.filter((_, i) => i > 1 && i % 2 === 0).map(([bx, by]) => [
      [bx, by],
      [bx + random(-Math.min(65, width * .1), Math.min(65, width * .1)), by + random(22, 54)]
    ]);
    return {points, branches};
  };
  const drawLightning = now => {
    const ctx = weatherContext;
    if (now >= nextFlash) {
      flashStarted = now;
      flashEnds = now + 180;
      nextFlash = now + random(2200, 4800);
      lightning = makeLightning();
    }
    if (now >= flashEnds) return;
    const strength = Math.sin((now - flashStarted) / (flashEnds - flashStarted) * Math.PI);
    ctx.fillStyle = `rgba(155,205,255,${strength * .035})`;
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.strokeStyle = `rgba(225,246,255,${strength * .92})`;
    ctx.lineWidth = 2;
    ctx.shadowColor = '#9be6ff';
    ctx.shadowBlur = 20;
    ctx.beginPath();
    lightning.points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.stroke();
    ctx.lineWidth = 1;
    for (const branch of lightning.branches) {
      ctx.beginPath();
      ctx.moveTo(branch[0][0], branch[0][1]);
      ctx.lineTo(branch[1][0], branch[1][1]);
      ctx.stroke();
    }
    ctx.restore();
  };
  const drawWater = now => {
    const ctx = weatherContext;
    for (let layer = 0; layer < 4; layer++) {
      const base = height * (.84 + layer * .045);
      ctx.beginPath();
      for (let x = -10; x <= width + 10; x += 24) {
        const y = base + Math.sin(x * .008 + now * .0014 + layer) * 4
          + Math.sin(x * .017 - now * .001) * 2;
        if (x < 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(105,175,225,${.045 + layer * .012})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  };
  const drawWind = (now, delta) => {
    const ctx = weatherContext;
    drawClouds(now, 'rgba(202,226,248,.1)', 5, .016);
    const span = Math.max(width * .3, 160);
    const gusts = [
      {level:.24, speed:.031, phase:.18, curve:72},
      {level:.57, speed:.046, phase:.73, curve:-96},
      {level:.82, speed:.038, phase:.42, curve:58}
    ];
    ctx.save();
    ctx.filter = 'blur(8px)';
    ctx.lineWidth = Math.max(22, height * .028);
    for (const gust of gusts) {
      const center = (now * gust.speed + gust.phase * (width + span * 2)) % (width + span * 2) - span;
      const y = height * gust.level + Math.sin(now * .0003 + gust.phase) * height * .04;
      const gradient = ctx.createLinearGradient(center - span, y, center + span, y);
      gradient.addColorStop(0, 'rgba(205,232,255,0)');
      gradient.addColorStop(.42, 'rgba(205,232,255,.07)');
      gradient.addColorStop(.65, 'rgba(205,232,255,.16)');
      gradient.addColorStop(1, 'rgba(205,232,255,0)');
      ctx.strokeStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(center - span, y);
      ctx.bezierCurveTo(center - span * .55, y + gust.curve, center + span * .2, y - gust.curve * .8, center + span, y + gust.curve * .12);
      ctx.stroke();
    }
    ctx.restore();
    for (const mote of particles) {
      mote.x += mote.drift * delta;
      mote.y += Math.sin(now * .001 + mote.phase) * .15 * delta;
      if (mote.x > width + 4) mote.x = -4;
      ctx.strokeStyle = `rgba(215,235,255,${mote.alpha * .65})`;
      ctx.lineWidth = .5 + mote.size * .3;
      ctx.beginPath();
      ctx.moveTo(mote.x - mote.size * 2, mote.y + mote.size);
      ctx.quadraticCurveTo(mote.x, mote.y - mote.size, mote.x + mote.size * 2, mote.y);
      ctx.stroke();
    }
  };
  const drawEmbers = (now, delta) => {
    const ctx = weatherContext;
    ctx.save();
    ctx.filter = 'blur(8px)';
    for (let i = 0; i < 11; i++) {
      const baseX = (i + .5) * width / 11;
      const flameWidth = width * (.012 + (i % 3) * .004);
      const sway = Math.sin(now * .002 + i * 1.7) * flameWidth * 1.5;
      const tipY = height * (.55 + .12 * Math.sin(now * .0015 + i * 2.1));
      const baseY = height + 10;
      const flame = ctx.createLinearGradient(0, baseY, 0, tipY);
      flame.addColorStop(0, 'rgba(255,68,16,.42)');
      flame.addColorStop(.48, 'rgba(255,123,28,.28)');
      flame.addColorStop(1, 'rgba(255,205,92,0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(baseX - flameWidth, baseY);
      ctx.bezierCurveTo(baseX - flameWidth * .8, height * .78, baseX + flameWidth, tipY + height * .18, baseX + sway, tipY);
      ctx.bezierCurveTo(baseX + sway + flameWidth * .4, tipY + height * .2, baseX + flameWidth * .8, height * .9, baseX + flameWidth, baseY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    for (const ember of particles) {
      ember.x += (ember.drift + Math.sin(now * .002 + ember.phase) * .45) * delta;
      ember.y -= ember.speed * delta;
      if (ember.y < -8) {
        ember.y = height + random(0, 70);
        ember.x = random(0, width);
      }
      ctx.fillStyle = `rgba(255,${Math.round(ember.warmth)},62,${ember.alpha})`;
      ctx.shadowColor = '#ff7b28';
      ctx.shadowBlur = ember.size * 5;
      ctx.beginPath();
      ctx.arc(ember.x, ember.y, ember.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  };
  const drawDust = (now, delta) => {
    const ctx = weatherContext;
    ctx.save();
    ctx.filter = `blur(${Math.max(18, height * .03)}px)`;
    ctx.fillStyle = 'rgba(194,151,108,.09)';
    for (let i = 0; i < 4; i++) {
      const x = (now * .01 + i * width / 4) % (width * 1.5) - width * .25;
      ctx.beginPath();
      ctx.ellipse(x, height * (.78 + (i % 2) * .08), width * .2, height * .07, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    for (const grain of particles) {
      grain.x += grain.drift * delta;
      grain.y += grain.speed * .12 * delta;
      if (grain.x > width + 5 || grain.y > height + 5) {
        grain.x = -5;
        grain.y = random(height * .32, height);
      }
      ctx.fillStyle = `rgba(217,177,127,${grain.alpha})`;
      ctx.beginPath();
      ctx.arc(grain.x, grain.y, grain.size, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  const drawWeather = (now, delta) => {
    const ctx = weatherContext;
    ctx.clearRect(0, 0, width, height);
    if (scene === 'zenkai') return;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    if (scene === 'raiton') {
      drawClouds(now, 'rgba(115,160,195,.09)', 5);
      drawRain(delta, 'rgba(130,195,235,');
      drawLightning(now);
    } else if (scene === 'suiton') {
      drawRain(delta, 'rgba(115,185,240,');
      drawWater(now);
    } else if (scene === 'katon') {
      drawEmbers(now, delta);
    } else if (scene === 'futon') {
      drawWind(now, delta);
    } else if (scene === 'doton') {
      drawDust(now, delta);
    }
    ctx.restore();
  };
  const animateWeather = now => {
    frameId = 0;
    const delta = lastFrame ? Math.min((now - lastFrame) / 16.67, 2) : 1;
    lastFrame = now;
    if (root.dataset.theme !== scene) setScene(now);
    drawWeather(now, delta);
    if (!calm && scene !== 'zenkai') frameId = requestAnimationFrame(animateWeather);
  };
  const startWeather = () => {
    if (!calm && scene !== 'zenkai' && !frameId) frameId = requestAnimationFrame(animateWeather);
  };
  addEventListener('resize', resizeWeather, {passive:true});
  theme.addEventListener('change', () => {
    const now = performance.now();
    setScene(now);
    lastFrame = 0;
    drawWeather(now, 1);
    startWeather();
  });
  resizeWeather();
  startWeather();
}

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
