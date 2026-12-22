/* Gattous — le refuge : un toit de la médina au crépuscule (tuiles lavande, fenêtres dorées), 3 terrasses de 3 places. Tout en SVG. */
import { CHATS, dansCorps, style, FORMES, imageCorps, imageToit } from './chats.js';
/* les coussins : débloqués quand les neuf chats sont là */
export const COUSSINS = [
  { id:'rouge', c:'#d7263d', m:'#ffb3a7' }, { id:'bleu', c:'#1f6fd8', m:'#bfe0ff' }, { id:'vert', c:'#2fa06a', m:'#c9f2d4' }, { id:'jaune', c:'#f2b01e', m:'#fff1b8' }, { id:'violet', c:'#7a3cc4', m:'#e3ccff' },
  { id:'rose', c:'#ee5f9c', m:'#ffd9ea' }, { id:'orange', c:'#f07a1f', m:'#ffe0b8' }, { id:'turquoise', c:'#17a2a8', m:'#c4fbf6' }, { id:'blanc', c:'#f3eee2', m:'#1f6fd8' }, { id:'nuit', c:'#2a2352', m:'#ffcf5c' } ];
const O = 'stroke="#241634" stroke-width="3" stroke-linejoin="round"';
const fenetre = (x, y) => `<path d="M${x} ${y + 66} v-40 a22 22 0 0 1 44 0 v40z" fill="url(#gOr)" ${O}/><path d="M${x + 22} ${y + 5} v61 M${x} ${y + 34} h44" stroke="#8a4d14" stroke-width="3"/><rect x="${x - 15}" y="${y + 20}" width="13" height="46" rx="3" fill="#3f6fd0" ${O}/><rect x="${x + 46}" y="${y + 20}" width="13" height="46" rx="3" fill="#3f6fd0" ${O}/>`;
const porte = (x, y) => `<path d="M${x} ${y + 88} v-52 a30 30 0 0 1 60 0 v52z" fill="#2f5fc4" ${O}/><path d="M${x + 30} ${y + 8} v80" stroke="#1a3576" stroke-width="3"/>${[24, 40, 56, 72].map(d => `<circle cx="${x + 14}" cy="${y + d}" r="2.6" fill="#ffcf5c"/><circle cx="${x + 46}" cy="${y + d}" r="2.6" fill="#ffcf5c"/>`).join('')}`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const YS = [306, 586, 866];
/** le refuge « en vrai » : la photo de la médina au crépuscule, trois terrasses ; plus on est devant, plus le chat est grand */
const RANGS = [{ y:462, h:150, x:[262, 512, 762] }, { y:694, h:172, x:[232, 512, 792] }, { y:946, h:196, x:[242, 520, 798] }];
function refugeVrai(refuge, o){ let s = `<svg class="toit" viewBox="0 0 1024 1024" ${o.actif ? 'role="group" aria-label="Le refuge sur les toits"' : 'aria-hidden="true"'}><image href="${imageToit}" width="1024" height="1024"/>`;
  CHATS.forEach((c, i) => { const R = RANGS[Math.floor(i / 3)], x = R.x[i % 3], y = R.y, h = refuge[c.k], u = R.h / 200;
    if(!h){ s += `<g opacity=".85"><circle cx="${x}" cy="${y - 40 * u}" r="${36 * u}" fill="rgba(36,22,52,.5)" stroke="#fff" stroke-width="3" stroke-dasharray="8 8"/><text x="${x}" y="${y - 26 * u}" text-anchor="middle" font-size="${40 * u}" font-weight="800" fill="#fff" font-family="Nunito, sans-serif">?</text></g>`; return; }
    const [r, t] = FORMES[c.k - 1], H = R.h * t, W = H * r, q = COUSSINS.find(q => q.id === h.coussin), n = esc(h.nom || c.nom), f = 25 * Math.sqrt(u), l = Math.max(80, (h.nom || c.nom).length * f * .62 + 28), l2 = Math.max(W * .6, 84 * u);
    s += `<g class="place ${o.arrive === c.k ? 'arrive' : ''}" data-k="${c.k}" ${o.actif ? `tabindex="0" role="button" aria-label="${n}"` : ''}><ellipse cx="${x}" cy="${y}" rx="${W * .5}" ry="${11 * u}" fill="rgba(20,8,40,.38)"/><g class="bete">` +
      (q ? `<g><ellipse cx="${x}" cy="${y + 2}" rx="${l2}" ry="${24 * u}" fill="${q.c}"/><ellipse cx="${x}" cy="${y - 6 * u}" rx="${l2 * .94}" ry="${17 * u}" fill="#fff" opacity=".22"/>${[-.62, 0, .62].map(d => `<path d="M${x + d * l2 - 11 * u} ${y + 10 * u} l${11 * u} ${-8 * u} l${11 * u} ${8 * u} l${-11 * u} ${8 * u}z" fill="${q.m}"/>`).join('')}</g>` : '') +
      `<image href="${imageCorps(c.k)}" x="${x - W / 2}" y="${y - H + (q ? -2 * u : 6 * u)}" width="${W}" height="${H}"/></g><rect class="plaque" x="${x - l / 2}" y="${y + 14 * u}" width="${l}" height="${f * 1.35}" rx="${f * .5}" fill="#2b1d4f" stroke="#ffcf5c" stroke-width="2.5"/><text x="${x}" y="${y + 14 * u + f}" text-anchor="middle" font-size="${f}" font-weight="800" fill="#fff" font-family="Nunito, sans-serif">${n}</text></g>`; });
  return s + '</svg>'; }
