// Maknine — les 12 niveaux, en données. Pièces : { m: 'roseau'|'terre'|'pierre', x, y (centre), w, h, a (degrés), fixe, rampe }.
// pinces : { x, y } (centre de la pince, posée sur une pièce) ; oiseaux : 'm' chardonneret, 'p' pigeon (lourd) ;
// seuils : [3 étoiles si ≤, 2 étoiles si ≤] oiseaux utilisés ; ref : les tirs de référence (docs/maknine/cherche.mjs).
import { SOL } from './regles.js';

const P = (m, x, y, w, h, o = {}) => ({ m, x, y, w, h, ...o });
// une colonne posée au sol (ou sur un niveau « bas »)
const col = (m, x, h, w = 30, bas = SOL) => P(m, x, bas - h / 2, w, h);
// une planche posée sur des colonnes de hauteur h (épaisseur e)
const dalle = (m, x, l, h, e = 20, bas = SOL) => P(m, x, bas - h - e / 2, l, e);
const pince = (x, dessus, c) => ({ x, y: dessus - 8.5, c });

export const LIEUX = [
  { id: 'atelier', nom: "L'Atelier des potiers", ar: 'ورشة الفخّار', fond: 'fond_atelier' },
  { id: 'souk', nom: 'Le Souk aux tissus', ar: 'سوق القماش', fond: 'fond_souk' },
  { id: 'terrasses', nom: 'Les Terrasses', ar: 'السطوح', fond: 'fond_terrasses' },
];

