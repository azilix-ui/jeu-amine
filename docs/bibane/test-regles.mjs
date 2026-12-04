// Bibane : les tests des règles et des niveaux (node docs/bibane/test-regles.mjs)
import * as R from '../../jeux/bibane/regles.js';
import { MONDES } from '../../jeux/bibane/niveaux.js';
import fs from 'fs';
let ok = 0, ko = 0; const t = (n, c) => { if(c) ok++; else { ko++; console.log('ÉCHEC', n); } };

// un petit niveau à la main : un domino rouge qui sort en haut, un carré bleu qui doit attendre
const N = { w:4, h:4, murs:[[3, 3]], blocs:[{ x:1, y:2, cells:[[0, 0], [1, 0]], c:['rouge'] }, { x:1, y:0, cells:[[0, 0], [1, 0], [0, 1], [1, 1]], c:['bleu'] }],
  portes:[{ cote:'h', debut:1, long:2, c:'rouge' }, { cote:'d', debut:0, long:2, c:'bleu' }] };
let E = R.depart(N), g = R.grille(E);
t('portée bloquée par le carré', R.portee(E, g, E.blocs[0], 'h') === 0);
t('pas de sortie rouge au début', !R.coupDe(E, 0, 'h', 0, true));
t('le carré sort à droite', !!R.coupDe(E, 1, 'd', 0, true));
t('pas de sortie vers une porte d\'une autre couleur', !R.coupDe(E, 1, 'h', 0, true));
t('le mur arrête', R.portee(E, g, E.blocs[0], 'd') === 1);
const s = R.resous(E); t('solveur : 2 gestes', s.ok && s.coups.length === 2);
let F = E; for(const c of s.coups) F = R.joue(F, c).E; t('gagné', R.gagne(F) && F.gestes === 2);
// porte trop étroite : un domino couché ne passe pas par une porte d'une case
const N2 = { w:3, h:3, blocs:[{ x:0, y:1, cells:[[0, 0], [1, 0]], c:['vert'] }], portes:[{ cote:'h', debut:0, long:1, c:'vert' }] };
t('porte trop étroite', R.resous(R.depart(N2)).ok === false);
// deux couleurs : il sort deux fois ; la glace fond quand un carreau sort
const N3 = { w:3, h:3, blocs:[{ x:0, y:0, cells:[[0, 0]], c:['rouge', 'bleu'] }, { x:2, y:2, cells:[[0, 0]], c:['bleu'], glace:1 }],
  portes:[{ cote:'h', debut:0, long:1, c:'rouge' }, { cote:'g', debut:0, long:3, c:'bleu' }, { cote:'d', debut:2, long:1, c:'bleu' }] };
E = R.depart(N3); let r = R.joue(E, R.coupDe(E, 0, 'h', 0, true)); t('1re couleur sortie, le carreau reste', !r.E.blocs[0].out && r.E.blocs[0].c[0] === 'bleu');
t('gelé : ne bouge pas', !R.coupDe(r.E, 1, 'd', 0, true));
r = R.joue(r.E, R.coupDe(r.E, 0, 'g', 0, true)); t('sorti en entier, la glace fond', r.E.blocs[0].out && r.E.blocs[1].glace === 0 && r.ev.degel.includes(1));
t('le dégelé sort', !!R.coupDe(r.E, 1, 'd', 0, true));
// un carreau qui ne va que dans un sens
const N4 = { w:3, h:3, blocs:[{ x:1, y:1, cells:[[0, 0]], c:['jaune'], axe:'h' }], portes:[{ cote:'h', debut:0, long:3, c:'jaune' }, { cote:'d', debut:0, long:3, c:'jaune' }] };
E = R.depart(N4); t('axe : pas vers le haut', !R.coupDe(E, 0, 'h', 0, true) && !!R.coupDe(E, 0, 'd', 0, true));
// un coup refusé ne change rien
E = R.depart(N); t('coup refusé', R.coupDe(E, 0, 'h', 3, false) === null && E.gestes === 0);
// les étoiles et le temps
t('étoiles', R.etoiles(5, 5) === 3 && R.etoiles(6, 5) === 3 && R.etoiles(7, 5) === 2 && R.etoiles(11, 5) === 1 && R.etoiles(5, 5, false, true) === 2 && R.etoiles(7, 5, true) === 3);
t('temps au moins 45 s', R.temps({ par:2, blocs:[], murs:[] }) === 45);

// tous les niveaux : la solution enregistrée gagne avec « par » gestes, le solveur ne trouve pas plus court, pas de doublon, les portes existent
const vus = new Set(); let n = 0;
for(const M of MONDES){ for(const [i, niv] of M.niveaux.entries()){ n++;
  let E = R.depart(niv); for(const [b, dir, k, so] of niv.solution){ const c = R.coupDe(E, b, dir, k, !!so); if(!c){ t(M.monde + ' ' + (i + 1) + ' : coup refusé', false); break; } E = R.joue(E, c).E; }
  t(M.monde + ' ' + (i + 1) + ' : la solution gagne en ' + niv.par, R.gagne(E) && E.gestes === niv.par);
  const s = R.resous(R.depart(niv), 300000); t(M.monde + ' ' + (i + 1) + ' : le plus court', s.ok && s.coups.length === niv.par);
  const k = JSON.stringify([niv.w, niv.h, niv.murs, niv.blocs, niv.portes]); t(M.monde + ' ' + (i + 1) + ' : pas de doublon', !vus.has(k)); vus.add(k);
  t(M.monde + ' ' + (i + 1) + ' : une porte pour chaque couleur', niv.blocs.every(b => b.c.every(c => niv.portes.some(p => p.c === c)))); } }
t('les images des portes', R.COULEURS.every(c => fs.existsSync('jeux/bibane/img/porte_' + c + '.webp')));
console.log(n + ' niveaux ; ' + ok + ' tests réussis, ' + ko + ' échecs'); process.exit(ko ? 1 : 0);
