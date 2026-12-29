const $ = id => document.getElementById(id);
const KEY = 'wirtschaftsrechner';
const start = [['Chakra-Metall',50000,'🔷'],['Eisenbarren',5000,'▬'],['Eisenerz',1000,'🪨'],['Exemplare',250,'🌿'],['Goldbarren',5000,'🟨'],['Goldnugget',1000,'✨'],['Harz',250,'🟠'],['Holz',500,'🪵'],['Steinsalz',1000,'🧂'],['Titanbarren',5000,'⬜'],['Titanerz',1000,'⛰️']];
let s = {items:start.map(([name,price,icon],id)=>({id,name,price,icon})), cart:{}, budget:500000, from:'', to:'', list:false};
try { s = JSON.parse(localStorage.getItem(KEY)) || s; } catch {}
// Neue Ressourcen einmalig ergänzen, ohne gespeicherte Daten zu überschreiben
if (!s.res2){
  [['Kupfer','🟤'],['Kohle','⚫'],['Fell','🦊'],['Fleisch','🥩'],['Lachs','🐟'],['Lavendel','🪻'],['Bambussprosse','🎍'],['Nori-Algen','🍙'],['Wildhonig','🍯']]
    .forEach(([name,icon],n) => { if (!s.items.some(i => i.name === name)) s.items.push({id:100+n, name, price:0, icon}); });
  s.res2 = true;
}
let editing = null;
const marked = new Set();
s.saved = s.saved || [];

const num = n => n.toLocaleString('de-DE');
const ryo = n => num(n) + ' Ryo';
const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const pic = i => i.img ? `<img class="pic" src="${i.img}" alt="">` : art[i.name] && !i.custom ? `<img class="pic" src="${artUrl(i.name)}" alt="">` : `<span class="pic">${esc(i.icon||'📦')}</span>`;
const item = id => s.items.find(i => i.id == id);
const lines = () => Object.entries(s.cart).map(([id,n]) => ({i:item(id), n}));
const total = () => lines().reduce((a,l) => a + l.i.price * l.n, 0);
function setQty(id,n){ n = Math.floor(n); if(n>0) s.cart[id]=n; else delete s.cart[id]; render(); }

function render(){
  // Rechnungsbudget = Budget der Wirtschaft
  s.budget = s.eco || 0;
  for (const id of ['eco','budget']) if (document.activeElement !== $(id)) $(id).value = s.eco ?? '';
  const q = $('search').value.toLowerCase();
  const active = s.items.filter(i => !i.off);
  $('count').textContent = `${s.items.length} Einträge · ${s.items.length-active.length} deaktiviert`;
  $('grid').className = s.list ? 'list' : '';
  $('vList').className = s.list ? 'on' : '';
  $('vInv').className = s.list ? '' : 'on';
  $('grid').innerHTML = s.items.filter(i => ($('showOff').checked || !i.off) && i.name.toLowerCase().includes(q))
    .map(i => `<button class="tile ${i.off?'off':''}" data-id="${i.id}">${pic(i)}<span class="cap">${esc(i.name)}<br>${i.price ? ryo(i.price) : 'Preis fehlt'}</span>${s.cart[i.id]?`<span class="badge">${s.cart[i.id]}</span>`:''}</button>`).join('');
  const sel = $('pick').value;
  $('pick').innerHTML = active.map(i => `<option value="${i.id}">${esc(i.name)} – ${ryo(i.price)}</option>`).join('');
  if (sel !== '' && active.some(i => i.id == sel)) $('pick').value = sel;
  $('cart').innerHTML = lines().map(({i,n}) => `<div class="line" data-id="${i.id}">${pic(i)}<div>${esc(i.name)}<small>${ryo(i.price)} / Stück</small></div>
    <div><button data-d="-1">−</button> <input type="number" min="0" value="${n}"> <button data-d="1">+</button></div>
    <div class="sum">${ryo(i.price*n)}</div><button data-del>×</button></div>`).join('') || '<p class="mute">Noch nichts ausgewählt.</p>';
  const t = total(), rest = s.budget - t;
  $('info').textContent = `${new Date().toLocaleDateString('de-DE')} · ${lines().reduce((a,l)=>a+l.n,0)} Stück`;
  $('total').textContent = ryo(t);
  $('fill').style.width = Math.min(100, s.budget ? t/s.budget*100 : 0) + '%';
  $('restName').textContent = rest < 0 ? 'Es fehlen' : 'Rückgeld';
  $('rest').textContent = ryo(Math.abs(rest));
  $('rest').style.color = rest < 0 ? '#f36b6b' : '#46c98a';
  $('saved').innerHTML = s.saved.map((e,n) => `<div class="entry" data-n="${n}"><input type="checkbox" ${marked.has(e.name)?'checked':''} aria-label="Auswählen"><button data-open title="Laden">${esc(e.name)}<small class="mute" style="display:block">${ryo(e.sum)}</small></button><button data-remove title="Löschen">×</button></div>`).join('') || '<span class="mute">Noch nichts gespeichert.</span>';
  const d = (s.account||0) - (s.eco||0);
  $('diff').textContent = (d > 0 ? '+' : '') + ryo(d);
  $('diff').style.color = d < 0 ? '#f36b6b' : d > 0 ? '#46c98a' : '';
  $('merge').disabled = marked.size < 2;
  $('merge').style.opacity = marked.size < 2 ? .4 : 1;
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { $('saved').insertAdjacentHTML('beforeend','<span style="color:#f36b6b">Speichern im Browser nicht möglich.</span>'); }
}

