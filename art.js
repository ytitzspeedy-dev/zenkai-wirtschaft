// Gezeichnete Symbole (SVG) mit Licht und Schatten
const P = (d,f,x='') => `<path d="${d}" fill="${f}" ${x}/>`;
const E = (cx,cy,rx,ry,f,x='') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" ${x}/>`;
const bar = (top,side,end) => P('M12 56 58 30 90 42 44 70Z',top)+P('M12 56 44 70 46 84 16 70Z',end)+P('M44 70 90 42 86 58 46 84Z',side)+P('M22 55 58 35 66 38 30 58Z','#fff','opacity=".35"');
const rock = (a,b,c,fleck) => P('M14 66 24 40 45 22 70 28 88 52 78 76 48 84 24 80Z',b)+P('M24 40 45 22 70 28 56 48 34 52Z',a)+P('M56 48 70 28 88 52 78 76 60 68Z',c)+P('M38 62l8-7 6 8-9 5zM63 56l9 3-5 8zM42 34l10-3-4 9z',fleck);
const leaf = (x,y,r,f) => `<g transform="rotate(${r} ${x} ${y})">${E(x,y,6,17,f)}</g>`;
const many = (pts,fn) => pts.map(p => fn(...[].concat(p))).join('');
const log = (x,y) => P(`M${x} ${y-14}h34v28H${x}Z`,'#7a4a24')+E(x+34,y,8,14,'#6b3f1e')+E(x,y,11,14,'#d9a566')+E(x,y,6,8,'none','stroke="#8a5a2c" stroke-width="2"');
const art = {
 'Chakra-Metall': P('M16 62 40 26 74 20 86 42 60 80 30 82Z','#2b2350')+P('M40 26 74 20 62 48 34 56Z','#4a3c8c')+E(52,48,14,14,'none','stroke="#7fe6ff" stroke-width="4"')+E(52,48,5,5,'#e8fbff')+P('M30 72 45 60M66 62 78 42','none','stroke="#b78bff" stroke-width="3"'),
 'Eisenbarren': bar('#c3c8ce','#767d86','#8d949d'),
 'Titanbarren': bar('#eef4fb','#8fa0b5','#aebccd'),
 'Goldbarren': bar('#ffe36b','#b87a0c','#dc9f1b'),
 'Eisenerz': rock('#8b847f','#5c5552','#3d3937','#c4744a'),
 'Titanerz': rock('#9aa6b4','#626d7c','#414a57','#d5ecff'),
 'Goldnugget': rock('#ffe979','#e3a81d','#a86f0b','#fff6bf'),
 'Kupfer': rock('#f0a476','#b8653a','#80401f','#63b59a'),
 'Kohle': rock('#4a4a50','#242428','#111114','#8a8a96'),
 'Steinsalz': rock('#fff6f1','#efd3c8','#cfa99d','#fff'),
 'Harz': rock('#ffc14d','#e2720f','#a9420a','#fff0b0')+E(36,82,16,6,'#f08a18'),
 'Holz': log(22,70)+log(46,70)+log(34,42),
 'Fell': P('M50 12 62 24 82 20 76 40 90 54 74 62 78 84 60 76 50 90 40 76 22 84 26 62 10 54 24 40 18 20 38 24Z','#a8713f')+E(50,50,18,27,'#d8ac78')+E(50,48,7,18,'#f0d4a8'),
 'Exemplare': P('M20 26 72 16 84 70 32 82Z','#8a5b33')+P('M24 24 74 16 82 66 32 76Z','#f1e2bd')+P('M52 30V66','none','stroke="#56783a" stroke-width="3"')+many([[45,46,-40],[60,52,40]],(x,y,r)=>leaf(x,y,r,'#729a45'))+E(52,30,8,8,'#9a5fb5'),
 'Fleisch': P('M20 56C14 30 40 18 62 26S92 56 76 72 26 84 20 56Z','#b8323a')+P('M32 52C34 36 52 34 62 42S70 64 56 66 30 66 32 52Z','#e0676a')+E(48,52,8,7,'#f6e7d3'),
 'Lachs': P('M12 50C28 26 58 26 72 46L90 30 86 52 90 72 72 56C56 76 28 74 12 50Z','#e98772')+P('M12 50C28 26 58 26 72 46 50 42 28 44 12 50Z','#5f7481')+E(27,47,3,3,'#111')+P('M40 38Q48 50 40 64','none','stroke="#b95a4a" stroke-width="2"'),
 'Lavendel': P('M50 90 34 30M50 90V20M50 90 68 30','none','stroke="#5c8a46" stroke-width="3"')+many([[34,30],[50,20],[68,30]],(x,y)=>many([0,1,2,3,4],n=>E(x+(n%2?4:-4),y+n*7,5,6,n%2?'#8e6bc9':'#b294e6'))),
 'Bambussprosse': P('M50 10C72 36 76 66 68 86H32C24 66 28 36 50 10Z','#c9b26a')+P('M32 86C30 62 42 46 62 34 56 56 52 74 54 86Z','#8f7a3d')+P('M68 86C68 70 60 60 40 48 46 64 46 76 44 86Z','#a99a4c'),
 'Nori-Algen': P('M18 30 66 18 82 66 34 80Z','#14261d')+P('M24 26 72 20 80 62 32 72Z','#24432f')+P('M32 36l34-6M36 48l34-6M40 60l34-6','none','stroke="#4b7a54" stroke-width="2"'),
 'Wildhonig': P('M30 30H70L78 46V76Q76 86 66 86H34Q24 86 22 76V46Z','#eaa114')+P('M28 20H72V32H28Z','#8a5b33')+E(50,58,17,14,'#fbe6a8')+P('M31 44V76','none','stroke="#fff" stroke-width="5" opacity=".5"')
};
// Verlauf, Kontur, Leuchten und Glanz für jedes Symbol
const mix = (hex,to,t) => { let h = hex.slice(1); if (h.length === 3) h = [...h].map(c => c+c).join(''); return '#' + [0,2,4].map(i => Math.round(parseInt(h.slice(i,i+2),16)*(1-t) + to*t).toString(16).padStart(2,'0')).join(''); };
const glows = {'Chakra-Metall':'#8f6bff','Goldbarren':'#ffd23f','Goldnugget':'#ffd23f','Harz':'#ff9a2e','Wildhonig':'#ffc83d','Lavendel':'#b294e6','Titanbarren':'#bfe0ff','Titanerz':'#7fc4ff'};
const star = (x,y,r) => P(`M${x} ${y-r}Q${x} ${y} ${x+r} ${y}Q${x} ${y} ${x} ${y+r}Q${x} ${y} ${x-r} ${y}Q${x} ${y} ${x} ${y-r}Z`,'#fff');
const artUrl = n => {
  let defs = '', k = 0;
  const body = art[n].replace(/fill="(#[0-9a-f]{3,6})"/gi, (m,c) => {
    const id = 'g' + k++;
    defs += `<linearGradient id="${id}" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="${mix(c,255,.45)}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${mix(c,0,.45)}"/></linearGradient>`;
    return `fill="url(#${id})"`;
  });
  const glow = glows[n] || '#fff1d0';
  return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="200" height="200"><defs>${defs}<radialGradient id="bg"><stop stop-color="${glow}" stop-opacity=".85"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient><filter id="o" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="0" stdDeviation=".8" flood-color="#140a05"/><feDropShadow dx="0" dy="0" stdDeviation=".8" flood-color="#140a05"/><feDropShadow dx="2" dy="4" stdDeviation="2.5" flood-opacity=".55"/></filter></defs><circle cx="50" cy="50" r="50" fill="url(#bg)"/><g filter="url(#o)" stroke-linejoin="round">${body}</g>${glows[n] ? star(78,22,9)+star(22,36,5)+star(70,74,4) : ''}</svg>`);
};
