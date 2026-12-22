/* Karhba — le dessin (route pseudo-3D par bandes, en 320 × 180 agrandi sans lissage), les commandes, les sons, les voix, la sauvegarde.
   Les règles sont dans regles.js. Les petits dessins (palmiers, maisons, voitures…) sont faits ici, pixel par pixel, une fois au chargement. */
import { CIRCUITS, course, pas, rang, tourDe, segDe, SEG, LARGEUR, VMAX, KMH, etoiles, profil } from './regles.js';

const $ = id => document.getElementById(id);
const IMG = new URL('./img/', import.meta.url).href, AV = new URL('../avatars/', import.meta.url).href;
const cv = $('cv'), ctx = cv.getContext('2d'), W = 320, H = 180;
ctx.imageSmoothingEnabled = false;
const store = { get(k, d){ try{ const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); }catch(e){ return d; } }, set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} } };

/* ---------- l'écran : le canvas garde le format 16/9 et remplit la fenêtre ---------- */
function taille(){ const k = Math.min(innerWidth / W, innerHeight / H); cv.style.width = Math.floor(W * k) + 'px'; cv.style.height = Math.floor(H * k) + 'px'; }
addEventListener('resize', taille); taille();

/* ---------- les petits dessins en pixels ---------- */
function toile(w, h, f){ const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; f(g, w, h); return c; }
const px = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function voiture(corps, fonce, vitre = '#2a3550', moi = false){ return toile(40, 22, (g) => {
  px(g, 'rgba(0,0,0,.35)', 3, 19, 34, 3);                                  // l'ombre
  px(g, '#151515', 3, 13, 7, 7); px(g, '#151515', 30, 13, 7, 7);          // les pneus
  px(g, fonce, 2, 9, 36, 9); px(g, corps, 3, 8, 34, 8);                     // la caisse
  px(g, corps, 8, 3, 24, 6); px(g, vitre, 10, 4, 20, 4); px(g, '#8fb4ff', 11, 4, 6, 1);   // le toit et la vitre arrière
  px(g, '#ff2a2a', 4, 10, 6, 2); px(g, '#ff2a2a', 30, 10, 6, 2);         // les feux
  px(g, '#e8e8e8', 15, 13, 10, 3); px(g, '#333', 16, 14, 8, 1);           // la plaque
  px(g, fonce, 2, 16, 36, 2); px(g, '#555', 17, 18, 2, 1); px(g, '#555', 21, 18, 2, 1);   // le pare-chocs, les pots
  if(moi){ px(g, '#ffd23f', 3, 8, 34, 1); px(g, '#fff', 19, 8, 2, 8); }   // ma voiture : un liseré doré et une bande blanche
}); }
const SP = {
  palmier: toile(32, 64, g => { for(let y = 18; y < 64; y++){ const x = 15 + Math.round(Math.sin(y / 12) * 2); px(g, y % 4 ? '#8a5a2b' : '#6b4320', x, y, 3, 1); }
    const f = (dx, dy, c) => { for(let i = 0; i < 12; i++){ px(g, c, 16 + Math.round(dx * i), 16 + Math.round(dy * i + i * i * .06), 2, 2); } };
    [[-1.2, -.3], [1.2, -.3], [-1, .2], [1, .2], [-.4, -.8], [.4, -.8], [0, -1]].forEach(([dx, dy], k) => f(dx, dy, k % 2 ? '#2f8f3a' : '#3fae48')); px(g, '#5a3a20', 15, 15, 3, 3); }),
  maison: toile(48, 40, g => { px(g, '#f4f1ea', 4, 12, 40, 28); px(g, '#dcd6c8', 4, 12, 40, 2); px(g, '#f4f1ea', 16, 4, 16, 8); px(g, '#f4f1ea', 20, 1, 8, 3);
    px(g, '#1f6fd8', 20, 26, 8, 14); px(g, '#163f8a', 20, 26, 8, 2); px(g, '#1f6fd8', 8, 18, 6, 6); px(g, '#1f6fd8', 34, 18, 6, 6); px(g, '#ff7ad1', 6, 36, 4, 4); px(g, '#3f8f4a', 38, 34, 4, 6); }),
  panneau: toile(26, 34, g => { px(g, '#777', 12, 12, 2, 22); px(g, '#1f3c88', 0, 0, 26, 13); px(g, '#fff', 1, 1, 24, 1); px(g, '#fff', 1, 11, 24, 1); px(g, '#fff', 3, 5, 20, 3); }),
  lampadaire: toile(14, 56, g => { px(g, '#555', 6, 8, 2, 48); px(g, '#555', 6, 6, 6, 2); px(g, '#ffe9a0', 9, 8, 4, 3); }),
  bateau: toile(48, 36, g => { px(g, '#ddd', 22, 0, 2, 26); px(g, '#f4f1ea', 10, 4, 12, 20); px(g, '#fff', 25, 6, 9, 16); px(g, '#f4f1ea', 4, 26, 40, 6); px(g, '#1f3c88', 6, 30, 36, 3); px(g, '#d7263d', 4, 26, 40, 1); }),
  rocher: toile(36, 22, g => { px(g, '#8a8070', 4, 8, 28, 14); px(g, '#a39a88', 8, 4, 18, 8); px(g, '#6e665a', 4, 18, 28, 4); }),
  dune: toile(64, 22, g => { for(let x = 0; x < 64; x++){ const h = Math.round(Math.sin(x / 64 * Math.PI) * 20); px(g, x < 32 ? '#f0c878' : '#d9a85a', x, 22 - h, 1, h); } }),
  cactus: toile(26, 34, g => { px(g, '#3f8f4a', 9, 10, 8, 24); px(g, '#3f8f4a', 2, 4, 8, 10); px(g, '#3f8f4a', 16, 0, 8, 12); px(g, '#d7263d', 4, 2, 2, 2); px(g, '#d7263d', 19, 0, 2, 2); px(g, '#2f6f3a', 9, 30, 8, 4); }),
  menzel: toile(50, 36, g => { px(g, '#f4f1ea', 2, 12, 46, 24); px(g, '#f4f1ea', 14, 4, 22, 8); px(g, '#e8e2d4', 18, 1, 14, 4); px(g, '#7a4a2a', 21, 24, 8, 12); px(g, '#ffd27a', 7, 18, 5, 5); px(g, '#ffd27a', 38, 18, 5, 5); }),
  olivier: toile(40, 40, g => { px(g, '#6b5040', 18, 22, 4, 18); for(let i = 0; i < 70; i++){ const a = i * 2.4, r = (i % 9) * 1.6; px(g, i % 2 ? '#7f9a6a' : '#94ad7e', 20 + Math.round(Math.cos(a) * r * 1.2) - 1, 14 + Math.round(Math.sin(a) * r * .8), 3, 3); } }),
  borne: toile(10, 14, g => { px(g, '#f4f1ea', 1, 2, 8, 12); px(g, '#d7263d', 1, 0, 8, 3); }),
  chevronD: toile(26, 20, g => { px(g, '#d7263d', 0, 0, 26, 20); px(g, '#fff', 1, 1, 24, 18); for(let i = 0; i < 7; i++){ px(g, '#d7263d', 7 + i, 4 + i, 3, 1); px(g, '#d7263d', 7 + i, 16 - i, 3, 1); px(g, '#d7263d', 14 + i, 4 + i, 3, 1); px(g, '#d7263d', 14 + i, 16 - i, 3, 1); } }),
  chevronG: null,
  huile: toile(36, 10, g => { px(g, '#0b0b0f', 4, 2, 28, 7); px(g, '#0b0b0f', 1, 4, 34, 3); px(g, '#4a3a7a', 10, 3, 8, 1); px(g, '#2f6f8a', 20, 5, 6, 1); }),
  flaque: toile(36, 10, g => { px(g, '#3a78a8', 4, 2, 28, 7); px(g, '#3a78a8', 1, 4, 34, 3); px(g, '#bde4ff', 10, 3, 10, 1); }),
  sable: toile(44, 10, g => { for(let i = 0; i < 60; i++) px(g, i % 2 ? '#e9c98d' : '#d9b06a', (i * 13) % 42, (i * 7) % 9, 3, 2); }),
  cone: toile(12, 16, g => { px(g, '#ff7a1a', 4, 0, 4, 14); px(g, '#ff7a1a', 2, 6, 8, 8); px(g, '#fff', 3, 5, 6, 2); px(g, '#fff', 2, 10, 8, 2); px(g, '#333', 0, 14, 12, 2); }),
  pierre: toile(18, 12, g => { px(g, '#7a7468', 2, 3, 14, 9); px(g, '#9a9282', 4, 1, 9, 4); }),
  chameau: toile(48, 40, g => { const c = '#c28a4a'; px(g, c, 10, 14, 26, 12); px(g, c, 16, 8, 10, 6); px(g, c, 34, 6, 5, 14); px(g, c, 36, 2, 9, 6); px(g, '#222', 42, 3, 2, 2);
    [12, 18, 28, 33].forEach(x => px(g, '#a8763e', x, 26, 3, 14)); px(g, '#d7263d', 14, 12, 18, 3); }),
  neon: null
};
// le chevron vers la gauche : le même, retourné
SP.chevronG = toile(26, 20, g => { g.translate(26, 0); g.scale(-1, 1); g.drawImage(SP.chevronD, 0, 0); });
const COULEURS = { rouge:['#e3262f', '#9a1219'], bleu:['#2f6fe8', '#173f96'], jaune:['#ffd23f', '#b8901a'], vert:['#2fa84a', '#1a6a2c'], blanc:['#f2f2f2', '#a8a8a8'], violet:['#8a4fd8', '#55288f'], orange:['#ff8c1a', '#b35a08'] };
const VOIT = Object.fromEntries(Object.entries(COULEURS).map(([k, [a, b]]) => [k, voiture(a, b)]));
const MAVOIT = voiture('#e3262f', '#9a1219', '#2a3550', true);
// la taille des dessins dans le monde (largeur en unités ; la hauteur suit le dessin)
const TW = { palmier:1600, maison:2400, panneau:1000, lampadaire:600, bateau:2400, rocher:1600, dune:3600, cactus:1000, menzel:2600, olivier:1800, borne:300, chevronD:900, chevronG:900, huile:1300, flaque:1300, sable:1500, cone:380, pierre:650, chameau:2000, voiture:420 };

