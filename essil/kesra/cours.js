/* Kesra (كسرة) — les fractions de 5e d'Essil : le cours (6 parties et leurs ateliers), les exercices en 3 niveaux, le défi du four, la mini-évaluation.
   Logique et questions : regles.js (window.KesraR). Suivi : clé essil-kesra (Famille.track) ; tickets = étoiles (60 au plus). */
(() => {
const K = window.KesraR, $ = id => document.getElementById(id), KEY = 'essil-kesra';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const melange = t => { t = t.slice(); for(let i = t.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } return t; };
const IMG = n => 'kesra/img/' + n + '.webp';
/* [a/b] → fraction empilée ; et pour la voix → « trois quarts » */
const fr = s => String(s).replace(/\[([^\]\/]+)\/([^\]]+)\]/g, '<span class="fr"><span>$1</span><span>$2</span></span>');
const etoilesTxt = e => '★'.repeat(e) + '☆'.repeat(3 - e);
const pourVoix = s => String(s).replace(/<[^>]+>/g, '')
  .replace(/\[(\d+)\/(\d+)\]/g, (m, a, b) => K.enMots(+a, +b))
  .replace(/\[([^\]\/]+)\/([^\]]+)\]/g, ' $1 sur $2 ').replace(/\(/g, ' ').replace(/\)/g, ' ')
  .replace(/×/g, ' fois ').replace(/÷/g, ' divisé par ').replace(/−/g, ' moins ').replace(/ - /g, ' moins ').replace(/…/g, ' combien ')
  .replace(/ < /g, ' est plus petit que ').replace(/ > /g, ' est plus grand que ').replace(/ ≠ /g, ' n’est pas égal à ').replace(/m²/g, ' mètres carrés')
  .replace(/(\d),(\d)/g, '$1 virgule $2').replace(/’/g, "'").replace(/\s+/g, ' ').trim();
let tok = 0;
function dis(s){ const t = pourVoix(s), moi = ++tok; return new Promise(res => { if(!t || !('speechSynthesis' in window)){ res(); return; }
  try{ speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; let f = false; const fin = () => { if(!f){ f = true; res(moi === tok); } };
    u.onend = fin; u.onerror = fin; setTimeout(fin, 3000 + t.length * 90); speechSynthesis.speak(u); }catch(e){ res(); } }); }
const tais = () => { tok++; try{ speechSynthesis.cancel(); }catch(e){} };
function toast(t){ const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2400); }

/* ---------- sauvegarde ---------- */
let D = { t:0, niv:{}, vus:{}, defi:{}, eval:{ best:0, e:0 }, tickets:0 };
try{ D = Object.assign(D, JSON.parse(localStorage.getItem(KEY) || 'null') || {}); }catch(e){}
const total = () => Object.values(D.niv).reduce((a, b) => a + b, 0) + Math.max(0, ...Object.values(D.defi).map(x => x.e || 0)) + (D.eval.e || 0);
function sauve(){ D.t = Date.now(); D.tickets = total(); try{ localStorage.setItem(KEY, JSON.stringify(D)); }catch(e){} $('total').textContent = '⭐ ' + total() + ' / 60'; }
if(window.Famille){ Famille.track(KEY, 'Essil', [KEY]);
  Famille.load(KEY, 'Essil').then(r => { const d = r && r[KEY]; if(d && (d.t || 0) > (D.t || 0)){ D = Object.assign(D, d); try{ localStorage.setItem(KEY, JSON.stringify(D)); }catch(e){} sauve(); if(enCours === null) rendCours(); } }).catch(() => {}); }

/* ---------- onglets ---------- */
function onglet(o){ tais(); arreteDefi(); document.querySelectorAll('#onglets button').forEach(b => b.classList.toggle('on', b.dataset.o === o));
  ['cours', 'defi', 'eval', 'retenir'].forEach(x => $('s-' + x).hidden = x !== o);
  if(o === 'cours' && enCours === null) rendCours(); if(o === 'defi') rendDefi(); if(o === 'eval') rendEval(); if(o === 'retenir') rendRetenir(); }
document.querySelectorAll('#onglets button').forEach(b => b.onclick = () => onglet(b.dataset.o));
const enHaut = () => window.scrollTo({ top:$('onglets').offsetTop, behavior:'smooth' });

/* ================= les ateliers (dessins qu'on manipule) ================= */
const ppcm = K.ppcm, pgcd = K.pgcd;
function reglage(nom, v, min, max, fn){ const s = document.createElement('span'); s.className = 'reglage'; s.innerHTML = `${nom} <button aria-label="moins">−</button><b>${v}</b><button aria-label="plus">+</button>`;
  const [m, p] = s.querySelectorAll('button'), b = s.querySelector('b'); const set = x => { v = Math.max(min(), Math.min(max(), x)); b.textContent = v; fn(v); };
  m.onclick = () => set(v - 1); p.onclick = () => set(v + 1); s.set = set; s.val = () => v; return s; }
