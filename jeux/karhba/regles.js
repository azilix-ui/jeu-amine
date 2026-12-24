/* Karhba (كرهبة, « la voiture » en derja) — les règles de la course, sans dessin (testées en Node : docs/karhba/test-regles.mjs).
   Une course rétro façon borne d'arcade : la route est faite de segments (virages, bosses, tunnel), la voiture monte toute seule
   en vitesse (ou avec ⬆ si on le choisit), le bord de la route et l'herbe la ralentissent (les autres la doublent), les flaques
   d'huile la font glisser, les plots et les pierres la freinent. Deux turbos par course, 5 adversaires, on part 6e.
   Les 25 mondes, du plus facile au plus difficile, et les 15 de la Coupe des Aventuriers (Karhba 2) sont dans circuits.js.
   Le classement se fait sur la distance totale parcourue. */

export const SEG = 200;            // la longueur d'un segment
export const LARGEUR = 2000;       // la demi-largeur de la route (en unités du monde)
export const VMAX = 12000;         // la vitesse maximale (unités / s) : 12000 = 240 km/h à l'écran
export const KMH = v => Math.round(v / VMAX * 240);

import { CIRCUITS, CIRCUITS2, DECO } from './circuits.js';
import { construitRallye } from './parcours.js';
export { CIRCUITS, CIRCUITS2, DECO };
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
export const COURBE = 2.3;   // un degré de virage par segment = 2,3 de « courbe » à l'écran
/** les virages : début, fin, sens et force (pour les chevrons, le panneau et la petite carte) ; ferme : la piste est une boucle */
export function virages(S, ferme){ const N = S.length, V = []; for(let i = ferme ? 0 : 1; i < N; i++){ if(Math.abs(S[i].curve) > .5 && Math.abs(S[(i + N - 1) % N].curve) <= .5){ let j = i, m = 0; const sg = Math.sign(S[i].curve); while(j < (ferme ? i + N : N) && S[j % N].curve * sg > .5){ m = Math.max(m, Math.abs(S[j % N].curve)); j++; } V.push({ a:i, b:j, sens:sg, force:m }); } } return V; }
/** les panneaux rouges et blancs, à l'extérieur du virage : là où la voiture risque de sortir */
export function chevrons(S, V, ferme){ const N = S.length; V.forEach(v => { for(let k = 0; k < (v.force > 2 ? 5 : 3); k++){ const i = v.a - 10 + k * 7; if(!ferme && (i < 0 || i >= N)) continue; const s = S[(i + N) % N]; if(!s.tunnel) s.sprites.push({ k:v.sens > 0 ? 'chevronD' : 'chevronG', x:-v.sens * 1.5 }); } }); }
/** la difficulté d'un monde, de 0 à 24 : sa place dans le tour de Tunisie, ou son propre niveau (la Coupe des Aventuriers) */
const nivDe = c => c.niv !== undefined ? c.niv : Math.max(0, CIRCUITS.indexOf(c));
const BONUS = { fleche:.24, tremplin:.34, cadeau:.16 }, LARGE = { mouton:.15, poule:.12, pasteque:.12, tonneau:.15, nid:.2 };   // ce qui aide (près du milieu), et les nouveaux pièges
export function construit(c, o = {}){
  if(c.rallye) return construitRallye(c.seed, c.duree, o);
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
  const V = virages(S, true); chevrons(S, V, true);
  S[0].depart = S[1].depart = true;
  // les obstacles : jamais au départ, bien espacés, et au début du jeu seulement en ligne droite et près des bords
  const niv = nivDe(c), doux = niv < 12, ecart = Math.round(84 - niv * 2), libres = [];
  for(let i = 70; i < N - 45; i++) if(!S[i].tunnel && Math.abs(S[i].curve) < (doux ? .3 : 1.6)) libres.push(i);
  const mis = [], part = o.obst === undefined ? 1 : o.obst;
  Object.entries(c.obs).forEach(([k, n]) => { for(let j = 0; j < n; j++){ let i = -1; for(let t = 0; t < 200 && i < 0; t++){ const q = libres[Math.floor(r() * libres.length)]; if(q !== undefined && mis.every(m => Math.abs(m.i - q) >= ecart)) i = q; } if(i < 0) continue;
    mis.push({ i, k, x:(r() < .5 ? -1 : 1) * (doux ? .45 + r() * .3 : .2 + r() * .5), w:k === 'flaque' || k === 'sable' ? .32 : k === 'huile' || k === 'glace' ? .24 : BONUS[k] || LARGE[k] || .11 }); } });
  mis.forEach(m => { if(BONUS[m.k]) m.x *= .6; });
  mis.sort((a, b) => a.i - b.i).forEach((m, j) => { if(part < 1 && Math.floor((j + 1) * part) === Math.floor(j * part)) return; S[m.i].obs.push(m.k === 'mouton' || m.k === 'tonneau' ? { k:m.k, x:m.x, w:m.w, x0:m.x * .5 } : { k:m.k, x:m.x, w:m.w }); });   // moins d'obstacles pour les petits
  if(c.chameau) S[Math.floor(N * .55)].chameau = true;
  return { S, L:N * SEG, pts, virages:V };
}
/** le prochain virage : dans combien de segments, de quel côté, et sa force (1 doux, 2 moyen, 3 serré) */
export function prochainVirage(R, d, loin = 150){ const N = R.S.length, i = ((Math.floor(d / SEG) % N) + N) % N; let b = null;
  for(const v of R.virages){ if(R.ouvert && v.b < i) continue; if(R.ouvert && v.a > i + loin) break; const dedans = (i >= v.a && i < v.b) || (i + N >= v.a && i + N < v.b), dist = dedans ? 0 : (v.a - i + N) % N; if(dist <= loin && (!b || dist < b.dist)) b = { dist, sens:v.sens, niveau:v.force > 3.4 ? 3 : v.force > 2.25 ? 2 : 1 }; }
  return b; }

