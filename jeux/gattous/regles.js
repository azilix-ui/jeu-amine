/* Gattous (قطّوس, « le chat ») — les règles, sans dessin (testées en Node : docs/gattous/test-regles.mjs).
   Une grille = un tableau de n × n nombres (0 = vide). n = 4 (carrés 2 × 2), 6 (carrés 2 lignes × 3 colonnes) ou 9 (3 × 3). */
import { RESERVE } from './reserve.js';

export const NIVEAUX = [
  { id:'mini',      n:4, donnees:8,  logique:1, etoiles:1 },   // Amine : 4 chats
  { id:'petit',     n:6, donnees:20, logique:1, etoiles:1 },   // Salma : 6 chats
  { id:'facile',    n:9, donnees:45, logique:1, etoiles:2 },
  { id:'moyen',     n:9, donnees:36, logique:2, etoiles:3 },
  { id:'difficile', n:9, donnees:30, logique:0, etoiles:4 }    // logique 0 : seulement « une seule solution »
];
export const niveau = id => NIVEAUX.find(x => x.id === id) || NIVEAUX[2];
export const INDICES = 3;

/* ---------- la géométrie : lignes, colonnes, carrés ---------- */
const GEO = {};
export function geo(n){
  if(GEO[n]) return GEO[n];
  const bh = n === 9 ? 3 : 2, bw = n / bh, N = n * n, L = [], C = [], B = [];
  for(let i = 0; i < N; i++){ const l = Math.floor(i / n), c = i % n; L.push(l); C.push(c); B.push(Math.floor(l / bh) * bh + Math.floor(c / bw)); }
  const voisins = L.map((_, i) => L.map((_, j) => j).filter(j => j !== i && (L[j] === L[i] || C[j] === C[i] || B[j] === B[i])));
  const unites = []; for(const T of [L, C, B]) for(let u = 0; u < n; u++) unites.push(T.map((x, i) => x === u ? i : -1).filter(i => i >= 0));
  return GEO[n] = { n, bh, bw, N, L, C, B, voisins, unites, tout:(1 << n) - 1 };
}
const bits = m => { let k = 0; while(m){ m &= m - 1; k++; } return k; };
export const taille = g => Math.round(Math.sqrt(g.length));

/** les valeurs encore possibles dans une case (masque de bits : bit 0 = chat 1) */
export function possibles(g, i){ const G = geo(taille(g)); let m = G.tout; for(const j of G.voisins[i]) if(g[j]) m &= ~(1 << (g[j] - 1)); return m; }

