// Fawanis (فوانيس, « les lanternes ») — les règles communes, sans dessin, importables dans Node.
// Le serveur (api/fawanis_regles.php) a exactement les mêmes fonctions : docs/fawanis/croise.mjs les compare.
// Monde : 1600 × 1000 unités, vu du dessus. Six lieux reliés par une boucle, deux traverses et un raccourci.

export const W = 1600, H = 1000;
export const R = 22;                 // rayon d'un personnage
export const VITESSE = 230;          // unités par seconde
export const VUE = 360;              // rayon de la lumière : on voit les autres jusque-là
export const PORTEE = 80;            // faire une tâche, réparer la panne
export const PORTEE_FARCE = 90;      // le Farceur doit être tout près
export const PORTEE_SIGNAL = 110;    // signaler une lanterne éteinte
export const PORTEE_CLOCHE = 110;    // la cloche de la Place
export const DUREE = 360;            // 6 minutes de jeu actif
export const FARCE_DEBUT = 30, FARCE_DELAI = 45;
export const PANNE_DELAI = 60, PANNE_DUREE = 25;
export const REUNION_DELAI = 30, REUNIONS_MAX = 3;
export const DISCUSSION = 20, VOTE = 15, RESULTAT = 6;
export const DECONNEXION = 60;
export const JOUEURS_MIN = 4, JOUEURS_MAX = 8;

export const LIEUX = {
  toits:    { nom: 'Les Toits',              x: 80,   y: 110, w: 340, h: 240 },
  atelier:  { nom: "L'Atelier",              x: 630,  y: 110, w: 340, h: 240 },
  fontaine: { nom: 'La Fontaine',            x: 1180, y: 110, w: 340, h: 240 },
  four:     { nom: 'Le Four',                x: 80,   y: 660, w: 340, h: 240 },
  place:    { nom: 'La Place des Lanternes', x: 630,  y: 660, w: 340, h: 240 },
  jardin:   { nom: 'Le Jardin',              x: 1180, y: 660, w: 340, h: 240 },
};
export const ORDRE_LIEUX = ['place', 'four', 'toits', 'atelier', 'fontaine', 'jardin'];

// Les rues : elles entrent d'au moins 2 rayons dans les lieux, pour que les zones « praticables » se recouvrent.
export const RUES = [
  { id: 'ruelle1', x: 212, y: 24,  w: 76,   h: 140 },   // la grande ruelle des toits à l'atelier (boucle)
  { id: 'ruelle2', x: 212, y: 24,  w: 588,  h: 76 },
  { id: 'ruelle3', x: 724, y: 24,  w: 76,   h: 140 },
  { id: 'souk',    x: 920, y: 200, w: 310,  h: 76 },    // atelier ↔ fontaine
  { id: 'escalier',x: 1312,y: 300, w: 76,   h: 410 },   // fontaine ↔ jardin
  { id: 'allee',   x: 920, y: 742, w: 310,  h: 76 },    // jardin ↔ place
  { id: 'arcades', x: 370, y: 742, w: 310,  h: 76 },    // place ↔ four
  { id: 'montee',  x: 212, y: 300, w: 76,   h: 410 },   // four ↔ toits
  { id: 'traverse1', x: 762, y: 300, w: 76, h: 410 },   // place ↔ atelier
  { id: 'traverse2', x: 212, y: 462, w: 1176, h: 76 },  // la grande traverse d'ouest en est
  { id: 'raccourci', x: 340, y: 206, w: 370, h: 64 },   // la passerelle des Toits à l'Atelier
];
export const ZONES = [...ORDRE_LIEUX.map(k => LIEUX[k]), ...RUES];

export const PANNE_POINT = { x: 800, y: 500 };   // la roue des lanternes, au grand carrefour
export const CLOCHE = { x: 800, y: 800 };        // la cloche, au milieu de la Place
export const DEPART = { x: 800, y: 780 };

// Trois postes par lieu (le type décide du petit jeu).
const T = { toits: ['carreaux', 'lanterne', 'lanterne'], atelier: ['carreaux', 'carreaux', 'lanterne'], fontaine: ['fontaine', 'fontaine', 'carreaux'],
  four: ['lanterne', 'carreaux', 'lanterne'], place: ['lanterne', 'carreaux', 'fontaine'], jardin: ['fontaine', 'lanterne', 'fontaine'] };