// ---------- le niveau selon le pilote ----------
/** niv : 0 (premier monde) à 1 (dernier) ; aidee : la « conduite aidée » (⚙️), la voiture se remet presque toute seule au milieu */
export function profil(nom, niv = 0, aidee = false){ const n = (nom || '').toLowerCase();
  if(n === 'amine' && aidee) return { auto:true, rivaux:.8, herbe:.5, glisse:.5, aide:.6, pousse:.45, obst:.5, fleche:1, rage:.2 };
  // 5 ans (23/12) : c'est lui qui conduit. S'il ne tourne pas, la voiture part doucement dans l'herbe ; une flèche lui montre le bon côté, et le coup de pouce disparaît au fil des mondes
  if(n === 'amine') return { auto:true, rivaux:.83, herbe:.4, glisse:.5, aide:Math.max(0, .05 - niv * .5), pousse:1.35 - niv * .65, tourne:.62, obst:.5, fleche:1, rage:.35 };
  if(n === 'salma') return { auto:true, rivaux:.88, herbe:.42, glisse:.7, aide:.25, pousse:.7, obst:.75, rage:.65 };
  return { auto:true, rivaux:.94, herbe:.34, glisse:.9, aide:0, pousse:1, obst:1, rage:1 }; }

const NOMS = ['Si Hamadi', 'Tonton Mongi', 'Lella Zohra', 'Hédi le rapide', 'Bechir Turbo', 'Khalti Fatma'];
const COUL = ['bleu', 'jaune', 'vert', 'blanc', 'violet', 'orange'];