function openDialog(i){
  editing = i;
  $('dName').value = i?.name || ''; $('dPrice').value = i?.price ?? ''; $('dIcon').value = i?.icon || '📦';
  $('dOff').checked = !!i?.off; $('dImg').value = '';
  $('dlg').showModal();
}
$('save').onclick = async () => {
  const name = $('dName').value.trim();
  if (!name) return $('dName').focus();
  const i = editing || {id:Date.now()};
  if (editing && $('dIcon').value !== (editing.icon || '📦')) i.custom = true;
  Object.assign(i, {name, price:Math.max(0,+$('dPrice').value||0), icon:$('dIcon').value, off:$('dOff').checked});
  const file = $('dImg').files[0];
  if (file) try {
    const bmp = await createImageBitmap(file), c = document.createElement('canvas');
    c.width = c.height = 200;
    const m = Math.min(bmp.width, bmp.height);
    c.getContext('2d').drawImage(bmp,(bmp.width-m)/2,(bmp.height-m)/2,m,m,0,0,200,200);
    i.img = c.toDataURL('image/webp',.85);
  } catch { alert('Das Bild konnte nicht gelesen werden.'); }
  if (!editing) s.items.push(i);
  if (i.off) delete s.cart[i.id];
  $('dlg').close(); render();
};
$('cancel').onclick = () => $('dlg').close();
$('new').onclick = () => openDialog(null);

$('grid').onclick = e => { const b = e.target.closest('.tile'); if (b && !item(b.dataset.id).off) setQty(b.dataset.id, (s.cart[b.dataset.id]||0)+1); };
$('grid').oncontextmenu = e => { const b = e.target.closest('.tile'); if (b){ e.preventDefault(); openDialog(item(b.dataset.id)); } };
$('cart').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const id = b.closest('.line').dataset.id;
  setQty(id, b.dataset.d ? s.cart[id] + +b.dataset.d : 0);
};
$('cart').onchange = e => setQty(e.target.closest('.line').dataset.id, +e.target.value);
$('add').onclick = () => { const id = $('pick').value; if (id) setQty(id, (s.cart[id]||0) + Math.max(1, +$('qty').value||1)); };
$('clear').onclick = () => { s.cart = {}; render(); };
$('vList').onclick = () => { s.list = true; render(); };
$('vInv').onclick = () => { s.list = false; render(); };
$('search').oninput = $('showOff').onchange = render;
for (const k of ['budget','from','to']){
  $(k).value = s[k];
  $(k).oninput = () => { s[k] = k === 'budget' ? +$(k).value : $(k).value; render(); };
}

// Format je Zeile: "6x Eisenerz"
$('load').onclick = () => {
  const text = prompt('Liste einfügen, z. B. "6x Eisenerz, 3x Holz"');
  if (!text) return;
  const unknown = [];
  for (const part of text.split(/[,;\n]+/)){
    const m = part.trim().match(/^(\d+)\s*[x×]?\s+(.+)$/i);
    const i = m && s.items.find(i => !i.off && i.name.toLowerCase() === m[2].trim().toLowerCase());
    if (i) s.cart[i.id] = (s.cart[i.id]||0) + +m[1];
    else if (part.trim()) unknown.push(part.trim());
  }
  render();
  if (unknown.length) alert('Nicht erkannt: ' + unknown.join(', '));
};

