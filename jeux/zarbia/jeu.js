/* Zarbia : le dessin, les commandes, les menus, les records et la partie seule contre la machine.
   La logique est dans moteur.js (testée en Node), les joueurs de la machine dans bots.js, le jeu en ligne dans reseau.js. */
import { createMonde, ajoute, nait, pas, placeLibre, classement, elimine, prendDisque, N, CH, NCH, DT } from './moteur.js';
import { pense } from './bots.js';
import { Reseau, branche } from './reseau.js';
function decode(a, b, ok, ko){ const r = a.decodeAudioData(b, ok, ko); if(r && r.catch) r.catch(() => {}); }   // Chrome et Safari récents rendent AUSSI une promesse : un son illisible ne doit pas faire d'erreur
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const IMG = new URL('./img/', import.meta.url).href, AV = new URL('../avatars/', import.meta.url).href;
const store = { get(k, d){ try{ const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } }, set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} } };

/* ---------- les couleurs, les motifs, les personnages ---------- */
export const COULEURS = ['#c0392b', '#1f6fd8', '#2e9e6b', '#e0a21b', '#e8742a', '#7b4fb0', '#1fa3a8', '#d9466a', '#8e2441', '#2a3f9a', '#8a5a2b', '#6a8f2a', '#5f7d95', '#c2185b'];
const FAMILLE = { essil:'#2a3f9a', salma:'#2e9e6b', amine:'#7b4fb0', anis:'#1fa3a8', imen:'#d9466a' };
export const BOTS = [
  { id:'amsalah', n:'Am Salah' }, { id:'fatma', n:'Khalti Fatma' }, { id:'hedi', n:'Hédi' }, { id:'leila', n:'Leïla' }, { id:'bechir', n:'Béchir' },
  { id:'nour', n:'Rim' }, { id:'moncef', n:'Moncef' }, { id:'zohra', n:'Zohra' }, { id:'taher', n:'Taher' }, { id:'yasmine', n:'Fella' } ];
const MODES = { tranquille:{ bots:8, niveaux:['facile', 'facile', 'facile', 'facile', 'facile', 'normal', 'normal', 'normal'], but:25 },
                champion:{ bots:10, niveaux:['facile', 'normal', 'normal', 'normal', 'normal', 'normal', 'difficile', 'difficile', 'difficile', 'difficile'], but:75 },
                // 03/12 : le stage rigolo : 3 minutes, des bonus partout, des chapeaux, et on ne perd jamais
                rigolo:{ bots:8, niveaux:['facile', 'facile', 'facile', 'facile', 'facile', 'facile', 'normal', 'normal'], but:0, duree:180, etoiles:[15, 25, 35] } };

/* ---------- les images ---------- */
const IM = {}; const charge = src => IM[src] || (IM[src] = Object.assign(new Image(), { src, decoding:'async' }));
const pret = im => im && im.complete && im.naturalWidth > 0;
export const NMOTIFS = 19;   // 1 à 3 : tapis clairs teints ; 4 à 11 : vrais tapis de Kairouan en couleurs, dont on tourne les teintes ;
                             // 12 à 19 (03/12) : « tapis en vrai » (photos ComfyUI), gardés dans leurs vraies couleurs
export const VRAI0 = 12;
['sol'].concat(Array.from({ length:NMOTIFS }, (_, i) => 'zarbia' + (i + 1))).forEach(k => charge(IMG + k + '.webp'));
export function teteDe(nom, botId){
  if(botId) return IMG + 'bot-' + botId + '.webp';
  // 16/11 : les portraits « en vrai » des héros du Jasmin (avatars/reel/), pour la famille et les invités
  const k = String(nom || '').toLowerCase(); if(FAMILLE[k]) return AV + 'reel/' + k + '.webp';
  const h = window.Famille && Famille.head ? Famille.head(nom) : null; return h ? AV + 'reel/' + h.id + '.webp' : null;
}

/* ---------- les sons (fabriqués par le navigateur) ---------- */
let AC = null; const ac = () => { if(!AC){ try{ AC = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){} } if(AC && AC.state === 'suspended') AC.resume(); return AC; };
function ton(f, d, type = 'sine', v = .12, f2 = 0, t0 = 0){ const a = ac(); if(!a) return; const t = a.currentTime + t0, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if(f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + .02); }
/* les bruitages ElevenLabs (15/11) : rangés hors du site public, servis par son.php ; 4 versions de chaque, on en tire une au hasard.
   Tant qu'ils ne sont pas chargés (ou hors ligne), les sons fabriqués par le navigateur prennent le relais. */
const BRUIT = {}, BRUIT_URL = new URL('./son.php', import.meta.url).href;
fetch(BRUIT_URL + '?liste=1').then(r => r.json()).then(async l => { const a = ac(); if(!a) return; const par = {};
  l.forEach(n => { const k = n.slice(0, -1); (par[k] = par[k] || []).push(n); });
  for(const k in par){ const n = par[k][Math.floor(Math.random() * par[k].length)];
    try{ const b = await fetch(BRUIT_URL + '?n=' + n).then(r => r.arrayBuffer()); BRUIT[k] = await new Promise((ok, ko) => decode(a, b, ok, ko)); }catch(e){} } }).catch(() => {});
const MAXD = { capture:1.8, nait:1.1, perdu:2.4, invite:2.2, coupe:1, tap:.4 };   // on coupe en douceur les sons trop longs (une capture arrive souvent)
function bruit(k, v = .8){ const a = ac(), b = BRUIT[k]; if(!a || !b) return false; const s = a.createBufferSource(), g = a.createGain(), t = a.currentTime, m = Math.min(b.duration, MAXD[k] || 9);
  g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + Math.max(0, m - .3)); g.gain.linearRampToValueAtTime(0, t + m); s.buffer = b; s.connect(g); g.connect(a.destination); s.start(t); s.stop(t + m + .05); return true; }
/* 04/12 : Noël (1er décembre → 6 janvier ; ?noel=1 pour essayer, ?noel=0 pour couper) : neige, sapins, guirlande, bonnets, grelots */
export const NOEL = (() => { const q = new URLSearchParams(location.search).get('noel'); if(q === '0') return false; if(q) return true; const d = new Date(), m = d.getMonth(); return m === 11 || (m === 0 && d.getDate() <= 6); })();
const CALME = matchMedia('(prefers-reduced-motion: reduce)').matches;
// les bruitages ElevenLabs du 04/12 (Noël et nouvelles surprises) sont rangés avec ceux de Ma Houma (houma/son.php)
const HOUMA_SON = new URL('../houma/son.php', import.meta.url).href;
['noelzar', 'grelot', 'hoho', 'feux', 'gel', 'aimant'].forEach(k => fetch(HOUMA_SON + '?n=' + k + '1').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => { const a = ac(); return a && new Promise((ok, ko) => decode(a, b, ok, ko)); }).then(d => { if(d) BRUIT[k] = d; }).catch(() => {}));
let ambN = null;
function ambNoel(on){ if(on && !ambN && NOEL && BRUIT.noelzar){ const a = ac(); if(!a) return; const s = a.createBufferSource(), g = a.createGain(); s.buffer = BRUIT.noelzar; s.loop = true; g.gain.value = .22; s.connect(g); g.connect(a.destination); s.start(); ambN = s; }
  else if(!on && ambN){ try{ ambN.stop(); }catch(e){} ambN = null; } }
const SON = {
  capture(n){ if(bruit(n > 300 ? 'grande' : 'capture', n > 300 ? .8 : .6)) return; const k = Math.min(5, 1 + Math.floor(n / 80)); [523, 659, 784, 988, 1175].slice(0, k).forEach((f, i) => ton(f, .22, 'triangle', .11, 0, i * .07)); },
  coupe(){ if(bruit('coupe', .9)) return; ton(1800, .08, 'square', .06, 600); ton(900, .18, 'sawtooth', .05, 200, .05); },
  perdu(){ if(bruit('perdu', .8)) return; ton(440, .25, 'triangle', .12, 220); ton(330, .4, 'triangle', .1, 160, .2); },
  gagne(){ if(bruit('victoire', .8)) return; [523, 659, 784, 1047, 1319].forEach((f, i) => ton(f, .35, 'triangle', .12, 0, i * .11)); },
  nait(){ bruit('nait', .6); },
  invite(){ if(bruit('invite', .8)) return; ton(880, .2, 'sine', .1); ton(660, .3, 'sine', .1, 0, .2); },
  tap(){ if(bruit('tap', .6)) return; ton(660, .06, 'sine', .08); },
};

/* ---------- la sauvegarde ---------- */
let joueur = null, sv = null;
const cle = () => 'zarbia:' + joueur;
const neuf = () => ({ couleur:null, motif:4, best:{ champion:0, tranquille:0, rigolo:0 }, parties:0, kills:0, t:0, etoiles:0 });
function sauve(){ if(!joueur) return; sv.t = Date.now(); store.set(cle(), sv); }
async function setJoueur(n){
  joueur = n; sv = Object.assign(neuf(), store.get(cle(), {}) || {}); sv.best = Object.assign(neuf().best, sv.best);
  if(!sv.couleur) sv.couleur = FAMILLE[n.toLowerCase()] || COULEURS[(n.length * 7) % COULEURS.length];
  mode = store.get('zarbia-mode', null) || (n.toLowerCase() === 'amine' ? 'tranquille' : 'champion');
  if(window.Famille && Famille.track){ Famille.track('zarbia', n, [cle()]); try{ const r = await Famille.load('zarbia', n), d = r && r[cle()]; if(d && joueur === n && (d.t || 0) > (sv.t || 0)){ sv = Object.assign(neuf(), d); store.set(cle(), sv); } }catch(e){} }
  menu();
}
async function choisir(){
  if(!window.Famille) return null;
  const n = await Famille.choosePlayer({ title:'Qui tisse ?', cancel:!!joueur, extra:[{ name:'Anis', color:'#0f766e', emoji:'🧔' }, { name:'Imen', color:'#b4235a', emoji:'👩' }], avatar:k => `<img src="${AV}${k.name.toLowerCase()}.webp" alt="" onerror="this.replaceWith(document.createTextNode('${k.emoji}'))">` });
  if(n) await setJoueur(n); return n;
}