/* ---------- les couleurs des circuits ---------- */
const COUL = {
  soir:{ herbe:['#3f8a3a', '#357a32'], route:['#5a5560', '#55505b'], bord:['#d7263d', '#f4f1ea'], ligne:'#f4f1ea', ciel:'#ff9a5a', brume:'#ff9a5a' },
  midi:{ herbe:['#e8c27a', '#dcb46a'], route:['#8a7a66', '#827260'], bord:['#d7263d', '#f4f1ea'], ligne:'#f4f1ea', ciel:'#5fb0ff', brume:'#f2d9a0' },
  nuit:{ herbe:['#1c3a2a', '#183424'], route:['#2c2a36', '#282632'], bord:['#7a1a2a', '#b8b8c8'], ligne:'#c8c8d8', ciel:'#0b1030', brume:'#0b1030' } };

/* ---------- les sons (Web Audio, après le premier appui) ---------- */
let AC = null, moteur = null, sonOn = store.get('karhba-son', true);
function audio(){ if(!AC){ try{ AC = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){} } if(AC && AC.state === 'suspended') AC.resume(); return AC; }
function bip(f, d = .12, type = 'square', vol = .12){ if(!sonOn || !audio()) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02); }
function bruit(d = .3, vol = .15, freq = 700){ if(!sonOn || !audio()) return; const b = AC.createBuffer(1, AC.sampleRate * d, AC.sampleRate), a = b.getChannelData(0); for(let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length);
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(AC.destination); s.start(); }
function moteurDemarre(){ if(!sonOn || !audio() || moteur) return; const o = AC.createOscillator(), o2 = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = .05;
  o.connect(f); o2.connect(f); f.connect(g).connect(AC.destination); o.start(); o2.start(); moteur = { o, o2, g, f }; }
