// Les règles de « Mia » (Salma, ajouter ou retrancher 100) : node docs/mia/test-regles.mjs
import { NIVEAUX, serie, juste, aide, explique, etoiles, nb, centaines, reste } from '../../salma/mia/regles.js';
let ok = 0, ko = 0; const t = (nom, c) => { if(c) ok++; else { ko++; if(ko < 30) console.log('ÉCHEC', nom); } };
const SANS = /undefined|NaN|null|\[object/;
for(const N of NIVEAUX) for(let g = 1; g <= 300; g++){
  const L = serie(N.id, g * 7919);
  t(`niveau ${N.id} : ${N.n} questions`, L.length === N.n);
  t(`niveau ${N.id} : pas de doublon`, new Set(L.map(q => q.texte)).size === L.length);
  t(`niveau ${N.id} : chaque type`, [...new Set(N.types.map(x => x.replace(/[+-]$/, '')))].every(ty => L.some(q => q.type === ty)));
  for(const q of L){
    const d = q.op === '+' ? q.pas : -q.pas;
    t('calcul ' + q.texte, q.r === q.n + d);
    t('positif et ≤ 9 999 ' + q.texte, q.n > 0 && q.r > 0 && q.n <= 9999 && q.r <= 9999);
    if(N.id === 1) t('niveau 1 : seulement +', q.op === '+');
    if(N.id < 4) t('niveaux 1-3 : 3 chiffres, rien ne déborde ' + q.texte, q.n >= 100 && q.n <= 999 && q.r >= 100 && q.r <= 999);
    if(q.type !== 'passe' && q.type !== 'suite' && q.type !== 'deux') t('le reste ne bouge pas ' + q.texte, reste(q.n) === reste(q.r) && Math.abs(centaines(q.n) - centaines(q.r)) === 1 && Math.floor(q.n / 1000) === Math.floor(q.r / 1000));
    if(q.type === 'passe') t('passe le millier ' + q.texte, Math.floor(q.n / 1000) !== Math.floor(q.r / 1000));
    if(q.type === 'suite'){ t('suite : 5 nombres, un trou', q.suite.length === 5 && q.suite.filter(x => x === '?').length === 1);
      const s = q.suite.map((x, i) => x === '?' ? q.bon : x); t('suite : bonds de 100 ' + q.texte, s.every((x, i) => !i || x - s[i - 1] === (q.op === '+' ? 100 : -100)) && s.every(x => x > 0)); }
    t('bonne réponse acceptée ' + q.texte, juste(q, q.demande === 'signe' ? q.bon : String(q.bon)));
    if(q.demande === 'nombre'){ t('fausse refusée', !juste(q, String(q.bon + 10)) && !juste(q, String(q.bon + 1000))); t('espaces acceptés', juste(q, nb(q.bon))); }
    if(q.demande === 'signe') t('mauvais signe refusé', !juste(q, q.bon === '+' ? '-' : '+'));
    if(q.demande === 'chiffre') t('chiffre des centaines ' + q.texte, q.chiffres[q.bon] === String(centaines(q.n)) && !juste(q, q.bon + 1));
    const a = aide(q, String(q.bon + 10)), e = explique(q);
    t('aide ' + q.texte, typeof a === 'string' && a.length > 20 && !SANS.test(a));
    t('explication ' + q.texte, e.includes(nb(q.r)) && !SANS.test(e));
    t('textes ' + q.texte, !SANS.test(q.texte + q.dit + q.rep) && q.rep.length > 5);
  }
}
const q0 = serie(2, 3).find(q => q.type === 'calc');
if(q0){ t('aide dizaines', /dizaines/.test(aide(q0, String(q0.n + (q0.op === '+' ? 10 : -10))))); t('aide unités', /unités/.test(aide(q0, String(q0.n + (q0.op === '+' ? 1 : -1))))); }
t('même graine, même série', JSON.stringify(serie(3, 42)) === JSON.stringify(serie(3, 42)));
t('étoiles', etoiles(0, 10) === 3 && etoiles(1, 10) === 3 && etoiles(3, 10) === 2 && etoiles(6, 10) === 1);
t('nb', nb(1050) === '1 050' && nb(482) === '482');
for(const N of NIVEAUX) for(const q of serie(N.id, 11).slice(0, 4)) console.log(`  [${N.id} ${q.type}] ${q.texte} → ${q.bon} | ${explique(q)}`);
console.log(`Mia : ${ok} réussis, ${ko} ratés`); process.exit(ko ? 1 : 0);
