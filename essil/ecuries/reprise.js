/* Les Écuries — les reprises de dressage qui changent (20/12, demandé par Essil : « que je ne fasse pas toujours la même chose »).
   Une reprise est fabriquée à partir d'une graine (le jour, la cavalière, le numéro de l'essai) : cercles de 20, 15 ou 10 m,
   diagonales et doublers (on change de main), serpentines, arrêts sur la piste, transitions d'allure aux lettres.
   Toujours faisable : on suit la piste d'une lettre à l'autre (piste() de Khayl), chaque figure part de là où finit la précédente.
   reprise(niv 1 à 3, graine) → { moves, titre } pour monde.js (ep.moves). Sans dessin : testé en Node (docs/ecuries/test-reprise.mjs). */
import { LETTRES, piste, cercle, rng } from '../khayl/regles.js';

const T = 9, ZT = 19;
const ALL = ['', 'au pas', 'au trot', 'au galop'];
const MAIN = d => d ? 'à main droite' : 'à main gauche';
// la piste de a à b : la liste des lettres traversées (pour la consigne)
const TOUR = ['A', 'K', 'E', 'H', 'C', 'M', 'B', 'F'];
function lettresDe(a, b, droite){ const d = droite ? 1 : -1, L = [a]; let i = TOUR.indexOf(a); do { i = (i + d + 8) % 8; L.push(TOUR[i]); } while(TOUR[i] !== b && L.length < 10); return L; }
// la direction (x) à la lettre A ou C selon la main
const sensAC = (l, droite) => l === 'A' ? (droite ? 1 : -1) : (droite ? -1 : 1);

function serpentine(de, droite){ const s = sensAC(de, droite), z0 = LETTRES[de][1], z1 = -z0, p = [];
  for(let i = 0; i <= 90; i++){ const k = i / 90; p.push([+(s * T * Math.sin(k * Math.PI * 3)).toFixed(2), +(z0 + (z1 - z0) * k).toFixed(2)]); } return p; }
// les cercles : centre et rayon selon la lettre
function rond(l, diam){ const r = diam === 20 ? T : diam === 15 ? 7.5 : 5, [x, z] = LETTRES[l];
  const c = x ? [x - Math.sign(x) * r, 0] : [0, z - Math.sign(z) * r]; return { c, r, a0:Math.atan2(z - c[1], x - c[0]) }; }

/* Les figures possibles depuis une lettre et une main : { type, de, droite (main exigée), fin, finDroite } */
const DIAG = { K:['M', true], M:['K', true], F:['H', false], H:['F', false] };   // lettre de départ → [arrivée, main exigée au départ]

