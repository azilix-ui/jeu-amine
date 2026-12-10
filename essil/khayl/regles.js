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
export function epreuve(disc, niv, o = {}){
  niv = Math.max(1, Math.min(3, niv));
  // 06/12 (demande d'Essil) : des cours plus longs ; en saut, une détente puis des barres de plus en plus hautes ; un cross différent chaque jour
  // 10/12 (Essil : « des séances un peu plus longues ») : balade 12-18 balises, saut 10-13 obstacles, cross 12-18 ; Amine (o.petit) garde des cours courts
  const court = n => o.petit ? Math.max(6, Math.round(n * .65)) : n;
  if(disc === 'balade') return { id:'balade' + niv, k:'balade', nb:court([12, 15, 18][niv - 1]), n:'Balade', gain:[0, 0, 0, 0] };
  const id = { saut:'cso', dressage:'dres', cross:'cross' }[disc] + niv, ep = { id, k:DISC[disc].k, gain:[0, 0, 0, 0] };
  if(disc === 'saut'){ const bonus = Math.min(.3, .05 * Math.floor((o.sauts || 0) / 2)); ep.nb = court([10, 12, 13][niv - 1]); ep.h = +([.7, .95, 1.15][niv - 1] + bonus).toFixed(2); ep.h0 = +([.45, .65, .85][niv - 1] + bonus).toFixed(2); ep.detente = true; }
  if(disc === 'cross'){ ep.nb = court([12, 15, 18][niv - 1]); ep.h = [.5, .75, .95][niv - 1]; ep.var = o.var || 0; }
  if(disc === 'dressage' && o.lecon != null) ep.lecon = o.lecon;
  return ep;
}
const AMIS = ['Yasmine', 'Rania', 'Malek', 'Ines', 'Youssef', 'Lina', 'Adam', 'Sarra', 'Aziz', 'Nour', 'Eya', 'Omar', 'Farah', 'Hamza'];
// le cheval qui va bien avec la discipline : les chevaux du club, pas trop petits pour Essil
// 10/12 : Salma et Amine ont aussi leur Khayl ; poneys pour eux, des cours plus simples pour Amine (5 ans)
export function profil(joueur){ const j = (joueur || '').toLowerCase();
  if(j === 'amine') return { tMin:0, tMax:.87, disc:['balade', 'saut'], nivMax:1, petit:true };
  if(j === 'salma') return { tMin:0, tMax:.96, nivMax:2 };
  return { tMin:.8, tMax:9 }; }
