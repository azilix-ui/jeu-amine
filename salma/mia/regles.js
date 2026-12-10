/* Mia (10/12, pour Salma, CE2) : « Ajouter 100 ou retrancher 100 » (leçon CM 3 de sa classe).
   « 100 c'est 1 centaine. Pour ajouter 100 à un nombre, j'ajoute 1 à son chiffre des centaines. Je ne touche pas au reste. »
   Ici, sans dessin : les niveaux, les questions, les explications et les aides. Importable en Node (docs/mia/test-regles.mjs). */

export const NIVEAUX = [
  { id:1, nom:'Le chameau aux sacs', sous:'ajouter 100, avec les plaques', n:8, types:['calc+', 'calc+', 'chiffre', 'histoire+'], min:100, max:899, plaques:true },
  { id:2, nom:'Ajouter ou retrancher', sous:'+ 100 et − 100, jusqu\'à 999', n:10, types:['calc+', 'calc-', 'chiffre', 'avant', 'signe', 'histoire+', 'histoire-'], min:100, max:999 },
  { id:3, nom:'Les bonds de 100', sous:'les suites, + 200 et − 200', n:10, types:['suite', 'suite', 'deux', 'calc-', 'avant', 'signe'], min:100, max:999 },
  { id:4, nom:'Le grand défi du souk', sous:'jusqu\'à 9 999, et attention au 9 !', n:12, types:['calc+', 'calc-', 'passe', 'passe', 'mille', 'suite', 'signe', 'avant'], min:100, max:9999 },
];

