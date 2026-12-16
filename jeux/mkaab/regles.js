/* Mkaab (مكعّب, 16/12) : le cube magique de la famille. La logique, sans dessin (testée en Node : docs/mkaab/test-regles.mjs).
   Le cube = 54 autocollants, chacun avec sa place (x, y, z dans -1..1), la direction où il regarde (n) et sa couleur.
   Les centres ne bougent jamais (pas de tranche du milieu) : une face s'appelle par la couleur de son centre.
   Haut (U, +y) jaune, bas (D, -y) blanc, devant (F, +z) vert, droite (R, +x) orange, gauche (L, -x) rouge, derrière (B, -z) bleu.
   La méthode « débutant » en 7 étapes : la marguerite puis la croix blanche, les coins blancs, la 2e couronne, la croix jaune,
   les arêtes jaunes, les coins jaunes à leur place, les coins jaunes tournés. Le solveur dit le prochain coup de chaque étape. */

export const FACES = { U:[0, 1, 0], D:[0, -1, 0], R:[1, 0, 0], L:[-1, 0, 0], F:[0, 0, 1], B:[0, 0, -1] };
export const COUL = { U:'jaune', D:'blanc', R:'orange', L:'rouge', F:'vert', B:'bleu' };
export const FEM = { jaune:'jaune', blanc:'blanche', orange:'orange', rouge:'rouge', vert:'verte', bleu:'bleue' };   // « la face verte »
export const HEX = { jaune:'#ffd21f', blanc:'#f7f7f2', orange:'#ff7a1a', rouge:'#e3262f', vert:'#18a84a', bleu:'#1f5fd6' };
const NOMS = Object.keys(FACES);

const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const scal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// tourner v d'un quart de tour autour de l'axe a (vecteur unité) : sens = 1 (sens des aiguilles vu depuis a) ou -1
function quart(v, a, sens){ const c = croix(a, v), d = scal(a, v); return [a[0] * d - sens * c[0], a[1] * d - sens * c[1], a[2] * d - sens * c[2]]; }

export function resolu(){
  const st = [];
  for(const f of NOMS){ const n = FACES[f]; for(let i = -1; i <= 1; i++) for(let j = -1; j <= 1; j++){
    const p = n.map(v => v), libres = [0, 1, 2].filter(k => n[k] === 0); p[libres[0]] = i; p[libres[1]] = j; st.push({ p, n:n.slice(), c:COUL[f] }); } }
  return st;
}
export const copie = st => st.map(s => ({ p:s.p.slice(), n:s.n.slice(), c:s.c }));

// un coup : 'R', "R'" ou 'R2' (toujours une face entière)
export function lit(m){ const f = m[0], q = m.slice(1); return { f, fois:q === '2' ? 2 : 1, sens:q === "'" ? -1 : 1 }; }
export function joue(st, m){
  const { f, fois, sens } = lit(m), a = FACES[f];
  for(const s of st) if(scal(s.p, a) === 1){ for(let k = 0; k < fois; k++){ s.p = quart(s.p, a, sens); s.n = quart(s.n, a, sens); } }
  return st;
}
export const joueTout = (st, ms) => { for(const m of ms) joue(st, m); return st; };
export const inverse = m => m.length > 1 && m[1] === '2' ? m : m.length > 1 ? m[0] : m + "'";
export const inverseTout = ms => ms.slice().reverse().map(inverse);
// deux coups de suite sur la même face : on les fusionne
export function simplifie(ms){
  const out = [];
  for(const m of ms){ const d = out[out.length - 1];
    if(d && d[0] === m[0]){ const q = (lit(d).fois * lit(d).sens + lit(m).fois * lit(m).sens + 8) % 4; out.pop(); if(q === 1) out.push(m[0]); else if(q === 2) out.push(m[0] + '2'); else if(q === 3) out.push(m[0] + "'"); }
    else out.push(m); }
  return out;
}

// la couleur à la place p qui regarde vers n
const cle = (p, n) => p.join(',') + '|' + n.join(',');
export function index(st){ const ix = new Map(); for(const s of st) ix.set(cle(s.p, s.n), s.c); return ix; }
export const couleur = (ix, p, n) => ix.get(cle(p, n));
export function estResolu(st){ const ix = index(st); return NOMS.every(f => { const n = FACES[f]; return st.filter(s => s.n.join() === n.join()).every(s => s.c === COUL[f]); }); }

export function melange(hasard = Math.random, n = 22){
  const ms = []; let der = '';
  while(ms.length < n){ const f = NOMS[Math.floor(hasard() * 6)]; if(f === der) continue; der = f; ms.push(f + ['', "'", '2'][Math.floor(hasard() * 3)]); }
  return ms;
}

