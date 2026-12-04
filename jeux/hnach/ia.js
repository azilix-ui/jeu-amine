/* Hnach : les serpents de la machine (cahier des charges § 05). Mêmes règles que les joueurs (même vitesse, mêmes collisions).
   Ils ne voient qu'autour d'eux (700) ; ils réfléchissent quelques fois par seconde (selon le niveau) mais regardent devant eux à chaque pas.
   Pour décider : on essaie des directions de -90° à +90° (tous les 15°), on prévoit le chemin (avec la rotation limitée),
   on compte le risque (corps, bord, tempête) et l'intérêt (perles, bonus, couper la route d'un autre) ; on prend la meilleure. */
import { CFG, rayon, rotation, angleDiff, corpsProches, perlesProches, allies, vitesse } from './regles.js';

export const NIVEAUX = {
  facile:{ reac:.35, horizon:.5, erreur:.35, chasse:0, garde:60, distrait:.6 },
  normal:{ reac:.18, horizon:.8, erreur:.12, chasse:.3, garde:45, distrait:.2 },
  difficile:{ reac:.1, horizon:1.2, erreur:.04, chasse:.6, garde:35, distrait:0 },
};
const ANGLES = []; for(let d = -90; d <= 90; d += 15) ANGLES.push(d * Math.PI / 180);

// le risque d'un chemin prévu : 0 = libre, 1 = on tombe tout de suite
function risque(W, s, pts){
  const r = rayon(s.masse); let pire = 0;
  for(let i = 0; i < pts.length; i += 2){ const x = pts[i], y = pts[i + 1], poids = 1 - i / pts.length * .6;
    const bord = W.R - Math.hypot(x, y) - r; if(bord < 30) pire = Math.max(pire, poids * (bord < 0 ? 1 : 1 - bord / 30));
    corpsProches(W, x, y, 60, (o, px, py, ro) => { if(o === s || allies(o, s)) return; const d = Math.hypot(px - x, py - y) - ro - r;
      if(d < 18){ pire = Math.max(pire, poids * (d < 0 ? 1 : 1 - d / 18)); if(pire >= 1) return false; } });
    if(pire >= 1) break;
    // les têtes des autres, là où elles seront à ce moment-là (deux têtes qui se cognent tombent toutes les deux)
    const tps = (i / 2 + 1) * .1;
    for(const o of W.proches){ if(o === s || allies(o, s)) continue; const v = vitesse(W, o) * tps, hx = o.x + Math.cos(o.a) * v, hy = o.y + Math.sin(o.a) * v;
      const d = Math.min(Math.hypot(hx - x, hy - y), Math.hypot(o.x - x, o.y - y)) - rayon(o.masse) - r; if(d < 30) pire = Math.max(pire, poids * (d < 0 ? 1 : 1 - d / 30)); } }
  return pire;
}
function prevoit(W, s, da, horizon){
  const pts = [], v = vitesse(W, s), n = Math.max(3, Math.round(horizon / .1)); let x = s.x, y = s.y, a = s.a; const cible = s.a + da, tr = rotation(s.masse) * .1;
  for(let k = 0; k < n; k++){ const d = angleDiff(cible, a); a += Math.max(-tr, Math.min(tr, d)); x += Math.cos(a) * v * .1; y += Math.sin(a) * v * .1; pts.push(x, y); }
  return pts;
}
function interet(W, s, pts, I, n){
  const x = pts[pts.length - 2], y = pts[pts.length - 1]; let u = 0;
  perlesProches(W, x, y, 130, p => { const d = Math.hypot(p.x - x, p.y - y); if(d < 130) u += p.v * (1 - d / 130); });
  for(const b of W.bonus) if(['pasteque', 'bonbons', 'the'].includes(b.k)){ const d = Math.hypot(b.x - x, b.y - y); if(d < 200) u += 12 * (1 - d / 200); }
  // couper la route : arriver devant la tête d'un plus petit
  if(I.proie && I.proie.vivant){ const q = I.proie, px = q.x + Math.cos(q.a) * 110, py = q.y + Math.sin(q.a) * 110, d = Math.hypot(px - x, py - y); u += 18 * Math.max(0, 1 - d / 350); }
  // le feu d'artifice fait peur : on s'éloigne de celui qui l'a lancé
  if(W.feux && W.t < W.feux.fin && W.feux.par !== s && W.feux.par.vivant){ const d = Math.hypot(W.feux.par.x - x, W.feux.par.y - y); if(d < 500) u -= 25 * (1 - d / 500); }
  // revenir vers le milieu (on évite le bord et la tempête)
  u -= Math.max(0, Math.hypot(x, y) - W.R * .75) / 40;
  return u;
}

export function pensent(W, dt){
  for(const s of W.serpents){
    if(!s.vivant || !s.bot) continue;
    const n = NIVEAUX[s.niveau] || NIVEAUX.normal;
    W.proches = W.serpents.filter(o => o.vivant && o !== s && Math.abs(o.x - s.x) < 500 && Math.abs(o.y - s.y) < 500);
    const I = s.ia || (s.ia = { t:W.rnd() * n.reac, proie:null, vise:s.a, tb:0 });
    I.t -= dt; I.tb -= dt;
    // devant : un danger tout près fait réfléchir tout de suite
    const urgent = W.rnd() >= n.distrait && risque(W, s, prevoit(W, s, angleDiff(s.vise, s.a), .35)) > .5;
    if(I.t > 0 && !urgent){ s.veutBoost = s.veutBoost && I.tb > 0; continue; }
    I.t = n.reac * (.8 + W.rnd() * .4);
    // la proie : un serpent plus petit tout près (pas un allié), gardée un moment (hystérésis)
    if(!I.proie || !I.proie.vivant || W.rnd() < .1){ I.proie = null;
      if(W.rnd() < n.chasse) for(const o of W.serpents){ if(o === s || !o.vivant || allies(o, s) || o.masse > s.masse * .8) continue; if(Math.hypot(o.x - s.x, o.y - s.y) < 450){ I.proie = o; break; } } }
    let best = 0, bv = -1e9, bsur = false;
    for(const da of ANGLES){ const pts = prevoit(W, s, da, n.horizon), rq = risque(W, s, pts);
      const v = interet(W, s, pts, I, n) - 100 * rq - Math.abs(da) * 2.5 + (Math.abs(da - angleDiff(I.vise, s.a)) < .3 ? 3 : 0);
      if(v > bv){ bv = v; best = da; bsur = rq < .05; } }
    s.vise = s.a + best + (W.rnd() - .5) * n.erreur * (bsur ? 1 : .2);
    I.vise = s.vise;
    // le boost : chemin sûr, une raison de se presser, et assez de masse en réserve
    s.veutBoost = bsur && s.masse > CFG.masseMin + n.garde && ((I.proie && Math.hypot(I.proie.x - s.x, I.proie.y - s.y) < 260) || (W.zone && Math.hypot(s.x, s.y) > W.R * .8));
    if(s.veutBoost) I.tb = .5;
  }
}
