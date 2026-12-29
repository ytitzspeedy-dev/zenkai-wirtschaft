// Gespeicherte Ansicht vor dem ersten Zeichnen anwenden
(() => {
  let ui = {};
  try { ui = JSON.parse(localStorage.getItem('ui')) || {}; } catch {}
  document.documentElement.dataset.res = ui.res || (screen.width >= 2560 ? '3440' : '1920');
  document.documentElement.dataset.theme = ui.theme || 'dark';
})();