function moteurStop(){ if(moteur){ try{ moteur.o.stop(); moteur.o2.stop(); }catch(e){} moteur = null; } }
function moteurVit(v, turbo){ if(!moteur) return; const t = AC.currentTime, f = 55 + v * 170 + (turbo ? 40 : 0); moteur.o.frequency.setTargetAtTime(f, t, .05); moteur.o2.frequency.setTargetAtTime(f * .5, t, .05); moteur.g.gain.setTargetAtTime(.035 + v * .04, t, .1); }
function setSon(on){ sonOn = on; store.set('karhba-son', on); if(!on) moteurStop(); $('oSon').textContent = on ? '🔊 Son' : '🔇 Son coupé'; $('oSon').classList.toggle('on', on); $('bSon').textContent = on ? '🔊' : '🔇'; }

/* ---------- les voix : commentaire en arabe par défaut, ou en français ---------- */
let langue = store.get('karhba-langue', 'ar'), dernierDit = 0;
function dit(fr, ar, prio){ const now = performance.now(); if(!prio && now - dernierDit < 2200) return; dernierDit = now;
  if(window.FamilleVoix && !FamilleVoix.on()) return; try{ const u = new SpeechSynthesisUtterance(langue === 'ar' ? ar : fr); u.lang = langue === 'ar' ? 'ar-SA' : 'fr-FR'; u.rate = 1.05; speechSynthesis.cancel(); speechSynthesis.speak(u); }catch(e){} }

/* ---------- le joueur et sa sauvegarde ---------- */
let joueur = null, sv = null;
const cle = () => 'karhba:' + joueur;
const neuf = () => ({ t:0, best:{}, auto:true });
async function setJoueur(n){ joueur = n; sv = Object.assign(neuf(), store.get(cle(), {}));
  if(window.Famille && Famille.track){ Famille.track('karhba', n, [cle()]); try{ const r = await Famille.load('karhba', n), d = r && r[cle()]; if(d && joueur === n && (d.t || 0) > (sv.t || 0)){ sv = Object.assign(neuf(), d); store.set(cle(), sv); } }catch(e){} }
  $('qui').innerHTML = `<img src="${AV}${n.toLowerCase()}.webp" alt="" onerror="this.remove()">${n}`; $('oAuto').classList.toggle('on', sv.auto !== false); menu(); }
