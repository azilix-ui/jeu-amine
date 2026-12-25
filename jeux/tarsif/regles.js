/* Tarsif (ترصيف, « arrangement ») : les règles et le solveur, sans aucun dessin (importable en Node : docs/tarsif/test-regles.mjs).
   Un niveau est une liste de lignes : # mur, espace = sol, . = rond, $ = caisse, * = caisse déjà sur un rond, @ = le porteur, + = le porteur sur un rond, _ = dehors.
   On marche d'une case, on pousse UNE caisse à la fois, on ne tire jamais. Gagné quand chaque caisse est sur un rond. */
export const DIRS = { h:[0, -1], b:[0, 1], g:[-1, 0], d:[1, 0] };
const D4 = ['h', 'b', 'g', 'd'];
export const pas = (E, dir) => DIRS[dir][0] + DIRS[dir][1] * E.w;

export function depart(niv){
  const h = niv.g.length, w = Math.max(...niv.g.map(l => l.length)), mur = new Uint8Array(w * h), but = new Uint8Array(w * h), dehors = new Uint8Array(w * h), caisses = []; let j = -1;
  for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ const c = niv.g[y][x] || '_', i = y * w + x;
    if(c === '#' || c === '_') mur[i] = 1; if(c === '_') dehors[i] = 1;
    if(c === '.' || c === '*' || c === '+') but[i] = 1; if(c === '$' || c === '*') caisses.push(i); if(c === '@' || c === '+') j = i; }
  return { w, h, mur, but, dehors, caisses, j, pas:0, pousses:0 };
}
export const gagne = E => E.caisses.every(c => E.but[c]);

// un pas dans une direction : 'marche', 'pousse' (n = numéro de la caisse) ou 'bloque' (raison : mur, caisse contre un mur, deux caisses)
export function bouge(E, dir){
  const d = pas(E, dir), a = E.j + d; if(E.mur[a]) return { E, ev:{ type:'bloque', raison:'mur' } };
  const n = E.caisses.indexOf(a); if(n < 0) return { E:{ ...E, j:a, pas:E.pas + 1 }, ev:{ type:'marche', dir } };
  const b = a + d; if(E.mur[b]) return { E, ev:{ type:'bloque', raison:'caisse-mur', n } };
  if(E.caisses.includes(b)) return { E, ev:{ type:'bloque', raison:'deux', n } };
  const caisses = E.caisses.slice(); caisses[n] = b;
  return { E:{ ...E, caisses, j:a, pas:E.pas + 1, pousses:E.pousses + 1 }, ev:{ type:'pousse', dir, n, range:!!E.but[b], sort:!!E.but[a] && !E.but[b] } };
}
// le chemin à pied le plus court jusqu'à une case (sans pousser), en liste de directions, ou null
export function chemin(E, cible){
  if(cible === E.j) return []; const pleine = new Set(E.caisses), de = new Map([[E.j, null]]); let front = [E.j];
  while(front.length){ const s = [];
    for(const i of front) for(const k of D4){ const n = i + pas(E, k); if(E.mur[n] || pleine.has(n) || de.has(n)) continue; de.set(n, [i, k]);
      if(n === cible){ const L = []; let c = n; while(de.get(c)){ const [p, q] = de.get(c); L.unshift(q); c = p; } return L; } s.push(n); }
    front = s; }
  return null;
}
// distances en poussées de chaque case au rond le plus proche (en tirant depuis les ronds) ; -1 = case perdue : une caisse posée là ne rejoindra plus jamais un rond
const memo = new WeakMap();
export function distances(E){
  if(memo.has(E.mur)) return memo.get(E.mur);
  const D = new Int16Array(E.w * E.h).fill(-1); let front = [];
  for(let i = 0; i < D.length; i++) if(E.but[i]){ D[i] = 0; front.push(i); }
  while(front.length){ const s = []; for(const i of front) for(const k of D4){ const d = pas(E, k), a = i - d, p = a - d; if(p < 0 || p >= D.length || E.mur[a] || E.mur[p] || D[a] >= 0) continue; D[a] = D[i] + 1; s.push(a); } front = s; }
  memo.set(E.mur, D); return D;
}
// les caisses coincées pour toujours : sur une case perdue, ou figées contre des murs et d'autres caisses figées, hors d'un rond
export function coincees(E){
  const D = distances(E), set = new Set(E.caisses), out = [];
  const figee = (c, vues) => { const v = new Set(vues).add(c), dur = i => E.mur[i] || v.has(i) || (set.has(i) && figee(i, v)), perdu = (a, b) => D[a] < 0 && D[b] < 0;
    return (dur(c - 1) || dur(c + 1) || perdu(c - 1, c + 1)) && (dur(c - E.w) || dur(c + E.w) || perdu(c - E.w, c + E.w)); };
  E.caisses.forEach((c, n) => { if(!E.but[c] && (D[c] < 0 || figee(c, []))) out.push(n); });
  return out;
}

