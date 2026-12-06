// Maknine : les règles (sans physique) et la physique (Matter.js) — node docs/maknine/test-regles.mjs
import { createRequire } from 'node:module';
import * as R from '../../jeux/maknine/regles.js';
import { NIVEAUX } from '../../jeux/maknine/niveaux.js';
import { creeMonde, apercu, lance, pas, Partie, rejoue } from '../../jeux/maknine/monde.js';
const M = createRequire(import.meta.url)('../../lib/matter-0.20.0.min.js');
let ok = 0, ko = 0; const t = (c, m) => { if (c) ok++; else { ko++; console.log('✗', m); } };
// la traction
t(R.tirDepuisTraction(5, 5) === null, 'traction trop petite = annulée');
t(R.tirDepuisTraction(R.TRACTION_MIN - 1, 0) === null, 'juste sous le seuil');
const tmin = R.tirDepuisTraction(-R.TRACTION_MIN, 0); t(tmin && tmin.angle === 0 && Math.abs(tmin.puissance - R.TRACTION_MIN / R.TRACTION_MAX) < 0.01, 'seuil minimal');
const tmax = R.tirDepuisTraction(-500, 0); t(tmax.puissance === 1, 'puissance limitée à la traction maximale');
const t45 = R.tirDepuisTraction(-100, 100); t(Math.abs(t45.angle - 45) < 0.1, 'tirer en bas à gauche = viser en haut à droite');
t(R.tirDepuisTraction(100, -100).angle === R.ANGLE_MIN, 'angle borné');
const v = R.vitesseDepart({ angle: 45, puissance: 1 }); t(v.x > 0 && v.y < 0 && Math.abs(Math.hypot(v.x, v.y) - R.VITESSE_MAX) < 1e-9, 'vitesse de départ');
const tr = R.tractionDepuisTir({ angle: 30, puissance: 0.5 }), re = R.tirDepuisTraction(tr.dx, tr.dy); t(Math.abs(re.angle - 30) < 0.2 && Math.abs(re.puissance - 0.5) < 0.01, 'aller-retour traction ↔ tir');
let b = { angle: 79, puissance: 0.98 }; b = R.regle(b, 'angle', 1); b = R.regle(b, 'puissance', 1); t(b.angle === 80 && b.puissance === 1, 'boutons bornés en haut');
b = R.regle({ angle: -9, puissance: 0.16 }, 'angle', -1); t(b.angle === -10, 'boutons bornés en bas');
// les étoiles
t(R.etoiles(1, [1, 2]) === 3 && R.etoiles(2, [1, 2]) === 2 && R.etoiles(5, [1, 2]) === 1, 'trois paliers d\'étoiles');
// la manche
const niv = NIVEAUX[0], m = R.nouvelleManche(niv);
t(m.etat === 'pret' && m.file.length === 4, 'manche prête, oiseaux chargés');
t(R.lache(m) === 'm' && m.utilises === 1 && m.file.length === 3 && m.etat === 'vol', 'un lâcher consomme exactement un oiseau');
t(R.lache(m) === null && m.utilises === 1, 'pas de second lâcher pendant le vol (fronde verrouillée)');
t(R.finTir(m) === 'pret', 'retour à prêt');
const m2 = R.nouvelleManche({ oiseaux: ['m'], pinces: [{}, {}] }); R.lache(m2); R.libere(m2); t(m2.etat === 'vol', 'pas gagné avec un seul cerf-volant sur deux'); t(R.finTir(m2) === 'perdu', 'défaite après la résolution du dernier tir');
const m3 = R.nouvelleManche({ oiseaux: ['m', 'm'], pinces: [{}] }); R.lache(m3); t(R.libere(m3) === 'gagne' && R.finTir(m3) === 'gagne', 'victoire dès que tout est libre');
// progression et sauvegarde
const p = R.progressionVide(); t(R.ouvert(p, NIVEAUX, 0) && !R.ouvert(p, NIVEAUX, 1), 'seul le premier niveau est ouvert');
R.enregistre(p, 'a1', 2); t(R.ouvert(p, NIVEAUX, 1), 'le suivant s\'ouvre à la première victoire');
R.enregistre(p, 'a1', 1); t(p.meilleur.a1 === 2, 'une relecture ne baisse jamais le meilleur résultat');
R.enregistre(p, 'a1', 3); t(p.meilleur.a1 === 3, 'meilleur résultat amélioré');
p.son = false; const q = R.lis(R.ecris(p)); t(q.meilleur.a1 === 3 && q.son === false, 'reprise de la sauvegarde');
t(JSON.stringify(R.lis('{abîmé')) === JSON.stringify(R.progressionVide()), 'sauvegarde abîmée : on repart de zéro sans planter');
t(R.lis('{"meilleur":{"a1":9,"a2":"x","a3":2}}').meilleur.a3 === 2 && !R.lis('{"meilleur":{"a1":9}}').meilleur.a1, 'valeurs folles ignorées');
t(R.fusionne({ meilleur: { a1: 1, a2: 3 } }, { meilleur: { a1: 2 } }).meilleur.a1 === 2, 'fusion tablette + serveur');
// l'aperçu suit le vrai tir (même moteur, sans obstacle au début)
for (const tir of [{ angle: 30, puissance: 0.7 }, { angle: 60, puissance: 1 }, { angle: 10, puissance: 0.6 }]) {
  for (const type of ['m', 'p']) {
    const pts = apercu(M, tir, type, 10, 4), w = creeMonde(M, { pieces: [], pinces: [] }); lance(w, tir, type);
    let ecart = 0; for (let i = 0; i < 40; i++) { pas(w); if ((i + 1) % 4 === 0 && w.oiseau) ecart = Math.max(ecart, Math.hypot(w.oiseau.position.x - pts[(i + 1) / 4 - 1].x, w.oiseau.position.y - pts[(i + 1) / 4 - 1].y)); }
    t(ecart < 0.01, 'aperçu = tir ' + JSON.stringify(tir) + ' ' + type + ' (écart ' + ecart + ')');
  }
}
// la pince : libérée une seule fois, quand elle tombe au sol
{ const niv = { pieces: [], pinces: [{ x: 600, y: 500 }], oiseaux: ['m'], seuils: [1, 1] }; const w = creeMonde(M, niv); let n = 0; for (let i = 0; i < 240; i++) n += pas(w).libere.length; t(n === 1 && w.pinces[0].libre, 'une pince qui tombe au sol libère son cerf-volant une seule fois'); }
// la terre cuite se casse sous un choc, la pierre non
{ const niv = { pieces: [{ m: 'terre', x: 600, y: R.SOL - 130, w: 40, h: 260 }, { m: 'pierre', x: 900, y: R.SOL - 130, w: 40, h: 260 }], pinces: [], oiseaux: ['p'] };
  const w = creeMonde(M, niv); lance(w, { angle: 0, puissance: 1 }, 'p'); let cas = 0; for (let i = 0; i < 120; i++) cas += pas(w).casse.length; t(cas === 1 && w.corps.length === 1 && w.corps[0].info.m === 'pierre', 'terre cuite cassée, pierre intacte'); }
