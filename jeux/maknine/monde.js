// Maknine — la physique (Matter.js 0.20.0, MIT, copié dans lib/matter-0.20.0.min.js).
// Sans dessin : le moteur Matter est passé en paramètre (window.Matter dans la page, require() dans Node).
// Pas fixe : 1/60 s découpé en SOUS pas (le tir rapide ne traverse pas les planches fines).
import * as R from './regles.js';

export const DT = 1000 / 60, SOUS = 4;
export const MAT = {
  roseau: { densite: 0.0007, friction: 0.7, rebond: 0.15, casse: null },
  terre:  { densite: 0.0018, friction: 0.8, rebond: 0.05, casse: 5.2 },   // terre cuite : se casse au-delà de cette vitesse d'impact
  pierre: { densite: 0.0050, friction: 0.9, rebond: 0.02, casse: null },
};
export const OISEAUX = {
  m: { nom: 'le chardonneret', ar: 'المقنين', r: 18, densite: 0.004, rebond: 0.45 },
  p: { nom: 'le pigeon', ar: 'الحمامة', r: 23, densite: 0.012, rebond: 0.25 },   // l'oiseau lourd
};
const PINCE = { w: 44, h: 16 }, LIBERE_CHOC = 3.2;

const CAT_OISEAU = 0x0002, CAT_DECOR = 0x0001;

export function creeMonde(M, niv) {
  const { Engine, Bodies, Composite, Body } = M;
  const engine = Engine.create({ enableSleeping: true, positionIterations: 10, velocityIterations: 8 });
  engine.gravity.y = 1;
  const Wd = { M, engine, niv, corps: [], pinces: [], oiseau: null, t: 0, tirT: 0, calme: 0, evts: [] };
  const ajoute = (b, info) => { b.info = info; Composite.add(engine.world, b); return b; };
  // le sol et les bords (le sol est large : ce qui tombe hors de l'écran est compté comme tombé)
  ajoute(Bodies.rectangle(R.W / 2, R.SOL + 60, R.W * 3, 120, { isStatic: true, friction: 0.9, label: 'sol' }), { type: 'sol' });
  for (const p of niv.pieces) {
    const m = MAT[p.m] || MAT.pierre;
    const opt = { angle: (p.a || 0) * Math.PI / 180, friction: m.friction, frictionStatic: 1, restitution: p.rampe ? 0.75 : m.rebond, density: m.densite, isStatic: !!(p.fixe || p.rampe), slop: 0.02, chamfer: { radius: Math.min(3, p.w / 5, p.h / 5) } };
    const b = ajoute(Bodies.rectangle(p.x, p.y, p.w, p.h, opt), { type: p.rampe ? 'rampe' : 'piece', m: p.m, w: p.w, h: p.h, fixe: !!(p.fixe || p.rampe) });
    Wd.corps.push(b);
  }
  niv.pinces.forEach((p, i) => {
    const b = ajoute(Bodies.rectangle(p.x, p.y, PINCE.w, PINCE.h, { friction: 0.9, frictionStatic: 1, restitution: 0.05, density: 0.0012, slop: 0.02 }), { type: 'pince', i });
    Wd.corps.push(b); Wd.pinces.push({ b, libre: false, x0: p.x, y0: p.y, couleur: p.c || ['rouge', 'bleu', 'orange'][i % 3] });
  });
  // les chocs : la terre cuite se casse, une pince bien cognée lâche son cerf-volant
  M.Events.on(engine, 'collisionStart', ev => {
    for (const pr of ev.pairs) {
      const a = pr.bodyA, b = pr.bodyB, n = pr.collision.normal;
      const va = a.velocity, vb = b.velocity, choc = Math.abs((va.x - vb.x) * n.x + (va.y - vb.y) * n.y);
      for (const [x, y] of [[a, b], [b, a]]) {
        if (!x.info) continue;
        if (x.info.type === 'pince' && choc >= LIBERE_CHOC && y.info && y.info.type !== 'sol') Wd.aLiberer = (Wd.aLiberer || new Set()).add(x.info.i);
        if (x.info.type === 'piece' && x.info.m === 'terre' && !x.info.fixe && choc >= MAT.terre.casse * (y.info && y.info.type === 'oiseau' ? 0.8 : 1)) (Wd.aCasser = Wd.aCasser || new Set()).add(x);
      }
    }
  });
  return Wd;
}

// Le chemin du début du tir : on lance le même oiseau seul dans un petit monde vide (même moteur, même pas)
export function apercu(M, tir, type = 'm', n = 14, tous = 4) {
  const e = M.Engine.create(); e.gravity.y = 1;
  const o = OISEAUX[type];
  const b = M.Bodies.circle(R.REPOS.x, R.REPOS.y, o.r, { density: o.densite, frictionAir: 0 });
  M.Composite.add(e.world, b); M.Body.setVelocity(b, R.vitesseDepart(tir));
  const pts = [];
  for (let i = 0; i < n * tous; i++) { for (let s = 0; s < SOUS; s++) M.Engine.update(e, DT / SOUS); if ((i + 1) % tous === 0) pts.push({ x: b.position.x, y: b.position.y }); }
  return pts;
}

