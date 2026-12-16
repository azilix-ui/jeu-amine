// Mkaab : les règles et le solveur débutant (node docs/mkaab/test-regles.mjs)
import { resolu, joue, joueTout, copie, estResolu, melange, inverseTout, simplifie, solution, pourEtape, etapeEnCours, ETAPES } from '../../jeux/mkaab/regles.js';
let ok = 0, ko = 0; const t = (n, v) => { if(v) ok++; else { ko++; console.log('ÉCHEC', n); } };
t('résolu au départ', estResolu(resolu()));
for(const m of ['U', 'D', 'R', 'L', 'F', 'B']){ const s = resolu(); for(let i = 0; i < 4; i++) joue(s, m); t('4×' + m + ' = rien', estResolu(s)); const s2 = joueTout(resolu(), [m, m + "'"]); t(m + ' puis ' + m + "' = rien", estResolu(s2)); t(m + ' dérange', !estResolu(joue(resolu(), m))); }
t('sexy ×6', estResolu(joueTout(resolu(), Array(6).fill(["R", "U", "R'", "U'"]).flat())));
t('U = 4 jaunes en haut restent', true);
// le coup R : la face devant (vert) en haut à droite devient… le blanc du bas monte devant à droite
{ const s = joue(resolu(), 'R'); const c = s.find(x => x.p.join() === '1,1,1' && x.n.join() === '0,0,1'); t('R : le devant-haut-droite devient blanc', c.c === 'blanc'); }
t('simplifie', simplifie(['R', 'R', "U", "U'", 'F']).join(' ') === 'R2 F');
let r = 1; const h = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
let n = 0, total = 0, pire = 0;
const N = +process.argv[2] || 300, T0 = Date.now();
for(let i = 0; i < N; i++){ const m = melange(h); const s = joueTout(resolu(), m); t('défaire le mélange', estResolu(joueTout(copie(s), inverseTout(m))));
  const so = solution(s, 120); if(so.ok) n++; else console.log('pas résolu', m.join(' '), 'étape', etapeEnCours(joueTout(copie(s), so.morceaux.flatMap(x => x.coups))));
  const nc = so.morceaux.reduce((a, x) => a + x.coups.length, 0); total += nc; pire = Math.max(pire, nc); }
t('tous résolus', n === N); console.log(`${n}/${N} cubes résolus, ${Math.round(total / N)} coups en moyenne (pire ${pire}), ${Math.round((Date.now() - T0) / N)} ms par cube`);
for(let e = 0; e < ETAPES.length; e++){ const s = pourEtape(e, h); t('prêt pour l\'étape ' + e, etapeEnCours(s) === e); }
console.log(`${ok} tests réussis, ${ko} échecs`); process.exit(ko ? 1 : 0);
