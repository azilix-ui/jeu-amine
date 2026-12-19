/* =====================================================================
   ARBA3A أربعة (19/12, demande du papa) : « aligner 4 jetons » dans Ma Houma, à deux tablettes ou contre la machine.
   On invite un ami depuis 👫 (« 🎲 Arba3a ») ; il reçoit une petite carte « Jouer ! ». Celui qui invite a les jetons rouges et commence.
   Le serveur (api/houma.php : jeu_invite, jeu_repond, jeu_joue, jeu_etat, jeu_quitte) vérifie chaque coup et qui a gagné.
   Pendant la partie, la tablette demande l'état toutes les secondes ; sinon, les invitations arrivent avec « salut » (3 s).
   Jeu original (pas le nom de la marque). Chargé après ligne.js : utilise HL.api, HL.note, HL.tete, HL.moi.
   ===================================================================== */
(function(){
const NL = 6, NC = 7;
document.head.insertAdjacentHTML('beforeend', `<style>
#a4{position:fixed;inset:0;z-index:70;background:radial-gradient(120% 90% at 50% 0%,#2c6db4,#163a66);display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:max(10px,env(safe-area-inset-top)) 10px max(10px,env(safe-area-inset-bottom));color:#fff;touch-action:manipulation}
#a4.on{display:flex}
#a4 .a4haut{display:flex;align-items:center;gap:12px;width:min(640px,100%);justify-content:space-between}
#a4 .a4j{display:flex;align-items:center;gap:8px;background:#ffffff22;border-radius:999px;padding:4px 14px 4px 4px;font-weight:800;font-size:18px;border:3px solid transparent}
#a4 .a4j.tour{border-color:#ffd21f;background:#ffffff40;animation:a4p 1.2s infinite}
#a4 .a4j img{width:46px;height:46px;border-radius:50%;object-fit:cover;background:#fff}
#a4 .a4j i{width:22px;height:22px;border-radius:50%;display:inline-block;box-shadow:inset 0 -3px 0 #0003}
@keyframes a4p{50%{box-shadow:0 0 0 6px #ffd21f55}}
#a4 h2{margin:0;font-size:26px;text-shadow:0 2px 0 #0004}
#a4 .a4msg{font-weight:800;font-size:20px;min-height:28px;text-align:center}
#a4 .a4pl{position:relative;width:min(92vw,calc((100vh - 230px) * 7 / 6),620px);aspect-ratio:7/6;background:linear-gradient(#1f5fd6,#174aa8);border-radius:22px;padding:2.2%;box-shadow:0 10px 0 #0e2f6b,0 20px 40px #0006;display:grid;grid-template-columns:repeat(7,1fr);grid-template-rows:repeat(6,1fr);gap:2%}
#a4 .a4c{border-radius:50%;background:#0b1f45;box-shadow:inset 0 5px 8px #0008;position:relative;overflow:visible}
#a4 .a4c b{position:absolute;inset:4%;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff8a80,#e3262f 55%,#9c121b);box-shadow:inset 0 -5px 0 #0003}
#a4 .a4c b.J{background:radial-gradient(circle at 35% 30%,#fff3a6,#ffd21f 55%,#c99a00)}
#a4 .a4c b.tombe{animation:a4t .38s cubic-bezier(.45,0,.9,.6)}
#a4 .a4c b.gagne{animation:a4g .6s infinite alternate;box-shadow:0 0 0 4px #fff,0 0 18px #fff}
@keyframes a4t{from{transform:translateY(var(--h))}}
@keyframes a4g{to{transform:scale(.86)}}
#a4 .a4cols{position:absolute;inset:0;display:grid;grid-template-columns:repeat(7,1fr)}
#a4 .a4cols button{background:none;border:0;border-radius:14px;cursor:pointer}
#a4 .a4cols button:hover,#a4 .a4cols button:focus-visible{background:#ffffff1c;outline:none}
#a4 .a4bas{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
#a4 .a4bas button{min-height:52px;border-radius:26px;padding:0 20px;font-weight:800;font-size:18px;background:#fff;color:#14253d;box-shadow:0 4px 0 #0004;border:0}
#a4 .a4bas .go{background:#ffd21f}
@media (prefers-reduced-motion: reduce){#a4 .a4c b.tombe,#a4 .a4c b.gagne,#a4 .a4j.tour{animation:none}}
</style>`);
document.body.insertAdjacentHTML('beforeend', `<div id="a4" role="dialog" aria-label="Arba3a, aligner 4 jetons"><div class="a4haut"><div class="a4j" id="a4A"></div><h2>Arba3a <span style="font-family:serif">أربعة</span></h2><div class="a4j" id="a4B"></div></div>
  <div class="a4msg" id="a4M" aria-live="polite"></div><div class="a4pl" id="a4P"></div><div class="a4bas" id="a4Bas"></div></div>`);
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const parle = t => { try{ if(typeof say === 'function') say(t); }catch(e){} };
let P = null, poll = 0, vues = new Set(JSON.parse(sessionStorage.getItem('a4vues') || '[]')), dejaFinie = 0;

// ---------- le plateau ----------
function grille(g){ $('a4P').innerHTML = Array.from({ length:42 }, (_, i) => `<div class="a4c" data-i="${i}">${g[i] !== '.' ? `<b class="${g[i] === 'J' ? 'J' : ''}"></b>` : ''}</div>`).join('') + '<div class="a4cols">' + Array.from({ length:NC }, (_, c) => `<button data-col="${c}" aria-label="Colonne ${c + 1}"></button>`).join('') + '</div>'; }
function joueurs(){
  const A = P.a, B = P.b, img = n => P.seul && n === 'La machine' ? '../jeux/avatars/mascotte-fares.webp' : (window.HL && HL.tete ? HL.tete(n) : '');
  $('a4A').innerHTML = `<img src="${img(A)}" alt="">${esc(A)} <i style="background:#e3262f"></i>`; $('a4B').innerHTML = `<img src="${img(B)}" alt="">${esc(B)} <i style="background:#ffd21f"></i>`;
  $('a4A').classList.toggle('tour', P.statut === 'encours' && P.tour === 'a'); $('a4B').classList.toggle('tour', P.statut === 'encours' && P.tour === 'b');
}
const moi = () => window.HL && HL.moi ? HL.moi() : '';
const monCote = () => P.seul ? 'a' : P.a === moi() ? 'a' : 'b';
function affiche(avant){
  if(!P) return;
  const g = P.grille; if(!avant || avant.length !== 42) grille(g);
  else for(let i = 0; i < 42; i++) if(avant[i] === '.' && g[i] !== '.'){   // le nouveau jeton tombe
    const c = $('a4P').querySelector(`[data-i="${i}"]`); c.innerHTML = `<b class="${g[i] === 'J' ? 'J' : ''} tombe" style="--h:-${(Math.floor(i / 7) + 1) * 112}%"></b>`;
    try{ if(window.sfx) sfx.tap(); }catch(e){}
  }
  joueurs();
  let m = '';
  if(P.statut === 'invite') m = P.a === moi() ? `On attend la réponse de ${P.b}…` : `${P.a} t'invite !`;
  else if(P.statut === 'encours') m = P.tour === monCote() ? '👉 À toi ! Touche une colonne.' : `${P.seul ? 'La machine' : P[P.tour]} réfléchit…`;
  else if(P.statut === 'fini'){ if(P.gagne === 'nul') m = '🤝 Match nul : la grille est pleine !'; else m = P.gagne === monCote() ? '🎉 Bravo, tu as aligné 4 jetons !' : `🏆 ${P.seul ? 'La machine' : P[P.gagne]} a aligné 4 jetons. Revanche ?`;
    (P.ligne || []).forEach(i => { const b = $('a4P').querySelector(`[data-i="${i}"] b`); if(b) b.classList.add('gagne'); });
    if(dejaFinie !== P.id){ dejaFinie = P.id; parle(m.replace(/^\S+\s/, '')); try{ if(P.gagne === monCote() && window.sfx) sfx.star(); if(P.gagne === monCote() && typeof found === 'function') found('arba3a'); }catch(e){} } }
  else if(P.statut === 'non') m = `${P.b} ne peut pas jouer maintenant.`;
  else if(P.statut === 'annule') m = 'La partie est arrêtée.';
  $('a4M').textContent = m;
  const fini = !['invite', 'encours'].includes(P.statut);
  $('a4Bas').innerHTML = (fini ? `<button class="go" id="a4Re">🔁 ${P.seul ? 'Rejouer' : 'Revanche'}</button>` : '') + `<button id="a4X">${fini ? '✔ Fermer' : '✕ Arrêter'}</button>`;
}
$('a4').addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b || !P) return;
  if(b.dataset.col !== undefined) return joue(+b.dataset.col);
  if(b.id === 'a4X') return ferme(true);
  if(b.id === 'a4Re') return P.seul ? seul() : invite(P.a === moi() ? P.b : P.a);
});
addEventListener('keydown', e => { if(!$('a4').classList.contains('on')) return; const k = +e.key; if(k >= 1 && k <= 7) joue(k - 1); if(e.key === 'Escape') ferme(true); });