const PLACES_POSTES = [[60, 60], [280, 60], [270, 190]];
export const POSTES = [];
for (const k of ORDRE_LIEUX) { const L = LIEUX[k]; T[k].forEach((type, i) => POSTES.push({ id: k + (i + 1), lieu: k, type, x: L.x + PLACES_POSTES[i][0], y: L.y + PLACES_POSTES[i][1] })); }
export const POSTE = Object.fromEntries(POSTES.map(p => [p.id, p]));

// ---------- hasard reproductible (le même en PHP : pas de dépassement, tout reste sous 2^47) ----------
export function hache(txt) { let h = 7; const s = String(txt); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 2147483647; return h || 1; }
export function alea(graine) { let s = graine % 2147483647; if (s <= 0) s += 2147483646; return () => (s = (s * 48271) % 2147483647); }

// ---------- déplacements ----------
export function libre(x, y) {
  for (const z of ZONES) if (x >= z.x + R && x <= z.x + z.w - R && y >= z.y + R && y <= z.y + z.h - R) return true;
  return false;
}
// Une intention (dx, dy) pendant dt secondes : petits pas de 6 unités au plus, on glisse le long des murs.
export function deplace(x, y, dx, dy, dt) {
  let n = Math.sqrt(dx * dx + dy * dy); if (!(n > 0.05) || !(dt > 0)) return [x, y];
  if (n > 1) { dx /= n; dy /= n; n = 1; }
  const total = VITESSE * Math.min(dt, 2) * n;
  const pas = Math.ceil(total / 6); const sx = dx * VITESSE * Math.min(dt, 2) / pas, sy = dy * VITESSE * Math.min(dt, 2) / pas;
  for (let i = 0; i < pas; i++) {
    if (libre(x + sx, y + sy)) { x += sx; y += sy; }
    else if (libre(x + sx, y)) x += sx;
    else if (libre(x, y + sy)) y += sy;
    else {   // coincé contre un coin : on se glisse d'un petit pas sur le côté vers l'ouverture
      const ax = Math.abs(sx) >= Math.abs(sy);
      for (const e of [3, -3, 6, -6]) { if (ax && libre(x + sx, y + e)) { x += sx; y += e; break; } if (!ax && libre(x + e, y + sy)) { x += e; y += sy; break; } }
    }
  }
  return [Math.round(x * 100) / 100, Math.round(y * 100) / 100];
}
export const distance = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
export function lieuDe(x, y) { for (const k of ORDRE_LIEUX) { const L = LIEUX[k]; if (x >= L.x && x <= L.x + L.w && y >= L.y && y <= L.y + L.h) return k; } return null; }

