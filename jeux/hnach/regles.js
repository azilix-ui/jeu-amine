/* Hnach (حنش, « le serpent » en tunisien) : les règles, sans dessin (importable en Node : docs/hnach/test-regles.mjs).
   D'après le cahier des charges du papa « Neon Serpents » (genre Slither.io, 04/12), en jeu original et tunisien pour les enfants.
   - Arène ronde ; le serpent avance toujours, tourne vers où l'on vise (vitesse de rotation limitée, plus lente quand il est gros).
   - Le corps suit le chemin de la tête : on le mesure le long du chemin (distance curviligne), un point tous les 8.
   - Toucher le corps d'un autre : on tombe ; deux têtes qui se cognent : les deux tombent (sauf réglage « doux »).
     Son propre corps ne fait rien. Le bord de l'arène (ou la tempête) fait tomber.
   - Un serpent tombé laisse 80 % de sa masse en perles. Le boost va plus vite et laisse des perles derrière.
   - Modes : classique, rigolo (les bonus), tempete (l'arène rétrécit, le dernier en vie gagne), equipes (2 équipes).
   Pas fixe de 1/60 s (à 260 la tête avance de 4,3 : moins que la moitié du plus petit rayon, donc pas de traversée). */

export const CFG = {
  pas:1 / 60, masse0:20, masseMin:20, vitesse:160, boost:260, coutBoost:5, ecart:8, captation:10,
  restitution:.8, maxPerles:2600, densite:1 / 2600, rayonArene:2600, grille:128,
};
export const MODES = {
  classique:{ R:2600, bots:18, renait:false },
  rigolo:{ R:2300, bots:14, renait:true, duree:240, bonus:true },
  tempete:{ R:2000, bots:13, renait:false, duree:300, zone:{ debut:40, duree:150, min:320 } },
  equipes:{ R:2300, bots:11, renait:true, duree:240, equipes:true },
};
// les bonus du mode rigolo (d : durée ; i : immédiat)
export const BONUS = {
  aimant:{ d:8, n:'L\'aimant', e:'🧲' }, bouclier:{ d:6, n:'Le bouclier', e:'🛡️' }, the:{ d:5, n:'Le thé à la menthe', e:'🍵' },
  harissa:{ d:5, n:'La harissa', e:'🌶️' }, pasteque:{ i:true, n:'La pastèque', e:'🍉' }, ballon:{ d:4, n:'Le ballon', e:'🎈' },
  bonbons:{ i:true, n:'Les bonbons', e:'🍬' }, escargot:{ d:6, n:'L\'escargot', e:'🐌' }, feux:{ d:6, n:'Le feu d\'artifice', e:'🎆' },
  chameau:{ d:8, n:'Le chameau glouton', e:'🐪' },
};
export const SORTES = Object.keys(BONUS);

