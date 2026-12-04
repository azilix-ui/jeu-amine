/* Khayl (خيل) — le centre équestre d'Essil (04/12). Les règles, sans dessin (importables en Node : docs/khayl/test-regles.mjs).
   - 80 chevaux : les 25 chevaux des Écuries + 55 nouveaux (chevaux.js) ; 5 écuries (3 du club, 2 de propriétaires avec des box libres) ;
   - l'affiche du jour : 2 cours (matin → début d'après-midi, après-midi → soir), un moniteur ou une monitrice qui choisit la discipline,
     le cheval à monter ; l'affiche change chaque jour à 23 h 56 ;
   - la préparation : licol et longe, pansage, seller (tapis, amortisseur, selle, filet, guêtres, cloches), bombe ; puis le cours ; puis desseller et couverture ;
   - la boutique du cavalier et le sac d'équitation. */
import { CHEVAUX } from '../ecuries/data.js';
import { NOUVEAUX } from './chevaux.js';

/* ---------- le hasard, toujours le même pour une même graine ---------- */
export function hash(s){ let h = 2166136261; for(const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
export function rng(seed){ let a = hash(seed) || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];

/* ---------- les écuries et les 80 chevaux ---------- */
export const ECURIES = [
  { id:1, n:'Écurie des Jasmins', ic:'🌼', club:true, box:18, fond:'bg_ecurie1' },
  { id:2, n:'Écurie des Oliviers', ic:'🫒', club:true, box:18, fond:'bg_ecurie2' },
  { id:3, n:'Écurie des Palmiers', ic:'🌴', club:true, box:16, fond:'bg_ecurie3' },
  { id:4, n:'Écurie des Orangers', ic:'🍊', club:false, box:20, fond:'bg_ecurie4' },
  { id:5, n:'Écurie des Grenadiers', ic:'🌺', club:false, box:20, fond:'bg_ecurie5' }
];
export const ANCIENS = new Set(CHEVAUX.map(h => h.id));
export const TOUS = (() => {
  const club = [...CHEVAUX.map(h => ({ ...h, club:true })), ...NOUVEAUX.filter(h => !h.prop).map(h => ({ ...h, club:true }))];
  const prop = NOUVEAUX.filter(h => h.prop).map(h => ({ ...h, club:false }));
  let i = 0; const out = [];
  [18, 18, 16].forEach((nb, e) => { for(let b = 1; b <= nb; b++) out.push({ ...club[i++], ec:e + 1, box:b }); });
  prop.forEach((h, k) => out.push({ ...h, ec:k < 14 ? 4 : 5, box:k % 14 + 1 }));
  return out;
})();
export const PAR_ID = Object.fromEntries(TOUS.map(h => [h.id, h]));
export const BOX_LIBRES = e => ECURIES[e - 1].box - TOUS.filter(h => h.ec === e).length;

/* ---------- le jour : l'affiche change à 23 h 56 ---------- */
export const RESET_MIN = 4;   // 24 h − 23 h 56
export function jourCle(d = new Date()){ const x = new Date(d.getTime() + RESET_MIN * 60000); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; }
export function prochainReset(d = new Date()){ const x = new Date(d); x.setHours(23, 56, 0, 0); if(x <= d) x.setDate(x.getDate() + 1); return x; }
// les créneaux : 1 = matin → début d'après-midi (7 h – 14 h), 2 = après-midi → soir (14 h – 23 h 56) ; 0 = la nuit (23 h 56 – 7 h)
export const CRENEAUX = [null, { n:'Cours du matin', h:'7 h → 14 h', de:7 * 60, a:14 * 60 }, { n:'Cours de l\'après-midi', h:'14 h → soir', de:14 * 60, a:23 * 60 + 56 }];
export function creneau(d = new Date()){ const m = d.getHours() * 60 + d.getMinutes(); return m >= CRENEAUX[2].de && m < CRENEAUX[2].a ? 2 : m >= CRENEAUX[1].de && m < CRENEAUX[1].a ? 1 : 0; }

/* ---------- les moniteurs et les disciplines ---------- */
export const MONITEURS = [
  { id:'sonia', n:'Sonia', f:true, aime:['dressage', 'balade', 'saut'], dit:'Monitrice, cavalière de dressage' },
  { id:'karim', n:'Karim', f:false, aime:['saut', 'cross', 'saut'], dit:'Moniteur, ancien cavalier de concours' },
  { id:'leila', n:'Leïla', f:true, aime:['balade', 'cross', 'dressage'], dit:'Monitrice, elle adore les balades' },
  { id:'hedi', n:'Hédi', f:false, aime:['dressage', 'saut', 'balade', 'cross'], dit:'Moniteur, le plus ancien du centre' }
];
export const DISC = {
  balade:{ n:'Balade', ic:'🌿', k:'balade', d:'Une promenade dans la campagne : suivre les balises, passer le gué.' },
  saut:{ n:'Saut d\'obstacles', ic:'🚧', k:'cso', d:'Un parcours de CSO dans la carrière.' },
  dressage:{ n:'Dressage', ic:'🎩', k:'dressage', d:'Une reprise : des figures précises au pas, au trot et au galop.' },
  cross:{ n:'Cross', ic:'🌲', k:'cross', d:'Des obstacles naturels dans la campagne, et un gué.' }
};
// l'épreuve de monde.js (Écuries) selon la discipline et le niveau (1 à 3)
export function epreuve(disc, niv){
  niv = Math.max(1, Math.min(3, niv));
  if(disc === 'balade') return { id:'balade' + niv, k:'balade', nb:[6, 8, 10][niv - 1], n:'Balade', gain:[0, 0, 0, 0] };
  const id = { saut:'cso', dressage:'dres', cross:'cross' }[disc] + niv;
  return { id, k:DISC[disc].k, h:{ saut:[.55, .8, 1.05], cross:[.5, .75, .95] }[disc]?.[niv - 1], nb:{ saut:[6, 8, 10], cross:[7, 10, 13] }[disc]?.[niv - 1], gain:[0, 0, 0, 0] };
}
const AMIS = ['Yasmine', 'Rania', 'Malek', 'Ines', 'Youssef', 'Lina', 'Adam', 'Sarra', 'Aziz', 'Nour', 'Eya', 'Omar', 'Farah', 'Hamza'];
// le cheval qui va bien avec la discipline : les chevaux du club, pas trop petits pour Essil
function chevalPour(r, disc, deja){
  const k = { saut:1, cross:3, dressage:2, balade:3 }[disc];
  const ok = TOUS.filter(h => h.club && h.t >= .8 && !deja.has(h.id) && h.s[k] >= 3);
  return pick(r, ok.length ? ok : TOUS.filter(h => h.club && !deja.has(h.id)));
}
// l'affiche du jour : la même pour un joueur et un jour (le niveau du joueur règle la difficulté)
export function affiche(cle, joueur = 'Essil', niv = 1){
  const r = rng('khayl:' + cle + ':' + joueur), deja = new Set(), cours = [];
  for(const c of [1, 2]){
    const m = MONITEURS[Math.floor(r() * MONITEURS.length)];
    let disc = pick(r, m.aime); if(c === 2 && cours[0].disc === disc) disc = m.aime.find(d => d !== disc) || disc;
    const ch = chevalPour(r, disc, deja); deja.add(ch.id);
    const autres = []; const noms = [...AMIS].sort(() => r() - .5).slice(0, 5);
    for(const a of noms){ const h = chevalPour(r, disc, deja); deja.add(h.id); autres.push({ n:a, cheval:h.id }); }
    cours.push({ c, moniteur:m.id, disc, niv, cheval:ch.id, autres, ep:epreuve(disc, niv) });
  }
  return { cle, cours };
}

/* ---------- où sont les chevaux : au box, au paddock ou au pré ---------- */
export const PRES = [
  { id:'p1', n:'Paddock du sable', ic:'🟫', paddock:true, fond:'bg_paddock', max:4 },
  { id:'p2', n:'Paddock des oliviers', ic:'🫒', paddock:true, fond:'bg_paddock', max:4 },
  { id:'p3', n:'Paddock du club-house', ic:'🏠', paddock:true, fond:'bg_paddock', max:4 },
  { id:'pr1', n:'Le pré des oliviers', ic:'🌳', fond:'../ecuries/img/pre-oliviers', max:8 },
  { id:'pr2', n:'Le pré du ruisseau', ic:'💧', fond:'../ecuries/img/pre-ruisseau', max:8 },
  { id:'pr3', n:'Le grand pré', ic:'🌾', fond:'../ecuries/img/pre-grand', max:8 },
  { id:'pr4', n:'Le pré des palmiers', ic:'🌴', fond:'bg_pre4', max:8 }
];
// h : l'heure (0-23). Les chevaux sortent entre 8 h et 18 h ; ceux du cours restent à l'écurie.
export function sorties(cle, h, exclus = []){
  const out = Object.fromEntries(PRES.map(p => [p.id, []])); if(h < 8 || h >= 18) return out;
  const r = rng('pres:' + cle + ':' + (h < 13 ? 'm' : 'a')), ex = new Set(exclus);
  const cand = TOUS.filter(x => !ex.has(x.id)).sort(() => r() - .5);
  for(const x of cand){ const libres = PRES.filter(p => out[p.id].length < p.max); if(!libres.length) break; if(r() < .45){ const p = pick(r, libres); out[p.id].push(x.id); } }
  return out;
}

/* ---------- préparer le cheval ---------- */
// l'ordre pour seller ; les guêtres et les cloches pour le saut et le cross ; la couverture au retour quand il fait froid
export const MATERIEL = {
  licol:{ n:'Le licol', ic:'🪢', d:'On le met pour sortir le cheval du box et l\'attacher.' },
  longe:{ n:'La longe', ic:'➰', d:'La corde accrochée au licol pour mener le cheval.' },
  tapis:{ n:'Le tapis', ic:'🟦', d:'Il protège le dos du cheval : on le pose en premier, un peu en avant du garrot.' },
  amortisseur:{ n:'L\'amortisseur', ic:'🐑', d:'Il absorbe les chocs : sur le tapis, sous la selle.' },
  selle:{ n:'La selle', ic:'🪑', d:'On la pose doucement sur l\'amortisseur, puis on serre la sangle petit à petit.' },
  filet:{ n:'Le filet', ic:'🐴', d:'On le met en dernier : le mors dans la bouche, la têtière derrière les oreilles.' },
  guetres:{ n:'Les guêtres', ic:'🧦', d:'Elles protègent les tendons des jambes, surtout à l\'obstacle.' },
  cloches:{ n:'Les cloches', ic:'🔔', d:'Elles protègent les talons des antérieurs quand le cheval saute ou galope.' },
  bombe:{ n:'La bombe', ic:'⛑️', d:'Le casque du cavalier : obligatoire à cheval !' },
  gilet:{ n:'Le gilet de protection', ic:'🦺', d:'Il protège le dos : obligatoire en cross.' },
  couverture:{ n:'La couverture', ic:'🧣', d:'Quand il fait froid, le cheval tondu ou mouillé la porte au box ou au pré.' }
};
export function aSeller(disc){ const l = ['tapis', 'amortisseur', 'selle', 'filet']; if(disc === 'saut' || disc === 'cross') l.push('guetres', 'cloches'); return l; }
export function tenue(disc){ return disc === 'cross' ? ['bombe', 'gilet'] : ['bombe']; }
export const hiver = (d = new Date()) => [11, 0, 1].includes(d.getMonth());
// vérifie un geste de sellerie : renvoie null (bon) ou la raison
export function verifieSeller(pose, objet, disc){
  const ordre = aSeller(disc), base = ['tapis', 'amortisseur', 'selle', 'filet'];
  if(!ordre.includes(objet)) return 'inutile';
  if(pose.includes(objet)) return 'deja';
  const i = base.indexOf(objet);
  if(i > 0 && !pose.includes(base[i - 1])) return 'ordre:' + base[i - 1];
  return null;
}

/* ---------- après le cours ---------- */
export function etoiles(res){ if(!res || res.elim) return 0; return [3, 2, 1, 0][Math.min(3, res.rank)]; }
export function gain(et, aMoi = 0){ return 20 + 20 * et + 5 * aMoi; }
// le niveau monte tous les 6 cours réussis (au moins 2 étoiles)
export function niveau(reussis){ return Math.min(3, 1 + Math.floor((reussis || 0) / 6)); }

/* ---------- la boutique du cavalier et le sac ---------- */
export const BOUTIQUE = [
  { id:'sac', n:'Sac d\'équitation', p:60, cat:'sac', place:16, d:'Pour tout ranger : 16 places.' },
  { id:'grandsac', n:'Grand sac de pansage', p:140, cat:'sac', place:40, d:'Le grand sac à roulettes : 40 places.', besoin:'sac' },
  { id:'bombe', n:'Bombe en velours', p:90, cat:'tenue', d:'Ta propre bombe : tu n\'as plus besoin d\'en emprunter.' },
  { id:'gilet', n:'Gilet de protection', p:110, cat:'tenue', d:'Obligatoire en cross : le tien, à ta taille.' },
  { id:'gants', n:'Gants d\'équitation', p:25, cat:'tenue', d:'Les rênes ne glissent plus.' },
  { id:'boots', n:'Boots', p:55, cat:'tenue', d:'Des petites bottines qui tiennent la cheville.' },
  { id:'chaps', n:'Mini-chaps', p:45, cat:'tenue', d:'Avec les boots, elles protègent les mollets.' },
  { id:'bottes', n:'Bottes en cuir', p:150, cat:'tenue', d:'Les grandes bottes des concours.' },
  { id:'pantalon', n:'Pantalon d\'équitation', p:50, cat:'tenue', d:'Souple, sans couture qui frotte.' },
  { id:'polo', n:'Polo du club', p:30, cat:'tenue', d:'Bleu marine, avec le fer à cheval brodé.' },
  { id:'doudoune', n:'Doudoune d\'hiver', p:70, cat:'tenue', d:'Pour les cours de décembre.' },
  { id:'cravache', n:'Cravache', p:20, cat:'tenue', d:'Elle sert à renforcer la jambe, jamais à punir.' },
  { id:'carottes', n:'Carottes (5)', p:10, cat:'friandise', q:5, d:'La friandise préférée des chevaux.' },
  { id:'pommes', n:'Pommes (5)', p:12, cat:'friandise', q:5, d:'Coupées en quartiers.' },
  { id:'friandises', n:'Biscuits pour chevaux (10)', p:15, cat:'friandise', q:10, d:'Petits biscuits aux céréales.' },
  { id:'sucre', n:'Sucres (10)', p:8, cat:'friandise', q:10, d:'Un seul à la fois : c\'est très sucré !' }
];
export const BT = Object.fromEntries(BOUTIQUE.map(b => [b.id, b]));
export const BRAS = 2;   // sans sac, on ne peut porter que 2 choses
export function places(sac){ return sac.grandsac ? 40 : sac.sac ? 16 : BRAS; }
export function occupe(sac){ return Object.entries(sac).filter(([k, v]) => v && BT[k] && BT[k].cat !== 'sac').reduce((a, [k, v]) => a + (BT[k].cat === 'friandise' ? Math.ceil(v / BT[k].q) : 1), 0); }
// acheter : renvoie { ok, raison, sac, pieces }
export function achete(sac, pieces, id){
  const b = BT[id]; if(!b) return { ok:false, raison:'inconnu' };
  if(b.cat !== 'friandise' && b.cat !== 'sac' && sac[id]) return { ok:false, raison:'deja' };
  if(b.cat === 'sac' && sac[id]) return { ok:false, raison:'deja' };
  if(b.besoin && !sac[b.besoin]) return { ok:false, raison:'besoin' };
  if(pieces < b.p) return { ok:false, raison:'pieces' };
  const n = { ...sac };
  if(b.cat === 'friandise') n[id] = (n[id] || 0) + b.q; else n[id] = 1;
  if(b.cat !== 'sac' && occupe(n) > places(n)) return { ok:false, raison:'place' };
  return { ok:true, sac:n, pieces:pieces - b.p };
}
export const FRIANDISES = ['carottes', 'pommes', 'friandises', 'sucre'];
export const MAX_FRIANDISES = 3;   // par cheval et par jour
