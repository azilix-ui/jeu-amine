// Hnach : les tests des règles (node docs/hnach/test-regles.mjs)
import { encercle, boucle, renait, CFG, MODES, nouveauMonde, ajouteSerpent, pas, rayon, longueurCible, rotation, angleDiff, echantillonne, tombe, prendBonus, classement, score, scoreEquipe, ajoutePerle } from '../../jeux/hnach/regles.js';
import { pensent } from '../../jeux/hnach/ia.js';
let ok = 0, ko = 0; const t = (n, c) => { if(c) ok++; else { ko++; console.log('ÉCHEC', n); } };
const step = (W, n = 1) => { for(let i = 0; i < n; i++){ pensent(W, CFG.pas); pas(W); } };

// angles autour de ±π
t('angle +π', Math.abs(angleDiff(-3.1, 3.1) - (2 * Math.PI - 6.2)) < 1e-9);
t('angle -π', Math.abs(angleDiff(3.1, -3.1) + (2 * Math.PI - 6.2)) < 1e-9);
t('formules', score(20.9) === 209 && longueurCible(20) === 160 && Math.abs(rayon(100) - 21) < 1e-9 && rayon(1e6) === 36 && rotation(0) === 4.5 && rotation(1e5) === 1.8);

// longueur curviligne : un virage ne raccourcit pas le corps
{ const W = nouveauMonde({ graine:1, mode:'classique' }); W.perles.clear(); W.gP.clear(); const s = ajouteSerpent(W, { x:0, y:0, a:0 });
  for(let i = 0; i < 400; i++){ s.vise = s.a + 1; pas(W); }
  const c = s.corps; let L = 0; for(let j = 2; j < c.length; j += 2) L += Math.hypot(c[j] - c[j - 2], c[j + 1] - c[j - 1]);
  t('longueur du corps en tournant ≈ cible (' + L.toFixed(0) + ')', Math.abs(L - longueurCible(s.masse)) < 12);
  let ec = true; for(let j = 4; j < c.length - 2; j += 2) if(Math.abs(Math.hypot(c[j] - c[j - 2], c[j + 1] - c[j - 1]) - 8) > .5) ec = false; t('points tous les 8', ec); }

// croissance : manger fait grandir, la queue rejoint la cible doucement
{ const W = nouveauMonde({ graine:2 }); W.perles.clear(); W.gP.clear(); const s = ajouteSerpent(W, { x:0, y:0, a:0 });
  for(let i = 1; i <= 10; i++) ajoutePerle(W, 6 + i * 8, 0, 5);
  step(W, 60); t('a mangé 50', s.masse >= 69 && s.mange === 10); t('longueur pas d\'un coup', s.L < longueurCible(s.masse)); step(W, 200); t('longueur rejointe', Math.abs(s.L - longueurCible(s.masse)) < 3); }

// boost : coûte de la masse, s'arrête au minimum, laisse des perles
{ const W = nouveauMonde({ graine:3 }); W.perles.clear(); W.gP.clear(); const s = ajouteSerpent(W, { x:-1000, y:0, a:0, masse:25 }); s.veutBoost = true;
  for(let i = 0; i < 240; i++) pas(W); t('boost au minimum', s.masse === CFG.masseMin && !s.boost); t('perles de boost', [...W.perles.values()].some(p => p.s === 2)); }

// son propre corps ne fait rien
{ const W = nouveauMonde({ graine:4 }); const s = ajouteSerpent(W, { x:0, y:0, a:0, masse:300 }); for(let i = 0; i < 600; i++){ s.vise = s.a + 2; pas(W); } t('se toucher soi-même', s.vivant); }

// le bord
{ const W = nouveauMonde({ graine:5 }); const s = ajouteSerpent(W, { x:W.R - 60, y:0, a:0 }); let n = 0; while(s.vivant && n++ < 200) pas(W); t('le bord fait tomber', !s.vivant); }

