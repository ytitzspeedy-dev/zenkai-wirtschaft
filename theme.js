const themes = new Set(['raiton', 'suiton', 'doton', 'katon', 'futon', 'zenkai']);
const root = document.documentElement;
const selector = document.getElementById('theme');
const themeColor = document.querySelector('meta[name="theme-color"]');

if (!(selector instanceof HTMLSelectElement)) {
  throw new Error('Die Chakra-Designauswahl fehlt auf dieser Seite.');
}

let settings = {};
try {
  const stored = localStorage.getItem('ui');
  if (stored) {
    const parsed = JSON.parse(stored);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) settings = parsed;
  }
} catch (error) {
  console.error('Gespeicherte Chakra-Einstellungen konnten nicht geladen werden.', error);
}

function applyTheme(theme) {
  root.dataset.theme = theme;
  selector.value = theme;
  themeColor.content = getComputedStyle(root).getPropertyValue('--bg').trim();
}

applyTheme(themes.has(settings.theme) ? settings.theme : 'zenkai');

if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let pointerFrame = 0;
  document.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || pointerFrame) return;
    pointerFrame = window.requestAnimationFrame(() => {
      root.style.setProperty('--pointer-x', `${event.clientX}px`);
      root.style.setProperty('--pointer-y', `${event.clientY}px`);
      pointerFrame = 0;
    });
  }, {passive: true});
}

selector.addEventListener('change', () => {
  if (!themes.has(selector.value)) {
    console.error(`Unbekanntes Chakra-Design: ${selector.value}`);
    return;
  }

  applyTheme(selector.value);
  settings = {...settings, theme: selector.value};
  try {
    localStorage.setItem('ui', JSON.stringify(settings));
  } catch (error) {
    console.error('Das Chakra-Design konnte nicht gespeichert werden.', error);
    alert('Das Design wurde übernommen, kann aber in diesem Browser nicht gespeichert werden.');
  }
});