function sauve(){ sv.t = Date.now(); store.set(cle(), sv); }
async function choisit(){ if(!window.Famille) { await setJoueur('Invité'); return; }
  const n = await Famille.choosePlayer({ title:'Qui conduit ?', cancel:!!joueur, extra:[{ name:'Anis', color:'#0f766e', emoji:'🧔' }, { name:'Imen', color:'#b4235a', emoji:'👩' }], avatar:k => `<img src="${AV}${k.name.toLowerCase()}.webp" alt="">` });
  if(n) await setJoueur(n); }

/* ---------- le menu ---------- */
let choix = 0;
const ouvert = i => i === 0 || !!(sv && sv.best[CIRCUITS[i - 1].id]);
function menu(){ ecran('menu');
  $('circuits').innerHTML = CIRCUITS.map((c, i) => { const b = sv && sv.best[c.id], ok = ouvert(i);
    return `<button class="circ ${i === choix ? 'on' : ''} ${ok ? '' : 'lock'}" data-c="${i}"><img src="${IMG}fond_${c.id}.webp" alt=""><div><b>${c.ic} ${c.n}</b><small>${c.d}</small><span class="et">${ok ? '★'.repeat(b ? b.etoiles : 0) + '☆'.repeat(3 - (b ? b.etoiles : 0)) : '🔒 finis le circuit d\'avant'}</span>${b && b.temps ? `<small>Ton record : ${temps(b.temps)}</small>` : ''}</div></button>`; }).join('');
  $('oLang').textContent = langue === 'ar' ? '🗣️ العربية' : '🗣️ Français'; }
$('circuits').onclick = e => { const b = e.target.closest('[data-c]'); if(!b) return; audio(); const i = +b.dataset.c; if(!ouvert(i)){ bip(160, .2); return; } choix = i; bip(660, .06); menu(); };
$('qui').onclick = () => choisit();
$('oAuto').onclick = () => { sv.auto = !(sv.auto !== false); sauve(); $('oAuto').classList.toggle('on', sv.auto); $('oAuto').textContent = sv.auto ? '⚡ La voiture accélère toute seule' : '⬆ J\'accélère moi-même'; };
$('oLang').onclick = () => { langue = langue === 'ar' ? 'fr' : 'ar'; store.set('karhba-langue', langue); menu(); dit('Le commentaire sera en français', 'سَيَكُونُ التَّعْلِيقُ بِالعَرَبِيَّة', true); };
$('oSon').onclick = () => { audio(); setSon(!sonOn); };
$('go').onclick = () => depart();
function ecran(id){ document.querySelectorAll('.ecran').forEach(e => e.classList.toggle('on', e.id === id)); const jeu = !id; $('hud').classList.toggle('on', jeu); ['coinG', 'coinD', 'ctlG', 'ctlD'].forEach(k => $(k).hidden = !jeu); }
const temps = t => { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); };

/* ---------- la course ---------- */
let C = null, pause = false, cam = { off:0, ciel:0 }, msgT = 0;
const K = { gauche:false, droite:false, accel:false, frein:false, turbo:false };
async function depart(){ audio(); if(!joueur){ await choisit(); if(!joueur) return; }
  const c = CIRCUITS[choix]; C = course(c, { nom:joueur, auto:sv.auto !== false }); pause = false; cam = { off:0, ciel:0 }; C.dits = {};
  $('bA').hidden = sv.auto !== false; ecran(null); moteurDemarre(); fond = img(IMG + 'fond_' + c.id + '.webp'); }
let fond = null; const IM = {}; function img(s){ if(!IM[s]){ const i = new Image(); i.src = s; IM[s] = i; } return IM[s]; }
function message(t, d = 1.2){ const m = $('msg'); m.textContent = t; m.classList.add('on'); msgT = d; }
function quitte(){ C = null; pause = false; $('pause').classList.remove('on'); moteurStop(); menu(); }
function togglePause(){ if(!C || C.fin) return; pause = !pause; $('pause').classList.toggle('on', pause); if(pause) moteurStop(); else moteurDemarre(); }
$('bPause').onclick = togglePause; $('pRep').onclick = togglePause; $('pQuit').onclick = quitte;
$('bSon').onclick = () => { audio(); setSon(!sonOn); if(sonOn && C) moteurDemarre(); };