// toucher un corps (même très vite : pas de traversée)
{ const W = nouveauMonde({ graine:6 }); W.perles.clear(); W.gP.clear();
  const mur = ajouteSerpent(W, { x:0, y:300, a:-Math.PI / 2, masse:200 }); mur.vise = mur.a; for(let i = 0; i < 10; i++) pas(W);
  const s = ajouteSerpent(W, { x:-250, y:mur.y + 200, a:0 }); s.invinc = 0; s.veutBoost = true; s.effet = 'harissa'; s.effetFin = 99; mur.vise = mur.a;
  let n = 0; while(s.vivant && n++ < 300){ mur.vise = mur.a; pas(W); } t('pas de traversée à 340', !s.vivant && mur.vivant);
  const e = W.events.find(e => e.k === 'tombe' && e.s === s); t('tombé sur un corps', e && e.par === mur && e.pourquoi === 'corps'); }

// deux têtes de face : les deux tombent (mêmes ticks) ; en « doux », le joueur gagne contre une machine
for(const doux of [false, true]){ const W = nouveauMonde({ graine:7, doux }); W.perles.clear(); W.gP.clear();
  const a = ajouteSerpent(W, { x:-100, y:0, a:0, invinc:0 }), b = ajouteSerpent(W, { x:100, y:0, a:Math.PI, invinc:0, bot:true });
  let n = 0; while((a.vivant && b.vivant) && n++ < 200) pas(W);
  if(!doux) t('tête contre tête : les deux', !a.vivant && !b.vivant); else t('doux : le joueur gagne', a.vivant && !b.vivant); }

// restitution 80 %, attribuée une seule fois
{ const W = nouveauMonde({ graine:8 }); W.perles.clear(); W.gP.clear(); const s = ajouteSerpent(W, { x:0, y:0, a:0, masse:500 });
  tombe(W, s, null, 'bord'); let v = 0; for(const p of W.perles.values()) v += p.v; t('80 % de la masse (' + v + ')', Math.abs(v - 400) <= 10); tombe(W, s, null, 'bord'); let v2 = 0; for(const p of W.perles.values()) v2 += p.v; t('une seule fois', v2 === v); }

// une perle n'est mangée qu'une fois quand deux têtes la touchent
{ const W = nouveauMonde({ graine:9 }); W.perles.clear(); W.gP.clear(); const a = ajouteSerpent(W, { x:-30, y:0, a:0 }), b = ajouteSerpent(W, { x:30, y:200, a:0 });
  b.x = 30; b.y = 0; ajoutePerle(W, 0, 0, 7); const m0 = a.masse + b.masse; pas(W); t('perle unique', Math.abs(a.masse + b.masse - m0 - 7) < 1e-9); }

// le bouclier absorbe un choc
{ const W = nouveauMonde({ graine:10, mode:'rigolo' }); W.perles.clear(); W.gP.clear();
  const mur = ajouteSerpent(W, { x:0, y:300, a:-Math.PI / 2, masse:200 }); for(let i = 0; i < 10; i++){ mur.vise = mur.a; pas(W); }
  const s = ajouteSerpent(W, { x:-200, y:mur.y + 200, a:0, invinc:0 }); prendBonus(W, s, 'bouclier');
  let n = 0; while(s.vivant && n++ < 200 && s.effet === 'bouclier'){ mur.vise = mur.a; pas(W); } t('bouclier : encore en vie', s.vivant && s.effet === null && W.events.some(e => e.k === 'bouclier')); }

// les bonus immédiats et l'escargot
{ const W = nouveauMonde({ graine:11, mode:'rigolo' }); const s = ajouteSerpent(W, { x:0, y:0, a:0 }), o = ajouteSerpent(W, { x:500, y:500, a:0, bot:true });
  const m = s.masse; prendBonus(W, s, 'pasteque'); t('pastèque +30', s.masse === m + 30);
  const n0 = W.perles.size; prendBonus(W, s, 'bonbons'); t('bonbons', W.perles.size >= n0 + 20);
  prendBonus(W, s, 'escargot'); const x0 = o.x, y0 = o.y; pas(W); t('escargot : les autres à moitié', Math.abs(Math.hypot(o.x - x0, o.y - y0) - CFG.vitesse * .5 * CFG.pas) < .01); }

// les équipes : un allié ne fait pas tomber
{ const W = nouveauMonde({ graine:12, mode:'equipes' }); W.perles.clear(); W.gP.clear();
  const mur = ajouteSerpent(W, { x:0, y:300, a:-Math.PI / 2, masse:200, eq:0 }); for(let i = 0; i < 10; i++){ mur.vise = mur.a; pas(W); }
  const s = ajouteSerpent(W, { x:-200, y:mur.y + 200, a:0, invinc:0, eq:0 }); for(let i = 0; i < 150; i++){ mur.vise = mur.a; pas(W); } t('allié traversé', s.vivant); }