/* ---------- les faces vues depuis une face de devant (U toujours en haut) ---------- */
const TOUR = ['F', 'R', 'B', 'L'];   // dans l'ordre quand on tourne autour du haut
// rel('F') : la face de devant ; R = la face à droite de ce devant, etc. Les algorithmes sont écrits pour « devant = F »
export function rel(devant){ const i = TOUR.indexOf(devant); return { F:devant, R:TOUR[(i + 1) % 4], B:TOUR[(i + 2) % 4], L:TOUR[(i + 3) % 4], U:'U', D:'D' }; }
export const algo = (txt, devant = 'F') => { const r = rel(devant); return txt.split(' ').filter(Boolean).map(m => r[m[0]] + m.slice(1)); };

/* ---------- les pièces ---------- */
const aretesBlanches = () => TOUR.map(f => ({ f, p:FACES.D.map((v, k) => v + FACES[f][k]) }));   // où vont les 4 arêtes blanches
// chercher une pièce par ses couleurs
export function piece(st, couleurs){
  const par = new Map(); for(const s of st){ const k = s.p.join(); if(!par.has(k)) par.set(k, []); par.get(k).push(s); }
  for(const l of par.values()) if(l.length === couleurs.length && couleurs.every(c => l.some(s => s.c === c))) return l;
  return null;
}
const sur = (pc, c) => pc.find(s => s.c === c);
const faceDe = n => NOMS.find(f => FACES[f].join() === n.join());

/* ---------- les étapes (chaque test dit si l'étape est finie) ---------- */
const areteOk = (st, f) => { const pc = piece(st, ['blanc', COUL[f]]); return pc && faceDe(sur(pc, 'blanc').n) === 'D' && faceDe(sur(pc, COUL[f]).n) === f; };
const coinOk = (st, f, g) => { const pc = piece(st, ['blanc', COUL[f], COUL[g]]); return pc && faceDe(sur(pc, 'blanc').n) === 'D' && faceDe(sur(pc, COUL[f]).n) === f && faceDe(sur(pc, COUL[g]).n) === g; };
const milieuOk = (st, f, g) => { const pc = piece(st, [COUL[f], COUL[g]]); return pc && faceDe(sur(pc, COUL[f]).n) === f && faceDe(sur(pc, COUL[g]).n) === g; };
const PAIRES = [['F', 'R'], ['R', 'B'], ['B', 'L'], ['L', 'F']];
const margueriteN = st => { const ix = index(st); return TOUR.filter(f => couleur(ix, FACES.U.map((v, k) => v + FACES[f][k]), FACES.U) === 'blanc').length; };
// pétales + arêtes déjà descendues (en un seul passage : c'est le test le plus utilisé par la recherche)
const AB = TOUR.map(f => ({ f, haut:FACES.U.map((v, k) => v + FACES[f][k]).join(), bas:FACES.D.map((v, k) => v + FACES[f][k]).join() }));
const blanches = st => { let n = 0; const ix = new Map(); for(const s of st) ix.set(s.p.join() + '|' + s.n.join(), s.c);
  for(const a of AB){ if(ix.get(a.haut + '|0,1,0') === 'blanc') n++; if(ix.get(a.bas + '|0,-1,0') === 'blanc' && ix.get(a.bas + '|' + FACES[a.f].join()) === COUL[a.f]) n++; } return n; };
const jauneHautAretes = st => { const ix = index(st); return TOUR.filter(f => couleur(ix, FACES.U.map((v, k) => v + FACES[f][k]), FACES.U) === 'jaune').length; };
const coinHaut = (f, g) => FACES.U.map((v, k) => v + FACES[f][k] + FACES[g][k]);
const coinJaunePlace = (st, f, g) => { const pc = piece(st, ['jaune', COUL[f], COUL[g]]); const p = coinHaut(f, g); return pc && pc[0].p.join() === p.join(); };
const areteJauneOk = (st, f) => { const pc = piece(st, ['jaune', COUL[f]]); return pc && faceDe(sur(pc, 'jaune').n) === 'U' && faceDe(sur(pc, COUL[f]).n) === f; };

