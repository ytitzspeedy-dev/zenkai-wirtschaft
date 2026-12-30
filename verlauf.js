const $ = id => document.getElementById(id);
const KEY = 'budgetverlauf';
let entries = [];
try { entries = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}

const ryo = n => n.toLocaleString('de-DE') + ' Ryo';
const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const line = e => `${e.date} | ${ryo(e.amount)} | Von: ${e.from} | An: ${e.to}`;

function save(){
  try { localStorage.setItem(KEY, JSON.stringify(entries)); }
  catch { alert('Speichern im Browser nicht möglich.'); }
  render();
}
function render(){
  $('info').textContent = `${entries.length} ${entries.length === 1 ? 'Eintrag' : 'Einträge'}`;
  $('list').innerHTML = entries.map((e,n) => `<div class="entry log"><span class="grow"><small class="mute">${esc(e.date)}</small>Von <b>${esc(e.from)}</b> an <b>${esc(e.to)}</b></span><b>${ryo(e.amount)}</b><button data-n="${n}" title="Löschen">×</button></div>`).join('') || '<p class="mute">Noch keine Einträge.</p>';
}
$('add').onclick = () => {
  const amount = +$('amount').value, to = $('to').value.trim(), from = $('from').value.trim();
  if (!$('amount').value || !to || !from) return alert('Bitte Budget, An und Von ausfüllen.');
  entries.unshift({date:new Date().toLocaleString('de-DE', {dateStyle:'short', timeStyle:'short'}), amount, to, from});
  $('amount').value = $('to').value = $('from').value = '';
  save();
};
$('list').onclick = e => {
  const b = e.target.closest('button'); if (!b || !confirm('Eintrag löschen?')) return;
  entries.splice(+b.dataset.n, 1);
  save();
};
$('copy').onclick = async () => {
  const text = entries.map(line).join('\n');
  try { await navigator.clipboard.writeText(text); $('copy').textContent = 'Kopiert ✓'; }
  catch { prompt('Bitte manuell kopieren:', text); }
  setTimeout(() => $('copy').textContent = 'Verlauf kopieren', 1500);
};
render();