// ---------- une course ----------
export function course(c, o = {}){
  const niv = nivDe(c) / (NB - 1), P = o.profil || profil(o.nom, c.rallye ? .35 : niv, o.aidee), R = construit(c, P), vm = VMAX * (c.vit || 1), A = Object.assign({ v:1, acc:1, vire:1, herbe:1, glisse:1 }, o.voiture);   // o.voiture : les qualités de la voiture choisie (Karhba 2 ; 1 = la voiture d'origine)
  if(c.rallye){ const D = R.depart * SEG, L = o.autres || Array.from({ length:5 }, (_, i) => ({ n:NOMS[i], coul:COUL[i], machine:true })), pl = o.place === undefined ? L.length : o.place, case1 = q => ({ d:D - (2 + (q >> 1) * 5) * SEG, x:q % 2 ? .45 : -.45 });
    const autres = L.map((a, i) => { const q = o.autres ? a.place : i, g = case1(q); return Object.assign({ id:i, v:0, fini:null, ondule:i * 1.7, voie:g.x, vmax:VMAX * P.rivaux * (.89 + .028 * i), dep:g.d }, g, a); }), m = case1(pl);
    return { c, R, P, A, niv:.35, vm:VMAX * A.v, rivaux:autres, moi:{ d:m.d, dep:m.d, x:m.x, v:0, turbo:2, turboT:0, glisse:0, gx:0, bord:0, choc:0, fini:null, fx:{} }, t:-3.2, tours:1, duree:c.duree, net:!!o.autres, fin:false, evts:[], auto:o.auto !== undefined ? o.auto : P.auto }; }
  const rivaux = Array.from({ length:5 }, (_, i) => ({ id:i, n:NOMS[i], coul:COUL[i], d:-(i + 1) * 3 * SEG + 0, x:[-.5, .5, -.5, .5, 0][i], v:0,
    vmax:vm * P.rivaux * (.79 + .025 * i + niv * .17) * (c.feroce ? 1 + .022 * P.rage : 1), voie:[-.5, .5, -.5, .5, 0][i], fini:null, ondule:i * 1.7 }));
  // je pars 6e : derrière les cinq autres
  const moi = { d:-6 * 3 * SEG, x:0, v:0, turbo:2, turboT:0, glisse:0, gx:0, bord:0, choc:0, fini:null };
  return { c, R, P, A, niv, vm:vm * A.v, rivaux, moi, t:-3.2, tours:c.tours, fin:false, evts:[], auto:o.auto !== undefined ? o.auto : P.auto };
}
const seg = (R, d) => R.S[((Math.floor(d / SEG) % R.S.length) + R.S.length) % R.S.length];
export const tourDe = (C, d) => Math.max(1, Math.min(C.tours, Math.floor(d / C.R.L) + 1));
export const segDe = seg;

/** le temps qu'il fait là où je suis : adhérence (1 = route sèche), pluie (0 à 1), nuit (0 à 1) */
const lisse01 = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
export function meteo(C){ const c = C.c; if(c.rallye){ const s = seg(C.R, C.moi.d); return { adh:s.adh * (1 - .3 * s.pluie), pluie:s.pluie, nuit:s.nuit }; }
  const f = Math.max(0, C.moi.d / (C.tours * C.R.L)), p = c.pluie ? Math.min(lisse01((f - c.pluie[0]) / .08), 1 - lisse01((f - c.pluie[1]) / .08)) : 0;
  return { adh:(c.adh || 1) * (1 - .3 * p), pluie:p, nuit:c.heure === 'nuit' ? 1 : c.coucher === 1 ? lisse01((f - .12) / .72) : c.coucher === -1 ? 1 - lisse01((f - .05) / .55) : 0 }; }
/** où est un obstacle maintenant (les moutons traversent) */
export const obX = (ob, t) => ob.k === 'mouton' ? ob.x0 + Math.sin(t * .9 + ob.x0 * 9) * .55 : ob.k === 'tonneau' ? ob.x0 + Math.sin(t * 1.5 + ob.x0 * 9) * .7 : ob.x;