function evenements(){ const E = C.evts, c = C.c;
  for(const e of E){
    if(e === 'turbo'){ bruit(.6, .2, 1600); message('TURBO !', .9); dit('Turbo !', 'تُورْبُو!'); }
    else if(e === 'herbe'){ bruit(.25, .12, 300); if(!C.dits.herbe){ C.dits.herbe = 1; dit('Reviens sur la route !', 'اِرْجِعْ إِلَى الطَّرِيق!'); } }
    else if(e === 'huile'){ bruit(.7, .18, 2200); message('HUILE !', 1); dit('Attention, de l\'huile !', 'اِنْتَبِهْ، زَيْت!'); }
    else if(e === 'flaque'){ bruit(.4, .16, 900); message('SPLASH !', .8); }
    else if(e === 'sable'){ bruit(.4, .14, 500); }
    else if(e === 'cone' || e === 'choc'){ bip(90, .25, 'sawtooth', .2); message('BOUM !', .7); }
    else if(e === 'accrochage'){ bip(120, .18, 'sawtooth', .15); }
    else if(e === 'chameau'){ message('🐪 !', 1.4); dit('Un chameau traverse la route !', 'جَمَلٌ يَعْبُرُ الطَّرِيق!', true); }
    else if(e === 'tour'){ bip(880, .15); message('TOUR ' + tourDe(C, C.moi.d) + '/' + C.tours, 1.4); dit('Deuxième tour', 'الدَّوْرَةُ الثَّانِيَة', true); }
    else if(e === 'dernier'){ bip(880, .15); bip(1320, .25); message('DERNIER TOUR !', 1.6); dit('Dernier tour !', 'الدَّوْرَةُ الأَخِيرَة!', true); }
    else if(e === 'arrivee'){ const r = C.moi.rang; bip(1046, .3, 'square', .15); setTimeout(() => bip(1318, .4), 160); message(r === 1 ? 'VICTOIRE !' : r + (r === 1 ? 'ER' : 'E') + ' !', 3);
      dit(r === 1 ? 'Victoire ! Tu es premier !' : `Arrivée ! Tu es ${r}e.`, r === 1 ? 'اِنْتِصَار! أَنْتَ الأَوَّل!' : 'وُصُول! أَحْسَنْت!', true); }
  }
}
// le décompte
let dernierChiffre = 4;
function decompte(){ const n = Math.ceil(-C.t); if(C.t < 0 && n !== dernierChiffre && n <= 3){ dernierChiffre = n; bip(440, .15); message(String(n), .8); if(n === 3) dit('Trois, deux, un… partez !', 'ثَلَاثَة، اِثْنَان، وَاحِد… اِنْطَلِق!', true); }
  if(C.t >= 0 && dernierChiffre !== 0){ dernierChiffre = 0; bip(880, .35); message('GO !', .9); } }