async function copy(text, button){
  const old = button.textContent;
  try { await navigator.clipboard.writeText(text); button.textContent = 'Kopiert ✓'; }
  catch { prompt('Bitte manuell kopieren:', text); }
  setTimeout(() => button.textContent = old, 1500);
}
const date = () => new Date().toLocaleDateString('de-DE');
$('bill').onclick = () => copy([`Rechnung vom ${date()}`,
  ...lines().map(({i,n}) => `${n}x ${i.name} – ${ryo(i.price*n)}`),
  `Gesamt: ${ryo(total())}`, `Budget: ${ryo(s.budget)}`, `${$('restName').textContent}: ${$('rest').textContent}`,
  `Ausgestellt von: ${s.from}`, `Entgegengenommen von: ${s.to}`].join('\n'), $('bill'));
$('log').onclick = () => copy(`${date()} | ${$('cat').value} | ${lines().map(l=>`${l.n}x ${l.i.name}`).join(', ')} | ${ryo(total())} | ${s.from} → ${s.to}`, $('log'));

$('store').onclick = () => {
  if (!lines().length) return alert('Der Rechner ist leer.');
  const name = $('saveName').value.trim() || `Rechnung ${new Date().toLocaleString('de-DE')}`;
  const entry = {name, cart:{...s.cart}, sum:total(), budget:s.budget, from:s.from, to:s.to};
  const n = s.saved.findIndex(e => e.name === name);
  if (n < 0) s.saved.push(entry);
  else if (confirm(`„${name}“ überschreiben?`)) s.saved[n] = entry;
  else return;
  $('saveName').value = '';
  render();
};
$('saved').onclick = ev => {
  const b = ev.target.closest('button'); if (!b) return;
  const n = +b.parentElement.dataset.n, e = s.saved[n];
  if ('remove' in b.dataset){
    if (!confirm(`„${e.name}“ löschen?`)) return;
    s.saved.splice(n,1);
    marked.delete(e.name);
  } else {
    s.cart = {...e.cart};
    for (const k of ['budget','from','to']) $(k).value = s[k] = e[k];
    $('saveName').value = e.name;
  }
  render();
};
$('saved').onchange = ev => {
  const e = s.saved[+ev.target.closest('.entry').dataset.n];
  ev.target.checked ? marked.add(e.name) : marked.delete(e.name);
  render();
};
$('merge').onclick = () => {
  const list = s.saved.filter(e => marked.has(e.name));
  if (list.length < 2) return;
  if (!confirm(`${list.length} Rechnungen zusammenführen? Die Einzelrechnungen werden gelöscht, der Rechner wird ersetzt.`)) return;
  s.cart = {};
  for (const e of list) for (const [id,n] of Object.entries(e.cart)) s.cart[id] = (s.cart[id]||0) + n;
  s.budget = list.reduce((a,e) => a + e.budget, 0);
  for (const k of ['from','to']) s[k] = [...new Set(list.map(e => e[k]).filter(Boolean))].join(', ');
  for (const k of ['budget','from','to']) $(k).value = s[k];
  const base = 'Sammelrechnung ' + date();
  let name = base;
  for (let n = 2; s.saved.some(e => e.name === name); n++) name = `${base} (${n})`;
  s.saved = s.saved.filter(e => !list.includes(e));
  s.saved.push({name, cart:{...s.cart}, sum:total(), budget:s.budget, from:s.from, to:s.to});
  $('saveName').value = name;
  marked.clear();
  render();
};

for (const k of ['eco','account']){
  $(k).value = s[k] ?? '';
  $(k).oninput = () => { s[k] = $(k).value === '' ? undefined : +$(k).value; render(); };
}

s.eco = s.eco ?? s.budget;
$('budget').oninput = $('eco').oninput = e => { s.eco = e.target.value === '' ? '' : +e.target.value; render(); };

render();

window.addEventListener('storage', e => { if (e.key === KEY) location.reload(); });
