// Tarsif : node docs/tarsif/test-regles.mjs   (les règles, et chacune des 75 cours est faisable)
import assert from 'node:assert';
import { depart, bouge, gagne, chemin, coincees, resous, indice, etoiles } from '../../jeux/tarsif/regles.js';
import { MONDES } from '../../jeux/tarsif/niveaux.js';
let n = 0; const ok = (v, m) => { assert.ok(v, m); n++; }, eg = (a, b, m) => { assert.deepStrictEqual(a, b, m); n++; };
let E = depart({ g:['######', '#@$ .#', '######'] }), r = bouge(E, 'd');
eg(r.ev.type, 'pousse'); eg(r.E.pousses, 1); eg(E.pousses, 0, 'l\'état d\'avant ne change pas'); r = bouge(r.E, 'd'); ok(r.ev.range && gagne(r.E)); eg(bouge(r.E, 'd').ev.raison, 'caisse-mur'); eg(bouge(E, 'h').ev.raison, 'mur');
r = bouge(r.E, 'g'); eg(r.ev.type, 'marche', 'on ne tire pas la caisse'); ok(gagne(r.E));
E = depart({ g:['#######', '#@$$..#', '#######'] }); eg(bouge(E, 'd').ev.raison, 'deux'); eg(resous(E).ok, false);
E = depart({ g:['#####', '#$  #', '# @.#', '#####'] }); eg(coincees(E), [0], 'caisse dans un coin'); eg(resous(E).ok, false); eg(indice(E).ok, false);
E = depart({ g:['######', '#    #', '#@$$ #', '# ####', '#..  #', '######'] }); ok(chemin(E, 6 + 4).length > 0); eg(chemin(E, 12 + 2), null, 'pas de chemin à travers une caisse');
E = depart({ g:['#####', '#**@#', '#####'] }); ok(gagne(E)); eg(coincees(E), []);
eg([etoiles(10, 10), etoiles(12, 10), etoiles(13, 10), etoiles(19, 10), etoiles(20, 10), etoiles(10, 10, false, true), etoiles(14, 10, true, true)], [3, 3, 2, 2, 1, 2, 3]);
const forme = g => { let L = g.map(l => l.replace('@', ' ').replace('+', '.')); const T = [], tr = a => [...a[0]].map((_, x) => a.map(l => l[x]).join('')); for(let k = 0; k < 4; k++){ L = tr(L).map(l => [...l].reverse().join('')); T.push(L.join('/'), L.map(l => [...l].reverse().join('')).join('/')); } return T.sort()[0]; };
const vus = new Set(); let lent = 0, total = 0;
for(const M of MONDES) M.niveaux.forEach((niv, i) => { const nom = M.monde + ' ' + (i + 1), D = depart(niv), nb = D.but.reduce((a, b) => a + b, 0); total++;
  eg(D.caisses.length, nb, nom + ' : autant de ronds que de caisses'); ok(D.j >= 0 && !gagne(D), nom); ok(D.w <= 9 && D.h <= 9, nom + ' tient sur un téléphone');
  D.mur.forEach((m, k) => { if(!m) for(const d of [1, -1, D.w, -D.w]) if(D.mur[k + d]) assert.ok(!D.dehors[k + d], nom + ' : cour ouverte'); });
  let S = D; for(const d of niv.sol){ const q = bouge(S, d); ok(q.ev.type !== 'bloque', nom); S = q.E; eg(coincees(S), [], nom + ' : fausse alerte « coincée »'); } ok(gagne(S), nom + ' : la solution gagne'); eg(S.pousses, niv.par, nom);
  const t = performance.now(), s = resous(D); lent = Math.max(lent, performance.now() - t); ok(s.ok && s.poussees === niv.par, nom + ' : le solveur trouve pareil');
  S = D; let k = 0; while(!gagne(S) && k++ < 80){ const a = indice(S); ok(a.ok, nom); for(const d of a.dirs) S = bouge(S, d).E; } ok(gagne(S) && S.pousses === niv.par, nom + ' : l\'aide mène au bout');
  if(M.monde === 'sfax'){ eg(D.caisses.length, 5, nom + ' : 5 caisses'); ok(D.caisses.every(c => !D.but[c]), nom + ' : aucune déjà rangée');
    const B = [...D.but.keys()].filter(k => D.but[k]), v = new Set([B[0]]), p = [B[0]]; while(p.length){ const a = p.pop(); for(const d of [1, -1, D.w, -D.w]) if(D.but[a + d] && !v.has(a + d)){ v.add(a + d); p.push(a + d); } } eg(v.size, 5, nom + ' : ronds groupés'); }
  const f = forme(niv.g); ok(!vus.has(f), nom + ' : doublon'); vus.add(f); });
eg(total, 75); console.log(n + ' vérifications, 75 cours faisables ; aide la plus lente : ' + Math.round(lent) + ' ms');