function ouvre(){ $('a4').classList.add('on'); }
async function ferme(quitte){
  clearInterval(poll); $('a4').classList.remove('on');
  if(quitte && P && !P.seul && ['invite', 'encours'].includes(P.statut)) try{ await HL.api({ action:'jeu_quitte', id:P.id, nom:moi() }); }catch(e){}
  P = null;
}
function suit(){ clearInterval(poll); poll = setInterval(async () => {
  if(!P || P.seul || !$('a4').classList.contains('on')) return;
  try{ const r = await HL.api({ action:'jeu_etat', id:P.id, nom:moi() }); const avant = P.grille, tour = P.tour; P = r.partie; affiche(avant); if(P.statut === 'encours' && P.tour === monCote() && tour !== P.tour) parle('À toi !'); }catch(e){}
}, 1000); }

// ---------- jouer un coup ----------
const chute = (g, c) => { for(let y = NL - 1; y >= 0; y--) if(g[y * NC + c] === '.') return y; return -1; };
function aligne(g, r, c, j){ for(const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]){ const l = [r * NC + c];
  for(const s of [1, -1]) for(let k = 1; k < 4; k++){ const y = r + dr * k * s, x = c + dc * k * s; if(y < 0 || y >= NL || x < 0 || x >= NC || g[y * NC + x] !== j) break; l.push(y * NC + x); }
  if(l.length >= 4) return l; } return null; }