/* ---------- le dessin de la route (pseudo-3D par bandes) ---------- */
const CAMH = 1000, PROF = 1 / Math.tan(50 * Math.PI / 180), DIST = 180, PZ = CAMH * PROF;
function projete(p, camX, camY, camZ){ const cx = p.wx - camX, cy = p.wy - camY, cz = p.wz - camZ; p.sc = PROF / cz; p.sx = Math.round(W / 2 + p.sc * cx * W / 2); p.sy = Math.round(H / 2 - p.sc * cy * H / 2); p.sw = Math.round(p.sc * LARGEUR * W / 2); p.cz = cz; }
function poly(c, x1, y1, x2, y2, x3, y3, x4, y4){ ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.closePath(); ctx.fill(); }
function dessine(){
  const c = C.c, R = C.R, S = R.S, N = S.length, P = COUL[c.heure], M = C.moi;
  const pos = (((M.d - PZ) % R.L) + R.L) % R.L, base = Math.floor(pos / SEG) % N, bp = (pos % SEG) / SEG;
  const ps = segDe(R, M.d), pp = ((M.d % SEG) + SEG) % SEG / SEG, py = ps.y1 + (ps.y2 - ps.y1) * pp;
  // le ciel et le décor du fond : il glisse dans les virages (plus lentement que la route : la profondeur)
  ctx.fillStyle = P.ciel; ctx.fillRect(0, 0, W, H);
  if(fond && fond.complete && fond.naturalWidth){ const fh = H * .62, fw = fh * fond.naturalWidth / fond.naturalHeight, o = ((cam.ciel % fw) + fw) % fw, y = H * .5 - fh * .78 + Math.min(6, py / 900);
    for(let x = -o; x < W; x += fw) ctx.drawImage(fond, Math.round(x), Math.round(y), Math.ceil(fw), Math.ceil(fh)); }
  let x = 0, dx = -(S[base].curve * bp), maxy = H; const camY = py + CAMH, camX = M.x * LARGEUR;
  const vus = [];
  for(let n = 0; n < DIST; n++){ const i = (base + n) % N, s = S[i], boucle = i < base, z0 = boucle ? R.L : 0;
    const p1 = { wx:x, wy:s.y1, wz:i * SEG + z0 }, p2 = { wx:x + dx, wy:s.y2, wz:(i + 1) * SEG + z0 };
    projete(p1, camX, camY, pos); projete(p2, camX, camY, pos); x += dx; dx += s.curve;
    s.p1 = p1; s.p2 = p2; s.clip = maxy; s.n = n;
    if(p1.cz <= PROF || p2.sy >= p1.sy || p2.sy >= maxy) { continue; }
    vus.push(s);
    const alt = Math.floor(i / 3) % 2, brume = Math.min(1, n / DIST);
    ctx.fillStyle = s.tunnel ? '#140818' : P.herbe[alt]; ctx.fillRect(0, p2.sy, W, p1.sy - p2.sy);
    const r1 = p1.sw / 6, r2 = p2.sw / 6;
    poly(s.tunnel ? (alt ? '#ff3d7f' : '#3ff2ff') : P.bord[alt], p1.sx - p1.sw - r1, p1.sy, p1.sx - p1.sw, p1.sy, p2.sx - p2.sw, p2.sy, p2.sx - p2.sw - r2, p2.sy);
    poly(s.tunnel ? (alt ? '#ff3d7f' : '#3ff2ff') : P.bord[alt], p1.sx + p1.sw + r1, p1.sy, p1.sx + p1.sw, p1.sy, p2.sx + p2.sw, p2.sy, p2.sx + p2.sw + r2, p2.sy);
    poly(s.tunnel ? (alt ? '#3a3440' : '#36303c') : P.route[alt], p1.sx - p1.sw, p1.sy, p1.sx + p1.sw, p1.sy, p2.sx + p2.sw, p2.sy, p2.sx - p2.sw, p2.sy);
    if(s.depart){ for(let k = 0; k < 8; k++){ const a = -1 + k / 4, b = a + .25; poly(k % 2 ? '#fff' : '#111', p1.sx + p1.sw * a, p1.sy, p1.sx + p1.sw * b, p1.sy, p2.sx + p2.sw * b, p2.sy, p2.sx + p2.sw * a, p2.sy); } }
    else if(alt){ const l1 = p1.sw / 40, l2 = p2.sw / 40; [-1 / 3, 1 / 3].forEach(f => poly(P.ligne, p1.sx + p1.sw * f - l1, p1.sy, p1.sx + p1.sw * f + l1, p1.sy, p2.sx + p2.sw * f + l2, p2.sy, p2.sx + p2.sw * f - l2, p2.sy)); }
    if(brume > .5 && !s.tunnel){ ctx.globalAlpha = (brume - .5) * 1.4; ctx.fillStyle = P.brume; ctx.fillRect(0, p2.sy, W, p1.sy - p2.sy); ctx.globalAlpha = 1; }
    maxy = p1.sy;
  }
  // de loin vers près : les murs du tunnel, le décor, les obstacles, les autres voitures
  const voitures = C.rivaux.map(r => ({ r, i:Math.floor((((r.d % R.L) + R.L) % R.L) / SEG) % N }));
  for(let k = vus.length - 1; k >= 0; k--){ const s = vus[k], p1 = s.p1, p2 = s.p2, clip = s.clip;
    if(s.tunnel){ const h1 = p1.sw * 1.15, h2 = p2.sw * 1.15, e1 = p1.sw * 1.35, e2 = p2.sw * 1.35, alt = Math.floor(s.i / 3) % 2;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, clip); ctx.clip();
      poly(alt ? '#2a1238' : '#241030', p1.sx - e1, p1.sy, p2.sx - e2, p2.sy, p2.sx - e2, p2.sy - h2, p1.sx - e1, p1.sy - h1);
      poly(alt ? '#2a1238' : '#241030', p1.sx + e1, p1.sy, p2.sx + e2, p2.sy, p2.sx + e2, p2.sy - h2, p1.sx + e1, p1.sy - h1);
      poly('#1a0a24', p1.sx - e1, p1.sy - h1, p2.sx - e2, p2.sy - h2, p2.sx + e2, p2.sy - h2, p1.sx + e1, p1.sy - h1);
      if(s.i % 6 === 0){ ctx.fillStyle = s.i % 12 ? '#ff3d7f' : '#3ff2ff'; ctx.fillRect(p1.sx - e1 * .6, p1.sy - h1 - 1, e1 * 1.2, Math.max(1, p1.sw / 60)); }
      ctx.restore(); }
    s.sprites.forEach(sp => sprite(SP[sp.k], TW[sp.k], p1, sp.x, clip));
    s.obs.forEach(ob => sprite(SP[ob.k], TW[ob.k] * (ob.w / .3), p1, ob.x, clip, true));
    if(s.chameau && C.moi.chameauVu){ const t = (C.t - (C.camT || (C.camT = C.t))); sprite(SP.chameau, TW.chameau, p1, -2.2 + t * .9, clip); }
    voitures.filter(v => v.i === s.i).forEach(v => { const f = ((((v.r.d % R.L) + R.L) % R.L) % SEG) / SEG, pt = { sx:p1.sx + (p2.sx - p1.sx) * f, sy:p1.sy + (p2.sy - p1.sy) * f, sw:p1.sw + (p2.sw - p1.sw) * f, sc:p1.sc + (p2.sc - p1.sc) * f };
      sprite(VOIT[v.r.coul], TW.voiture, pt, v.r.x, clip); });
  }
  // ma voiture, en bas au milieu ; elle penche quand on tourne, glisse sur l'huile, crache des flammes bleues au turbo
  const tourne = (K.gauche ? -1 : 0) + (K.droite ? 1 : 0), saute = M.v > 200 ? Math.round(Math.sin(C.t * 30) * (Math.abs(M.x) > 1 ? 1.5 : .5)) : 0;
  const cw = 64, ch = cw * MAVOIT.height / MAVOIT.width, cx = W / 2 - cw / 2, cy = H - ch - 6 + saute;
  ctx.save(); ctx.translate(W / 2, cy + ch); ctx.rotate((M.glisse > 0 ? Math.sin(C.t * 18) * .18 : tourne * .05)); ctx.drawImage(MAVOIT, -cw / 2, -ch, cw, ch); ctx.restore();
  if(M.turboT > 0){ for(let k = 0; k < 6; k++){ ctx.fillStyle = k % 2 ? '#3ff2ff' : '#2f6fe8'; const fx = W / 2 + (k < 3 ? -6 : 4) + Math.random() * 2, fl = 4 + Math.random() * 6; ctx.fillRect(Math.round(fx), Math.round(cy + ch - 2), 2, Math.round(fl)); } }
  if(Math.abs(M.x) > 1 && M.v > 300){ ctx.fillStyle = c.heure === 'midi' ? 'rgba(230,200,140,.8)' : 'rgba(120,90,60,.7)'; for(let k = 0; k < 5; k++) ctx.fillRect(Math.round(cx + Math.random() * cw), Math.round(cy + ch - Math.random() * 6), 2, 2); }
  if(c.heure === 'nuit'){ const g = ctx.createRadialGradient(W / 2, H * .62, 10, W / 2, H * .62, 120); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,20,.45)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
}
function sprite(im, tw, p, xr, clip, plat){ if(!im) return; const w = tw * p.sc * W / 2, h = w * im.height / im.width; if(w < .5) return;
  const x = p.sx + p.sc * xr * LARGEUR * W / 2 - w / 2, y = p.sy - h; if(y >= clip) return; const vis = Math.min(h, clip - y);
  ctx.drawImage(im, 0, 0, im.width, im.height * vis / h, Math.round(x), Math.round(y), Math.round(w), Math.round(vis)); }