/* ---------- le menu ---------- */
let mode = 'champion';
function menu(){
  document.body.classList.remove('jeu'); montre('menu');
  const t = joueur ? teteDe(joueur) : null;
  $('who').innerHTML = joueur ? (t ? `<img src="${t}" alt="">` : '🙂') + esc(joueur) + (Math.max(sv.best.champion, sv.best.tranquille, sv.best.rigolo || 0) ? ` · 🏆 ${fmt(Math.max(sv.best.champion, sv.best.tranquille, sv.best.rigolo || 0))}` : '') : 'Qui joue ?';
  document.querySelectorAll('.mode').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
  const col = (sv && sv.couleur) || COULEURS[1], mot = (sv && sv.motif) || 4;
  $('couleurs').innerHTML = COULEURS.map(c => `<button data-c="${c}" class="${c === col ? 'on' : ''}" style="background:${c}" aria-label="couleur"></button>`).join('');
  const bouton = k => `<button data-mo="${k}" class="${k === mot ? 'on' : ''}" style="background-image:url(${apercu(col, k)})" aria-label="motif ${k}"></button>`;
  $('motifsVrais').innerHTML = Array.from({ length:NMOTIFS - VRAI0 + 1 }, (_, i) => VRAI0 + i).map(bouton).join('');
  $('motifs').innerHTML = Array.from({ length:VRAI0 - 1 }, (_, i) => i + 1).map(k => `<button data-mo="${k}" class="${k === mot ? 'on' : ''}" style="background-image:url(${apercu(col, k)})" aria-label="motif ${k}"></button>`).join('');
  records();
}
const fmt = v => (Math.round(v * 10) / 10).toString().replace('.', ',') + ' %';
async function records(){
  for(const [m, el] of [['champion', 'recC'], ['tranquille', 'recT'], ['rigolo', 'recR']]){
    const rows = window.Famille ? await Famille.highscores('zarbia', m, 8).catch(() => null) : null;
    $(el).innerHTML = rows && rows.length ? rows.map(r => `<li>${esc(r.player)} — <b>${fmt(r.score / 10)}</b></li>`).join('') : '<p class="none">Personne encore : à toi !</p>';
  }
}
function montre(id){ document.querySelectorAll('.ecran').forEach(e => e.classList.toggle('on', e.id === id)); }

/* ---------- les tapis teints à la couleur de chacun ---------- */
const MOTIF_PX = 132;   // taille d'un motif dans l'espace des morceaux (6 px par case)
const teints = new Map();
function tapis(couleur, motif){
  if(motif >= VRAI0) return tapisVrai(motif);
  const k = couleur + motif; if(teints.has(k)) return teints.get(k);
  const im = IM[IMG + 'zarbia' + motif + '.webp'], c = document.createElement('canvas'); c.width = c.height = MOTIF_PX; const x = c.getContext('2d');
  if(pret(im)){ x.drawImage(im, 0, 0, MOTIF_PX, MOTIF_PX);
    if(motif <= 3){ x.globalCompositeOperation = 'multiply'; x.fillStyle = couleur; x.fillRect(0, 0, MOTIF_PX, MOTIF_PX); x.globalCompositeOperation = 'source-over'; }
    else recolore(x, couleur);
    teints.set(k, c); }
  else { x.fillStyle = couleur; x.fillRect(0, 0, MOTIF_PX, MOTIF_PX); }
  return c;
}
/* un vrai tapis en couleurs : on tourne toutes ses teintes pour que sa couleur principale devienne celle du joueur
   (les autres couleurs du tapis suivent : il reste un vrai tapis à plusieurs couleurs), puis on le pousse un peu vers la couleur */
function hsl(r, g, b){ r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; if(!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1)); let h = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60 < 0 ? h * 60 + 360 : h * 60, s, l]; }
function rgb(h, s, l){ const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2; const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]; return [(r + m) * 255, (g + m) * 255, (b + m) * 255]; }
function recolore(x, couleur){
  const id = x.getImageData(0, 0, MOTIF_PX, MOTIF_PX), d = id.data;
  const [ch, cs, cl] = hsl(parseInt(couleur.slice(1, 3), 16), parseInt(couleur.slice(3, 5), 16), parseInt(couleur.slice(5, 7), 16));
  let sx = 0, sy = 0; for(let i = 0; i < d.length; i += 16){ const [h, s, l] = hsl(d[i], d[i + 1], d[i + 2]), w = s * (1 - Math.abs(2 * l - 1)); sx += Math.cos(h * Math.PI / 180) * w; sy += Math.sin(h * Math.PI / 180) * w; }
  const dom = Math.atan2(sy, sx) * 180 / Math.PI, force = Math.hypot(sx, sy) / (d.length / 16);   // la couleur principale, et à quel point le tapis est coloré
  const pousse = force < .12 ? .55 : .3;   // un tapis presque sans couleur (laine naturelle) prend plus la couleur du joueur
  for(let i = 0; i < d.length; i += 4){ let [h, s, l] = hsl(d[i], d[i + 1], d[i + 2]); h = (h + ch - dom + 720) % 360; s = Math.min(1, s * .8 + cs * .25);
    const [r, g, b] = rgb(h, s, l); const t = pousse * (1 - Math.abs(2 * l - 1) * .6);
    const mr = d[i] / 255 * parseInt(couleur.slice(1, 3), 16) * 1.25, mg = d[i + 1] / 255 * parseInt(couleur.slice(3, 5), 16) * 1.25, mb = d[i + 2] / 255 * parseInt(couleur.slice(5, 7), 16) * 1.25;
    d[i] = r * (1 - t) + mr * t; d[i + 1] = g * (1 - t) + mg * t; d[i + 2] = b * (1 - t) + mb * t; }
  x.putImageData(id, 0, 0);
}
/* un « tapis en vrai » : la photo garde ses couleurs ; on la recopie en miroir (2 × 2) pour que le motif se raccorde sans couture */
const VRAI_PX = 176;
function tapisVrai(motif){
  const k = 'vrai' + motif; if(teints.has(k)) return teints.get(k);
  const im = IM[IMG + 'zarbia' + motif + '.webp'], c = document.createElement('canvas'); c.width = c.height = VRAI_PX * 2; const x = c.getContext('2d');
  if(!pret(im)){ x.fillStyle = '#b5523b'; x.fillRect(0, 0, c.width, c.height); return c; }
  for(const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]){ x.save(); x.translate(sx < 0 ? VRAI_PX * 2 : 0, sy < 0 ? VRAI_PX * 2 : 0); x.scale(sx, sy); x.drawImage(im, 0, 0, VRAI_PX, VRAI_PX); x.restore(); }
  teints.set(k, c); return c;
}
function apercu(couleur, motif){ const c = tapis(couleur, motif); try{ return c.toDataURL('image/jpeg', .7); }catch(e){ return ''; } }

/* ---------- la partie ---------- */
const cv = $('cv'), ctx = cv.getContext('2d'); let W = 0, H = 0, DPR = 1;
function taille(){ DPR = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; }
addEventListener('resize', taille); taille();

let G = null;   // la partie en cours
export function nouvellePartie(opts){
  const M = createMonde({ tranquille:opts.mode === 'tranquille' || opts.mode === 'rigolo', seed:opts.seed || (Date.now() & 0xffff) });
  G = { M, mode:opts.mode, net:opts.net || null, moi:null, t0:performance.now(), acc:0, fini:false, pause:false, cam:{ x:N / 2, y:N / 2, z:1 }, chunks:[], fx:[], gagne:false, victoire:false, debut:performance.now() };
  for(let i = 0; i < NCH * NCH; i++) G.chunks.push(null);
  return G;
}
function joueurDe(M, info, x, y){ const p = ajoute(M, info); p.img = charge(info.tete || ''); if(x != null) nait(M, p, x, y); return p; }

function partieSolo(){
  ac(); const cfg = MODES[mode]; const g = nouvellePartie({ mode });
  const l = placeLibre(g.M); g.moi = joueurDe(g.M, { nom:joueur || 'Moi', couleur:sv ? sv.couleur : COULEURS[1], motif:sv ? sv.motif : 1, tete:teteDe(joueur), humain:true }, l.x, l.y);
  const pris = new Set([g.moi.couleur]); const ordre = [...BOTS].sort(() => Math.random() - .5);
  for(let i = 0; i < cfg.bots; i++){ const b = ordre[i % ordre.length], c = COULEURS.find(c => !pris.has(c)) || COULEURS[i % COULEURS.length]; pris.add(c);
    const l2 = placeLibre(g.M); const q = joueurDe(g.M, { nom:b.n, couleur:c, motif:4 + Math.floor(Math.random() * 8), tete:teteDe(null, b.id), bot:b.id, niveau:cfg.niveaux[i] }, l2.x, l2.y);
    if(mode === 'rigolo') q.chapeau = CHAPEAUX[i % CHAPEAUX.length]; }
  if(mode === 'rigolo'){ g.bonus = []; g.bonusT = 1; g.finT = cfg.duree; g.bulleT = 4; }
  demarre();
  if(NOEL){ g.moi.chapeau = '🎅'; if(mode !== 'rigolo') g.M.joueurs.forEach(q => { if(q && q.bot) q.chapeau = Math.random() < .5 ? '🎅' : '🧣'; }); }
  if(mode === 'rigolo') setTimeout(() => message(NOEL ? '🎄 Stage rigolo de Noël ! Surprises : 🍉 🌶️ 🐌 🎈 🧲 ⛄ 🎆 🛷 🦌 🎁' : '🎪 Stage rigolo ! Attrape les surprises : 🍉 🌶️ 🐌 🎈 🧲 🧊 🎆 🎁', 4600), 600);
  else if(NOEL) setTimeout(() => message('🎄 Joyeux Noël ! Tisse ta zarbia sous la neige ❄️', 3200), 600);
}
export function demarre(){
  montre('-'); document.body.classList.add('jeu'); $('modal').classList.remove('on'); $('aide').style.opacity = 1; setTimeout(() => { $('aide').style.opacity = 0; }, 6000);
  G.cam.x = G.moi.x; G.cam.y = G.moi.y; G.moi.vise = G.moi.a = Math.random() * 6.28; last = performance.now(); SON.nait();
  if(!raf) raf = requestAnimationFrame(boucle);
}

