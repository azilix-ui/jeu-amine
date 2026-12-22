/* Karhba — le dessin (route pseudo-3D en 960 × 540), la carte et la route qui arrive, les commandes, les sons, les voix, la sauvegarde.
   Les règles sont dans regles.js, les 25 mondes dans circuits.js, les images dans img/ (ComfyUI). */
import { CIRCUITS, course, pas, rang, tourDe, segDe, construit, prochainVirage, SEG, LARGEUR, VMAX, KMH, etoiles } from './regles.js';

const $ = id => document.getElementById(id);
const IMG = new URL('./img/', import.meta.url).href, AV = new URL('../avatars/', import.meta.url).href;
const cv = $('cv'), ctx = cv.getContext('2d'), W = 960, H = 540;
const store = { get(k, d){ try{ const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); }catch(e){ return d; } }, set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} } };

/* ---------- la mise en page : la scène garde le format 16/9, le tableau de bord prend la place à côté (ou dessous, tablette debout) ---------- */
const CV2 = {};
function taille(){ const w = innerWidth, h = innerHeight, g = 8, put = (id, x, y, a, b) => { const e = $(id).style; e.left = x + 'px'; e.top = y + 'px'; if(a) e.width = a + 'px'; if(b) e.height = b + 'px'; };
  const cb = Math.max(70, Math.min(112, Math.min(w, h) * .15)); $('course').style.setProperty('--cb', cb + 'px'); const nD = $('bA').hidden ? 2 : 3, lD = nD * cb + (nD - 1) * 12;
  if(w > h * 1.05){ const t = Math.max(168, Math.min(340, w * .235)), sw = Math.min(w - t - 3 * g, (h - 2 * g) * 16 / 9), sh = sw * 9 / 16, x0 = Math.max(g, (w - sw - t - g) / 2), reste = h - sh - 2 * g;
    put('scene', x0, g, sw, sh); put('tableau', x0 + sw + g, g, t, h - 2 * g); $('tableau').classList.remove('large');
    const y = reste > cb + 10 ? g + sh + Math.min(26, (reste - cb) / 2) : h - cb - g - 4; put('ctlG', x0 + 8, y); put('ctlD', x0 + sw - lD - 8, y); }
  else { const sw = w - 2 * g, sh = sw * 9 / 16, bas = cb + 22, th = Math.min(480, h - sh - bas - 3 * g); put('scene', g, g, sw, sh); put('tableau', g, sh + 2 * g, sw, Math.max(150, th)); $('tableau').classList.add('large'); const y = Math.min(h - cb - 12, sh + Math.max(150, th) + 3 * g + 12); put('ctlG', 12, y); put('ctlD', w - lD - 12, y); }
  for(const id of ['carte', 'devant']){ const c = $(id), r = c.parentElement.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); if(!r.width) continue; c.width = Math.round(r.width * k); c.height = Math.round(r.height * k); CV2[id] = { g:c.getContext('2d'), w:r.width, h:r.height, k }; }
  fondCarte = null; }
addEventListener('resize', () => taille());

/* ---------- les dessins : images détourées (ComfyUI), et panneaux de virage faits ici ---------- */
const H3 = { palmier:3400, maison:2700, menzel:2000, olivier:2300, cactus:1400, rocher:1300, bateau:2500, lampadaire:3000, colonne:2700, jarre:1400, oranger:2100, sapin:3000, pin:3000, ksar:2900, porte:2500, tente:1900, parasol:1800, rempart:3100, flamant:1200, chameau:1900, lanterne:2300, cone:430, pierre:330, chevronD:950, chevronG:950, voiture:300 };   // la hauteur dans le monde
const SP = {}, VOIT = {}, COULEURS = { rouge:['#e3262f'], bleu:['#2f6fe8'], jaune:['#ffd23f'], vert:['#2fa84a'], blanc:['#f2f2f2'], violet:['#8a4fd8'] };
const image = n => { const i = new Image(); i.src = IMG + 's_' + n + '.webp'; return i; };
Object.keys(H3).filter(k => !/chevron|voiture/.test(k)).forEach(k => SP[k] = image(k));
['bleu', 'jaune', 'vert', 'blanc', 'violet'].forEach(k => VOIT[k] = image(k)); const MAVOIT = image('moi');
function chevron(sg){ const c = document.createElement('canvas'); c.width = 150; c.height = 130; const g = c.getContext('2d'); g.fillStyle = '#3a3a44'; g.fillRect(34, 80, 8, 50); g.fillRect(108, 80, 8, 50); g.fillStyle = '#fff'; g.fillRect(0, 0, 150, 92); g.fillStyle = '#d7263d'; g.fillRect(5, 5, 140, 82); g.fillStyle = '#fff'; if(sg < 0){ g.translate(150, 0); g.scale(-1, 1); }
  for(const x of [28, 78]){ g.beginPath(); g.moveTo(x, 16); g.lineTo(x + 18, 16); g.lineTo(x + 44, 46); g.lineTo(x + 18, 76); g.lineTo(x, 76); g.lineTo(x + 26, 46); g.fill(); } return c; }