function pose(g, c, j){ const y = chute(g, c); if(y < 0) return null; const a = g.split(''); a[y * NC + c] = j; return { g:a.join(''), y }; }
let envoi = false;
async function joue(c){
  if(!P || P.statut !== 'encours' || P.tour !== monCote() || envoi) return;
  if(chute(P.grille, c) < 0){ $('a4M').textContent = 'Cette colonne est pleine !'; return; }
  if(P.seul){ coupLocal(c, 'a'); if(P.statut === 'encours') setTimeout(machine, 650); return; }
  envoi = true; const avant = P.grille;
  try{ const r = await HL.api({ action:'jeu_joue', id:P.id, nom:moi(), col:c }); P = r.partie; affiche(avant); }catch(e){ $('a4M').textContent = e.message; }
  envoi = false;
}
function coupLocal(c, cote){
  const j = cote === 'a' ? 'R' : 'J', r = pose(P.grille, c, j); if(!r) return; const avant = P.grille;
  P.grille = r.g; const l = aligne(r.g, r.y, c, j);
  if(l){ P.statut = 'fini'; P.gagne = cote; P.ligne = l; } else if(!r.g.includes('.')){ P.statut = 'fini'; P.gagne = 'nul'; } else P.tour = cote === 'a' ? 'b' : 'a';
  affiche(avant);
}
// la machine : gagner si possible, sinon bloquer, sinon une recherche courte (profondeur 4) avec une préférence pour le centre
function machine(){
  if(!P || P.statut !== 'encours') return;
  const g = P.grille, ok = [3, 2, 4, 1, 5, 0, 6].filter(c => chute(g, c) >= 0);
  const score = (g, prof, cote) => {   // minimax simple, du point de vue de la machine (J)
    let best = cote === 'J' ? -1e9 : 1e9;
    for(const c of [3, 2, 4, 1, 5, 0, 6]){ const r = pose(g, c, cote); if(!r) continue;
      if(aligne(r.g, r.y, c, cote)) return cote === 'J' ? 1000 + prof : -1000 - prof;
      const v = prof ? score(r.g, prof - 1, cote === 'J' ? 'R' : 'J') : centre(r.g);
      best = cote === 'J' ? Math.max(best, v) : Math.min(best, v); }
    return best === 1e9 || best === -1e9 ? 0 : best; };
  const centre = g => { let s = 0; for(let i = 0; i < 42; i++){ const w = 3 - Math.abs(i % 7 - 3); if(g[i] === 'J') s += w; else if(g[i] === 'R') s -= w; } return s; };
  let meilleur = ok[0], v0 = -1e9;
  for(const c of ok){ const r = pose(g, c, 'J'); if(aligne(r.g, r.y, c, 'J')){ meilleur = c; break; } const v = score(r.g, 3, 'R') + (Math.random() - .5) * 2; if(v > v0){ v0 = v; meilleur = c; } }
  coupLocal(meilleur, 'b');
}