/* ---------- à deux sur le même écran (26/12, demande du papa : jouer à deux en avion) ----------
   Un seul monde, deux moitiés d'écran, chacune avec sa caméra et son doigt. G.duo = [{ p, cam, S, doigt, msg }] ; G.moi reste le premier joueur.
   Côte à côte : la tablette couchée est coupée en gauche et droite, debout en haut et bas. Face à face : la moitié du haut est tournée vers l'autre joueur. */
const HEROS = ['Essil', 'Salma', 'Amine', 'Anis', 'Imen', 'Nour', 'Yasmine', 'Farès'];
const aMoi = p => p === G.moi || !!(G.duo && p === G.duo[1].p), autre = p => G.duo[G.duo[0].p === p ? 1 : 0].p;
function messageA(p, t, d = 2400){ if(!G.duo) return message(t, d); const v = G.duo.find(v => v.p === p); if(v) v.msg = { t, fin:performance.now() + d }; }
function vues(){ const w = innerWidth, h = innerHeight; return !G.face && w > h ? [[0, 0, w / 2, h], [w / 2, 0, w / 2, h]] : [[0, h / 2, w, h / 2], [0, 0, w, h / 2]]; }
/* une place assez près de l'autre joueur pour se retrouver, mais pas sur sa zarbia */
function placePres(M, q){ let best = null; for(let k = 0; k < 40; k++){ const a = M.rnd() * 6.28, d = 34 + M.rnd() * 30, x = Math.round(Math.max(14, Math.min(N - 14, q.x + Math.cos(a) * d))), y = Math.round(Math.max(14, Math.min(N - 14, q.y + Math.sin(a) * d)));
    let pris = Math.max(0, 26 - Math.hypot(q.x - x, q.y - y)); for(let j = -8; j <= 8; j += 2) for(let i = -8; i <= 8; i += 2) if(M.owner[(y + j) * N + x + i] || M.fil[(y + j) * N + x + i]) pris++; if(!best || pris < best.pris) best = { x, y, pris }; if(!pris) break; } return best; }
let duoR = null;
function reglagesDuo(){
  duoR = Object.assign({ nom:null, mode:'tranquille', face:true, duree:180 }, store.get('zarbia-duo', {})); if(!duoR.nom || duoR.nom === joueur) duoR.nom = HEROS.find(n => n !== joueur);
  const b = (k, v, t) => `<button data-k="${k}" data-v="${v}" class="${String(duoR[k]) === String(v) ? 'on' : ''}">${t}</button>`;
  const rend = () => { modal(`<h2>👫 À deux</h2><h3>Qui joue avec ${esc(joueur)} ?</h3><div class="choix tetes">${HEROS.filter(n => n !== joueur).map(n => b('nom', n, `<img src="${teteDe(n)}" alt="">${n}`)).join('')}</div>
    <h3>Le jeu</h3><div class="choix">${b('mode', 'tranquille', '🐢 Tranquille')}${b('mode', 'rigolo', '🎪 Rigolo')}${b('mode', 'champion', '🐆 Champion')}</div>
    <h3>La tablette</h3><div class="choix">${b('face', true, '↕️ Face à face')}${b('face', false, '👫 Côte à côte')}</div>
    <h3>Combien de temps ?</h3><div class="choix">${[120, 180, 300].map(n => b('duree', n, n / 60 + ' min')).join('')}</div>
    <div class="rang"><button class="pill go" id="dGo">▶ Jouer</button><button class="pill" id="dNon">Annuler</button></div>`);
    $('modal').querySelectorAll('[data-k]').forEach(e => e.onclick = () => { const { k, v } = e.dataset, y = $('modal').firstChild.scrollTop; duoR[k] = k === 'face' ? v === 'true' : k === 'duree' ? +v : v; SON.tap(); rend(); $('modal').firstChild.scrollTop = y; });
    $('dGo').onclick = () => { store.set('zarbia-duo', duoR); partieDuo(duoR); }; $('dNon').onclick = () => $('modal').classList.remove('on'); };
  rend();
}
function partieDuo(o){
  ac(); const g = nouvellePartie({ mode:o.mode }), M = g.M, c1 = sv.couleur, l = placeLibre(M, 60);
  g.moi = joueurDe(M, { nom:joueur, couleur:c1, motif:sv.motif, tete:teteDe(joueur), humain:true }, l.x, l.y);
  const pref = FAMILLE[o.nom.toLowerCase()], c2 = pref && pref !== c1 ? pref : COULEURS.find((c, i) => i > 2 && c !== c1), l2 = placePres(M, g.moi);
  const p2 = joueurDe(M, { nom:o.nom, couleur:c2, motif:sv.motif === 6 ? 8 : 6, tete:teteDe(o.nom), humain:true }, l2.x, l2.y);
  g.duo = [g.moi, p2].map(p => ({ p, cam:{ x:p.x, y:p.y, z:1 }, S:8, doigt:null, msg:null })); g.face = o.face; g.finT = o.duree; g.perdant = null;
  const pris = new Set([c1, c2]), ordre = [...BOTS].sort(() => Math.random() - .5);
  for(let i = 0; i < 5; i++){ const b = ordre[i], c = COULEURS.find(c => !pris.has(c)); pris.add(c); const q = placeLibre(M); joueurDe(M, { nom:b.n, couleur:c, motif:4 + Math.floor(Math.random() * 8), tete:teteDe(null, b.id), bot:b.id, niveau:'facile' }, q.x, q.y); }
  if(o.mode === 'rigolo'){ g.bonus = []; g.bonusT = 1; g.bulleT = 4; M.joueurs.forEach((q, i) => { if(q) q.chapeau = CHAPEAUX[i % CHAPEAUX.length]; }); }
  document.body.classList.add('duo'); demarre(); p2.vise = p2.a = Math.random() * 6.28;
  g.duo.forEach(v => messageA(v.p, 'Pose ton doigt ici et glisse !', 4500));
}
function commandesDuo(){
  const fl = (g, d, h, b) => { const x = d.some(k => keys.has(k)) - g.some(k => keys.has(k)), y = b.some(k => keys.has(k)) - h.some(k => keys.has(k)); return x || y ? Math.atan2(y, x) : null; };
  const T = [fl(['q', 'a'], ['d'], ['z', 'w'], ['s']), fl(['arrowleft'], ['arrowright'], ['arrowup'], ['arrowdown'])];   // sur ordinateur : ZQSD (ou WASD) et les flèches
  G.duo.forEach((v, i) => { if(!v.p.vivant) return; const f = v.doigt; if(T[i] !== null) v.p.vise = T[i]; else if(f && Math.hypot(f.x - f.x0, f.y - f.y0) > 8) v.p.vise = Math.atan2(f.y - f.y0, f.x - f.x0) + (G.face && i ? Math.PI : 0); });
}
/* dans chaque moitié : le score du joueur, et ses messages à lui */
function scoreVue(v){
  const t = `${v.p.nom} · ${fmt(v.p.score)}`; ctx.font = "800 20px 'Baloo 2', sans-serif"; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; const w = ctx.measureText(t).width;
  ctx.fillStyle = v.p.couleur; ctx.beginPath(); ctx.rect(12, H - 46, w + 24, 34); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillText(t, 24, H - 28);
  if(!v.msg || v.msg.fin < performance.now()) return; let k = Math.min(24, W / 16); ctx.font = `800 ${k}px 'Baloo 2', sans-serif`; let m = ctx.measureText(v.msg.t).width; if(m > W - 50){ k *= (W - 50) / m; m = W - 50; ctx.font = `800 ${k}px 'Baloo 2', sans-serif`; }
  ctx.fillStyle = 'rgba(43,26,18,.85)'; ctx.fillRect(W / 2 - m / 2 - 14, H * .24 - k, m + 28, k * 2); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(v.msg.t, W / 2, H * .24);
}
function finDuo(){
  G.fini = true; SON.gagne(); const [a, b] = G.duo.map(v => v.p), g = G.perdant ? autre(G.perdant) : Math.abs(a.score - b.score) < .05 ? null : a.score > b.score ? a : b;
  modal(`<div style="font-size:60px">${g ? '🏆' : '🤝'}</div><h2>${g ? esc(g.nom) + ' gagne !' : 'Égalité !'}</h2><p style="margin:0">${G.perdant ? `Le fil de ${esc(G.perdant.nom)} a été coupé.` : 'Le temps est fini : bravo à vous deux !'}</p>
    <div class="res">${[a, b].map(p => `<span>${esc(p.nom)}</span><b>${fmt(p.score)} · ✂️ ${p.kills}</b>`).join('')}</div>
    <div class="rang"><button class="pill go" id="mRe">🔁 Rejouer</button><button class="pill" id="mMenu">🏠 Menu</button></div>`);
  $('mRe').onclick = () => { quitter(); partieDuo(duoR); }; $('mMenu').onclick = () => quitter();
}

