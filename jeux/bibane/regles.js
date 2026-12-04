/* Bibane (بيبان, « les portes ») : les règles, sans dessin (importable en Node : docs/bibane/test-regles.mjs).
   D'après le cahier des charges du papa « Color Block Escape 3D » (genre Block Out, 04/12), en jeu original et tunisien :
   des carreaux de zellige (un ou plusieurs carrés collés) glissent dans une cour et sortent par la porte de leur couleur.
   - On fait glisser un carreau en ligne droite (pas de diagonale, pas de rotation), autant de cases qu'on veut, jusqu'à un obstacle.
   - Il sort quand il arrive au bord, en face d'une porte de SA couleur, assez large pour lui (toute sa largeur dans l'ouverture).
   - Murs (#) ; carreaux qui ne vont que dans un sens (axe 'h' ou 'v') ; carreaux à 2 couleurs (la 1re sort, il reste la 2e) ;
     carreaux pris dans la glace (ils bougent quand assez d'autres carreaux sont sortis).
   - Un coup = un geste (glisser de plusieurs cases, ou sortir). Gagné quand tous les carreaux sont sortis.
   Le solveur (largeur d'abord) trouve le plus petit nombre de gestes ; il sert aux niveaux, aux étoiles et aux indices. */

export const COULEURS = ['rouge', 'bleu', 'jaune', 'vert', 'violet', 'turquoise'];
export const DIRS = { h:[0, -1], b:[0, 1], g:[-1, 0], d:[1, 0] };   // haut, bas, gauche, droite (le côté de la porte = la direction de sortie)

/* ---------- l'état ---------- */
export function depart(niv){
  return { w:niv.w, h:niv.h, murs:new Set((niv.murs || []).map(([x, y]) => y * niv.w + x)), portes:niv.portes.map(p => ({ ...p })),
    blocs:niv.blocs.map((b, i) => ({ i, x:b.x, y:b.y, cells:b.cells.map(c => [c[0], c[1]]), c:[...b.c], axe:b.axe || '', glace:b.glace || 0, out:false })), gestes:0 };
}
export const copie = E => ({ w:E.w, h:E.h, murs:E.murs, portes:E.portes, gestes:E.gestes, blocs:E.blocs.map(b => ({ ...b, c:[...b.c] })) });
export const gagne = E => E.blocs.every(b => b.out);
export const cle = E => E.blocs.map(b => b.out ? '*' : b.x + ',' + b.y + ',' + b.c.length + ',' + b.glace).join('|');

// la grille d'occupation : -1 vide, -2 mur, sinon le numéro du carreau
export function grille(E){
  const g = new Int16Array(E.w * E.h).fill(-1); for(const k of E.murs) g[k] = -2;
  for(const b of E.blocs) if(!b.out) for(const [ox, oy] of b.cells) g[(b.y + oy) * E.w + b.x + ox] = b.i;
  return g;
}
const dedans = (E, x, y) => x >= 0 && y >= 0 && x < E.w && y < E.h;
export const peutBouger = (b, dir) => !b.out && b.glace <= 0 && (!b.axe || (b.axe === 'h' ? (dir === 'g' || dir === 'd') : (dir === 'h' || dir === 'b')));

