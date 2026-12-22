/* Karhba (كرهبة, « la voiture » en derja) — les règles de la course, sans dessin (testées en Node : docs/karhba/test-regles.mjs).
   Une course rétro façon borne d'arcade : la route est faite de segments (virages, bosses, tunnel), la voiture monte toute seule
   en vitesse (ou avec ⬆ si on le choisit), le bord de la route et l'herbe la ralentissent (les autres la doublent), les flaques
   d'huile la font glisser, les plots et les pierres la freinent. Deux turbos par course. 3 tours, 5 adversaires, on part 6e.
   Le classement se fait sur la distance totale parcourue. */

export const SEG = 200;            // la longueur d'un segment
export const LARGEUR = 2000;       // la demi-largeur de la route (en unités du monde)
export const VMAX = 12000;         // la vitesse maximale (unités / s) : 12000 = 240 km/h à l'écran
export const KMH = v => Math.round(v / VMAX * 240);

// ---------- les circuits ----------
// une section : [entrée, tenue, sortie, virage (-6..6), bosse (en segments de hauteur), décor, extra]
export const CIRCUITS = [
  { id:'corniche', n:'La Corniche de Sidi Bou Saïd', ar:'كورنيش سيدي بوسعيد', ic:'🌅', heure:'soir', tours:3, niv:0,
    d:'La route au bord de la mer au coucher du soleil : la ligne droite des palmiers, deux virages en S, le tunnel aux néons, l\'épingle et la marina.',
    sections:[[10, 60, 10, 0, 0, 'palmiers'], [20, 30, 20, 3, 10, 'maisons'], [20, 30, 20, -3, -10, 'maisons'], [15, 40, 15, 0, 0, 'tunnel'], [20, 40, 20, 5, 0, 'epingle'], [10, 50, 10, 0, 6, 'marina'], [20, 30, 20, -2, -6, 'palmiers'], [10, 40, 10, 0, 0, 'palmiers']],
    obstacles:{ huile:7, cone:4 } },
  { id:'sahara', n:'Le Rallye des dunes de Douz', ar:'رالي كثبان دوز', ic:'🐪', heure:'midi', tours:3, niv:1,
    d:'Une piste dans le Sahara : des bosses dans les dunes, des virages autour des palmiers de l\'oasis, du sable qui freine… et un chameau qui traverse !',
    sections:[[10, 40, 10, 0, 0, 'dunes'], [20, 30, 20, 4, 18, 'dunes'], [20, 30, 20, -4, -18, 'oasis'], [15, 30, 15, 2, 12, 'dunes'], [15, 30, 15, -5, -12, 'dunes'], [10, 50, 10, 0, 0, 'oasis'], [20, 25, 20, 3, 0, 'dunes']],
    obstacles:{ huile:3, sable:7, pierre:4 } },
  { id:'djerba', n:'La Nuit de Djerba', ar:'ليلة جربة', ic:'🌙', heure:'nuit', tours:3, niv:2,
    d:'La course de nuit sur l\'île : les lampadaires, les menzels blancs, la chaussée romaine au-dessus de la mer, des virages serrés.',
    sections:[[10, 40, 10, 0, 0, 'menzels'], [15, 25, 15, 5, 0, 'oliviers'], [15, 25, 15, -5, 0, 'oliviers'], [20, 60, 20, 0, 4, 'chaussee'], [15, 20, 15, 6, -4, 'menzels'], [15, 20, 15, -6, 0, 'menzels'], [10, 30, 10, 2, 0, 'oliviers'], [10, 40, 10, 0, 0, 'menzels']],
    obstacles:{ huile:5, cone:5, flaque:4 } }
];