/* ---------- la boucle ---------- */
let last = performance.now();
function boucle(t){ requestAnimationFrame(boucle); const dt = Math.min(.05, (t - last) / 1000); last = t;
  if(!C){ ctx.fillStyle = '#1a0b2e'; ctx.fillRect(0, 0, W, H); return; }
  if(!pause){ const k = Object.assign({}, K); pas(C, dt, k); decompte(); evenements();
    const s = segDe(C.R, C.moi.d), v = C.moi.v / VMAX; cam.ciel += s.curve * v * dt * 18;
    moteurVit(v, C.moi.turboT > 0); if(C.fin && !C.finFaite){ C.finFaite = true; setTimeout(arrivee, 600); } }
  if(msgT > 0){ msgT -= dt; if(msgT <= 0) $('msg').classList.remove('on'); }
  dessine(); hud(); }
requestAnimationFrame(boucle);
let hudC = {};
function hud(){ const M = C.moi, set = (k, v, f) => { if(hudC[k] !== v){ hudC[k] = v; f(v); } };
  set('t', tourDe(C, Math.max(0, M.d)), v => $('hTour').innerHTML = `${v}/${C.tours}<small>TOUR</small>`);
  set('r', rang(C), v => $('hRang').innerHTML = `${v}/6<small>RANG</small>`);
  set('c', Math.floor(Math.max(0, M.fini || C.t) * 10), v => $('hTemps').innerHTML = `${temps(v / 10)}<small>CHRONO</small>`);
  set('b', M.turbo + (M.turboT > 0 ? 'x' : ''), () => { $('hTurbo').innerHTML = `${'🔥'.repeat(M.turbo) || '–'}<small>TURBO</small>`; $('bT').classList.toggle('vide', !M.turbo); });
  set('v', KMH(M.v), v => $('vit').innerHTML = `${v}<small>KM/H</small>`); }

