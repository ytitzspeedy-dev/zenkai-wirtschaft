const $ = id => document.getElementById(id);
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { alert('Speichern im Browser nicht möglich.'); return false; } };
const main = () => read('wirtschaftsrechner', {items:[], cart:{}});
let recipes = read('herstellungsrechner', []);
// IDs match the standard resource list initialized by script.js.
const t3MaterialIds = {chakraMetal:0, ironBar:1, goldBar:4, resin:6, wood:7, titaniumBar:9, copper:100, fur:102};
const t3 = (name, materials) => ({
  name,
  yield:1,
  price:0,
  parts:Object.fromEntries(Object.entries(materials).map(([material,quantity]) => [t3MaterialIds[material],quantity]))
});
const t3Recipes = [
  t3('T3 Hose Jutsu', {chakraMetal:2, goldBar:6, resin:20, wood:20, copper:20, titaniumBar:6}),
  t3('T3 Hose Leben', {chakraMetal:2, ironBar:6, fur:16, wood:20, copper:20, titaniumBar:6}),
  t3('T3 Hose Rüstung', {chakraMetal:2, ironBar:6, fur:16, goldBar:6, resin:20, copper:20}),
  t3('T3 Oberteil Jutsu', {chakraMetal:2, ironBar:6, fur:16, resin:20, copper:20, titaniumBar:6}),
  t3('T3 Oberteil Rüstung', {chakraMetal:2, ironBar:6, fur:16, goldBar:6, resin:20, copper:20}),
  t3('T3 Handschuhe', {chakraMetal:2, goldBar:6, resin:20, wood:20, copper:20, titaniumBar:6}),
  t3('T3 Schuhe Jutsu', {chakraMetal:2, fur:16, goldBar:6, resin:20, wood:20, titaniumBar:6}),
  t3('T3 Schuhe Rüstung', {chakraMetal:2, goldBar:6, resin:20, wood:20, copper:20, titaniumBar:6}),
  t3('T3 Schuhe Zähigkeit', {chakraMetal:2, ironBar:6, fur:16, wood:20, copper:20, titaniumBar:6}),
  t3('T3 Kette', {chakraMetal:2, ironBar:6, fur:16, wood:20, copper:20, titaniumBar:6}),
  t3('T3 Ohrringe', {chakraMetal:2, ironBar:6, fur:16, goldBar:6, resin:20, wood:20}),
  t3('T3 Ring', {chakraMetal:2, ironBar:6, fur:16, goldBar:6, resin:20, wood:20})
];
const legacyT3Names = new Set(t3Recipes.map(recipe => recipe.name.slice(3)));
try {
  const seedKey = 'herstellungsrechner:t3-seeded';
  const materialsReady = Object.values(t3MaterialIds).every(id => main().items.some(item => item.id == id));
  let changed = false;
  for (const recipe of recipes) {
    const name = `T3 ${recipe.name}`;
    if (legacyT3Names.has(recipe.name) && !recipes.some(other => other !== recipe && other.name === name)) {
      recipe.name = name;
      changed = true;
    }
  }
  const shouldSeed = materialsReady && localStorage.getItem(seedKey) !== '1';
  if (shouldSeed) {
    const names = new Set(recipes.map(recipe => recipe.name));
    const missing = t3Recipes.filter(recipe => !names.has(recipe.name));
    if (missing.length) {
      recipes = [...recipes, ...missing];
      changed = true;
    }
  }
  const saved = !changed || write('herstellungsrechner', recipes);
  if (shouldSeed && saved) localStorage.setItem(seedKey, '1');
} catch {
  alert('Die T3-Rezepte konnten nicht im Browser gespeichert werden.');
}
let parts = {}, editing = null;
const times = {};

const ryo = n => Math.round(n).toLocaleString('de-DE') + ' Ryo';
const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const item = id => main().items.find(i => i.id == id) || {name:'Unbekannt', price:0};
const pic = i => i.img || art[i.name] ? `<img class="pic" src="${i.img || artUrl(i.name)}" alt="">` : `<span class="pic">${esc(i.icon || '📦')}</span>`;
const cost = p => Object.entries(p).reduce((a,[id,n]) => a + item(id).price * n, 0);

