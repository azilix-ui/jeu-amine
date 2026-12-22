/* Karhba (كرهبة, « la voiture » en derja) — les règles de la course, sans dessin (testées en Node : docs/karhba/test-regles.mjs).
   Une course rétro façon borne d'arcade : la route est faite de segments (virages, bosses, tunnel), la voiture monte toute seule
   en vitesse (ou avec ⬆ si on le choisit), le bord de la route et l'herbe la ralentissent (les autres la doublent), les flaques
   d'huile la font glisser, les plots et les pierres la freinent. Deux turbos par course, 5 adversaires, on part 6e.
   Les 25 mondes, du plus facile au plus difficile, sont dans circuits.js.
   Le classement se fait sur la distance totale parcourue. */

export const SEG = 200;            // la longueur d'un segment
export const LARGEUR = 2000;       // la demi-largeur de la route (en unités du monde)
export const VMAX = 12000;         // la vitesse maximale (unités / s) : 12000 = 240 km/h à l'écran
export const KMH = v => Math.round(v / VMAX * 240);

import { CIRCUITS, DECO } from './circuits.js';
export { CIRCUITS, DECO };
export const NB = CIRCUITS.length;

// un petit hasard qui donne toujours la même suite (pour que le circuit soit toujours le même)
export function rng(seed){ let a = 0; for(const c of String(seed)) a = (a * 31 + c.charCodeAt(0)) | 0; a = a || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- la piste ---------- */
/** le tracé : un polygone aux coins arrondis, coupé en N morceaux égaux. Rend les points (pour la carte) et la direction (en degrés). */
export function trace(c){
  let P = c.pts.map(p => p.slice()); const n0 = P.length, lg = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  let best = 0; P.forEach((p, i) => { if(lg(p, P[(i + 1) % n0]) > lg(P[best], P[(best + 1) % n0]) + .01) best = i; }); P = P.slice(best).concat(P.slice(0, best));   // on part sur la plus longue ligne droite
  const E = [];   // les morceaux : lignes et arcs
  const coins = P.map((p, i) => { const a = P[(i + n0 - 1) % n0], b = P[(i + 1) % n0], la = lg(a, p), lb = lg(p, b), h1 = Math.atan2(p[1] - a[1], p[0] - a[0]), h2 = Math.atan2(b[1] - p[1], b[0] - p[0]);
    let t = h2 - h1; while(t > Math.PI) t -= 2 * Math.PI; while(t < -Math.PI) t += 2 * Math.PI; const tan = Math.tan(Math.abs(t) / 2), dist = Math.min(c.r * tan, .485 * la, .485 * lb);
    return { t, r:tan ? dist / tan : 0, h1, h2, e:[p[0] - Math.cos(h1) * dist, p[1] - Math.sin(h1) * dist], s:[p[0] + Math.cos(h2) * dist, p[1] + Math.sin(h2) * dist] }; });
  coins.forEach((k, i) => { const q = coins[(i + 1) % n0]; E.push({ l:lg(k.s, q.e), p:k.s, h:k.h2, t:0 }); E.push({ l:Math.abs(q.t) * q.r, p:q.e, h:q.h1, t:q.t, r:q.r }); });
  // le départ : au tiers de la première ligne droite (il reste de la place avant le premier virage)
  const tot = E.reduce((a, e) => a + e.l, 0), N = c.long, off = E[0].l * .3, pts = [], cap = [];
  for(let i = 0; i < N; i++){ let d = (off + tot * i / N) % tot, k = 0; while(d > E[k].l && k < E.length - 1){ d -= E[k].l; k++; } const e = E[k];
    if(!e.t){ pts.push([e.p[0] + Math.cos(e.h) * d, e.p[1] + Math.sin(e.h) * d]); cap.push(e.h); }
    else { const a = e.t * d / e.l, sg = Math.sign(e.t), cx = e.p[0] - Math.sin(e.h) * e.r * sg, cy = e.p[1] + Math.cos(e.h) * e.r * sg; pts.push([cx + Math.sin(e.h + a) * e.r * sg, cy - Math.cos(e.h + a) * e.r * sg]); cap.push(e.h + a); } }
  return { pts, cap };
}
const COURBE = 2.3;   // un degré de virage par segment = 2,3 de « courbe » à l'écran
export function construit(c, o = {}){
  const S = [], r = rng(c.id), { pts, cap } = trace(c), N = c.long, brut = cap.map((h, i) => { let d = cap[(i + 1) % N] - h; while(d > Math.PI) d -= 2 * Math.PI; while(d < -Math.PI) d += 2 * Math.PI; return d * 180 / Math.PI * COURBE; });
  const L = 14, lisse = brut.map((_, i) => { let s = 0; for(let k = -L; k <= L; k++) s += brut[(i + k + N) % N]; return s / (2 * L + 1); });   // on entre et on sort des virages en douceur
  // les bosses : des vagues qui se referment toutes seules
  const k1 = 3 + Math.floor(r() * 2), A = c.pente * N * SEG / (2 * Math.PI * k1) * .8, haut = i => A * (1 - Math.cos(2 * Math.PI * k1 * i / N)) / 2 * 1.6 + A * .3 * Math.sin(2 * Math.PI * (k1 * 2 + 1) * i / N) ** 2;
  for(let i = 0; i < N; i++){ const f = i / N, d = c.deco[Math.floor(f * c.deco.length * 3) % c.deco.length], tun = !!c.tunnel && f >= c.tunnel[0] && f < c.tunnel[1];
    S.push({ i, curve:Math.abs(lisse[i]) < .03 ? 0 : lisse[i], y1:haut(i), y2:haut(i + 1), deco:d, sprites:[], obs:[], tunnel:tun, p:pts[i] }); }
  // le décor sur les côtés
  S.forEach((s, i) => { if(s.tunnel) return; const d = DECO[s.deco];
    if(i % 9 === 0) s.sprites.push({ k:d[0], x:-1.75 - r() * .6 }); if(i % 9 === 4) s.sprites.push({ k:d[1], x:1.75 + r() * .6 });
    if(i % 23 === 11) s.sprites.push({ k:d[2], x:(r() < .5 ? -1 : 1) * (2.8 + r() * 1.4) }); });
  // les virages : début, fin, sens et force (pour les chevrons, le panneau et la petite carte)
  const virages = []; for(let i = 0; i < N; i++){ if(Math.abs(S[i].curve) > .5 && Math.abs(S[(i + N - 1) % N].curve) <= .5){ let j = i, m = 0; const sg = Math.sign(S[i].curve); while(j < i + N && S[j % N].curve * sg > .5){ m = Math.max(m, Math.abs(S[j % N].curve)); j++; } virages.push({ a:i, b:j, sens:sg, force:m }); } }
  virages.forEach(v => { for(let k = 0; k < (v.force > 2 ? 5 : 3); k++){ const s = S[(v.a - 10 + k * 7 + N) % N]; if(!s.tunnel) s.sprites.push({ k:v.sens > 0 ? 'chevronD' : 'chevronG', x:-v.sens * 1.5 }); } });   // à l'extérieur du virage, là où la voiture risque de sortir
  S[0].depart = S[1].depart = true;
  // les obstacles : jamais au départ, bien espacés, et au début du jeu seulement en ligne droite et près des bords
  const niv = CIRCUITS.indexOf(c) < 0 ? 0 : CIRCUITS.indexOf(c), doux = niv < 12, ecart = Math.round(100 - niv * 2.4), libres = [];
  for(let i = 90; i < N - 60; i++) if(!S[i].tunnel && Math.abs(S[i].curve) < (doux ? .3 : 1.6)) libres.push(i);
  const mis = [], part = o.obst === undefined ? 1 : o.obst;
  Object.entries(c.obs).forEach(([k, n]) => { for(let j = 0; j < n; j++){ let i = -1; for(let t = 0; t < 200 && i < 0; t++){ const q = libres[Math.floor(r() * libres.length)]; if(q !== undefined && mis.every(m => Math.abs(m.i - q) >= ecart)) i = q; } if(i < 0) continue;
    mis.push({ i, k, x:(r() < .5 ? -1 : 1) * (doux ? .45 + r() * .3 : .2 + r() * .5), w:k === 'flaque' || k === 'sable' ? .32 : k === 'huile' || k === 'glace' ? .24 : .11 }); } });
  mis.sort((a, b) => a.i - b.i).forEach((m, j) => { if(part < 1 && Math.floor((j + 1) * part) === Math.floor(j * part)) return; S[m.i].obs.push({ k:m.k, x:m.x, w:m.w }); });   // moins d'obstacles pour les petits
  if(c.chameau) S[Math.floor(N * .55)].chameau = true;
  return { S, L:N * SEG, pts, virages };
}
/** le prochain virage : dans combien de segments, de quel côté, et sa force (1 doux, 2 moyen, 3 serré) */
export function prochainVirage(R, d, loin = 150){ const N = R.S.length, i = ((Math.floor(d / SEG) % N) + N) % N; let b = null;
  for(const v of R.virages){ const dedans = (i >= v.a && i < v.b) || (i + N >= v.a && i + N < v.b), dist = dedans ? 0 : (v.a - i + N) % N; if(dist <= loin && (!b || dist < b.dist)) b = { dist, sens:v.sens, niveau:v.force > 3.4 ? 3 : v.force > 2.25 ? 2 : 1 }; }
  return b; }

// ---------- le niveau selon le pilote ----------
export function profil(nom){ const n = (nom || '').toLowerCase();
  if(n === 'amine') return { auto:true, rivaux:.8, herbe:.5, glisse:.5, aide:.6, pousse:.45, obst:.5 };      // 5 ans : tout est plus doux, la voiture se remet un peu au milieu
  if(n === 'salma') return { auto:true, rivaux:.88, herbe:.42, glisse:.7, aide:.25, pousse:.7, obst:.75 };
  return { auto:true, rivaux:.94, herbe:.34, glisse:.9, aide:0, pousse:1, obst:1 }; }

const NOMS = ['Si Hamadi', 'Tonton Mongi', 'Lella Zohra', 'Hédi le rapide', 'Bechir Turbo', 'Khalti Fatma'];
const COUL = ['bleu', 'jaune', 'vert', 'blanc', 'violet', 'orange'];

// ---------- une course ----------
export function course(c, o = {}){
  const P = o.profil || profil(o.nom), R = construit(c, P), niv = Math.max(0, CIRCUITS.indexOf(c)) / (NB - 1), vm = VMAX * (c.vit || 1);
  const rivaux = Array.from({ length:5 }, (_, i) => ({ id:i, n:NOMS[i], coul:COUL[i], d:-(i + 1) * 3 * SEG + 0, x:[-.5, .5, -.5, .5, 0][i], v:0,
    vmax:vm * P.rivaux * (.79 + .025 * i + niv * .17), voie:[-.5, .5, -.5, .5, 0][i], fini:null, ondule:i * 1.7 }));
  // je pars 6e : derrière les cinq autres
  const moi = { d:-6 * 3 * SEG, x:0, v:0, turbo:2, turboT:0, glisse:0, gx:0, bord:0, choc:0, fini:null };
  return { c, R, P, niv, vm, rivaux, moi, t:-3.2, tours:c.tours, fin:false, evts:[], auto:o.auto !== undefined ? o.auto : P.auto };
}
const seg = (R, d) => R.S[((Math.floor(d / SEG) % R.S.length) + R.S.length) % R.S.length];
export const tourDe = (C, d) => Math.max(1, Math.min(C.tours, Math.floor(d / C.R.L) + 1));
export const segDe = seg;

// un pas de la course ; k : { gauche, droite, accel, frein, turbo } (booléens)
export function pas(C, dt, k = {}){
  const M = C.moi, R = C.R, P = C.P, E = C.evts; E.length = 0;
  if(C.fin) return C;
  C.t += dt;
  if(C.t < 0){ M.turboT = 0; return C; }           // le décompte : 3, 2, 1, partez !
  // --- la voiture de la cavalière… du pilote ---
  const s = seg(R, M.d), vit = M.v / VMAX, VM = C.vm;
  if(k.turbo && !M.turboDown && M.turbo > 0 && M.turboT <= 0 && !M.fini){ M.turbo--; M.turboT = 2; E.push('turbo'); }
  M.turboDown = !!k.turbo;
  if(M.turboT > 0) M.turboT = Math.max(0, M.turboT - dt);
  const vmax = VM * (M.turboT > 0 ? 1.3 : 1);
  let acc = 0;
  if(M.fini) acc = -VMAX * .4;
  else if(k.frein) acc = -VMAX * 1.2;
  else if(C.auto || k.accel) acc = VMAX * (M.turboT > 0 ? .9 : .3 * (1.08 - M.v / VM * .8));   // monte progressivement : vite au début, plus doucement près du maximum
  else acc = -VMAX * .25;
  M.v = Math.max(0, M.v > vmax ? Math.max(vmax, M.v - VMAX * .3 * dt) : Math.min(vmax, M.v + acc * dt));
  // tourner, et la force qui pousse vers l'extérieur dans les virages
  const tourne = (k.gauche ? -1 : 0) + (k.droite ? 1 : 0);
  if(M.glisse > 0){ M.glisse -= dt; M.x += M.gx * dt * 1.6; }
  else M.x += tourne * dt * 3 * Math.min(1, .3 + vit);
  M.x -= s.curve * vit * vit * dt * .3 * (1 + C.niv * .9) * P.pousse;
  if(P.aide && !tourne && M.glisse <= 0) M.x -= M.x * dt * P.aide;        // les petits : la voiture revient doucement vers le milieu
  M.x = Math.max(-1.45, Math.min(1.45, M.x));   // le bas-côté : au-delà, les palmiers et les maisons
  // le bord et l'herbe ralentissent
  const hors = Math.abs(M.x) > 1;
  if(hors){ const lim = VMAX * P.herbe; if(M.v > lim){ M.v = Math.max(lim, M.v - VMAX * 1.6 * dt); } if(!M.bord){ M.bord = 1; E.push('herbe'); } } else M.bord = 0;
  // les obstacles
  const d0 = M.d; M.d += M.v * dt;
  for(let dd = Math.floor(d0 / SEG); dd <= Math.floor(M.d / SEG); dd++){ const sg = R.S[((dd % R.S.length) + R.S.length) % R.S.length];
    sg.obs.forEach(ob => { if(Math.abs(M.x - ob.x) > ob.w + .12 || M.v < 300) return; const cle = dd + ob.k; if(M.dernier === cle) return; M.dernier = cle;
      if(ob.k === 'huile' || ob.k === 'glace'){ M.glisse = 1.1 * P.glisse + .3; M.gx = (Math.random() < .5 ? -1 : 1) * (.7 + Math.random() * .5) * P.glisse; M.v *= 1 - .3 * P.glisse; E.push(ob.k); }
      else if(ob.k === 'flaque'){ M.v *= .8; M.glisse = .4; M.gx = (Math.random() - .5); E.push('flaque'); }
      else if(ob.k === 'sable'){ M.v *= .72; E.push('sable'); }
      else { M.v *= .5; M.x += (M.x > ob.x ? 1 : -1) * .15; E.push(ob.k === 'cone' ? 'cone' : 'choc'); } });
    if(sg.chameau && !M.chameauVu){ M.chameauVu = true; E.push('chameau'); } }
  // les adversaires : chacun sa vitesse et sa trajectoire ; un accrochage fait perdre de la vitesse
  C.rivaux.forEach(r => { const rs = seg(R, r.d);
    if(r.fini) r.v = Math.max(VMAX * .2, r.v - VMAX * .3 * dt);
    else { const ecart = (r.d - M.d) / SEG, attend = M.fini ? 1 : ecart > 50 ? .97 - (1 - C.niv) * .09 : 1;   // loin devant, ils lèvent un peu le pied (surtout au début du jeu)
      const cible = r.vmax * attend * (1 - Math.abs(rs.curve) * .025) * (rs.obs.some(o => o.k === 'sable') ? .85 : 1); r.v += Math.max(-VMAX * .5 * dt, Math.min(VMAX * .22 * dt, cible - r.v)); }
    r.x = r.voie + Math.sin(C.t * .6 + r.ondule) * .25;
    rs.obs.forEach(ob => { if(Math.abs(r.x - ob.x) < ob.w + .2) r.voie = Math.max(-.7, Math.min(.7, r.voie + (r.x > ob.x ? .02 : -.02))); });   // ils évitent les obstacles
    r.d += r.v * dt;
    if(!r.fini && r.d >= C.tours * R.L) r.fini = C.t;
    // contact avec moi
    const dz = r.d - M.d;
    if(dz > 0 && dz < SEG * .9 && Math.abs(r.x - M.x) < .5 && M.v > r.v && !M.fini){ M.v = r.v * .85; M.x += M.x > r.x ? .12 : -.12; if(!M.choc || C.t - M.choc > .8){ M.choc = C.t; E.push('accrochage'); } } });
  // les tours et l'arrivée : le départ (derrière la ligne) ne compte pas comme un tour
  const tour = tourDe(C, M.d); if(M.tour && tour > M.tour && M.d > 0) E.push(tour === C.tours ? 'dernier' : 'tour'); M.tour = tour;
  if(!M.fini && M.d >= C.tours * R.L){ M.fini = C.t; M.rang = rang(C); E.push('arrivee'); }
  if(M.fini && C.rivaux.every(r => r.fini) || M.fini && C.t - M.fini > 6) C.fin = true;
  return C;
}
// le rang : selon la distance (les arrivés d'abord, dans l'ordre d'arrivée)
export function rang(C){ const M = C.moi; if(M.fini && M.rang) return M.rang;
  return 1 + C.rivaux.filter(r => (r.fini != null && (M.fini == null || r.fini < M.fini)) || (r.fini == null && M.fini == null && r.d > M.d)).length; }
export const etoiles = r => r === 1 ? 3 : r <= 3 ? 2 : 1;