/* ---------- l'arrivée : le podium, les étoiles, le record ---------- */
function arrivee(){ moteurStop(); const M = C.moi, c = C.c, r = M.rang || rang(C), et = etoiles(r);
  const b = sv.best[c.id] || {}; sv.best[c.id] = { etoiles:Math.max(b.etoiles || 0, et), temps:b.temps ? Math.min(b.temps, M.fini) : M.fini }; sauve();
  const total = Object.values(sv.best).reduce((a, x) => a + (x.etoiles || 0), 0); if(window.Famille) try{ Famille.score('karhba', 'etoiles', total, joueur); }catch(e){}
  const L = [{ n:joueur, d:M.d, fini:M.fini, moi:true, coul:'rouge' }, ...C.rivaux.map(x => ({ n:x.n, d:x.d, fini:x.fini, coul:x.coul }))]
    .sort((a, b) => (a.fini != null) !== (b.fini != null) ? (a.fini != null ? -1 : 1) : a.fini != null ? a.fini - b.fini : b.d - a.d);
  $('fTitre').textContent = r === 1 ? 'VICTOIRE !' : 'ARRIVÉE !'; $('fSous').textContent = `${c.ic} ${c.n} · ${r}${r === 1 ? 'er' : 'e'} sur 6 · ${temps(M.fini)}`;
  $('fEt').textContent = '★'.repeat(et) + '☆'.repeat(3 - et);
  $('fPodium').innerHTML = L.map((x, i) => `<div class="ligne ${x.moi ? 'moi' : ''}"><span class="r">${i + 1}</span><span class="car" style="background:${COULEURS[x.coul][0]}"></span>${x.moi ? `<img src="${AV}${String(joueur).toLowerCase()}.webp" alt="" onerror="this.remove()">` : ''}<span>${x.n}${x.moi ? ' (toi)' : ''}</span><span>${x.fini != null ? temps(x.fini) : '…'}</span></div>`).join('')
    + (choix < CIRCUITS.length - 1 && !ouvert(choix + 1) ? '' : choix < CIRCUITS.length - 1 ? `<p style="margin:10px 0 0;font-weight:800">🔓 Le circuit suivant est ouvert : ${CIRCUITS[choix + 1].ic} ${CIRCUITS[choix + 1].n}</p>` : '');
  ecran('fin'); }
$('fRe').onclick = () => depart(); $('fAutre').onclick = () => { C = null; if(choix < CIRCUITS.length - 1 && ouvert(choix + 1)) choix++; menu(); };

/* ---------- les commandes : clavier, et gros boutons pour les doigts ---------- */
const TOUCHES = { ArrowLeft:'gauche', ArrowRight:'droite', ArrowUp:'accel', ArrowDown:'frein', ' ':'turbo' };
addEventListener('keydown', e => { audio();
  if(e.key === 'Enter'){ e.preventDefault(); if($('menu').classList.contains('on')) depart(); else if($('fin').classList.contains('on')) depart(); return; }
  if(e.key === 'p' || e.key === 'P'){ togglePause(); return; }
  if(e.key === 'm' || e.key === 'M'){ setSon(!sonOn); if(sonOn && C && !pause) moteurDemarre(); return; }
  const k = TOUCHES[e.key]; if(k){ e.preventDefault(); K[k] = true; } });
addEventListener('keyup', e => { const k = TOUCHES[e.key]; if(k) K[k] = false; });
function tient(id, k){ const b = $(id); const dn = e => { e.preventDefault(); audio(); K[k] = true; b.classList.add('dn'); try{ b.setPointerCapture(e.pointerId); }catch(_){} }, up = () => { K[k] = false; b.classList.remove('dn'); };
  b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up); }
tient('bG', 'gauche'); tient('bD', 'droite'); tient('bF', 'frein'); tient('bA', 'accel'); tient('bT', 'turbo');
addEventListener('blur', () => { Object.keys(K).forEach(k => K[k] = false); if(C && !C.fin && !pause) togglePause(); });
document.addEventListener('visibilitychange', () => { if(document.hidden && C && !C.fin && !pause) togglePause(); });

/* ---------- au démarrage ---------- */
setSon(sonOn);
window.__karhba = { get C(){ return C; }, depart, K, get sv(){ return sv; }, setChoix:i => { choix = i; }, arrivee };
(async () => { const n = window.Famille ? Famille.player() : null; if(n) await setJoueur(n); else menu(); })();
