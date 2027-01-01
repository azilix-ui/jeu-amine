/* Chams (شمس, « soleil ») : les règles du « 1, 2, 3, soleil », sans dessin (testées : node docs/chams/test-regles.mjs).
   Le temps est en secondes, la piste va de 0 (départ) à 1 (on touche le soleil).
   Un PROGRAMME (fabriqué avec une graine) dit quand le gardien compte et quand il se retourne : toutes les tablettes d'une course en ligne ont le même.
   Un COUREUR avance quand on appuie, et glisse un peu quand on lâche. S'il bouge quand le gardien regarde, il recule. */
export const PAS = 1 / 60;
export const MONDES = [
  { id:'sidi', n:'Sidi Bou Saïd', ar:'سِيدِي بُو سَعِيد', e:'🌊', g:'zohra', gn:'Khalti Zohra', gar:'خَالَتِي زُهْرَة', truc:'Elle compte bien régulièrement.' },
  { id:'souk', n:'Le souk des tapis', ar:'سُوقُ الزَّرَابِي', e:'🧶', g:'mongi', gn:'Si Mongi', gar:'سِي مُنْجِي', truc:'Le sol est bien ciré : ça glisse ! Lâche un peu avant.' },
  { id:'jem', n:'El Jem', ar:'الْجَمّ', e:'🏟️', g:'asad', gn:'Asad le lion', gar:'الْأَسَد', truc:'Il fait semblant de se retourner…' },
  { id:'douz', n:'Douz, le Sahara', ar:'دُوز', e:'🐪', g:'jmal', gn:'Jmal le chameau', gar:'الْجَمَل', truc:'Dans le sable mou, on avance moins vite.' },
  { id:'nuit', n:'Le ksar, la nuit', ar:'الْقَصْرُ لَيْلًا', e:'🌙', g:'thaaleb', gn:'Thaaleb le fennec', gar:'الثَّعْلَب', truc:'Il a de très grandes oreilles : cours par petits coups !' },
];
export const PAR_MONDE = 5;
export function hasard(g){ let a = (g >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const borne = (v, a, b) => Math.max(a, Math.min(b, v));

/* les réglages d'un niveau ; « qui » change la tolérance et le recul (jamais le programme) */
export function niveau(m, i, qui = ''){
  const d = m * PAR_MONDE + i, q = qui.toLowerCase(), k = { amine:[.3, .14, 1.9], salma:[.14, .3, 1.35], essil:[.04, .55, 1], anis:[0, 1, .9], imen:[0, 1, .9] }[q] || [.08, .4, 1.1];
  return { m, i, d, cours:9.5 + d * .24, dosMin:2.5 - d * .03, dosMax:4 - d * .035, regard:1.5 + d * .025, irreg:m ? .06 + d * .0024 : .03, feinte:m < 2 ? 0 : m === 2 ? .3 + i * .1 : .3, arret:m === 1 ? .5 : .17,
    sable:m === 3 ? [[.22, .36], [.55, .7]].slice(0, i < 2 ? 1 : 2) : [], oreille:m === 4 ? 1.7 - i * .1 : 0, grace:borne(.36 - d * .005, .2, .4) + k[0], recul:k[1], doux:k[2] };
}
/* le programme : [{ t0, mots:[4 instants], tour, fin, feinte }] ; il regarde de « tour » à « fin » */
export function programme(N, graine, duree = 260){
  const r = hasard(graine), P = []; let t = 0;
  while(t < duree){ const D = N.dosMin + (N.dosMax - N.dosMin) * r(), f = r() < N.feinte && D > 2.2, R = N.regard * (.8 + r() * .5), j = () => (r() - .5) * 2 * N.irreg;
    const c = [.04, .3 + j(), .56 + j(), .82 + j() * .5].map(x => t + D * x); P.push({ t0:t, mots:c, tour:t + D, fin:t + D + R, feinte:f ? t + D * (.36 + r() * .3) : 0 }); t += D + R; }
  return P;
}
export function cycle(P, t){ let a = 0, b = P.length - 1; while(a < b){ const m = (a + b + 1) >> 1; if(P[m].t0 <= t) a = m; else b = m - 1; } return P[a]; }
export const regarde = (P, t, grace = 0) => { const c = cycle(P, t); return t >= c.tour + grace && t < c.fin; };
/* le gardien a entendu : il se retourne tout de suite, et la suite du programme se décale */
export function entend(P, t){ const k = P.indexOf(cycle(P, t)), c = P[k], n = t + .3; if(n >= c.tour) return false; const d = c.tour - n; c.mots = c.mots.map(x => x > t ? 1e9 : x); c.tour = n; c.fin -= d; for(let i = k + 1; i < P.length; i++){ const q = P[i]; q.t0 -= d; q.mots = q.mots.map(x => x - d); q.tour -= d; q.fin -= d; if(q.feinte) q.feinte -= d; } return true; }

export const coureur = (o = {}) => Object.assign({ p:0, v:0, st:'pret', t:0, pris:0, fini:0, bruit:0, rec:0 }, o);
/* un pas de temps ; renvoie 'pris', 'fini', 'entendu' ou '' */
export function avance(C, N, P, t, appuie, dt = PAS){
  if(C.fini) return '';
  if(C.st === 'oups'){ C.t -= dt; C.p = Math.max(C.rec, C.p - dt * 1.1); if(C.t <= 0){ C.p = C.rec; C.st = 'pret'; } return ''; }   // il repart en arrière, il ne peut rien faire
  const mou = N.sable.some(([a, b]) => C.p >= a && C.p < b) ? .5 : 1, vm = mou / N.cours;
  if(appuie) C.v = Math.min(Math.max(vm, C.v - dt * 2 / N.cours), C.v + dt / .3 / N.cours); else C.v = Math.max(0, C.v - dt / N.arret / N.cours);
  C.p += C.v * dt; const vite = C.v * N.cours; C.st = vite > .08 ? 'court' : 'fige';
  if(C.p >= 1){ C.p = 1; C.v = 0; C.fini = t; C.st = 'fini'; return 'fini'; }
  if(vite > .14 && regarde(P, t, N.grace)){ C.v = 0; C.st = 'oups'; C.t = 1.1; C.pris++; C.rec = Math.max(0, C.p - N.recul); C.bruit = 0; return 'pris'; }
  if(N.oreille && !C.robot){ C.bruit = borne(C.bruit + (vite > .55 ? vite * dt / N.oreille : -dt * 1.5), 0, 1); if(C.bruit >= 1){ C.bruit = 0; return 'entendu'; } }
  return '';
}
/* un robot : il court quand le gardien compte, s'arrête un peu avant qu'il se retourne ; de temps en temps il se trompe. Même graine = même course. */
export const robot = (k, graine, N) => coureur({ robot:true, h:hasard(graine * 31 + k * 977 + 5), c:-1, mar:0, dep:0, saute:false, adr:.38 + ((k * 7 + N.d) % 4) * .1 - N.d * .004 });
export function robotAppuie(C, N, P, t){
  const c = cycle(P, t), k = P.indexOf(c); if(k !== C.c){ C.c = k; const x = C.h(), y = C.h(), z = C.h(), w = C.h(); C.mar = x < .07 ? -.5 : N.arret + .08 + y * ((1.05 - C.adr) * N.doux); C.dep = .1 + z * ((.9 - C.adr) * N.doux); C.saute = w > .8 + C.adr * .22; }
  return !C.saute && t > c.t0 + C.dep && t < c.tour - C.mar;
}
export const etoiles = (pris, rang) => pris === 0 && rang === 1 ? 3 : pris <= 1 || rang === 1 ? 2 : 1;

/* ---------- « C'est moi le gardien » : le joueur compte, puis crie « Chams ! » et touche ceux qui bougent encore ---------- */
export function garde(m, qui = ''){ const d = { amine:1.7, salma:1.3 }[qui.toLowerCase()] || 1; return { m, n:3 + Math.min(3, m), duree:40 + m * 4, cours:(11 - m * .7) * (d > 1.5 ? 1.35 : d > 1 ? 1.15 : 1), react:[.35 * d, (1.05 - m * .07) * d], vacille:.35 + m * .06, face:2.4 + (d - 1), mini:1.1 }; }
export function partieGarde(N, graine){ const r = hasard(graine); return { N, r, t:0, face:0, dos:0, vies:3, pris:0, fini:false, j:Array.from({ length:N.n }, (_, k) => ({ k, p:r() * .06, v:0, st:'court', stop:0, vac:0, vit:.8 + r() * .5, pause:r() * .8, oups:0 })) }; }
export function pasGarde(G, dt = PAS){   // renvoie les événements : ['touche', k] quand un coureur touche le soleil, ['fin']
  const N = G.N, ev = []; if(G.fini) return ev; G.t += dt; if(G.face > 0){ G.face -= dt; if(G.face <= 0){ G.face = 0; G.dos = 0; G.j.forEach(c => { c.pause = .15 + G.r() * .6; c.vac = 0; c.stop = 0; }); } } else G.dos += dt;
  for(const c of G.j){
    if(c.oups > 0){ c.oups -= dt; c.p = Math.max(0, c.p - dt * 1.2); c.st = 'oups'; if(c.oups <= 0){ c.p = 0; c.st = 'fige'; } continue; }
    if(G.face > 0){ if(c.stop > 0){ c.stop -= dt; c.v = c.vit / N.cours * .7; c.st = 'court'; if(c.stop <= 0){ c.v = 0; c.st = 'fige'; } } else { c.v = 0; c.st = 'fige'; if(c.vac > 0 && G.face < c.vac && G.face > c.vac - .7) c.st = 'vacille'; } }
    else if(c.pause > 0){ c.pause -= dt; c.v = 0; c.st = 'fige'; } else { c.v = c.vit / N.cours; c.st = 'court'; }
    c.p += c.v * dt; if(c.p >= 1){ c.p = 0; c.oups = .01; G.vies--; ev.push(['touche', c.k]); if(G.vies <= 0){ G.fini = true; ev.push(['fin']); return ev; } }
  }
  if(G.t >= N.duree){ G.fini = true; ev.push(['fin']); } return ev;
}
export function chams(G){ if(G.fini || G.face > 0 || G.dos < G.N.mini) return false; G.face = G.N.face; G.j.forEach(c => { if(c.st === 'court'){ const [a, b] = G.N.react; c.stop = a + G.r() * (b - a); } c.vac = G.r() < G.N.vacille ? G.N.face * (.3 + G.r() * .35) : 0; }); return true; }
export function touche(G, k){ const c = G.j[k]; if(!c || G.fini || G.face <= 0 || c.oups > 0) return ''; if(c.st === 'court' || c.st === 'vacille'){ c.oups = 1.1; c.v = 0; c.stop = 0; c.vac = 0; G.pris++; return 'pris'; } c.p = Math.min(.95, c.p + .05); return 'rate'; }
