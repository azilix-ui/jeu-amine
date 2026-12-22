/* Les Écuries — l'élevage et les nouveaux chevaux (22/12, demandé par Essil).
   - Les poulains de 1 à 5 ans : on les adopte, ils grandissent (un an de plus tous les AGE_JOURS jours),
     on les éduque étape par étape (licol, marcher en main, donner les pieds, longe, couverture et tapis, selle, filet,
     débourrage, trot et galop, premières barres) : une séance par étape et par jour.
   - Plus de chevaux à vendre : les 27 chevaux de club de Khayl (photos essil/khayl/img) et 9 chevaux de grand prix, très chers.
   Sans dessin : testé en Node (docs/ecuries/test-elevage.mjs). */
import { NOUVEAUX } from '../khayl/chevaux.js';

export const AGE_JOURS = 4;            // un an de plus tous les 4 jours
export const JOUR = 864e5;

// les chevaux de grand prix (photos ComfyUI img/h-<id>.webp) : forts, chers, chacun son caractère
export const PRESTIGE = [
  { id:'diamant', n:'Diamant', race:'Holsteiner', robe:'bai', t:1.08, s:[4, 5, 4, 4], prix:9000, car:['courageux', 'un peu chaud'], d:'Un sauteur de Grand Prix : il n\'a jamais peur d\'une barre, mais il faut le calmer avant d\'entrer en piste.' },
  { id:'orion', n:'Orion', race:'KWPN', robe:'noir', t:1.08, s:[5, 5, 4, 4], prix:12000, car:['puissant', 'sensible'], d:'Noir avec une petite étoile. Il a gagné à l\'étranger : il comprend tout, très vite.' },
  { id:'saphira', n:'Saphira', race:'Hanovrien', robe:'alezan', t:1.06, s:[4, 4, 5, 4], prix:8000, car:['appliquée', 'gourmande'], d:'Une jument de dressage et de saut, très régulière. Elle adore les pommes.' },
  { id:'zephyr', n:'Zéphyr', race:'Trakehner', robe:'gris', t:1.05, s:[4, 4, 4, 5], prix:7000, car:['endurant', 'joueur'], d:'Léger comme le vent, il ne se fatigue jamais en cross.' },
  { id:'majeste', n:'Majesté', race:'Pure race espagnole', robe:'noir', t:1.0, s:[3, 3, 5, 5], prix:10000, car:['majestueux', 'calme'], d:'Une crinière jusqu\'à l\'épaule et des allures de danseur : le roi du dressage.' },
  { id:'cristal', n:'Cristal', race:'Akhal-Teke', robe:'dore', t:1.02, s:[5, 4, 4, 5], prix:15000, car:['rare', 'fier'], d:'Le cheval le plus cher du marchand : sa robe brille comme du métal. Il choisit sa cavalière.' },
  { id:'tempete', n:'Tempête', race:'Pur-sang anglais', robe:'alezan', t:1.06, s:[5, 3, 2, 4], prix:6000, car:['très rapide', 'nerveuse'], d:'Une ancienne jument de course : imbattable au galop, il faut des mains douces.' },
  { id:'olympe', n:'Olympe', race:'Selle français', robe:'gris', t:1.06, s:[4, 5, 4, 5], prix:11000, car:['généreuse', 'sûre'], d:'Elle a fait les championnats de France : sûre, généreuse, toujours prête.' },
  { id:'kaiser', n:'Kaiser', race:'Oldenburg', robe:'baibrun', t:1.08, s:[4, 4, 5, 4], prix:9500, car:['élégant', 'têtu'], d:'Très élégant au dressage, un peu têtu le matin : il faut le motiver.' }
];
// les chevaux de club de Khayl, à vendre ici aussi ; le prix suit leurs qualités
export const prixDe = s => Math.round(((s[0] + s[1] + s[2] + s[3]) - 7) * 170 / 50) * 50 + 150;
const CAR = ['calme', 'joueur', 'câlin', 'gourmand', 'courageux', 'curieux', 'sensible', 'malin', 'doux', 'vif'];
export const CLUB_VENTE = NOUVEAUX.filter(h => !h.prop).map((h, i) => Object.assign({}, h, { k:true, prix:prixDe(h.s), car:[CAR[i % CAR.length], CAR[(i * 3 + 4) % CAR.length]] }));

// les poulains : une photo de poulain (img/h-pou_<id>) jusqu'à 3 ans, puis de jeune cheval (img/h-jeu_<id>)
export const POULAINS = [
  { id:'pf_arabe', n:'Poulain arabe', race:'Pur-sang arabe', robe:'gris', t:.94, s:[4, 3, 4, 5], prix:500, car:['vif', 'câlin'] },
  { id:'pf_sf', n:'Poulain selle français', race:'Selle français', robe:'alezan', t:1.04, s:[4, 5, 3, 4], prix:700, car:['courageux', 'curieux'] },
  { id:'pf_frison', n:'Poulain frison', race:'Frison', robe:'noir', t:1.04, s:[2, 2, 5, 3], prix:650, car:['doux', 'majestueux'] },
  { id:'pf_hafl', n:'Poulain haflinger', race:'Haflinger', robe:'cremelave', t:.84, s:[2, 2, 3, 4], prix:300, car:['gourmand', 'calme'] },
  { id:'pf_appa', n:'Poulain appaloosa', race:'Appaloosa', robe:'tachete', t:.95, s:[4, 3, 2, 4], prix:450, car:['joueur', 'malin'] },
  { id:'pf_conne', n:'Poulain connemara', race:'Connemara', robe:'isabelle', t:.86, s:[2, 4, 3, 4], prix:350, car:['sauteur', 'gentil'] },
  { id:'pf_pre', n:'Poulain andalou', race:'Pure race espagnole', robe:'gris', t:1.0, s:[3, 3, 5, 4], prix:800, car:['sensible', 'artiste'] },
  { id:'pf_quarter', n:'Poulain quarter', race:'Quarter Horse', robe:'palomino', t:.95, s:[5, 2, 2, 3], prix:450, car:['rapide', 'cool'] }
];
// le prix d'un poulain selon son âge (plus il est vieux, plus il coûte : il a déjà grandi)
export const prixPoulain = (p, age) => Math.round(p.prix * (1 + .35 * (age - 1)) / 10) * 10;