// un petit hasard qui donne toujours la même suite (pour que le circuit soit toujours le même)
export function rng(seed){ let a = 0; for(const c of String(seed)) a = (a * 31 + c.charCodeAt(0)) | 0; a = a || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const ease = (a, b, p) => a + (b - a) * ((-Math.cos(p * Math.PI) / 2) + .5);

// la route : la liste des segments, avec le décor sur les côtés et les obstacles sur la route
export function construit(c){
  const S = [], r = rng(c.id); let y = 0;
  const ajoute = (curve, y1, deco) => { const n = S.length; S.push({ i:n, curve, y1:y, y2:y1, deco, sprites:[], obs:[], tunnel:deco === 'tunnel' }); y = y1; };
  const K = c.long || 4;   // chaque section est allongée (un tour dure à peu près une minute)
  for(const [en0, ti0, so0, cv, h, deco] of c.sections){ const en = en0 * K, ti = ti0 * K, so = so0 * K, y0 = y, yF = y0 + h * SEG * (K / 2), tot = en + ti + so;
    for(let i = 0; i < en; i++) ajoute(ease(0, cv, i / en), ease(y0, yF, i / tot), deco);
    for(let i = 0; i < ti; i++) ajoute(cv, ease(y0, yF, (en + i) / tot), deco);
    for(let i = 0; i < so; i++) ajoute(ease(cv, 0, i / so), ease(y0, yF, (en + ti + i) / tot), deco); }
  // on referme la boucle en douceur (la hauteur revient à 0)
  const fin = S.length, yb = y; for(let i = 0; i < 40; i++) ajoute(0, ease(yb, 0, i / 40), c.sections[0][5]);
  S.forEach((s, i) => { s.y1 = i ? S[i - 1].y2 : 0; });
  // le décor sur les côtés
  S.forEach((s, i) => { if(s.tunnel) return; const d = s.deco;
    if(i % 8 === 0) s.sprites.push({ k:DECO[d][0], x:-1.75 - r() * .6 }); if(i % 8 === 4) s.sprites.push({ k:DECO[d][1] || DECO[d][0], x:1.75 + r() * .6 });
    if(i % 23 === 11) s.sprites.push({ k:DECO[d][2] || DECO[d][0], x:(r() < .5 ? -1 : 1) * (2.4 + r() * 1.2) }); });
  // les chevrons avant les virages, du côté où ça tourne
  for(let i = 8; i < S.length; i++){ const v = S[i].curve; if(Math.abs(v) > 2 && Math.abs(S[i - 8].curve) < .5) for(let k = 0; k < 4; k++){ const s = S[i - 8 + k * 2]; if(!s.tunnel) s.sprites.push({ k:v > 0 ? 'chevronD' : 'chevronG', x:v > 0 ? 1.6 : -1.6 }); } }
  // la ligne de départ
  S[0].depart = S[1].depart = true;
  // les obstacles : jamais au départ, ni deux trop près ; toujours un passage libre à côté
  const libres = []; for(let i = 40; i < S.length - 20; i++) libres.push(i);
  Object.entries(c.obstacles).forEach(([k, n0]) => { const n = n0 * 2; for(let j = 0; j < n; j++){ let tries = 0, i;
    do { i = libres[Math.floor(r() * libres.length)]; tries++; } while(tries < 50 && S.slice(Math.max(0, i - 12), i + 12).some(s => s.obs.length));
    S[i].obs.push({ k, x:(r() < .5 ? -1 : 1) * (.25 + r() * .45), w:k === 'flaque' || k === 'sable' ? .38 : k === 'huile' ? .3 : .14 }); } });
  if(c.id === 'sahara') S[Math.floor(S.length * .55)].chameau = true;   // le chameau qui traverse
  return { S, L:S.length * SEG, fin };
}
export const DECO = { palmiers:['palmier', 'palmier', 'panneau'], maisons:['maison', 'palmier', 'maison'], tunnel:['neon'], epingle:['palmier', 'rocher', 'panneau'], marina:['bateau', 'lampadaire', 'bateau'],
  dunes:['dune', 'cactus', 'dune'], oasis:['palmier', 'palmier', 'dune'], menzels:['menzel', 'lampadaire', 'menzel'], oliviers:['olivier', 'lampadaire', 'olivier'], chaussee:['borne', 'lampadaire', 'borne'] };

// ---------- le niveau selon le pilote ----------
export function profil(nom){ const n = (nom || '').toLowerCase();
  if(n === 'amine') return { auto:true, rivaux:.72, herbe:.45, glisse:.6, aide:.5 };      // 5 ans : tout est plus doux, la voiture se remet un peu au milieu
  if(n === 'salma') return { auto:true, rivaux:.82, herbe:.38, glisse:.8, aide:.2 };
  return { auto:true, rivaux:.92, herbe:.3, glisse:1, aide:0 }; }

const NOMS = ['Si Hamadi', 'Tonton Mongi', 'Lella Zohra', 'Hédi le rapide', 'Bechir Turbo', 'Khalti Fatma'];
const COUL = ['bleu', 'jaune', 'vert', 'blanc', 'violet', 'orange'];

// ---------- une course ----------
export function course(c, o = {}){
  const R = construit(c), P = o.profil || profil(o.nom);
  const rivaux = Array.from({ length:5 }, (_, i) => ({ id:i, n:NOMS[i], coul:COUL[i], d:-(i + 1) * 3 * SEG + 0, x:[-.5, .5, -.5, .5, 0][i], v:0,
    vmax:VMAX * P.rivaux * (.86 + .03 * i + (c.niv || 0) * .03) * (o.difficulte || 1), voie:[-.5, .5, -.5, .5, 0][i], fini:null, ondule:i * 1.7 }));
  // je pars 6e : derrière les cinq autres
  const moi = { d:-6 * 3 * SEG, x:0, v:0, turbo:2, turboT:0, glisse:0, gx:0, bord:0, choc:0, fini:null };
  return { c, R, P, rivaux, moi, t:-3.2, tours:c.tours, fin:false, evts:[], auto:o.auto !== undefined ? o.auto : P.auto };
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
  const s = seg(R, M.d), vit = M.v / VMAX;
  if(k.turbo && !M.turboDown && M.turbo > 0 && M.turboT <= 0 && !M.fini){ M.turbo--; M.turboT = 2; E.push('turbo'); }
  M.turboDown = !!k.turbo;
  if(M.turboT > 0) M.turboT = Math.max(0, M.turboT - dt);
  const vmax = VMAX * (M.turboT > 0 ? 1.3 : 1);
  let acc = 0;
  if(M.fini) acc = -VMAX * .4;
  else if(k.frein) acc = -VMAX * 1.2;
  else if(C.auto || k.accel) acc = VMAX * (M.turboT > 0 ? .9 : .32 * (1.05 - vit * .7));   // monte progressivement : vite au début, plus doucement près du maximum
  else acc = -VMAX * .25;
  M.v = Math.max(0, Math.min(vmax, M.v + acc * dt));
  // tourner, et la force qui pousse vers l'extérieur dans les virages
  const tourne = (k.gauche ? -1 : 0) + (k.droite ? 1 : 0);
  if(M.glisse > 0){ M.glisse -= dt; M.x += M.gx * dt * 1.6; }
  else M.x += tourne * dt * 3 * Math.min(1, .3 + vit);
  M.x -= s.curve * vit * vit * dt * .3 * (.4 + .6 * P.glisse);
  if(P.aide && !tourne && M.glisse <= 0) M.x -= M.x * dt * P.aide;        // les petits : la voiture revient doucement vers le milieu
  M.x = Math.max(-1.45, Math.min(1.45, M.x));   // le bas-côté : au-delà, les palmiers et les maisons
  // le bord et l'herbe ralentissent
  const hors = Math.abs(M.x) > 1;
  if(hors){ const lim = VMAX * P.herbe; if(M.v > lim){ M.v = Math.max(lim, M.v - VMAX * 1.6 * dt); } if(!M.bord){ M.bord = 1; E.push('herbe'); } } else M.bord = 0;
  // les obstacles
  const d0 = M.d; M.d += M.v * dt;
  for(let dd = Math.floor(d0 / SEG); dd <= Math.floor(M.d / SEG); dd++){ const sg = R.S[((dd % R.S.length) + R.S.length) % R.S.length];
    sg.obs.forEach(ob => { if(Math.abs(M.x - ob.x) > ob.w + .12 || M.v < 300) return; const cle = dd + ob.k; if(M.dernier === cle) return; M.dernier = cle;
      if(ob.k === 'huile'){ M.glisse = 1.1 * P.glisse + .3; M.gx = (Math.random() < .5 ? -1 : 1) * (.7 + Math.random() * .5) * P.glisse; M.v *= 1 - .3 * P.glisse; E.push('huile'); }
      else if(ob.k === 'flaque'){ M.v *= .8; M.glisse = .4; M.gx = (Math.random() - .5); E.push('flaque'); }
      else if(ob.k === 'sable'){ M.v *= .72; E.push('sable'); }
      else { M.v *= .5; M.x += (M.x > ob.x ? 1 : -1) * .15; E.push(ob.k === 'cone' ? 'cone' : 'choc'); } });
    if(sg.chameau && !M.chameauVu){ M.chameauVu = true; E.push('chameau'); } }
  // les adversaires : chacun sa vitesse et sa trajectoire ; un accrochage fait perdre de la vitesse
  C.rivaux.forEach(r => { const rs = seg(R, r.d);
    if(r.fini) r.v = Math.max(VMAX * .2, r.v - VMAX * .3 * dt);
    else { const cible = r.vmax * (1 - Math.abs(rs.curve) * .025) * (rs.obs.some(o => o.k === 'sable') ? .85 : 1); r.v += Math.max(-VMAX * .5 * dt, Math.min(VMAX * .22 * dt, cible - r.v)); }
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