SP.chevronD = chevron(1); SP.chevronG = chevron(-1);
const ratio = im => (im.naturalWidth || im.width || 0) / (im.naturalHeight || im.height || 1);

/* ---------- les couleurs selon l'heure et le lieu ---------- */
const COUL = {
  jour:{ herbe:['#5db04a', '#54a342'], route:['#6b6a72', '#66656d'], bord:['#e3262f', '#ffffff'], ligne:'#ffffff', ciel:'#5fc4ff', brume:'#bfe6f5' },
  soir:{ herbe:['#b8823f', '#ad7838'], route:['#5f5868', '#5a5363'], bord:['#e3262f', '#fff1dc'], ligne:'#fff1dc', ciel:'#f59a6a', brume:'#e8a070' },
  midi:{ herbe:['#e2ab55', '#d8a04b'], route:['#8a7a66', '#84745f'], bord:['#d7263d', '#fff6e0'], ligne:'#fff6e0', ciel:'#3f7fe0', brume:'#ecc27c' },
  nuit:{ herbe:['#1f3f42', '#1b383b'], route:['#34323f', '#302e3a'], bord:['#b02a4a', '#dcdcf0'], ligne:'#dcdcf0', ciel:'#0b1030', brume:'#141c44' },
  sel:{ herbe:['#f6e4e6', '#f0dadd'], route:['#8f8890', '#89828a'], bord:['#e3262f', '#ffffff'], ligne:'#ffffff', ciel:'#cfe0ff', brume:'#fbeaec' },
  neige:{ herbe:['#f1f6fb', '#e4ecf4'], route:['#78808c', '#727a86'], bord:['#d7263d', '#ffffff'], ligne:'#ffffff', ciel:'#dfeaf2', brume:'#eef4f8' } };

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
const neuf = () => ({ t:0, v:2, best:{}, auto:true });
/** relit une sauvegarde : l'objet vide revient de PHP en liste ; les 3 circuits du 22/12 gardent leurs étoiles (mais pas leur temps : les pistes ont changé) */
function propre(d){ const s = Object.assign(neuf(), d); if(!s.best || Array.isArray(s.best)) s.best = {}; if(d && !d.v) for(const k in s.best) s.best[k] = { etoiles:s.best[k].etoiles || 0 }; s.v = 2; return s; }
/** une autre tablette : on garde le meilleur des deux, aucune étoile perdue */
function fusionne(d){ let change = false; for(const k in d.best){ const a = sv.best[k], b = d.best[k]; if(!a){ sv.best[k] = b; change = true; } else { const e = Math.max(a.etoiles || 0, b.etoiles || 0), t = Math.min(a.temps || 1e9, b.temps || 1e9); if(e !== (a.etoiles || 0) || (t < 1e9 && t !== a.temps)){ a.etoiles = e; if(t < 1e9) a.temps = t; change = true; } } } if(change) store.set(cle(), sv); }
async function setJoueur(n){ joueur = n; sv = propre(store.get(cle(), {})); choix = premier();
  if(window.Famille && Famille.track){ Famille.track('karhba', n, [cle()]); try{ const r = await Famille.load('karhba', n), d = r && r[cle()]; if(d && joueur === n){ fusionne(propre(d)); if($('menu').classList.contains('on')) choix = premier(); } }catch(e){} }
  $('qui').innerHTML = `<img src="${AV}${n.toLowerCase()}.webp" alt="" onerror="this.remove()">${n}`; autoTxt(); if($('menu').classList.contains('on')) menu(); }