export function reprise(niv = 1, graine = 'x', plus = 0){   // plus : des figures en plus (le haut niveau)
  const r = rng('reprise:' + niv + ':' + graine), choix = a => a[Math.floor(r() * a.length)];
  const M = [], gTrans = () => niv === 1 ? choix([1, 2, 2]) : niv === 2 ? choix([1, 2, 2, 3]) : choix([2, 2, 3, 3, 1]);
  const gEntree = niv === 3 ? choix([2, 3]) : 2;
  M.push({ txt:`Entre en A ${ALL[gEntree]}, tout droit sur la ligne du milieu`, g:gEntree, p:[[0, -23], [0, -1]], fig:'entree' });
  M.push({ txt:'Arrêt en X : immobile 3 secondes, c\'est le salut', halt:[0, 0], fig:'salut' });
  let droite = r() < .5, cur = 'C';
  const pistes = piste('C', droite ? 'M' : 'H', droite);
  const g0 = niv === 1 ? 1 : 2;
  M.push({ txt:`Pars ${ALL[g0]} jusqu'à C, puis la piste ${MAIN(droite)} jusqu'à ${droite ? 'M' : 'H'}`, g:g0, p:[[0, 0], ...pistes], fig:'piste' }); cur = droite ? 'M' : 'H';
  const nb = [4, 5, 6][niv - 1] + plus; let derniere = '';
  const aller = (vers, g) => { if(cur === vers) return; const L = lettresDe(cur, vers, droite);
    M.push({ txt:`${ALL[g][0].toUpperCase() + ALL[g].slice(1)} : la piste ${L.join(', ')}`, g, p:piste(cur, vers, droite), fig:'piste' }); cur = vers; };
  for(let n = 0; n < nb; n++){
    // les figures possibles maintenant (on évite de refaire deux fois la même de suite)
    const F = [];
    ['A', 'E', 'C', 'B'].forEach(l => F.push({ t:'cercle', de:l }));
    Object.entries(DIAG).forEach(([l, [, d]]) => { if(d === droite) F.push({ t:'diag', de:l }); });
    ['E', 'B'].forEach(l => F.push({ t:'doubler', de:l }));
    if(niv >= 2) ['A', 'C'].forEach(l => F.push({ t:'serp', de:l }));
    ['E', 'B'].forEach(l => F.push({ t:'arret', de:l }));
    let pool = F.filter(f => f.t !== derniere && !(f.t === 'arret' && niv === 1 && n === 0));
    const pres = pool.filter(f => f.de !== cur && lettresDe(cur, f.de, droite).length <= 4); if(pres.length >= 2) pool = pres;   // pas trop de piste entre deux figures
    const f = choix(pool); derniere = f.t;
    // on rejoint la lettre de départ par la piste (une transition d'allure)
    const gt = gTrans(); aller(f.de, gt);
    if(f.t === 'cercle'){ const D = niv === 1 ? 20 : niv === 2 ? choix([20, 15]) : choix([20, 15, 10]), { c, r:rr, a0 } = rond(f.de, D);
      const g = D === 10 ? choix([1, 2]) : niv === 1 ? 2 : choix(niv === 3 ? [2, 3, 3] : [2, 3]);
      M.push({ txt:`En ${f.de}, un cercle de ${D} m ${ALL[g]}`, g, p:cercle(c[0], c[1], rr, a0, droite ? 1 : -1, 1), fig:'cercle' });
    } else if(f.t === 'diag'){ const [vers] = DIAG[f.de], g = niv === 1 ? choix([1, 2]) : 2;
      M.push({ txt:`Diagonale ${f.de}, X, ${vers} ${ALL[g]} : on change de main`, g, p:[LETTRES[f.de], [0, 0], LETTRES[vers]], fig:'diag' }); cur = vers; droite = !droite;
    } else if(f.t === 'doubler'){ const vers = f.de === 'E' ? 'B' : 'E', g = niv === 1 ? choix([1, 2]) : 2;
      M.push({ txt:`En ${f.de}, doubler dans la largeur jusqu'à ${vers} ${ALL[g]}, puis ${MAIN(!droite)}`, g, p:[LETTRES[f.de], [0, 0], LETTRES[vers]], fig:'doubler' }); cur = vers; droite = !droite;
    } else if(f.t === 'serp'){ const vers = f.de === 'A' ? 'C' : 'A', g = choix([1, 2, 2]);
      M.push({ txt:`Serpentine de 3 boucles de ${f.de} à ${vers}, ${ALL[g]}`, g, p:serpentine(f.de, droite), fig:'serp' }); cur = vers;
    } else { M.push({ txt:`Arrêt en ${f.de} sur la piste : immobile 3 secondes`, halt:LETTRES[f.de], fig:'arret' }); }
  }
  // la fin : la piste jusqu'à A, la ligne du milieu, le salut
  const gf = niv === 1 ? 2 : choix([2, 2, 1]); const L = cur === 'A' ? ['A'] : lettresDe(cur, 'A', droite);
  M.push({ txt:`${L.length > 1 ? 'La piste ' + L.join(', ') + ', puis' : 'En A,'} la ligne du milieu ${ALL[gf]}`, g:gf, p:[...(cur === 'A' ? [LETTRES.A] : piste(cur, 'A', droite)), [0, -10], [0, -1]], fig:'fin' });
  M.push({ txt:'Arrêt en X et salut : la reprise est finie !', halt:[0, 0], fig:'salut' });
  return { moves:M, titre:`Reprise n° ${(rng('n' + graine)() * 900 + 100) | 0}` };
}

/* La note d'une figure, expliquée (la même règle que monde.js) : précision (distance moyenne à la ligne) et allure.
   ecart : mètres en moyenne ; tol : la tolérance du cheval ; bonne : part du temps à la bonne allure (0 à 1). */
export function noteFigure(ecart, tol, bonne){
  const prec = Math.max(0, 10 - Math.max(0, ecart - tol) * 3.4), allure = bonne * 10;
  const n = Math.round(Math.max(0, Math.min(10, prec - (1 - bonne) * 5)) * 2) / 2;
  const pourquoi = [];
  if(ecart <= tol + .3) pourquoi.push('bien sur la ligne'); else if(ecart <= tol + 1.2) pourquoi.push('un peu à côté de la ligne'); else pourquoi.push('trop loin de la ligne');
  if(bonne >= .9) pourquoi.push('bonne allure'); else if(bonne >= .6) pourquoi.push('pas toujours à la bonne allure'); else pourquoi.push('mauvaise allure');
  return { n, prec:Math.round(prec * 10) / 10, allure:Math.round(allure), pourquoi:pourquoi.join(', ') };
}
