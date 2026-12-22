// node docs/karhba/test-regles.mjs : la course de Karhba (un robot conduit, sans dessin)
import { CIRCUITS, course, pas, rang, tourDe, segDe, construit, profil, VMAX, SEG } from '../../jeux/karhba/regles.js';
const ok = (c, m) => { console.log(c ? '✓' : '✗', m); if(!c) process.exitCode = 1; };
// un robot : il garde le milieu, évite les obstacles qui arrivent, met ses deux turbos en ligne droite
function robot(C, malin = true){ const M = C.moi; let cible = 0;
  if(malin) for(let k = 1; k < 14; k++){ const s = segDe(C.R, M.d + k * SEG); s.obs.forEach(o => { if(Math.abs(o.x - cible) < o.w + .25) cible = o.x > 0 ? o.x - o.w - .35 : o.x + o.w + .35; }); }
  for(const r of C.rivaux){ const dz = r.d - M.d; if(dz > 0 && dz < 6 * SEG && Math.abs(r.x - cible) < .55) cible = r.x > 0 ? r.x - .7 : r.x + .7; }   // doubler par l'autre côté
  cible = Math.max(-.85, Math.min(.85, cible)) - segDe(C.R, M.d).curve * .04; const s = segDe(C.R, M.d);
  return { gauche:M.x > cible + .05, droite:M.x < cible - .05, turbo:malin && Math.abs(s.curve) < .5 && C.t > 5 && Math.floor(C.t) % 40 === 0 }; }
for(const c of CIRCUITS){
  const R = construit(c); ok(R.S.length > 300, `${c.n} : ${R.S.length} segments, ${Math.round(R.L / SEG)} m`);
  ok(Math.abs(R.S[R.S.length - 1].y2) < 1, 'la boucle se referme (hauteur 0 à l\'arrivée)');
  for(const nom of ['Amine', 'Salma', 'Essil']){
    const C = course(c, { nom }); let t = 0, evts = {}, tours = [];
    while(!C.fin && t < 900){ pas(C, 1 / 60, robot(C)); t += 1 / 60; C.evts.forEach(e => { evts[e] = (evts[e] || 0) + 1; if(e === 'tour' || e === 'dernier') tours.push(Math.round(C.t)); }); }
    ok(C.moi.fini, `${nom} finit ${c.id} en ${C.moi.fini && C.moi.fini.toFixed(1)} s, ${C.moi.rang}e, turbos utilisés ${2 - C.moi.turbo}, événements ${JSON.stringify(evts)}`);
    ok(tours.length === c.tours - 1, `on passe la ligne ${tours.length} fois avant l'arrivée (le départ ne compte pas)`);
    ok(C.moi.rang <= 3, `un bon pilote finit sur le podium (${C.moi.rang}e)`);
  }
  // un pilote qui roule dans l'herbe se fait doubler
  const C = course(c, { nom:'Essil' }); let t = 0; while(t < 40){ pas(C, 1 / 60, { droite:C.moi.x < 1.3, gauche:C.moi.x > 1.4 }); t += 1 / 60; }
  ok(rang(C) === 6 && C.moi.v < VMAX * .4, `dans l'herbe : on reste ${rang(C)}e, vitesse ${Math.round(C.moi.v / VMAX * 240)} km/h`);
}
// le turbo : un appui = un turbo ; il faut relâcher pour le second
const C = course(CIRCUITS[0], { nom:'Essil' }); for(let i = 0; i < 300; i++) pas(C, 1 / 60, {});
pas(C, 1 / 60, { turbo:true }); pas(C, 1 / 60, { turbo:true }); ok(C.moi.turbo === 1 && C.moi.turboT > 0, 'un appui = un turbo');
for(let i = 0; i < 200; i++) pas(C, 1 / 60, { turbo:true }); ok(C.moi.turbo === 1, 'garder le doigt appuyé ne déclenche pas le second');
pas(C, 1 / 60, {}); pas(C, 1 / 60, { turbo:true }); ok(C.moi.turbo === 0, 'un nouvel appui déclenche le second');
// rejouer : une nouvelle course repart de zéro
const D = course(CIRCUITS[0], { nom:'Essil' }); ok(D.moi.d < 0 && D.moi.turbo === 2 && D.t < 0 && rang(D) === 6, 'rejouer : tout repart de zéro, 6e sur la grille');