export const ETAPES = [
  { id:'marguerite', t:'La marguerite', e:'🌼', x:'Monte les 4 arêtes blanches autour du centre jaune, blanc vers le haut, comme les pétales d\'une fleur.',
    fini:st => blanches(st) >= 4 },
  { id:'croix', t:'La croix blanche', e:'✚', x:'Tourne le haut jusqu\'à ce que la couleur d\'un pétale touche le centre de la même couleur, puis fais 2 tours à cette face : le pétale descend. 4 fois !',
    fini:st => TOUR.every(f => areteOk(st, f)) },
  { id:'coins', t:'Les coins blancs', e:'⬜', x:'Amène un coin blanc au-dessus de sa place, puis répète « droite en haut, haut à gauche, droite en bas, haut à droite » jusqu\'à ce qu\'il rentre.',
    fini:st => TOUR.every(f => areteOk(st, f)) && PAIRES.every(([f, g]) => coinOk(st, f, g)) },
  { id:'couronne', t:'La 2e couronne', e:'🎀', x:'Une arête sans jaune en haut : place-la au-dessus de son centre, puis fais la formule vers la droite ou vers la gauche.',
    fini:st => ETAPES[2].fini(st) && PAIRES.every(([f, g]) => milieuOk(st, f, g)) },
  { id:'croixJaune', t:'La croix jaune', e:'➕', x:'Avec la formule « F R U R\' U\' F\' », fais apparaître une croix jaune sur le dessus (point → L → ligne → croix).',
    fini:st => ETAPES[3].fini(st) && jauneHautAretes(st) === 4 },
  { id:'aretesJaunes', t:'Les arêtes jaunes', e:'🔆', x:'Tourne le haut, puis la formule « R U R\' U R U2 R\' U » échange deux arêtes jusqu\'à ce que les 4 touchent leur centre.',
    fini:st => ETAPES[3].fini(st) && TOUR.every(f => areteJauneOk(st, f)) },
  { id:'coinsPlace', t:'Les coins jaunes à leur place', e:'📍', x:'Un coin bien placé devant à droite, puis « U R U\' L\' U R\' U\' L » fait tourner les 3 autres.',
    fini:st => ETAPES[5].fini(st) && PAIRES.every(([f, g]) => coinJaunePlace(st, f, g)) },
  { id:'coinsTournes', t:'Les coins jaunes tournés', e:'🏆', x:'Garde le même devant ! « R\' D\' R D » par deux, jusqu\'à ce que le coin devant à droite soit jaune en haut, puis tourne seulement le haut. Le bas se dérange : il revient tout seul à la fin !',
    fini:st => estResolu(st) },
];

/* ---------- le solveur ---------- */
const OPP = { U:'D', D:'U', R:'L', L:'R', F:'B', B:'F' };
// chercher la plus courte suite de coups (profondeur max) qui rend but(st) vrai
function cherche(st, but, max, coups = NOMS.flatMap(f => [f, f + "'", f + '2'])){
  if(but(st)) return [];
  const pile = [];
  function va(s, prof, der){
    if(prof === 0) return but(s);
    for(const m of coups){ if(m[0] === der || (OPP[m[0]] === der && m[0] < der)) continue; const s2 = joue(copie(s), m); pile.push(m); if(va(s2, prof - 1, m[0])) return true; pile.pop(); }
    return false;
  }
  for(let d = 1; d <= max; d++){ pile.length = 0; if(va(st, d, '')) return pile.slice(); }
  return null;
}
// chercher parmi des « gros coups » (les formules et les tours du haut)
function chercheGros(st, but, gros, max){
  if(but(st)) return [];
  let front = [[st, []]];
  for(let d = 1; d <= max; d++){ const suite = [];
    for(const [s, ch] of front) for(const g of gros){ const s2 = joueTout(copie(s), g); const ch2 = ch.concat([g]); if(but(s2)) return ch2; suite.push([s2, ch2]); }
    front = suite; }
  return null;
}
const HAUT = [['U'], ["U'"], ['U2']];

/* plan(st) : les morceaux à faire pour finir l'étape en cours ; chaque morceau = { etape, coups:[…], dit:'…' } */
export function etapeEnCours(st){ for(let i = 0; i < ETAPES.length; i++) if(!ETAPES[i].fini(st)) return i; return ETAPES.length; }

