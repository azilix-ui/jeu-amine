// Maknine (مقنين, « le chardonneret ») — les règles, sans DOM ni physique : importable dans Node.
// Traction → tir, étoiles, progression, sauvegarde. La physique est dans monde.js (Matter.js 0.20.0, lib/).

// Le monde : 1600 × 900 unités, le sol à 820. L'oiseau attend dans la fronde au point REPOS.
export const W = 1600, H = 900, SOL = 820;
export const REPOS = { x: 230, y: 610 };
export const TRACTION_MIN = 22;     // en dessous, le geste est annulé : l'oiseau revient, rien n'est consommé
export const TRACTION_MAX = 150;    // la limite visible (cercle autour de la fronde)
export const VITESSE_MAX = 27;      // vitesse au départ à pleine puissance (unités Matter : unités par image de 1/60 s)
export const ANGLE_MIN = -10, ANGLE_MAX = 80;   // en degrés, 0 = droit devant, 90 = vers le haut
export const PLAFOND = 8;           // secondes simulées au plus par tir
export const CALME = 0.6;           // secondes de calme pour finir un tir

const borne = (v, a, b) => Math.max(a, Math.min(b, v));
const arrondi = (v, n = 1000) => Math.round(v * n) / n;

// La traction (dx, dy = où le doigt a tiré l'oiseau, par rapport au repos) → un tir, ou null si trop petit.
// La direction du tir est l'opposée de la traction ; la puissance suit la distance, limitée à TRACTION_MAX.
export function tirDepuisTraction(dx, dy) {
  const d = Math.hypot(dx, dy);
  if (!(d >= TRACTION_MIN)) return null;
  let angle = Math.atan2(dy, -dx) * 180 / Math.PI;   // tirer vers le bas-gauche = viser vers le haut-droite
  angle = borne(angle, ANGLE_MIN, ANGLE_MAX);
  return { angle: arrondi(angle, 10), puissance: arrondi(borne(d, 0, TRACTION_MAX) / TRACTION_MAX, 100) };
}
// Le tir → la position de l'oiseau tiré (pour dessiner l'élastique, et pour les boutons)
export function tractionDepuisTir(t) {
  const a = t.angle * Math.PI / 180, d = t.puissance * TRACTION_MAX;
  return { dx: -Math.cos(a) * d, dy: Math.sin(a) * d };
}
export function vitesseDepart(t) {
  const a = t.angle * Math.PI / 180, v = borne(t.puissance, 0, 1) * VITESSE_MAX;
  return { x: Math.cos(a) * v, y: -Math.sin(a) * v };
}
// Les boutons : l'angle par pas de 2°, la puissance par pas de 5 %
export function regle(t, quoi, sens) {
  const n = { ...t };
  if (quoi === 'angle') n.angle = borne(Math.round((t.angle + 2 * sens) * 10) / 10, ANGLE_MIN, ANGLE_MAX);
  else n.puissance = borne(Math.round((t.puissance + 0.05 * sens) * 100) / 100, TRACTION_MIN / TRACTION_MAX, 1);
  return n;
}
export const TIR_DEFAUT = { angle: 30, puissance: 0.75 };

// Les étoiles : seuils [s3, s2] = nombre d'oiseaux utilisés.
export function etoiles(utilises, seuils) {
  if (utilises <= seuils[0]) return 3;
  if (utilises <= seuils[1]) return 2;
  return 1;
}

// ---------- la manche (sans physique) ----------
// etat : 'pret' (un oiseau dans la fronde), 'vol' (le tir se résout), 'gagne', 'perdu'
export function nouvelleManche(niveau) {
  return { etat: 'pret', file: niveau.oiseaux.slice(), utilises: 0, total: niveau.pinces.length, liberes: 0 };
}
export function peutTirer(m) { return m.etat === 'pret' && m.file.length > 0; }
// Un lâcher consomme exactement un oiseau.
export function lache(m) {
  if (!peutTirer(m)) return null;
  const type = m.file.shift(); m.utilises++; m.etat = 'vol'; return type;
}
// Pendant ou à la fin du tir : des cerfs-volants libérés (chacun compté une seule fois par monde.js)
export function libere(m, n = 1) {
  m.liberes = Math.min(m.total, m.liberes + n);
  if (m.liberes >= m.total) m.etat = 'gagne';
  return m.etat;
}
// Le tir est résolu (les corps sont calmes ou le plafond est atteint)
export function finTir(m) {
  if (m.etat === 'gagne') return m.etat;
  m.etat = m.file.length ? 'pret' : 'perdu';
  return m.etat;
}

// ---------- progression et sauvegarde ----------
export const CLE = 'maknine:v1';
export function progressionVide() { return { meilleur: {}, son: true }; }
// meilleur[id] = étoiles (1-3) ; le niveau suivant s'ouvre à la première victoire
export function ouvert(p, niveaux, i) { return i === 0 || !!p.meilleur[niveaux[i - 1].id]; }
export function enregistre(p, id, e) {
  const avant = p.meilleur[id] || 0;
  if (e > avant) p.meilleur[id] = e;   // une relecture ne baisse jamais le meilleur résultat
  return p.meilleur[id] > avant;
}
export function lis(texte) {
  try {
    const o = JSON.parse(texte);
    if (!o || typeof o !== 'object') return progressionVide();
    const p = progressionVide();
    if (o.meilleur && typeof o.meilleur === 'object') for (const [k, v] of Object.entries(o.meilleur)) { const n = v | 0; if (n >= 1 && n <= 3) p.meilleur[k] = n; }
    if (o.son === false) p.son = false;
    return p;
  } catch { return progressionVide(); }
}
export function ecris(p) { return JSON.stringify({ meilleur: p.meilleur, son: p.son, t: Date.now() }); }
// Fusion de deux sauvegardes (tablette et serveur) : le meilleur des deux
export function fusionne(a, b) {
  const p = progressionVide(); p.son = a.son !== false;
  for (const s of [a, b]) for (const [k, v] of Object.entries(s.meilleur || {})) p.meilleur[k] = Math.max(p.meilleur[k] || 0, v);
  return p;
}