/* ---------- la boucle : simulation à pas fixe, dessin à chaque image ---------- */
let raf = 0, last = 0, botT = 0, carteT = 0;
function boucle(t){
  raf = requestAnimationFrame(boucle);
  if(!G){ return; }
  let dt = Math.min(.1, (t - last) / 1000); last = t;
  if(!G.pause && !G.fini){
    commandes();
    G.acc += dt;
    while(G.acc >= DT){ G.acc -= DT;
      const M = G.M;
      for(const p of M.joueurs) if(p){ p.ox = p.x; p.oy = p.y; }   // 22/11 : la position d'avant, pour dessiner entre deux pas (écrans 120/144 Hz)
      for(const p of M.joueurs){ if(p && (p.bot || (window.__pilote && p === G.moi)) && p.vivant && p.local !== false) pense(M, p, DT); }
      if(G.net) G.net.avant(DT);
      pas(M, DT);
      evenements();
      if(G.net) G.net.apres(DT);
      renaissances();
      if(G.mode === 'rigolo') rigolo(DT);
    }
  }
  ambNoel(!!G && !G.fini && !G.pause);
  dessine(dt);
  if(t - carteT > 400){ carteT = t; miniCarte(); hud(); }
}
function renaissances(){
  const M = G.M;
  for(const p of M.joueurs){ if(!p || p.vivant || p.local === false || p.libre) continue;
    if(aMoi(p)){ if(G.mode !== 'champion' && M.t - p.mort > 2.2 && !G.fini){ const l = G.duo ? placePres(M, autre(p)) : placeLibre(M); nait(M, p, l.x, l.y); p.vise = p.a; SON.nait(); messageA(p, 'C\'est reparti ! 🧶'); if(G.net) G.net.nait(p); } continue; }
    if(p.bot && M.t - p.mort > 3){ const l = placeLibre(M); nait(M, p, l.x, l.y); p.ia = null; if(G.net) G.net.nait(p); }
  }
}
/* ---------- le stage rigolo (03/12) ---------- */
const CHAPEAUX = NOEL ? ['🎅', '🦌', '⛄', '🎄', '🧣', '👑', '⭐', '🥳'] : ['🎩', '👒', '🧢', '🎀', '👑', '🎓', '🤠', '🥳'];
const OUPS = ['Oh là là, ma laine !', 'Yaaa ! Ma pelote !', 'Pas juste ! 😆', 'Je glisse !', 'Mon beau tapis…', 'Aïe aïe aïe !'];
const BLAGUES = [...(NOEL ? ['Joyeux Noël ! 🎄', 'Ho ho ho ! 🎅', 'Il neige sur ma zarbia ! ❄️', 'Qui a vu mon renne ? 🦌', 'Un tapis pour le Père Noël !', 'Brrr, il fait froid ! 🧣'] : []), 'Je suis le roi du kilim ! 👑', 'Attention, j\'arrive ! 🏃', 'Qui a vu mon chapeau ?', 'Bsahtek ! 😄', 'Encore un tour !', 'La laine, c\'est la vie !', 'Je tisse plus vite que toi !', 'Hop hop hop !'];
const BONUS = [
  { k:'pasteque', e:'🍉', txt:'🍉 Pastèque ! Ta zarbia grandit d\'un coup !', p:3 },
  { k:'harissa', e:'🌶️', txt:'🌶️ Harissa ! Tu fonces !', p:3 },
  { k:'escargot', e:'🐌', txt:'🐌 Escargot ! Tout le monde ralentit… sauf toi !', p:2 },
  { k:'ballon', e:'🎈', txt:'🎈 Ballon ! Ton fil est protégé !', p:2 },
  { k:'aimant', e:'🧲', txt:'🧲 Aimant ! Les surprises viennent toutes seules vers toi !', p:2 },
  { k:'gel', e:NOEL ? '⛄' : '🧊', txt:NOEL ? '⛄ Bonhomme de neige ! Les autres sont gelés : coupe leurs fils !' : '🧊 Glaçon ! Les autres sont gelés : coupe leurs fils !', p:2 },
  { k:'feux', e:'🎆', txt:'🎆 Feu d\'artifice ! Bouclier magique pendant que ça brille !', p:2 },
  ...(NOEL ? [{ k:'hotte', e:'🛷', txt:'🛷 La hotte du Père Noël ! Plein de cadeaux autour de toi !', p:2 }, { k:'renne', e:'🦌', txt:'🦌 Le renne ! Ta zarbia devient énorme !', p:1 }] : []),
  { k:'surprise', e:'🎁', txt:'', p:2 } ];
function boing(){ ton(220, .25, 'sine', .14, 880); ton(330, .2, 'triangle', .08, 990, .12); }
function bulle(p, txt, d = 2.2){ p.bulle = txt; p.bulleFin = G.M.t + d; }
function tireBonus(){ const tot = BONUS.reduce((a, b) => a + b.p, 0); let r = Math.random() * tot; for(const b of BONUS){ r -= b.p; if(r < 0) return b; } return BONUS[0]; }
// 12/12 : en ligne, ce qui touche les autres joueurs (escargot, gel) et le bouclier partent aux autres tablettes (G.net.effet)
const effet = o => { if(G && G.net && G.net.effet) G.net.effet(o); };
function prend(p, b){
  const M = G.M, moi = aMoi(p);
  if(b.k === 'surprise'){ const L = BONUS.filter(x => x.k !== 'surprise'); b = L[Math.floor(Math.random() * L.length)]; }
  if(b.k === 'escargot') effet({ t:'lent', par:p.id, d:6 });
  else if(b.k === 'gel') effet({ t:'gel', par:p.id, x:p.x, y:p.y, d:4 });
  else if(b.k === 'ballon') effet({ t:'bouclier', id:p.id, d:6 });
  else if(b.k === 'feux') effet({ t:'bouclier', id:p.id, d:4, feux:1 });
  if(b.k === 'pasteque') prendDisque(M, p, 13);
  else if(b.k === 'harissa') p.vite = M.t + 5;
  else if(b.k === 'escargot'){ for(const q of M.joueurs) if(q && q !== p) q.lent = M.t + 6; }
  else if(b.k === 'ballon') p.bouclier = M.t + 6;
  else if(b.k === 'aimant'){ p.aimant = M.t + 7; bruit('aimant', .7); }
  else if(b.k === 'gel'){ for(const q of M.joueurs) if(q && q !== p && q.vivant && Math.hypot(q.x - p.x, q.y - p.y) < 60){ q.gel = M.t + 4; if(q.bot && Math.random() < .7) bulle(q, ['Brrr ! Je suis gelé ! 🥶', 'Je ne peux plus bouger !', 'Au secours, un glaçon !'][Math.floor(Math.random() * 3)], 3); } bruit('gel', .8); }
  else if(b.k === 'feux'){ p.bouclier = M.t + 4; for(let k = 0; k < 6; k++) G.fx.push({ k:'feu', x:p.x + (Math.random() - .5) * 26, y:p.y + (Math.random() - .5) * 20, t:-k * .18, c:['#ff5a5a', '#ffd84a', '#5ad1ff', '#7dff8a', '#ff9de0', '#ffffff'][k] }); bruit('feux', .8);
    for(const q of M.joueurs) if(q && q.bot && q.vivant && Math.hypot(q.x - p.x, q.y - p.y) < 45 && Math.random() < .6) bulle(q, ['Waouh ! 🎆', 'Trop beau !', 'Encore, encore !'][Math.floor(Math.random() * 3)]); }
  else if(b.k === 'hotte'){ bruit('hoho', .9); const L = BONUS.filter(x => !['hotte', 'renne', 'surprise'].includes(x.k)); for(let k = 0; k < 6; k++){ const a = k * 1.047 + Math.random() * .4, d = 5 + Math.random() * 6; poseBonus({ ...L[Math.floor(Math.random() * L.length)], x:Math.max(6, Math.min(N - 6, p.x + Math.cos(a) * d)), y:Math.max(6, Math.min(N - 6, p.y + Math.sin(a) * d)), t:0 }); } }
  else if(b.k === 'renne'){ prendDisque(M, p, 20); bruit('grelot', .9); }
  if(moi && NOEL) bruit('grelot', .5);
  if(moi){ boing(); messageA(p, b.txt, 2600); G.fx.push({ k:'txt', x:p.x, y:p.y - 3, t:0, txt:b.e, c:'#fff' }); }
  else if(M.joueurs.indexOf(p) >= 0 && Math.random() < .6) bulle(p, b.k === 'harissa' ? 'Ça pique !! 🔥' : b.k === 'pasteque' ? 'Miam, la pastèque !' : b.k === 'escargot' ? 'Tout le monde au ralenti !' : 'Youpi, un ballon !');
}
let bonusN = 0;
function poseBonus(b){ if(G.net){ b.id = G.net.client.slice(0, 6) + (bonusN++).toString(36); G.net.effet({ t:'bon', b:{ id:b.id, k:b.k, x:Math.round(b.x * 10) / 10, y:Math.round(b.y * 10) / 10 } }); } G.bonus.push(b); }
// en ligne : ce qu'une autre tablette a fait (surprise posée ou prise, escargot, gel, bouclier)
export function effetRecu(o){ if(!G || G.mode !== 'rigolo') return; const M = G.M;
  if(o.t === 'bon'){ if(G.bonus.some(b => b.id === o.b.id)) return; const def = BONUS.find(x => x.k === o.b.k); if(def) G.bonus.push({ ...def, id:o.b.id, x:o.b.x, y:o.b.y, t:0 }); return; }
  if(o.t === 'pris'){ const i = G.bonus.findIndex(b => b.id === o.bid); if(i >= 0) G.bonus.splice(i, 1); return; }
  if(o.t === 'lent'){ for(const q of M.joueurs) if(q && q.local !== false && q.id !== o.par) q.lent = M.t + o.d; if(G.moi && G.moi.id !== o.par) message('🐌 Escargot ! Quelqu\'un t\'a ralenti !', 2200); return; }
  if(o.t === 'gel'){ for(const q of M.joueurs) if(q && q.local !== false && q.id !== o.par && q.vivant && Math.hypot(q.x - o.x, q.y - o.y) < 60){ q.gel = M.t + o.d; if(q === G.moi) message('🥶 Gelé ! Attends un peu…', 2200); } return; }
  if(o.t === 'bouclier'){ const q = M.joueurs[o.id]; if(q){ q.bouclier = M.t + o.d; if(o.feux) for(let k = 0; k < 6; k++) G.fx.push({ k:'feu', x:q.x + (Math.random() - .5) * 26, y:q.y + (Math.random() - .5) * 20, t:-k * .18, c:['#ff5a5a', '#ffd84a', '#5ad1ff', '#7dff8a', '#ff9de0', '#ffffff'][k] }); } return; } }
