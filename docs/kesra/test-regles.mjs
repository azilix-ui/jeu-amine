// node docs/kesra/test-regles.mjs : vérifie les fractions, la fiche et 4 000 séries tirées au hasard
import { createRequire } from 'module'; const require = createRequire(import.meta.url);
const K = require('../../essil/kesra/regles.js'); let ok = 0, ko = 0;
const t = (c, m) => { if(c) ok++; else { ko++; console.log('ÉCHEC :', m); } };
const { pgcd, red, egal, cmp, Rng, PARTIES, EVAL_FICHE, evalNouvelle, serie, verifie, enMots } = K;
t(pgcd(48, 72) === 24, 'pgcd'); t(egal(red([48, 72]), [2, 3]), 'red'); t(cmp([3, 4], [5, 6]) < 0, 'cmp');
t(enMots(3, 4) === 'trois quarts' && enMots(1, 2) === 'un demi' && enMots(7, 10) === 'sept dixièmes' && enMots(5, 9) === 'cinq neuvièmes' && enMots(2, 5) === 'deux cinquièmes', 'mots ' + [enMots(5, 9), enMots(2, 5)]);
// la valeur exacte de chaque question, recalculée à partir du texte quand c'est possible
const val = s => { const m = s.match(/^\[(\d+)\/(\d+)\]$/); return m ? [+m[1], +m[2]] : /^\d+$/.test(s) ? [+s, 1] : null; };
function controle(q, ou){
  t(q.t && q.type, ou + ' : question vide');
  if(q.type === 'frac'){
    if(q.entre){ const [a, b, d] = q.entre; t(verifie(q, [a * d + 1, d]).ok && !verifie(q, [a * d, d]).ok && !verifie(q, [b * d, d]).ok, ou + ' entre'); return; }
    t(q.rep[1] > 0 && Number.isInteger(q.rep[0]) && q.rep[0] >= 0, ou + ' rep ' + q.rep);
    t(verifie(q, q.rep).ok, ou + ' la réponse est refusée ' + q.t + ' ' + q.rep);
    if(q.irr){ t(pgcd(q.rep[0], q.rep[1]) === 1, ou + ' réponse pas irréductible ' + q.t + ' ' + q.rep); const v = verifie(q, [q.rep[0] * 2, q.rep[1] * 2]); t(!v.ok && v.presque, ou + ' non simplifiée acceptée'); }
    t(!verifie(q, [q.rep[0] + 1, q.rep[1]]).ok, ou + ' mauvaise réponse acceptée');
    // le texte « Calcule et simplifie : a/b op c/d » : on recalcule
    const m = q.t.match(/simplifie : (\[\d+\/\d+\]|\d+) (\+|−|×) (\[\d+\/\d+\])$/);
    if(m){ const x = val(m[1]), y = val(m[3]); const r = m[2] === '+' ? [x[0] * y[1] + y[0] * x[1], x[1] * y[1]] : m[2] === '−' ? [x[0] * y[1] - y[0] * x[1], x[1] * y[1]] : [x[0] * y[0], x[1] * y[1]];
      t(r[0] >= 0 && egal(r, q.rep), ou + ' calcul faux ' + q.t + ' → ' + q.rep); }
    const s = q.t.match(/^Simplifie au maximum : (\[\d+\/\d+\])$/); if(s) t(egal(val(s[1]), q.rep), ou + ' simplification ' + q.t);
  }
  if(q.type === 'nb'){ t(Number.isFinite(q.rep), ou + ' nb'); const m = q.t.match(/^Calcule (\[\d+\/\d+\]) de (\d+)\.$/); if(m){ const x = val(m[1]); t(Math.abs(x[0] / x[1] * +m[2] - q.rep) < 1e-9 && Number.isInteger(q.rep), ou + ' quantité ' + q.t); }
    const d = q.t.match(/décimale de (\[\d+\/\d+\])|(\[\d+\/\d+\]) en écriture décimale/); if(d){ const x = val(d[1] || d[2]); t(Math.abs(x[0] / x[1] - q.rep) < 1e-9, ou + ' décimal ' + q.t); } }
  if(q.type === 'choix'){ t(q.rep >= 0 && q.rep < q.opts.length && new Set(q.opts).size === q.opts.length, ou + ' choix ' + q.t + ' ' + q.opts);
    const m = q.t.match(/^Compare : (\[\d+\/\d+\]|\d+) … (\[\d+\/\d+\]|\d+)$/); if(m){ const c = cmp(val(m[1]), val(m[2])); t(q.opts[q.rep] === (c < 0 ? '<' : c > 0 ? '>' : '='), ou + ' comparaison ' + q.t); }
    const n = q.t.match(/n’est PAS égale à (\[\d+\/\d+\])/); if(n){ const x = val(n[1]); q.opts.forEach((o, i) => t(egal(val(o), x) === (i !== q.rep), ou + ' pas égale ' + q.t + ' ' + o)); } }
  if(q.type === 'ordre'){ t(verifie(q, q.rep).ok, ou + ' ordre'); for(let i = 1; i < q.rep.length; i++) t(cmp(q.opts[q.rep[i - 1]], q.opts[q.rep[i]]) < 0, ou + ' ordre strict'); }
}
PARTIES.forEach((P, p) => P.niveaux.forEach((N, l) => { N.fiche.forEach((q, i) => controle(q, `fiche P${p + 1} N${l + 1} #${i + 1}`));
  for(let s = 1; s <= 700; s++){ const R = Rng(s * 7919 + p * 31 + l), se = serie(p, l, R, s % 5 === 0); t(se.length >= 5 || (s % 5 === 0 && se.length >= N.fiche.length), `série courte P${p + 1}N${l + 1}`); se.forEach((q, i) => controle(q, `P${p + 1} N${l + 1} graine ${s}`)); } }));
EVAL_FICHE.forEach((q, i) => controle(q, 'éval ' + (i + 1))); t(EVAL_FICHE.reduce((a, q) => a + q.pts, 0) === 20, 'éval sur 20');
for(let s = 1; s < 300; s++){ const E = evalNouvelle(Rng(s)); E.forEach((q, i) => controle(q, 'éval nouvelle ' + s + '/' + i)); t(E.reduce((a, q) => a + q.pts, 0) === 20, 'nouvelle éval /20'); }
// la fiche : les bonnes réponses du corrigé
const fr = (p, l, i) => PARTIES[p].niveaux[l].fiche[i].rep;
t(egal(fr(1, 1, 2), [2, 3]) && egal(fr(3, 2, 0), [19, 12]) && egal(fr(3, 2, 1), [17, 24]) && egal(fr(3, 2, 2), [7, 5]) && egal(fr(3, 2, 4), [5, 12]), 'corrigés parties 2 et 4');
t(egal(fr(4, 1, 2), [1, 6]) && egal(fr(4, 2, 0), [4, 5]) && egal(fr(4, 2, 1), [1, 6]) && fr(5, 1, 1) === 45 && fr(5, 1, 2) === 175 && fr(5, 2, 0) === 12 && fr(5, 2, 1) === 5, 'corrigés parties 5 et 6');
t(egal(EVAL_FICHE[3].rep, [2, 3]) && egal(EVAL_FICHE[4].rep, [1, 6]) && EVAL_FICHE[5].rep === 135 && egal(EVAL_FICHE[6].rep, [3, 10]) && EVAL_FICHE[7].rep === 40, 'corrigé de l’évaluation');
console.log(ok + ' réussis, ' + ko + ' échecs'); process.exit(ko ? 1 : 0);