/** pour les petits : de quel côté appuyer maintenant (-1 gauche, 1 droite, 0 rien) */
export function conseil(C){ const M = C.moi; if(!C.P.fleche || C.t < 0 || M.fini || M.air > 0) return 0; const c = seg(C.R, M.d + 5 * SEG).curve, lim = Math.abs(c) > .5 && c * M.x < 0 ? .22 : .5; return Math.abs(M.x) > lim ? (M.x > 0 ? -1 : 1) : 0; }

// un pas de la course ; k : { gauche, droite, accel, frein, turbo } (booléens)
export function pas(C, dt, k = {}){
  const M = C.moi, R = C.R, P = C.P, A = C.A, E = C.evts; E.length = 0;
  if(C.fin) return C;
  C.t += dt;
  if(C.t < 0){ M.turboT = 0; return C; }           // le décompte : 3, 2, 1, partez !
  // --- la voiture de la cavalière… du pilote ---
  const X = M.fx || {}; for(const q of ['fusee', 'geant', 'escargot', 'envers', 'boost']) if(X[q] > 0) X[q] = Math.max(0, X[q] - dt);
  if(M.air > 0) M.air = Math.max(0, M.air - dt);
  if(C.duree && !M.fini && C.t >= C.duree){ M.fini = C.t; M.rang = rang(C); E.push('temps'); }
  const Q = C.ciel = meteo(C), adh = 1 - (1 - Q.adh) * P.glisse * A.glisse;   // les petits glissent moins
  if(Q.pluie > .4 && !M.vuPluie){ M.vuPluie = 1; E.push('pluie'); } if(Q.pluie < .1) M.vuPluie = 0; if(Q.nuit > .5 && !M.vuNuit && C.c.heure !== 'nuit' && C.c.coucher !== -1){ M.vuNuit = 1; E.push('nuit'); } if(Q.nuit < .1) M.vuNuit = 0;
  const derriere = C.net ? Math.max(0, ...C.rivaux.map(r => r.d - M.d)) / SEG : 0;   // en ligne : ceux qui sont loin derrière ont un petit coup de pouce
  const s = seg(R, M.d), vit = M.v / VMAX, VM = C.vm * (X.fusee > 0 ? 1.5 : X.escargot > 0 ? .5 : X.boost > 0 ? 1.22 : 1) * (1 + Math.min(.1, derriere / 2500));
  if(k.turbo && !M.turboDown && M.turbo > 0 && M.turboT <= 0 && !M.fini){ M.turbo--; M.turboT = 2; E.push('turbo'); }
  M.turboDown = !!k.turbo;
  if(M.turboT > 0) M.turboT = Math.max(0, M.turboT - dt);
  const vmax = VM * (M.turboT > 0 ? 1.3 : 1);
  let acc = 0;
  if(M.fini) acc = -VMAX * .4;
  else if(k.frein) acc = -VMAX * 1.2 * adh;
  else if(C.auto || k.accel) acc = VMAX * A.acc * (M.turboT > 0 || X.fusee > 0 || X.boost > 0 ? .9 : .3 * (1.08 - M.v / VM * .8));   // monte progressivement : vite au début, plus doucement près du maximum
  else acc = -VMAX * .25;
  M.v = Math.max(0, M.v > vmax ? Math.max(vmax, M.v - VMAX * .3 * dt) : Math.min(vmax, M.v + acc * dt));
  // tourner, et la force qui pousse vers l'extérieur dans les virages
  const tourne = ((k.gauche ? -1 : 0) + (k.droite ? 1 : 0)) * (X.envers > 0 ? -1 : 1);
  if(M.glisse > 0){ M.glisse -= dt; M.x += M.gx * dt * 1.6; }
  else { const veut = tourne * 3 * A.vire * (P.tourne || 1) * Math.min(1, .3 + vit), k2 = adh > .97 ? 60 : 2.2 + (adh - .5) * 16;   // route glissante : la voiture met du temps à répondre, et continue sur sa lancée
    M.vx = (M.vx || 0) + (veut - (M.vx || 0)) * Math.min(1, dt * k2); M.x += M.vx * dt; M.derape = adh > .97 ? 0 : M.vx - veut; }
  M.x -= s.curve * vit * vit * dt * .3 * (1 + C.niv * .9) * P.pousse * (1 + (1 - adh) * .8) * (M.air > 0 ? 0 : 1);
  if(P.aide && !tourne && M.glisse <= 0) M.x -= M.x * dt * P.aide;        // les petits : la voiture revient doucement vers le milieu
  M.x = Math.max(-1.45, Math.min(1.45, M.x));   // le bas-côté : au-delà, les palmiers et les maisons
  // le bord et l'herbe ralentissent
  const hors = Math.abs(M.x) > 1 && !(M.air > 0) && !(X.fusee > 0);
  if(hors){ const lim = VMAX * P.herbe * A.herbe; if(M.v > lim){ M.v = Math.max(lim, M.v - VMAX * 1.6 * dt); } if(!M.bord){ M.bord = 1; E.push('herbe'); } } else M.bord = 0;
  // les obstacles
  const d0 = M.d; M.d += M.v * dt;
  for(let dd = Math.floor(d0 / SEG); dd <= Math.floor(M.d / SEG); dd++){ const sg = R.S[((dd % R.S.length) + R.S.length) % R.S.length];
    sg.obs.forEach((ob, io) => { const ox = obX(ob, C.t), gros = X.geant > 0 ? 1 : 0; if(M.air > 0 || Math.abs(M.x - ox) > ob.w + .12 + gros * .12 || M.v < 300 || M.fini && C.duree) return; const cle = dd + ob.k + (C.c.rallye ? io : ''); if(M.dernier === cle || M.pris && M.pris.has(cle)) return; M.dernier = cle;
      // le rallye : cadeaux, tremplins, flèches
      if(ob.k === 'cadeau'){ (M.pris = M.pris || new Set()).add(cle); ob.pris = C.t; E.push('cadeau'); return; }
      if(ob.k === 'tremplin'){ M.air = 1.05; M.v = Math.max(M.v, C.vm * .75); E.push('tremplin'); return; }
      if(ob.k === 'fleche'){ X.boost = 1.3; E.push('fleche'); return; }
      if(ob.k === 'poule'){ ob.pris = C.t; (M.pris = M.pris || new Set()).add(cle); E.push('poule'); return; }
      if(X.fusee > 0 || gros){ ob.pris = C.t; E.push('ecrase'); return; }
      if(X.bulle){ X.bulle = 0; E.push('pop'); return; }
      if(ob.k === 'huile' || ob.k === 'glace'){ M.glisse = 1.1 * P.glisse + .3; M.gx = (Math.random() < .5 ? -1 : 1) * (.7 + Math.random() * .5) * P.glisse; M.v *= 1 - .3 * P.glisse; E.push(ob.k); }
      else if(ob.k === 'flaque'){ M.v *= .8; M.glisse = .4; M.gx = (Math.random() - .5); E.push('flaque'); }
      else if(ob.k === 'sable'){ M.v *= .72; E.push('sable'); }
      else if(ob.k === 'nid'){ M.v *= .74; M.pv = (Math.random() < .5 ? -1 : 1) * .7; E.push('nid'); }
      else if(ob.k === 'tonneau'){ M.v *= .62; ob.pris = C.t; E.push('tonneau'); }
      else if(ob.k === 'pasteque' || ob.k === 'mouton'){ M.v *= .68; if(ob.k === 'pasteque') ob.pris = C.t; E.push(ob.k); }
      else { M.v *= .5; M.x += (M.x > ox ? 1 : -1) * .15; E.push(ob.k === 'cone' ? 'cone' : 'choc'); } });
    if(sg.chameau && !M.chameauVu){ M.chameauVu = true; E.push('chameau'); } }
  if(C.c.feroce && !C.duree) attaque(C, dt);
  // les adversaires : chacun sa vitesse et sa trajectoire ; un accrochage fait perdre de la vitesse
  C.rivaux.forEach(r => { if(r.net){ contact(C, r, true); return; } const rs = seg(R, r.d), Y = r.fx || {}; for(const q in Y) if(Y[q] > 0) Y[q] = Math.max(0, Y[q] - dt); if(r.air > 0) r.air = Math.max(0, r.air - dt);
    if(C.duree && C.t >= C.duree && !r.fini) r.fini = C.t;
    if(r.fini) r.v = Math.max(VMAX * .2, r.v - VMAX * .3 * dt);
    else { const ecart = (r.d - M.d) / SEG, attend = M.fini ? 1 : ecart > 50 ? .97 - (1 - C.niv) * .09 : 1;   // loin devant, ils lèvent un peu le pied (surtout au début du jeu)
      const cible = colere(C, r, dt) * r.vmax * attend * (Y.escargot > 0 ? .5 : Y.fusee > 0 ? 1.4 : 1) * (1 - Math.abs(rs.curve) * .025) * (1 - (1 - Q.adh) * .16) * (rs.obs.some(o => o.k === 'sable') ? .85 : 1); r.v += Math.max(-VMAX * .5 * dt, Math.min(VMAX * (r.rage > 0 ? .6 : .22) * dt, cible - r.v)); }
    r.calme = r.calme === undefined ? 1 : Math.max(0, Math.min(1, r.calme + (r.rage > 0 ? -3 : 1) * dt)); r.x = r.voie + Math.sin(C.t * .6 + r.ondule) * .25 * r.calme;
    rs.obs.forEach(ob => { if(ob.k !== 'cadeau' && ob.k !== 'fleche' && Math.abs(r.x - obX(ob, C.t)) < ob.w + .2) r.voie = Math.max(-.7, Math.min(.7, r.voie + (r.x > ob.x ? .02 : -.02))); });   // ils évitent les obstacles
    r.d += r.v * dt;
    if(!C.duree && !r.fini && r.d >= C.tours * R.L) r.fini = C.t;
    contact(C, r, !!C.duree || r.rage > 0 || C.t < r.paix); });
  // les tours et l'arrivée : le départ (derrière la ligne) ne compte pas comme un tour
  if(C.duree){ if(M.fini && C.t - M.fini > 2.5) C.fin = true; return C; }
  const tour = tourDe(C, M.d); if(M.tour && tour > M.tour && M.d > 0){ E.push(tour === C.tours ? 'dernier' : 'tour'); for(const q of R.S) for(const o of q.obs) delete o.pris; }   // à chaque tour, les cadeaux et les poules reviennent
  M.tour = tour;
  if(!M.fini && M.d >= C.tours * R.L){ M.fini = C.t; M.rang = rang(C); E.push('arrivee'); }
  if(M.fini && C.rivaux.every(r => r.fini) || M.fini && C.t - M.fini > 6) C.fin = true;
  return C;
}
/* ---------- la Coupe des Aventuriers : les adversaires féroces (24/12) ----------
   De temps en temps, un adversaire proche se met en colère (annoncé au moins 0,8 s avant de toucher) : il fonce, se met à côté de moi et me pousse vers le bord. La bulle et la voiture géante protègent, un saut ou un turbo permettent de lui échapper.
   P.rage règle la force et la fréquence selon l'enfant (Amine : rare et doux). */
