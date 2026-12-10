/* Noum (10/12, pour Salma, CE2) : d'après ses leçons C57 « L'infinitif du verbe » et G5 « Le groupe sujet et le groupe verbal ».
   « L'infinitif, c'est le mot qui dort : il est en pyjama ! Il ne sait pas encore qui va l'habiller (la personne) ni quand (le temps). »
   « Le verbe conjugué, c'est le seul mot qui change si on change le temps. Qui est-ce qui + verbe ? C'est … qui : le groupe sujet. »
   Ici, sans dessin : les phrases, les niveaux, les vérifications et les aides. Importable en Node (docs/noum/test-regles.mjs). */

/* Les phrases : (complément du début,) [groupe sujet] {verbe|infinitif|futur|piège} le reste.
   Sujets toujours au singulier, 3e personne, pour que « Qui est-ce qui + verbe ? C'est … qui » sonne juste. */
export const PHRASES = [
  "[Le petit garçon] {lit|lire|lira|lu} un roman d'aventures.",
  "[Salma] {dessine|dessiner|dessinera|dessiné} un chameau sur son cahier.",
  "[Amine] {mange|manger|mangera|mangé} un makroud.",
  "[La maîtresse] {raconte|raconter|racontera|raconté} une histoire.",
  "[Le chat de Mamie] {dort|dormir|dormira|dormi} sur le tapis.",
  "[Essil] {monte|monter|montera|monté} sa jument au club.",
  "[Le pêcheur de La Goulette] {prépare|préparer|préparera|préparé} ses filets.",
  "[Papa] {boit|boire|boira|bu} un thé à la menthe.",
  "[Maman] {cueille|cueillir|cueillera|cueilli} des fleurs de jasmin.",
  "[Le TGM] {arrive|arriver|arrivera|arrivé} à Sidi Bou Saïd.",
  "[La petite fille] {chante|chanter|chantera|chanté} une chanson.",
  "[Le boulanger] {cuit|cuire|cuira|cuisait} le pain dans la tabouna.",
  "[Mon frère] {joue|jouer|jouera|jouait} au ballon.",
  "[Le marchand du souk] {vend|vendre|vendra|vendu} des oranges.",
  "[Jeddi] {plante|planter|plantera|planté} un olivier.",
  "[La cigogne] {construit|construire|construira|construisait} son nid.",
  "[Le chameau] {traverse|traverser|traversera|traversé} le désert.",
  "[Ma sœur] {écrit|écrire|écrira|écrivait} une lettre à Mamie.",
  "[Le vent] {souffle|souffler|soufflera|soufflé} sur la plage.",
  "[Nour] {finit|finir|finira|finissait} son puzzle.",
  "[Le bébé] {pleure|pleurer|pleurera|pleuré} dans son lit.",
  "[Yasmine] {prend|prendre|prendra|pris} le bus.",
  "[Le soleil] {brille|briller|brillera|brillé} sur Djerba.",
  "[Farès] {fait|faire|fera|faisait} ses devoirs.",
  "(Le matin,) [Salma] {boit|boire|boira|buvait} un verre de lait.",
  "(Au souk,) [le vieux marchand] {vend|vendre|vendra|vendait} des chéchias.",
  "(Dans le jardin,) [le petit chien] {creuse|creuser|creusera|creusé} un trou.",
  "(Ce soir,) [Mamie Zohra] {prépare|préparer|préparera|préparait} un couscous.",
  "(Sur la plage de Hammamet,) [Amine] {construit|construire|construira|construisait} un château de sable.",
  "(À l'école,) [la maîtresse de Salma] {corrige|corriger|corrigera|corrigé} les cahiers.",
  "(Chaque été,) [la famille] {part|partir|partira|parti} à Djerba.",
  "(Dans la médina,) [un artisan] {fabrique|fabriquer|fabriquera|fabriqué} une lanterne.",
];
const ARTICLES = /^(Le|La|Les|L'|Un|Une|Mon|Ma|Mes|Ton|Ta|Son|Sa|Notre|Votre|Leur|Ce|Cette)$/;

/* lire une phrase : les mots, le groupe sujet [a, b] (indices inclus), le verbe v, le complément du début c (nombre de mots) */
export function lis(s){
  const m = s.match(/^(?:\((.*?)\)\s*)?\[(.*?)\]\s*\{(.*?)\}\s*(.*)$/);
  const [, debut, gs, verbe, reste] = m, [forme, inf, fut, piege] = verbe.split('|');
  const motsD = debut ? debut.split(' ') : [], motsS = gs.split(' '), motsR = reste.split(' ');
  const mots = [...motsD, ...motsS, forme, ...motsR], a = motsD.length, b = a + motsS.length - 1, v = b + 1;
  const sansMaj = w => ARTICLES.test(w) ? w.toLowerCase() : w;
  const gsFutur = [sansMaj(motsS[0]), ...motsS.slice(1)].join(' ');
  return { s, mots, gs:[a, b], v, forme, inf, fut, piege, debut:debut || '', sujet:gs, reste,
    texte:mots.join(' '),
    demain:`Demain, ${gsFutur} ${fut} ${reste}`,                         // « le seul mot qui change si on change le temps »
    question:`Qui est-ce qui ${forme} ?`, reponse:`C'est ${gsFutur} qui ${forme}.` };
}
export const TOUTES = PHRASES.map(lis);

/* les verbes du 1er groupe pour couper radical | terminaison */
export const VERBES_ER = ['chanter', 'danser', 'jouer', 'dessiner', 'parler', 'regarder', 'marcher', 'sauter', 'porter', 'aimer', 'écouter', 'arriver', 'raconter', 'préparer', 'monter', 'planter', 'pleurer', 'briller', 'colorier', 'tomber'];
const PERS = [['je', 'e'], ['tu', 'es'], ['il', 'e'], ['elle', 'e'], ['nous', 'ons'], ['vous', 'ez'], ['ils', 'ent'], ['elles', 'ent']];
const CADRES = ['Il faut', 'On doit', 'Je peux', 'C\'est amusant de'];

export const NIVEAUX = [
  { id:1, nom:'Le verbe en pyjama', sous:'trouver l\'infinitif : « Il faut… »', n:8, type:'infinitif' },
  { id:2, nom:'Radical et terminaison', sous:'couper le verbe en deux', n:8, type:'coupe' },
  { id:3, nom:'Le verbe conjugué', sous:'le seul mot qui change avec le temps', n:8, type:'verbe' },
  { id:4, nom:'Le groupe sujet', sous:'« Qui est-ce qui… ? C\'est … qui »', n:8, type:'sujet' },
  { id:5, nom:'Le grand défi', sous:'le verbe, le sujet et l\'infinitif', n:8, type:'tout' },
];

export function hasard(graine){ let a = graine >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pioche = (r, l) => l[Math.floor(r() * l.length)];
function melange(r, l){ l = l.slice(); for(let i = l.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
const voyelle = w => /^[aeiouyéèêàâîôûh]/i.test(w);

/* le verbe « déshabillé » dans un cadre : « Je dessine sur mon cahier. → Il faut dessiner sur mon cahier. » */
export function cadre(c, inf, reste){ const de = c.endsWith(' de') && voyelle(inf) ? c.slice(0, -3) + ' d\'' : c + ' '; return { avant:de, apres:reste }; }

/* une question */
export function question(niveau, r, ph){
  const N = NIVEAUX.find(x => x.id === niveau) || NIVEAUX[0], type = N.type;
  if(type === 'coupe'){
    const inf = typeof ph === 'string' ? ph : pioche(r, VERBES_ER), rad = inf.slice(0, -2);
    const [p, t] = r() < .25 ? ['', 'er'] : pioche(r, PERS);
    const forme = rad + t, pron = p === 'je' && voyelle(forme) ? 'j\'' : p, aff = pron ? (pron.endsWith('\'') ? pron : pron + ' ') + forme : forme;
    return { niveau, type, inf, pron, forme, lettres:forme.split(''), bon:rad.length, rad, term:t,
      texte:aff, dit:`${aff}. Touche la première lettre de la terminaison.`,
      rep:`${rad} + ${t} : le radical est « ${rad} », la terminaison est « ${t} ».` };
  }
  const P = ph || pioche(r, TOUTES);
  if(type === 'infinitif'){
    const c = pioche(r, CADRES), k = cadre(c, P.inf, P.reste);
    return { niveau, type, P, cadre:c, avant:k.avant, choix:melange(r, [P.inf, P.forme, P.fut, P.piege]), bon:P.inf,
      texte:P.texte, dit:`${P.texte} Déshabille le verbe : ${c}… quoi ?`, rep:`${k.avant}${P.inf} ${P.reste} L'infinitif est « ${P.inf} ».` };
  }
  if(type === 'verbe') return { niveau, type, P, bon:P.v, texte:P.texte, dit:`${P.texte} Touche le verbe conjugué.`, rep:`Le verbe conjugué est « ${P.forme} » : ${P.demain}` };
  if(type === 'sujet') return { niveau, type, P, bon:P.gs, texte:P.texte, dit:`${P.texte} Touche tous les mots du groupe sujet.`, rep:`${P.reponse} Le groupe sujet est « ${P.sujet} ».` };
  // le grand défi : verbe, puis sujet, puis infinitif
  return { niveau, type:'tout', P, choix:melange(r, [P.inf, P.forme, P.fut, P.piege]), texte:P.texte, dit:`${P.texte} D'abord, touche le verbe conjugué.`,
    rep:`GS : « ${P.sujet} » · V : « ${P.forme} » (infinitif : ${P.inf}) · GV : « ${P.forme} ${P.reste.replace(/\.$/, '')} ».` };
}
export function serie(niveau, graine){
  const N = NIVEAUX.find(x => x.id === niveau) || NIVEAUX[0], r = hasard(graine);
  if(N.type === 'coupe') return melange(r, VERBES_ER).slice(0, N.n).map(v => question(niveau, r, v));
  let L = melange(r, TOUTES);
  if(N.type === 'sujet' || N.type === 'tout'){   // au moins 3 phrases avec un complément au début (le piège : le sujet n'est pas le premier mot)
    const avec = L.filter(p => p.debut), sans = L.filter(p => !p.debut); L = melange(r, [...avec.slice(0, 3), ...sans.slice(0, N.n - 3)]);
  }
  return L.slice(0, N.n).map(p => question(niveau, r, p));
}

/* les vérifications */
export const infBon = (q, mot) => mot === q.P.inf;
export const coupeBonne = (q, i) => i === q.bon;
export const verbeBon = (q, i) => i === q.P.v;
export function sujetBon(q, choisis){ const [a, b] = q.P.gs, s = [...new Set(choisis)].sort((x, y) => x - y); return s.length === b - a + 1 && s.every((x, k) => x === a + k); }
export const gv = P => [P.v, P.mots.length - 1];   // le groupe verbal : le verbe et tout ce qui suit (ici)

/* les aides (après une 1re erreur) et les explications (après la 2e) */
export function aide(q, rep, etape){
  const P = q.P, et = etape || q.type;
  if(et === 'infinitif'){
    if(rep === P.forme) return `« ${P.forme} » est encore habillé : il sait qui fait l'action. Mets-le en pyjama : « ${q.cadre || 'Il faut'}… »`;
    if(rep === P.fut) return `« ${P.fut} », c'est le futur : il sait quand ! L'infinitif ne sait ni qui, ni quand.`;
    return `Dis la phrase avec « ${q.cadre || 'Il faut'}… » : le verbe qui vient après est l'infinitif, le mot du dictionnaire.`;
  }
  if(et === 'coupe') return `Le radical, c'est le début qui ne change pas : regarde l'infinitif « ${q.inf} » et enlève « er ».`;
  if(et === 'verbe') return `Change le temps de la phrase : « ${P.demain} » Quel mot a changé ?`;
  if(et === 'sujet'){
    if(Array.isArray(rep) && rep.some(i => i >= P.v)) return `Le groupe sujet est avant le verbe. Pose la question : « ${P.question} »`;
    if(P.debut && Array.isArray(rep) && rep.some(i => i < P.gs[0])) return `« ${P.debut} » dit où ou quand, pas qui. Pose la question : « ${P.question} »`;
    return `Pose la question : « ${P.question} » Puis réponds : « C'est … qui ${P.forme}. »`;
  }
  return '';
}
export function explique(q, etape){
  const P = q.P, et = etape || q.type;
  if(et === 'infinitif') return `${q.avant || 'Il faut '}${P.inf} ${P.reste} L'infinitif, le mot qui dort, c'est « ${P.inf} ».`;
  if(et === 'coupe') return `${q.rad} + ${q.term} : « ${q.rad} » est le radical (il vient de « ${q.inf} »), « ${q.term} » est la terminaison.`;
  if(et === 'verbe') return `${P.demain} Seul « ${P.forme} » est devenu « ${P.fut} » : c'est le verbe conjugué.`;
  if(et === 'sujet') return `${P.question} ${P.reponse} Le groupe sujet, c'est « ${P.sujet} ».`;
  return q.rep;
}
export function etoiles(erreurs, n){ return erreurs <= 1 ? 3 : erreurs <= Math.ceil(n / 4) ? 2 : 1; }
