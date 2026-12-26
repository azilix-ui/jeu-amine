/* Birkar : node docs/birkar/test-regles.mjs
   1. chaque niveau se gagne avec sa solution, en 3 étoiles, et la solution s'annule coup par coup ;
   2. aucun niveau n'est déjà gagné au départ ; les points restent dans le cadre du plan ;
   3. recherche complète : on essaie toutes les constructions plus courtes (jusqu'à 2 cercles, 3 avec --long) pour savoir si « max » est bien le minimum. */
import { NIVEAUX, MONDES } from '../../essil/birkar/niveaux.js';
import * as R from '../../essil/birkar/regles.js';
let ko = 0; const dit = (ok, t) => { if(!ok){ ko++; console.log('✘', t); } };
const poseTout = S => { for(let tour = 0; tour < 4; tour++){ R.tends(S); const c = R.candidats(S); if(!c.length) break; c.forEach(p => { if(Math.hypot(p.x, p.y) < 14) R.pose(S, p); }); if(S.points.length > 60) break; } R.tends(S); };
const copie = (N, cs) => { const S = R.partie(N); for(const [c, r] of cs) R.cercle(S, c, r); poseTout(S); return S; };
function mini(N, prof){ // le plus petit nombre de cercles ≤ prof qui gagne (null sinon)
  let front = [[]]; for(let n = 1; n <= prof; n++){ const suite = [], vus = new Set();
    for(const cs of front){ const S = copie(N, cs), ray = [...new Set(S.points.flatMap((a, i) => S.points.slice(i + 1).map(b => R.dist(a, b).toFixed(7))))].map(Number).filter(r => r < 9);
      for(const c of S.points) for(const r of ray){ if(cs.some(k => R.memePt(k[0], c) && Math.abs(k[1] - r) < 1e-6)) continue; const nv = [...cs, [{ x:c.x, y:c.y }, r]], cle = nv.map(k => k[0].x.toFixed(5) + ',' + k[0].y.toFixed(5) + ',' + k[1].toFixed(5)).sort().join('|'); if(vus.has(cle)) continue; vus.add(cle);
        if(R.gagne(copie(N, nv))) return n; if(n < prof) suite.push(nv); if(suite.length > 30000) return 'trop'; } }
    front = suite; } return null; }
dit(NIVEAUX.length === 24, '24 niveaux'); MONDES.forEach((m, i) => dit(NIVEAUX.filter(n => n.m === i).length === 4, m.nom + ' : 4 niveaux'));
NIVEAUX.forEach((N, i) => { const S = R.partie(N), noms = {}; R.tends(S); S.points.forEach(p => noms[p.n] = p); dit(!R.gagne(S), N.nom + ' déjà gagné');
  const P = { ...S.P }; let ext = 0; for(const c of N.sol(P)){ dit(!R.gagne(S), N.nom + ' gagné trop tôt'); const r = R.joue(S, c, noms); dit(r, `${N.nom} : coup refusé ${JSON.stringify(c)}`); if(r && c[0] === 'p'){ dit(Math.hypot(r.x - c[2], r.y - c[3]) < 1e-3, `${N.nom} : ${c[1]} mal visé ${JSON.stringify(c)}`); ext = Math.max(ext, Math.abs(r.x) / 1.35, Math.abs(r.y)); } R.tends(S); }
  dit(R.gagne(S), N.nom + ' : la solution ne gagne pas'); dit(R.etoiles(S) === 3, N.nom + ' : 3 étoiles, ' + S.cercles.length + '/' + N.max);
  dit(N.q[2].length === 2 && !N.q[2].includes(N.q[1]), N.nom + ' : question'); N.a.concat(N.t, N.vu).forEach(t => dit(t.length < 390, N.nom + ' : texte trop long'));
  const nc = S.cercles.length; while(R.defaire(S)); dit(!S.cercles.length && S.points.length === Object.keys(N.pts).length, N.nom + ' : annuler');
  const p = Math.min(N.max - 1, process.argv.includes('--long') ? 3 : 2), m = p > 0 ? mini(N, p) : null; if(m) dit(m === 'trop', `${N.nom} : possible en ${m} cercle(s), max = ${N.max}`);
  console.log(`${String(i + 1).padStart(2)} ${N.nom.padEnd(32)} ${nc} cercles, points jusqu'à ${ext.toFixed(1)}, pas mieux jusqu'à ${p}${m === 'trop' ? ' (abandonné)' : ''}`); });
console.log(ko ? ko + ' erreur(s)' : 'tout est bon'); process.exit(ko ? 1 : 0);
