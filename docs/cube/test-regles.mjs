// Les règles de « Cube » (Salma) : node docs/cube/test-regles.mjs
import { NIVEAUX, serie, probleme, hasard, schemaBon, erreurSchema, chercheBon, opBonne, resultatBon, etoiles } from '../../salma/cube/regles.js';
let ok = 0, ko = 0; const t = (nom, c) => { if(c) ok++; else { ko++; console.log('ÉCHEC', nom); } };
for(const N of NIVEAUX) for(let g = 1; g <= 200; g++){
  const L = serie(N.id, g * 7919);
  t(`niveau ${N.id} graine ${g} : ${N.n} problèmes`, L.length === N.n);
  t(`niveau ${N.id} : moitié tout / partie`, Math.abs(L.filter(p => p.type === 'tout').length - L.filter(p => p.type === 'partie').length) <= 1);
  t(`niveau ${N.id} : pas de doublon`, new Set(L.map(p => p.texte)).size === L.length);
  for(const p of L){
    const [x, y] = p.calcul, res = p.op === '+' ? x + y : x - y;
    t('calcul juste ' + p.texte, res === p.resultat && p.resultat > 0);
    t('dans les limites ' + p.texte, (p.type === 'tout' ? p.resultat : p.bas) <= N.max);
    t('les nombres sont dans le texte ' + p.texte, p.connus.every(n => p.texte.includes(String(n))));
    t('le bon schéma est accepté', schemaBon(p, { h1:p.haut[0], h2:p.haut[1], bas:p.bas }) && schemaBon(p, { h1:p.haut[1], h2:p.haut[0], bas:p.bas }));
    t('le ? en bas pour une partie est refusé', p.type === 'tout' || !schemaBon(p, { h1:p.haut[0], h2:p.bas, bas:'?' }));
    t('les nombres en bas pour le tout sont refusés', p.type === 'partie' || !schemaBon(p, { h1:p.haut[0], h2:'?', bas:p.haut[1] }));
    t('une aide pour chaque erreur', typeof erreurSchema(p, { h1:'?', h2:p.connus[0], bas:p.connus[1] }) === 'string');
    t('cherche / opération', chercheBon(p, p.type) && !chercheBon(p, p.type === 'tout' ? 'partie' : 'tout') && opBonne(p, p.type === 'tout' ? '+' : '-') && resultatBon(p, String(p.resultat)));
    t('phrase-réponse', p.rep.includes(String(p.resultat)) && !/undefined|NaN/.test(p.texte + p.question + p.rep));
  }
}
t('même graine, même série', JSON.stringify(serie(2, 42).map(p => p.texte)) === JSON.stringify(serie(2, 42).map(p => p.texte)));
t('étoiles', etoiles(0, 10) === 3 && etoiles(1, 10) === 3 && etoiles(3, 10) === 2 && etoiles(6, 10) === 1);
const ex = serie(1, 5).slice(0, 3).concat(serie(3, 5).slice(0, 2)); for(const p of ex) console.log(`  [${p.type}] ${p.texte} ${p.question} → ${p.calcul[0]} ${p.op} ${p.calcul[1]} = ${p.resultat} | ${p.rep}`);
console.log(`${ok} réussis, ${ko} ratés`); process.exit(ko ? 1 : 0);
