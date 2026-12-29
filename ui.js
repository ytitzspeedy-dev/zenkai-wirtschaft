// Gespeicherte Ansicht vor dem ersten Zeichnen anwenden
(() => {
  let ui = {};
  try { ui = JSON.parse(localStorage.getItem('ui')) || {}; } catch {}
  const themes = ['suiton', 'katon', 'raiton', 'doton', 'futon', 'zenkai'];
  document.documentElement.dataset.theme = themes.includes(ui.theme) ? ui.theme : 'zenkai';
})();