/* morceau(st, e) : e = l'étape en cours si on la connaît (pendant la dernière étape, le bas se dérange : on reste à l'étape 7) */
export function morceau(st, eForce){
  if(estResolu(st)) return null;
  const e = eForce ?? etapeEnCours(st); if(e >= ETAPES.length) return null;
  const E = ETAPES[e];
  if(e === 0){   // la marguerite : une arête blanche de plus autour du jaune (les autres restent)
    const n = blanches(st);
    const c = cherche(st, s => blanches(s) > n, 5);
    return { etape:e, coups:c || [], dit:'Monte une arête blanche de plus autour du centre jaune.' };
  }
  if(e === 1){   // la croix : un pétale au-dessus de son centre, puis 2 tours
    const ix = index(st);
    for(const f of TOUR){ const p = FACES.U.map((v, k) => v + FACES[f][k]); if(couleur(ix, p, FACES.U) !== 'blanc') continue;
      const c = couleur(ix, p, FACES[f]); if(c === COUL[f]) return { etape:e, coups:[f + '2'], dit:`Le pétale ${c} est au-dessus du centre ${c} : 2 tours à la face ${FEM[c]} !` }; }
    // sinon : tourner le haut jusqu'à ce qu'un pétale (pas encore descendu) soit au bon endroit
    for(const u of HAUT){ const s2 = joueTout(copie(st), u), ix2 = index(s2);
      for(const f of TOUR){ const p = FACES.U.map((v, k) => v + FACES[f][k]); if(couleur(ix2, p, FACES.U) === 'blanc' && couleur(ix2, p, FACES[f]) === COUL[f]) return { etape:e, coups:u, dit:'Tourne le haut jusqu\'à ce qu\'un pétale touche le centre de sa couleur.' }; } }
    // un cas rare (une arête de la croix tombée de travers) : on la remonte en marguerite
    const c = cherche(st, s => blanches(s) >= 4 && TOUR.filter(f => areteOk(s, f)).length >= TOUR.filter(f => areteOk(st, f)).length && s !== st, 4);
    return { etape:e, coups:c || [], dit:'Remonte l\'arête blanche en pétale.' };
  }
  if(e === 2){   // les coins blancs
    for(const [f, g] of PAIRES){ if(coinOk(st, f, g)) continue;
      const pc = piece(st, ['blanc', COUL[f], COUL[g]]), p = pc[0].p, devant = f;   // devant = f, la place est devant à droite (f, g) quand g = droite de f
      const cible = FACES.D.map((v, k) => v + FACES[f][k] + FACES[g][k]);
      if(p[1] === -1){   // le coin est en bas mais pas bien : on le sort par sa place
        const fp = TOUR.find(h => { const r = rel(h).R; return FACES[h].every((v, k) => v === 0 || v === p[k]) && FACES[r].every((v, k) => v === 0 || v === p[k]); });
        return { etape:e, coups:algo("R U R' U'", fp), dit:'Ce coin blanc est en bas mais mal tourné : on le fait remonter.' }; }
      const dessus = FACES.U.map((v, k) => v + FACES[f][k] + FACES[g][k]);
      if(p.join() !== dessus.join()){ for(const u of HAUT){ const s2 = joueTout(copie(st), u); if(piece(s2, ['blanc', COUL[f], COUL[g]])[0].p.join() === dessus.join()) return { etape:e, coups:u, dit:`Tourne le haut pour amener le coin blanc-${COUL[f]}-${COUL[g]} au-dessus de sa place.` }; } }
      return { etape:e, coups:algo("R U R' U'", devant), dit:`Le coin est au-dessus de sa place : « droite en haut, haut, droite en bas, haut », jusqu'à ce qu'il rentre (devant : ${COUL[devant]}).` };
    }
  }
  if(e === 3){   // la 2e couronne
    const ix = index(st);
    for(const f of TOUR){ const p = FACES.U.map((v, k) => v + FACES[f][k]); const cu = couleur(ix, p, FACES.U), cf = couleur(ix, p, FACES[f]); if(cu === 'jaune' || cf === 'jaune') continue;
      if(cf !== COUL[f]) continue;   // pas encore au-dessus de son centre
      const r = rel(f); if(cu === COUL[r.R]) return { etape:e, coups:algo("U R U' R' U' F' U F", f), dit:`L'arête ${cf}-${cu} est au-dessus du centre ${cf} : la formule vers la droite.` };
      return { etape:e, coups:algo("U' L' U L U F U' F'", f), dit:`L'arête ${cf}-${cu} est au-dessus du centre ${cf} : la formule vers la gauche.` }; }
    for(const u of HAUT){ const s2 = joueTout(copie(st), u), ix2 = index(s2);
      for(const f of TOUR){ const p = FACES.U.map((v, k) => v + FACES[f][k]); const cu = couleur(ix2, p, FACES.U), cf = couleur(ix2, p, FACES[f]); if(cu !== 'jaune' && cf !== 'jaune' && cf === COUL[f]) return { etape:e, coups:u, dit:'Tourne le haut pour mettre une arête sans jaune au-dessus du centre de sa couleur.' }; } }
    // plus d'arête en haut : une arête du milieu est à l'envers, on la sort
    for(const [f, g] of PAIRES) if(!milieuOk(st, f, g)) return { etape:e, coups:algo("U R U' R' U' F' U F", f), dit:'Une arête du milieu est à l\'envers : on la fait sortir avec la formule.' };
  }
  if(e === 4){
    const gros = HAUT.concat(TOUR.map(f => algo("F R U R' U' F'", f)));
    const c = chercheGros(st, s => jauneHautAretes(s) > jauneHautAretes(st), gros, 3);
    return { etape:e, coups:[].concat(...c), dit:'Tourne le haut si besoin, puis « F R U R\' U\' F\' ».' };
  }
  if(e === 5){
    const nb = s => { let m = 0; for(const u of [[], ['U'], ['U2'], ["U'"]]){ const s2 = joueTout(copie(s), u); m = Math.max(m, TOUR.filter(f => areteJauneOk(s2, f)).length); } return m; };
    const gros = HAUT.concat(TOUR.map(f => algo("R U R' U R U2 R' U", f)));
    const c = chercheGros(st, s => ETAPES[5].fini(s), gros, 4) || chercheGros(st, s => nb(s) > nb(st), gros, 3);
    return { etape:e, coups:[].concat(...c), dit:'Tourne le haut pour que deux arêtes touchent leur centre, puis « R U R\' U R U2 R\' U ».' };
  }
  if(e === 6){
    const gros = TOUR.map(f => algo("U R U' L' U R' U' L", f));
    const c = chercheGros(st, s => ETAPES[6].fini(s), gros, 3);
    return { etape:e, coups:[].concat(...(c || [])), dit:'Garde devant à droite le coin bien placé, puis « U R U\' L\' U R\' U\' L ».' };
  }
  if(e === 7){   // on garde le même devant : le coin devant à droite, « R' D' R D » par deux, puis U
    const devant = 'F', ix = index(st), p = coinHaut('F', 'R');
    if(couleur(ix, p, FACES.U) !== 'jaune') return { etape:e, coups:algo("R' D' R D R' D' R D", devant), dit:'Le coin devant à droite n\'a pas le jaune en haut : « R\' D\' R D » deux fois. Le bas se dérange, c\'est normal !' };
    // ce coin est bon : on tourne seulement le haut vers un coin pas encore bon (ou pour finir)
    for(const u of HAUT){ const s2 = joueTout(copie(st), u); if(couleur(index(s2), p, FACES.U) !== 'jaune') return { etape:e, coups:u, dit:'Ce coin est bon. Tourne seulement le HAUT pour amener un autre coin devant à droite.' }; }
    for(const u of HAUT){ const s2 = joueTout(copie(st), u); if(estResolu(s2)) return { etape:e, coups:u, dit:'Tous les coins sont jaunes en haut : un dernier tour du haut !' }; }
  }
  return { etape:e, coups:[], dit:'' };
}

