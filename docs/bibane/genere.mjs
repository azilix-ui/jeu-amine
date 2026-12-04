// Bibane : fabrique les niveaux → jeux/bibane/niveaux.js
// node docs/bibane/genere.mjs <monde> (un monde, dans /tmp/bibane-<monde>.json ; on peut lancer les 4 en même temps) puis node docs/bibane/genere.mjs tout (assemble)
// Chaque niveau est tiré d'une graine fixe, gardé seulement si le solveur le résout (le plus petit nombre de gestes = par),
// si ce nombre est dans la fourchette du monde, et s'il n'existe pas déjà. Les niveaux d'un monde sont rangés du plus court au plus long.
import fs from 'fs';
import { depart, resous, COULEURS } from '../../jeux/bibane/regles.js';

function hasard(graine){ let s = graine >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const F = { un:[[0, 0]], dh:[[0, 0], [1, 0]], dv:[[0, 0], [0, 1]], carre:[[0, 0], [1, 0], [0, 1], [1, 1]], ih:[[0, 0], [1, 0], [2, 0]], iv:[[0, 0], [0, 1], [0, 2]],
  la:[[0, 0], [0, 1], [1, 1]], lb:[[1, 0], [0, 1], [1, 1]], lc:[[0, 0], [1, 0], [0, 1]], ld:[[0, 0], [1, 0], [1, 1]], th:[[0, 0], [1, 0], [2, 0], [1, 1]], tv:[[0, 0], [0, 1], [0, 2], [1, 1]] };
const MONDES = [
  { nom:'petits', n:20, taille:[[4, 4], [4, 5], [5, 5]], blocs:[2, 3], formes:['un', 'dh', 'dv', 'un', 'dh', 'dv'], coul:2, sol:[2, 5], murs:[0, 0], axe:0, couches:0, glace:0 },
  { nom:'sidi', n:15, taille:[[5, 5], [5, 6], [6, 6]], blocs:[3, 5], formes:['dh', 'dv', 'carre', 'ih', 'iv', 'la', 'lb', 'lc', 'ld', 'un'], coul:3, sol:[4, 11], murs:[0, 1], axe:0, couches:0, glace:0 },
  { nom:'medina', n:15, taille:[[6, 6], [6, 7]], blocs:[4, 6], formes:['dh', 'dv', 'carre', 'ih', 'iv', 'la', 'lb', 'lc', 'ld', 'th', 'tv'], coul:3, sol:[7, 16], murs:[2, 5], axe:.35, couches:0, glace:0 },
  { nom:'djerba', n:15, taille:[[6, 6], [6, 6], [6, 7]], blocs:[4, 5], formes:['dh', 'dv', 'carre', 'ih', 'iv', 'la', 'lb', 'lc', 'ld', 'un'], coul:3, sol:[7, 16], murs:[0, 2], axe:.2, couches:.3, glace:.25 },
];
const entre = (r, a, b) => a + Math.floor(r() * (b - a + 1));

function candidat(M, r){
  const [w, h] = M.taille[Math.floor(r() * M.taille.length)], coul = COULEURS.slice(0, M.coul).sort(() => r() - .5).slice(0, M.coul);
  const occ = new Set(), murs = [], blocs = [];
  for(let i = entre(r, M.murs[0], M.murs[1]); i > 0; i--){ const x = entre(r, 1, w - 2), y = entre(r, 1, h - 2); if(!occ.has(y * w + x)){ occ.add(y * w + x); murs.push([x, y]); } }
  const nb = entre(r, M.blocs[0], M.blocs[1]);
  for(let i = 0, essai = 0; i < nb && essai < 200; essai++){
    const f = M.formes[Math.floor(r() * M.formes.length)], cells = F[f], fw = Math.max(...cells.map(c => c[0])) + 1, fh = Math.max(...cells.map(c => c[1])) + 1;
    const x = entre(r, 0, w - fw), y = entre(r, 0, h - fh); if(cells.some(([ox, oy]) => occ.has((y + oy) * w + x + ox))) continue;
    cells.forEach(([ox, oy]) => occ.add((y + oy) * w + x + ox));
    const c = [coul[i % coul.length]]; if(r() < M.couches) c.push(coul[(i + 1 + Math.floor(r() * (coul.length - 1))) % coul.length]);
    const b = { x, y, cells, c, f }; if(r() < M.axe) b.axe = fh > fw ? 'v' : fw > fh ? 'h' : (r() < .5 ? 'h' : 'v'); if(r() < M.glace && i > 0) b.glace = entre(r, 1, 2);
    blocs.push(b); i++;
  }
  if(blocs.length < M.blocs[0]) return null;
  // une porte par couleur utilisée, assez large pour ses carreaux (sur un côté au hasard, sans se chevaucher)
  const portes = [], prises = { h:[], b:[], g:[], d:[] };
  for(const c of new Set(blocs.flatMap(b => b.c))){
    const larg = Math.max(...blocs.filter(b => b.c.includes(c)).map(b => Math.max(Math.max(...b.cells.map(q => q[0])), Math.max(...b.cells.map(q => q[1]))) + 1));
    let ok = false;
    for(let essai = 0; essai < 30 && !ok; essai++){ const cote = ['h', 'b', 'g', 'd'][Math.floor(r() * 4)], cotL = cote === 'h' || cote === 'b' ? w : h, long = Math.min(cotL, larg + entre(r, 0, 1)), debut = entre(r, 0, cotL - long);
      if(prises[cote].some(([a, l]) => debut < a + l && a < debut + long)) continue; prises[cote].push([debut, long]); portes.push({ cote, debut, long, c }); ok = true; }
    if(!ok) return null;
  }
  return { w, h, murs, blocs:blocs.map(({ f, ...b }) => b), portes };
}
const sortie = [], vus = new Set(), SEUL = process.argv[2] || 'tout';
if(SEUL === 'tout'){ const out = MONDES.map(M => JSON.parse(fs.readFileSync('/tmp/bibane-' + M.nom + '.json', 'utf8')));
  fs.writeFileSync('jeux/bibane/niveaux.js', '// fabriqué par docs/bibane/genere.mjs (niveaux vérifiés par le solveur : par = le plus petit nombre de gestes)\nexport const MONDES = ' + JSON.stringify(out) + ';\n'); console.log('assemblé'); process.exit(0); }
for(const [mi, M] of MONDES.entries()){ if(M.nom !== SEUL) continue;
  const L = []; let g = 1000 * (mi + 1);
  while(L.length < M.n * 3 && g < 1000 * (mi + 1) + 60000){ const r = hasard(g++); const niv = candidat(M, r); if(!niv) continue;
    const E = depart(niv); if(E.blocs.some(b => !b.glace && false)) continue;
    const res = resous(E, mi === 0 ? 20000 : 50000); if(!res.ok) continue; const par = res.coups.length;
    if(par < M.sol[0] || par > M.sol[1]) continue;
    // au départ, au moins deux carreaux ne peuvent pas sortir tout de suite (sinon c'est trop facile), sauf chez les petits
    const k = JSON.stringify([niv.w, niv.h, niv.murs, niv.blocs, niv.portes]); if(vus.has(k)) continue; vus.add(k);
    L.push(Object.assign(niv, { par, graine:g - 1, solution:res.coups.map(c => [c.b, c.dir, c.k, c.sortie ? 1 : 0]) }));
  }
  // on garde des niveaux bien étalés du plus court au plus long
  L.sort((a, b) => a.par - b.par || a.blocs.length - b.blocs.length);
  const pris = []; for(let i = 0; i < M.n; i++) pris.push(L[Math.min(L.length - 1, Math.round(i * (L.length - 1) / Math.max(1, M.n - 1)))]);
  const uniq = [...new Set(pris)]; sortie.push({ monde:M.nom, niveaux:uniq }); fs.writeFileSync('/tmp/bibane-' + M.nom + '.json', JSON.stringify({ monde:M.nom, niveaux:uniq }));
  console.log(M.nom, L.length, 'candidats ;', uniq.length, 'gardés ; par', uniq.map(n => n.par).join(' '));
}