function options(){
  const list = main().items.filter(i => !i.off);
  const old = $('pick').value;
  $('pick').innerHTML = list.map(i => `<option value="${i.id}">${esc(i.name)} – ${ryo(i.price)}</option>`).join('') || '<option value="">Erst den Wirtschaftsrechner öffnen</option>';
  if (old !== '' && list.some(i => i.id == old)) $('pick').value = old;
}
function renderParts(){
  $('parts').innerHTML = Object.entries(parts).map(([id,n]) => { const i = item(id); return `<div class="entry">${pic(i)}<span class="grow">${n}× ${esc(i.name)}</span><b>${ryo(i.price*n)}</b><button data-id="${id}">×</button></div>`; }).join('')
    + `<p class="mute">Materialkosten: ${ryo(cost(parts))}</p>`;
}
function details(r, t){
  const total = cost(r.parts) * t, pieces = r.yield * t;
  return Object.entries(r.parts).map(([id,n]) => { const i = item(id); return `<div class="entry">${pic(i)}<span class="grow">${n*t}× ${esc(i.name)}</span><span>${ryo(i.price*n*t)}</span></div>`; }).join('')
    + `<p><b>Ergibt ${pieces} Stück · Material ${ryo(total)}</b><br>Kosten je Stück: ${ryo(total/pieces)}${r.price ? `<br>Gewinn: <b style="color:${r.price*pieces-total < 0 ? '#f57373' : '#46c98a'}">${ryo(r.price*pieces-total)}</b>` : ''}</p>`;
}
function renderRecipes(){
  $('recipes').innerHTML = recipes.map((r,n) => `<article class="recipe" data-n="${n}">
    <div class="head"><h2>${esc(r.name)}</h2><button data-a="edit">Bearbeiten</button><button data-a="del" class="danger">Löschen</button></div>
    <div class="row">Herstellen: <input class="times" type="number" min="1" value="${times[r.name] || 1}"> mal <button data-a="cart" class="main">Zutaten in Rechnung</button></div>
    <div class="out">${details(r, times[r.name] || 1)}</div></article>`).join('') || '<p class="mute">Noch keine Rezepte.</p>';
}
function renderNeeded(){
  const cart = main().cart || {};
  const needed = Object.entries(cart).filter(([,quantity]) => quantity > 0)
    .map(([id,quantity]) => ({item:item(id), quantity}));
  $('neededCount').textContent = needed.length ? `${needed.length} Materialarten` : '';
  $('needed').innerHTML = needed.map(({item,quantity}) => `<div class="entry material-line">${pic(item)}<span class="grow">${esc(item.name)}<small>${quantity} Stück</small></span><b>${ryo(item.price*quantity)}</b></div>`).join('')
    || '<p class="mute">Noch keine Zutaten übernommen. Wähle bei einem Rezept „Zutaten in Rechnung“.</p>';
  $('neededTotal').textContent = ryo(needed.reduce((sum,entry) => sum + entry.item.price*entry.quantity, 0));
}
function clearForm(){
  editing = null; parts = {};
  $('name').value = $('price').value = ''; $('yield').value = 1;
  renderParts();
}

$('add').onclick = () => {
  const id = $('pick').value; if (id === '') return;
  parts[id] = (parts[id] || 0) + Math.max(1, Math.floor(+$('qty').value) || 1);
  renderParts();
};
$('parts').onclick = e => { const b = e.target.closest('button'); if (b){ delete parts[b.dataset.id]; renderParts(); } };
$('reset').onclick = clearForm;
$('save').onclick = () => {
  const name = $('name').value.trim();
  if (!name || !Object.keys(parts).length) return alert('Bitte Name und mindestens eine Zutat eintragen.');
  const r = {name, yield:Math.max(1, Math.floor(+$('yield').value) || 1), price:+$('price').value || 0, parts:{...parts}};
  const same = recipes.findIndex(x => x.name === name);
  if (same >= 0 && same !== editing && !confirm(`„${name}“ überschreiben?`)) return;
  if (same >= 0){
    recipes[same] = r;
    if (editing !== null && editing !== same) recipes.splice(editing, 1);
  } else if (editing !== null) recipes[editing] = r;
  else recipes.push(r);
  write('herstellungsrechner', recipes);
  clearForm(); renderRecipes();
};
$('recipes').oninput = e => {
  const card = e.target.closest('.recipe'), r = recipes[card.dataset.n];
  times[r.name] = Math.max(1, Math.floor(+e.target.value) || 1);
  card.querySelector('.out').innerHTML = details(r, times[r.name]);
};
$('recipes').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const n = +b.closest('.recipe').dataset.n, r = recipes[n];
  if (b.dataset.a === 'edit'){
    editing = n; parts = {...r.parts};
    $('name').value = r.name; $('yield').value = r.yield; $('price').value = r.price || '';
    renderParts(); scrollTo(0,0);
  } else if (b.dataset.a === 'del'){
    if (!confirm(`„${r.name}“ löschen?`)) return;
    recipes.splice(n,1); write('herstellungsrechner', recipes); clearForm(); renderRecipes();
  } else {
    const s = main();
    for (const [id,q] of Object.entries(r.parts)) s.cart[id] = (s.cart[id] || 0) + q * (times[r.name] || 1);
    if (write('wirtschaftsrechner', s)) {
      renderNeeded();
      b.textContent = 'Übernommen ✓';
    }
  }
};
window.onfocus = () => { options(); renderParts(); renderRecipes(); renderNeeded(); };
window.addEventListener('storage', event => { if (event.key === 'wirtschaftsrechner') renderNeeded(); });
options(); renderParts(); renderRecipes(); renderNeeded();
