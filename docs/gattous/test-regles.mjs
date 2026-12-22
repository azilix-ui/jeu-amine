// node docs/gattous/test-regles.mjs
import { NIVEAUX, nouvelle, compte, logique, doublons, gagne, pose, note, photo, remet, indice, revele, depense, saine, verrou, resout, geo, possibles } from '../../jeux/gattous/regles.js';
import { RESERVE } from '../../jeux/gattous/reserve.js';
let ko = 0; const t = (n, ok, x = '') => { console.log((ok ? '✓ ' : '✗ ') + n, x); if(!ok) ko++; };
for(const niv of NIVEAUX){
  const T = [], src = {}; let bon = true, vus = new Set();
  for(let k = 0; k < 40; k++){ const a = performance.now(), P = nouvelle(niv.id); T.push(performance.now() - a); src[P.source] = (src[P.source] || 0) + 1; vus.add(P.donnees.join(''));
    bon &&= P.donnees.filter(v => v).length === niv.donnees && compte(P.donnees) === 1 && saine(P) && (!niv.logique || logique(P.donnees, niv.logique)); }
  t(`${niv.id} : 40 grilles, ${niv.donnees} cases données, une seule solution`, bon, `max ${Math.max(...T).toFixed(0)} ms ${JSON.stringify(src)}`);
  t(`${niv.id} : toutes différentes`, vus.size === 40);
  t(`${niv.id} : réserve vérifiée`, RESERVE[niv.id].every(s => compte([...s].map(Number)) === 1 && [...s].filter(c => c !== '0').length === niv.donnees));
  const P = nouvelle(niv.id, { limite:-1 }); t(`${niv.id} : fabrication trop longue → réserve`, P.source === 'reserve' && compte(P.donnees) === 1 && saine(P));
}
t('le comptage s\'arrête à 2 (grille vide)', compte(Array(81).fill(0), 2) === 2);
t('grille impossible → 0 solution', compte([1, 1, ...Array(79).fill(0)]) === 0);
{ const P = nouvelle('facile'), i = P.vals.indexOf(0), d = P.donnees.findIndex(v => v), G = geo(9);
  t('indice de départ verrouillé', !pose(P, d, 5) && verrou(P, d) && !note(P, d, 3));
  const j = G.voisins[i].find(j => P.vals[j]), f = photo(P); pose(P, i, P.vals[j]); const D = doublons(P.vals); t('doublon signalé des deux côtés', D.has(i) && D.has(j)); t('pas gagné avec un doublon', !gagne(P));
  remet(P, f); t('annuler', P.vals[i] === 0 && doublons(P.vals).size === 0);
  note(P, i, 1); note(P, i, 7); t('notes : plusieurs candidats', P.notes[i] === 0b1000001); note(P, i, 1); t('notes : on enlève', P.notes[i] === 0b1000000);
  const v = G.voisins[i].find(j => !P.vals[j]); note(P, v, 7); pose(P, i, 7); t('poser un chat efface ses notes autour', P.notes[v] === 0 && P.notes[i] === 0); remet(P, f);
  const plein = P.sol.slice(); P.vals = plein; t('grille pleine et juste → gagné', gagne(P)); const a = P.donnees.map((x, k) => x ? -1 : k).filter(k => k >= 0); [P.vals[a[0]], P.vals[a[1]]] = [P.vals[a[1]], P.vals[a[0]]]; t('deux chats échangés → pas gagné', P.sol[a[0]] === P.sol[a[1]] || !gagne(P)); }
{ let sing = 0, rien = 0, vrai = true; for(let k = 0; k < 60; k++){ const P = nouvelle('difficile'); let h; while(P.vals.some(v => !v)){ h = indice(P); if(h){ sing++; vrai &&= h.v === P.sol[h.i] && h.temoins.length === 8 && h.vu.ligne.length + h.vu.colonne.length + h.vu.carre.length === 8 && new Set(h.temoins.map(j => P.vals[j])).size === 8; pose(P, h.i, h.v); } else { rien++; const i = P.vals.indexOf(0); pose(P, i, P.sol[i]); } } vrai &&= gagne(P); }
  t('coup de patte : la case n\'a qu\'un chat possible, l\'explication est complète', vrai && sing > 0 && rien > 0, `${sing} expliqués, ${rien} sans case évidente`); }
{ const P = nouvelle('facile'), f = photo(P), E = P.vals.map((v, i) => v ? -1 : i).filter(i => i >= 0); t('révéler', revele(P, E[0]) && P.indices === 2 && P.vals[E[0]] === P.sol[E[0]] && verrou(P, E[0]));
  remet(P, f); t('annuler ne rend pas l\'indice et garde la case révélée', P.indices === 2 && P.vals[E[0]] === P.sol[E[0]]); revele(P, E[1]); depense(P); t('trois indices, pas quatre', P.indices === 0 && !revele(P, E[2]) && !depense(P));
  const Q = JSON.parse(JSON.stringify(P)); t('reprise : la partie relue est la même', saine(Q) && JSON.stringify(Q) === JSON.stringify(P)); Q.vals.pop(); t('sauvegarde abîmée refusée', !saine(Q) && !saine(null)); }
{ // une erreur du joueur ne doit pas faire mentir le coup de patte
  let ok = true; for(let k = 0; k < 40; k++){ const P = nouvelle('moyen'), i = P.vals.indexOf(0); pose(P, i, P.sol[i] % 9 + 1); const h = indice(P); if(h) ok &&= h.v === P.sol[h.i]; } t('avec une erreur dans la grille, l\'indice reste juste', ok); }
console.log(ko ? ko + ' ERREUR(S)' : 'tout est bon'); process.exit(ko ? 1 : 0);