function kesraSVG(d, pris, opt = {}){ const R = 100, cx = 110, cy = 110; let s = `<svg viewBox="0 0 220 220" role="img" aria-label="kesra coupée en ${d}"><defs><radialGradient id="mie${opt.id || ''}"><stop offset="0" stop-color="#f7dd9f"/><stop offset="1" stop-color="#d39a3e"/></radialGradient></defs>
  <circle cx="${cx}" cy="${cy}" r="${R + 6}" fill="#a8641b"/>`;
  for(let i = 0; i < d; i++){ const a0 = -Math.PI / 2 + i * 2 * Math.PI / d, a1 = a0 + 2 * Math.PI / d, on = pris.has(i);
    const p = d === 1 ? `<circle cx="${cx}" cy="${cy}" r="${R}"` : `<path d="M${cx},${cy} L${(cx + R * Math.cos(a0)).toFixed(1)},${(cy + R * Math.sin(a0)).toFixed(1)} A${R},${R} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${(cx + R * Math.cos(a1)).toFixed(1)},${(cy + R * Math.sin(a1)).toFixed(1)} Z"`;
    s += `${p} data-i="${i}" fill="${on ? (opt.coul || '#d7263d') : `url(#mie${opt.id || ''})`}" fill-opacity="${on ? .85 : 1}" stroke="#7a3e0c" stroke-width="2.5" style="cursor:${opt.clic ? 'pointer' : 'default'}"/>`; }
  for(let i = 0; i < 26; i++){ const a = i * 2.4, r = 14 + (i * 37 % 80); s += `<circle cx="${(cx + r * Math.cos(a)).toFixed(1)}" cy="${(cy + r * Math.sin(a)).toFixed(1)}" r="1.6" fill="#3b2410" opacity=".55" pointer-events="none"/>`; }
  return s + '</svg>'; }
const barre = (n, d, coul, W = 400) => { let s = `<svg viewBox="0 0 ${W + 8} 46">`; const w = W / d;
  for(let i = 0; i < Math.max(d, n); i++){ const x = 4 + (i % d) * w + Math.floor(i / d) * 0; if(i >= d) break; s += `<rect x="${x.toFixed(1)}" y="6" width="${w.toFixed(1)}" height="34" fill="${i < n ? coul : '#f3e2bd'}" stroke="#7a3e0c" stroke-width="2"/>`; }
  return s + '</svg>'; };
const ATELIERS = [
  box => { let d = 8; const pris = new Set([0, 1, 2]);
    box.innerHTML = '<h3>🫓 Partage la kesra</h3><p class="sous">Choisis en combien de parts égales tu la coupes, puis touche les parts que tu prends.</p><div class="rg"></div><div class="dessin"></div><div class="lecture"></div><div class="sous" id="atxt"></div>';
    const dessine = () => { const a = pris.size; box.querySelector('.dessin').innerHTML = kesraSVG(d, pris, { clic:true });
      box.querySelectorAll('[data-i]').forEach(p => p.onclick = () => { const i = +p.dataset.i; pris.has(i) ? pris.delete(i) : pris.add(i); dessine(); dis(K.F(pris.size, d)); });
      box.querySelector('.lecture').innerHTML = fr(K.F(a, d) + ' = ' + a + ' ÷ ' + d + ' = ' + K.dec([a, d]));
      box.querySelector('#atxt').innerHTML = fr('Numérateur ' + a + ' : les parts prises. Dénominateur ' + d + ' : en combien on coupe. ' + (a < d ? 'La fraction est plus petite que 1.' : a === d ? 'Toute la kesra : la fraction vaut 1.' : '')); };
    box.querySelector('.rg').appendChild(reglage('Parts', d, () => 1, () => 12, v => { d = v; [...pris].forEach(i => { if(i >= d) pris.delete(i); }); dessine(); })); dessine(); },
  box => { let n = 2, d = 3, k = 4;
    box.innerHTML = '<h3>🫓 Deux kesras, la même part</h3><p class="sous">On coupe chaque part en k morceaux : on a plus de morceaux, mais exactement la même quantité de kesra.</p><div class="rg"></div><div class="dessin rang" style="justify-content:center"></div><div class="lecture"></div>';
    const dessine = () => { const a = new Set([...Array(n).keys()]), b = new Set([...Array(n * k).keys()]);
      box.querySelector('.dessin').innerHTML = `<div style="width:min(44%,200px)">${kesraSVG(d, a, { id:'a' })}</div><div style="width:min(44%,200px)">${kesraSVG(d * k, b, { id:'b', coul:'#1f3c88' })}</div>`;
      box.querySelector('.lecture').innerHTML = fr(K.F(n, d) + ' = [(' + n + '×' + k + ')/(' + d + '×' + k + ')] = ' + K.F(n * k, d * k)); };
    const rd = reglage('Dénominateur', d, () => Math.max(2, n), () => 6, v => { d = v; dessine(); });
    box.querySelector('.rg').append(reglage('Numérateur', n, () => 1, () => d, v => { n = v; dessine(); }), rd, reglage('k', k, () => 1, () => 4, v => { k = v; dessine(); })); dessine(); },
  box => { let a = [3, 4], b = [5, 6];
    box.innerHTML = '<h3>📏 Les deux barres</h3><p class="sous">Deux barres de la même longueur : laquelle est la plus remplie ?</p><div class="rg"></div><div class="dessin"></div><div class="lecture"></div>';
    const dessine = () => { const c = K.cmp(a, b), m = ppcm(a[1], b[1]);
      box.querySelector('.dessin').innerHTML = '<div class="rang"><span style="width:56px">' + fr(K.F(a[0], a[1])) + '</span><div style="flex:1">' + barre(a[0], a[1], '#d7263d') + '</div></div><div class="rang"><span style="width:56px">' + fr(K.F(b[0], b[1])) + '</span><div style="flex:1">' + barre(b[0], b[1], '#1f3c88') + '</div></div>';
      box.querySelector('.lecture').innerHTML = fr(K.F(a[0] * m / a[1], m) + ' et ' + K.F(b[0] * m / b[1], m) + ' : ' + K.F(a[0], a[1]) + ' ' + (c < 0 ? '<' : c > 0 ? '>' : '=') + ' ' + K.F(b[0], b[1])); };
    box.querySelector('.rg').append(reglage('Rouge', a[0], () => 0, () => a[1], v => { a[0] = v; dessine(); }), reglage('sur', a[1], () => Math.max(1, a[0]), () => 12, v => { a[1] = v; dessine(); }),
      reglage('Bleue', b[0], () => 0, () => b[1], v => { b[0] = v; dessine(); }), reglage('sur', b[1], () => Math.max(1, b[0]), () => 12, v => { b[1] = v; dessine(); })); dessine(); },
  box => { let a = [1, 2], b = [1, 3];
    box.innerHTML = '<h3>➕ Additionner sur une barre</h3><p class="sous">On coupe la barre en parts assez petites pour les deux fractions (le même dénominateur), puis on met les parts bout à bout.</p><div class="rg"></div><div class="dessin"></div><div class="lecture"></div>';
    const dessine = () => { const m = ppcm(a[1], b[1]), x = a[0] * m / a[1], y = b[0] * m / b[1], W = 400, w = W / m; let s = `<svg viewBox="0 0 408 46">`;
      for(let i = 0; i < m; i++) s += `<rect x="${(4 + i * w).toFixed(1)}" y="6" width="${w.toFixed(1)}" height="34" fill="${i < x ? '#d7263d' : i < x + y ? '#1f3c88' : '#f3e2bd'}" stroke="#7a3e0c" stroke-width="2"/>`;
      box.querySelector('.dessin').innerHTML = s + '</svg>' + (x + y > m ? '<p class="message ko">Ça dépasse la barre entière : le résultat est plus grand que 1 !</p>' : '');
      const r = K.red([x + y, m]); box.querySelector('.lecture').innerHTML = fr(K.F(a[0], a[1]) + ' + ' + K.F(b[0], b[1]) + ' = ' + K.F(x, m) + ' + ' + K.F(y, m) + ' = ' + K.F(x + y, m) + (r[1] !== m ? ' = ' + K.F(r[0], r[1]) : '')); };
    box.querySelector('.rg').append(reglage('Rouge', a[0], () => 1, () => a[1], v => { a[0] = v; dessine(); }), reglage('sur', a[1], () => Math.max(2, a[0]), () => 8, v => { a[1] = v; dessine(); }),
      reglage('Bleue', b[0], () => 1, () => b[1], v => { b[0] = v; dessine(); }), reglage('sur', b[1], () => Math.max(2, b[0]), () => 8, v => { b[1] = v; dessine(); })); dessine(); },
  box => { let a = [2, 3], b = [3, 4];
    box.innerHTML = '<h3>🌱 Le jardin découpé</h3><p class="sous">On plante des tomates sur ' + fr('[3/4]') + ' du jardin… et des poivrons rouges sur les ' + fr('[2/3]') + ' de ces tomates : quelle part du jardin ? Change les fractions.</p><div class="rg"></div><div class="dessin"></div><div class="lecture"></div>';
    const dessine = () => { const W = 360, H = 220, cw = W / b[1], ch = H / a[1]; let s = `<svg viewBox="0 0 ${W + 8} ${H + 8}"><rect x="4" y="4" width="${W}" height="${H}" fill="#e9d6a6" stroke="#7a3e0c" stroke-width="3"/>`;
      for(let j = 0; j < b[1]; j++) for(let i = 0; i < a[1]; i++){ const t = j < b[0], p = t && i < a[0]; s += `<rect x="${(4 + j * cw).toFixed(1)}" y="${(4 + i * ch).toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" fill="${p ? '#d7263d' : t ? '#7fbf6a' : 'transparent'}" stroke="#7a3e0c" stroke-width="1.5"/>`; }
      box.querySelector('.dessin').innerHTML = s + '</svg>';
      const r = [a[0] * b[0], a[1] * b[1]], rr = K.red(r); box.querySelector('.lecture').innerHTML = fr(K.F(a[0], a[1]) + ' × ' + K.F(b[0], b[1]) + ' = [(' + a[0] + '×' + b[0] + ')/(' + a[1] + '×' + b[1] + ')] = ' + K.F(r[0], r[1]) + (rr[1] !== r[1] ? ' = ' + K.F(rr[0], rr[1]) : '')) + '<div class="sous">En rouge : ' + r[0] + ' cases sur ' + r[1] + '.</div>'; };
    box.querySelector('.rg').append(reglage('Tomates', b[0], () => 1, () => b[1], v => { b[0] = v; dessine(); }), reglage('sur', b[1], () => Math.max(2, b[0]), () => 6, v => { b[1] = v; dessine(); }),
      reglage('Poivrons', a[0], () => 1, () => a[1], v => { a[0] = v; dessine(); }), reglage('sur', a[1], () => Math.max(2, a[0]), () => 6, v => { a[1] = v; dessine(); })); dessine(); },
  box => { let a = 3, b = 5, g = 4;
    box.innerHTML = '<h3>🐎 Les chevaux du club</h3><p class="sous">On range les chevaux en ' + b + ' groupes égaux, puis on prend ' + a + ' groupes.</p><div class="rg"></div><div class="dessin" style="text-align:left"></div><div class="lecture"></div>';
    const dessine = () => { const N = b * g; let s = '';
      for(let i = 0; i < b; i++) s += `<div style="display:inline-flex;flex-wrap:wrap;gap:2px;margin:4px;padding:6px;border-radius:12px;border:3px solid ${i < a ? '#d7263d' : '#d8c39b'};background:${i < a ? '#ffe6e6' : '#fff'};font-size:22px">${'🐎'.repeat(g)}</div>`;
      box.querySelector('.dessin').innerHTML = s; box.querySelector('p.sous').innerHTML = 'On range les ' + N + ' chevaux en ' + b + ' groupes égaux, puis on prend ' + a + ' groupe' + (a > 1 ? 's' : '') + '.';
      box.querySelector('.lecture').innerHTML = fr(K.F(a, b) + ' de ' + N + ' = ' + N + ' ÷ ' + b + ' × ' + a + ' = ' + g + ' × ' + a + ' = ' + g * a); };
    box.querySelector('.rg').append(reglage('Prendre', a, () => 1, () => b, v => { a = v; dessine(); }), reglage('Groupes', b, () => Math.max(2, a), () => 6, v => { b = v; dessine(); }), reglage('Chevaux par groupe', g, () => 1, () => 6, v => { g = v; dessine(); })); dessine(); } ];

/* ================= le cours (d'après la fiche) ================= */
const LECONS = [
  { img:'pain', titre:'Rappels : qu’est-ce qu’une fraction ?', notion:'Fraction = partage = quotient', cartes:[
    ['def', 'Définition', 'Une <b>fraction</b> s’écrit [a/b] où <b>a</b> est le <b>numérateur</b> et <b>b</b> le <b>dénominateur</b> (b ≠ 0).<ul><li>Le dénominateur indique en combien de parts égales on partage l’unité.</li><li>Le numérateur indique combien de parts on prend.</li><li>[a/b] est aussi le <b>quotient</b> de a par b : [a/b] = a ÷ b.</li></ul>'],
    ['prop', 'Cas particuliers à connaître', '<ul><li>Si a < b, la fraction est <b>inférieure à 1</b> : [3/4] < 1.</li><li>Si a = b, la fraction vaut <b>1</b> : [5/5] = 1.</li><li>Si a > b, la fraction est <b>supérieure à 1</b> : [7/4] > 1.</li><li>Une <b>fraction décimale</b> a pour dénominateur 10, 100, 1 000… : [7/10] = 0,7.</li></ul>'],
    ['ex', 'Exemple', '[3/4] = 3 ÷ 4 = 0,75. On partage une unité en 4 parts égales et on en prend 3.'] ] },
  { img:'makroud', titre:'Fractions égales et simplification', notion:'[a/b] = [(a×k)/(b×k)]', cartes:[
    ['prop', 'Propriété', 'On ne change pas la valeur d’une fraction en <b>multipliant</b> (ou en <b>divisant</b>) son numérateur et son dénominateur par un <b>même nombre non nul</b> k :<p class="grand">[a/b] = [(a×k)/(b×k)] et [a/b] = [(a÷k)/(b÷k)]</p>'],
    ['def', 'Simplifier une fraction', '<b>Simplifier</b> une fraction, c’est la remplacer par une fraction égale avec un numérateur et un dénominateur plus petits, en divisant par un diviseur commun. Une fraction est <b>irréductible</b> quand on ne peut plus la simplifier (le seul diviseur commun est 1).<p><b>Astuce :</b> utilise les critères de divisibilité (par 2, 3, 5, 9, 10) pour repérer un diviseur commun.</p>'],
    ['ex', 'Exemples', '[2/3] = [(2×4)/(3×4)] = [8/12].<br>[12/18] = [(12÷6)/(18÷6)] = [2/3] (on divise par 6, le plus grand diviseur commun). [2/3] est irréductible.'] ] },
  { img:'jarres', titre:'Comparer des fractions', notion:'Le même dénominateur', cartes:[
    ['prop', 'Propriétés', '<ul><li><b>Même dénominateur :</b> la plus grande fraction est celle qui a le plus grand numérateur. [5/9] < [7/9].</li><li><b>Même numérateur :</b> la plus grande fraction est celle qui a le plus <b>petit</b> dénominateur. [3/8] < [3/5].</li><li><b>Comparer à 1 :</b> si a < b alors [a/b] < 1 ; si a > b alors [a/b] > 1.</li><li><b>Cas général :</b> on <b>réduit au même dénominateur</b> (un multiple commun), puis on compare les numérateurs.</li></ul>'],
    ['ex', 'Exemple', 'Comparons [3/4] et [5/6]. Un multiple commun de 4 et 6 est 12. [3/4] = [9/12] et [5/6] = [10/12]. Comme 9 < 10, on a [3/4] < [5/6].'] ] },
  { img:'baklawa', titre:'Additionner et soustraire', notion:'Le dénominateur commun', cartes:[
    ['prop', 'Même dénominateur', 'On additionne (ou on soustrait) les numérateurs et on <b>garde le dénominateur</b>.<p class="grand">[a/c] + [b/c] = [(a+b)/c] et [a/c] − [b/c] = [(a−b)/c]</p>'],
    ['prop', 'Dénominateurs différents', 'On <b>réduit d’abord au même dénominateur</b> (on cherche un multiple commun, le plus petit possible), puis on applique la règle précédente. On simplifie ensuite le résultat si possible.'],
    ['ex', 'Exemples', '[2/3] + [1/6] = [4/6] + [1/6] = [5/6].<br>[3/4] − [1/6] = [9/12] − [2/12] = [7/12].'],
    ['att', 'Attention !', '[1/2] + [1/3] n’est pas égal à [2/5]. On n’additionne <b>jamais</b> les dénominateurs.'] ] },
  { img:'jardin', titre:'Multiplier des fractions', notion:'Numérateur × numérateur', cartes:[
    ['prop', 'Propriété', 'Pour multiplier deux fractions, on multiplie les numérateurs entre eux et les dénominateurs entre eux :<p class="grand">[a/b] × [c/d] = [(a×c)/(b×d)]</p>Pour multiplier un nombre entier par une fraction : 4 × [3/5] = [(4×3)/5] = [12/5].'],
    ['prop', 'Simplifier avant de calculer', 'On peut simplifier <b>avant</b> de multiplier pour obtenir directement une fraction irréductible :<br>[3/4] × [8/9] = [(3×8)/(4×9)] = [(3×2×4)/(4×3×3)] = [2/3].'],
    ['ex', 'Exemple', '[2/3] × [5/7] = [(2×5)/(3×7)] = [10/21].'] ] },
  { img:'chevaux', titre:'Fraction d’une quantité', notion:'Des problèmes concrets', cartes:[
    ['prop', 'Propriété', 'Prendre une fraction [a/b] d’une quantité N, c’est multiplier N par [a/b] :<p class="grand">[a/b] de N = [a/b] × N = N ÷ b × a</p>'],
    ['ex', 'Exemple', '[3/5] de 40 = 40 ÷ 5 × 3 = 8 × 3 = 24.'] ] } ];

let enCours = null;
function rendCours(){ enCours = null; const box = $('cours');
  box.innerHTML = `<div class="boite"><h2>🫓 Le cours en 6 parties</h2><p class="sous">Comme ta fiche : chaque partie a son cours (définitions, propriétés, exemples), un atelier pour manipuler, puis des exercices en trois niveaux : ★ je m’entraîne, ★★ je progresse, ★★★ je me perfectionne. La première fois, ce sont les exercices de ta fiche ; ensuite, d’autres du même genre.</p>
    <div class="parties">${LECONS.map((L, i) => { const e = [0, 1, 2].map(l => D.niv[i + '-' + l] || 0); return `<button class="partie" data-i="${i}"><img src="${IMG(L.img)}" alt="" loading="lazy"><span class="t"><b>Partie ${i + 1} · ${fr(L.notion)}</b>${esc(L.titre)}</span><span class="e">★ ${etoilesTxt(e[0])} · ★★ ${etoilesTxt(e[1])} · ★★★ ${etoilesTxt(e[2])}</span></button>`; }).join('')}</div></div>`;
  box.querySelectorAll('.partie').forEach(b => b.onclick = () => ouvrePartie(+b.dataset.i)); }
function ouvrePartie(i){ tais(); enCours = i; const L = LECONS[i], P = K.PARTIES[i], box = $('cours');
  box.innerHTML = `<div class="boite"><div class="fil"><button class="btn clair" id="pRet">← Les parties</button><h2>Partie ${i + 1} · ${esc(L.titre)}</h2></div>
    <div class="lecon"><div>${L.cartes.map(([c, h, t], k) => `<div class="cadre ${c}"><h3>${esc(h)} <button class="btn clair" data-lis="${k}" style="min-height:40px;padding:4px 12px;font-size:15px;float:right">🔊</button></h3>${fr(t)}</div>`).join('')}</div>
    <div><img class="photo" src="${IMG(L.img)}" alt=""><div class="atelier" id="atelier"></div></div></div></div>
    <div class="boite exo" id="exo"><h2>✏️ Les exercices</h2><p class="sous">Choisis ton niveau. Les étoiles : 3 sans erreur, 2 avec une seule erreur, 1 sinon.</p><div class="niveaux" id="niv"></div><div id="exoBox"></div></div>
    <div class="rang" style="justify-content:space-between">${i > 0 ? '<button class="btn clair" id="pAv">← Partie ' + i + '</button>' : '<span></span>'}${i < 5 ? '<button class="btn" id="pAp">Partie ' + (i + 2) + ' →</button>' : '<button class="btn or" id="pEv">📝 La mini-évaluation →</button>'}</div>`;
  ATELIERS[i]($('atelier'));
  box.querySelectorAll('[data-lis]').forEach(b => b.onclick = () => { const [, h, t] = L.cartes[+b.dataset.lis]; dis(h + '. ' + t); });
  const niv = () => { $('niv').innerHTML = ['★ Je m’entraîne', '★★ Je progresse', '★★★ Je me perfectionne'].map((n, l) => `<button data-l="${l}">${n}<small>${etoilesTxt(D.niv[i + '-' + l] || 0)}${D.vus[i + '-' + l] ? '' : ' · exercices de ta fiche'}</small></button>`).join('');
    $('niv').querySelectorAll('button').forEach(b => b.onclick = () => lanceNiveau(+b.dataset.l)); };
  const lanceNiveau = l => { const k = i + '-' + l, qs = K.serie(i, l, K.Rng(Date.now() & 0xffffff), !D.vus[k]);
    serie($('exoBox'), qs, { titre:'Partie ' + (i + 1) + ' · ' + ['★', '★★', '★★★'][l] }).then(r => { D.vus[k] = true; const e = r.erreurs === 0 ? 3 : r.erreurs === 1 ? 2 : 1; if(e > (D.niv[k] || 0)) D.niv[k] = e; sauve(); niv();
      fin($('exoBox'), e, r.premiers + ' / ' + qs.length + ' du premier coup', () => lanceNiveau(l), l < 2 ? () => lanceNiveau(l + 1) : null, l < 2 ? 'Niveau ' + ['★★', '★★★'][l] + ' →' : ''); }); };
  niv();
  $('pRet').onclick = () => { tais(); rendCours(); enHaut(); };
  if($('pAv')) $('pAv').onclick = () => { ouvrePartie(i - 1); enHaut(); };
  if($('pAp')) $('pAp').onclick = () => { ouvrePartie(i + 1); enHaut(); };
  if($('pEv')) $('pEv').onclick = () => onglet('eval');
  enHaut(); }
function fin(box, e, ligne, refaire, suite, suiteTxt){
  box.innerHTML = `<div class="fin"><div class="et">${etoilesTxt(e)}</div><p style="font-size:22px;font-weight:800">${ligne}</p><p>${e === 3 ? 'Parfait, sans une seule erreur !' : e === 2 ? 'Très bien ! Une erreur seulement.' : 'Relis le cours et le corrigé, puis réessaie : la prochaine sera la bonne.'}</p>
    <div class="rang" style="justify-content:center"><button class="btn clair" data-a="r">↻ Une autre série</button>${suite ? `<button class="btn" data-a="s">${suiteTxt}</button>` : ''}</div></div>`;
  dis(e === 3 ? 'Parfait, trois étoiles !' : e === 2 ? 'Très bien, deux étoiles !' : 'Une étoile. Relis bien le cours, et réessaie !');
  box.querySelector('[data-a="r"]').onclick = refaire; if(suite) box.querySelector('[data-a="s"]').onclick = suite; }

/* ================= poser une question et lire la réponse ================= */
let clavier = null;   // la saisie en cours (pour le clavier de l'ordinateur)
document.addEventListener('keydown', e => { if(!clavier || e.ctrlKey || e.metaKey || e.altKey) return; if(/^[0-9]$/.test(e.key) || [',', '.', '/', 'Backspace', 'Enter', 'Tab'].includes(e.key)){ e.preventDefault(); clavier(e.key); } });
/* affiche q dans zone ; appelle rep(réponse) à chaque validation ; renvoie { bloque(), montre(i) } */
function saisie(zone, q, rep, opts = {}){
  clavier = null; window.__kesraQ = q;
  if(q.type === 'frac' || q.type === 'nb'){ const deux = q.type === 'frac'; let v = ['', ''], f = 0;
    zone.innerHTML = `<div class="saisie"><div class="case">${deux ? '<div class="bx" data-f="0"></div><div class="barre"></div><div class="bx" data-f="1"></div>' : '<div class="bx" data-f="0" style="min-width:160px"></div>'}</div>
      <div class="pave">${['7', '8', '9', '⌫', '4', '5', '6', deux ? '↕' : ',', '1', '2', '3', '0'].map(k => `<button class="${'⌫↕,'.includes(k) ? 'sp' : ''}" data-k="${k}">${k}</button>`).join('')}<button class="ok" data-k="OK">✔ Valider</button></div></div>
      ${deux ? '<p class="sous" style="margin-top:8px">Touche une case pour choisir le numérateur ou le dénominateur (↕ change de case). Pour un nombre entier, laisse le dénominateur vide.</p>' : ''}`;
    const bx = zone.querySelectorAll('.bx'), maj = () => bx.forEach((b, i) => { b.textContent = v[i]; b.classList.toggle('focus', i === f); });
    bx.forEach(b => b.onclick = () => { f = +b.dataset.f; maj(); });
    const touche = k => { if(zone.dataset.bloque) return;
      if(k === '⌫' || k === 'Backspace'){ if(!v[f] && deux && f === 1) f = 0; else v[f] = v[f].slice(0, -1); }
      else if(k === '↕' || k === '/' || k === 'Tab'){ if(deux) f = 1 - f; }
      else if(k === ',' || k === '.'){ if(!deux && !v[0].includes(',')) v[0] += v[0] ? ',' : '0,'; }
      else if(k === 'OK' || k === 'Enter'){ if(!v[0]) return; if(deux) rep([parseInt(v[0], 10), v[1] ? parseInt(v[1], 10) : 1]); else rep(parseFloat(v[0].replace(',', '.'))); return; }
      else if(/^[0-9]$/.test(k) && v[f].length < 7) v[f] += k;
      maj(); };
    zone.querySelectorAll('[data-k]').forEach(b => b.onclick = () => touche(b.dataset.k)); clavier = touche; maj();
    return { bloque(){ zone.dataset.bloque = 1; clavier = null; }, efface(){ v = ['', '']; f = 0; maj(); } }; }
  if(q.type === 'choix'){ const ordre = opts.melange === false ? q.opts.map((_, i) => i) : (/^[<>=]$/.test(q.opts[0]) ? q.opts.map((_, i) => i) : melange(q.opts.map((_, i) => i)));
    zone.innerHTML = `<div class="choix attente">${ordre.map(i => `<button data-i="${i}" disabled>${fr(esc(q.opts[i]).replace(/&lt;/g, '<').replace(/&gt;/g, '>'))}</button>`).join('')}</div>`;
    zone.querySelectorAll('.choix button').forEach(b => b.innerHTML = fr(q.opts[+b.dataset.i].replace(/</g, '&lt;').replace(/>/g, '&gt;')));
    setTimeout(() => { zone.querySelector('.choix').classList.remove('attente'); zone.querySelectorAll('.choix button').forEach(b => { if(!b.classList.contains('faux')) b.disabled = false; }); }, opts.delai ?? 1200);
    zone.querySelectorAll('.choix button').forEach(b => b.onclick = () => { if(zone.dataset.bloque) return; b._derniere = true; rep(+b.dataset.i, b); });
    return { bloque(){ zone.dataset.bloque = 1; zone.querySelectorAll('.choix button').forEach(b => b.disabled = true); }, montre(i){ const b = zone.querySelector(`.choix [data-i="${i}"]`); if(b) b.classList.add('bon'); }, barre(b){ b.classList.add('faux'); b.disabled = true; }, efface(){} }; }
  if(q.type === 'ordre'){ let pris = [];
    zone.innerHTML = `<div class="rangee" aria-live="polite"><span class="sous" style="margin:0">Touche les fractions de la plus petite à la plus grande…</span></div><div class="ordre">${q.opts.map((x, i) => `<button data-i="${i}">${fr(K.F(x[0], x[1]))}</button>`).join('')}</div><div class="rang" style="margin-top:10px"><button class="btn clair" data-a="z">↺ Recommencer</button></div>`;
    const ra = zone.querySelector('.rangee'), maj = () => { ra.innerHTML = pris.length ? fr(pris.map(i => K.F(q.opts[i][0], q.opts[i][1])).join(' &lt; ')) : '<span class="sous" style="margin:0">Touche les fractions de la plus petite à la plus grande…</span>'; zone.querySelectorAll('.ordre button').forEach(b => b.classList.toggle('pris', pris.includes(+b.dataset.i))); };
    zone.querySelectorAll('.ordre button').forEach(b => b.onclick = () => { if(zone.dataset.bloque || pris.includes(+b.dataset.i)) return; pris.push(+b.dataset.i); maj(); if(pris.length === q.opts.length) rep(pris.slice()); });
    zone.querySelector('[data-a="z"]').onclick = () => { if(zone.dataset.bloque) return; pris = []; maj(); };
    return { bloque(){ zone.dataset.bloque = 1; }, efface(){ pris = []; maj(); } }; } }

/* une série contrôlée : 1re erreur = indice ; 2e erreur = corrigé, la question revient à la fin. → { erreurs, premiers } */
function serie(box, qs, o = {}){ return new Promise(res => { const file = qs.map(q => ({ q, revient:false })), n = qs.length; let fait = 0, erreurs = 0, premiers = 0;
  const suivante = () => { tais(); if(!file.length){ clavier = null; res({ erreurs, premiers }); return; } const it = file.shift(), q = it.q; let err = 0, tFaux = 0;
    box.innerHTML = `<div class="barreq"><i style="width:${Math.round(fait / n * 100)}%"></i></div><div class="num">${esc(o.titre || '')} · question ${Math.min(fait + 1, n)} / ${n}${it.revient ? ' · elle revient !' : ''}</div><div class="q">${fr(q.t)}</div><div class="zone"></div><div class="message" aria-live="polite"></div><div class="rang" id="nx" style="margin-top:8px"></div>`;
    const msg = box.querySelector('.message'), z = box.querySelector('.zone'); dis(q.t);
    const fini = ok => { S.bloque(); fait++; if(ok && !err && !it.revient) premiers++;
      const b = document.createElement('button'); b.className = 'btn'; b.textContent = file.length ? 'Question suivante →' : 'Voir mes étoiles →'; b.onclick = suivante; box.querySelector('#nx').appendChild(b); b.focus({ preventScroll:true }); };
    const S = saisie(z, q, (r, bouton) => { const v = K.verifie(q, r);
      if(v.ok){ if(q.type === 'choix') S.montre(q.rep); msg.className = 'message ok'; msg.innerHTML = '✅ Bravo !' + (q.etapes ? '<div class="corrige">' + fr(q.etapes) + '</div>' : ''); dis('Bravo !'); fini(true); return; }
      if(v.presque){ msg.className = 'message info'; msg.innerHTML = '🤏 ' + (v.msg || 'C’est la bonne valeur, mais écris-la exactement comme demandé.'); dis(v.msg || 'Presque !'); if(S.efface) S.efface(); return; }
      const now = Date.now(); err++; if(!it.revient) erreurs += err === 1 ? 1 : 0; if(bouton && S.barre) S.barre(bouton);
      if(now - tFaux < 1000){ msg.className = 'message info'; msg.textContent = '🐢 Doucement… prends le temps de calculer.'; S.bloque(); setTimeout(() => { delete z.dataset.bloque; z.querySelectorAll('.choix button').forEach(b => { if(!b.classList.contains('faux')) b.disabled = false; }); }, 4000); }
      tFaux = now;
      if(err === 1){ msg.className = 'message ko'; msg.innerHTML = '💡 Pas encore. ' + (v.msg ? fr(v.msg) + ' ' : '') + 'Indice : ' + fr(q.ind || 'relis la propriété du cours.'); dis('Pas encore. ' + (v.msg || '') + ' Indice : ' + (q.ind || '')); if(S.efface) S.efface(); return; }
      if(q.type === 'choix') S.montre(q.rep);
      const bonne = q.type === 'frac' ? (q.entre ? '' : K.F(q.rep[0], q.rep[1])) : q.type === 'nb' ? String(q.rep).replace('.', ',') : q.type === 'choix' ? q.opts[q.rep] : q.rep.map(i => K.F(q.opts[i][0], q.opts[i][1])).join(' < ');
      msg.className = 'message ko'; msg.innerHTML = '👉 La bonne réponse' + (bonne ? ' : ' + fr(bonne.replace(/</g, '&lt;')) : '') + '<div class="corrige">' + fr(q.etapes || '') + '</div>' + (it.revient ? '' : '<div class="sous">Cette question reviendra à la fin.</div>');
      dis('Voici le corrigé. ' + (q.etapes || '')); if(!it.revient) file.push({ q, revient:true }); fini(false); }); };
  suivante(); }); }

/* ================= le défi du four ================= */
let defiT = null; const arreteDefi = () => { if(defiT){ clearInterval(defiT); defiT = null; } };
function rendDefi(){ const box = $('defiBox'); arreteDefi();
  box.innerHTML = `<div class="four"><img src="${IMG('four')}" alt=""><div class="hud">🫓 10 kesras au four</div></div><p style="margin-top:12px">Choisis la chaleur du four :</p>
    <div class="niveaux">${['★ Doux (1 min 15 par kesra)', '★★ Chaud (1 min 30)', '★★★ Brûlant (1 min 45)'].map((n, l) => `<button data-l="${l}">${n}<small>Record : ${(D.defi[l] || {}).best || 0} pts · ${etoilesTxt((D.defi[l] || {}).e || 0)}</small></button>`).join('')}</div>`;
  box.querySelectorAll('.niveaux button').forEach(b => b.onclick = () => joueDefi(+b.dataset.l)); }
function joueDefi(l){ const box = $('defiBox'), R = K.Rng(Date.now() & 0xffffff), parts = melange([0, 1, 2, 3, 4, 5, ...melange([0, 1, 2, 3, 4, 5]).slice(0, 4)]), qs = parts.map(p => K.PARTIES[p].niveaux[l].gen(R)), DUREE = [75, 90, 105][l];
  let k = 0, pts = 0; const etat = [];
  const tour = () => { arreteDefi(); tais(); if(k >= qs.length) return bilan(); const q = qs[k]; let reste = DUREE, err = 0, fini = false;
    box.innerHTML = `<div class="four"><img src="${IMG('four')}" alt=""><div class="hud"><span>🫓 Kesra ${k + 1} / 10</span><span style="margin-left:auto">⭐ ${pts} pts</span></div></div>
      <div class="feu"><i style="width:100%"></i></div><div class="pains">${qs.map((_, i) => `<span class="${etat[i] || ''}">🫓</span>`).join('')}</div>
      <div class="q" style="font-size:21px;font-weight:700;margin:6px 0 12px">${fr(q.t)}</div><div class="zone"></div><div class="message" aria-live="polite"></div><div class="rang" id="nx" style="margin-top:8px"></div>`;
    const z = box.querySelector('.zone'), msg = box.querySelector('.message'), feu = box.querySelector('.feu i'); dis(q.t);
    const sort = (ok, txt) => { if(fini) return; fini = true; arreteDefi(); S.bloque(); etat[k] = ok ? 'dore' : 'brule'; box.querySelectorAll('.pains span')[k].className = etat[k];
      if(ok){ const gain = 100 + reste * 2 - err * 40; pts += Math.max(20, gain); msg.className = 'message ok'; msg.innerHTML = '✅ Kesra bien dorée ! +' + Math.max(20, gain) + ' points'; dis('Bien doré !'); }
      else { msg.className = 'message ko'; msg.innerHTML = (txt || '🔥 Oups, elle a brûlé !') + '<div class="corrige">' + fr(q.etapes || '') + '</div>'; dis('Oups ! ' + (q.etapes || '')); }
      const b = document.createElement('button'); b.className = 'btn'; b.textContent = k < 9 ? 'Kesra suivante →' : 'Sortir la fournée →'; b.onclick = () => { k++; tour(); }; box.querySelector('#nx').appendChild(b); };
    const S = saisie(z, q, (r, bouton) => { const v = K.verifie(q, r); if(v.ok){ if(q.type === 'choix') S.montre(q.rep); return sort(true); }
      if(v.presque){ msg.className = 'message info'; msg.textContent = '🤏 ' + (v.msg || 'Presque : écris-la exactement.'); if(S.efface) S.efface(); return; }
      err++; if(bouton && S.barre) S.barre(bouton); if(err === 1){ msg.className = 'message ko'; msg.innerHTML = '💡 Indice : ' + fr(q.ind || ''); if(S.efface) S.efface(); return; }
      if(q.type === 'choix') S.montre(q.rep); sort(false, '🔥 Deux erreurs : la kesra a brûlé…'); }, { delai:600 });
    defiT = setInterval(() => { reste--; feu.style.width = Math.max(0, reste / DUREE * 100) + '%'; if(reste <= 0) sort(false, '⏰ Trop tard, la kesra a brûlé !'); }, 1000); };
  const bilan = () => { const dor = etat.filter(x => x === 'dore').length, e = dor >= 9 ? 3 : dor >= 7 ? 2 : dor >= 4 ? 1 : 0, o = D.defi[l] = D.defi[l] || {};
    const rec = pts > (o.best || 0); if(rec) o.best = pts; if(e > (o.e || 0)) o.e = e; sauve();
    box.innerHTML = `<div class="four"><img src="${IMG('four')}" alt=""><div class="hud">La fournée est prête !</div></div><div class="pains" style="justify-content:center">${etat.map(x => `<span class="${x}">🫓</span>`).join('')}</div>
      <div class="fin"><div class="et">${etoilesTxt(e)}</div><p style="font-size:24px;font-weight:800">${dor} kesras dorées · ${pts} points${rec ? ' · 🏆 nouveau record !' : ''}</p><div class="rang" style="justify-content:center"><button class="btn or" data-a="r">🔥 Une autre fournée</button><button class="btn clair" data-a="m">Changer la chaleur</button></div></div>`;
    dis(dor + ' kesras dorées, ' + pts + ' points' + (rec ? '. Nouveau record !' : '.'));
    box.querySelector('[data-a="r"]').onclick = () => joueDefi(l); box.querySelector('[data-a="m"]').onclick = rendDefi; };
  tour(); }

/* ================= la mini-évaluation (/20) ================= */
function rendEval(){ const box = $('evalBox');
  box.innerHTML = `<p>${D.eval.best ? 'Ton record : <b>' + D.eval.best + ' / 20</b> ' + etoilesTxt(D.eval.e || 0) : 'Pas encore faite.'}</p><div class="rang"><button class="btn or" data-a="f">📄 L’évaluation de ta fiche</button><button class="btn" data-a="n">🎲 Une nouvelle évaluation</button></div>`;
  box.querySelector('[data-a="f"]').onclick = () => passeEval(K.EVAL_FICHE); box.querySelector('[data-a="n"]').onclick = () => passeEval(K.evalNouvelle(K.Rng(Date.now() & 0xffffff))); }
function passeEval(qs){ const box = $('evalBox'), res = []; let k = 0;
  const une = () => { tais(); if(k >= qs.length) return corrige(); const q = qs[k];
    box.innerHTML = `<div class="barreq"><i style="width:${Math.round(k / qs.length * 100)}%"></i></div><div class="num">Question ${k + 1} / ${qs.length} · ${q.pts} point${q.pts > 1 ? 's' : ''}</div><div class="q" style="font-size:21px;font-weight:700;margin:6px 0 12px">${fr(q.t)}</div><div class="zone"></div><div class="message info">Une seule réponse : vérifie avant de valider.</div>`;
    dis(q.t); const S = saisie(box.querySelector('.zone'), q, r => { const v = K.verifie(q, r); res.push({ q, ok:v.ok, r }); S.bloque(); k++; setTimeout(une, 250); }, { delai:0 }); };
  const corrige = () => { const note = res.reduce((a, x) => a + (x.ok ? x.q.pts : 0), 0), e = note >= 18 ? 3 : note >= 14 ? 2 : note >= 10 ? 1 : 0;
    if(note > (D.eval.best || 0)) D.eval.best = note; if(e > (D.eval.e || 0)) D.eval.e = e; sauve();
    const tu = x => x.q.type === 'frac' ? K.F(x.r[0], x.r[1]) : x.q.type === 'nb' ? String(x.r).replace('.', ',') : x.q.type === 'choix' ? x.q.opts[x.r] : x.r.map(i => K.F(x.q.opts[i][0], x.q.opts[i][1])).join(' < ');
    box.innerHTML = `<div class="fin"><div class="et">${etoilesTxt(e)}</div><p style="font-size:30px;font-weight:800">${note} / 20</p></div>
      <table class="tab"><tr><th>Question</th><th>Ta réponse</th><th>Corrigé</th></tr>${res.map(x => `<tr><td>${fr(x.q.t)}</td><td>${x.ok ? '✅' : '❌'} ${fr(tu(x).replace(/</g, '&lt;'))}</td><td>${fr(x.q.etapes || '')} <b>(${x.ok ? x.q.pts : 0}/${x.q.pts})</b></td></tr>`).join('')}</table>
      <div class="rang" style="margin-top:12px"><button class="btn clair" data-a="m">← Retour</button></div>`;
    dis('Tu as ' + note + ' sur 20.' + (note >= 16 ? ' Excellent !' : note >= 10 ? ' C’est bien, regarde le corrigé des erreurs.' : ' Regarde bien le corrigé, puis refais les exercices des parties.'));
    box.querySelector('[data-a="m"]').onclick = rendEval; };
  une(); }

/* ================= à retenir ================= */
function rendRetenir(){ $('retenir').innerHTML = `<div class="boite"><h2>📋 À retenir : le bilan du chapitre</h2><table class="tab"><tr><th>Notion</th><th>Règle</th><th>Exemple</th></tr>${[
    ['Fraction égale', 'On multiplie / divise numérateur et dénominateur par le même nombre', '[2/3] = [8/12]'],
    ['Comparer', 'Même dénominateur : on compare les numérateurs', '[3/4] < [5/6] car [9/12] < [10/12]'],
    ['Additionner', 'Même dénominateur, on additionne les numérateurs', '[2/3] + [1/6] = [5/6]'],
    ['Multiplier', 'numérateur × numérateur ; dénominateur × dénominateur', '[2/3] × [5/7] = [10/21]'],
    ['Fraction d’une quantité', 'On multiplie la quantité par la fraction', '[3/5] de 40 = 24']].map(l => '<tr>' + l.map(x => '<td>' + fr(x.replace(/</g, '&lt;')) + '</td>').join('') + '</tr>').join('')}</table></div>
  <div class="boite"><div class="cadre att"><h3>Les erreurs fréquentes à éviter</h3><ul><li>Additionner les dénominateurs : ${fr('[1/2] + [1/3] ≠ [2/5]')}.</li><li>Oublier de simplifier le résultat final.</li><li>Penser que « plus le dénominateur est grand, plus la fraction est grande » : ${fr('[1/8] &lt; [1/5]')}.</li></ul></div>
  <button class="btn clair" id="rLis">🔊 Lis-moi le bilan</button></div>`;
  $('rLis').onclick = () => dis('Fraction égale : on multiplie ou on divise le numérateur et le dénominateur par le même nombre. Comparer : au même dénominateur, on compare les numérateurs. Additionner : au même dénominateur, on additionne les numérateurs. Multiplier : numérateur fois numérateur, dénominateur fois dénominateur. Fraction d’une quantité : on multiplie la quantité par la fraction. Attention : on n’additionne jamais les dénominateurs, on simplifie toujours le résultat, et un plus grand dénominateur donne des parts plus petites.'); }

sauve(); rendCours();
window.__kesra = { D:() => D, K, ouvrePartie, onglet, pourVoix };
})();