function attaque(C, dt){ const M = C.moi, g = C.P.rage || 0, pause = () => C.t + (14 - 4 * C.niv) / Math.sqrt(g) + Math.random() * 4; if(M.pv){ M.x += M.pv * dt; M.pv *= Math.exp(-4 * dt); if(Math.abs(M.pv) < .02) M.pv = 0; }
  if(!g || M.fini) return; if(C.prochain === undefined) C.prochain = 5 + 5 / Math.sqrt(g);
  const a = C.enColere; if(a){ const dz = (a.d - M.d) / SEG; a.rage -= dt; if(a.rage <= 0 || a.fini || Math.abs(dz) > 60){ a.rage = 0; C.enColere = null; C.prochain = pause(); return; }
    if(a.rage < 4.7 && Math.abs(dz) < 1.1 && Math.abs(a.x - M.x) < .46 && !(M.air > 0)){ const s = M.x >= a.x ? 1 : -1, X = M.fx || {}; a.rage = 0; a.paix = C.t + 1.6; C.enColere = null; C.prochain = pause(); M.choc = C.t;
      if(X.geant > 0 || X.bulle){ a.voie = Math.max(-1.1, Math.min(1.1, a.voie - s * .6)); a.v *= .7; X.bulle = 0; C.evts.push('repousse'); return; }
      M.pv = s * 2 * g * (.75 + .4 * C.niv); M.v *= 1 - .06 * g; a.voie = Math.max(-.7, Math.min(.7, a.voie - s * .15)); C.evts.push('pousse'); } return; }
  if(C.t < C.prochain) return; const L = C.rivaux.filter(r => !r.fini && r.d - M.d > -50 * SEG && r.d - M.d < 14 * SEG).sort((p, q) => Math.abs(p.d - M.d) - Math.abs(q.d - M.d)); if(!L.length || M.v < 2000){ C.prochain = C.t + 1.5; return; }
  const r = C.enColere = L[0]; r.rage = 5.5; C.qui = r.n; C.evts.push('attaque'); }