export function lance(Wd, tir, type = 'm') {
  const M = Wd.M, o = OISEAUX[type];
  const b = M.Bodies.circle(R.REPOS.x, R.REPOS.y, o.r, { density: o.densite, frictionAir: 0, friction: 0.5, restitution: o.rebond, slop: 0.02 });
  b.info = { type: 'oiseau', o: type };
  M.Composite.add(Wd.engine.world, b); M.Body.setVelocity(b, R.vitesseDepart(tir));
  Wd.oiseau = b; Wd.tirT = 0; Wd.calme = 0; Wd.oiseauSol = 0;
  for (const c of Wd.corps) M.Sleeping.set(c, false);
}

// Un pas de 1/60 s. Renvoie les événements : { casse:[{x,y,m,w,h,a}], libere:[i], fin:bool }
export function pas(Wd) {
  const M = Wd.M, ev = { casse: [], libere: [], fin: false };
  for (let s = 0; s < SOUS; s++) {
    M.Engine.update(Wd.engine, DT / SOUS);
    if (Wd.aCasser) { for (const b of Wd.aCasser) { ev.casse.push({ x: b.position.x, y: b.position.y, m: b.info.m, w: b.info.w, h: b.info.h, a: b.angle }); M.Composite.remove(Wd.engine.world, b); Wd.corps = Wd.corps.filter(c => c !== b); } Wd.aCasser = null; }
  }
  Wd.t += 1 / 60;
  // les pinces : cognées, tombées au sol ou sorties de l'écran
  for (const p of Wd.pinces) {
    if (p.libre) continue;
    const b = p.b, bas = b.position.y >= R.SOL - PINCE.h / 2 - 6, dehors = b.position.x < -100 || b.position.x > R.W + 100 || b.position.y > R.H + 100;
    if ((Wd.aLiberer && Wd.aLiberer.has(b.info.i)) || bas || dehors) { p.libre = true; ev.libere.push(b.info.i); }
  }
  Wd.aLiberer = null;
  // l'oiseau qui s'est posé ou qui est parti s'envole (on le retire de la physique)
  const o = Wd.oiseau;
  if (o) {
    const v = Math.hypot(o.velocity.x, o.velocity.y);
    if (o.position.x > R.W + 200 || o.position.x < -200 || o.position.y > R.H + 200) Wd.oiseauSol = 99;
    else if (v < 0.6) Wd.oiseauSol += 1 / 60; else Wd.oiseauSol = 0;
    if (Wd.oiseauSol > 0.5) { ev.envol = { x: o.position.x, y: o.position.y }; M.Composite.remove(Wd.engine.world, o); Wd.oiseau = null; }
  }
  // fin du tir : tout est calme pendant CALME s, ou le plafond est atteint (on fige ce qui bouge encore)
  if (Wd.enTir) {
    Wd.tirT += 1 / 60;
    let max = 0; for (const c of Wd.corps) if (!c.isStatic && !c.isSleeping) max = Math.max(max, Math.hypot(c.velocity.x, c.velocity.y), Math.abs(c.angularVelocity) * 20);
    if (Wd.oiseau) max = Math.max(max, 1);
    Wd.calme = max < 0.12 ? Wd.calme + 1 / 60 : 0;
    if (Wd.calme >= R.CALME || Wd.tirT >= R.PLAFOND) {
      if (Wd.tirT >= R.PLAFOND) { for (const c of Wd.corps) if (!c.isStatic) { M.Body.setVelocity(c, { x: 0, y: 0 }); M.Body.setAngularVelocity(c, 0); M.Sleeping.set(c, true); } if (Wd.oiseau) { M.Composite.remove(Wd.engine.world, Wd.oiseau); Wd.oiseau = null; } }
      Wd.enTir = false; ev.fin = true;
    }
  }
  return ev;
}

// ---------- une partie entière, sans interface (pour les tests et les tirs de référence) ----------
export class Partie {
  constructor(M, niv) { this.M = M; this.niv = niv; this.w = creeMonde(M, niv); this.m = R.nouvelleManche(niv); this.journal = []; }
  // tire et attend la fin du tir ; renvoie l'état de la manche
  tire(tir) {
    const type = R.lache(this.m); if (!type) return this.m.etat;
    lance(this.w, tir, type); this.w.enTir = true;
    for (let i = 0; i < 60 * (R.PLAFOND + 2); i++) {
      const ev = pas(this.w);
      if (ev.libere.length) R.libere(this.m, ev.libere.length);
      if (ev.fin) break;
    }
    if (this.m.etat === 'vol') R.finTir(this.m);
    this.journal.push(tir); return this.m.etat;
  }
  libres() { return this.w.pinces.filter(p => p.libre).length; }
}
// Rejoue une suite de tirs : { etat, utilises, etoiles }
export function rejoue(M, niv, tirs) {
  const P = new Partie(M, niv);
  for (const t of tirs) { if (P.m.etat !== 'pret') break; P.tire(t); }
  return { etat: P.m.etat, utilises: P.m.utilises, liberes: P.m.liberes, etoiles: P.m.etat === 'gagne' ? R.etoiles(P.m.utilises, niv.seuils) : 0 };
}
