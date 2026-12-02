/* Cube (02/12, pour Salma, CE2) : le schéma en barres, « rechercher le tout ou une partie » (leçon P3 de sa classe).
   Ici, sans dessin : les niveaux, les problèmes (contextes tunisiens), et la vérification de chaque étape. Importable en Node
   (docs/cube/test-regles.mjs). Un problème a toujours deux parties (en haut) et le tout (en bas) :
     - on cherche LE TOUT  → les deux parties sont connues → addition    (a + b = ?)
     - on cherche UNE PARTIE → le tout et une partie sont connus → soustraction (T − a = ?) */

export const NIVEAUX = [
  { id:1, nom:'Les petits cubes', sous:'des nombres jusqu\'à 20, avec les cubes', max:20, min:3, n:8, cubes:true },
  { id:2, nom:'Les réglettes deviennent des barres', sous:'des nombres jusqu\'à 100', max:100, min:12, n:10 },
  { id:3, nom:'Les grands nombres', sous:'des nombres jusqu\'à 1 000', max:1000, min:120, n:10 },
  { id:4, nom:'Le grand défi du souk', sous:'tout mélangé, jusqu\'à 1 000', max:1000, min:12, n:12 },
];

export function hasard(graine){ let a = graine >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const entre = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const pioche = (r, l) => l[Math.floor(r() * l.length)];
const de = o => (/^[aeiouyéèh]/i.test(o) ? 'd\'' : 'de ') + o;   // combien d'olives, combien de dattes

const NOMS = ['Salma', 'Essil', 'Amine', 'Nour', 'Yasmine', 'Farès', 'Jeddi', 'Mamie Zohra'];
const PAIRES = [['Salma', 'Amine'], ['Essil', 'Salma'], ['Nour', 'Yasmine'], ['Farès', 'Amine'], ['Salma', 'Nour'], ['Yasmine', 'Essil']];
const OBJETS = [
  { o:'dattes', e:'🌴' }, { o:'makrouds', e:'🍪' }, { o:'fleurs de jasmin', e:'🌼' }, { o:'oranges', e:'🍊' }, { o:'coquillages', e:'🐚' },
  { o:'billes', e:'🔵' }, { o:'cartes', e:'🃏' }, { o:'cubes', e:'🧊' }, { o:'timbres', e:'✉️' }, { o:'perles', e:'📿' }, { o:'figues', e:'🟣' }, { o:'olives', e:'🫒' },
];
const LIEUX = [   // pour « dans deux… » : [les deux, le premier, l'autre]
  ['ses deux poches', 'une poche', 'l\'autre poche'], ['ses deux paniers', 'un panier', 'l\'autre panier'], ['ses deux boîtes', 'une boîte', 'l\'autre boîte'],
  ['ses deux couffins', 'un couffin', 'l\'autre couffin'], ['ses deux sacs', 'un sac', 'l\'autre sac'],
];

/* Les modèles de problèmes. Chacun renvoie le texte, la question, la phrase-réponse, et l'ordre des nombres dans le texte. */
const TOUT = [
  (r, a, b) => { const [p, q] = pioche(r, PAIRES), { o, e } = pioche(r, OBJETS);
    return { e, texte:`${p} a ${a} ${o}. ${q} a ${b} ${o}.`, question:`Combien ${de(o)} ont-ils ensemble ?`, rep:x => `Ils ont ${x} ${o} ensemble.`, etiq:[p, q, 'ensemble'] }; },
  (r, a, b) => { const { o, e } = pioche(r, [OBJETS[0], OBJETS[3], OBJETS[10], OBJETS[11]]), qui = pioche(r, ['Jeddi', 'Mamie Zohra', 'Papa']);
    return { e, texte:`${qui} a cueilli ${a} ${o} le matin et ${b} ${o} l'après-midi.`, question:`Combien ${de(o)} a-t-il cueilli en tout ?`.replace('a-t-il', qui === 'Mamie Zohra' ? 'a-t-elle' : 'a-t-il'), rep:x => `${qui} a cueilli ${x} ${o} en tout.`, etiq:['le matin', 'l\'après-midi', 'en tout'] }; },
  (r, a, b) => { const { o, e } = pioche(r, OBJETS);
    return { e, texte:`Dans le premier panier du souk, il y a ${a} ${o}. Dans le deuxième, il y en a ${b}.`, question:`Combien ${de(o)} y a-t-il dans les deux paniers ?`, rep:x => `Il y a ${x} ${o} dans les deux paniers.`, etiq:['1er panier', '2e panier', 'les deux'] }; },
  (r, a, b) => ({ e:'🧒', texte:`Dans la classe de Salma, il y a ${a} filles et ${b} garçons.`, question:`Combien d'élèves y a-t-il dans la classe ?`, rep:x => `Il y a ${x} élèves dans la classe.`, etiq:['filles', 'garçons', 'élèves'] }),
  (r, a, b) => ({ e:'🐟', texte:`À La Goulette, un pêcheur a pris ${a} poissons le matin et ${b} poissons le soir.`, question:`Combien de poissons a-t-il pris dans la journée ?`, rep:x => `Il a pris ${x} poissons dans la journée.`, etiq:['le matin', 'le soir', 'la journée'] }),
];
const PARTIE = [
  (r, T, a) => { const qui = pioche(r, NOMS.slice(0, 6)), [deux, un, autre] = pioche(r, LIEUX), { o, e } = pioche(r, OBJETS);
    return { e, texte:`${qui} a ${T} ${o} en tout dans ${deux}. Il y a ${a} ${o} dans ${un}.`, question:`Combien ${de(o)} y a-t-il dans ${autre} ?`, rep:x => `Il y a ${x} ${o} dans ${autre}.`, etiq:[un.replace(/^une? /, ''), autre.replace(/^l'/, ''), 'en tout'] }; },
  (r, T, a) => ({ e:'🧒', texte:`Dans l'école, il y a ${T} élèves. ${a} sont des filles.`, question:`Combien de garçons y a-t-il ?`, rep:x => `Il y a ${x} garçons.`, etiq:['filles', 'garçons', 'élèves'] }),
  (r, T, a) => ({ e:'🧢', texte:`Au souk, le marchand avait ${T} chéchias. Il en a vendu ${a}.`, question:`Combien de chéchias lui reste-t-il ?`, rep:x => `Il lui reste ${x} chéchias.`, etiq:['vendues', 'qui restent', 'au début'] }),
  (r, T, a) => { const { o, e } = pioche(r, OBJETS), [p, q] = pioche(r, PAIRES);
    return { e, texte:`Sur la table, il y a ${T} ${o}. ${a} ${o} sont à ${p}, les autres sont à ${q}.`, question:`Combien ${de(o)} sont à ${q} ?`, rep:x => `${x} ${o} sont à ${q}.`, etiq:[p, q, 'en tout'] }; },
  (r, T, a) => ({ e:'🚂', texte:`Dans le TGM, il y a ${T} passagers. ${a} passagers sont assis.`, question:`Combien de passagers sont debout ?`, rep:x => `${x} passagers sont debout.`, etiq:['assis', 'debout', 'passagers'] }),
];

/* Un problème : { type:'tout'|'partie', e, texte, question, connus:[n1, n2] (dans l'ordre du texte), haut:[a, b] (b = '?' pour une partie), bas:T ou '?',
   op:'+'|'-', calcul:[x, y], resultat, rep (phrase-réponse), etiq } */
export function probleme(niveau, r, type){
  const N = NIVEAUX.find(n => n.id === niveau) || NIVEAUX[0];
  type = type || (r() < .5 ? 'tout' : 'partie');
  const max = N.max, min = N.min;
  let T, a, b;
  do{ T = entre(r, Math.max(min * 2, Math.floor(max * .35)), max); a = entre(r, Math.max(1, Math.floor(T * .2)), Math.floor(T * .8)); b = T - a; }while(a < 1 || b < 1 || a === b);
  if(type === 'tout'){
    const m = pioche(r, TOUT)(r, a, b);
    return { niveau, type, ...m, connus:[a, b], haut:[a, b], bas:'?', op:'+', calcul:[a, b], resultat:T, rep:m.rep(T) };
  }
  const m = pioche(r, PARTIE)(r, T, a);
  return { niveau, type, ...m, connus:[T, a], haut:[a, '?'], bas:T, op:'-', calcul:[T, a], resultat:b, rep:m.rep(b) };
}
export function serie(niveau, graine){   // les problèmes d'un niveau : moitié « le tout », moitié « une partie », mélangés, sans doublon
  const N = NIVEAUX.find(n => n.id === niveau) || NIVEAUX[0], r = hasard(graine), L = [], vus = new Set();
  const types = Array.from({ length:N.n }, (_, i) => i % 2 ? 'partie' : 'tout');
  for(let i = types.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [types[i], types[j]] = [types[j], types[i]]; }
  for(const t of types){ let p, k = 0; do{ p = probleme(niveau, r, t); k++; }while(vus.has(p.texte) && k < 20); vus.add(p.texte); L.push(p); }
  return L;
}

/* ---------- la vérification des étapes ---------- */
export const chercheBon = (p, rep) => rep === p.type;   // 'tout' ou 'partie'
// le schéma rempli par l'enfant : { h1, h2, bas } (des nombres ou '?') ; les deux cases du haut peuvent être échangées
export function schemaBon(p, s){
  const haut = [s.h1, s.h2].map(String).sort().join('|'), attendu = p.haut.map(String).sort().join('|');
  return haut === attendu && String(s.bas) === String(p.bas);
}
export function erreurSchema(p, s){   // une phrase pour aider, selon l'erreur
  if(p.type === 'tout'){
    if(String(s.bas) !== '?') return 'On cherche le tout : le « ? » va dans la grande barre du bas. Les deux parties connues vont en haut.';
    return 'Les deux nombres du problème sont les deux parties : ils vont dans les barres du haut.';
  }
  if(String(s.bas) === '?') return 'Le tout est connu ici : ' + p.bas + ' va dans la grande barre du bas. On cherche une partie : le « ? » va en haut.';
  if(String(s.bas) !== String(p.bas)) return p.bas + ', c\'est le tout (tout ensemble) : il va dans la grande barre du bas.';
  return 'En haut, il y a la partie connue (' + p.haut[0] + ') et la partie qu\'on cherche (« ? »).';
}
export const opBonne = (p, op) => op === p.op;
export const resultatBon = (p, n) => Number(n) === p.resultat;
export function etoiles(erreurs, n){ return erreurs <= 1 ? 3 : erreurs <= Math.ceil(n / 4) ? 2 : 1; }