function sauve(){ sv.t = Date.now(); store.set(cle(), sv); }
async function choisit(){ if(!window.Famille) { await setJoueur('Invité'); return; }
  const n = await Famille.choosePlayer({ title:'Qui conduit ?', cancel:!!joueur, extra:[{ name:'Anis', color:'#0f766e', emoji:'🧔' }, { name:'Imen', color:'#b4235a', emoji:'👩' }], avatar:k => `<img src="${AV}${k.name.toLowerCase()}.webp" alt="">` });
  if(n) await setJoueur(n); }

/* ---------- le menu : les 25 mondes ---------- */
let choix = 0;
const parent = () => /^(anis|imen)$/i.test(joueur || '');   // papa et maman peuvent essayer tous les mondes
const ouvert = i => i === 0 || !!(sv && (sv.best[CIRCUITS[i - 1].id] || sv.best[CIRCUITS[i].id])) || parent();
const premier = () => { const i = CIRCUITS.findIndex((c, i) => !sv.best[c.id] && (i === 0 || sv.best[CIRCUITS[i - 1].id])); return i < 0 ? 0 : i; };
function autoTxt(){ $('oAuto').classList.toggle('on', sv.auto !== false); $('oAuto').textContent = sv.auto !== false ? '⚡ La voiture accélère toute seule' : '⬆ J\'accélère moi-même'; }
function menu(){ ecran('menu');
  $('circuits').innerHTML = CIRCUITS.map((c, i) => { const b = sv && sv.best[c.id], ok = ouvert(i), e = b ? b.etoiles || 0 : 0;
    return `<button class="circ ${i === choix ? 'on' : ''} ${ok ? '' : 'lock'}" data-c="${i}"><img src="${IMG}f_${c.id}.webp" alt="" loading="lazy"><span class="num">${i + 1}</span><span class="cd"><b>${c.n}</b><span class="et">${ok ? '★'.repeat(e) + '☆'.repeat(3 - e) : '🔒'}</span></span></button>`; }).join('');
  $('oLang').textContent = langue === 'ar' ? '🗣️ العربية' : '🗣️ Français'; infos(); const o = $('circuits').children[choix]; if(o) o.scrollIntoView({ block:'nearest' }); }
function infos(){ const c = CIRCUITS[choix], b = sv && sv.best[c.id]; $('infos').innerHTML = `<b>${choix + 1}. ${c.ic} ${c.n}</b><small>${c.nv[0]}</small><small>${c.tours} tours${b && b.temps ? ' · ton record : ' + temps(b.temps) : ''}</small>`;
  const m = $('mini'), g = m.getContext('2d'); g.clearRect(0, 0, 208, 152); trait(g, construit(c), 208, 152, 14); }
$('circuits').onclick = e => { const b = e.target.closest('[data-c]'); if(!b) return; audio(); const i = +b.dataset.c; if(!ouvert(i)){ bip(160, .2); dit('Finis d\'abord le monde d\'avant.', 'أَكْمِلِ العَالَمَ السَّابِقَ أَوَّلًا', true); return; } choix = i; bip(660, .06); document.querySelectorAll('.circ').forEach((x, k) => x.classList.toggle('on', k === i)); infos(); dit(CIRCUITS[i].n + '. ' + CIRCUITS[i].nv[0], CIRCUITS[i].ar + '. ' + CIRCUITS[i].nv[1], true); };
$('oAide').onclick = () => { $('aide').hidden = !$('aide').hidden; };
$('qui').onclick = () => choisit();
$('oAuto').onclick = () => { if(!sv) return; sv.auto = sv.auto === false; sauve(); autoTxt(); };
$('oLang').onclick = () => { langue = langue === 'ar' ? 'fr' : 'ar'; store.set('karhba-langue', langue); menu(); dit('Le commentaire sera en français', 'سَيَكُونُ التَّعْلِيقُ بِالعَرَبِيَّة', true); };
$('oSon').onclick = () => { audio(); setSon(!sonOn); };
$('go').onclick = () => depart();
function ecran(id){ document.querySelectorAll('.ecran').forEach(e => e.classList.toggle('on', e.id === id)); $('course').hidden = !!id; }
const temps = t => { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); };

