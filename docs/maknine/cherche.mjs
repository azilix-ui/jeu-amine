// Maknine : cherche des tirs de référence pour chaque niveau, sur les valeurs qu'on peut régler avec les boutons
// (angle de -10° à 80° par pas de 2°, puissance de 20 % à 100 % par pas de 5 %), tir après tir.
// node docs/maknine/cherche.mjs [id …]  → les tirs trouvés (à recopier dans le champ ref de jeux/maknine/niveaux.js),
// le nombre de premiers tirs qui gagnent tout de suite (« faciles ») ou libèrent au moins un cerf-volant.
import { createRequire } from 'node:module';
import { NIVEAUX } from '../../jeux/maknine/niveaux.js';
import { Partie } from '../../jeux/maknine/monde.js';
const M = createRequire(import.meta.url)('../../lib/matter-0.20.0.min.js');
const ids = process.argv.slice(2);
const grille = []; for (let a = -10; a <= 80; a += 2) for (let p = 20; p <= 100; p += 5) grille.push({ angle: a, puissance: p / 100 });
function essai(niv, tirs) {
  const P = new Partie(M, niv);
  for (const t of tirs) { if (P.m.etat !== 'pret') break; P.tire(t); }
  // note : cerfs-volants libérés, puis tout ce qui a bougé autour des pinces restantes
  let h = 0; for (const p of P.w.pinces) if (!p.libre) h += Math.min(60, Math.hypot(p.b.position.x - p.x0, p.b.position.y - p.y0));
  const casse = P.niv.pieces.length + P.niv.pinces.length - P.w.corps.length;
  return { P, note: P.m.liberes * 1000 + (P.m.etat === 'gagne' ? 5000 : 0) + h + casse * 8 };
}
export const resultats = {};
for (const niv of NIVEAUX) {
  if (ids.length && !ids.includes(niv.id)) continue;
  const t0 = Date.now(); let tirs = [], fin = null, gagne1 = 0, utile1 = 0;
  for (let k = 0; k < niv.oiseaux.length; k++) {
    let best = null;
    for (const t of grille) {
      const e = essai(niv, [...tirs, t]);
      if (k === 0) { if (e.P.m.etat === 'gagne') gagne1++; if (e.P.m.liberes) utile1++; }
      if (!best || e.note > best.note) best = { ...e, t };
    }
    tirs.push(best.t); fin = best.P;
    if (fin.m.etat === 'gagne') break;
  }
  resultats[niv.id] = { tirs, etat: fin.m.etat, utilises: fin.m.utilises, gagne1, utile1 };
  console.log(niv.id, fin.m.etat, fin.m.utilises, 'oiseaux (seuils', niv.seuils.join('/') + ')', 'gagnent du 1er coup :', gagne1, 'libèrent au 1er coup :', utile1, '/', grille.length, '  ref:', JSON.stringify(tirs), ((Date.now() - t0) / 1000).toFixed(0) + ' s');
}