// ---------- inviter, être invité ----------
async function invite(ami){
  try{ const r = await HL.api({ action:'jeu_invite', de:moi(), a:ami }); P = r.partie; ouvre(); affiche(); suit(); if(typeof closePanel === 'function') closePanel(); parle(`On attend ${ami}.`); }
  catch(e){ if(typeof toast === 'function') toast(e.message); }
}
async function accepte(p, oui){
  try{ const r = await HL.api({ action:'jeu_repond', id:p.id, nom:moi(), oui:oui ? 1 : '' }); if(oui){ P = r.partie; ouvre(); affiche(); suit(); } }
  catch(e){ if(typeof toast === 'function') toast(e.message); }
}
function seul(){ P = { seul:true, id:'s' + Date.now(), a:moi() || 'Toi', b:'La machine', grille:'.'.repeat(42), tour:'a', statut:'encours' }; ouvre(); affiche(); if(typeof closePanel === 'function') closePanel(); parle('Aligne 4 jetons : en ligne, en colonne ou en diagonale !'); }
// appelé par ligne.js à chaque « salut » : les invitations reçues et les réponses
function maj(L){
  (L || []).forEach(p => {
    const k = p.id + ':' + p.statut; if(vues.has(k)) return; vues.add(k); sessionStorage.setItem('a4vues', JSON.stringify([...vues].slice(-60)));
    if(p.statut === 'invite' && p.b === moi() && !(P && P.id === p.id)){
      if(window.sfx) try{ sfx.star(); }catch(e){}
      HL.note(p.a, `🎲 ${p.a} t'invite à jouer à Arba3a (aligner 4 jetons) !`, '🎲 Jouer !', () => accepte(p, true), 30000);
      parle(`${p.a} t'invite à jouer à Arba3a !`);
    }
    if(P && P.id === p.id && !P.seul && $('a4').classList.contains('on')){ const avant = P.grille; P = p; affiche(avant); }
  });
}
// 19/12 : un bouton 🎲 bien visible dans la barre du haut (avant, Arba3a était seulement au bas du panneau 👫)
function menu(){
  const ici = window.HL ? (HL.enLigne || []).filter(p => p.nom !== moi()) : [];
  panel(`<h2>🎲 Arba3a أربعة</h2><p>Aligne <b>4 jetons</b> de ta couleur : en ligne, en colonne ou en diagonale !</p>
    <button class="pill" id="a4Seul" style="background:#e3262f;color:#fff">🤖 Jouer contre la machine</button>
    <p style="margin-top:14px"><b>👫 Jouer avec un ami qui est là :</b></p>
    ${ici.length ? ici.map(p => `<button class="pill" data-a4="${esc(p.nom)}" style="display:inline-flex;align-items:center;gap:8px"><img src="${HL.tete(p.nom)}" alt="" style="width:36px;height:36px;border-radius:50%;object-fit:cover">${esc(p.nom)}</button>`).join(' ') : '<p>Personne n’est dans la houma en ce moment. Joue contre la machine, ou demande à quelqu’un de venir !</p>'}
    <br><button class="pill ghost" data-close>Fermer</button>`);
  $('a4Seul').onclick = () => seul();
  document.querySelectorAll('#panel [data-a4]').forEach(b => b.onclick = () => invite(b.dataset.a4));
  parle('Arba3a ! Aligne 4 jetons. Joue contre la machine, ou avec un ami.');
}
const barre = document.getElementById('bAmis') || document.getElementById('bDisc');
if(barre){ barre.insertAdjacentHTML('beforebegin', '<button class="tb" id="bA4" aria-label="Arba3a : aligner 4 jetons">🎲</button>'); document.getElementById('bA4').onclick = () => { try{ if(window.sfx) sfx.tap(); }catch(e){} menu(); }; }
window.HLJ = { maj, invite, seul, menu, get P(){ return P; } };
})();