// le tir rapide ne traverse pas une planche fine (12 unités)
{ const niv = { pieces: [{ m: 'pierre', x: 700, y: R.SOL - 300, w: 12, h: 600, fixe: true }], pinces: [], oiseaux: ['m'] };
  for (const a of [-10, 0, 10, 20, 30]) { const w = creeMonde(M, niv); lance(w, { angle: a, puissance: 1 }, 'm'); let passe = false; for (let i = 0; i < 120; i++) { pas(w); if (w.oiseau && w.oiseau.position.x > 706) passe = true; } t(!passe, 'pas de traversée à ' + a + '°'); } }
// le tir finit (calme ou plafond de 8 s simulées), et l'état est le même à chaque fois (déterminisme)
{ const P = new Partie(M, NIVEAUX[0]); const avant = Date.now(); P.tire({ angle: 40, puissance: 0.3 }); t(P.m.etat !== 'vol', 'le tir se résout'); }
const a = rejoue(M, NIVEAUX[9], NIVEAUX[9].ref), c = rejoue(M, NIVEAUX[9], NIVEAUX[9].ref); t(JSON.stringify(a) === JSON.stringify(c), 'même suite de tirs = même résultat');
console.log(ko ? `✗ ${ko} échecs, ${ok} réussites` : `✓ ${ok} vérifications des règles et de la physique réussies`); process.exit(ko ? 1 : 0);
