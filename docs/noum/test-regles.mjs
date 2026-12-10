// Les règles de « Noum » (Salma : l'infinitif, le groupe sujet et le groupe verbal) : node docs/noum/test-regles.mjs
import { TOUTES, NIVEAUX, VERBES_ER, serie, question, hasard, infBon, coupeBonne, verbeBon, sujetBon, aide, explique, etoiles, cadre } from '../../salma/noum/regles.js';
let ok = 0, ko = 0; const t = (nom, c) => { if(c) ok++; else { ko++; if(ko < 30) console.log('ÉCHEC', nom); } };
const SANS = /undefined|NaN|null|\[|\]|\{|\}|\|/;
for(const P of TOUTES){
  t('lu ' + P.s, P.mots[P.v] === P.forme && P.gs[1] === P.v - 1 && P.mots.slice(P.gs[0], P.gs[1] + 1).join(' ') === P.sujet);
  t('4 choix différents ' + P.s, new Set([P.inf, P.forme, P.fut, P.piege]).size === 4);
  t('infinitif en -er/-ir/-re/-oir ' + P.inf, /(er|ir|re|oir)$/.test(P.inf));
  t('phrase finie par un point ' + P.s, P.texte.endsWith('.') && !SANS.test(P.texte));
  t('demain ' + P.demain, P.demain.startsWith('Demain, ') && P.demain.includes(' ' + P.fut + ' ') && !/Demain, (Le|La|Un|Une|Mon|Ma) /.test(P.demain));
  t('le sujet seul ' + P.s, sujetBon({ P }, Array.from({ length:P.gs[1] - P.gs[0] + 1 }, (_, k) => P.gs[0] + k)) && !sujetBon({ P }, [P.gs[0]].concat(P.gs[1] > P.gs[0] ? [] : [P.v])));
  t('le verbe', verbeBon({ P }, P.v) && !verbeBon({ P }, P.v - 1));
}
t('au moins 6 phrases avec complément au début', TOUTES.filter(p => p.debut).length >= 6);
t('cadre « de » + voyelle', cadre("C'est amusant de", 'écrire', '').avant === "C'est amusant d'" && cadre('Il faut', 'lire', '').avant === 'Il faut ');
for(const v of VERBES_ER) for(let g = 1; g < 30; g++){ const q = question(2, hasard(g * 31), v);
  t('coupe ' + q.texte, q.forme.slice(0, q.bon) === v.slice(0, -2) && q.forme.slice(q.bon) === q.term && coupeBonne(q, q.bon) && !coupeBonne(q, q.bon - 1)); }
for(const N of NIVEAUX) for(let g = 1; g <= 200; g++){
  const L = serie(N.id, g * 7919);
  t(`niveau ${N.id} : ${N.n} questions`, L.length === N.n);
  t(`niveau ${N.id} : pas de doublon`, new Set(L.map(q => q.texte)).size === L.length);
  if(N.type === 'sujet' || N.type === 'tout') t(`niveau ${N.id} : 3 pièges`, L.filter(q => q.P.debut).length === 3);
  for(const q of L){
    t('textes ' + q.texte, !SANS.test(q.dit + q.rep) && q.rep.length > 10);
    if(q.choix) t('choix', q.choix.length === 4 && q.choix.includes(q.P.inf) && infBon(q, q.P.inf) && !infBon(q, q.P.forme));
    const et = q.type === 'tout' ? ['verbe', 'sujet', 'infinitif'] : [q.type];
    for(const e of et){ const a = aide(q, e === 'infinitif' ? q.P && q.P.forme : e === 'sujet' ? [q.P.v] : 0, e), x = explique(q, e);
      t(`aide ${e}`, a.length > 20 && !/undefined|NaN/.test(a)); t(`explication ${e}`, x.length > 20 && !/undefined|NaN/.test(x)); }
  }
}
t('même graine', JSON.stringify(serie(4, 9).map(q => q.texte)) === JSON.stringify(serie(4, 9).map(q => q.texte)));
t('étoiles', etoiles(0, 8) === 3 && etoiles(2, 8) === 2 && etoiles(5, 8) === 1);
for(const q of serie(1, 3).slice(0, 2).concat(serie(4, 3).slice(0, 2), serie(2, 3).slice(0, 2))) console.log(`  [${q.type}] ${q.texte} → ${q.rep}`);
console.log(TOUTES.slice(24, 27).map(p => '  ' + p.demain + ' | ' + p.reponse).join('\n'));
console.log(`Noum : ${ok} réussis, ${ko} ratés`); process.exit(ko ? 1 : 0);