// la tempête : l'arène rétrécit et on la finit avec un seul survivant
{ const W = nouveauMonde({ graine:13, mode:'tempete' }); for(let i = 0; i < 14; i++) ajouteSerpent(W, { bot:true, niveau:['facile', 'normal', 'difficile'][i % 3], nom:'b' + i });
  let n = 0; while(!W.fini && n++ < 60 * 400) step(W); t('tempête finie (' + W.t.toFixed(0) + ' s)', W.fini && W.serpents.filter(s => s.vivant).length <= 1); }

// 30 machines pendant 3 minutes : pas de plantage, la masse reste finie, certaines tombent, les perles restent sous le plafond
{ const W = nouveauMonde({ graine:14, mode:'classique' }); for(let i = 0; i < 30; i++) ajouteSerpent(W, { bot:true, niveau:['facile', 'normal', 'difficile'][i % 3] });
  let chutes = 0, bien = true; const t0 = Date.now();
  for(let i = 0; i < 60 * 180; i++){ step(W); for(const e of W.events){ if(e.k === 'tombe') chutes++; } W.events.length = 0;
    for(const s of W.serpents){ if(!isFinite(s.x) || !isFinite(s.masse)) bien = false; if(!s.vivant && W.t - s.mortT > 3) renait(W, s); }
    if(W.perles.size > CFG.maxPerles + 600) bien = false; }
  t('3 min, 30 machines (' + chutes + ' chutes, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s de calcul)', bien && chutes > 3);
  const cl = classement(W); t('classement trié', cl.every((s, i) => !i || cl[i - 1].masse >= s.masse)); }

// les machines difficiles vivent plus longtemps que les faciles (en moyenne)
{ const vie = { facile:[], difficile:[] }; for(let g = 0; g < 3; g++){ const W = nouveauMonde({ graine:20 + g });
    for(let i = 0; i < 20; i++) ajouteSerpent(W, { bot:true, niveau:i % 2 ? 'facile' : 'difficile' });
    for(let i = 0; i < 60 * 120; i++){ step(W); for(const e of W.events) if(e.k === 'tombe') vie[e.s.niveau].push(W.t - e.s.nes); W.events.length = 0;
      for(const s of W.serpents) if(!s.vivant && W.t - s.mortT > 2) renait(W, s); } }
  t('difficiles tombent moins (' + vie.facile.length + ' / ' + vie.difficile.length + ')', vie.difficile.length < vie.facile.length); }


// l'encerclement : le joueur tourne en rond autour d'une machine immobile : elle tombe
{ const W = nouveauMonde({ graine:30 }); W.perles.clear(); W.gP.clear(); const s = ajouteSerpent(W, { x:0, y:0, a:0, masse:120, invinc:0 });
  const o = ajouteSerpent(W, { x:0, y:52, a:Math.PI / 2, masse:20, bot:true, invinc:0 }); o.vise = o.a;
  let n = 0; while(o.vivant && n++ < 900){ s.vise = s.a + 1.2; o.x = 0; o.y = 52; o.a = Math.PI / 2; o.vise = o.a; o.L = 10; o.chemin = [{ x:0, y:50 }]; pas(W); }
  const e = W.events.find(e => e.k === 'tombe' && e.s === o); t('encerclé (' + n + ' pas)', !o.vivant && e && e.pourquoi === 'encercle' && e.par === s && s.vivant); }
// une ligne droite n'encercle rien
{ const W = nouveauMonde({ graine:31 }); const s = ajouteSerpent(W, { x:0, y:0, a:0, masse:200 }); for(let i = 0; i < 200; i++){ s.vise = 0; pas(W); } t('pas de boucle en ligne droite', boucle(s) === 0); }
// même graine = même partie
{ const run = () => { const W = nouveauMonde({ graine:42 }); for(let i = 0; i < 10; i++) ajouteSerpent(W, { bot:true }); for(let i = 0; i < 600; i++) step(W); return W.serpents.map(s => s.x.toFixed(3) + s.masse).join(); };
  t('déterministe', run() === run()); }

console.log(ok + ' tests réussis, ' + ko + ' échecs'); process.exit(ko ? 1 : 0);