let nr = 0;
/** refuge : { <k>:{ nom, coussin } } ; o.actif : on peut toucher les chats ; o.arrive : le chat qui arrive */
export function dessineRefuge(refuge, o = {}){ if(style.vrai) return refugeVrai(refuge, o);
  let s = `<svg class="toit" viewBox="0 0 960 960" ${o.actif ? 'role="group" aria-label="Le refuge sur les toits"' : 'aria-hidden="true"'}><defs>
  <linearGradient id="gCiel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#33236b"/><stop offset=".55" stop-color="#8d4f94"/><stop offset="1" stop-color="#ffab73"/></linearGradient>
  <linearGradient id="gOr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset="1" stop-color="#ffb02e"/></linearGradient>
  <linearGradient id="gMur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c6b4de"/><stop offset="1" stop-color="#ece0f2"/></linearGradient>
  <pattern id="pTuile" width="40" height="26" patternUnits="userSpaceOnUse"><rect width="40" height="26" fill="#8f79cf"/><path d="M-20 0 a20 20 0 0 0 40 0 a20 20 0 0 0 40 0" fill="#b9a5e8" stroke="#6a54a8" stroke-width="2"/><path d="M0 13 a20 20 0 0 0 40 0" fill="#a78fe0" stroke="#6a54a8" stroke-width="2"/></pattern></defs>
  <rect width="960" height="420" fill="url(#gCiel)"/>`;
  for(const [x, y, r] of [[60, 50, 2.5], [170, 96, 2], [290, 40, 3], [410, 84, 2], [520, 36, 2.5], [640, 92, 2], [890, 60, 3], [840, 150, 2], [110, 160, 2]]) s += `<circle class="etoile" style="animation-delay:-${x % 7 * .4}s" cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`;
  s += `<path d="M770 40 a46 46 0 1 0 40 74 a38 38 0 1 1 -40 -74z" fill="#fff1c4"/>`;
  // la médina au loin : dômes, minaret, palmiers
  s += `<g fill="#5b3a7c"><path d="M0 330 V214 h70 v-22 h60 v30 h40 q0 -52 48 -52 q48 0 48 52 h64 v-34 h84 v26 h70 v-20 h56 v22 h60 q0 -40 38 -40 q38 0 38 40 h70 v-24 h90 v18 h54 v120z"/><path d="M356 330 V108 h-6 v-12 h50 v12 h-6 V330z M366 96 V70 h18 v26z M362 70 l13 -24 l13 24z"/></g><g fill="#ffcf5c">${[[36, 236], [92, 214], [206, 232], [374, 130], [320, 220], [470, 226], [560, 222], [730, 232], [840, 214]].map(([x, y]) => `<rect x="${x}" y="${y}" width="10" height="16" rx="5"/>`).join('')}</g>`;
  YS.forEach((y, r) => {
    const g = r === 2 ? 0 : r === 1 ? 14 : 30, w = 960 - 2 * g;
    s += `<rect x="${g + 10}" y="${y + 56}" width="${w - 20}" height="${r < 2 ? 240 : 80}" fill="url(#gMur)"/>`;
    if(r < 2){ const Y = y + 92; s += fenetre(280, Y) + fenetre(636, Y) + (r ? porte(-20 + 480 - 10, Y - 16) : fenetre(458, Y)) + fenetre(66, Y) + fenetre(850, Y); }
    s += `<path d="M${g} ${y + 60} L${g + 22} ${y - 22} H${960 - g - 22} L${960 - g} ${y + 60}Z" fill="url(#pTuile)" ${O}/><rect x="${g - 4}" y="${y + 54}" width="${w + 8}" height="10" rx="5" fill="#6a54a8" ${O}/>`;
  });
  // une guirlande de lumières et un pot de jasmin
  s += `<path d="M30 300 Q250 250 480 292 T930 296" fill="none" stroke="#241634" stroke-width="2" opacity=".5"/>`;
  CHATS.forEach((c, i) => {
    const r = Math.floor(i / 3), x = 176 + (i % 3) * 304, y = YS[r], h = refuge[c.k];
    if(!h){ s += `<g opacity=".75"><circle cx="${x}" cy="${y - 34}" r="34" fill="rgba(36,22,52,.45)" stroke="#fff" stroke-width="3" stroke-dasharray="8 8"/><text x="${x}" y="${y - 21}" text-anchor="middle" font-size="38" font-weight="800" fill="#fff" font-family="Nunito, sans-serif">?</text></g>`; return; }
    const q = COUSSINS.find(q => q.id === h.coussin), n = esc(h.nom || c.nom), L = Math.max(84, (h.nom || c.nom).length * 15 + 30);
    s += `<g class="place ${o.arrive === c.k ? 'arrive' : ''}" data-k="${c.k}" ${o.actif ? `tabindex="0" role="button" aria-label="${n}"` : ''}><g class="bete">` +
      (q ? `<path d="M${x - 104} ${y - 2} q-10 -20 14 -18 q90 -12 180 0 q24 -2 14 18 q10 22 -14 20 q-90 10 -180 0 q-24 2 -14 -20z" fill="${q.c}" ${O}/><path d="M${x - 80} ${y + 2} l12 -10 l12 10 l-12 10z M${x - 12} ${y + 3} l12 -10 l12 10 l-12 10z M${x + 56} ${y + 2} l12 -10 l12 10 l-12 10z" fill="${q.m}"/>` : '') +
      `<g transform="translate(${x - 96} ${y - (q ? 204 : 194)}) scale(1.2)">${dansCorps(c.k)}</g></g><rect class="plaque" x="${x - L / 2}" y="${y + 21}" width="${L}" height="32" rx="12" fill="#2b1d4f" stroke="#ffcf5c" stroke-width="2.5"/><text x="${x}" y="${y + 45}" text-anchor="middle" font-size="24" font-weight="800" fill="#fff" font-family="Nunito, sans-serif">${n}</text></g>`;
  });
  const u = 'r' + (++nr);   // des noms uniques : le menu et le refuge ont chacun leur dessin
  return (s + '</svg>').replace(/(id="|url\(#)(gCiel|gOr|gMur|pTuile)/g, '$1' + u + '$2');
}