export const NIVEAUX = [
  // ---------------- l'Atelier des potiers : les tirs directs ----------------
  { id: 'a1', lieu: 'atelier', nom: 'La première tour', aide: "Tire le chardonneret vers l'arrière, vise la tour et lâche ! Si la pince tombe, le cerf-volant s'envole.",
    pieces: [col('terre', 960, 120, 34), col('terre', 1060, 120, 34), dalle('roseau', 1010, 190, 120)],
    pinces: [pince(1010, SOL - 140)], oiseaux: ['m', 'm', 'm', 'm'], seuils: [1, 2] },
  { id: 'a2', lieu: 'atelier', nom: 'Les pieds fragiles', aide: "Regarde bien : la terre cuite (orange, à petits points) se casse. Vise les pieds de la table, pas la pierre !",
    pieces: [col('terre', 1100, 130, 32), col('terre', 1220, 130, 32), dalle('pierre', 1160, 180, 130, 24), col('roseau', 900, 70, 24)],
    pinces: [pince(1160, SOL - 154)], oiseaux: ['m', 'm', 'm', 'm'], seuils: [1, 2] },
  { id: 'a3', lieu: 'atelier', nom: 'La jarre perchée', aide: "La pince est tout en haut : tire plus haut, en cloche.",
    pieces: [P('pierre', 1180, SOL - 140, 80, 280, { fixe: true }), P('terre', 1180, SOL - 280 - 26, 52, 52), col('roseau', 1000, 90, 22)],
    pinces: [pince(1180, SOL - 332)], oiseaux: ['m', 'm', 'm', 'm'], seuils: [1, 2] },
  { id: 'a4', lieu: 'atelier', nom: 'Le toit de pierre', aide: "Voici le pigeon : il est lourd et pousse fort. Garde-le pour la pince cachée sous le toit !",
    pieces: [col('terre', 880, 100, 30), col('terre', 960, 100, 30), dalle('roseau', 920, 130, 100, 18),
      col('pierre', 1240, 110, 28), col('pierre', 1360, 110, 28), dalle('pierre', 1300, 160, 110, 24), P('terre', 1300, SOL - 20, 40, 40)],
    pinces: [pince(920, SOL - 118), pince(1300, SOL - 40)], oiseaux: ['m', 'p', 'm', 'p'], seuils: [2, 3] },

  // ---------------- le Souk aux tissus : les cascades et la rampe ----------------
  { id: 's1', lieu: 'souk', nom: 'Les dominos', aide: "Fais tomber le premier roseau : les autres tombent les uns sur les autres !",
    pieces: [col('roseau', 820, 150, 16), col('roseau', 890, 150, 16), col('roseau', 960, 150, 16), col('roseau', 1030, 150, 16), col('roseau', 1100, 150, 16), P('terre', 1185, SOL - 25, 50, 50)],
    pinces: [pince(1185, SOL - 50)], oiseaux: ['m', 'm', 'm'], seuils: [1, 2] },
  { id: 's2', lieu: 'souk', nom: 'La rampe', aide: "La pince est sous un toit. Fais rebondir le chardonneret sur la rampe en bois, à droite !",
    pieces: [P('pierre', 1000, SOL - 160, 40, 320, { fixe: true }), P('pierre', 1210, SOL - 150, 240, 24, { fixe: true }), P('terre', 1200, SOL - 30, 40, 60),
      P('roseau', 1440, SOL - 120, 220, 22, { rampe: true, a: -38 })],
    pinces: [pince(1200, SOL - 60)], oiseaux: ['m', 'm', 'm', 'm', 'm'], seuils: [1, 3] },
  { id: 's3', lieu: 'souk', nom: 'La pierre qui tombe', aide: "Fais basculer la tour de roseau : la pierre tombera sur le petit toit de terre cuite.",
    pieces: [col('roseau', 1000, 170, 20), col('roseau', 1060, 170, 20), dalle('roseau', 1030, 110, 170, 16), P('pierre', 1030, SOL - 186 - 27, 54, 54),
      col('terre', 1120, 70, 22), col('terre', 1200, 70, 22), dalle('terre', 1160, 110, 70, 18), P('pierre', 1160, SOL - 15, 30, 30)],
    pinces: [pince(1160, SOL - 30)], oiseaux: ['m', 'm', 'p', 'm'], seuils: [3, 4] },
  { id: 's4', lieu: 'souk', nom: 'Deux cerfs-volants', aide: "Un cerf-volant en haut, un autre caché : la rampe peut t'aider pour le second.",
    pieces: [col('terre', 860, 150, 28), col('terre', 940, 150, 28), dalle('roseau', 900, 110, 150, 18),
      P('pierre', 1120, SOL - 130, 36, 260, { fixe: true }), P('pierre', 1290, SOL - 140, 200, 22, { fixe: true }), P('terre', 1280, SOL - 25, 44, 50),
      P('roseau', 1480, SOL - 110, 200, 22, { rampe: true, a: -40 })],
    pinces: [pince(900, SOL - 168), pince(1280, SOL - 50)], oiseaux: ['m', 'm', 'p', 'm', 'm'], seuils: [2, 3] },

  // ---------------- les Terrasses : tout ensemble ----------------
  { id: 't1', lieu: 'terrasses', nom: 'La maison à étages', aide: "Une maison à deux étages : un cerf-volant au premier, un sur le toit.",
    pieces: [col('terre', 1060, 110, 30), col('terre', 1200, 110, 30), dalle('roseau', 1130, 170, 110, 18),
      col('terre', 1080, 100, 26, SOL - 128), col('terre', 1180, 100, 26, SOL - 128), dalle('pierre', 1130, 140, 100, 22, SOL - 128)],
    pinces: [pince(1130, SOL - 128), pince(1130, SOL - 250)], oiseaux: ['m', 'p', 'm', 'm'], seuils: [2, 3] },
  { id: 't2', lieu: 'terrasses', nom: 'Les deux piliers', aide: "Deux piliers, deux cerfs-volants. Le plus loin se cache derrière un mur : essaie la rampe.",
    pieces: [P('pierre', 950, SOL - 110, 60, 220, { fixe: true }), P('terre', 950, SOL - 220 - 24, 48, 48),
      P('pierre', 1250, SOL - 170, 40, 340, { fixe: true }), P('terre', 1360, SOL - 30, 50, 60), P('pierre', 1370, SOL - 200, 200, 22, { fixe: true }),
      P('roseau', 1540, SOL - 150, 200, 22, { rampe: true, a: -45 })],
    pinces: [pince(950, SOL - 268), pince(1360, SOL - 60)], oiseaux: ['m', 'm', 'm', 'p', 'm', 'm'], seuils: [4, 5] },
  { id: 't3', lieu: 'terrasses', nom: 'Le fortin', aide: "Le fortin de pierre est solide. Le pigeon peut le pousser, ou fais tomber les dominos dessus.",
    pieces: [col('roseau', 860, 140, 16), col('roseau', 930, 140, 16), col('roseau', 1000, 140, 16),
      col('pierre', 1080, 100, 26), col('pierre', 1220, 100, 26), dalle('terre', 1150, 170, 100, 20), P('terre', 1150, SOL - 20, 40, 40),
      col('terre', 1110, 60, 22, SOL - 120), col('terre', 1190, 60, 22, SOL - 120), dalle('roseau', 1150, 110, 60, 16, SOL - 120)],
    pinces: [pince(1150, SOL - 40), pince(1150, SOL - 196)], oiseaux: ['p', 'm', 'p', 'm', 'm'], seuils: [2, 3] },
  { id: 't4', lieu: 'terrasses', nom: 'La grande fête', aide: "Trois cerfs-volants pour la fête : tours, toit et rampe. Réfléchis avant chaque tir !",
    pieces: [col('terre', 820, 120, 28), col('terre', 900, 120, 28), dalle('roseau', 860, 110, 120, 18),
      col('roseau', 1000, 160, 16), col('roseau', 1070, 160, 16), P('pierre', 1100, SOL - 130, 30, 260, { fixe: true }),
      P('pierre', 1260, SOL - 150, 180, 22, { fixe: true }), P('terre', 1250, SOL - 25, 44, 50),
      P('roseau', 1470, SOL - 120, 200, 22, { rampe: true, a: -40 }), P('pierre', 1100, SOL - 260 - 24, 48, 48)],
    pinces: [pince(860, SOL - 138), pince(1250, SOL - 50), pince(1100, SOL - 308)], oiseaux: ['m', 'p', 'm', 'm', 'p', 'm'], seuils: [2, 4] },
];

// Les tirs de référence (trouvés par docs/maknine/cherche.mjs, rejoués par docs/maknine/test-niveaux.mjs) : ils gagnent avec 3 étoiles.
const REF = {"a1":[{angle:-10, puissance:0.8}], "a2":[{angle:-10, puissance:0.95}], "a3":[{angle:16, puissance:1}], "a4":[{angle:0, puissance:0.95}, {angle:6, puissance:1}], "s1":[{angle:80, puissance:1}], "s2":[{angle:30, puissance:0.7}], "s3":[{angle:2, puissance:1}, {angle:68, puissance:0.75}, {angle:2, puissance:0.85}], "s4":[{angle:-10, puissance:0.65}, {angle:26, puissance:0.75}], "t1":[{angle:-10, puissance:0.7}, {angle:70, puissance:0.7}], "t2":[{angle:12, puissance:0.85}, {angle:58, puissance:0.75}, {angle:46, puissance:0.7}, {angle:60, puissance:0.75}], "t3":[{angle:38, puissance:0.55}], "t4":[{angle:78, puissance:0.9}, {angle:62, puissance:0.75}]};
for (const n of NIVEAUX) n.ref = REF[n.id];