// l'étape où l'on est, sachant celle d'avant (la dernière étape « colle » jusqu'au cube fini)
export function suivante(st, avant = 0){ if(avant === 7 && !estResolu(st)) return 7; return etapeEnCours(st); }
// toute la solution, morceau par morceau (pour les tests et pour « Montre-moi »)
export function solution(st0, limite = 80){
  const st = copie(st0), out = [];
  let e = 0;
  for(let k = 0; k < limite && !estResolu(st); k++){ e = suivante(st, e); const m = morceau(st, e); if(!m || !m.coups.length) break; joueTout(st, m.coups); out.push(m); }
  return { morceaux:out, ok:estResolu(st) };
}

// un cube prêt pour l'étape e : un vrai mélange, puis la solution jouée jusqu'au début de l'étape e
export function pourEtape(e, hasard = Math.random){
  for(let essai = 0; essai < 20; essai++){
    const st = joueTout(resolu(), melange(hasard));
    for(let k = 0; k < 80 && etapeEnCours(st) < e; k++){ const m = morceau(st); if(!m || !m.coups.length) break; joueTout(st, m.coups); }
    if(etapeEnCours(st) === e) return st;
  }
  return joueTout(resolu(), melange(hasard));
}

// le nom d'un coup en mots, par la couleur de la face (le centre ne bouge jamais)
export function enMots(m){ const { f, fois, sens } = lit(m); return `la face ${FEM[COUL[f]]} ${fois === 2 ? '2 fois' : sens === 1 ? '↻ (sens des aiguilles)' : '↺ (sens inverse)'}`; }
