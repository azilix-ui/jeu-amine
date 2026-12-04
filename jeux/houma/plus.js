/* Ma Houma — les ajouts du 04/12 (demande du papa : « faire tous les points »), chargés après le jeu (comme ligne.js) :
   1. Noël : neige et guirlandes, sapin à décorer boule par boule, cadeaux à offrir (on les ouvre le 25 décembre) ;
   2. le jour et la nuit selon la vraie heure, les animaux qui se promènent tout seuls, les personnages qui bâillent le soir ;
   3. les 3 missions du jour (lues à voix haute), récompensées en dinars et en tickets du savoir (Serpent Légendes) ;
   4. le souk aux dinars : on paie avec des pièces (prix adaptés à chaque enfant), on vend les œufs, le lait et la laine ;
   5. jouer ensemble presque en direct : chez un ami, son monde se met à jour toutes les 1,5 s, et les personnages glissent au lieu de sauter.
   Les nouveaux lieux (boulangerie, hammam, port, fête foraine) et l'école en vrai sont dans ma-houma.html. */
(function(){
const AUJ = () => { const n = new Date(); return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); };
const ENFANT = () => (player || '').toLowerCase();
const PETIT = () => ENFANT() === 'amine';
const GRAND = () => !['amine', 'salma'].includes(ENFANT());
const noelSaison = () => { const d = new Date(), m = d.getMonth(), j = d.getDate(); return m === 11 || (m === 0 && j <= 6) || /[?&]noel=1/.test(location.search); };
const noelOuvert = () => { const d = new Date(), m = d.getMonth(), j = d.getDate(); return (m === 11 && j >= 25) || (m === 0 && j <= 6) || /[?&]noel=25/.test(location.search); };
const dodos = () => { const n = new Date(), y = n.getMonth() === 0 ? n.getFullYear() - 1 : n.getFullYear(); return Math.max(0, Math.ceil((new Date(y, 11, 25) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5)); };
const dehorsLieu = pid => !pid || ['plage', 'port', 'fete', 'souk'].includes(pid) || (typeof dehors === 'function' && isRoom(pid) && dehors(pid));

/* ---------- les nouvelles découvertes ---------- */
DISC.push(['sommeil', '🥱', 'Quelqu’un a sommeil'], ['missions', '📋', 'Les 3 missions du jour'], ['achat', '🪙', 'Acheter au souk'], ['vente', '🧺', 'Vendre au souk'],
  ['sapin', '🎄', 'Décorer le sapin'], ['cadeau', '🎁', 'Ouvrir un cadeau'], ['promenade', '🐾', 'Les animaux se promènent']);

/* ---------- le style ---------- */
const st = document.createElement('style');
st.textContent = `
#nuage{font-size:13px;font-weight:800;opacity:.85;margin-left:6px;white-space:nowrap}#nuage.ko{color:#ffd0d0}
#bMis{position:relative}#bMis b{position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;border-radius:10px;background:#e5484d;color:#fff;font-size:12px;display:grid;place-items:center;padding:0 4px}
.ciel{position:absolute;left:0;top:0;width:1280px;height:720px;pointer-events:none;z-index:8500;transition:opacity 1s}
.ciel.nuit{background:linear-gradient(#0b1240,#1b2a6b 60%,#2b2a5b);mix-blend-mode:multiply}
.ciel.soir{background:linear-gradient(#ff9a4a,#c86a8a 70%,#7a5a9a);mix-blend-mode:multiply}
.ciel.matin{background:linear-gradient(#ffd6b0,#ffe9d6);mix-blend-mode:multiply}
.etoiles{position:absolute;left:0;top:0;width:1280px;height:330px;pointer-events:none;z-index:8501}
.etoiles i{position:absolute;width:3px;height:3px;border-radius:50%;background:#fff;box-shadow:0 0 6px #fff;animation:scint 2.4s ease-in-out infinite alternate}
@keyframes scint{to{opacity:.25}}
.neigeH{position:absolute;left:0;top:0;width:1280px;height:720px;pointer-events:none;z-index:8600;overflow:hidden}
.neigeH i{position:absolute;top:-12px;width:9px;height:9px;border-radius:50%;background:#fff;opacity:.9;animation:tombe linear infinite}
@keyframes tombe{to{transform:translate(40px,740px)}}
.guirl{position:absolute;left:0;top:0;width:1280px;height:60px;pointer-events:none;z-index:8650;display:flex;justify-content:space-around}
.guirl i{width:14px;height:22px;border-radius:50% 50% 45% 45%;margin-top:var(--y);background:var(--c);box-shadow:0 0 14px 5px var(--c);animation:luitH 1.6s ease-in-out infinite;animation-delay:var(--d)}
@keyframes luitH{50%{opacity:.35}}
.boule{position:absolute;width:18px;height:18px;border-radius:50%;box-shadow:inset -3px -3px 0 #0003,0 0 8px #fff8;pointer-events:none;animation:pop .4s ease}
.pieces{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:10px 0}
.piece{width:76px;height:76px;border-radius:50%;border:4px solid #a77b12;background:radial-gradient(circle at 35% 30%,#fff4b0,#e3b23c 55%,#b8860b);font:800 17px/1.05 Nunito,sans-serif;color:#5a3d00;display:grid;place-items:center;text-align:center;box-shadow:0 4px 0 #8a6408}
.piece.ar{background:radial-gradient(circle at 35% 30%,#fff,#cfd6df 55%,#9aa5b3);border-color:#7b8594;color:#333;box-shadow:0 4px 0 #6b7584}
.piece.pt{width:60px;height:60px;font-size:14px}
.plateau{min-height:90px;border-radius:18px;background:#f6e7c8;border:3px dashed #c9a66b;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;padding:8px}
.prix{font:800 30px 'Baloo 2',Nunito,sans-serif;color:#1d6fb8}
.mis{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:16px;background:#fff6e0;margin:6px 0;text-align:left}
.mis.ok{background:#e3f7e6;text-decoration:line-through;opacity:.8}.mis span{font-size:34px}
`;
document.head.appendChild(st);

/* ---------- la barre du haut : missions et nuage de sauvegarde ---------- */
const bM = document.createElement('button'); bM.className = 'tb'; bM.id = 'bMis'; bM.setAttribute('aria-label', 'Les missions du jour et mes dinars'); bM.innerHTML = '📋<b hidden></b>';
$('bDisc').before(bM);
const nu = document.createElement('span'); nu.id = 'nuage'; nu.textContent = '☁️✓'; $('title').after(nu);
bM.onclick = () => { sfx.tap(); panneauMissions(); };

/* ---------- l'argent et les missions (dans la sauvegarde du joueur) ---------- */
function etat(){ if(!S) return null; if(!S.argent && S.argent !== 0){ S.argent = 10000; } if(typeof S.tickets !== 'number') S.tickets = 0; if(!S.mis || S.mis.j !== AUJ()) S.mis = { j:AUJ(), l:tireMissions(), ok:[] }; return S; }
const dt = m => { const d = Math.floor(m / 1000), r = m % 1000; return r ? `${d},${String(r).padStart(3, '0')} DT` : `${d} DT`; };
const dtDit = m => { const d = Math.floor(m / 1000), r = m % 1000; return (d ? `${d} dinar${d > 1 ? 's' : ''}` : '') + (r ? `${d ? ' et ' : ''}${r} millimes` : '') || '0 dinar'; };

const POOL = [
  ['the', '🫖', 'Prépare le thé et sers un verre'], ['manger', '😋', 'Donne à manger à quelqu’un'], ['dodo', '😴', 'Mets quelqu’un au lit'], ['bain', '🛁', 'Donne un bain'],
  ['jasmin', '🌼', 'Fais fleurir le jasmin avec l’arrosoir'], ['radio', '🎶', 'Mets la musique'], ['chat', '🐈', 'Caresse le chat'], ['oiseau', '🐤', 'Fais chanter le canari'],
  ['darbouka', '🥁', 'Joue de la darbouka'], ['tableau', '🧑‍🏫', 'Écris au tableau de l’école'], ['cloche', '🔔', 'Sonne la cloche de l’école'], ['eleve', '🎒', 'Assieds un élève à son pupitre'],
  ['baignade', '🏊', 'Va te baigner à la plage'], ['glace', '🍦', 'Mange une glace à la plage'], ['chateau', '🏰', 'Construis un château de sable'], ['barque', '⛵', 'Monte dans une barque'],
  ['pain', '🫓', 'Cuis du pain à la boulangerie'], ['hammam', '♨️', 'Va te reposer au hammam'], ['peche', '🐟', 'Ramène des sardines du port'], ['manege', '🎠', 'Fais un tour de manège'],
  ['barbeapapa', '🍭', 'Prends une barbe à papa à la fête'], ['fermier', '🐔', 'Nourris un animal de la ferme'], ['recolte', '🥚', 'Ramasse un œuf, du lait ou de la laine'],
  ['achat', '🪙', 'Achète quelque chose au souk'], ['vente', '🧺', 'Vends ta récolte au souk'], ['geste', '💃', 'Fais faire un geste à quelqu’un'], ['citron', '🍋', 'Cueille un citron']
];
function tireMissions(){ let h = 0; const g = AUJ() + (player || ''); for(const c of g) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const pool = POOL.filter(m => !(PETIT() && ['vente'].includes(m[0]))).concat(noelSaison() ? [['sapin', '🎄', 'Décore un sapin de Noël (catalogue 🛋️ › Noël)']] : []);
  const out = []; while(out.length < 3){ h = (h * 1103515245 + 12345) >>> 0; const m = pool[h % pool.length]; if(!out.includes(m[0])) out.push(m[0]); } return out; }
const misDe = id => POOL.find(m => m[0] === id) || (id === 'sapin' ? ['sapin', '🎄', 'Décore un sapin de Noël (catalogue 🛋️ › Noël)'] : [id, '⭐', id]);
function badgeMis(){ const e = etat(), b = bM.querySelector('b'); if(!e){ b.hidden = true; return; } const reste = e.mis.l.filter(m => !e.mis.ok.includes(m)).length; b.hidden = !reste; b.textContent = reste; }
function missionFaite(id){ if(window.HL && HL.visite) return; const e = etat(); if(!e || !e.mis.l.includes(id) || e.mis.ok.includes(id)) return;
  e.mis.ok.push(id); e.argent += 3000; e.tickets += 1; const m = misDe(id); if(!bruit('mission', .7)){ sfx.star(); [0, 1, 2].forEach(i => setTimeout(() => tone(784 + i * 196, .18, 'triangle', .1), i * 140)); }
  toast(`📋 Mission réussie : ${m[2]} ! +3 dinars 🪙 et un ticket 🎟️`, 3600);
  if(e.mis.ok.length === e.mis.l.length){ e.argent += 5000; e.tickets += 2; setTimeout(() => { toast('🌟 Bravo ! Les 3 missions du jour sont finies : +5 dinars et 2 tickets en plus !', 4200); found('missions'); }, 3800); }
  badgeMis(); save(); }
function panneauMissions(){ const e = etat(); if(!e){ toast('Choisis d’abord qui joue 👤'); return; }
  const P = S.panier || {}, vend = ['oeuf', 'lait', 'laine'].filter(k => P[k] > 0);
  panel(`<h2>📋 Mes missions du jour</h2>${e.mis.l.map(id => { const m = misDe(id), ok = e.mis.ok.includes(id); return `<div class="mis${ok ? ' ok' : ''}"><span>${ok ? '✅' : m[1]}</span><div><b>${m[2]}</b></div></div>`; }).join('')}
    <p style="margin:12px 0 4px">🪙 Mon porte-monnaie : <b>${dt(e.argent)}</b> · 🎟️ ${e.tickets} ticket${e.tickets > 1 ? 's' : ''}</p>
    <p style="margin:0 0 8px;font-size:15px">Les tickets vont dans la boutique de Serpent Légendes. Les dinars servent au souk.</p>
    ${vend.length ? `<button class="pill" id="misVend">🧺 Vendre ma récolte au souk (${vend.map(k => `${P[k]} ${({ oeuf:'🥚', lait:'🥛', laine:'🧶' })[k]}`).join(' ')})</button>` : ''}
    <button class="pill ghost" id="misLire">🔊 Écouter</button><button class="pill ghost" data-close>Fermer</button>`);
  const lire = () => say('Tes missions du jour. ' + e.mis.l.map((id, i) => `${i + 1} : ${misDe(id)[2].replace(/\(.*\)/, '')}${e.mis.ok.includes(id) ? ', c’est fait !' : '.'}`).join(' '));
  $('misLire').onclick = lire; lire();
  if($('misVend')) $('misVend').onclick = () => { if(place !== 'souk'){ toast('Va au souk 🧺 pour vendre ta récolte'); closePanel(); return; } vendre(); };
}
function vendre(){ const P = S.panier || {}, PX = { oeuf:500, lait:1000, laine:2000 }; let tot = 0; Object.keys(PX).forEach(k => { tot += (P[k] || 0) * PX[k]; P[k] = 0; });
  if(!tot){ toast('Tu n’as rien à vendre : va ramasser à la ferme 🐔'); return; } S.argent += tot; closePanel(); if(!bruit('caisse')) sfx.star(); toast(`Le marchand te donne ${dtDit(tot)} 🪙 Merci !`, 3600); found('vente'); save(); }

/* ---------- le souk : payer avec des pièces ---------- */
const PRIX = { orange:1, pasteque:3, tomate:1, carotte:1, raisin:2, harissa:2, piment:1, pain:1, poterie:5, chechia:4, paille:3, machmoum:2, darbouka:6, fouta:4, lunettes:3, panier:2 };
function prixDe(t){ const p = PRIX[t]; if(!p) return 0; if(PETIT()) return p * 1000; if(!GRAND()) return p * 1000 + (p % 2 ? 500 : 0); return p * 1000 + [200, 500, 700, 300][p % 4]; }
const PIECES = () => PETIT() ? [1000] : !GRAND() ? [5000, 2000, 1000, 500] : [5000, 2000, 1000, 500, 200, 100];
const nomPiece = v => v >= 1000 ? `${v / 1000}<br>DT` : `${v}<br>mil.`;
function paie(id){ const t = typeOf(id), prix = prixDe(t), T = IT(id); if(!prix) return false; const e = etat(); let pose = [];
  const somme = () => pose.reduce((a, b) => a + b, 0);
  const vue = () => { const s = somme();
    panel(`<h2>🧺 Au souk</h2><p>${T.e ? `<span style="font-size:44px">${T.e}</span><br>` : ''}<b>${T.n}</b> coûte</p><div class="prix">${dt(prix)}</div>
      <p style="margin:6px 0">${PETIT() ? 'Pose une pièce pour chaque dinar.' : 'Pose les pièces pour faire le prix exact.'}</p>
      <div class="plateau" id="plat">${pose.length ? pose.map((v, i) => `<button class="piece${v < 1000 ? ' ar pt' : ''}" data-i="${i}">${nomPiece(v)}</button>`).join('') : '<span style="opacity:.6">Le plateau du marchand</span>'}</div>
      <p style="margin:6px 0;font-weight:800">Tu as posé : ${dt(s)}</p>
      <div class="pieces" id="mes">${PIECES().map(v => `<button class="piece${v < 1000 ? ' ar' : ''}" data-v="${v}">${nomPiece(v)}</button>`).join('')}</div>
      <p style="font-size:15px;margin:0">🪙 Dans ton porte-monnaie : ${dt(e.argent - s)}</p>
      <button class="pill ghost" data-close>Plus tard</button>`);
    $('mes').onclick = ev => { const b = ev.target.closest('[data-v]'); if(!b) return; const v = +b.dataset.v; if(e.argent - somme() < v){ toast('Tu n’as plus assez de dinars : fais tes missions 📋 ou vends ta récolte 🧺'); return; }
      pose.push(v); if(!bruit('piece', .6)) sfx.drop(); if(PETIT()) say(String(pose.length)); const s2 = somme();
      if(s2 === prix){ e.argent -= prix; S.panier = S.panier || {}; S.panier[t] = (S.panier[t] || 0) + 1; closePanel(); if(!bruit('caisse')) sfx.star(); fx(S.items[id].x, S.items[id].y - 60, '🪙'); toast(`Merci ! ${T.n} est dans ton couffin 🧺`, 3200); found('achat'); save(); return; }
      if(s2 > prix){ toast(`C’est trop : ${dt(s2)} au lieu de ${dt(prix)}. Touche une pièce du plateau pour la reprendre.`, 3600); }
      vue(); };
    $('plat').onclick = ev => { const b = ev.target.closest('[data-i]'); if(!b) return; pose.splice(+b.dataset.i, 1); sfx.tap(); vue(); };
  };
  if(e.argent < prix){ toast(`${T.n} coûte ${dtDit(prix)} et tu as ${dtDit(e.argent)}. Fais tes missions 📋 pour gagner des dinars !`, 4200); return true; }
  vue(); say(`${T.n} coûte ${dtDit(prix)}`); return true; }

/* ---------- Noël : décorations du catalogue ---------- */
const NOEL_KAT = [['sapin_noel', 'le sapin de Noël', 'noel', 300, 'sol'], ['cadeau_r', 'le cadeau rouge', 'noel', 70, 'sol'], ['cadeau_b', 'le cadeau bleu', 'noel', 70, 'sol'],
  ['bonhomme_neige', 'le bonhomme de neige', 'noel', 190, 'sol'], ['couronne_noel', 'la couronne de Noël', 'noel', 110, 'mur'], ['guirlande_noel', 'la guirlande', 'noel', 70, 'mur']];
const ND = window.HOUMA_NOEL_DIMS || {};
NOEL_KAT.forEach(([id, n, cat, h, ou]) => { if(ND[id]){ DIMS[id] = ND[id]; KAT[id] = { id, n, cat, h, ou }; } });
if(noelSaison() && Object.keys(ND).length) CATS.unshift(['noel', '🎄 Noël']);
const BOULES = ['#e5484d', '#ffc93c', '#3aa0d8', '#d6338a', '#f08a24', '#fff', '#2e9e4f', '#9b5de5'];
const PLACE_B = [[.5, .22], [.38, .38], [.62, .4], [.3, .56], [.5, .52], [.7, .58], [.24, .72], [.42, .7], [.6, .74], [.78, .76]];
function boules(uid){ const d = S && S.deco && S.deco[uid], el = typeof decoEl === 'function' && decoEl(uid); if(!d || !el || d.t !== 'sapin_noel') return; el.querySelectorAll('.boule').forEach(b => b.remove());
  const n = +d.b || 0, T = FIXED['d:' + uid]; if(!T) return; for(let i = 0; i < n && i < PLACE_B.length; i++){ const b = document.createElement('i'); b.className = 'boule'; const [px, py] = PLACE_B[i];
    b.style.left = ((d.f ? 1 - px : px) * T.w - 9) + 'px'; b.style.top = (py * T.h - 9) + 'px'; b.style.background = BOULES[i % BOULES.length]; el.appendChild(b); } }
const _tapDeco = tapDeco;
tapDeco = function(uid){ const d = S.deco[uid];
  // le sapin : 1er toucher = le choisir (comme les autres meubles), ensuite chaque toucher accroche une boule
  if(d && d.t === 'sapin_noel' && sel === uid && !(window.HL && HL.visite)){ lastTap = { id:'', t:0 };
    d.b = ((+d.b || 0) + 1) % (PLACE_B.length + 1); boules(uid); tone(880 + (d.b % 5) * 110, .2, 'triangle', .1); if(d.b >= 5) found('sapin'); if(d.b === PLACE_B.length){ toast('Le sapin est magnifique ! 🎄✨'); sfx.star(); } save(); return; }
  if(d && d.t === 'sapin_noel' && sel !== uid) setTimeout(() => toast('Touche encore le sapin pour accrocher une boule 🎄'), 50);
  if(d && (d.t === 'cadeau_r' || d.t === 'cadeau_b') && !(window.HL && HL.visite)){
    if(!noelOuvert()){ const n = dodos(); toast(`🎁 Patience ! On ouvre les cadeaux le 25 décembre : encore ${n} dodo${n > 1 ? 's' : ''}. Tu peux l’offrir à un ami avec l’échange 🤝`, 4200); return _tapDeco(uid); }
    const choix = Object.keys(KAT).filter(k => ['enfants', 'chambre', 'jardin', 'salon'].includes(KAT[k].cat) && !NOEL_KAT.some(x => x[0] === k)), t = choix[Math.floor(Math.random() * choix.length)];
    const x = d.x, y = d.y; delete S.deco[uid]; const nu = addDeco(t, x, y, d.p, true); render(); if(nu) pulse(nu, 'pop'); if(!bruit('cadeau')) sfx.star();
    ['🎉', '✨', '🎊'].forEach((e2, i) => setTimeout(() => fx(x + i * 30 - 30, y - 120, e2), i * 160)); toast(`🎁 Surprise ! Tu as reçu ${KAT[t].n} !`, 3600); found('cadeau'); save(); return; }
  return _tapDeco(uid); };
const _drawFixed = drawFixed;
drawFixed = function(f){ _drawFixed(f); if(f && f.T && f.T.deco && f.T.t === 'sapin_noel') boules(f.id); };

/* ---------- le ciel, la neige, les guirlandes : posés par-dessus chaque lieu ---------- */
function phase(){ if(store.get('houma-ciel', 'vrai') === 'jour') return 'jour'; const hu = /[?&]heure=(\d+)/.exec(location.search), h = hu ? +hu[1] : new Date().getHours() + new Date().getMinutes() / 60;   // ?heure=21 pour essayer
  return h >= 20 || h < 6.5 ? 'nuit' : h >= 17.5 ? 'soir' : h < 8 ? 'matin' : 'jour'; }
function habille(){ const root = $('map') || stage; if(!root) return; root.querySelectorAll('.ciel,.etoiles,.neigeH,.guirl').forEach(e => e.remove());
  const dehors_ = !place || dehorsLieu(place), ph = phase();
  if(ph !== 'jour'){ const c = document.createElement('div'); c.className = 'ciel ' + ph; c.style.opacity = ph === 'nuit' ? (dehors_ ? .62 : .38) : ph === 'soir' ? .32 : .2; root.appendChild(c);
    if(ph === 'nuit' && dehors_){ const e = document.createElement('div'); e.className = 'etoiles'; e.innerHTML = Array.from({ length:40 }, (_, i) => `<i style="left:${(i * 137) % 1280}px;top:${(i * 53) % 300}px;animation-delay:${(i % 7) * .3}s"></i>`).join(''); root.appendChild(e); } }
  if(noelSaison()){ const g = document.createElement('div'); g.className = 'guirl'; const C = ['#ffd84a', '#ff5a5a', '#5ad1ff', '#7dff8a', '#ff9de0'];
    g.innerHTML = Array.from({ length:22 }, (_, i) => `<i style="--c:${C[i % 5]};--d:${(i % 6) * .27}s;--y:${6 + Math.round(Math.sin(i * .9) * 6 + 6)}px"></i>`).join(''); root.appendChild(g);
    if(dehors_ && !calm()){ const n = document.createElement('div'); n.className = 'neigeH'; n.innerHTML = Array.from({ length:46 }, (_, i) => { const sz = 5 + (i * 7) % 8; return `<i style="left:${(i * 97) % 1280}px;width:${sz}px;height:${sz}px;animation-duration:${7 + (i % 6)}s;animation-delay:-${(i * 1.3) % 9}s"></i>`; }).join(''); root.appendChild(n); } }
}
const _render = render; render = function(){ _render(); habille(); if(S && S.deco) Object.keys(S.deco).forEach(u => { if(S.deco[u].t === 'sapin_noel' && S.deco[u].p === place) boules(u); }); };
const _go = go; go = function(pid){ _go(pid); if(pid === 'map') habille(); badgeMis(); };
setInterval(() => { if(document.hidden) return; const root = $('map') || stage, c = root && root.querySelector('.ciel'); const ph = phase(); if((c ? c.classList[1] : 'jour') !== ph) habille(); }, 60000);

/* ---------- les personnages qui bâillent le soir ---------- */
const _tapChar = tapChar;
tapChar = function(id){ if(phase() === 'nuit' && Math.random() < .5){ const c = S.chars[id]; pulse(id, 'hop'); tone(330, .5, 'sine', .08, 0, 200); fx(c.x, c.y - 230 * CH[id].k, '🥱'); say(pick(['Haaa… j’ai sommeil !', 'Il fait nuit… on va au lit ?', 'Je bâille, c’est l’heure de dormir !'])); found('sommeil'); bubble(id); return; } _tapChar(id); };

/* ---------- les animaux se promènent tout seuls ---------- */
let pas = 0;
setInterval(() => { if(!S || !place || document.hidden || D || $('veil').classList.contains('on')) return;
  const F = (PLACES[place].floors || [])[0]; if(!F) return;
  const ids = Object.keys(S.items).filter(id => { const it = S.items[id], T = IT(id); return T && T.pet && it.p === place && !it.h && !hidden(it); }); if(!ids.length) return;
  const id = ids[Math.floor(Math.random() * ids.length)], it = S.items[id], T = IT(id), e = ents.get(id); if(!e) return;
  const nx = Math.max(F[0] + 30, Math.min(F[1] - 30, it.x + (Math.random() < .5 ? -1 : 1) * (40 + Math.random() * 90)));
  const fly = T.fly; e.el.style.transition = 'left 2.6s linear, top 2.6s ease-in-out'; it.x = Math.round(nx); if(fly) it.y = Math.max(150, Math.min(H - 60, it.y + Math.random() * 60 - 30));
  const sp = e.el.querySelector('.spr'); if(sp) sp.style.transform = nx < parseFloat(e.el.style.left) + T.z / 2 ? 'scaleX(-1)' : '';
  drawItem(id); setTimeout(() => { if(e.el) e.el.style.transition = ''; }, 2700); if(++pas >= 6) found('promenade'); }, 4500);

/* ---------- les missions : chaque action qui fait une découverte compte, même déjà trouvée ---------- */
const _found = found; found = function(id){ try{ missionFaite(id); }catch(e){} return _found(id); };

/* ---------- le souk : toucher un objet d'un étal = l'acheter ---------- */
const _tapItem = tapItem; tapItem = function(id){ if(place === 'souk' && !(window.HL && HL.visite) && PRIX[typeOf(id)] && !S.items[id].h){ pulse(id, 'hop'); if(paie(id)) return; } return _tapItem(id); };

/* ---------- presque en direct ---------- */
const _pousseTard = poussePlusTard;
poussePlusTard = function(){ const regarde = window.HL && (HL.enLigne || []).some(x => x.chez === player); if(!regarde) return _pousseTard(); clearTimeout(pousseT); pousseT = setTimeout(pousse, 700); nuage('…'); };
if(typeof suitAmi === 'function'){
  suitAmi = async function(){ if(!HL.visite || D || $('veil').classList.contains('on')) return; const nom = HL.visite.nom;
    const r = await Famille.load('houma', nom), d = r && r['houma:' + nom];
    if(!HL.visite || HL.visite.nom !== nom || !d || (d.t || 0) <= HL.visite.t || D) return;
    const avant = S, lourd = k => JSON.stringify(avant[k] || {}) !== JSON.stringify(d[k] || {});
    HL.visite.t = d.t || 0; S = fill(d); if(!place) return;
    if(['deco', 'mur', 'peint', 'fx'].some(lourd)) { render(); return; }   // un meuble ajouté ou un mur repeint : on redessine tout
    CHARS.forEach(C => { const e = ents.get(C.id); if(e){ e.el.style.transition = 'left .9s ease-in-out, top .9s ease-in-out'; drawChar(C.id); setTimeout(() => { e.el.style.transition = ''; }, 950); } });
    Object.keys(S.items).forEach(id => { if(ents.get(id)) drawItem(id); }); bar(); };
  const _visite = visite; visite = async function(nom, lieu){ await _visite(nom, lieu); if(HL.visite){ clearInterval(rafraichit); rafraichit = setInterval(suitAmi, 1500); } };
}
// Qui me regarde ? une petite bulle chez celui qui reçoit
setInterval(() => { if(!window.HL || !player) return; const v = (HL.enLigne || []).filter(x => x.chez === player).map(x => x.nom); const s = v.join(','); if(s && s !== habille._vus) toast(`👀 ${v.join(' et ')} ${v.length > 1 ? 'regardent' : 'regarde'} ta maison en direct !`); habille._vus = s; }, 3000);

/* ---------- réglage : le jour et la nuit ---------- */
const _menu = $('bMenu').onclick;
$('bMenu').addEventListener('click', () => setTimeout(() => { const p = $('panel'); if(!p || p.querySelector('#cielReg')) return;
  const b = document.createElement('button'); b.className = 'pill ghost'; b.id = 'cielReg'; const maj = () => { b.textContent = store.get('houma-ciel', 'vrai') === 'jour' ? '☀️ Toujours le jour (toucher : la vraie heure)' : '🌙 Le jour et la nuit : la vraie heure (toucher : toujours le jour)'; };
  maj(); b.onclick = () => { store.set('houma-ciel', store.get('houma-ciel', 'vrai') === 'jour' ? 'vrai' : 'jour'); maj(); habille(); }; const last = p.querySelector('[data-close]'); if(last) last.before(b); else p.appendChild(b); }, 30));

/* ---------- au démarrage ---------- */
const prete = setInterval(() => { if(!S || !player) return; clearInterval(prete); etat(); badgeMis(); if(place) render(); else habille(); }, 300);
let dernier = null; setInterval(() => { if(player !== dernier){ dernier = player; if(S){ etat(); badgeMis(); } } }, 800);
window.__houmaPlus = { etat, missionFaite, paie, prixDe, phase, habille, noelSaison, boules, vendre };
})();