/* ---------- la course ---------- */
let C = null, pause = false, cam = { off:0, ciel:0 }, msgT = 0;
const K = { gauche:false, droite:false, accel:false, frein:false, turbo:false };
async function depart(){ audio(); if(!joueur){ await choisit(); if(!joueur) return; }
  const c = CIRCUITS[choix]; C = course(c, { nom:joueur, auto:sv.auto !== false }); pause = false; cam = { off:0, ciel:0 }; C.dits = {}; hudC = {}; dernierChiffre = 4; $('msg').classList.remove('on');
  $('bA').hidden = sv.auto !== false; ecran(null); taille(); moteurDemarre(); fond = img(IMG + 'f_' + c.id + '.webp'); }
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
    else if(e === 'glace'){ bruit(.6, .14, 3000); message('GLACE !', 1); dit('Attention, ça glisse !', 'اِنْتَبِهْ، جَلِيد!'); }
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
function projete(p, camX, camY, camZ){ const cx = p.wx - camX, cy = p.wy - camY, cz = p.wz - camZ; p.sc = PROF / cz; p.sx = W / 2 + p.sc * cx * W / 2; p.sy = Math.round(H / 2 - p.sc * cy * H / 2); p.sw = p.sc * LARGEUR * W / 2; p.cz = cz; }
function poly(c, x1, y1, x2, y2, x3, y3, x4, y4){ ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.closePath(); ctx.fill(); }
function dessine(){
  const c = C.c, R = C.R, S = R.S, N = S.length, P = COUL[c.heure], M = C.moi;
  const pos = (((M.d - PZ) % R.L) + R.L) % R.L, base = Math.floor(pos / SEG) % N, bp = (pos % SEG) / SEG;
  const ps = segDe(R, M.d), pp = ((M.d % SEG) + SEG) % SEG / SEG, py = ps.y1 + (ps.y2 - ps.y1) * pp;
  // le ciel et le décor du fond : il glisse dans les virages (plus lentement que la route : la profondeur)
  ctx.fillStyle = P.ciel; ctx.fillRect(0, 0, W, H);
  if(fond && fond.complete && fond.naturalWidth){ const fh = H * .56, fw = fh * fond.naturalWidth / fond.naturalHeight, o = ((cam.ciel % (2 * fw)) + 2 * fw) % (2 * fw), y = H * .5 - fh + 14 + Math.max(-10, Math.min(16, (py - 2500) / 250));
    ctx.fillStyle = P.herbe[0]; ctx.fillRect(0, H * .45, W, H * .55);
    for(let k = 0, x = -o; x < W; k++, x += fw){ if(x + fw < 0) continue; if(k % 2){ ctx.save(); ctx.translate(x + fw, 0); ctx.scale(-1, 1); ctx.drawImage(fond, 0, y, fw + 1, fh); ctx.restore(); } else ctx.drawImage(fond, x, y, fw + 1, fh); } }   // une image sur deux est retournée : pas de coupure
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
    s.sprites.forEach(sp => sprite(SP[sp.k], H3[sp.k], p1, sp.x, clip, true));
    s.obs.forEach(ob => { if(ob.k === 'cone' || ob.k === 'pierre') sprite(SP[ob.k], H3[ob.k], p1, ob.x, clip); else tache(ob, p1, p2, clip); });
    if(s.chameau && C.moi.chameauVu){ const t = (C.t - (C.camT || (C.camT = C.t))); sprite(SP.chameau, H3.chameau, p1, -2.2 + t * .9, clip); }
    voitures.filter(v => v.i === s.i).forEach(v => { const f = ((((v.r.d % R.L) + R.L) % R.L) % SEG) / SEG, pt = { sx:p1.sx + (p2.sx - p1.sx) * f, sy:p1.sy + (p2.sy - p1.sy) * f, sw:p1.sw + (p2.sw - p1.sw) * f, sc:p1.sc + (p2.sc - p1.sc) * f };
      ombre(pt, v.r.x, clip); sprite(VOIT[v.r.coul], H3.voiture, pt, v.r.x, clip); });
  }
  // ma voiture, en bas au milieu ; elle penche quand on tourne, glisse sur l'huile, crache des flammes bleues au turbo
  const tourne = (K.gauche ? -1 : 0) + (K.droite ? 1 : 0), saute = M.v > 200 ? Math.sin(C.t * 30) * (Math.abs(M.x) > 1 ? 4 : .8) : 0; incline += (tourne - incline) * .18;
  const cw = 196, ch = cw / (ratio(MAVOIT) || 1.45), cy = H - ch - 16 + saute;
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(W / 2, H - 20, cw * .5, 12, 0, 0, 7); ctx.fill();
  if(M.turboT > 0) for(const x of [-34, 34]){ const fl = 34 + Math.random() * 34, g = ctx.createLinearGradient(0, cy + ch - 14, 0, cy + ch + fl); g.addColorStop(0, '#fff'); g.addColorStop(.3, '#3ff2ff'); g.addColorStop(1, 'rgba(47,111,232,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(W / 2 + x - 9, cy + ch - 14); ctx.lineTo(W / 2 + x + 9, cy + ch - 14); ctx.lineTo(W / 2 + x, cy + ch + fl); ctx.fill(); }
  if(MAVOIT.complete && MAVOIT.naturalWidth){ ctx.save(); ctx.translate(W / 2 + incline * 10, cy + ch); ctx.rotate(M.glisse > 0 ? Math.sin(C.t * 16) * .16 : incline * .06); ctx.drawImage(MAVOIT, -cw / 2, -ch, cw, ch); ctx.restore(); }
  if(Math.abs(M.x) > 1 && M.v > 300){ ctx.fillStyle = P.herbe[1]; for(let k = 0; k < 14; k++){ ctx.globalAlpha = .4 + Math.random() * .5; ctx.beginPath(); ctx.arc(W / 2 - cw / 2 + Math.random() * cw, cy + ch - Math.random() * 26, 3 + Math.random() * 8, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
  if(c.heure === 'nuit'){ const g = ctx.createRadialGradient(W / 2, H * .66, 60, W / 2, H * .66, 480); g.addColorStop(0, 'rgba(255,240,190,.1)'); g.addColorStop(.4, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,20,.4)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  if(c.heure === 'neige'){ ctx.fillStyle = '#fff'; for(let k = 0; k < 70; k++){ const z = 1 + k % 3; ctx.beginPath(); ctx.arc(((k * 137.5 + Math.sin(C.t + k) * 20 - cam.ciel) % W + W) % W, (k * 71 + C.t * 60 * z) % H, z + .6, 0, 7); ctx.fill(); } }
}
let incline = 0;
/** un dessin debout ; au bord : x = le côté le plus proche de la route */
function sprite(im, haut, p, xr, clip, bord){ const q = im ? ratio(im) : 0; if(!q) return; const h = haut * p.sc * W / 2, w = h * q; if(h < 1.5 || w > W * 4) return;
  const x = p.sx + p.sc * xr * LARGEUR * W / 2 - (bord ? (xr < 0 ? w : 0) : w / 2), y = p.sy - h; if(y >= clip || x > W || x + w < 0) return; const vis = Math.min(h, clip - y), iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
  ctx.drawImage(im, 0, 0, iw, ih * vis / h, x, y, w, vis); }
function ombre(p, xr, clip){ const w = 440 * p.sc * W / 2; if(w < 8 || p.sy > clip + 4) return; ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(p.sx + p.sc * xr * LARGEUR * W / 2, p.sy, w / 2, w * .06, 0, 0, 7); ctx.fill(); }
/** les taches posées sur la route : huile, glace, eau, sable */
const TACHE = { huile:['#0d0b16', '#5a3fa8', '#2f8fa8'], glace:['#bfe9ff', '#ffffff', '#8fd0f5'], flaque:['#3f8fc8', '#c8ecff', '#7fc4ea'], sable:['#e0b062', '#f0cc88', '#c8934a'] };
function tache(ob, p1, p2, clip){ const rx = ob.w * p1.sw, ry = Math.max(1.2, (p1.sy - p2.sy) * 1.3), x = p1.sx + ob.x * p1.sw, y = p1.sy, T = TACHE[ob.k]; if(rx < 1 || y - ry > clip) return; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, clip); ctx.clip();
  const e = (dx, dy, a, b, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x + dx * rx, y + dy * ry, rx * a, ry * b, 0, 0, 7); ctx.fill(); };
  e(0, 0, 1, 1, T[0]); e(-.55, .25, .5, .7, T[0]); e(.6, -.2, .5, .7, T[0]); e(-.3, -.25, .35, .22, T[1]); e(.3, .2, .3, .18, T[2]); ctx.restore(); }

/* ---------- le tableau de bord : la carte de la piste, et la route qui arrive ---------- */
let fondCarte = null;
/** dessine la piste entière dans un cadre et rend la fonction (point → écran) */
function trait(g, R, w, h, m){ let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for(const p of R.pts){ x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  const k = Math.min((w - 2 * m) / (x1 - x0), (h - 2 * m) / (y1 - y0)), ox = (w - k * (x1 - x0)) / 2 - k * x0, oy = (h - k * (y1 - y0)) / 2 - k * y0, f = p => [p[0] * k + ox, p[1] * k + oy], ep = Math.max(5, Math.min(12, w / 24));
  const chemin = () => { g.beginPath(); R.pts.forEach((p, i) => { if(i % 3) return; const q = f(p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); }; g.lineJoin = 'round';
  chemin(); g.strokeStyle = '#fff'; g.lineWidth = ep + 3; g.stroke(); chemin(); g.strokeStyle = '#4d4760'; g.lineWidth = ep; g.stroke();
  g.lineWidth = ep; g.strokeStyle = '#ff3d7f'; let on = false; R.S.forEach((s, i) => { if(s.tunnel){ const q = f(s.p); if(!on){ g.beginPath(); g.moveTo(q[0], q[1]); on = true; } else g.lineTo(q[0], q[1]); } else if(on){ g.stroke(); on = false; } });   // le tunnel, en rose
  const a = R.pts[0], b = R.pts[4], n = Math.atan2(b[1] - a[1], b[0] - a[0]), q = f(a); g.save(); g.translate(q[0], q[1]); g.rotate(n); for(let i = 0; i < 4; i++) for(let c = 0; c < 2; c++){ g.fillStyle = (i + c) % 2 ? '#fff' : '#111'; const z = (ep + 8) / 4; g.fillRect((c - 1) * z, -((ep + 8) / 2) + i * z, z, z); } g.restore(); return f; }
const PIEGE = { huile:'#0d0b16', glace:'#bfe9ff', flaque:'#3f9fe0', sable:'#f0b850', cone:'#ff7a1a', pierre:'#b9b4c4' };
const mod = (a, n) => ((a % n) + n) % n;
function carte(){ const Z = CV2.carte; if(!Z || !C) return; const { g, w, h, k } = Z, R = C.R, N = R.S.length; 
  if(!fondCarte || fondCarte.R !== R){ const c = document.createElement('canvas'); c.width = w * k; c.height = h * k; const q = c.getContext('2d'); q.scale(k, k); const f = trait(q, R, w, h, 16); R.S.forEach(s => s.obs.forEach(o => { const p = f(s.p); q.fillStyle = PIEGE[o.k]; q.strokeStyle = '#fff'; q.lineWidth = 1.2; q.beginPath(); q.arc(p[0], p[1], 4.2, 0, 7); q.fill(); q.stroke(); })); fondCarte = { R, c, f }; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w * k, h * k); g.drawImage(fondCarte.c, 0, 0); g.setTransform(k, 0, 0, k, 0, 0);
  const pt = d => fondCarte.f(R.pts[mod(Math.floor(d / SEG), N)]), rond = (p, r, c, b) => { g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 2; g.strokeStyle = b; g.stroke(); };
  C.rivaux.forEach(r => rond(pt(r.d), 5, COULEURS[r.coul][0], '#1a0b2e')); rond(pt(C.moi.d), 8, '#e3262f', '#ffd23f'); }
/** la route qui arrive, vue du ciel : ma voiture en bas, le vrai tracé devant, les pièges et les autres à leur place sur la route */
function devant(){ const Z = CV2.devant; if(!Z || !C) return; const { g, w, h, k } = Z, R = C.R, N = R.S.length, M = C.moi, VUE = 120, i0 = Math.floor(M.d / SEG), a = R.pts[mod(i0, N)], b = R.pts[mod(i0 + 4, N)], cap = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, pasS = Math.hypot(R.pts[1][0] - R.pts[0][0], R.pts[1][1] - R.pts[0][1]), basY = h - 26, z = (basY - 6) / (VUE * pasS), dr = Math.max(17, Math.min(36, w * .125));
  g.setTransform(k, 0, 0, k, 0, 0); const P = COUL[C.c.heure]; g.fillStyle = P.herbe[0]; g.fillRect(0, 0, w, h); const co = Math.cos(-cap), si = Math.sin(-cap);
  const f = d => { const u = d / SEG, i = Math.floor(u), t = u - i, p = R.pts[mod(i, N)], q = R.pts[mod(i + 1, N)], e = (M.d / SEG) - i0, ox = a[0] + (R.pts[mod(i0 + 1, N)][0] - a[0]) * e, oy = a[1] + (R.pts[mod(i0 + 1, N)][1] - a[1]) * e, x = p[0] + (q[0] - p[0]) * t - ox, y = p[1] + (q[1] - p[1]) * t - oy; return [w / 2 + (x * co - y * si) * z, basY + (x * si + y * co) * z]; };
  const L = []; for(let n = -14; n <= VUE + 30; n += 2) L.push(f(M.d + n * SEG)); const tr = (c, e) => { g.beginPath(); L.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.strokeStyle = c; g.lineWidth = e; g.stroke(); }; g.lineJoin = 'round'; tr('#fff', dr * 2 + 5); tr(P.route[0], dr * 2);
  g.setLineDash([6, 8]); g.lineDashOffset = (M.d / SEG) * pasS * z % 14; tr('rgba(255,255,255,.55)', 1.5); g.setLineDash([]);
  const pose = (d, x) => { const p = f(d), q = f(d + 2 * SEG), n = Math.atan2(q[1] - p[1], q[0] - p[0]); return [p[0] - Math.sin(n) * x * dr, p[1] + Math.cos(n) * x * dr, n]; };
  for(let n = -6; n < VUE + 20; n++){ const s = R.S[mod(i0 + n, N)]; s.obs.forEach(o => { const p = pose((i0 + n) * SEG, o.x), r = Math.max(5.5, o.w * dr); g.fillStyle = PIEGE[o.k]; g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); if(o.k === 'cone'){ g.moveTo(p[0], p[1] - 8); g.lineTo(p[0] + 7, p[1] + 6); g.lineTo(p[0] - 7, p[1] + 6); g.closePath(); } else g.ellipse(p[0], p[1], r, r * .8, 0, 0, 7); g.fill(); g.stroke(); }); if(s.chameau){ const p = pose((i0 + n) * SEG, 0); g.font = '20px sans-serif'; g.textAlign = 'center'; g.fillText('🐪', p[0], p[1]); } }
  const auto = (p, c, t) => { g.save(); g.translate(p[0], p[1]); g.rotate(p[2] + Math.PI / 2); g.fillStyle = c; g.strokeStyle = t ? '#ffd23f' : '#1a0b2e'; g.lineWidth = 2; g.beginPath(); g.rect(-6, -9, 12, 18); g.fill(); g.stroke(); g.restore(); };
  C.rivaux.forEach(r => { let e = mod(r.d - M.d + R.L / 2, R.L) - R.L / 2; if(e > -10 * SEG && e < (VUE + 10) * SEG) auto(pose(M.d + e, Math.max(-.85, Math.min(.85, r.x))), COULEURS[r.coul][0]); });
  auto(pose(M.d, Math.max(-1.3, Math.min(1.3, M.x))), '#e3262f', true);
  // le panneau du prochain virage
  const v = prochainVirage(R, M.d, 170), s = Math.min(54, w * .28, h * .34); if(v){ const x = v.sens > 0 ? w - s - 6 : 6, y = 6, c = ['', '#2fa84a', '#ff8c1a', '#e3262f'][v.niveau]; g.globalAlpha = v.dist ? 1 : .95; g.fillStyle = c; g.beginPath(); g.roundRect ? g.roundRect(x, y, s, s, 10) : g.rect(x, y, s, s); g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke();
    g.save(); g.translate(x + s / 2, y + s / 2); g.scale(v.sens * s / 54, s / 54); g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); if(v.niveau === 3){ g.moveTo(-13, 17); g.lineTo(-13, -4); g.arc(-1, -4, 12, Math.PI, 0); g.lineTo(11, 6); g.stroke(); g.beginPath(); g.moveTo(1, 5); g.lineTo(21, 5); g.lineTo(11, 18); } else { const h2 = v.niveau === 2 ? -6 : -12; g.moveTo(-10, 17); g.quadraticCurveTo(-10, h2, 6, h2); g.stroke(); g.beginPath(); g.moveTo(5, h2 - 10); g.lineTo(5, h2 + 10); g.lineTo(18, h2); } g.fillStyle = '#fff'; g.fill(); g.restore(); g.globalAlpha = 1; } }

/* ---------- la boucle ---------- */
let last = performance.now();
function boucle(t){ requestAnimationFrame(boucle); const dt = Math.min(.05, (t - last) / 1000); last = t;
  if(!C || $('course').hidden) return;
  if(!pause){ const k = Object.assign({}, K); pas(C, dt, k); decompte(); evenements();
    const s = segDe(C.R, C.moi.d), v = C.moi.v / VMAX; cam.ciel += s.curve * v * dt * 60;
    moteurVit(v, C.moi.turboT > 0); if(C.fin && !C.finFaite){ C.finFaite = true; setTimeout(arrivee, 600); } }
  if(msgT > 0){ msgT -= dt; if(msgT <= 0) $('msg').classList.remove('on'); }
  dessine(); hud(); carte(); devant(); }
requestAnimationFrame(boucle);
let hudC = {};
function hud(){ const M = C.moi, set = (k, v, f) => { if(hudC[k] !== v){ hudC[k] = v; f(v); } };
  set('t', tourDe(C, Math.max(0, M.d)), v => $('hTour').innerHTML = `${v}/${C.tours}<small>TOUR</small>`);
  set('r', rang(C), v => $('hRang').innerHTML = `${v}/6<small>RANG</small>`);
  set('c', Math.floor(Math.max(0, M.fini || C.t) * 10), v => $('hTemps').innerHTML = `${temps(v / 10)}<small>CHRONO</small>`);
  set('b', M.turbo + (M.turboT > 0 ? 'x' : ''), () => { $('nT').textContent = 'turbo × ' + M.turbo; $('bT').classList.toggle('vide', !M.turbo && M.turboT <= 0); });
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
    + (choix < CIRCUITS.length - 1 ? `<p style="margin:10px 0 0;font-weight:800">🔓 Monde ${choix + 2} ouvert : ${CIRCUITS[choix + 1].ic} ${CIRCUITS[choix + 1].n}</p>` : '<p style="margin:10px 0 0;font-weight:800">🏆 Tu as fini le tour de Tunisie !</p>');
  $('fSuite').hidden = choix >= CIRCUITS.length - 1;
  ecran('fin'); }
$('fRe').onclick = () => depart(); $('fSuite').onclick = () => { choix = Math.min(CIRCUITS.length - 1, choix + 1); depart(); }; $('fAutre').onclick = () => { C = null; if(choix < CIRCUITS.length - 1) choix++; menu(); };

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
window.__karhba = { get C(){ return C; }, depart, K, get sv(){ return sv; }, setChoix:i => { choix = i; }, taille, arrivee };
(async () => { const n = window.Famille ? Famille.player() : null; if(n) await setJoueur(n); else menu(); })();
