/* Gattous — les neuf chats originaux de la famille : « en vrai » (images ComfyUI, img/) ou dessinés en SVG (au choix dans le menu ; toujours dessinés dans la version en un fichier). Chacun a sa silhouette, ses oreilles et son objet tunisien.
   tete(k) : la tête seule, pour la grille et le clavier (100 × 100). corps(k) : le chat entier, pour le refuge (160 × 170, les pattes à y = 160). */
export const CHATS = [
  { k:1, nom:'Louz',     ar:'لُوز',     mot:'amande',     d:'le malin à la chéchia',            c:'#f3d9a8', f:'#c99a5b', y:'#3f7d3a', o:'pointu', rx:35, ry:31 },
  { k:2, nom:'Zitoun',   ar:'زَيْتُون', mot:'olive',      d:'le grand maigre aux oreilles géantes', c:'#3b4056', f:'#1d2030', y:'#ffd23f', o:'grand', rx:27, ry:33 },
  { k:3, nom:'Mechmech', ar:'مِشْمِش',  mot:'abricot',    d:'le gros gourmand tout rond',       c:'#ff9a3d', f:'#cf5f12', y:'#2b4a1f', o:'petit', rx:43, ry:35 },
  { k:4, nom:'Sokkar',   ar:'سُكَّر',   mot:'sucre',      d:'la princesse à grande fourrure',   c:'#ffffff', f:'#b9c3dc', y:'#2f8fe0', o:'petit', rx:31, ry:28 },
  { k:5, nom:'Felfel',   ar:'فِلْفِل',  mot:'poivre',     d:'le curieux aux oreilles pliées',   c:'#a3a9b5', f:'#666e80', y:'#e07b1a', o:'plie', rx:39, ry:33 },
  { k:6, nom:'Kammoun',  ar:'كَمُّون',  mot:'cumin',      d:'le rêveur au masque brun',         c:'#ead7bd', f:'#5a3a2a', y:'#3fa4ff', o:'pointu', rx:31, ry:32 },
  { k:7, nom:'Harissa',  ar:'هَرِيسَة', mot:'piment',     d:'la courageuse à l\'oreille cassée', c:'#d9482b', f:'#33201c', y:'#ffe14a', o:'casse', rx:36, ry:31 },
  { k:8, nom:'Naanaa',   ar:'نَعْنَاع', mot:'menthe',     d:'le dormeur à la feuille de menthe', c:'#7fa7b5', f:'#466a7a', y:'#23424e', o:'ecarte', rx:39, ry:28 },
  { k:9, nom:'Fella',    ar:'فُلَّة',   mot:'fleur de jasmin', d:'la coquette à trois couleurs', c:'#fff6e8', f:'#4a3630', y:'#7a4fc0', o:'touffu', rx:35, ry:31 }
];
const S = 'stroke="#241634" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"';
const P = (d, f, x = S) => `<path d="${d}" fill="${f}" ${x}/>`, E = (x, y, rx, ry, f, s = S) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${s}/>`, N = 'stroke="none"', T = (d, c = '#241634', w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const miroir = s => s + `<g transform="translate(100) scale(-1 1)">${s}</g>`;
const OREILLES = {
  pointu:(c, i) => miroir(P('M17 54 L19 15 L48 34Z', c) + P('M24 42 L25 25 L37 34Z', i, N)),
  grand:(c, i) => miroir(P('M23 54 L5 2 L47 28Z', c) + P('M25 40 L14 14 L36 27Z', i, N)),
  petit:(c, i) => miroir(P('M19 38 L24 14 L43 26Z', c) + P('M25 30 L28 20 L35 26Z', i, N)),
  plie:(c, i, f) => miroir(P('M16 46 Q12 20 40 26 L44 34Z', c) + P('M15 45 Q12 26 27 25 Q34 38 28 46 Q20 50 15 45Z', f)),
  casse:(c, i, f) => P('M17 54 L16 14 L47 34Z', c) + P('M23 42 L23 25 L36 34Z', i, N) + P('M83 54 L82 32 L74 34 L73 25 L53 34Z', f),
  ecarte:(c, i) => miroir(P('M20 62 L-1 34 L42 34Z', c) + P('M20 53 L9 38 L32 38Z', i, N)),
  touffu:(c, i, f) => P('M17 54 L16 12 L48 34Z', '#f08a3a') + P('M83 54 L84 12 L52 34Z', f) + T('M16 12 L11 3 M16 12 L18 2 M84 12 L89 3 M84 12 L82 2') + miroir(P('M24 42 L24 24 L37 34Z', i, N))
};
const oeil = (x, y, c, r = 7) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r + 1}" fill="#fff"/><ellipse cx="${x}" cy="${y}" rx="${r - 1}" ry="${r}" fill="${c}"/><ellipse cx="${x}" cy="${y}" rx="${r * .4}" ry="${r * .8}" fill="#150d1f"/><circle cx="${x + 2}" cy="${y - 3}" r="1.8" fill="#fff"/>`;
const fleur = (x, y, r) => [0, 72, 144, 216, 288].map(a => `<ellipse cx="${x}" cy="${y - r}" rx="${r * .55}" ry="${r}" fill="#fff" stroke="#241634" stroke-width="1.6" transform="rotate(${a} ${x} ${y})"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${r * .5}" fill="#ffd23f"/>`;
let nid = 0;
export function dansTete(k){
  const q = CHATS[k - 1], { c, f, rx, ry } = q, cy = 60, id = 'gt' + (++nid), rose = '#f59ab0', Y = k === 3 ? 57 : 58;
  let s = '';
  if(k === 4) s += P(Array.from({ length:18 }, (_, i) => { const a = i / 18 * Math.PI * 2, r = i % 2 ? 35 : 46; return (i ? 'L' : 'M') + (50 + Math.cos(a) * r).toFixed(1) + ' ' + (58 + Math.sin(a) * r * .86).toFixed(1); }).join(' ') + 'Z', '#e8ecf8');
  s += OREILLES[q.o](k === 6 ? f : c, k === 6 ? '#8a5f4a' : rose, f);
  s += `<clipPath id="${id}"><ellipse cx="50" cy="${cy}" rx="${rx}" ry="${ry}"/></clipPath>` + E(50, cy, rx, ry, c, N) + `<g clip-path="url(#${id})">`;
  if(k === 1) s += E(50, 80, 17, 13, '#fff3d8', N);
  if(k === 3) s += P('M50 22 L45 44 L55 44Z M35 24 L36 42 L43 38Z M65 24 L64 42 L57 38Z M4 56 L22 60 L4 66Z M4 72 L22 72 L6 80Z M96 56 L78 60 L96 66Z M96 72 L78 72 L94 80Z', f, N) + E(50, 80, 20, 14, '#ffe0b8', N);
  if(k === 5) s += E(50, 82, 22, 16, '#e6e9ef', N) + P('M50 26 L46 42 L54 42Z M38 28 L38 41 L44 40Z M62 28 L62 41 L56 40Z', f, N);
  if(k === 6) s += E(50, 70, 22, 25, f, N) + E(50, 70, 14, 16, '#3d2519', N);
  if(k === 7) s += `<path d="M50 20 L100 20 L100 100 L54 100 L48 74 L56 60Z" fill="${f}"/>` + E(30, 82, 12, 9, f, N) + E(74, 48, 8, 6, c, N);
  if(k === 9) s += E(27, 42, 20, 20, '#f08a3a', N) + E(76, 44, 17, 21, f, N);
  s += '</g>' + E(50, cy, rx, ry, 'none');
  // les yeux
  const e = k === 2 ? 11 : k === 3 ? 17 : k === 6 ? 13 : 15;
  if(k === 8) s += T(`M${50 - e - 7} ${Y} q7 7 14 0 M${50 + e - 7} ${Y} q7 7 14 0`, '#241634', 4);
  else if(k === 7) s += oeil(50 - e, Y, q.y) + T(`M${50 + e - 7} ${Y + 2} L${50 + e + 7} ${Y - 2}`, '#ffd9c9', 4) + T(`M${50 + e - 3} ${Y - 11} L${50 + e + 4} ${Y + 9}`, '#ffd9c9', 2);
  else s += oeil(50 - e, Y, q.y, k === 5 ? 9 : 7) + oeil(50 + e, Y, q.y, k === 5 ? 9 : 7);
  if(k === 9 || k === 4) s += T(`M${50 - e - 7} ${Y - 4} l-5 -4 M${50 + e + 7} ${Y - 4} l5 -4`);
  // le nez, la bouche, les moustaches
  const cl = k === 2 || k === 6 ? '#f7e9dc' : '#241634';
  s += `<path d="M45 70 H55 L50 76Z" fill="${rose}" stroke="${cl}" stroke-width="1.5" stroke-linejoin="round"/>` + T('M50 76 V79 M50 79 Q46 85 41 81 M50 79 Q54 85 59 81', cl, 2.6);
  s += T(`M${50 - rx + 10} 70 L${50 - rx - 5} 67 M${50 - rx + 10} 75 L${50 - rx - 5} 78 M${50 + rx - 10} 70 L${50 + rx + 5} 67 M${50 + rx - 10} 75 L${50 + rx + 5} 78`, k === 2 ? '#aeb6d6' : '#241634', 2);
  // l'objet de chacun
  if(k === 1) s += P('M33 34 Q34 12 50 12 Q66 12 67 34 Q50 40 33 34Z', '#d7263d') + T('M50 12 Q66 6 71 20', '#1f2a66', 3) + `<path d="M68 19 h6 l2 11 h-10z" fill="#1f2a66"/>`;
  if(k === 8) s += P('M50 34 Q30 30 32 12 Q52 12 50 34Z', '#4fc06a') + P('M50 34 Q70 32 71 15 Q52 14 50 34Z', '#37a355') + T('M50 34 L38 19 M50 34 L65 21', '#1f6b34', 2);
  if(k === 9) s += fleur(80, 28, 9);
  return s;
}
const teteSVG = (k, cl = '') => `<svg class="tete ${cl}" viewBox="-2 0 104 104" aria-hidden="true">${dansTete(k)}</svg>`;

const met = (k, x, y, s, r = 0) => `<g transform="translate(${x} ${y}) scale(${s}) rotate(${r} 50 60)">${dansTete(k)}</g>`;
const queue = (d, c, w = 13) => T(d, '#241634', w + 6) + T(d, c, w);
const patte = (x, y, h, c, w = 13) => `<path d="M${x} ${y} v${h - 5} q0 5 5 5 h${w - 6} q5 0 5 -5 v${-h + 5}" fill="${c}" ${S}/>`;
/** le chat entier : neuf poses, neuf silhouettes */
export function dansCorps(k){
  const { c, f } = CHATS[k - 1];
  switch(k){
    case 1: return queue('M106 148 Q146 152 140 118 Q136 104 126 112', c) + P('M42 160 Q36 104 78 88 Q122 104 116 160Z', c) + E(79, 136, 19, 22, '#fff3d8', N) + patte(60, 138, 22, c) + patte(84, 138, 22, c) + met(k, 35, 14, .88);
    case 2: return queue('M98 152 Q142 150 132 104 Q124 70 138 50', c, 9) + P('M56 160 Q50 100 68 58 H92 Q108 104 104 160Z', c) + patte(60, 118, 42, c, 12) + patte(84, 118, 42, c, 12) + P('M62 72 Q80 82 98 72 L96 82 Q80 91 64 82Z', '#3f9a5a') + met(k, 36, -14, .88);
    case 3: return queue('M126 128 Q156 122 148 100', c, 15) + E(80, 118, 60, 42, c) + P('M36 96 L56 104 L32 108Z M24 118 L46 120 L26 128Z M124 96 L104 104 L128 108Z M136 118 L114 120 L134 128Z', f, N) + E(80, 132, 34, 25, '#ffe0b8', N) + E(52, 156, 17, 8, c) + E(108, 156, 17, 8, c) + met(k, 33, 24, .94);
    case 4: return P('M112 150 Q104 96 126 62 Q134 78 144 74 Q142 92 154 98 Q146 112 154 126 Q140 156 112 154Z', '#ffffff') + P('M22 160 L30 148 L20 138 L32 128 L28 114 L44 112 L50 98 L70 100 L92 98 L104 110 L116 112 L114 126 L126 136 L116 146 L124 160Z', c) + E(54, 154, 15, 7, c) + E(88, 154, 15, 7, c) + T('M48 124 L58 133 L71 126 L84 134 L95 124', '#b9c3dc') + met(k, 21, 32, .98) + `<path d="M56 66 l2 -13 l7 7 l5 -10 l5 10 l7 -7 l2 13z" fill="#ffd23f" ${S}/>`;
    case 5: return queue('M36 108 Q14 100 18 70 Q22 44 44 50 Q58 58 46 72', c, 10) + patte(38, 122, 38, f) + patte(92, 122, 38, f) + P('M28 126 Q26 92 60 94 L104 94 Q122 98 118 130 Q90 142 40 138 Q30 136 28 126Z', c) + P('M52 94 L56 112 L62 94Z M70 94 L74 114 L80 94Z', f, N) + patte(50, 128, 32, c) + patte(104, 128, 32, c) + met(k, 72, 36, .86, 8);
    case 6: return queue('M128 82 Q150 70 142 40 Q136 26 126 34', f, 10) + patte(108, 100, 60, f, 13) + patte(122, 98, 62, f, 13) + P('M24 146 Q44 112 90 94 Q112 62 134 78 Q148 92 138 124 Q100 128 72 150 Q40 164 24 146Z', c) + P('M62 142 L16 150 Q4 152 8 160 H70Z', f) + P('M46 126 Q62 128 72 144 L62 152 Q50 138 38 134Z', '#d7263d') + met(k, 2, 60, .84, -6);
    case 7: return queue('M128 118 Q138 80 122 60 Q134 46 126 30', f, 12) + patte(34, 120, 40, c) + patte(110, 118, 42, f) + P('M28 132 Q34 74 82 66 Q134 70 130 132 Q112 128 100 114 Q80 100 58 116 Q44 134 28 132Z', c) + P('M82 66 Q134 70 130 132 Q112 128 100 114 Q92 90 82 66Z', f, N) + P('M52 78 L50 66 L62 72 L66 58 L76 67 L86 55 L92 68 L104 60 L106 74 L118 72 L116 84', f) + E(48, 104, 9, 7, f, N) + patte(52, 118, 42, c) + patte(96, 116, 44, f) + met(k, -4, 62, .84, -4);
    case 8: return P('M14 160 Q6 112 58 110 Q132 104 150 138 Q156 160 140 160Z', c) + queue('M142 152 Q110 164 78 154', c, 11) + P('M84 108 L90 124 L97 107Z M106 109 L111 126 L118 113Z', f, N) + met(k, 6, 72, .86, -5) + `<g fill="#fff" stroke="#241634" stroke-width="1" font-family="sans-serif" font-weight="800"><text x="98" y="92" font-size="20">z</text><text x="114" y="74" font-size="26">z</text></g>`;
    default: return queue('M110 150 Q150 154 146 122 Q138 100 150 88', f) + P('M44 160 Q38 106 80 90 Q120 106 116 160Z', c) + E(104, 138, 11, 17, '#f08a3a', N) + E(56, 118, 9, 12, f, N) + P('M44 160 Q38 106 80 90 Q120 106 116 160Z', 'none') + patte(66, 138, 22, c) + patte(88, 138, 22, c) + T('M56 104 Q80 118 104 104', '#241634', 5) + T('M56 104 Q80 118 104 104', '#fff', 2) + P('M48 116 Q22 112 20 84 Q20 72 31 73 Q40 75 39 88 Q46 98 60 100Z', c) + met(k, 36, 16, .88);
  }
}
const corpsSVG = (k, cl = '') => `<svg class="corps ${cl}" viewBox="-6 -20 172 184" aria-hidden="true">${dansCorps(k)}</svg>`;

/* ---------- en vrai ou dessinés ---------- */
const IMG = new URL('./img/', import.meta.url).href;
export const style = { vrai:true };
const id = k => CHATS[k - 1].nom.toLowerCase();
/** largeur / hauteur de chaque image, et sa taille à côté des autres (docs/gattous/build_images.py) */
export const FORMES = [[0.617, 0.85], [0.604, 1.08], [0.854, 1], [1.031, 0.95], [1.007, 0.95], [0.735, 0.95], [0.707, 1], [1.296, 0.6], [0.711, 1.02]];
export const imageCorps = k => IMG + 'c_' + id(k) + '.webp', imageToit = IMG + 'toit.webp';
export const tete = (k, cl = '') => style.vrai ? `<img class="tete ${cl}" src="${IMG}t_${id(k)}.webp" alt="" draggable="false">` : teteSVG(k, cl);
export const corps = (k, cl = '') => style.vrai ? `<img class="corps ${cl}" src="${imageCorps(k)}" alt="" draggable="false">` : corpsSVG(k, cl);
