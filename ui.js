// Gespeicherte Ansicht vor dem ersten Zeichnen anwenden
(() => {
  let ui = {};
  try { ui = JSON.parse(localStorage.getItem('ui')) || {}; } catch {}
  const themes = ['suiton', 'katon', 'raiton', 'doton', 'futon', 'zenkai'];
  document.documentElement.dataset.res = ui.res || (screen.width >= 2560 ? '3440' : '1920');
  document.documentElement.dataset.theme = themes.includes(ui.theme) ? ui.theme : 'zenkai';
})();