// jusqu'où le carreau peut glisser dans cette direction (en restant dans la cour) : 0, 1, 2…
export function portee(E, g, b, dir){
  const [dx, dy] = DIRS[dir]; let k = 0;
  for(;;){ const n = k + 1; let ok = true;
    for(const [ox, oy] of b.cells){ const x = b.x + ox + dx * n, y = b.y + oy + dy * n; if(!dedans(E, x, y)){ ok = false; break; } const o = g[y * E.w + x]; if(o !== -1 && o !== b.i){ ok = false; break; } }
    if(!ok) return k; k = n; }
}
// la porte où ce carreau sortirait (après avoir glissé de k cases), ou null : il est au bord, la porte est de sa couleur,
// toute sa largeur passe dans l'ouverture, et rien ne le gêne jusqu'à ce qu'il soit dehors
export function porteSortie(E, g, b, dir, k){
  const [dx, dy] = DIRS[dir], xs = b.cells.map(c => b.x + c[0] + dx * k), ys = b.cells.map(c => b.y + c[1] + dy * k);
  // au moins une case touche le bord du côté de la porte
  const auBord = dir === 'h' ? Math.min(...ys) === 0 : dir === 'b' ? Math.max(...ys) === E.h - 1 : dir === 'g' ? Math.min(...xs) === 0 : Math.max(...xs) === E.w - 1;
  if(!auBord) return null;
  const a = dir === 'h' || dir === 'b' ? xs : ys, lo = Math.min(...a), hi = Math.max(...a);
  const p = E.portes.find(p => p.cote === dir && p.c === b.c[0] && lo >= p.debut && hi <= p.debut + p.long - 1); if(!p) return null;
  // le chemin jusqu'à dehors : les cases encore dans la cour doivent être libres
  const ext = dir === 'h' || dir === 'b' ? E.h : E.w;
  for(let t = k + 1; t <= k + ext; t++){ let toutDehors = true;
    for(const [ox, oy] of b.cells){ const x = b.x + ox + dx * t, y = b.y + oy + dy * t; if(!dedans(E, x, y)) continue; toutDehors = false; const o = g[y * E.w + x]; if(o !== -1 && o !== b.i) return null; }
    if(toutDehors) break; }
  return p;
}
// tous les coups possibles : glisser de k cases (k = 1…portée), ou sortir (un seul geste depuis n'importe où sur la ligne)
export function coups(E){
  const g = grille(E), L = [];
  for(const b of E.blocs){ if(b.out || b.glace > 0) continue;
    for(const dir of ['h', 'b', 'g', 'd']){ if(!peutBouger(b, dir)) continue; const m = portee(E, g, b, dir);
      if(porteSortie(E, g, b, dir, m)) L.push({ b:b.i, dir, k:m, sortie:true });
      for(let k = 1; k <= m; k++) L.push({ b:b.i, dir, k, sortie:false }); } }
  return L;
}
// jouer un coup : renvoie le nouvel état et ce qui s'est passé (pour l'animation)
export function joue(E, coup){
  const F = copie(E), b = F.blocs[coup.b], [dx, dy] = DIRS[coup.dir], ev = { bloc:coup.b, dir:coup.dir, de:[b.x, b.y], k:coup.k, sortie:false, couleur:b.c[0], fini:false, degel:[] };
  b.x += dx * coup.k; b.y += dy * coup.k; F.gestes++;
  if(coup.sortie){ ev.sortie = true; b.c.shift();
    if(!b.c.length){ b.out = true; ev.fini = true;
      for(const o of F.blocs) if(!o.out && o.glace > 0){ o.glace--; if(!o.glace) ev.degel.push(o.i); } } }
  return { E:F, ev };
}
// vérifier un coup demandé par le doigt (direction et nombre de cases), en coup légal ou null
export function coupDe(E, i, dir, k, sortie){
  const b = E.blocs[i]; if(!b || !peutBouger(b, dir)) return null; const g = grille(E), m = portee(E, g, b, dir);
  if(sortie) return porteSortie(E, g, b, dir, m) ? { b:i, dir, k:m, sortie:true } : null;
  return k >= 1 && k <= m ? { b:i, dir, k, sortie:false } : null;
}

/* ---------- le solveur : le plus petit nombre de gestes (largeur d'abord) ---------- */
export function resous(E0, budget = 200000){
  if(gagne(E0)) return { ok:true, coups:[] };
  const vus = new Map([[cle(E0), null]]); let front = [E0], n = 0;
  while(front.length){ const suite = [];
    for(const E of front){
      for(const c of coups(E)){ const { E:F } = joue(E, c), k = cle(F); if(vus.has(k)) continue; vus.set(k, [cle(E), c]);
        if(gagne(F)){ const L = []; let kk = k; while(vus.get(kk)){ const [p, cc] = vus.get(kk); L.unshift(cc); kk = p; } return { ok:true, coups:L, etats:vus.size }; }
        suite.push(F); if(++n > budget) return { ok:null, etats:n }; } }
    front = suite; }
  return { ok:false, etats:vus.size };
}

/* ---------- les étoiles et le temps ---------- */
// par = le plus petit nombre de gestes ; ⭐⭐⭐ jusqu'à par + 1 (par + 2 pour les petits), ⭐⭐ jusqu'à par + 5 ; avec une aide, 2 au plus
export function etoiles(gestes, par, petit = false, aide = false){ const e = gestes <= par + (petit ? 2 : 1) ? 3 : gestes <= par + 5 ? 2 : 1; return aide ? Math.min(2, e) : e; }
export function familles(niv){ return 1 + ((niv.murs || []).length ? 1 : 0) + (niv.blocs.some(b => b.axe) ? 1 : 0) + (niv.blocs.some(b => b.c.length > 1) ? 1 : 0) + (niv.blocs.some(b => b.glace) ? 1 : 0); }
export const temps = niv => Math.max(45, Math.ceil(12 + 3.5 * niv.par + 5 * familles(niv)));
