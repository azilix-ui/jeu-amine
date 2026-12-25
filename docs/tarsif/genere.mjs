// Tarsif : fabrique les niveaux → jeux/tarsif/niveaux.js   (node docs/tarsif/genere.mjs, une minute environ)
// Chaque cour est creusée au hasard (graine fixe), les ronds sont posés, puis on part de la fin (toutes les caisses sur les ronds) et on TIRE les caisses
// à l'envers dans toutes les situations possibles : chaque situation atteinte est donc faisable, et sa distance = le plus petit nombre de poussées (par).
// On garde les départs les plus intéressants (on change souvent de caisse et de direction), sans doublon même tourné ou retourné.
import fs from 'fs';
import { depart, resous, bouge, distances } from '../../jeux/tarsif/regles.js';
function hasard(graine){ let s = graine >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const MONDES = [   // w, h : la cour sans ses murs ; sol : nombre de cases de sol ; par : la fourchette de poussées, du 1er au dernier niveau
  { nom:'nabeul', n:15, w:[3, 5], h:[3, 5], sol:[8, 16], caisses:[1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2], par:[1, 9] },
  { nom:'douz', n:15, w:[4, 5], h:[5, 7], sol:[15, 22], caisses:[2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3], par:[7, 18] },
  { nom:'testour', n:15, w:[5, 6], h:[5, 7], sol:[18, 24], caisses:[3], par:[14, 26] },
  { nom:'mahdia', n:15, w:[5, 6], h:[6, 7], sol:[20, 26], caisses:[3, 3, 3, 4, 3, 4, 3, 4, 4, 4, 4, 4, 4, 4, 4], par:[20, 34] },
];
const entre = (r, a, b) => a + Math.floor(r() * (b - a + 1));
function cour(M, r, nc){
  const iw = entre(r, ...M.w), ih = entre(r, ...M.h), w = iw + 2, h = ih + 2, sol = new Set(), but = entre(r, ...M.sol); if(but > iw * ih - 1) return null;
  // on creuse par petits blocs qui se touchent
  let x = entre(r, 1, iw), y = entre(r, 1, ih);
  for(let k = 0; k < 200 && sol.size < but; k++){ const bw = entre(r, 1, 3), bh = bw === 1 ? entre(r, 1, 3) : entre(r, 1, 2); for(let a = 0; a < bw; a++) for(let b = 0; b < bh; b++) if(x + a <= iw && y + b <= ih && sol.size < but) sol.add((y + b) * w + x + a);
    const L = [...sol], c = L[Math.floor(r() * L.length)]; x = Math.max(1, Math.min(iw, c % w + entre(r, -1, 1))); y = c % w === x ? Math.max(1, Math.min(ih, Math.floor(c / w) + entre(r, -1, 1))) : Math.floor(c / w); }
  const L = [...sol]; if(L.length < but) return null;
  const xs = L.map(i => i % w), ys = L.map(i => Math.floor(i / w)); if(Math.min(...xs) > 1 || Math.max(...xs) < iw || Math.min(...ys) > 1 || Math.max(...ys) < ih) return null;
  // les ronds : un premier au hasard, les autres le plus souvent à côté
  const ronds = [L[Math.floor(r() * L.length)]]; let e = 0;
  while(ronds.length < nc && e++ < 60){ const p = r() < .7 ? ronds[Math.floor(r() * ronds.length)] + [1, -1, w, -w][Math.floor(r() * 4)] : L[Math.floor(r() * L.length)]; if(sol.has(p) && !ronds.includes(p)) ronds.push(p); }
  return ronds.length < nc ? null : { w, h, sol, ronds };
}
// toutes les situations atteignables en tirant depuis la fin ; renvoie les plus intéressantes dont la distance est dans la fourchette
function tire(C, min, max){
  const { w, sol, ronds } = C, D = [1, -1, w, -w], coin = (cs, j) => { const v = new Set([j]), p = [j]; let m = j; while(p.length){ const i = p.pop(); if(i < m) m = i; for(const d of D){ const n = i + d; if(sol.has(n) && !v.has(n) && !cs.includes(n)){ v.add(n); p.push(n); } } } return { m, v }; };
  const fin = ronds.slice().sort((a, b) => a - b), vus = new Set(); let front = [];
  for(const j of sol){ if(fin.includes(j)) continue; const { m } = coin(fin, j), k = fin.join() + '|' + m; if(!vus.has(k)){ vus.add(k); front.push({ cs:fin, j:m, ch:0, der:-1, dd:0 }); } }
  const bons = [];
  for(let g = 0; front.length && g < max; g++){ const s = [];
    for(const x of front){ const { v } = coin(x.cs, x.j);
      x.cs.forEach((c, i) => { for(const d of D){ const a = c + d, p = a + d; if(!v.has(a) || !sol.has(p) || x.cs.includes(p)) continue;
        const cs = x.cs.slice(); cs[i] = a; const der = a; cs.sort((q, z) => q - z); const { m } = coin(cs, p), k = cs.join() + '|' + m; if(vus.has(k)) continue; vus.add(k);
        s.push({ cs, j:m, ch:x.ch + (x.der !== c || x.dd !== d ? 1 : 0), der, dd:d }); } }); if(vus.size > 60000) return []; }
    front = s; if(g + 1 >= min) for(const x of s) if(!x.cs.some(c => ronds.includes(c)) || g + 1 > 14) bons.push({ ...x, par:g + 1 }); }
  return bons.sort((a, b) => b.ch - a.ch).slice(0, 3);
}
const lignes = (C, x) => { const g = []; for(let yy = 0; yy < C.h; yy++){ let l = ''; for(let xx = 0; xx < C.w; xx++){ const i = yy * C.w + xx, r = C.ronds.includes(i);
  if(!C.sol.has(i)){ const bord = [-1, 0, 1].some(a => [-1, 0, 1].some(b => { const X = xx + a, Y = yy + b; return X >= 0 && Y >= 0 && X < C.w && Y < C.h && C.sol.has(Y * C.w + X); })); l += bord ? '#' : '_'; }
  else l += x.cs.includes(i) ? (r ? '*' : '$') : i === x.j ? (r ? '+' : '@') : r ? '.' : ' '; } g.push(l); } return g; };
// la même cour tournée ou retournée a la même clé (la place du porteur ne compte pas)
export function forme(g){ let L = g.map(l => l.replace('@', ' ').replace('+', '.')); const T = []; const tr = a => [...a[0]].map((_, x) => a.map(l => l[x]).join(''));
  for(let k = 0; k < 4; k++){ L = tr(L).map(l => [...l].reverse().join('')); T.push(L.join('/'), L.map(l => [...l].reverse().join('')).join('/')); } return T.sort()[0]; }
const out = [], vus = new Set(); let graine = 20261225;
for(const M of MONDES){ const niveaux = [];
  for(let n = 0; n < M.n; n++){ const but = Math.round(M.par[0] + (M.par[1] - M.par[0]) * n / (M.n - 1)), nc = M.caisses[n] || M.caisses[0], essais = M.nom === 'nabeul' ? 150 : M.nom === 'douz' ? 500 : 1500; let mieux = null;
    for(let e = 0; e < essais || (!mieux && e < essais * 30); e++){ const r = hasard(graine++), C = cour(M, r, nc); if(!C) continue;
      for(const x of tire(C, but, but + (but > 12 ? 3 : 0))){ const g = lignes(C, x), f = forme(g); if(vus.has(f)) continue; const vide = distances(depart({ g })).filter(d => d >= 0).length; const note = x.ch * 3 - C.sol.size * .25 + Math.min(vide, 14) * .2; if(!mieux || note > mieux.note) mieux = { g, f, note, par:x.par }; } }
    if(!mieux) throw new Error(M.nom + ' ' + (n + 1) + ' introuvable (par ' + but + ')');
    const r = resous(depart({ g:mieux.g }), 2e6); if(!r.ok || r.poussees !== mieux.par) throw new Error('solveur : ' + JSON.stringify([M.nom, n, mieux, r.ok, r.poussees]));
    vus.add(mieux.f); niveaux.push({ g:mieux.g, par:mieux.par, sol:r.dirs.join('') }); }
  out.push({ monde:M.nom, niveaux }); console.log(M.nom, niveaux.map(x => x.par).join(' ')); }
fs.writeFileSync(new URL('../../jeux/tarsif/niveaux.js', import.meta.url), '// fabriqué par docs/tarsif/genere.mjs : par = le plus petit nombre de poussées (vérifié par le solveur), sol = une solution (h, b, g, d)\nexport const MONDES = [\n' + out.map(m => `{ monde:'${m.monde}', niveaux:[\n${m.niveaux.map(x => '  ' + JSON.stringify(x)).join(',\n')}\n] }`).join(',\n') + '\n];\n');