// en ligne, le stage rigolo se prépare comme en solo (surprises, chapeaux) ; la fin vient du réseau
export function prepareRigolo(g){ g.bonus = []; g.bonusT = 1; g.finT = Infinity; g.bulleT = 4; g.M.joueurs.forEach((q, i) => { if(q) q.chapeau = CHAPEAUX[i % CHAPEAUX.length]; });
  setTimeout(() => message('🎪 Stage rigolo en ligne ! Attrape les surprises : 🍉 🌶️ 🐌 🎈 🧲 🧊 🎆 🎁', 4600), 600); }
function rigolo(dt){
  const M = G.M;
  // les vitesses : harissa, escargot
  for(const p of M.joueurs){ if(!p || p.local === false) continue; p.vitesse = 16 * (p.vite > M.t ? 1.55 : 1) * (p.lent > M.t ? .45 : 1) * (p.gel > M.t ? 0 : 1); }
  for(const mo of G.duo ? G.duo.map(v => v.p) : [G.moi]) if(mo && mo.vivant && mo.aimant > M.t) for(const b of G.bonus){ const dx = mo.x - b.x, dy = mo.y - b.y, d = Math.hypot(dx, dy); if(d < 70 && d > .1){ b.x += dx / d * Math.min(d, 26 * dt); b.y += dy / d * Math.min(d, 26 * dt); } }
  // les surprises posées sur le terrain (8 au plus), plutôt près du joueur pour qu'il les voie
  G.bonusT -= dt;
  if(G.bonusT <= 0 && G.bonus.length < 8){ G.bonusT = 2.5 + Math.random() * 2;
    const m = G.duo ? G.duo[Math.random() < .5 ? 0 : 1].p : G.moi, a = Math.random() * 6.28, d = 12 + Math.random() * 30;
    const x = Math.max(6, Math.min(N - 6, (m.vivant ? m.x : N / 2) + Math.cos(a) * d)), y = Math.max(6, Math.min(N - 6, (m.vivant ? m.y : N / 2) + Math.sin(a) * d));
    poseBonus({ ...tireBonus(), x, y, t:0 }); }
  for(let i = G.bonus.length - 1; i >= 0; i--){ const b = G.bonus[i]; b.t += dt;
    if(b.t > 25){ G.bonus.splice(i, 1); continue; }
    for(const p of M.joueurs){ if(!p || !p.vivant || p.local === false) continue; if(p.bot && b.k !== 'pasteque' && b.k !== 'harissa') continue;   // les machines ne prennent que les pastèques et la harissa ; en ligne, chaque tablette pour ses joueurs
      if(Math.hypot(p.x - b.x, p.y - b.y) < 2.6){ G.bonus.splice(i, 1); if(G.net && b.id) G.net.effet({ t:'pris', bid:b.id }); prend(p, b); break; } } }
  // les petites phrases des machines
  G.bulleT -= dt;
  if(G.bulleT <= 0){ G.bulleT = 5 + Math.random() * 5; const vus = M.joueurs.filter(p => p && p.bot && p.vivant && Math.hypot(p.x - G.moi.x, p.y - G.moi.y) < 45); if(vus.length) bulle(vus[Math.floor(Math.random() * vus.length)], BLAGUES[Math.floor(Math.random() * BLAGUES.length)]); }
  // la fin du temps
  if(!G.net && !G.duo && M.t >= G.finT && !G.fini){ SON.gagne(); fin('Les 3 minutes sont finies ! Bravo !', true); }
}
function evenements(){
  const M = G.M;
  for(const e of M.events){
    if(e.k === 'capture'){ const p = M.joueurs[e.id]; if(G.net && p.local !== false) G.net.capture(p, e.cells);
      if(aMoi(p) && e.gain > 0){ SON.capture(e.gain); G.fx.push({ k:'txt', x:p.x, y:p.y - 2, t:0, txt:'+' + fmt(e.gain * 100 / (N * N)), c:'#fff' }); }
    }
    if(e.k === 'mort'){ const p = M.joueurs[e.id]; if(G.net) G.net.mort(p, e.par);
      G.fx.push({ k:'pouf', x:p.x, y:p.y, t:0, c:p.couleur });
      const par = M.joueurs[e.par]; if(par && aMoi(par) && p !== par){ SON.coupe(); messageA(par, '✂️ Tu as coupé le fil de ' + p.nom + ' !'); if(G.mode === 'rigolo') bulle(p, OUPS[Math.floor(Math.random() * OUPS.length)], 2.4); }
      if(aMoi(p)){ SON.perdu(); const q = M.joueurs[e.par];
        if(G.mode === 'rigolo') messageA(p, ['Oups ! Ta pelote a roulé… on repart ! 🧶', 'Boing ! On recommence ! 🤸', 'Pas grave, la laine repousse ! 🐑'][Math.floor(Math.random() * 3)]);
        else if(G.mode === 'tranquille') messageA(p, e.par === p.id ? 'Oups, ton propre fil !' : q ? q.nom + ' a coupé ton fil… on recommence !' : 'Ta zarbia est défaite… on recommence !');
        else if(G.duo){ if(!G.perdant) G.perdant = p; }
        else if(G.net) G.net.moiMort(e.par === p.id ? 'Tu as croisé ton propre fil' : q ? q.nom + ' a coupé ton fil' : 'Ta zarbia a été prise');
        else fin(e.par === p.id ? 'Tu as croisé ton propre fil.' : q ? q.nom + ' a coupé ton fil.' : 'Ta zarbia a été prise.'); }
    }
  }
  M.events.length = 0;
  // le but du mode
  if(G.duo){ if(!G.fini && (G.perdant || M.t >= G.finT)) finDuo(); return; }
  const moi = G.moi; if(!G.net && !G.victoire && MODES[G.mode].but && moi.vivant && moi.score >= MODES[G.mode].but){ G.victoire = true; SON.gagne(); if(G.mode === 'tranquille'){ message('🎉 25 % ! Tu as gagné ! Continue si tu veux !', 4000); enregistre(); } else fin('Tu as conquis 75 % du terrain !', true); }
}

