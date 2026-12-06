// Maknine : chaque niveau tient debout tout seul 8 s, et ses tirs de référence gagnent avec 3 étoiles (node docs/maknine/test-niveaux.mjs)
import { createRequire } from 'node:module';
import * as R from '../../jeux/maknine/regles.js';
import { NIVEAUX, LIEUX } from '../../jeux/maknine/niveaux.js';
import { Partie, pas, rejoue } from '../../jeux/maknine/monde.js';
const M = createRequire(import.meta.url)('../../lib/matter-0.20.0.min.js');
let ok = 0, ko = 0; const t = (c, m) => { if (c) ok++; else { ko++; console.log('✗', m); } };
t(NIVEAUX.length === 12, '12 niveaux'); for (const l of LIEUX) t(NIVEAUX.filter(n => n.lieu === l.id).length === 4, '4 niveaux à ' + l.nom);
t(new Set(NIVEAUX.map(n => n.id)).size === 12, 'identifiants uniques');
t(NIVEAUX.some(n => n.oiseaux.includes('p')) && NIVEAUX.some(n => n.pieces.some(p => p.rampe)), 'oiseau lourd et rampe présents');
t(!NIVEAUX.slice(0, 3).some(n => n.oiseaux.includes('p') || n.pieces.some(p => p.rampe)), 'pas de pigeon ni de rampe dans les premiers niveaux');
for (const niv of NIVEAUX) {
  const P = new Partie(M, niv), av = P.w.corps.map(c => ({ x: c.position.x, y: c.position.y }));
  let lib = 0, cas = 0; for (let i = 0; i < 60 * 8; i++) { const e = pas(P.w); lib += e.libere.length; cas += e.casse.length; }
  const bouge = Math.max(...P.w.corps.map((c, i) => Math.hypot(c.position.x - av[i].x, c.position.y - av[i].y)));
  t(bouge < 3 && lib === 0 && cas === 0, niv.id + ' tient debout 8 s (bouge ' + bouge.toFixed(2) + ')');
  t(niv.seuils[0] <= niv.seuils[1] && niv.seuils[1] <= niv.oiseaux.length, niv.id + ' seuils cohérents');
  const r = rejoue(M, niv, niv.ref);
  t(r.etat === 'gagne' && r.etoiles === 3, niv.id + ' tirs de référence : ' + r.etat + ' ' + r.etoiles + '★ (' + r.utilises + ' oiseaux)');
  for (const p of niv.pieces) t(p.w >= 12 && p.h >= 12, niv.id + ' pièce assez épaisse');
}
console.log(ko ? `✗ ${ko} échecs, ${ok} réussites` : `✓ ${ok} vérifications des niveaux réussies`); process.exit(ko ? 1 : 0);