/** ce que fait un adversaire : sa vitesse est multipliée par ce nombre, et en colère il vient vers moi */
function colere(C, r, dt){ if(!C.c.feroce || C.duree) return 1; const M = C.moi, dz = (r.d - M.d) / SEG, g = C.P.rage || 0; if(!(r.rage > 0)) return dz < -22 && Math.sin(C.t * .4 + r.ondule * 2) > .1 ? 1 + .13 * g : 1;   // loin derrière : des coups d'accélérateur
  const vers = (x, k) => { const e = x - r.voie; r.voie = Math.max(-.95, Math.min(.95, r.voie + Math.sign(e) * Math.min(Math.abs(e), k * dt))); }, k = dz < -1.3 ? Math.max(1, M.v * 1.16 / r.vmax) : dz > 1.3 ? M.v * .9 / r.vmax : M.v * (dz > 0 ? .985 : 1.02) / r.vmax;
  if(dz < -1.3) vers(M.x + (M.x > 0 ? -.55 : .55), 1.3); else vers(M.x, .55 + .75 * g); return Math.max(.5, Math.min(1.45, k)); }
/** un accrochage ; doux = dans le rallye, on se pousse seulement un peu sur le côté */
function contact(C, r, doux){ const M = C.moi, dz = r.d - M.d; if(M.fini || M.air > 0 || Math.abs(r.x - M.x) >= .42) return;
  if(doux){ if(Math.abs(dz) < SEG * .7){ M.x += M.x > r.x ? .03 : -.03; if(!M.choc || C.t - M.choc > .8){ M.choc = C.t; C.evts.push('accrochage'); } } return; }
  if(dz > 0 && dz < SEG * .9 && M.v > r.v){ M.v = r.v * .85; M.x += M.x > r.x ? .12 : -.12; if(!M.choc || C.t - M.choc > .8){ M.choc = C.t; C.evts.push('accrochage'); } } }
// le rang : selon la distance (les arrivés d'abord, dans l'ordre d'arrivée)
export function rang(C){ const M = C.moi; if(M.fini && M.rang) return M.rang; if(C.duree) return 1 + C.rivaux.filter(r => !r.parti && r.d - r.dep > M.d - M.dep).length;
  return 1 + C.rivaux.filter(r => (r.fini != null && (M.fini == null || r.fini < M.fini)) || (r.fini == null && M.fini == null && r.d > M.d)).length; }
export const etoiles = r => r === 1 ? 3 : r <= 3 ? 2 : 1;