/* ---------- les commandes ---------- */
const keys = new Set(); let doigt = null, souris = null, dernier = 'souris';
addEventListener('keydown', e => { if(!G || G.fini) return; const k = e.key.toLowerCase();
  if(k === 'escape' || k === 'p'){ togglePause(); return; }
  if(['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'q', 'a', 'd', 'z', 'w', 's'].includes(k)){ keys.add(k); dernier = 'clavier'; e.preventDefault(); } });
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
cv.addEventListener('pointerdown', e => { ac(); if(!G || G.fini) return; if(G.duo){ const i = vues().findIndex(([x, y, w, h]) => e.clientX >= x && e.clientX < x + w && e.clientY >= y && e.clientY < y + h), v = G.duo[i]; if(v && !v.doigt) v.doigt = { id:e.pointerId, x0:e.clientX, y0:e.clientY, x:e.clientX, y:e.clientY }; return; } if(e.pointerType === 'mouse'){ souris = [e.clientX, e.clientY]; dernier = 'souris'; return; }
  doigt = { id:e.pointerId, x0:e.clientX, y0:e.clientY, x:e.clientX, y:e.clientY }; dernier = 'doigt'; const j = $('joy'); j.style.display = 'block'; j.style.left = e.clientX + 'px'; j.style.top = e.clientY + 'px'; j.firstChild.style.transform = ''; });
addEventListener('pointermove', e => { if(G && G.duo){ const v = G.duo.find(v => v.doigt && v.doigt.id === e.pointerId); if(v){ const f = v.doigt; f.x = e.clientX; f.y = e.clientY; const dx = f.x - f.x0, dy = f.y - f.y0, d = Math.hypot(dx, dy); if(d > 60){ f.x0 = f.x - dx / d * 60; f.y0 = f.y - dy / d * 60; } } return; } if(e.pointerType === 'mouse'){ souris = [e.clientX, e.clientY]; if(dernier !== 'clavier' || !keys.size) dernier = 'souris'; return; }
  if(doigt && e.pointerId === doigt.id){ doigt.x = e.clientX; doigt.y = e.clientY; const dx = doigt.x - doigt.x0, dy = doigt.y - doigt.y0, d = Math.hypot(dx, dy), k = Math.min(1, 40 / (d || 1)); $('joy').firstChild.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    if(d > 60){ doigt.x0 = doigt.x - dx / d * 60; doigt.y0 = doigt.y - dy / d * 60; const j = $('joy'); j.style.left = doigt.x0 + 'px'; j.style.top = doigt.y0 + 'px'; } } });
const lache = e => { if(G && G.duo) G.duo.forEach(v => { if(v.doigt && v.doigt.id === e.pointerId) v.doigt = null; }); if(doigt && e.pointerId === doigt.id){ doigt = null; $('joy').style.display = 'none'; } };
addEventListener('pointerup', lache); addEventListener('pointercancel', lache);
function commandes(){
  if(window.__pilote) return; if(G.duo) return commandesDuo();
  const p = G.moi; if(!p || !p.vivant) return;
  if(dernier === 'clavier' && keys.size){ let x = 0, y = 0; if(keys.has('arrowleft') || keys.has('q') || keys.has('a')) x--; if(keys.has('arrowright') || keys.has('d')) x++; if(keys.has('arrowup') || keys.has('z') || keys.has('w')) y--; if(keys.has('arrowdown') || keys.has('s')) y++; if(x || y) p.vise = Math.atan2(y, x); }
  else if(dernier === 'doigt' && doigt){ const dx = doigt.x - doigt.x0, dy = doigt.y - doigt.y0; if(Math.hypot(dx, dy) > 8) p.vise = Math.atan2(dy, dx); }
  else if(dernier === 'souris' && souris){ const [sx, sy] = ecran(p.x, p.y); const dx = souris[0] - sx, dy = souris[1] - sy; if(Math.hypot(dx, dy) > 10) p.vise = Math.atan2(dy, dx); }
}
document.addEventListener('visibilitychange', () => { if(document.hidden && G && !G.fini && !G.net) { G.pause = true; pauseFenetre(); } });
$('pause').onclick = () => togglePause();
function togglePause(){ if(!G || G.fini) return; if(G.net){ G.net.demandeQuitter(); return; } G.pause = !G.pause; if(G.pause) pauseFenetre(); else $('modal').classList.remove('on'); }
function pauseFenetre(){ modal(`<h2>⏸ Pause</h2><p>${G.duo ? G.duo.map(v => `${esc(v.p.nom)} : <b>${fmt(v.p.score)}</b>`).join(' · ') : `Ta zarbia : <b>${fmt(G.moi.score)}</b>`}</p><div class="rang"><button class="pill go" id="mRep">▶ Continuer</button><button class="pill" id="mQuit">🏠 Menu</button></div>`);
  $('mRep').onclick = () => { G.pause = false; $('modal').classList.remove('on'); last = performance.now(); }; $('mQuit').onclick = () => { quitter(); }; }
function quitter(){ ambNoel(false); if(G && !G.fini && !G.net && !G.duo) enregistre(); if(G && G.net) G.net.quitte(); G = null; $('modal').classList.remove('on'); document.body.classList.remove('jeu', 'duo'); ctx.clearRect(0, 0, cv.width, cv.height); menu(); }
function modal(h){ const m = $('modal'); m.innerHTML = `<div class="carte">${h}</div>`; m.classList.add('on'); }
let msgT = null; function message(t, d = 2400){ const m = $('msg'); m.textContent = t; m.classList.add('on'); clearTimeout(msgT); msgT = setTimeout(() => m.classList.remove('on'), d); }

/* ---------- la fin ---------- */
async function enregistre(){
  if(!joueur || !G || G.enregistre) return null; G.enregistre = true;
  const best = G.moi.meilleur; sv.parties++; sv.kills += G.moi.kills; const record = best > (sv.best[G.mode] || 0); if(record) sv.best[G.mode] = best; sauve();
  let r = null; if(window.Famille && best > 0){ try{ r = await Famille.score('zarbia', G.mode, Math.round(best * 10), joueur); }catch(e){} }
  return { record, r };
}
async function fin(pourquoi, victoire){
  if(G.fini) return; G.fini = true; const moi = G.moi, duree = (performance.now() - G.debut) / 1000;
  const res = await enregistre();
  const et = G.mode === 'rigolo' ? MODES.rigolo.etoiles.filter(v => moi.meilleur >= v).length : -1;
  if(et > 0 && sv && et > (sv.etoiles || 0)){ sv.etoiles = et; sauve(); }
  const rang = res && res.r && res.r.rank ? `<span>Classement</span><b>${res.r.rank}<sup>${res.r.rank === 1 ? 'er' : 'e'}</sup></b>` : '';
  modal(`<div style="font-size:64px">${victoire ? '🏆' : '🧶'}</div><h2>${victoire ? 'Victoire !' : 'Fin de la partie'}</h2><p style="margin:0">${esc(pourquoi)}</p>
    <div class="res"><span>Ta plus grande zarbia</span><b>${fmt(moi.meilleur)}</b><span>Fils coupés</span><b>${moi.kills}</b><span>Durée</span><b>${Math.floor(duree / 60)}:${String(Math.floor(duree % 60)).padStart(2, '0')}</b>${rang}</div>
    ${et >= 0 ? `<div style="font-size:46px;letter-spacing:6px">${'⭐'.repeat(et)}${'<span style="opacity:.3;filter:grayscale(1)">⭐</span>'.repeat(3 - et)}</div><p style="margin:0">${et === 3 ? 'Champion du rigolo !' : 'Étoiles à 15 %, 25 % et 35 % de zarbia.'}</p>` : ''}
    ${res && res.record ? '<p style="margin:0;font-weight:800;color:#2e9e6b">⭐ Nouveau record !</p>' : ''}
    <div class="rang">${G.net ? '' : '<button class="pill go" id="mRe">🔁 Rejouer</button>'}<button class="pill" id="mMenu">🏠 Menu</button></div>`);
  if($('mRe')) $('mRe').onclick = () => { $('modal').classList.remove('on'); partieSolo(); };
  $('mMenu').onclick = () => quitter();
}

/* ---------- le dessin ---------- */
const CP = 8;   // pixels par case dans les morceaux
let S = 10;     // pixels (CSS) par case à l'écran
let VX = 0, VY = 0, VR = false;   // 26/12 : la moitié d'écran dessinée (à deux), VR = tournée vers le joueur d'en face
function ecran(x, y){ return [(x - G.cam.x) * S + W / 2, (y - G.cam.y) * S + H / 2]; }
const lay = document.createElement('canvas'); lay.width = lay.height = (CH + 2) * CP; const lctx = lay.getContext('2d');
const LW = (CH + 2) * CP, layData = lctx.createImageData(LW, LW), V = new Float32Array((CH + 2) * (CH + 2));
// le contour d'une zarbia : les cases sont lissées (bilinéaire) puis coupées net à mi-hauteur → des bords arrondis et francs
const SM = new Uint8Array(256); for(let i = 0; i < 256; i++){ const v = i / 255, t = Math.max(0, Math.min(1, (v - .38) / .24)); SM[i] = Math.round(t * t * (3 - 2 * t) * 255); }
function refaitMorceau(i){
  const M = G.M, cx = i % NCH, cy = (i / NCH) | 0, x0 = cx * CH - 1, y0 = cy * CH - 1, O = M.owner;
  let c = G.chunks[i]; if(!c){ c = document.createElement('canvas'); c.width = c.height = CH * CP; G.chunks[i] = c; }
  const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
  const ids = new Set(); for(let y = Math.max(0, y0); y < Math.min(N, y0 + CH + 2); y++) for(let x = Math.max(0, x0); x < Math.min(N, x0 + CH + 2); x++){ const o = O[y * N + x]; if(o) ids.add(o); }
  if(!ids.size){ c.vide = true; return; } c.vide = false;
  for(const id of ids){ const p = M.joueurs[id]; if(!p) continue;
    const C2 = CH + 2; V.fill(0);
    for(let j = 0; j < C2; j++){ const y = y0 + j; if(y < 0 || y >= N) continue; for(let k = 0; k < C2; k++){ const x = x0 + k; if(x < 0 || x >= N) continue; if(O[y * N + x] === id) V[j * C2 + k] = 1; } }
    const d = layData.data;
    for(let py = 0; py < LW; py++){ const fy = (py + .5) / CP - .5, j = Math.max(0, Math.min(C2 - 2, Math.floor(fy))), ty = Math.max(0, Math.min(1, fy - j));
      for(let px = 0; px < LW; px++){ const fx = (px + .5) / CP - .5, k = Math.max(0, Math.min(C2 - 2, Math.floor(fx))), tx = Math.max(0, Math.min(1, fx - k)), b = j * C2 + k;
        const v = (V[b] * (1 - tx) + V[b + 1] * tx) * (1 - ty) + (V[b + C2] * (1 - tx) + V[b + C2 + 1] * tx) * ty;
        d[(py * LW + px) * 4 + 3] = SM[(v * 255) | 0]; } }
    lctx.globalCompositeOperation = 'source-over'; lctx.putImageData(layData, 0, 0);
    // le motif, aligné sur le terrain (il continue d'un morceau à l'autre)
    lctx.globalCompositeOperation = 'source-in'; const pat = lctx.createPattern(tapis(p.couleur, p.motif || 1), 'repeat');
    const tp = tapis(p.couleur, p.motif || 1), TW = tp.width;   // 03/12 : le pas du motif = la taille de sa tuile (les tapis en vrai sont plus grands)
    pat.setTransform(new DOMMatrix().translate(-(x0 * CP) % TW, -(y0 * CP) % TW)); lctx.fillStyle = pat; lctx.fillRect(0, 0, lay.width, lay.height);
    g.save(); g.shadowColor = 'rgba(60,30,10,.45)'; g.shadowBlur = 4; g.shadowOffsetY = 2; g.drawImage(lay, -CP, -CP); g.restore();
  }
}
// 22/11 : la position dessinée est interpolée entre les deux derniers pas : plus d'à-coups sur les écrans à plus de 60 Hz
function ip(p){ const al = Math.min(1, G.acc / DT); if(p.ox === undefined || Math.abs(p.x - p.ox) + Math.abs(p.y - p.oy) > 20) return [p.x, p.y]; return [p.ox + (p.x - p.ox) * al, p.oy + (p.y - p.oy) * al]; }
function dessine(dt){
  if(!G.duo) return dessineVue(dt, dt);
  const moi = G.moi, cam = G.cam, s0 = S;
  vues().forEach(([x, y, w, h], i) => { const v = G.duo[i]; VX = x; VY = y; W = w; H = h; VR = G.face && i === 1; G.moi = v.p; G.cam = v.cam; S = v.S;
    ctx.save(); ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); dessineVue(dt, dt / 2); scoreVue(v); ctx.restore(); v.S = S; });
  G.moi = moi; G.cam = cam; S = s0; VX = VY = 0; VR = false; W = innerWidth; H = innerHeight; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const [, b] = vues(); ctx.fillStyle = '#fff8ec'; if(b[0]) ctx.fillRect(b[0] - 3, 0, 6, H); else ctx.fillRect(0, b[3] - 3, W, 6);
  for(const { doigt:f } of G.duo) if(f){ ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(f.x0, f.y0, 56, 0, 6.29); ctx.stroke(); const dx = f.x - f.x0, dy = f.y - f.y0, k = Math.min(1, 40 / (Math.hypot(dx, dy) || 1)); ctx.beginPath(); ctx.arc(f.x0 + dx * k, f.y0 + dy * k, 22, 0, 6.29); ctx.fill(); }
}
function dessineVue(dt, dfx){
  const M = G.M, moi = G.moi;
  // la caméra suit le joueur, et recule un peu quand la zarbia grandit
  const chef = !moi.vivant && G.net ? classement(M)[0] : null;
  const cible = moi.vivant ? ip(moi) : chef ? ip(chef) : [G.cam.x, G.cam.y];
  G.cam.x += (cible[0] - G.cam.x) * Math.min(1, dt * 6); G.cam.y += (cible[1] - G.cam.y) * Math.min(1, dt * 6);
  const vue = (W < H ? 74 : 92) + Math.min(40, moi.score * 1.2); S += (Math.max(W, H) / vue - S) * Math.min(1, dt * 2);
  ctx.setTransform(DPR, 0, 0, DPR, VX * DPR, VY * DPR); if(VR){ ctx.translate(W, H); ctx.rotate(Math.PI); }
  // le dehors (les murs de la cour) puis la terre
  ctx.fillStyle = NOEL ? '#dfe8f1' : '#8c6a44'; ctx.fillRect(0, 0, W, H);
  const [ox, oy] = ecran(0, 0), L = N * S;
  const sol = IM[IMG + 'sol.webp'];
  ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, L, L); ctx.clip();
  if(pret(sol)){ const pat = ctx.createPattern(sol, 'repeat'), k = 26 * S / sol.naturalWidth; pat.setTransform(new DOMMatrix().translate(ox, oy).scale(k)); ctx.fillStyle = pat; } else ctx.fillStyle = '#d8b98a';
  ctx.fillRect(ox, oy, L, L);
  if(NOEL){ ctx.fillStyle = 'rgba(255,255,255,.17)'; ctx.fillRect(ox, oy, L, L); }
  // les morceaux de zarbia visibles
  const x0 = Math.max(0, Math.floor((G.cam.x - W / 2 / S) / CH)), x1 = Math.min(NCH - 1, Math.floor((G.cam.x + W / 2 / S) / CH)), y0 = Math.max(0, Math.floor((G.cam.y - H / 2 / S) / CH)), y1 = Math.min(NCH - 1, Math.floor((G.cam.y + H / 2 / S) / CH));
  let refaits = 0;
  for(let cy = y0; cy <= y1; cy++) for(let cx = x0; cx <= x1; cx++){ const i = cy * NCH + cx; if(M.dirty[i] && refaits < 8){ M.dirty[i] = 0; refaitMorceau(i); refaits++; } const c = G.chunks[i]; if(c && !c.vide){ const [sx, sy] = ecran(cx * CH, cy * CH); ctx.drawImage(c, sx, sy, CH * S + .5, CH * S + .5); } }
  ctx.restore();
  // le mur de la cour
  ctx.strokeStyle = '#f4ead8'; ctx.lineWidth = Math.max(4, S * .8); ctx.strokeRect(ox - ctx.lineWidth / 2, oy - ctx.lineWidth / 2, L + ctx.lineWidth, L + ctx.lineWidth);
  if(NOEL) decorNoel(ox, oy, L);
  // les fils de laine
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for(const p of M.joueurs){ if(!p || !p.vivant || !p.trace.length) continue;
    ctx.beginPath(); let prem = true;
    for(let i = 0; i < p.trace.length; i++){ const c = p.trace[i]; const [sx, sy] = ecran(c % N + .5, ((c / N) | 0) + .5); if(prem){ ctx.moveTo(sx, sy); prem = false; } else ctx.lineTo(sx, sy); }
    const [hx, hy] = ecran(...ip(p)); ctx.lineTo(hx, hy);
    ctx.strokeStyle = 'rgba(40,20,10,.35)'; ctx.lineWidth = S * .95; ctx.stroke();
    ctx.strokeStyle = p.couleur; ctx.lineWidth = S * .7; ctx.stroke();
    ctx.setLineDash([S * .35, S * .45]); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = S * .22; ctx.stroke(); ctx.setLineDash([]);
  }
  // les surprises du stage rigolo
  if(G.bonus){ ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${Math.max(22, S * 2.8)}px sans-serif`;
    for(const b of G.bonus){ const [sx, sy] = ecran(b.x, b.y); if(sx < -40 || sy < -40 || sx > W + 40 || sy > H + 40) continue; const k = Math.min(1, b.t * 3) * (b.t > 22 ? (Math.sin(b.t * 12) > 0 ? 1 : .3) : 1);
      ctx.globalAlpha = k; ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(sx, sy + Math.sin(b.t * 4) * S * .3, S * 2, 0, 6.29); ctx.fill(); ctx.fillText(b.e, sx, sy + Math.sin(b.t * 4) * S * .3); ctx.globalAlpha = 1; } }
  // les joueurs : une pelote à leur couleur, et leur tête
  for(const p of M.joueurs){ if(!p || !p.vivant) continue; const [sx, sy] = ecran(...ip(p)); if(sx < -60 || sy < -60 || sx > W + 60 || sy > H + 60) continue;
    const r = S * 1.5;
    ctx.save(); ctx.translate(sx, sy);
    ctx.fillStyle = 'rgba(40,20,10,.3)'; ctx.beginPath(); ctx.ellipse(0, r * .9, r * .9, r * .35, 0, 0, 6.29); ctx.fill();
    // la petite flèche de direction
    ctx.save(); ctx.rotate(p.a); ctx.fillStyle = p.couleur; ctx.beginPath(); ctx.moveTo(r * 1.65, 0); ctx.lineTo(r * 1.05, -r * .45); ctx.lineTo(r * 1.05, r * .45); ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.29); ctx.fillStyle = p.couleur; ctx.fill();
    if(pret(p.img)){ ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r * .84, 0, 6.29); ctx.clip(); const im = p.img, s = Math.min(im.naturalWidth, im.naturalHeight); ctx.drawImage(im, (im.naturalWidth - s) / 2, 0, s, s, -r * .84, -r * .84, r * 1.68, r * 1.68); ctx.restore(); }
    else { ctx.fillStyle = '#fff'; ctx.font = `800 ${r}px Nunito`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText((p.nom || '?')[0], 0, 1); }
    ctx.lineWidth = Math.max(2, S * .18); ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.29); ctx.stroke();
    if(p.bouclier > M.t){ ctx.strokeStyle = 'rgba(120,200,255,.8)'; ctx.lineWidth = S * .35; ctx.beginPath(); ctx.arc(0, 0, r * 1.5 + Math.sin(M.t * 8) * S * .2, 0, 6.29); ctx.stroke(); ctx.font = `${r * 1.1}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('🎈', r * 1.3, -r * 1.6); }
    if(p.vite > M.t){ ctx.font = `${r * .9}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('🔥', -Math.cos(p.a) * r * 1.6, -Math.sin(p.a) * r * 1.6 + r * .3); }
    if(p.gel > M.t){ ctx.strokeStyle = 'rgba(170,225,255,.9)'; ctx.lineWidth = S * .4; ctx.beginPath(); ctx.arc(0, 0, r * 1.25, 0, 6.29); ctx.stroke(); ctx.font = `${r * .9}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('❄️', r * 1.1, -r * .8); }
    if(p.aimant > M.t){ ctx.font = `${r * .85}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('🧲', -r * 1.2, -r * .8); }
    if(p.lent > M.t){ ctx.font = `${r * .8}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('🐌', -r * 1.2, r * .9); }
    if(p.chapeau){ ctx.save(); ctx.rotate(Math.sin(M.t * 3 + p.id) * .15); ctx.font = `${r * 1.25}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(p.chapeau, 0, -r * .55); ctx.restore(); }
    // le prénom (plus haut s'il a un chapeau)
    const ny = p.chapeau ? -r * 1.75 : -r - 4;
    ctx.font = `800 ${Math.max(12, S * 1.05)}px Nunito`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(40,20,10,.6)'; ctx.strokeText(p.nom, 0, ny); ctx.fillStyle = '#fff'; ctx.fillText(p.nom, 0, ny);
    if(p.bulle && p.bulleFin > M.t){ const fs = Math.max(14, S * 1.1); ctx.font = `800 ${fs}px Nunito`; const w = ctx.measureText(p.bulle).width + 20, by = ny - fs * 1.6;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(40,20,10,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-w / 2, by - fs, w, fs * 1.6, 12) : ctx.rect(-w / 2, by - fs, w, fs * 1.6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2b1a12'; ctx.textBaseline = 'middle'; ctx.fillText(p.bulle, 0, by - fs * .2); }
    ctx.restore();
  }
  // les effets
  for(let i = G.fx.length - 1; i >= 0; i--){ const f = G.fx[i]; f.t += dfx; const [sx, sy] = ecran(f.x, f.y);
    if(f.k === 'txt'){ ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4); ctx.font = `800 ${Math.max(18, S * 2)}px 'Baloo 2', Nunito`; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(40,20,10,.7)'; ctx.strokeText(f.txt, sx, sy - f.t * 40); ctx.fillStyle = f.c; ctx.fillText(f.txt, sx, sy - f.t * 40); ctx.globalAlpha = 1; if(f.t > 1.4) G.fx.splice(i, 1); }
    else if(f.k === 'feu'){ if(f.t < 0) continue; ctx.globalAlpha = Math.max(0, 1 - f.t / 1.3); for(let k = 0; k < 16; k++){ const a = k * .3927, d = Math.sqrt(f.t) * S * 7; ctx.fillStyle = k % 2 ? f.c : '#fff'; ctx.beginPath(); ctx.arc(sx + Math.cos(a) * d, sy + Math.sin(a) * d + f.t * f.t * S * 3, S * .35, 0, 6.29); ctx.fill(); } ctx.globalAlpha = 1; if(f.t > 1.3) G.fx.splice(i, 1); }
    else if(f.k === 'pouf'){ ctx.globalAlpha = Math.max(0, 1 - f.t / .8); for(let k = 0; k < 10; k++){ const a = k * .628, d = f.t * S * 9; ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(sx + Math.cos(a) * d, sy + Math.sin(a) * d, S * .5, 0, 6.29); ctx.fill(); } ctx.globalAlpha = 1; if(f.t > .8) G.fx.splice(i, 1); }
  }
  neige(dfx);
}
// 04/12 : le décor de Noël, autour de la cour : des sapins dehors, une guirlande qui clignote sur le mur, la neige qui tombe (sauf « réduire les animations »)
function decorNoel(ox, oy, L){
  const M = G.M, pas = 24, z = Math.max(20, S * 4.2), sz = Math.max(4, S * .45), C = ['#ff5a5a', '#ffd84a', '#5ad1ff', '#7dff8a', '#ff9de0'];
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.font = `${z}px sans-serif`;
  for(let i = 0; i <= N; i += pas){ const s = ecran(i, 0)[0], t = ecran(0, i)[1];
    if(s > -z && s < W + z){ ctx.fillText('🎄', s, oy - S * 1.5); ctx.fillText(i % (pas * 2) ? '⛄' : '🎄', s, oy + L + S * 1.5 + z); }
    if(t > -z && t < H + z){ ctx.fillText('🎄', ox - S * 2.5, t + z / 2); ctx.fillText('🎄', ox + L + S * 2.5, t + z / 2); } }
  for(let i = 0; i < N * 4; i += 5){ const side = Math.floor(i / N), k = i % N, [x, y] = side === 0 ? [k, 0] : side === 1 ? [N, k] : side === 2 ? [N - k, N] : [0, N - k], [sx, sy] = ecran(x, y);
    if(sx < -10 || sy < -10 || sx > W + 10 || sy > H + 10) continue; const on = Math.sin(M.t * 3 + i * .7) > -.2;
    ctx.fillStyle = on ? C[(i / 5) % 5] : 'rgba(80,80,80,.5)'; ctx.beginPath(); ctx.arc(sx, sy, sz, 0, 6.29); ctx.fill(); }
}
const FLOCONS = Array.from({ length:90 }, () => ({ x:Math.random(), y:Math.random(), r:1 + Math.random() * 3, v:.04 + Math.random() * .08, o:Math.random() * 6 }));
function neige(dt){ if(!NOEL || CALME) return; ctx.fillStyle = 'rgba(255,255,255,.85)';
  for(const f of FLOCONS){ f.y += f.v * dt; if(f.y > 1.02){ f.y = -.02; f.x = Math.random(); } const x = (f.x + Math.sin(performance.now() / 1300 + f.o) * .01) * W; ctx.beginPath(); ctx.arc(x, f.y * H, f.r, 0, 6.29); ctx.fill(); } }
function miniCarte(){
  if(!G) return; const c = $('carte'), g = c.getContext('2d'), M = G.M, k = N / 120;
  const im = g.createImageData(120, 120), d = im.data, rgb = {};
  M.joueurs.forEach(p => { if(p){ const h = p.couleur; rgb[p.id] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; } });
  for(let y = 0; y < 120; y++) for(let x = 0; x < 120; x++){ const o = M.owner[Math.floor(y * k) * N + Math.floor(x * k)], i = (y * 120 + x) * 4; if(o && rgb[o]){ d[i] = rgb[o][0]; d[i + 1] = rgb[o][1]; d[i + 2] = rgb[o][2]; d[i + 3] = 255; } else { d[i] = 201; d[i + 1] = 166; d[i + 2] = 116; d[i + 3] = 255; } }
  g.putImageData(im, 0, 0);
  for(const p of M.joueurs){ if(!p || !p.vivant) continue; g.fillStyle = p === G.moi ? '#fff' : 'rgba(40,20,10,.7)'; g.beginPath(); g.arc(p.x / k, p.y / k, p === G.moi ? 3.5 : 2, 0, 6.29); g.fill(); }
}
function hud(){
  if(!G) return; const moi = G.moi, s = G.net && G.net.finT ? Math.max(0, (G.net.finT - performance.now()) / 1000) : G.finT ? Math.max(0, G.finT - G.M.t) : (performance.now() - G.debut) / 1000;
  $('temps').nextElementSibling.textContent = G.net || G.finT ? 'il reste' : 'temps';
  $('pct').textContent = fmt(moi.score); $('temps').textContent = Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); $('kills').textContent = moi.kills;
  const cl = classement(G.M), top = cl.slice(0, 5); if(moi.vivant && !top.includes(moi)) top.push(moi);
  $('top').innerHTML = top.map(p => `<div class="${p === moi ? 'moi' : ''}"><i style="background:${p.couleur}"></i>${cl.indexOf(p) + 1}. ${esc(p.nom)}<b>${fmt(p.score)}</b></div>`).join('');
}

/* ---------- les boutons du menu ---------- */
$('who').onclick = () => choisir();
document.querySelectorAll('.mode').forEach(b => b.onclick = () => { mode = b.dataset.m; store.set('zarbia-mode', mode); SON.tap(); menu(); });
$('couleurs').onclick = e => { const b = e.target.closest('[data-c]'); if(!b || !sv) return; sv.couleur = b.dataset.c; sauve(); SON.tap(); menu(); };
$('motifs').onclick = e => { const b = e.target.closest('[data-mo]'); if(!b || !sv) return; sv.motif = +b.dataset.mo; sauve(); SON.tap(); menu(); };
$('motifsVrais').onclick = $('motifs').onclick;
$('jouer').onclick = async () => { if(!joueur && !(await choisir())) return; partieSolo(); };
$('duo').onclick = async () => { if(!joueur && !(await choisir())) return; reglagesDuo(); };
if($('ensemble')) $('ensemble').onclick = async () => { if(!joueur && !(await choisir())) return; reseau().ouvreSalon(); };
let R = null; const reseau = () => R || (R = new Reseau({ joueur:() => joueur, sv:() => sv, tete:teteDe, montre, nouvellePartie, demarre, joueurDe, charge, menu, message, fin:(t, v) => fin(t, v), G:() => G, SON, modal, quitter, effetRecu, prepareRigolo, finLien:() => { branche(null); if(W2) W2.arrete(); } }));
// 26/12 : deux appareils sur le même Wi-Fi, sans internet (wifi.js) : seulement dans l'appli installée
let W2 = null;
if($('wifi')) $('wifi').onclick = async () => { if(!joueur && !(await choisir())) return; ac(); W2 = await import('./wifi.js');
  W2.ouvre({ modal, ferme:() => $('modal').classList.remove('on'),
    relie:async (l, hote) => { branche(l); const r = reseau(); $('modal').classList.remove('on'); r.status = 'salon'; if(hote){ await r.cree(); r.ouvreSalon(); } else { for(let k = 0; k < 10 && r.code !== 'WIFI'; k++){ try{ await l.demande({ action:'room', code:'WIFI' }); await r.rejoindre('WIFI'); }catch(e){} if(r.code !== 'WIFI') await new Promise(z => setTimeout(z, 300)); } } },
    perdu:() => { const r = reseau(), joue = r.enJeu; r.coupe(); if(joue) message('📡 L\'autre appareil n\'est plus là', 3500); else if(!G) modal('<h2>📡 Liaison coupée</h2><p>L\'autre appareil n\'est plus là.</p><div class="rang"><button class="pill go" id="wFin">🏠 Menu</button></div>'), $('wFin').onclick = () => quitter(); } }); };

// au démarrage : les tapis teints dès que les images sont là, puis le joueur de cet appareil
Promise.all(Array.from({ length:NMOTIFS }, (_, i) => 'zarbia' + (i + 1)).map(k => new Promise(r => { const im = IM[IMG + k + '.webp']; if(pret(im)) r(); else { im.onload = r; im.onerror = r; } }))).then(() => { teints.clear(); menu(); });
if(NOEL){ document.body.classList.add('noel'); const so = document.querySelector('#menu .sous'); if(so) so.textContent = '🎄 Joyeux Noël ! Tisse ta zarbia sous la neige ❄️';
  const rg = document.querySelector('.mode.rig span'); if(rg) rg.textContent = '3 minutes de folie de Noël : bonnets, bonhommes de neige qui gèlent tout le monde, la hotte pleine de cadeaux, le renne, les feux d\'artifice, l\'aimant… On ne perd jamais.';
  if(!CALME){ const n = document.createElement('div'); n.className = 'neigeMenu'; n.innerHTML = Array.from({ length:40 }, (_, i) => `<i style="left:${(i * 97) % 100}%;animation-delay:${(i % 9) * -1.1}s;animation-duration:${6 + i % 5}s;width:${4 + i % 5}px;height:${4 + i % 5}px"></i>`).join(''); document.getElementById('menu').prepend(n); } }
sv = neuf(); menu();
const p0 = window.Famille ? Famille.player() : null; if(p0) setJoueur(p0);
window.__zarbia = { get G(){ return G; }, get R(){ return R; }, partieSolo, partieDuo, quitter, fin, get joueur(){ return joueur; } };
// 28/11 : une partie en ligne en cours se termine avant la pause du temps d'écran (5 minutes au plus, famille.js)
try{ if(window.Famille && Famille.enPartie) Famille.enPartie(() => !!(R && R.enJeu && R.G && !R.G.fini)); }catch(e){}