// les étapes de l'éducation : âge minimum, nombre de séances, étapes à finir avant
export const ETAPES = [
  { id:'licol', ic:'🪢', n:'Accepter le licol', age:1, fois:3, need:[], d:'Le caresser doucement, puis lui passer le licol sans lui faire peur.' },
  { id:'main', ic:'🚶', n:'Marcher en main', age:1, fois:3, need:['licol'], d:'Marcher à côté de lui, à sa hauteur, ni trop vite ni trop lentement.' },
  { id:'pieds', ic:'🦶', n:'Donner les pieds', age:1, fois:3, need:['licol'], d:'Caresser la jambe, puis lever chaque pied : il faudra le curer et le ferrer plus tard.' },
  { id:'longe', ic:'🔄', n:'Travail à la longe', age:2, fois:4, need:['main'], d:'Il tourne autour de toi sur un grand cercle, bien régulier.' },
  { id:'couverture', ic:'🧣', n:'La couverture et le tapis', age:2, fois:3, need:['licol'], d:'Il découvre qu\'on peut poser des choses sur son dos.' },
  { id:'selle', ic:'💺', n:'Porter la selle', age:3, fois:3, need:['longe', 'couverture'], d:'Tapis, puis selle, sangler tout doucement, un trou à la fois.' },
  { id:'filet', ic:'🎗️', n:'Le mors et le filet', age:3, fois:3, need:['licol'], d:'Il apprend à garder le mors dans la bouche.' },
  { id:'debourrage', ic:'🧒', n:'Le débourrage : monter dessus au pas', age:3, fois:3, need:['selle', 'filet'], ride:'pas', d:'Le grand jour : on monte sur son dos pour la première fois, au pas, dans le petit rectangle.' },
  { id:'allures', ic:'🌀', n:'Le trot et le galop montés', age:4, fois:4, need:['debourrage'], ride:'allures', d:'Pas, trot et galop sur la piste, des cercles : il devient un cheval de selle.' },
  { id:'barres', ic:'🚧', n:'Les premières barres', age:4, fois:3, need:['allures'], ride:'barres', d:'De toutes petites barres, pour lui apprendre à sauter.' },
  { id:'pret', ic:'🏅', n:'Prêt pour les concours', age:5, fois:1, need:['barres'], ride:'barres', d:'Un dernier petit parcours : il est prêt pour les concours !' }
];
export const ETAPE = Object.fromEntries(ETAPES.map(e => [e.id, e]));
export const cleJour = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

// l'âge en années (avec virgule) : p = { age0, ne }
export function age(p, now = Date.now()){ return Math.min(25, p.age0 + Math.max(0, now - p.ne) / (AGE_JOURS * JOUR)); }
export const faite = (p, id) => (p.seances && p.seances[id] || 0) >= ETAPE[id].fois;
export const monte = p => faite(p, 'debourrage');          // on peut le monter (cours, balades)
export const pretConcours = p => faite(p, 'pret');          // il peut faire des concours
// peut-on faire une séance de cette étape aujourd'hui ? null = oui, sinon la raison
export function possible(p, id, now = Date.now()){
  const e = ETAPE[id]; if(!e) return 'Étape inconnue';
  if(faite(p, id)) return 'Déjà appris ✔';
  const a = age(p, now); if(a < e.age) return `Il est trop jeune : il faut ${e.age} an${e.age > 1 ? 's' : ''} (il a ${Math.floor(a)} an${a >= 2 ? 's' : ''})`;
  const manque = e.need.filter(n => !faite(p, n)); if(manque.length) return 'D\'abord : ' + manque.map(n => ETAPE[n].n.toLowerCase()).join(', ');
  if(p.jour && p.jour[id] === cleJour(now)) return 'Une séance par jour pour cette étape : il doit se reposer. Reviens demain !';
  return null;
}
// une séance réussie
export function seance(p, id, now = Date.now()){ const r = possible(p, id, now); if(r) return { ok:false, raison:r };
  p.seances = p.seances || {}; p.jour = p.jour || {}; p.seances[id] = (p.seances[id] || 0) + 1; p.jour[id] = cleJour(now);
  return { ok:true, fini:faite(p, id), reste:ETAPE[id].fois - p.seances[id] }; }
// ses qualités grandissent avec l'âge et l'éducation (sur 1 à 5)
export function stats(base, p, now = Date.now()){ const a = age(p, now), n = ETAPES.filter(e => faite(p, e.id)).length;
  const k = Math.min(1, .45 + .07 * Math.min(4, a - 1) + .035 * n); return base.s.map(v => Math.max(1, Math.round(v * k))); }
// la taille du modèle 3D : un poulain d'un an fait 62 % de l'adulte
export const taille = (base, p, now = Date.now()) => +(base.t * (.62 + .38 * Math.min(1, (age(p, now) - 1) / 3))).toFixed(3);
export const photoDe = (base, p, now = Date.now()) => (age(p, now) < 3 ? 'pou_' : 'jeu_') + base.id;