function chevalPour(r, disc, deja, P = profil()){
  const k = { saut:1, cross:3, dressage:2, balade:3 }[disc];
  const ok = TOUS.filter(h => h.club && h.t >= P.tMin && h.t <= P.tMax && !deja.has(h.id) && h.s[k] >= 3);
  return pick(r, ok.length ? ok : TOUS.filter(h => h.club && !deja.has(h.id)));
}
// l'affiche du jour : la même pour un joueur et un jour (le niveau du joueur règle la difficulté)
export function affiche(cle, joueur = 'Essil', niv = 1, o = {}){
  const r = rng('khayl:' + cle + ':' + joueur), deja = new Set(), cours = [], P = profil(joueur); if(P.nivMax) niv = Math.min(niv, P.nivMax);
  for(const c of [1, 2]){
    const m = MONITEURS[Math.floor(r() * MONITEURS.length)], aime = P.disc ? m.aime.filter(d => P.disc.includes(d)).concat(P.disc).filter((d, i, a) => a.indexOf(d) === i) : m.aime;
    let disc = pick(r, aime); if(c === 2 && cours[0].disc === disc) disc = aime.find(d => d !== disc) || disc;
    const ch = chevalPour(r, disc, deja, P); deja.add(ch.id);
    const autres = []; const noms = [...AMIS].sort(() => r() - .5).slice(0, 5);
    for(const a of noms){ const h = chevalPour(r, disc, deja); deja.add(h.id); autres.push({ n:a, cheval:h.id }); }
    cours.push({ c, moniteur:m.id, disc, niv, cheval:ch.id, autres, ep:epreuve(disc, niv, { var:hash(cle + ':' + c) % 4, sauts:o.sauts, lecon:o.lecon, petit:P.petit }) });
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
export function gain(et, aMoi = 0){ return 40 + 30 * et + 5 * aMoi; }   // 06/12 : les cours paient plus
export const PRIX_RESET = 100;   // remettre les cours du jour à zéro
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

/* =====================================================================
   06/12 (demandes d'Essil) : les leçons de dressage, le bénévolat, les concours
   ===================================================================== */
// La carrière de dressage (20 × 40), comme dans monde.js : on entre en A, on regarde C ; K-E-H à gauche (+X), F-B-M à droite.
const T = 9, ZT = 19;
export const LETTRES = { A:[0, -ZT], K:[T, -14], E:[T, 0], H:[T, 14], C:[0, ZT], M:[-T, 14], B:[-T, 0], F:[-T, -14], X:[0, 0] };
const TOUR = ['A', 'K', 'E', 'H', 'C', 'M', 'B', 'F'], COIN = { 'A>K':[T, -ZT], 'H>C':[T, ZT], 'C>M':[-T, ZT], 'F>A':[-T, -ZT] };
const coin = (a, b) => COIN[a + '>' + b] || COIN[b + '>' + a];
// la piste de la lettre a à la lettre b (main gauche : A K E H C… ; main droite : dans l'autre sens), coins compris ; tours = tours en plus
export function piste(a, b, droite = false, tours = 0){
  const d = droite ? 1 : -1, n = TOUR.length; let i = TOUR.indexOf(a); const pts = [LETTRES[a]]; let pas = 0;   // main gauche : C H E K A F B M (l'intérieur à gauche)
  do { const j = (i + d + n) % n, c = coin(TOUR[i], TOUR[j]); if(c) pts.push(c); pts.push(LETTRES[TOUR[j]]); i = j; pas++; if(TOUR[i] === b && tours > 0 && pas >= n){ tours--; pas = 0; } }
  while((TOUR[i] !== b || tours > 0 || pts.length < 2) && pts.length < 80);
  return pts;
}
export function cercle(cx, cz, r, a0 = 0, sens = -1, tours = 1){ const p = []; for(let i = 0; i <= 48 * tours; i++){ const a = a0 + sens * i / 48 * 6.2832; p.push([+(cx + Math.cos(a) * r).toFixed(2), +(cz + Math.sin(a) * r).toFixed(2)]); } return p; }
const ligne = (...l) => l.map(x => typeof x === 'string' ? LETTRES[x] : x);
const entree = (g = 2) => ({ txt:`Entre en A ${['', 'au pas', 'au trot', 'au galop'][g]}, tout droit sur la ligne du milieu`, g, p:[[0, -23], [0, -1]] });
const salut = (t = 'Arrêt en X : immobile 3 secondes, c\'est le salut') => ({ txt:t, halt:[0, 0] });
const arret = (l, txt, act) => ({ txt, halt:LETTRES[l], act });
// g : allure (1 pas, 2 trot, 3 galop) ; etr : 'avec' | 'sans' | 'etriv' ; assis : trot assis ; mode : 'ras' (rassemblé) | 'all' (allongé) ;
// lat : cession à la jambe (+1 le cheval glisse vers la gauche, −1 vers la droite), cap : la direction où regarde le cheval ; act : un geste à l'arrêt
export const LECONS = [
  { id:'L1', n:'Le trot enlevé et le grand cercle', ic:'🔵', but:'Bien tenir la piste, monter au trot enlevé et faire un vrai rond de 20 m.', moves:[
    entree(2), salut(), { txt:'Pars au pas vers C, puis la piste à main gauche jusqu\'à E', g:1, p:ligne('X', 'C', ...piste('C', 'E').slice(1)) },
    { txt:'En E, prends le trot enlevé : lève-toi et assieds-toi en rythme jusqu\'à A', g:2, p:piste('E', 'A') },
    { txt:'En A, un grand cercle de 20 m au trot', g:2, p:cercle(0, -10, T, -Math.PI / 2, 1) },
    { txt:'Continue au trot : F, B, M, C', g:2, p:piste('A', 'C') },
    { txt:'En C, un deuxième cercle, bien rond', g:2, p:cercle(0, 10, T, Math.PI / 2, 1) },
    { txt:'De C à E au pas, les rênes un peu plus longues', g:1, p:piste('C', 'E') },
    { txt:'Reprends le trot : E, K, A, puis la ligne du milieu', g:2, p:[...piste('E', 'A'), [0, -10], [0, -1]] }, salut('Arrêt en X et salut : bravo !') ] },
  { id:'L2', n:'Le trot sans étriers', ic:'🦶', but:'Trotter sans étriers pour trouver une bonne assiette : les jambes longues et détendues.', etriers:true, moves:[
    entree(1), salut('Arrêt en X : on se prépare'), { txt:'Au pas jusqu\'à C, puis main gauche jusqu\'à H', g:1, p:ligne('X', 'C', [T, ZT], 'H') },
    arret('H', 'Arrête-toi en H et ENLÈVE TES ÉTRIERS (bouton « Sans étriers ») : on les croise devant la selle', 'sans'),
    { txt:'Sans étriers, au pas : H, E, K. Laisse tomber les jambes', g:1, etr:'sans', p:piste('H', 'K') },
    { txt:'Toujours sans étriers, un peu de trot assis : A, F, B', g:2, etr:'sans', assis:true, p:piste('K', 'B') },
    { txt:'Sans étriers : un cercle de 20 m au trot en B', g:2, etr:'sans', assis:true, p:cercle(0, 0, T, Math.PI, -1) },
    { txt:'Sans étriers, au trot : M, C, H, E', g:2, etr:'sans', assis:true, p:piste('B', 'E') },
    { txt:'Au pas de E à A : respire, souffle', g:1, etr:'sans', p:piste('E', 'A') },
    arret('A', 'Arrête-toi en A et REPRENDS TES ÉTRIERS (bouton « Avec étriers »)', 'avec'),
    { txt:'Avec les étriers, trot enlevé : F, B, M, C', g:2, etr:'avec', p:piste('A', 'C') }, { txt:'Au pas : C puis la ligne du milieu', g:1, p:ligne('C', [0, 10], [0, 1]) }, salut('Arrêt en X et salut') ] },
  { id:'L3', n:'Les pieds dans les étrivières', ic:'🪢', but:'Les pieds glissés dans les étrivières, sans les étriers : on apprend à garder le talon bas et la jambe stable.', etriers:true, moves:[
    entree(1), salut('Arrêt en X'), { txt:'Au pas jusqu\'à C', g:1, p:ligne('X', 'C') }, arret('C', 'Va en C au pas et arrête-toi : mets tes PIEDS DANS LES ÉTRIVIÈRES (bouton)', 'etriv'),
    { txt:'Pieds dans les étrivières, au pas : C, H, E, K', g:1, etr:'etriv', p:piste('C', 'K') },
    { txt:'Au trot enlevé, pieds dans les étrivières : A, F, B, M', g:2, etr:'etriv', p:piste('K', 'M') },
    { txt:'Diagonale M, X, K au trot : change de main', g:2, etr:'etriv', p:ligne('M', 'X', 'K') },
    { txt:'Au trot : A, F, B. Talons bas !', g:2, etr:'etriv', p:piste('K', 'B') },
    { txt:'Un cercle de 20 m en B', g:2, etr:'etriv', p:cercle(0, 0, T, Math.PI, 1) },
    { txt:'Au trot, de B à M', g:2, etr:'etriv', p:piste('B', 'M') }, arret('M', 'Arrête-toi en M et REPRENDS TES ÉTRIERS', 'avec'),
    { txt:'Au trot, M, C, H, E', g:2, etr:'avec', p:piste('M', 'E') }, { txt:'En E, demi-volte vers X puis la ligne du milieu au pas', g:1, p:ligne('E', 'X') }, salut('Arrêt en X, salut') ] },
  { id:'L4', n:'Le trot de dressage (trot assis)', ic:'🎩', but:'En dressage, on trotte ASSIS : le bassin suit le dos du cheval, sans rebondir.', moves:[
    entree(2), salut(), { txt:'Au trot enlevé : C, main gauche, H, E', g:2, p:ligne('X', 'C', [T, ZT], 'H', 'E') },
    { txt:'En E, passe au TROT ASSIS (bouton « Trot assis ») jusqu\'à A', g:2, assis:true, p:piste('E', 'A') },
    { txt:'Trot assis : un cercle de 20 m en A', g:2, assis:true, p:cercle(0, -10, T, -Math.PI / 2, 1) },
    { txt:'Trot assis : F, B, M', g:2, assis:true, p:piste('A', 'M') },
    { txt:'Trot enlevé de M à H par C (bouton « Trot enlevé »)', g:2, assis:false, p:piste('M', 'H') },
    { txt:'Diagonale H, X, F au trot assis', g:2, assis:true, p:ligne('H', 'X', 'F') },
    { txt:'Main droite, au pas : A, K, E', g:1, p:piste('F', 'E', true) }, { txt:'Trot assis : E, H, C, puis la ligne du milieu', g:2, assis:true, p:[...piste('E', 'C', true), [0, 10], [0, 1]] }, salut('Arrêt en X, salut') ] },
  { id:'L5', n:'Le trot à cru', ic:'🐴', but:'Sans selle ! On sent tout le dos du cheval. On reste assis et bien droit.', cru:true, moves:[
    entree(1), salut('Arrêt en X : bien assise sur le dos du cheval'), { txt:'Au pas : C puis main gauche jusqu\'à E', g:1, p:ligne('X', 'C', [T, ZT], 'H', 'E') },
    { txt:'À cru, petit trot assis : E, K, A', g:2, assis:true, p:piste('E', 'A') },
    { txt:'Au pas de A à B : détends-toi', g:1, p:piste('A', 'B') },
    { txt:'À cru, trot assis : B, M, C', g:2, assis:true, p:piste('B', 'C') },
    { txt:'Un cercle de 20 m au trot en C', g:2, assis:true, p:cercle(0, 10, T, Math.PI / 2, 1) },
    { txt:'Au pas : H, E, K, A, puis la ligne du milieu', g:1, p:[...piste('C', 'A'), [0, -10], [0, -1]] }, salut('Arrêt en X : bravo, tu as monté à cru !') ] },
  { id:'L6', n:'La cession à la jambe', ic:'↗️', but:'Le cheval avance ET glisse de côté, la tête presque droite : on pousse avec une jambe.', moves:[
    entree(1), salut(), { txt:'Au pas : C, main gauche, H, E, K', g:1, p:ligne('X', 'C', [T, ZT], 'H', 'E', 'K') },
    { txt:'Au pas, A puis F : prépare-toi', g:1, p:piste('K', 'F') },
    { txt:'CESSION À LA JAMBE de F vers X : garde ◀ appuyé, le cheval regarde vers C et glisse à gauche', g:1, lat:1, cap:0, p:ligne('F', 'X') },
    { txt:'Tout droit au pas jusqu\'à C, puis main droite vers M', g:1, p:ligne('X', 'C', [-T, ZT], 'M') },
    { txt:'Au pas : M, B, F, A, K', g:1, p:piste('M', 'K', true).slice(0) },
    { txt:'CESSION À LA JAMBE de K vers X : garde ▶ appuyé, le cheval glisse à droite', g:1, lat:-1, cap:0, p:ligne('K', 'X') },
    { txt:'Au trot : C, main gauche, H, E', g:2, p:ligne('X', 'C', [T, ZT], 'H', 'E') },
    { txt:'Au trot : K, A, puis la ligne du milieu', g:2, p:[...piste('E', 'A'), [0, -10], [0, -1]] }, salut('Arrêt en X, salut') ] },
  { id:'L7', n:'Le galop à cru', ic:'💨', but:'Sans selle, au galop : on se laisse bercer, les épaules en arrière, les mains calmes.', cru:true, moves:[
    entree(1), salut('Arrêt en X : bien assise'), { txt:'Au trot assis : C, main gauche jusqu\'à E', g:2, assis:true, p:ligne('X', 'C', [T, ZT], 'H', 'E') },
    { txt:'En E, AU GALOP à cru jusqu\'à A', g:3, p:piste('E', 'A') },
    { txt:'Au trot : F, B', g:2, assis:true, p:piste('A', 'B') },
    { txt:'En B, au galop : un grand cercle', g:3, p:cercle(0, 0, T, Math.PI, 1) },
    { txt:'Au galop : M, C, H', g:3, p:piste('B', 'H') },
    { txt:'Au pas : E, K, A. Caresse ton cheval !', g:1, p:piste('H', 'A') }, { txt:'Au pas, la ligne du milieu', g:1, p:ligne('A', [0, -1]) }, salut('Arrêt en X : bravo !') ] },
  { id:'L8', n:'Trot rassemblé, trot allongé', ic:'🎚️', but:'Rassembler : petits pas ronds et énergiques. Allonger : de grandes foulées, sans courir.', moves:[
    entree(2), salut(), { txt:'Trot de travail : C, main gauche, H', g:2, assis:true, p:ligne('X', 'C', [T, ZT], 'H') },
    { txt:'De H à K, TROT RASSEMBLÉ (bouton « Rassembler »)', g:2, assis:true, mode:'ras', p:piste('H', 'K') },
    { txt:'Trot de travail : A, F', g:2, assis:true, mode:null, p:piste('K', 'F') },
    { txt:'Diagonale F, X, H en TROT ALLONGÉ (bouton « Allonger »)', g:2, mode:'all', p:ligne('F', 'X', 'H') },
    { txt:'Main droite, trot rassemblé : C, M, B', g:2, assis:true, mode:'ras', p:piste('H', 'B', true) },
    { txt:'Trot allongé : B, F, A', g:2, mode:'all', p:piste('B', 'A', true) },
    { txt:'Au pas : K, E, puis vers X', g:1, mode:null, p:ligne('A', [T, -ZT], 'K', 'E', 'X') }, salut('Arrêt en X, salut') ] },
  { id:'L9', n:'Le cheval se cabre sur demande', ic:'🐎', but:'Un exercice de spectacle, seulement avec le moniteur : à l\'arrêt, le cheval se lève sur ses postérieurs (la pesade).', moves:[
    entree(1), salut('Arrêt en X : on se calme'), { txt:'Au trot : C, main gauche jusqu\'à E', g:2, p:ligne('X', 'C', [T, ZT], 'H', 'E') },
    { txt:'Au pas, demi-volte vers X', g:1, p:ligne('E', 'X') },
    arret('X', 'Arrêt en X. Quand tu es immobile, demande la PESADE (bouton « Cabrer ») et penche-toi en avant', 'cabre'),
    { txt:'Bravo ! Au pas jusqu\'à C, caresse-le', g:1, p:ligne('X', 'C') },
    { txt:'Au trot : M, B, F, A', g:2, p:piste('C', 'A', true) },
    { txt:'Au pas, la ligne du milieu', g:1, p:ligne('A', [0, -1]) },
    arret('X', 'Encore une fois en X : immobile, puis « Cabrer »', 'cabre'), salut('Salut final : quelle star !') ] },
  { id:'L10', n:'La grande reprise', ic:'🏆', but:'Tout ce que tu as appris, dans une vraie reprise de dressage.', etriers:true, moves:[
    entree(2), salut(), { txt:'Trot assis : C, main gauche, H, E', g:2, assis:true, p:ligne('X', 'C', [T, ZT], 'H', 'E') },
    { txt:'Trot rassemblé : E, K, A', g:2, assis:true, mode:'ras', p:piste('E', 'A') },
    { txt:'Trot allongé : F, X, H', g:2, mode:'all', p:ligne('A', [-T, -ZT], 'F', 'X', 'H') },
    { txt:'Main droite, au pas : C, M', g:1, mode:null, p:piste('H', 'M', true) },
    { txt:'Cession à la jambe de M vers X : garde ▶ appuyé, le cheval regarde vers A', g:1, lat:-1, cap:Math.PI, p:ligne('M', 'X') },
    { txt:'Au galop : un cercle de 20 m au-dessus de X', g:3, p:[[0, 0], ...cercle(0, 10, T, -Math.PI / 2, -1)] },
    { txt:'Au trot : C, H, E, K, A', g:2, p:[[0, 1], ...piste('C', 'A')] },
    arret('A', 'Arrêt en A : enlève tes étriers', 'sans'),
    { txt:'Sans étriers, trot assis : F, B, M, C', g:2, etr:'sans', assis:true, p:piste('A', 'C') },
    arret('C', 'Arrêt en C : reprends tes étriers', 'avec'),
    { txt:'Au pas vers X', g:1, etr:'avec', p:ligne('C', 'X') },
    arret('X', 'En X : la pesade (« Cabrer »)', 'cabre'), salut('Salut final : bravo, cavalière !') ] }
];
export const LECON = Object.fromEntries(LECONS.map(l => [l.id, l]));
// la leçon du jour : la première pas encore réussie (2 étoiles et plus), sinon celle choisie
export function leconSuivante(reussies = []){ const l = LECONS.find(x => !reussies.includes(x.id)); return (l || LECONS[LECONS.length - 1]).id; }
export const leconOuverte = (id, reussies = []) => { const i = LECONS.findIndex(l => l.id === id); return i === 0 || LECONS.slice(0, i).every(l => reussies.includes(l.id)); };
// seller : à cru, seulement le filet (et le licol avant)
export function aSellerLecon(disc, lecon){ return lecon && LECON[lecon] && LECON[lecon].cru ? ['filet'] : aSeller(disc); }

/* ---------- le bénévolat : on aide au centre, on est payé (une fois par jour pour chaque travail) ---------- */
export const BENEVOLAT = [
  { id:'crottins', ic:'🧺', n:'Ramasser les crottins', d:'Les boxes et le paddock : à la fourche, dans la brouette.', paie:30 },
  { id:'sable', ic:'🏜️', n:'Refaire le sable de la carrière', d:'Étaler le sable neuf et passer la herse partout.', paie:35 },
  { id:'nourrir', ic:'🌾', n:'Nourrir les chevaux', d:'Le foin, les granulés et l\'eau, la bonne ration pour chacun.', paie:25 },
  { id:'pansage', ic:'🧽', n:'Un pansage complet', d:'Un cheval très sale : les 4 pieds, tout le corps, les crins.', paie:40 }
];
export const BV = Object.fromEntries(BENEVOLAT.map(b => [b.id, b]));
// les rations : granulés (en litres) selon le travail, le foin à volonté, l'eau toujours
export function ration(h){ const travail = h.club ? 'travaille au club' : 'au repos chez son propriétaire'; const g = h.club ? (h.t > 1.05 ? 3 : h.t < .8 ? 1 : 2) : 1; return { granules:g, foin:1, eau:1, mash:h.t < .8 ? 0 : 0, travail }; }
export function chevauxANourrir(cle){ const r = rng('nourrir:' + cle), L = [...TOUS].sort(() => r() - .5).slice(0, 5); return L.map(h => h.id); }

/* ---------- les concours : on s'inscrit au secrétariat, on paie l'engagement, on monte, on gagne des flots ---------- */
const CONC = [
  { disc:'saut', n:'CSO', ic:'🚧' }, { disc:'dressage', n:'Dressage', ic:'🎩' }, { disc:'cross', n:'Cross', ic:'🌲' }, { disc:'saut', n:'Grand Prix CSO', ic:'🏆', gp:true }
];
export const LIEUX_CONCOURS = ['Khayl (à la maison)', 'Club hippique de Carthage', 'Haras de Sidi Thabet', 'Club de Hammamet', 'Écurie de Sousse'];
export function concours(cle, niv = 1){
  const r = rng('concours:' + cle), lieu = LIEUX_CONCOURS[Math.floor(r() * LIEUX_CONCOURS.length)];
  return CONC.map((c, i) => { const nv = Math.min(3, niv + (c.gp ? 1 : 0)), h = c.disc === 'saut' ? [.8, 1.0, 1.2][nv - 1] + (c.gp ? .1 : 0) : c.disc === 'cross' ? [.6, .8, 1.0][nv - 1] : 0;
    const ep = c.disc === 'dressage' ? { id:'dres' + nv, k:'dressage' } : c.disc === 'saut' ? { id:'cso' + nv, k:'cso', nb:c.gp ? 10 : 8, h:+h.toFixed(2), detente:false } : { id:'cross' + nv, k:'cross', nb:[9, 11, 13][nv - 1], h, var:hash(cle + i) % 4 };
    const eng = c.gp ? 40 : 15 + 5 * nv, prix = c.gp ? [300, 200, 120] : [120 + 30 * nv, 80 + 20 * nv, 50 + 10 * nv];
    const nom = `${c.n} ${c.disc === 'dressage' ? ['Club 3', 'Club 2', 'Club 1'][nv - 1] : 'Club ' + (4 - nv) + ' · ' + Math.round(h * 100) + ' cm'}`;
    const rivaux = [...AMIS].sort(() => r() - .5).slice(0, 7);
    return { id:'k' + i, i, disc:c.disc, ic:c.ic, n:nom, niv:nv, gp:!!c.gp, ep, eng, prix, rivaux, lieu, minNiv:c.gp ? 2 : 1 }; });
}
// la place dans le classement selon le résultat (rank 0 = sans faute / très bon … 3 = éliminé), toujours la même pour un concours donné
export function place(rank, graine, nb = 8){ const r = rng('place:' + graine + ':' + rank), base = [[1, 1, 2], [2, 3, 4], [4, 5, 6], [6, 7, 8]][Math.max(0, Math.min(3, rank))]; return Math.min(nb, base[Math.floor(r() * 3)]); }
export function prixPlace(p, prix){ return p <= 3 ? prix[p - 1] : p <= 5 ? 20 : 5; }
export const FLOT = ['', 'or', 'argent', 'bronze'];