/* ---------- la recherche avec retour arrière : on prend toujours la case la plus contrainte ---------- */
/** compte les solutions, et s'arrête dès que `max` est atteint (2 suffit pour savoir si la solution est unique) */
export function compte(g, max = 2){ return cherche(g, max, null).nb; }
export function resout(g, rnd){ return cherche(g, 1, rnd).sol; }
function cherche(g0, max, rnd){
  const n = taille(g0), G = geo(n), g = g0.slice(), l = Array(n).fill(0), c = Array(n).fill(0), b = Array(n).fill(0); let nb = 0, sol = null;
  for(let i = 0; i < G.N; i++) if(g[i]){ const m = 1 << (g[i] - 1); if((l[G.L[i]] | c[G.C[i]] | b[G.B[i]]) & m) return { nb:0, sol:null }; l[G.L[i]] |= m; c[G.C[i]] |= m; b[G.B[i]] |= m; }
  (function va(){
    let best = -1, bm = 0, bk = 99;
    for(let i = 0; i < G.N; i++) if(!g[i]){ const m = G.tout & ~(l[G.L[i]] | c[G.C[i]] | b[G.B[i]]), k = bits(m); if(k < bk){ best = i; bm = m; bk = k; if(k < 2) break; } }
    if(best < 0){ nb++; if(!sol) sol = g.slice(); return nb >= max; }
    const vals = []; for(let v = 1; v <= n; v++) if(bm & (1 << (v - 1))) vals.push(v);
    if(rnd) melange(vals, rnd);
    const L = G.L[best], C = G.C[best], B = G.B[best];
    for(const v of vals){ const m = 1 << (v - 1); g[best] = v; l[L] |= m; c[C] |= m; b[B] |= m; if(va()) return true; g[best] = 0; l[L] &= ~m; c[C] &= ~m; b[B] &= ~m; }
    return false;
  })();
  return { nb, sol };
}
export function melange(a, rnd = Math.random){ for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** peut-on finir sans deviner ? force 1 : « une seule valeur possible dans la case » ; force 2 : aussi « une seule place dans la ligne, la colonne ou le carré » */
export function logique(g0, force){
  const g = g0.slice(), G = geo(taille(g)); let bouge = true;
  while(bouge){ bouge = false;
    for(let i = 0; i < G.N; i++) if(!g[i]){ const m = possibles(g, i); if(bits(m) === 1){ g[i] = 32 - Math.clz32(m); bouge = true; } }
    if(!bouge && force > 1) for(const u of G.unites){ for(let v = 1; v <= G.n; v++){ if(u.some(i => g[i] === v)) continue; const ou = u.filter(i => !g[i] && possibles(g, i) & (1 << (v - 1))); if(ou.length === 1){ g[ou[0]] = v; bouge = true; } } if(bouge) break; }
  }
  return g.every(v => v);
}

/* ---------- fabriquer une grille ---------- */
/** retire les valeurs une à une ; après chaque retrait on vérifie qu'il reste une seule solution (et que l'enfant peut la trouver) */
export function creuse(sol, niv, rnd = Math.random, fin = Infinity, horloge = Date.now){
  const g = sol.slice(); let reste = g.length;
  for(const i of melange(g.map((_, k) => k), rnd)){
    if(reste <= niv.donnees) break; if(horloge() > fin) return null;
    const v = g[i]; g[i] = 0; if(compte(g, 2) !== 1 || (niv.logique && !logique(g, niv.logique))) g[i] = v; else reste--;
  }
  return reste === niv.donnees ? g : null;
}
/** une nouvelle partie. Si c'est trop long (limite en ms), on prend une grille vérifiée de la réserve, et on la mélange. */
export function nouvelle(id, { rnd = Math.random, limite = 600 } = {}){
  const niv = niveau(id), fin = Date.now() + limite;
  while(Date.now() < fin){ const sol = resout(Array(niv.n * niv.n).fill(0), rnd), g = creuse(sol, niv, rnd, fin); if(g) return partie(niv, g, sol, 'neuve'); }
  const R = RESERVE[niv.id], g = brasse([...R[Math.floor(rnd() * R.length)]].map(Number), rnd);
  return partie(niv, g, resout(g), 'reserve');
}
const partie = (niv, g, sol, source) => ({ niv:niv.id, n:niv.n, donnees:g.slice(), sol, vals:g.slice(), notes:Array(g.length).fill(0), reveles:[], indices:INDICES, source });
/** change l'allure d'une grille sans changer sa difficulté : chats échangés, lignes et colonnes mélangées dans leurs bandes */
export function brasse(g, rnd = Math.random){
  const G = geo(taille(g)), n = G.n, noms = melange(Array.from({ length:n }, (_, i) => i + 1), rnd);
  const ordre = t => { const nb = n / t; return melange(Array.from({ length:nb }, (_, i) => i), rnd).flatMap(b => melange(Array.from({ length:t }, (_, i) => b * t + i), rnd)); };
  const l = ordre(G.bh), c = ordre(G.bw);
  return g.map((_, i) => { const v = g[l[G.L[i]] * n + c[G.C[i]]]; return v ? noms[v - 1] : 0; });
}

/* ---------- jouer ---------- */
export const verrou = (P, i) => !!P.donnees[i] || P.reveles.includes(i);
/** les cases en double dans leur ligne, leur colonne ou leur carré */
export function doublons(g){ const G = geo(taille(g)), s = new Set(); for(let i = 0; i < g.length; i++) if(g[i] && G.voisins[i].some(j => g[j] === g[i])) s.add(i); return s; }
/** gagné : grille pleine et sans aucun doublon */
export const gagne = P => P.vals.every(v => v) && doublons(P.vals).size === 0;
/** pose un chat (0 = efface) ; enlève aussi ce chat des notes de la ligne, de la colonne et du carré */
export function pose(P, i, v){ if(verrou(P, i) || (P.vals[i] === v && !P.notes[i])) return false; P.vals[i] = v; P.notes[i] = 0; if(v) for(const j of geo(P.n).voisins[i]) P.notes[j] &= ~(1 << (v - 1)); return true; }
export function note(P, i, v){ if(verrou(P, i) || P.vals[i]) return false; P.notes[i] ^= 1 << (v - 1); return true; }
export const photo = P => ({ v:P.vals.slice(), o:P.notes.slice() });
/** annuler : revient à la photo, mais une case révélée par un coup de patte reste révélée */
export function remet(P, f){ P.vals = f.v.slice(); P.notes = f.o.slice(); for(const i of P.reveles){ P.vals[i] = P.sol[i]; P.notes[i] = 0; } }

/* ---------- le coup de patte ---------- */
/** cherche une case qui n'a qu'un chat possible (et le bon) ; sinon null */
export function indice(P, pres = -1){
  const G = geo(P.n), ok = i => !P.vals[i] && possibles(P.vals, i) === 1 << (P.sol[i] - 1);
  let i = pres >= 0 && ok(pres) ? pres : P.vals.findIndex((_, k) => ok(k)); if(i < 0) return null;
  const v = P.sol[i], vu = { ligne:[], colonne:[], carre:[] }, temoins = [];
  for(let d = 1; d <= P.n; d++) if(d !== v){ const q = [['ligne', G.L], ['colonne', G.C], ['carre', G.B]].find(([, T]) => G.voisins[i].some(j => T[j] === T[i] && P.vals[j] === d));
    vu[q[0]].push(d); temoins.push(G.voisins[i].find(j => q[1][j] === q[1][i] && P.vals[j] === d)); }
  return { i, v, vu, temoins };
}
export function revele(P, i){ if(P.indices < 1 || verrou(P, i) || P.vals[i]) return false; P.indices--; pose(P, i, P.sol[i]); P.reveles.push(i); return true; }
export function depense(P){ if(P.indices < 1) return false; P.indices--; return true; }
/** une partie relue de la sauvegarde est-elle saine ? */
export function saine(P){ if(!P || ![4, 6, 9].includes(P.n)) return false; const N = P.n * P.n, t = a => Array.isArray(a) && a.length === N; return t(P.donnees) && t(P.sol) && t(P.vals) && t(P.notes) && Array.isArray(P.reveles) && P.indices >= 0 && P.donnees.every((v, i) => !v || (v === P.sol[i] && P.vals[i] === v)) && P.sol.every(v => v) && doublons(P.sol).size === 0; }