// hasard reproductible (même graine = même partie)
export function hasard(graine){ let s = graine >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// les formules du cahier des charges
export const score = m => Math.floor(m * 10);
export const longueurCible = m => 80 + 4 * m;
export const rayon = m => Math.min(36, 7 + 1.4 * Math.sqrt(Math.max(0, m)));
export const rotation = m => Math.max(1.8, 4.5 / (1 + m / 300));
export const angleDiff = (cible, a) => Math.atan2(Math.sin(cible - a), Math.cos(cible - a));

export function nouveauMonde(o = {}){
  const M = MODES[o.mode] || MODES.classique, R = o.R || M.R;
  const W = { t:0, tick:0, mode:o.mode || 'classique', R, R0:R, rnd:hasard(o.graine || 1), serpents:[], perles:new Map(), idP:0, gP:new Map(), gC:new Map(),
    events:[], bonus:[], idB:0, prochainBonus:3, doux:!!o.doux, fini:false, gagnant:null, score:[0, 0], zone:M.zone || null, duree:o.duree ?? M.duree ?? 0, avert:false };
  const cible = Math.min(CFG.maxPerles, Math.round(Math.PI * R * R * CFG.densite));
  for(let i = 0; i < cible; i++) perleAuHasard(W);
  return W;
}
const cle = (x, y) => (Math.floor(x / CFG.grille) + 512) * 4096 + Math.floor(y / CFG.grille) + 512;

/* ---------- les perles ---------- */
export function ajoutePerle(W, x, y, v, c, sorte){
  if(W.perles.size >= CFG.maxPerles + 600) return null;
  const d = Math.hypot(x, y), lim = W.R - 20; if(d > lim){ x *= lim / d; y *= lim / d; }
  const p = { id:++W.idP, x, y, v, c:c ?? Math.floor(W.rnd() * 8), ph:W.rnd() * 6.28, s:sorte || 0, ne:W.t }, k = cle(x, y);
  let l = W.gP.get(k); if(!l) W.gP.set(k, l = new Set()); l.add(p); p.k = k; W.perles.set(p.id, p); return p;
}
// en ligne : une perle reçue de la tablette qui fait le monde (même identifiant partout)
export function posePerle(W, id, x, y, v, c, sorte){
  if(W.perles.has(id)) return W.perles.get(id); const p = { id, x, y, v, c, ph:(id * 1.7) % 6.28, s:sorte || 0, ne:W.t }, k = cle(x, y);
  let l = W.gP.get(k); if(!l) W.gP.set(k, l = new Set()); l.add(p); p.k = k; W.perles.set(id, p); if(id > W.idP) W.idP = id; return p;
}
export function retirePerle(W, p){ W.perles.delete(p.id); const l = W.gP.get(p.k); if(l){ l.delete(p); if(!l.size) W.gP.delete(p.k); } }
function bougePerle(W, p, x, y){ const k = cle(x, y); p.x = x; p.y = y; if(k !== p.k){ const l = W.gP.get(p.k); if(l){ l.delete(p); if(!l.size) W.gP.delete(p.k); } let m = W.gP.get(k); if(!m) W.gP.set(k, m = new Set()); m.add(p); p.k = k; } }
function perleAuHasard(W){ const a = W.rnd() * 6.2832, r = Math.sqrt(W.rnd()) * (W.R - 40); return ajoutePerle(W, Math.cos(a) * r, Math.sin(a) * r, 1); }
export function perlesProches(W, x, y, rr, cb){
  const g = CFG.grille, n = Math.ceil(rr / g), cx = Math.floor(x / g) + 512, cy = Math.floor(y / g) + 512;
  for(let i = cx - n; i <= cx + n; i++) for(let j = cy - n; j <= cy + n; j++){ const l = W.gP.get(i * 4096 + j); if(l) for(const p of l) if(cb(p) === false) return; }
}

/* ---------- les serpents ---------- */
export function ajouteSerpent(W, o = {}){
  const pl = o.x != null ? o : placeSure(W);
  const s = { id:o.id ?? W.serpents.length, nom:o.nom || 'Hnach', bot:!!o.bot, niveau:o.niveau || 'normal', eq:o.eq ?? -1, skin:o.skin || null,
    x:pl.x, y:pl.y, a:pl.a, vise:pl.a, masse:o.masse || CFG.masse0, boost:false, veutBoost:false, vivant:true, chemin:[], L:0, corps:[],
    kills:0, mange:0, bonusPris:0, meilleur:o.masse || CFG.masse0, nes:W.t, frac:0, effet:null, effetFin:0, px:pl.x, py:pl.y, invinc:o.invinc ?? 1.5 };
  departDroit(s); W.serpents.push(s); return s;
}
// une trajectoire de départ droite, de la longueur voulue
export function departDroit(s){
  const L = longueurCible(s.masse); s.chemin = [];
  for(let d = 0; d <= L + 32; d += 4) s.chemin.push({ x:s.x - Math.cos(s.a) * d, y:s.y - Math.sin(s.a) * d });
  s.L = L; echantillonne(s);
}
// une place sûre (cahier : jusqu'à 50 essais dans les 85 % du milieu, à 250 au moins des autres corps)
export function placeSure(W, ecart = 250){
  let best = null, bd = -1;
  for(let k = 0; k < 50; k++){
    const a = W.rnd() * 6.2832, r = Math.sqrt(W.rnd()) * W.R * .85 * (W.zone ? Math.min(1, W.R / W.R0) : 1), x = Math.cos(a) * r, y = Math.sin(a) * r;
    let d = 1e9; for(const s of W.serpents) if(s.vivant) for(let j = 0; j < s.corps.length; j += 6) d = Math.min(d, Math.hypot(s.corps[j] - x, s.corps[j + 1] - y));
    if(d > bd){ bd = d; best = { x, y, a:Math.atan2(-y, -x) + (W.rnd() - .5) }; } if(d >= ecart + 200) break;
  }
  // la queue doit rester dans l'arène : on tourne vers le milieu
  return best;
}
export function renait(W, s){
  const pl = placeSure(W); Object.assign(s, { x:pl.x, y:pl.y, px:pl.x, py:pl.y, a:pl.a, vise:pl.a, masse:CFG.masse0, vivant:true, boost:false, nes:W.t, frac:0, effet:null, invinc:1.5, mortT:null });
  departDroit(s); W.events.push({ k:'nait', s });
}

// le corps : un point tous les 8 le long du chemin, jusqu'à la longueur visible
export function echantillonne(s){
  const ch = s.chemin, out = s.corps, L = s.L; out.length = 0; out.push(s.x, s.y);
  let prochain = CFG.ecart, total = 0, px = s.x, py = s.y;
  for(let i = 0; i < ch.length && total < L; i++){
    const q = ch[i], seg = Math.hypot(q.x - px, q.y - py);
    if(seg > 0){ while(prochain <= total + seg && prochain <= L){ const f = (prochain - total) / seg; out.push(px + (q.x - px) * f, py + (q.y - py) * f); prochain += CFG.ecart; }
      if(L < total + seg && L > prochain - CFG.ecart + .5){ const f = (L - total) / seg; out.push(px + (q.x - px) * f, py + (q.y - py) * f); } }
    total += seg; px = q.x; py = q.y;
  }
}
const longueurChemin = s => { let L = Math.hypot(s.chemin[0].x - s.x, s.chemin[0].y - s.y); for(let i = 1; i < s.chemin.length; i++) L += Math.hypot(s.chemin[i].x - s.chemin[i - 1].x, s.chemin[i].y - s.chemin[i - 1].y); return L; };

export function vitesse(W, s){
  let v = s.boost ? CFG.boost : CFG.vitesse;
  if(s.effet === 'harissa') v = 340;
  if(W.escargot && W.escargot.par !== s && W.t < W.escargot.fin && !(W.escargot.eq >= 0 && s.eq === W.escargot.eq)) v *= .5;
  return v;
}
export function avance(W, s, dt){
  s.px = s.x; s.py = s.y;
  // en ligne : un serpent conduit par une autre tablette va vers là où elle l'a vu (s.cible, un peu en avance) ; son corps suit
  if(s.cible){ const c = s.cible, d0 = Math.hypot(c.x - s.x, c.y - s.y); s.veutBoost = !!c.boost;
    if(d0 > 180){ s.x = c.x; s.y = c.y; s.a = c.a; s.vise = c.a; s.chemin = [{ x:s.x, y:s.y }]; }
    else { const v0 = s.boost ? CFG.boost : CFG.vitesse, pm = (s.effet === 'harissa' ? 340 : v0) * dt * (d0 > 20 ? 1.6 : 1.05), k = Math.min(1, pm / (d0 || 1));
      const ox = s.x, oy = s.y; s.x += (c.x - s.x) * k; s.y += (c.y - s.y) * k; if(d0 > 1) s.a = Math.atan2(s.y - oy, s.x - ox); s.vise = s.a; } }
  else { const d = angleDiff(s.vise, s.a), tr = rotation(s.masse) * dt; s.a += Math.max(-tr, Math.min(tr, d)); }
  const gratuit = s.effet === 'the';
  s.boost = s.veutBoost && (gratuit || s.masse > CFG.masseMin);
  if(s.boost && !gratuit){ const c = CFG.coutBoost * dt; s.masse = Math.max(CFG.masseMin, s.masse - c); s.frac += c;
    if(s.frac >= 1 && !W.client){ s.frac -= 1; const n = s.corps.length; const qx = s.corps[n - 2] ?? s.x, qy = s.corps[n - 1] ?? s.y; ajoutePerle(W, qx + (W.rnd() - .5) * 10, qy + (W.rnd() - .5) * 10, 1, 7, 2); } }
  if(!s.cible){ const v = vitesse(W, s); s.x += Math.cos(s.a) * v * dt; s.y += Math.sin(s.a) * v * dt; }
  // le chemin : un point quand la tête s'est éloignée de 4 du dernier
  const ch = s.chemin; if(!ch.length || Math.hypot(s.x - ch[0].x, s.y - ch[0].y) >= 4) ch.unshift({ x:s.x, y:s.y });
  // la longueur visible rejoint doucement la cible (la queue attend quand on grandit)
  const cible = longueurCible(s.masse); s.L += (cible - s.L) * Math.min(1, dt * 3); if(s.L > cible) s.L = Math.max(cible, s.L - 400 * dt);
  // on coupe le chemin au-delà de la longueur + 32
  let acc = Math.hypot(ch[0].x - s.x, ch[0].y - s.y); for(let i = 1; i < ch.length; i++){ acc += Math.hypot(ch[i].x - ch[i - 1].x, ch[i].y - ch[i - 1].y); if(acc > s.L + 32){ ch.length = i + 1; break; } }
  echantillonne(s);
}

/* ---------- la grille des corps (les collisions et les machines) ---------- */
export function rangeCorps(W){
  const G = W.gC; G.clear();
  for(const s of W.serpents){ if(!s.vivant) continue; const c = s.corps, r = rayon(s.masse);
    for(let j = 2; j < c.length; j += 2){ const k = cle(c[j], c[j + 1]); let l = G.get(k); if(!l) G.set(k, l = []); l.push(s, c[j], c[j + 1], r, j); } }
}
export function corpsProches(W, x, y, rr, cb){
  const g = CFG.grille, n = Math.ceil(rr / g), cx = Math.floor(x / g) + 512, cy = Math.floor(y / g) + 512;
  for(let i = cx - n; i <= cx + n; i++) for(let j = cy - n; j <= cy + n; j++){ const l = W.gC.get(i * 4096 + j); if(!l) continue;
    for(let k = 0; k < l.length; k += 5) if(cb(l[k], l[k + 1], l[k + 2], l[k + 3], l[k + 4]) === false) return; }
}
export const allies = (a, b) => a.eq >= 0 && a.eq === b.eq;
const fantome = s => s.effet === 'ballon' || s.invinc > 0;

// la tête d'un serpent touche-t-elle quelque chose ? (ce qui compte : le bord, la tempête, les corps des autres)
export function touche(W, s){
  const r = rayon(s.masse);
  if(Math.hypot(s.x, s.y) + r * .6 >= W.R) return { bord:true };
  if(fantome(s)) return null;
  let par = null, tete = false;
  corpsProches(W, s.x, s.y, 72, (o, x, y, ro, j) => {
    if(o === s || !o.vivant || allies(o, s) || o.effet === 'ballon') return;
    if(Math.hypot(x - s.x, y - s.y) < r * .8 + ro * .8){ par = o; tete = j <= 4; return false; } });
  // les têtes entre elles (la tête n'est pas dans la grille)
  if(!par) for(const o of W.serpents){ if(o === s || !o.vivant || allies(o, s) || fantome(o)) continue;
    if(Math.hypot(o.x - s.x, o.y - s.y) < r * .8 + rayon(o.masse) * .8){ par = o; tete = true; break; } }
  return par ? { par, tete } : null;
}

// un serpent tombe : 80 % de sa masse en perles (de 1 à 10), le long de son corps
export function tombe(W, s, par, pourquoi){
  if(!s.vivant) return; s.vivant = false; s.boost = false; s.mortT = W.t;
  const total = s.masse * CFG.restitution, c = s.corps, pts = c.length / 2;
  let reste = total, k = 0; const n = Math.max(4, Math.min(160, Math.ceil(total / 3)));
  for(let i = 0; i < n && reste > 0; i++){ const v = Math.min(10, Math.max(1, Math.round(reste / (n - i)))); reste -= v;
    const j = Math.floor(i / n * pts) * 2; ajoutePerle(W, c[j] + (W.rnd() - .5) * 16, c[j + 1] + (W.rnd() - .5) * 16, v, (k++ + s.id) % 8, 1); }
  if(par && par !== s){ par.kills++; if(W.mode === 'equipes' && par.eq >= 0) W.score[par.eq] += 50; }
  W.events.push({ k:'tombe', s, par, pourquoi });
}

// manger : une perle est à la première tête qui la touche (dans l'ordre des serpents, donc par identifiant)
function mange(W, s, dt){
  const r = rayon(s.masse) + CFG.captation * (s.effet === 'chameau' ? 4 : 1);
  if(s.effet === 'aimant') perlesProches(W, s.x, s.y, 170, p => { const dx = s.x - p.x, dy = s.y - p.y, d = Math.hypot(dx, dy); if(d < 170 && d > 1){ const k = Math.min(1, 380 * dt / d); bougePerle(W, p, p.x + dx * k, p.y + dy * k); } });
  const pris = [];
  perlesProches(W, s.x, s.y, r + 12, p => { if(Math.hypot(p.x - s.x, p.y - s.y) < r + 3 + p.v * .4 && !(p.s === 2 && W.t - p.ne < .6)) pris.push(p); });
  for(const p of pris){ retirePerle(W, p); s.masse += p.v; s.mange++; W.events.push({ k:'mange', s, v:p.v, sorte:p.s }); }
  if(s.masse > s.meilleur) s.meilleur = s.masse;
  // les bonus
  if(W.bonus.length) for(let i = W.bonus.length - 1; i >= 0; i--){ const b = W.bonus[i];
    if(Math.hypot(b.x - s.x, b.y - s.y) < rayon(s.masse) + 34){ if(s.bot && !['pasteque', 'bonbons', 'the'].includes(b.k)) continue; W.bonus.splice(i, 1); prendBonus(W, s, b.k); } }
}
export function prendBonus(W, s, k){
  const B = BONUS[k]; s.bonusPris++;
  if(k === 'pasteque'){ s.masse += 30; }
  else if(k === 'bonbons'){ for(let i = 0; i < 26; i++){ const a = i / 26 * 6.2832, d = 60 + W.rnd() * 140; ajoutePerle(W, s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, 3, i % 8, 3); } }
  else { s.effet = k; s.effetFin = W.t + B.d; if(k === 'escargot') W.escargot = { par:s, eq:s.eq, fin:W.t + B.d }; if(k === 'feux') W.feux = { par:s, fin:W.t + B.d }; }
  W.events.push({ k:'bonus', s, b:k });
}
function poseBonus(W){
  if(!MODES[W.mode] || !MODES[W.mode].bonus) return;
  W.bonus = W.bonus.filter(b => W.t - b.ne < 30);
  if(W.t < W.prochainBonus || W.bonus.length >= 9) return;
  W.prochainBonus = W.t + 3.5 + W.rnd() * 3;
  // près d'un joueur (pas une machine) une fois sur deux : c'est plus drôle
  const hum = W.serpents.filter(s => s.vivant && !s.bot); let x, y;
  if(hum.length && W.rnd() < .55){ const h = hum[Math.floor(W.rnd() * hum.length)], a = W.rnd() * 6.2832, d = 250 + W.rnd() * 350; x = h.x + Math.cos(a) * d; y = h.y + Math.sin(a) * d; }
  else { const a = W.rnd() * 6.2832, r = Math.sqrt(W.rnd()) * (W.R - 150); x = Math.cos(a) * r; y = Math.sin(a) * r; }
  const d = Math.hypot(x, y), lim = W.R - 120; if(d > lim){ x *= lim / d; y *= lim / d; }
  W.bonus.push({ id:++W.idB, k:SORTES[Math.floor(W.rnd() * SORTES.length)], x, y, ne:W.t });
}

/* ---------- un pas ---------- */
export function pas(W, dt = CFG.pas){
  if(W.fini) return;
  W.t += dt; W.tick++;
  // la tempête : l'arène rétrécit
  if(W.zone){ const z = W.zone; if(!W.avert && W.t >= z.debut - 10){ W.avert = true; W.events.push({ k:'avert' }); }
    if(W.t >= z.debut){ const u = Math.min(1, (W.t - z.debut) / z.duree); W.R = W.R0 + (z.min - W.R0) * u; } }
  for(const s of W.serpents){ if(!s.vivant) continue; if(s.invinc > 0) s.invinc -= dt;
    if(s.effet && W.t >= s.effetFin){ W.events.push({ k:'finBonus', s, b:s.effet }); s.effet = null; }
    avance(W, s, dt); }
  rangeCorps(W);
  // on trouve toutes les chutes avant de retirer qui que ce soit (pas d'avantage selon l'ordre)
  const chutes = [];
  for(const s of W.serpents){ if(!s.vivant || s.distant) continue; const c = touche(W, s); if(c) chutes.push([s, c]); }   // 10/12 : un serpent « distant » (conduit par une autre tablette) décide lui-même de sa chute
  const tombent = new Set();
  for(const [s, c] of chutes){
    // le bouclier absorbe un choc avec un autre serpent (pas le bord) : on est remis à une place sûre tout près
    if(!c.bord && s.effet === 'bouclier'){ s.effet = null; const pl = placeSure(W, 120); Object.assign(s, { x:pl.x, y:pl.y, a:pl.a, vise:pl.a, invinc:1.2 }); departDroit(s); W.events.push({ k:'bouclier', s }); continue; }
    // deux têtes : en « doux », le joueur ne tombe pas sur la tête d'une machine (c'est elle qui tombe)
    if(c.tete && W.doux && !s.bot && c.par.bot){ tombent.add(c.par); continue; }
    if(c.tete && W.doux && s.bot && !c.par.bot) { tombent.add(s); continue; }
    tombent.add(s); s._par = c.bord ? null : c.par; s._pq = c.bord ? (W.zone && W.R < W.R0 ? 'tempete' : 'bord') : c.tete ? 'tete' : 'corps';
  }
  for(const s of tombent){ tombe(W, s, s._par || null, s._pq || 'tete'); s._par = s._pq = null; }
  // 04/12 (demande du papa) : le serpent du joueur qui fait une boucle autour d'un autre serpent le fait tomber
  if(W.tick % 4 === 0) for(const s of W.serpents) if(s.vivant && !s.bot) encercle(W, s);
  for(const s of W.serpents) if(s.vivant && !s.distant) mange(W, s, dt);
  // les perles : on garde la densité (sans dépasser le plafond) ; les vieilles perles de chute s'en vont doucement
  if(W.tick % 15 === 0){ const cible = Math.min(CFG.maxPerles, Math.round(Math.PI * W.R * W.R * CFG.densite));
    for(const p of W.perles.values()){ if(Math.hypot(p.x, p.y) > W.R - 10) retirePerle(W, p); else if(p.s && W.t - p.ne > 75 && W.perles.size > cible) retirePerle(W, p); }
    let n = 0; while(W.perles.size < cible && n++ < 40) perleAuHasard(W); }
  poseBonus(W);
  if(W.mode === 'equipes' && W.tick % 30 === 0){ /* le score d'équipe : masse des vivants (+ 50 par chute déjà comptée) */ }
  finPartie(W);
}
/* L'encerclement : la tête revient tout près de son propre corps (la boucle est fermée) ; la boucle = le corps de la tête
   jusqu'à ce point. Tout serpent (pas un allié) dont la tête est dans la boucle tombe. La boucle doit être assez grande. */
export function boucle(s){
  const c = s.corps, r = rayon(s.masse), n = c.length / 2;
  for(let i = 12; i < n; i++){ const dx = c[2 * i] - s.x, dy = c[2 * i + 1] - s.y;
    if(dx * dx + dy * dy < (r * 2.6) * (r * 2.6) && i * CFG.ecart > 2 * Math.PI * r * 2.2) return i; }
  return 0;
}
export function dedans(c, n, x, y){   // le point (x, y) est-il dans le polygone des n premiers points du corps ?
  let ok = false; for(let i = 0, j = n - 1; i < n; j = i++){ const xi = c[2 * i], yi = c[2 * i + 1], xj = c[2 * j], yj = c[2 * j + 1];
    if((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ok = !ok; }
  return ok;
}
export function encercle(W, s){
  const n = boucle(s); if(!n) return 0;
  let pris = 0;
  for(const o of W.serpents){ if(o === s || !o.vivant || allies(o, s) || o.effet === 'ballon') continue;
    if(dedans(s.corps, n + 1, o.x, o.y)){ tombe(W, o, s, 'encercle'); pris++; } }
  if(pris) W.events.push({ k:'encercle', s, n:pris, boucle:s.corps.slice(0, 2 * n + 2) });
  return pris;
}
export const scoreEquipe = (W, e) => W.score[e] + Math.round(W.serpents.filter(s => s.vivant && s.eq === e).reduce((a, s) => a + s.masse, 0));
function finPartie(W){
  if(W.mode === 'tempete'){ const v = W.serpents.filter(s => s.vivant);
    if(v.length <= 1){ W.fini = true; W.gagnant = v[0] || null; W.events.push({ k:'fin', gagnant:W.gagnant }); return; } }
  if(W.duree && W.t >= W.duree){ W.fini = true;
    if(W.mode === 'equipes'){ const a = scoreEquipe(W, 0), b = scoreEquipe(W, 1); W.gagnant = a === b ? 'egalite' : a > b ? 0 : 1; }
    else W.gagnant = classement(W)[0] || null;
    W.events.push({ k:'fin', gagnant:W.gagnant }); }
}
export const classement = W => W.serpents.filter(s => s.vivant).sort((a, b) => b.masse - a.masse || a.id - b.id);

/* 10/12 (Salma : « je suis défavorisée en ligne ») : chez un invité, sa tablette décide pour son propre serpent, comme dans l'Arène.
   Avant, l'hôte décidait de tout avec une copie du serpent de l'invité qui avait 0,3 à 1 s de retard : l'invité passait sur des perles
   sans les avoir, et tombait sur des corps qu'il avait évités. joueLocal : la chute, les perles, les bonus de ce serpent-là. */
export function joueLocal(W, s, dt){
  const r = { mg:[], bo:[], mort:null, bc:false, tb:null };
  if(!s.vivant) return r;
  if(s.invinc > 0) s.invinc -= dt;
  if(s.effet && W.t >= s.effetFin){ W.events.push({ k:'finBonus', s, b:s.effet }); s.effet = null; }
  const c = touche(W, s);
  if(c){
    if(!c.bord && s.effet === 'bouclier'){ s.effet = null; const pl = placeSure(W, 120); Object.assign(s, { x:pl.x, y:pl.y, a:pl.a, vise:pl.a, invinc:1.2 }); departDroit(s); W.events.push({ k:'bouclier', s }); r.bc = true; }
    else if(c.tete && W.doux && c.par.bot) r.tb = c.par.id;   // en « doux », c'est la machine qui tombe (l'hôte la fait tomber)
    else { s.vivant = false; s.boost = false; s.mortT = W.t; const par = c.bord ? null : c.par, pq = c.bord ? (W.zone && W.R < W.R0 ? 'tempete' : 'bord') : c.tete ? 'tete' : 'corps';
      r.mort = { par:par ? par.id : null, pq }; W.events.push({ k:'tombe', s, par, pourquoi:pq }); return r; }
  }
  const rr = rayon(s.masse) + CFG.captation * (s.effet === 'chameau' ? 4 : 1);
  if(s.effet === 'aimant') perlesProches(W, s.x, s.y, 170, p => { const dx = s.x - p.x, dy = s.y - p.y, d = Math.hypot(dx, dy); if(d < 170 && d > 1){ const k = Math.min(1, 380 * dt / d); bougePerle(W, p, p.x + dx * k, p.y + dy * k); } });
  const pris = [];
  perlesProches(W, s.x, s.y, rr + 12, p => { if(Math.hypot(p.x - s.x, p.y - s.y) < rr + 3 + p.v * .4 && !(p.s === 2 && W.t - p.ne < .6)) pris.push(p); });
  for(const p of pris){ retirePerle(W, p); s.masse += p.v; s.mange++; r.mg.push(p.id); W.events.push({ k:'mange', s, v:p.v, sorte:p.s }); }
  if(s.masse > s.meilleur) s.meilleur = s.masse;
  for(let i = W.bonus.length - 1; i >= 0; i--){ const b = W.bonus[i];
    if(Math.hypot(b.x - s.x, b.y - s.y) < rayon(s.masse) + 34){ W.bonus.splice(i, 1); r.bo.push(b.id); s.bonusPris++;
      if(b.k === 'pasteque') s.masse += 30; else if(b.k !== 'bonbons'){ s.effet = b.k; s.effetFin = W.t + BONUS[b.k].d; }   // les bonbons : c'est l'hôte qui pose les perles
      W.events.push({ k:'bonus', s, b:b.k }); } }
  return r;
}