export function hasard(graine){ let a = graine >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const entre = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const pioche = (r, l) => l[Math.floor(r() * l.length)];

/* écrire un nombre à la française (1 050) et le décomposer */
export const nb = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
export const centaines = n => Math.floor(n / 100) % 10;          // le chiffre des centaines
export const reste = n => n % 100;                                  // les dizaines et les unités
export const passe = (n, op) => op === '+' ? centaines(n) === 9 : centaines(n) === 0;   // le chiffre des centaines « déborde »
const mot = d => ['zéro', 'une', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix'][d];

/* un nombre « simple » : 3 chiffres, centaines de 1 à 8 (rien ne déborde, que l'on ajoute ou retranche 100) */
function simple(r, min = 100, max = 999){ let n; do{ n = entre(r, min, max); }while(centaines(n) === 0 || centaines(n) === 9 || n % 100 === 0 && r() < .7); return n; }

const SACS = [   // les petites histoires (contexte tunisien) : [texte avec {n}, question, phrase-réponse avec {r}]
  { o:'dattes', e:'🌴', plus:'Le chameau Mia porte {n} dattes. Au souk de Tozeur, on lui ajoute un sac de 100 dattes.', moins:'Le chameau Mia porte {n} dattes. Au souk de Tozeur, on vend un sac de 100 dattes.', q:'Combien de dattes porte-t-il maintenant ?', rep:'Mia porte {r} dattes.' },
  { o:'oranges', e:'🍊', plus:'Jeddi a {n} oranges au Cap Bon. Il cueille encore 100 oranges.', moins:'Jeddi a {n} oranges au Cap Bon. Il en donne 100 aux voisins.', q:'Combien d\'oranges a-t-il maintenant ?', rep:'Jeddi a {r} oranges.' },
  { o:'makrouds', e:'🍪', plus:'Mamie Zohra a fait {n} makrouds. Elle en fait encore 100.', moins:'Mamie Zohra a fait {n} makrouds. La famille en mange 100 à l\'Aïd.', q:'Combien de makrouds y a-t-il maintenant ?', rep:'Il y a {r} makrouds.' },
  { o:'passagers', e:'🚂', plus:'Dans le TGM, il y a {n} passagers. À La Marsa, 100 passagers montent.', moins:'Dans le TGM, il y a {n} passagers. À Carthage, 100 passagers descendent.', q:'Combien de passagers y a-t-il maintenant ?', rep:'Il y a {r} passagers dans le TGM.' },
  { o:'coquillages', e:'🐚', plus:'Salma a {n} coquillages. Sur la plage de Hammamet, elle en ramasse 100 de plus.', moins:'Salma a {n} coquillages. Elle en offre 100 à Amine.', q:'Combien de coquillages a-t-elle maintenant ?', rep:'Salma a {r} coquillages.' },
];

/* Une question : { type, op ('+'|'-'), n (nombre de départ), r (résultat), demande ('nombre'|'signe'|'chiffre'),
   texte (affiché), dit (lu), bon (la bonne réponse), suite?, e?, rep (phrase-réponse) } */
export function question(niveau, r, type){
  const N = NIVEAUX.find(x => x.id === niveau) || NIVEAUX[0];
  type = type || pioche(r, N.types);
  let op = type.endsWith('-') ? '-' : type.endsWith('+') ? '+' : (r() < .5 ? '+' : '-');
  if(niveau === 1) op = '+';
  const base = type.replace(/[+-]$/, '');
  let n;
  if(base === 'passe'){   // le chiffre des centaines déborde : 950 + 100 = 1 050 ; 1 030 − 100 = 930 ; 4 960 + 100 = 5 060
    n = op === '+' ? entre(r, 1, niveau >= 4 ? 8 : 0) * 1000 + 900 + entre(r, 0, 99) : entre(r, 1, niveau >= 4 ? 9 : 1) * 1000 + entre(r, 0, 99);
  } else if(base === 'mille'){   // la même règle avec les milliers : 3 482 + 100 = 3 582
    n = entre(r, 1, 9) * 1000 + simple(r);
  } else if(base === 'deux'){   // 2 centaines : le chiffre des centaines reste entre 1 et 9
    do{ n = simple(r); }while(op === '+' ? centaines(n) > 7 : centaines(n) < 3);
  } else if(base === 'suite' && niveau < 4){   // 4 bonds sans quitter les nombres à 3 chiffres
    do{ n = simple(r); }while(op === '+' ? centaines(n) > 5 : centaines(n) < 5);
  } else if(base === 'suite'){   // le grand défi : des suites avec les milliers (on peut passer le millier)
    n = entre(r, 1, 8) * 1000 + entre(r, 100, 999);
  } else n = simple(r, N.min, Math.min(N.max, 999));
  if(op === '-' && n < 200 && !['passe', 'deux', 'suite'].includes(base)) n += 100 * entre(r, 1, 7);   // le résultat garde 3 chiffres
  const pas = base === 'deux' ? 200 : 100, res = op === '+' ? n + pas : n - pas;
  const S = op === '+' ? '+' : '−', q = { niveau, type:base, op, pas, n, r:res };
  if(base === 'chiffre'){
    const s = String(n);
    return { ...q, demande:'chiffre', chiffres:s.split(''), bon:s.length - 3,
      texte:`${nb(n)} ${S} 100 : quel chiffre change ?`, dit:`On ${op === '+' ? 'ajoute' : 'enlève'} 100 à ${n}. Touche le chiffre qui change.`, rep:`C'est le chiffre des centaines : ${nb(n)} ${S} 100 = ${nb(res)}.` };
  }
  if(base === 'avant'){   // ? + 100 = r  (on remonte : on fait l'inverse)
    return { ...q, demande:'nombre', bon:n, gauche:'?', texte:`? ${S} 100 = ${nb(res)}`, dit:`Quel nombre, ${op === '+' ? 'plus' : 'moins'} 100, égale ${res} ?`, rep:`${nb(n)} ${S} 100 = ${nb(res)}.` };
  }
  if(base === 'signe'){
    return { ...q, demande:'signe', bon:op, texte:`${nb(n)} ? 100 = ${nb(res)}`, dit:`${n}, et 100, égale ${res}. J'ai ajouté ou j'ai enlevé ?`, rep:`${nb(n)} ${S} 100 = ${nb(res)} : ${op === '+' ? 'j\'ai ajouté' : 'j\'ai enlevé'} 1 centaine.` };
  }
  if(base === 'suite'){   // une suite de bonds de 100 avec un trou
    const L = [0, 1, 2, 3, 4].map(i => op === '+' ? n + 100 * i : n - 100 * i);
    const k = entre(r, 1, 4), bon = L[k];
    return { ...q, demande:'nombre', bon, suite:L.map((x, i) => i === k ? '?' : x), trou:k, n:L[k - 1], r:bon,
      texte:L.map((x, i) => i === k ? '?' : nb(x)).join(' → '), dit:`Les bonds de ${op === '+' ? 'plus' : 'moins'} 100. Quel nombre manque ?`, rep:`${nb(L[k - 1])} ${S} 100 = ${nb(bon)}.` };
  }
  if(base === 'histoire'){
    const H = pioche(r, SACS);
    return { ...q, demande:'nombre', bon:res, e:H.e, texte:H[op === '+' ? 'plus' : 'moins'].replace('{n}', nb(n)) + ' ' + H.q,
      dit:H[op === '+' ? 'plus' : 'moins'].replace('{n}', n) + ' ' + H.q, calcul:`${nb(n)} ${S} 100 = ?`, rep:H.rep.replace('{r}', nb(res)) };
  }
  // calc, deux, passe, mille
  return { ...q, demande:'nombre', bon:res, texte:`${nb(n)} ${S} ${pas} = ?`, dit:`${n} ${op === '+' ? 'plus' : 'moins'} ${pas}.`, rep:`${nb(n)} ${S} ${pas} = ${nb(res)}.` };
}

export function serie(niveau, graine){   // les questions d'un niveau : chaque type au moins une fois, puis au hasard, sans doublon
  const N = NIVEAUX.find(x => x.id === niveau) || NIVEAUX[0], r = hasard(graine), L = [], vus = new Set();
  const types = [...new Set(N.types)];
  while(types.length < N.n) types.push(pioche(r, N.types));
  for(let i = types.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [types[i], types[j]] = [types[j], types[i]]; }
  for(const t of types){ let q, k = 0; do{ q = question(niveau, r, t); k++; }while(vus.has(q.texte) && k < 30); vus.add(q.texte); L.push(q); }
  return L;
}

export function juste(q, rep){
  if(q.demande === 'signe') return rep === q.bon;
  if(q.demande === 'chiffre') return Number(rep) === q.bon;
  return Number(String(rep).replace(/\D/g, '')) === q.bon;
}

/* l'aide après une première erreur (elle fait réfléchir sans donner la réponse) */
export function aide(q, rep){
  const S = q.op === '+' ? 'ajoute' : 'enlève', base = q.type;
  if(q.demande === 'signe') return q.r > q.n ? `Regarde le chiffre des centaines : il est passé de ${centaines(q.n)} à ${centaines(q.r)}. Le nombre est devenu plus grand, ou plus petit ?` : `Le nombre est devenu plus petit : ${nb(q.r)} est plus petit que ${nb(q.n)}. Alors j'ai ajouté, ou j'ai enlevé ?`;
  if(q.demande === 'chiffre') return `100, c'est 1 centaine. Cherche le chiffre des centaines : c'est le 3e chiffre en partant de la droite.`;
  if(base === 'avant') return `On remonte : pour trouver le nombre de départ, je fais l'inverse. ${nb(q.r)} ${q.op === '+' ? '−' : '+'} 100 = ?`;
  if(base === 'suite') return `Chaque bond ${q.op === '+' ? 'ajoute' : 'enlève'} 1 centaine : regarde le nombre juste avant le « ? » et ${q.op === '+' ? 'ajoute 1 à' : 'enlève 1 à'} son chiffre des centaines.`;
  if(base === 'deux') return `200, c'est 2 centaines : fais deux bonds de 100. ${q.op === '+' ? 'J\'ajoute 2' : 'J\'enlève 2'} au chiffre des centaines.`;
  const v = Number(String(rep).replace(/\D/g, '')), e = Math.abs(v - q.r), d = Math.abs(v - q.n);
  if(d === 10 || e === 90 || e === 110) return `Tu as changé le chiffre des dizaines ! 100, c'est 1 centaine : c'est le chiffre des centaines qui change.`;
  if(d === 1 || e === 99 || e === 101) return `Tu as changé le chiffre des unités ! 100, c'est 1 centaine : c'est le chiffre des centaines qui change.`;
  if(d === 1000 || e === 900 || e === 1100) return `Tu as changé le chiffre des milliers ! 100, c'est 1 centaine, pas 1 millier.`;
  if(v === q.n) return `Ton nombre n'a pas bougé : il faut ${q.op === '+' ? 'ajouter' : 'enlever'} 1 centaine.`;
  if(passe(q.n, q.op)) return q.op === '+' ? `Il y a déjà ${mot(9)} centaines : 9 + 1 = 10 centaines, et 10 centaines, c'est 1 millier !` : `Il n'y a pas de centaine à enlever : je casse 1 millier en 10 centaines. 10 − 1 = 9 centaines.`;
  return `100, c'est 1 centaine. J'${S} 1 au chiffre des centaines de ${nb(q.n)} (le ${centaines(q.n)}). Je ne touche pas au reste.`;
}

/* l'explication complète (montrée après la 2e erreur, et dans la leçon) */
export function explique(q){
  const S = q.op === '+' ? '+' : '−', c = centaines(q.n);
  if(q.demande === 'signe') return `${nb(q.n)} ${S} 100 = ${nb(q.r)} : le chiffre des centaines passe de ${c} à ${centaines(q.r)}, ${q.op === '+' ? 'j\'ai ajouté' : 'j\'ai enlevé'} 1 centaine.`;
  if(q.type === 'avant') return `On fait l'inverse : ${nb(q.r)} ${q.op === '+' ? '−' : '+'} 100 = ${nb(q.n)}. Vérifie : ${nb(q.n)} ${S} 100 = ${nb(q.r)}.`;
  if(q.type === 'deux') return `200, c'est 2 centaines : ${c} ${S} 2 = ${centaines(q.r)} au chiffre des centaines. Je ne touche pas au reste : ${nb(q.n)} ${S} 200 = ${nb(q.r)}.`;
  if(passe(q.n, q.op)) return q.op === '+'
    ? `${nb(q.n)}, c'est ${Math.floor(q.n / 100)} centaines et ${reste(q.n)}. ${Math.floor(q.n / 100)} + 1 = ${Math.floor(q.r / 100)} centaines. Je ne touche pas au reste : ${nb(q.n)} + 100 = ${nb(q.r)}.`
    : `${nb(q.n)}, c'est ${Math.floor(q.n / 100)} centaines et ${reste(q.n)}. ${Math.floor(q.n / 100)} − 1 = ${Math.floor(q.r / 100)} centaines. Je ne touche pas au reste : ${nb(q.n)} − 100 = ${nb(q.r)}.`;
  return `Le chiffre des centaines de ${nb(q.n)} est ${c}. ${c} ${S} 1 = ${centaines(q.r)}. Je ne touche pas au reste : ${nb(q.n)} ${S} 100 = ${nb(q.r)}.`;
}

export function etoiles(erreurs, n){ return erreurs <= 1 ? 3 : erreurs <= Math.ceil(n / 4) ? 2 : 1; }
