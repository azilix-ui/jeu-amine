/* Naghma (نغمة, « la mélodie »), 02/01/2027 : tout ce qui se calcule, sans dessin ni son (testé en Node : docs/naghma/test-regles.mjs).
   Une note = son numéro MIDI (60 = do du milieu). Une chanson = une suite « C4 D4:2 … » (la durée est en unités ; 1 si rien n'est écrit). */
export const NOMS = ['do', 'do♯', 'ré', 'mi♭', 'mi', 'fa', 'fa♯', 'sol', 'sol♯', 'la', 'si♭', 'si'];
export const NOMS_AR = ['دو', 'دو♯', 'ري', 'مي♭', 'مي', 'فا', 'فا♯', 'صول', 'صول♯', 'لا', 'سي♭', 'سي'];
export const COUL = ['#e5382e', '#b8453c', '#f58220', '#c98a1c', '#f4c20d', '#3daa4b', '#2f8a5d', '#12a5a8', '#157f9a', '#2f6fd6', '#6b4fc0', '#a044b8'];
const LET = { C:0, D:2, E:4, F:5, G:7, A:9, B:11 };
export const pc = m => ((m % 12) + 12) % 12, noire = m => [1, 3, 6, 8, 10].includes(pc(m));
export function midi(s){ const r = /^([A-G])([#b]?)(\d)$/.exec(s); if(!r) throw new Error('note ' + s); return 12 * (+r[3] + 1) + LET[r[1]] + (r[2] === '#' ? 1 : r[2] === 'b' ? -1 : 0); }
export const nom = (m, ar) => (ar ? NOMS_AR : NOMS)[pc(m)];

/* ---------- les maqamat : les touches qui vont bien ensemble ; « bas » = les touches qui descendent d'un quart de ton ---------- */
export const MAQAMS = [
  { id:'libre', n:'Toutes les touches', ar:'حرّ', t:60, d:[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], bas:[], dit:'Le clavier normal, comme tous les pianos.' },
  { id:'ajam', n:'Ajam', ar:'عجم', t:60, d:[0, 2, 4, 5, 7, 9, 11], bas:[], dit:'Joyeux et clair : seulement les touches blanches.' },
  { id:'nahawand', n:'Nahawand', ar:'نهاوند', t:67, d:[0, 2, 3, 5, 7, 8, 10, 11], bas:[], dit:'Doux et rêveur, comme un soir au bord de la mer.' },
  { id:'hijaz', n:'Hijaz', ar:'حجاز', t:62, d:[0, 1, 4, 5, 7, 8, 10], bas:[], dit:'Le désert et les caravanes : écoute bien le grand pas entre mi bémol et fa dièse.' },
  { id:'kurd', n:'Kurd', ar:'كرد', t:62, d:[0, 1, 3, 5, 7, 8, 10], bas:[], dit:'Tendre et un peu triste, comme une chanson au clair de lune.' },
  { id:'rast', n:'Rast', ar:'راست', t:60, d:[0, 2, 4, 5, 7, 9, 11], bas:[4, 11], dit:'Le roi des maqamat : le mi et le si descendent d’un quart de ton.' },
  { id:'bayati', n:'Bayati', ar:'بياتي', t:62, d:[0, 2, 3, 5, 7, 8, 10], bas:[4], dit:'Celui des fêtes et des danses : le mi descend d’un quart de ton.' },
];
export const maqam = id => MAQAMS.find(q => q.id === id) || MAQAMS[0];
export const dedans = (q, m) => q.d.includes(pc(m - q.t));
export const hauteur = (q, m) => m - (q.bas.includes(pc(m)) ? .5 : 0);   // ce qu'on entend vraiment

/* ---------- les rythmes : D = doum (le coup grave), T = tek (le coup clair), k = ka (le petit coup) ; un cycle = « g » cases, « b » cases par temps ---------- */
export const RYTHMES = [
  { id:'maqsoum', n:'Maqsoum', ar:'مقسوم', b:2, g:'DT.TD.T.', orne:'D T k T D k T k', bpm:96, dit:'Le plus connu : doum tek, tek, doum, tek.' },
  { id:'baladi', n:'Baladi', ar:'بلدي', b:2, g:'DD.TD.T.', orne:'D D k T D k T k', bpm:92, dit:'Deux doums pour commencer, comme un gros chameau qui danse.' },
  { id:'saidi', n:'Saïdi', ar:'صعيدي', b:2, g:'DT.DD.T.', orne:'D T k D D k T k', bpm:96, dit:'Deux doums au milieu : on danse avec le bâton.' },
  { id:'fazzani', n:'Fazzani', ar:'فزّاني', b:3, g:'D.T..TD..T..', orne:'D . T k . T D . k T . k', bpm:104, dit:'Le rythme des fêtes en Tunisie : il saute comme un petit cheval.' },
  { id:'malfouf', n:'Malfouf', ar:'ملفوف', b:4, g:'D..T..T.', orne:'D k k T k k T k', bpm:92, dit:'Il roule et il roule : doum, tek, tek.' },
  { id:'ayoub', n:'Ayoub', ar:'أيّوب', b:4, g:'D..kD.T.', orne:'D . k k D . T .', bpm:84, dit:'Doum, ka doum tek : de plus en plus vite si tu veux !' },
  { id:'samai', n:'Samaï', ar:'سماعي', b:2, g:'D..T.DDT..', orne:'D k k T k D D T k k', bpm:88, dit:'Dix temps, comme les vieilles chansons andalouses. Le plus difficile !' },
];
// derrière une valse : doum, puis deux petits coups
export const VALSE = { id:'valse', n:'Valse', b:1, g:'D..', orne:['D', 'k', 'k'], N:3, coups:[[0, 'D']] };
export const rythmeDe = c => !c.ry ? VALSE : c.ryb ? Object.assign({}, rythme(c.ry), { b:c.ryb }) : rythme(c.ry);
export const rythme = id => RYTHMES.find(r => r.id === id) || RYTHMES[0];
RYTHMES.forEach(r => { r.N = r.g.length; r.orne = r.orne.split(' '); r.coups = [...r.g].map((c, i) => [i, c]).filter(x => x[1] !== '.'); });
export const pas = (r, bpm) => 60 / bpm / r.b;                        // la durée d'une case, en secondes
export const cycleR = (r, bpm) => pas(r, bpm) * r.N;
// les coups à jouer dans la case k (les « ka » d'ornement sont plus doux)
export function coupsDe(r, k, fort = true){ const c = r.g[k], o = r.orne[k]; return c !== '.' ? { c, v:k === 0 ? 1 : .85 } : fort && o !== '.' ? { c:o, v:.35 } : null; }

/* ---------- les chansons ----------
   u : combien d'unités dans un temps (1 = la noire) ; mes : unités par mesure ; lev : la levée ; r : la basse de chaque mesure ; ry : le rythme derrière */
const C = (id, n, e, niv, o) => Object.assign({ id, n, e, niv, u:1, mes:4, lev:0, bpm:92, mq:'ajam', ry:'maqsoum', lieu:'salon', orig:false }, o);
export const CHANSONS = [
  C('bonjour', 'Bonjour do, ré, mi', '👋', 1, { orig:true, bpm:80, s:'C4 D4 E4:2 E4 D4 C4:2 C4 D4 E4 D4 C4:4', r:'C3 G3 C3 C3', dit:'Trois notes seulement : do, ré, mi.' }),
  C('chameau', 'Le chameau qui marche', '🐪', 1, { orig:true, bpm:84, lieu:'sahara', ry:'baladi', s:'C4 C4 G4:2 F4 E4 D4:2 C4 C4 G4:2 F4 D4 C4:2 E4 E4 G4:2 F4 F4 D4:2 C4 E4 G4 D4 C4:4', r:'C3 G3 C3 C3 C3 D3 G3 C3', dit:'Un, deux, et le chameau avance dans le sable.' }),
  C('clair', 'Au clair de la lune', '🌙', 1, { bpm:92, s:'F4 F4 F4 G4 A4:2 G4:2 F4 A4 G4 G4 F4:4 F4 F4 F4 G4 A4:2 G4:2 F4 A4 G4 G4 F4:4 G4 G4 G4 G4 D4:2 D4:2 G4 F4 E4 D4 C4:4 F4 F4 F4 G4 A4:2 G4:2 F4 A4 G4 G4 F4:4', r:'F3 F3 C3 F3 F3 F3 C3 F3 C3 G3 C3 C3 F3 F3 C3 F3', dit:'La chanson de Pierrot, sur les touches blanches.' }),
  C('jacques', 'Frère Jacques', '🔔', 1, { bpm:100, s:'C4 D4 E4 C4 C4 D4 E4 C4 E4 F4 G4:2 E4 F4 G4:2 G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 C4 G3 C4:2 C4 G3 C4:2', r:'C3 C3 C3 C3 C3 C3 C3 C3', dit:'Chaque phrase se joue deux fois.' }),
  C('maman', 'Ah ! vous dirai-je, maman', '⭐', 2, { bpm:96, s:'C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2 G4 G4 F4 F4 E4 E4 D4:2 G4 G4 F4 F4 E4 E4 D4:2 C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2', r:'C3 F3 F3 G3 C3 G3 C3 G3 C3 F3 F3 G3', dit:'L’air des petites étoiles.' }),
  C('brise', 'La brise de Sidi Bou Saïd', '🌊', 2, { orig:true, bpm:88, s:'G4:1.5 E4:.5 G4:2 A4 G4 E4:2 F4:1.5 D4:.5 F4:2 G4 F4 D4:2 E4 F4 G4 C5 B4 A4 G4:2 F4 E4 D4 G4 C4:4', r:'C3 A3 D3 G3 C3 G3 G3 C3', dit:'Le vent de la mer monte les escaliers bleus.' }),
  C('joie', 'L’hymne à la joie', '🎉', 2, { bpm:104, lieu:'jem', s:'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:.5 D4:2 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:.5 C4:2', r:'C3 G3 C3 G3 C3 G3 C3 C3', dit:'De Beethoven, un grand musicien qui n’entendait presque plus.' }),
  C('caravane', 'La caravane de Douz', '🏜️', 2, { orig:true, bpm:84, mq:'hijaz', lieu:'sahara', s:'D4 Eb4 F#4:2 G4 F#4 Eb4:2 D4 Eb4 F#4 G4 A4:4 Bb4 A4 G4:2 A4 G4 F#4:2 G4 F#4 Eb4 F#4 D4:4', r:'D3 G3 D3 D3 G3 D3 D3 D3', dit:'En maqam Hijaz : tes premières touches noires !' }),
  C('valse', 'La valse du jasmin', '🌼', 3, { orig:true, mes:3, bpm:108, mq:'libre', ry:null, s:'A4 B4 C5 D5:2 C5 B4 C5 B4 A4:3 G4 A4 B4 C5:2 A4 B4 A4 G4 E4:3 F4 G4 A4 C5:2 B4 A4 G4 F4 E4:3 F4 E4 D4 E4:2 G4 C5 B4 G#4 A4:3', r:'A3 D3 E3 A3 G3 A3 E3 E3 F3 C3 D3 E3 D3 E3 E3 A3', dit:'Un, deux, trois : on tourne comme une fleur de jasmin.' }),
  C('vent', 'Vive le vent', '🛷', 3, { bpm:116, lieu:'medina', s:'E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:.5 E4:4 F4 F4 F4:1.5 F4:.5 F4 E4 E4 E4:.5 E4:.5 E4 D4 D4 E4 D4:2 G4:2 E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:.5 E4:4 F4 F4 F4:1.5 F4:.5 F4 E4 E4 E4:.5 E4:.5 G4 G4 F4 D4 C4:4', r:'C3 C3 C3 C3 F3 C3 G3 G3 C3 C3 C3 C3 F3 C3 G3 C3', dit:'La chanson de l’hiver et des grelots.' }),
  C('anniv', 'Joyeux anniversaire', '🎂', 3, { mes:3, lev:1, bpm:96, mq:'libre', ry:null, lieu:'medina', s:'C4:.5 C4:.5 D4 C4 F4 E4:2 C4:.5 C4:.5 D4 C4 G4 F4:2 C4:.5 C4:.5 C5 A4 F4 E4 D4 Bb4:.5 Bb4:.5 A4 F4 G4 F4:2', r:'F3 C3 C3 F3 F3 G3 C3 F3', dit:'À jouer pour toute la famille ! Attention au si bémol.' }),
  C('souk', 'La danse du souk', '🧺', 3, { orig:true, bpm:92, mq:'kurd', ry:'baladi', lieu:'medina', s:'A4:.5 A4:.5 A4 Bb4 A4 G4:.5 G4:.5 G4 A4 G4 F4:.5 G4:.5 A4 G4 F4 Eb4:2 D4:2 D4:.5 Eb4:.5 F4 F4 Eb4 F4:.5 G4:.5 A4 A4:2 Bb4 A4:.5 G4:.5 F4 Eb4 D4:4', r:'D3 G3 D3 D3 D3 D3 G3 D3', dit:'En maqam Kurd : on se faufile entre les paniers.' }),
  C('kairouan', 'La nuit à Kairouan', '🕌', 3, { orig:true, bpm:76, mq:'bayati', lieu:'sahara', s:'D4 E4 F4 G4 F4:1.5 E4:.5 D4:2 F4 G4 A4:2 Bb4 A4 G4:2 A4:.5 G4:.5 F4 G4:2 F4:.5 E4:.5 F4 E4:2 G4 F4 E4 F4 D4:4', r:'D3 D3 D3 G3 G3 D3 D3 D3', dit:'En maqam Bayati : le mi descend d’un quart de ton. Écoute comme c’est beau !' }),
  C('lamma', 'Lamma bada yatathanna', '🌹', 4, { u:2, mes:20, lev:2, bpm:84, mq:'nahawand', ry:'samai', ryb:1, lieu:'jem', ar:'لمّا بدا يتثنّى', s:'D4:2 G4:4 A4 Bb4 C5 Bb4:2 A4:2 G4:2 F#4 G4:4 A4 Bb4 C5:4 D5:2 Bb4:3 A4:2 G4:2 F#4 G4:4 A4 G4 F#4:4 G4:2 Eb4:3 D4 Eb4 D4 Eb4 F#4 D4:4 Eb5 D5 C5:4 D5:2 Bb4:3 A4:2 G4:2 F#4 G4:6', r:'G3 C3 D3 G3', dit:'Un air andalou très ancien, en dix temps. Pour les grands musiciens !' }),
];
export const chanson = id => CHANSONS.find(c => c.id === id);
CHANSONS.forEach(c => { let t = 0; c.notes = c.s.split(/\s+/).map(x => { const [a, b] = x.split(':'), n = { m:midi(a), t, d:b ? +b : 1 }; t += n.d; return n; }); c.long = t; c.basse = c.r.split(' ').map(midi); });
// toucher d'unité : combien de secondes dure une unité (dans Lamma bada, l'unité est la double croche, et le temps est la croche)
export const unite = (c, vit = 1) => 60 / c.bpm / c.u / vit;

/* ---------- le clavier : quelles touches montrer ---------- */
const blanches = (a, b) => { const r = []; for(let m = a; m <= b; m++) if(!noire(m)) r.push(m); return r; };
// de « a » à « b » en commençant et finissant par une blanche, avec au moins « mini » touches blanches
export function etendue(lo, hi, mini = 8){ let a = noire(lo) ? lo - 1 : lo, b = noire(hi) ? hi + 1 : hi; while(blanches(a, b).length < mini){ b++; while(noire(b)) b++; if(blanches(a, b).length < mini){ a--; while(noire(a)) a--; } } return { a, b }; }
export function touches({ a, b }){   // x et l en parts de la largeur
  const B = blanches(a, b), l = 1 / B.length, r = B.map((m, i) => ({ m, noire:false, x:i * l, l }));
  for(let m = a + 1; m < b; m++) if(noire(m)){ const i = B.indexOf(m - 1), dec = { 1:-.06, 3:.06, 6:-.08, 8:0, 10:.08 }[pc(m)]; r.push({ m, noire:true, x:(i + 1 - .31 + dec) * l, l:.62 * l }); }
  return r;
}
export function toucheA(T, x, y){ const n = T.find(k => k.noire && y < .6 && x >= k.x && x < k.x + k.l); return n || T.find(k => !k.noire && x >= k.x && x < k.x + k.l) || null; }
export const pourChanson = (c, mini = 8) => { const M = c.notes.map(n => n.m), lo = Math.min(...M), hi = Math.max(...M); return etendue(lo >= 60 ? 60 : lo, lo >= 60 ? Math.max(hi, 72) : hi, mini); };   // du do au do, dès que la chanson y tient

/* ---------- jouer une chanson ---------- */
// « Guidé » : la touche à jouer s'allume, on prend son temps
export const guide = c => ({ c, i:0, faux:0, rate:0, fini:false });
export function joueG(G, m){ if(G.fini) return 'fini'; if(m === G.c.notes[G.i].m){ G.i++; G.rate = 0; if(G.i >= G.c.notes.length) G.fini = true; return 'juste'; } G.faux++; G.rate++; return 'faux'; }
export const etoilesG = (G, petit) => { const k = G.faux / G.c.notes.length, e = k <= .08 ? 3 : k <= .3 ? 2 : 1; return petit ? e : Math.min(2, e); };   // la 3e étoile des grands se gagne en rythme
// « En rythme » : les notes descendent ; coups = [{ m, t, d }] en secondes
export function partition(c, vit = 1){ const u = unite(c, vit); return c.notes.map(n => ({ m:n.m, t:n.t * u, d:n.d * u, r:0 })); }
export const FEN = { parfait:.13, bien:.3 };
export function frappe(P, m, t, large = 1){   // r : 2 = parfait, 1 = bien, -1 = passée
  let b = null, e = 9; for(const n of P){ if(n.r || n.m !== m) continue; const d = Math.abs(n.t - t); if(d < e){ e = d; b = n; } if(n.t > t + 1) break; }
  if(!b || e > FEN.bien * large) return { r:0 }; b.r = e <= FEN.parfait * large ? 2 : 1; return { r:b.r, n:b, e:t - b.t };
}
export function passe(P, t, large = 1){ const r = []; for(const n of P){ if(n.t > t) break; if(!n.r && t - n.t > FEN.bien * large){ n.r = -1; r.push(n); } } return r; }
export const note100 = P => Math.round(100 * P.reduce((a, n) => a + (n.r === 2 ? 1 : n.r === 1 ? .75 : 0), 0) / P.length);
export const etoilesR = p => p >= 80 ? 3 : p >= 55 ? 2 : p >= 25 ? 1 : 0;
// taper un rythme : 2 cycles pour écouter, puis « n » cycles à jouer avec les deux tambours
export function partRythme(r, bpm, n = 4, ecoute = 2){ const p = pas(r, bpm), R = []; for(let c = 0; c < n; c++) r.coups.forEach(([k, x]) => R.push({ m:x === 'D' ? 'D' : 'T', t:((ecoute + c) * r.N + k) * p, d:p, r:0 })); return R; }

/* ---------- l'écho de Bulbul : on écoute, on refait ---------- */
export function echo(nTouches, graine){ let s = graine >>> 0 || 1; const al = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; const gam = [60, 62, 64, 65, 67, 69, 71, 72].slice(0, nTouches);
  const suite = []; return { gam, suite, rang:0, plus(){ const d = suite.length ? gam.indexOf(suite[suite.length - 1]) : 0; let k; do{ k = suite.length ? d + Math.round(al() * 4 - 2) : Math.floor(al() * gam.length); }while(k < 0 || k >= gam.length); suite.push(gam[k]); this.rang = 0; return suite; },
    joue(m){ if(m !== suite[this.rang]){ this.rang = 0; return 'faux'; } this.rang++; return this.rang >= suite.length ? 'fini' : 'juste'; } }; }

/* ---------- « Ma mélodie » : ce qu'on enregistre, rangé très court (6 lettres par note), pour que 8 mélodies tiennent dans la sauvegarde ---------- */
export const MEL_MAX = 400, MEL_SEC = 90;
const b36 = (v, n) => Math.max(0, Math.min(36 ** n - 1, Math.round(v))).toString(36).padStart(n, '0');
export function range(ev){ let av = 0; return ev.slice().sort((x, y) => x.t - y.t).slice(0, MEL_MAX).map(e => { const t = Math.round(e.t * 100), s = b36(t - av, 3) + b36(e.m - 50, 1) + b36((e.d || .3) * 100, 2); av = t; return s; }).join(''); }
export function deplie(s){ const r = []; let t = 0; if(typeof s !== 'string') return r; for(let i = 0; i + 6 <= s.length && r.length < MEL_MAX; i += 6){ const x = s.slice(i, i + 6); if(!/^[0-9a-z]{6}$/.test(x)) break; t += parseInt(x.slice(0, 3), 36); r.push({ t:t / 100, m:50 + parseInt(x[3], 36), d:parseInt(x.slice(4), 36) / 100 }); } return r; }

/* ---------- les musiques enregistrées (ElevenLabs Music v2.5) ----------
   Notes et tempo mesurés sur les vrais fichiers (02/01/2027) : « pcs » = les touches qui vont avec (0 = do), « t » = la note de repos,
   de « a » à « b » secondes = la boucle, un nombre entier de mesures. */
export const MUSIQUES = [
  { id:'hijaz2', n:'La caravane', ar:'القافلة', e:'🐪', pcs:[2, 3, 6, 7, 9, 10, 0], t:62, bpm:92, a:.345, b:31.649, mes:12, lieu:'sahara', dit:'Maqam Hijaz : les touches du désert.' },
  { id:'caravane1', n:'Le désert la nuit', ar:'ليل الصحراء', e:'🌌', pcs:[4, 7, 9, 11, 2], t:64, bpm:70, a:.425, b:34.711, mes:10, lieu:'sahara', dit:'Cinq touches seulement : tout est joli, tout doucement.' },
  { id:'mariage1', n:'Le mariage', ar:'العرس', e:'🎊', pcs:[7, 9, 11, 0, 2, 4], t:67, bpm:116, a:0, b:33.103, mes:16, lieu:'medina', dit:'On danse ! Les touches blanches, sans le fa.' },
  { id:'jasmin1', n:'Le matin au bord de la mer', ar:'صباح البحر', e:'🌊', pcs:[2, 4, 5, 7, 9, 10, 0], t:62, bpm:84, a:.535, b:34.821, mes:12, lieu:'salon', dit:'Doux comme la mer. Le si est bémol.' },
  { id:'hijaz1', n:'Le matin au souk', ar:'صباح السوق', e:'🧺', pcs:[9, 11, 1, 4, 6], t:69, bpm:92, a:0, b:36.522, mes:14, lieu:'medina', dit:'Cinq touches, avec deux noires.' },
];
export const BOUCLES = [   // des percussions enregistrées (ElevenLabs Sound Effects) : 12 secondes qui se bouclent
  { id:'darbouka1', n:'Darbouka', ar:'دربوكة', e:'🥁' },
  { id:'stambali1', n:'Bendirs et qraqeb', ar:'بنادر وقراقب', e:'🪘' },
  { id:'fete1', n:'Fête et claps', ar:'حفلة', e:'👏' },
];