// ---------- les trois petits jeux ----------
// carreaux : reproduire un motif de 9 carreaux (chaîne de 9 « 0/1 ») ; lanterne : régler la flamme (0 à 8) ;
// fontaine : remplir 4 vasques jusqu'à leur trait (0 à 3 chacune).
export function defi(type, graine) {
  const r = alea(graine);
  if (type === 'carreaux') {
    const k = 3 + r() % 3, idx = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    for (let i = 8; i > 0; i--) { const j = r() % (i + 1); const t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
    const m = ['0', '0', '0', '0', '0', '0', '0', '0', '0']; for (let i = 0; i < k; i++) m[idx[i]] = '1';
    return { type, but: m.join('') };
  }
  if (type === 'lanterne') { const but = r() % 9; return { type, but, depart: (but + 3 + r() % 3) % 9 }; }
  const v = [r() % 4, r() % 4, r() % 4, r() % 4]; if (v[0] + v[1] + v[2] + v[3] < 3) v[(r() % 4)] = 3;
  return { type: 'fontaine', but: v.join('') };
}
export function verifie(type, graine, rep) { const d = defi(type, graine); return String(rep) === String(d.but); }
export const grainePoste = (graine, id) => hache(graine + ':' + id);

// ---------- les tâches ----------
// Chaque Gardien reçoit 2 postes dans 2 lieux différents ; un poste n'est donné qu'à une personne.
export function distribue(gardiens, graine) {
  const r = alea(hache('taches:' + graine)); const ids = POSTES.map(p => p.id);
  for (let i = ids.length - 1; i > 0; i--) { const j = r() % (i + 1); const t = ids[i]; ids[i] = ids[j]; ids[j] = t; }
  const pris = {}, out = {};
  for (const g of gardiens) {
    out[g] = [];
    for (const id of ids) { if (pris[id]) continue; if (out[g].length && POSTE[out[g][0]].lieu === POSTE[id].lieu) continue; out[g].push(id); pris[id] = 1; if (out[g].length === 2) break; }
  }
  return out;
}
// Les tâches factices du Farceur : 2 postes au hasard (elles ne comptent jamais).
export function factices(graine) { const r = alea(hache('farce:' + graine)); const a = r() % POSTES.length; let b = r() % POSTES.length; if (POSTE[POSTES[b].id].lieu === POSTES[a].lieu) b = (b + 3) % POSTES.length; return [POSTES[a].id, POSTES[b].id]; }
// Les tâches pas finies de ceux qui sortent vont aux Gardiens actifs (celui qui en a le moins à faire d'abord).
export function redistribue(taches, faites, sortants, actifs) {
  const out = {}; for (const k of Object.keys(taches)) out[k] = taches[k].slice();
  const reste = []; for (const s of sortants) { for (const id of (out[s] || [])) if (!faites[id]) reste.push(id); out[s] = []; }
  if (!actifs.length) return out;
  for (const id of reste) {
    let mieux = null, n = 1e9;
    for (const a of actifs) { const k = (out[a] || []).filter(t => !faites[t]).length; if (k < n) { n = k; mieux = a; } }
    (out[mieux] = out[mieux] || []).push(id);
  }
  return out;
}
export function compteFaites(faites) { return Object.keys(faites).length; }

// ---------- le vote ----------
// votes = { votant: cible | 'passer' }. Sort celui qui a seul le plus de voix et plus de voix que « passer ».
export function resultatVote(votes) {
  const c = {}; let passer = 0;
  for (const k of Object.keys(votes)) { const v = votes[k]; if (v === 'passer') passer++; else c[v] = (c[v] || 0) + 1; }
  let max = 0, qui = null, egal = false;
  for (const k of Object.keys(c).sort()) { if (c[k] > max) { max = c[k]; qui = k; egal = false; } else if (c[k] === max) egal = true; }
  const sort = (qui !== null && !egal && max > passer) ? qui : null;
  return { sort, compte: c, passer };
}

// ---------- la fin ----------
// e = { farceurSorti, faites, objectif, gardiensActifs, actif }
export function fin(e) {
  if (e.farceurSorti) return 'gardiens-vote';
  if (e.faites >= e.objectif) return 'gardiens-taches';
  if (e.gardiensActifs <= 1) return 'farceur-nombre';
  if (e.actif >= DUREE) return 'farceur-temps';
  return null;
}

// ---------- les messages de la réunion ----------
export const MESSAGES = [
  { t: "J'étais {lieu}.", p: ['lieu'] },
  { t: "J'ai vu {joueur} près {lieu}.", p: ['joueur', 'lieu'] },
  { t: 'Je faisais une tâche.', p: [] },
  { t: 'Je soupçonne {joueur}.', p: ['joueur'] },
  { t: "{joueur} était avec moi.", p: ['joueur'] },
  { t: "Ce n'est pas moi !", p: [] },
  { t: 'Je ne sais pas encore.', p: [] },
  { t: "D'accord !", p: [] },
];
export const AU_LIEU = { toits: 'sur les Toits', atelier: "à l'Atelier", fontaine: 'à la Fontaine', four: 'au Four', place: 'sur la Place', jardin: 'au Jardin' };
export const PRES_LIEU = { toits: 'des Toits', atelier: "de l'Atelier", fontaine: 'de la Fontaine', four: 'du Four', place: 'de la Place', jardin: 'du Jardin' };

export const NOMS = ['Essil', 'Salma', 'Amine', 'Anis', 'Imen', 'Nour', 'Yasmine', 'Farès', 'Sami', 'Lina', 'Youssef', 'Meriem'];
export const MOTIFS = [
  { id: 'rayures', c: '#d6333f', nom: 'rouge à rayures' }, { id: 'points', c: '#1f6fd1', nom: 'bleu à points' },
  { id: 'zigzag', c: '#e8a31f', nom: 'jaune en zigzag' }, { id: 'vagues', c: '#2e9e4f', nom: 'vert à vagues' },
  { id: 'etoiles', c: '#8e44ad', nom: 'violet étoilé' }, { id: 'chevrons', c: '#e86a1f', nom: 'orange à chevrons' },
  { id: 'cercles', c: '#159a9a', nom: 'turquoise à cercles' }, { id: 'carres', c: '#c2185b', nom: 'framboise à carrés' },
];