/* ---------- le solveur (A*) : le plus petit nombre de poussées ---------- */
function region(E, caisses, j){   // les cases où le porteur peut aller à pied, et la plus petite (pour reconnaître deux situations identiques)
  const vu = new Uint8Array(E.mur.length); for(const c of caisses) vu[c] = 2; const pile = [j]; vu[j] = 1; let min = j;
  while(pile.length){ const i = pile.pop(); if(i < min) min = i; for(const d of [1, -1, E.w, -E.w]){ const n = i + d; if(!E.mur[n] && !vu[n]){ vu[n] = 1; pile.push(n); } } }
  return { vu, min };
}
export function resous(E0, budget = 120000){
  const D = distances(E0), h = cs => { let s = 0; for(const c of cs){ if(D[c] < 0) return -1; s += D[c]; } return s; };
  const cs0 = E0.caisses.slice().sort((a, b) => a - b), h0 = h(cs0); if(h0 < 0) return { ok:false, etats:0 };
  const r0 = region(E0, cs0, E0.j), k0 = cs0.join() + '|' + r0.min, mieux = new Map([[k0, 0]]), seaux = []; let n = 0;
  const met = (f, x) => (seaux[f] || (seaux[f] = [])).push(x); met(h0, { cs:cs0, j:E0.j, g:0, k:k0, p:null });
  for(let f = h0; f < seaux.length; f++){ const S = seaux[f]; if(!S) continue;
    while(S.length){ const x = S.pop(); if(mieux.get(x.k) < x.g) continue;
      if(x.cs.every(c => E0.but[c])) return { ok:true, poussees:x.g, dirs:deroule(E0, x), etats:n };
      if(++n > budget) return { ok:null, etats:n };
      const { vu } = region(E0, x.cs, x.j);
      for(let i = 0; i < x.cs.length; i++) for(const dir of D4){ const c = x.cs[i], d = pas(E0, dir), b = c + d; if(vu[c - d] !== 1 || E0.mur[b] || D[b] < 0 || vu[b] === 2) continue;
        const cs = x.cs.slice(); cs[i] = b; if(coincees({ ...E0, caisses:cs }).length) continue; cs.sort((p, q) => p - q);
        const g = x.g + 1, k = cs.join() + '|' + region(E0, cs, c).min; if(mieux.has(k) && mieux.get(k) <= g) continue; mieux.set(k, g); met(g + h(cs), { cs, j:c, g, k, p:x, c, dir }); } } }
  return { ok:false, etats:n };
}
// la suite de poussées, avec les pas à pied entre deux, en liste de directions
function deroule(E0, x){
  const P = []; for(let y = x; y.p; y = y.p) P.unshift(y); let E = E0; const L = [];
  for(const { c, dir } of P){ for(const d of [...chemin(E, c - pas(E, dir)), dir]){ L.push(d); E = bouge(E, d).E; } }
  return L;
}
// l'aide : la prochaine caisse à bouger, le sens, jusqu'où la pousser d'affilée, et les pas à faire
export function indice(E, budget){
  const r = resous(E, budget); if(!r.ok) return r; let F = E, n = -1, dir = null, vers = 0; const dirs = [];
  for(const d of r.dirs){ const { E:G, ev } = bouge(F, d); if(ev.type === 'pousse'){ if(n >= 0 && (ev.n !== n || d !== dir)) break; n = ev.n; dir = d; vers = G.caisses[n]; } else if(n >= 0) break; dirs.push(d); F = G; }
  return { ok:true, n, dir, vers, dirs, reste:r.poussees };
}
// ⭐⭐⭐ jusqu'à par + 2 poussées (par + 4 chez les petits), ⭐⭐ jusqu'à une fois et demie par + 4, ⭐ sinon ; si l'aide a montré le chemin : 2 au plus (jamais chez les petits)
export const seuils = (par, petit) => [par + (petit ? 4 : 2), Math.ceil(par * 1.5) + 4 + (petit ? 2 : 0)];
export function etoiles(pousses, par, petit = false, aide = false){ const [a, b] = seuils(par, petit), e = pousses <= a ? 3 : pousses <= b ? 2 : 1; return aide && !petit ? Math.min(2, e) : e; }
