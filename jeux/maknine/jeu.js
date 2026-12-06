// Maknine — la page : dessin (Canvas 2D), doigts et souris, boutons, clavier, sons (Web Audio), voix, sauvegarde.
import * as R from './regles.js';
import { NIVEAUX, LIEUX } from './niveaux.js';
import { creeMonde, apercu, lance, pas, OISEAUX } from './monde.js';

const M = window.Matter, $ = id => document.getElementById(id);
const IMG = 'maknine/img/', AV = 'avatars/';
const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
// le stockage : localStorage s'il marche, sinon la mémoire (la partie continue quand même)
const memoire = {};
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? (k in memoire ? memoire[k] : d) : v; } catch (e) { return k in memoire ? memoire[k] : d; } },
  set(k, v) { memoire[k] = v; try { localStorage.setItem(k, v); } catch (e) {} },
};

// ---------- les images ----------
const im = {}; const charge = n => { const i = new Image(); i.src = IMG + n + '.webp'; im[n] = i; return i; };
['gold_perche', 'gold_vol1', 'gold_vol2', 'pig_perche', 'pig_vol1', 'kite_rouge', 'kite_bleu', 'kite_orange', 'pince', 'fronde', 't_roseau', 't_terre', 't_pierre', 'fond_atelier', 'fond_souk', 'fond_terrasses'].forEach(charge);
const pret = i => i && i.complete && i.naturalWidth > 0;
const motifs = {};
function motif(ctx, m) {
  if (motifs[m]) return motifs[m];
  const t = im['t_' + m]; if (!pret(t)) return null;
  // la matière + son dessin à elle (pour la reconnaître sans les couleurs) : roseau = traits, terre cuite = petits points, pierre = briques
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.drawImage(t, 0, 0, 128, 128); g.globalAlpha = .55; g.strokeStyle = g.fillStyle = m === 'roseau' ? '#5b4210' : m === 'terre' ? '#6b2a0c' : '#5d5a52'; g.lineWidth = 3;
  if (m === 'roseau') for (let x = 8; x < 128; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
  else if (m === 'terre') for (let y = 10; y < 128; y += 22) for (let x = (y % 44 ? 10 : 21); x < 128; x += 22) { g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill(); }
  else { for (let y = 0; y < 128; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); for (let x = (y % 64 ? 32 : 0); x < 128; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } } }
  return (motifs[m] = ctx.createPattern(c, 'repeat'));
}

// ---------- les sons (Web Audio, après le premier geste) ----------
let AC = null, prog = R.progressionVide(), langue = store.get('maknine-langue', 'ar');
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
function bip(f1, f2, d, type = 'sine', vol = .15, t0 = 0) {
  if (!prog.son) return; const a = ac(); if (!a) return; const t = a.currentTime + t0;
  const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + .02);
}
function bruit(d, vol = .2, f = 900, t0 = 0) {
  if (!prog.son) return; const a = ac(); if (!a) return; const t = a.currentTime + t0, n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), x = b.getChannelData(0);
  for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; fl.type = 'bandpass'; fl.frequency.value = f; g.gain.value = vol;
  s.connect(fl).connect(g).connect(a.destination); s.start(t);
}
const SON = {
  tic: () => bip(700, 900, .06, 'triangle', .1),
  tend: k => bip(180 + k * 220, 200 + k * 230, .05, 'sawtooth', .025),
  lache: () => { bruit(.25, .25, 1400); bip(300, 900, .18, 'triangle', .08); },
  piou: () => { for (let i = 0; i < 3; i++) bip(3200 - i * 300, 4200 - i * 200, .07, 'sine', .07, i * .09); },
  choc: m => m === 'pierre' ? bruit(.18, .35, 220) : m === 'terre' ? bruit(.1, .3, 700) : bruit(.08, .25, 1600),
  casse: () => { bruit(.35, .4, 2400); bip(900, 200, .25, 'square', .04); },
  envol: () => { [784, 988, 1175, 1568].forEach((f, i) => bip(f, f * 1.01, .25, 'sine', .1, i * .07)); bruit(.6, .08, 3000, .05); },
  gagne: () => [523, 659, 784, 1047, 1319].forEach((f, i) => bip(f, f, .3, 'triangle', .14, i * .11)),
  perdu: () => [440, 392, 330].forEach((f, i) => bip(f, f * .98, .35, 'sine', .12, i * .18)),
};
function dit(fr, ar) {
  if (langue === 'off') return; if (window.FamilleVoix && FamilleVoix.on && !FamilleVoix.on()) return;
  try { speechSynthesis.cancel(); const arabe = langue === 'ar' && ar; const u = new SpeechSynthesisUtterance(arabe ? ar : fr); u.lang = arabe ? 'ar' : 'fr-FR'; speechSynthesis.speak(u); } catch (e) {}
}
const consigne = fr => { if (langue === 'off') return; if (window.FamilleVoix && FamilleVoix.on && !FamilleVoix.on()) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(fr); u.lang = 'fr-FR'; speechSynthesis.speak(u); } catch (e) {} };

// ---------- le joueur et la sauvegarde ----------
let joueur = null;
const cle = () => R.CLE + ':' + (joueur || 'invite');
function lisSauvegarde() { prog = R.lis(store.get(cle(), '{}')); }
function sauve() { store.set(cle(), R.ecris(prog)); if (window.Famille && Famille.score) Famille.score('maknine', 'etoiles', totalEtoiles(), joueur).catch(() => {}); }
const totalEtoiles = () => Object.values(prog.meilleur).reduce((a, b) => a + b, 0);
async function setJoueur(n) {
  joueur = n; lisSauvegarde();
  $('quiNom').textContent = n; $('quiImg').src = AV + n.toLowerCase() + '.webp'; $('quiImg').onerror = () => { $('quiImg').removeAttribute('src'); };
  if (window.Famille && Famille.track) {
    Famille.track('maknine', n, [cle()]);
    try { const r = await Famille.load('maknine', n), d = r && r[cle()]; if (d && joueur === n) { prog = R.fusionne(prog, R.lis(typeof d === 'string' ? d : JSON.stringify(d))); store.set(cle(), R.ecris(prog)); } } catch (e) {}
  }
  boutonsSon();
}
async function choisir() {
  if (!window.Famille || !Famille.choosePlayer) { await setJoueur('Invité'); return; }
  const n = await Famille.choosePlayer({ title: 'Qui joue ?', cancel: !!joueur, extra: [{ name: 'Anis', color: '#0f766e', emoji: '🧔' }, { name: 'Imen', color: '#b4235a', emoji: '👩' }], avatar: k => `<img src="${AV}${k.name.toLowerCase()}.webp" alt="" onerror="this.remove()">` });
  if (n) await setJoueur(n);
}

// ---------- les écrans ----------
function ecran(id) { for (const e of document.querySelectorAll('.ecran')) e.classList.toggle('on', e.id === id); if (id !== 'jeu') arreteJeu(); }
function boutonsSon() { for (const b of [$('bSon'), $('bSonA')]) b.textContent = prog.son ? '🔊' : '🔇'; const t = langue === 'ar' ? '🗣️ العربية' : langue === 'fr' ? '🗣️ Français' : '🔇 Voix'; $('bLangue').textContent = $('bLangueA').textContent = t; }
$('bSon').onclick = $('bSonA').onclick = () => { prog.son = !prog.son; sauve(); boutonsSon(); SON.tic(); };
$('bLangue').onclick = $('bLangueA').onclick = () => { langue = langue === 'ar' ? 'fr' : langue === 'fr' ? 'off' : 'ar'; store.set('maknine-langue', langue); boutonsSon(); dit('Le chardonneret est prêt !', 'الْمُقَنِّينُ جَاهِزٌ!'); };
$('qui').onclick = () => { ac(); choisir(); };
$('bJouer').onclick = async () => { ac(); if (!joueur) await choisir(); if (joueur) carte(); };
$('bAccueil').onclick = () => ecran('accueil');
function carte() {
  ecran('carte'); const z = $('lieux'); z.innerHTML = '';
  for (const L of LIEUX) {
    const d = document.createElement('div'); d.className = 'lieu'; d.style.backgroundImage = `url(${IMG}${L.fond}.webp)`;
    d.innerHTML = `<div class="voile"><h2>${L.nom}<small>${L.ar}</small></h2><div class="niveaux"></div></div>`;
    const g = d.querySelector('.niveaux');
    NIVEAUX.forEach((n, i) => {
      if (n.lieu !== L.id) return;
      const b = document.createElement('button'), e = prog.meilleur[n.id] || 0, ok = R.ouvert(prog, NIVEAUX, i);
      b.className = 'niv'; b.disabled = !ok; b.innerHTML = `<b>${ok ? i + 1 : '🔒'}</b><span>${n.nom}</span><i>${'⭐'.repeat(e)}${'☆'.repeat(3 - e)}</i>`;
      b.onclick = () => { SON.tic(); joue(i); }; g.appendChild(b);
    });
    z.appendChild(d);
  }
  $('totalEt').textContent = '⭐ ' + totalEtoiles() + ' / ' + NIVEAUX.length * 3;
}

// ---------- la partie ----------
const cv = $('cv'), ctx = cv.getContext('2d');
let G = null, raf = 0;
const VUE = { s: 1, ox: 0, oy: 0 };
function taille() {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2.5, window.devicePixelRatio || 1);
  cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
  // toute la zone utile est visible ; en portrait, la médina se place sous la barre du haut
  const portrait = r.width < r.height, haut = 70, bas = portrait ? 236 : 10, droite = portrait ? 0 : 200;   // en paysage, les boutons de visée ont leur colonne à droite
  const s = Math.min((r.width - droite) / R.W, (r.height - haut - bas) / R.H);
  VUE.s = s * dpr; VUE.ox = (r.width - droite - R.W * s) / 2 * dpr; VUE.oy = (r.height - bas - R.H * s) * dpr; VUE.dpr = dpr;   // la médina posée en bas, le ciel au-dessus
}
addEventListener('resize', () => { taille(); annuleGeste(); });
addEventListener('orientationchange', () => annuleGeste());
const versMonde = (cx, cy) => { const r = cv.getBoundingClientRect(), d = VUE.dpr; return { x: ((cx - r.left) * d - VUE.ox) / VUE.s, y: ((cy - r.top) * d - VUE.oy) / VUE.s }; };

function joue(i) {
  ecran('jeu'); taille();
  const niv = NIVEAUX[i];
  G = { i, niv, w: creeMonde(M, niv), m: R.nouvelleManche(niv), vise: { ...R.TIR_DEFAUT }, traction: null, geste: null, pts: [], kites: [], debris: [], envols: [], vol: 0, fini: false, dejaTire: false, temps: 0, acc: 0, der: performance.now() };
  G.kites = G.w.pinces.map(p => ({ libre: false, x: 0, y: 0, vy: 0, vx: 0, t: 0, c: p.couleur }));
  majApercu(); hud();
  $('aide').textContent = niv.aide; $('aide').classList.add('on'); clearTimeout(joue.t); joue.t = setTimeout(() => $('aide').classList.remove('on'), 9000);
  consigne(niv.aide);
  $('vFin').classList.remove('on');
  cancelAnimationFrame(raf); raf = requestAnimationFrame(boucle);
}
function arreteJeu() { cancelAnimationFrame(raf); raf = 0; if (G) G.stop = true; }
function hud() {
  const n = G.niv; $('nomNiv').textContent = (G.i + 1) + ' · ' + n.nom;
  const z = $('oiseaux'); z.innerHTML = '';
  n.oiseaux.forEach((o, k) => { const e = document.createElement('img'); e.src = IMG + (o === 'p' ? 'pig_perche' : 'gold_perche') + '.webp'; e.alt = o === 'p' ? 'pigeon' : 'chardonneret'; if (k < G.m.utilises) e.className = 'vide'; z.appendChild(e); });
  $('kites').textContent = '🪁 ' + G.m.liberes + ' / ' + G.m.total;
  const t = G.vise; $('viseTxt').textContent = Math.round(t.angle) + '° · ' + Math.round(t.puissance * 100) + ' %';
  const ok = R.peutTirer(G.m) && !G.fini; for (const b of document.querySelectorAll('#vise button')) b.disabled = !ok;
}
const typeCourant = () => G.m.file[0] || 'm';
function majApercu() { G.pts = R.peutTirer(G.m) ? apercu(M, G.vise, typeCourant(), 9, 4) : []; }
function tire() {
  if (!G || !R.peutTirer(G.m) || G.fini) return;
  ac(); const type = R.lache(G.m); if (!type) return;
  lance(G.w, G.vise, type); G.w.enTir = true; G.dejaTire = true; G.pts = []; G.traction = null;
  SON.lache(); if (type === 'm') setTimeout(SON.piou, 120);
  $('aide').classList.remove('on'); hud();
}

// ---------- le geste de tir : Pointer Events + capture du pointeur ----------
function annuleGeste() { if (G && G.geste) { try { cv.releasePointerCapture(G.geste.id); } catch (e) {} G.geste = null; G.traction = null; majApercu(); } }
cv.addEventListener('pointerdown', e => {
  if (!G || !R.peutTirer(G.m) || G.fini || G.geste) return;
  const p = versMonde(e.clientX, e.clientY);
  if (Math.hypot(p.x - R.REPOS.x, p.y - R.REPOS.y) > 130) return;   // on saisit l'oiseau (large zone, pour les petits doigts)
  ac(); e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} G.geste = { id: e.pointerId, ox: p.x - R.REPOS.x, oy: p.y - R.REPOS.y, k: 0 };
});
cv.addEventListener('pointermove', e => {
  if (!G || !G.geste || e.pointerId !== G.geste.id) return;
  const p = versMonde(e.clientX, e.clientY);
  let dx = p.x - R.REPOS.x - G.geste.ox * 0.3, dy = p.y - R.REPOS.y - G.geste.oy * 0.3;
  const d = Math.hypot(dx, dy); if (d > R.TRACTION_MAX) { dx *= R.TRACTION_MAX / d; dy *= R.TRACTION_MAX / d; }
  G.traction = { dx, dy }; const t = R.tirDepuisTraction(dx, dy);
  if (t) { G.vise = t; majApercu(); hud(); const k = Math.round(t.puissance * 8); if (k !== G.geste.k) { G.geste.k = k; SON.tend(t.puissance); } } else G.pts = [];
});
const fin = e => {
  if (!G || !G.geste || e.pointerId !== G.geste.id) return;
  const tr = G.traction; G.geste = null; G.traction = null;
  try { cv.releasePointerCapture(e.pointerId); } catch (x) {}
  if (e.type !== 'pointerup' || !tr || !R.tirDepuisTraction(tr.dx, tr.dy)) { majApercu(); return; }   // trop petit ou interrompu : rien n'est consommé
  tire();
};
cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
cv.addEventListener('lostpointercapture', e => { if (G && G.geste && e.pointerId === G.geste.id) { G.geste = null; G.traction = null; majApercu(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) annuleGeste(); else if (G) G.der = performance.now(); });

// les boutons et le clavier
const regle = (q, s) => { if (!G || !R.peutTirer(G.m)) return; ac(); G.vise = R.regle(G.vise, q, s); majApercu(); hud(); SON.tend(G.vise.puissance); };
$('angP').onclick = () => regle('angle', 1); $('angM').onclick = () => regle('angle', -1);
$('puiP').onclick = () => regle('puissance', 1); $('puiM').onclick = () => regle('puissance', -1);
$('bFeu').onclick = () => tire();
$('bRejoue').onclick = () => { if (G) { SON.tic(); joue(G.i); } };
$('bCarte').onclick = () => { SON.tic(); carte(); };
addEventListener('keydown', e => {
  if (!$('jeu').classList.contains('on')) return;
  if ($('vFin').classList.contains('on')) { if (e.key === 'Escape') carte(); return; }
  const k = e.key;
  if (k === 'ArrowUp') regle('angle', 1); else if (k === 'ArrowDown') regle('angle', -1);
  else if (k === 'ArrowRight' || k === '+') regle('puissance', 1); else if (k === 'ArrowLeft' || k === '-') regle('puissance', -1);
  else if (k === ' ' || k === 'Enter') { if (document.activeElement && document.activeElement.tagName === 'BUTTON' && k === 'Enter') return; tire(); }
  else if (k === 'r' || k === 'R') joue(G.i); else if (k === 'm' || k === 'M') $('bSon').click(); else if (k === 'Escape') carte();
  else return;
  e.preventDefault();
});

// ---------- la boucle : pas fixe de 1/60 s, indépendant de l'écran ----------
function boucle(now) {
  if (!G || G.stop) return;
  raf = requestAnimationFrame(boucle);
  if (document.hidden) { G.der = now; return; }
  const dt = Math.min(.1, (now - G.der) / 1000); G.der = now; G.temps += dt;   // à la reprise, pas de grand saut
  G.acc += dt;
  while (G.acc >= 1 / 60) { G.acc -= 1 / 60; etape(); }
  dessine();
}
function etape() {
  const ev = pas(G.w);
  for (const c of ev.casse) { SON.casse(); for (let k = 0; k < (reduit ? 4 : 12); k++) G.debris.push({ x: c.x + (Math.random() - .5) * c.w, y: c.y + (Math.random() - .5) * c.h, vx: (Math.random() - .5) * 8, vy: -Math.random() * 7, t: 1.2, m: c.m, s: 6 + Math.random() * 10 }); }
  for (const i of ev.libere) {
    const p = G.w.pinces[i], k = G.kites[i]; k.libre = true; k.x = p.b.position.x; k.y = p.b.position.y - 70; k.vy = -2.2; k.vx = 1.2; k.t = 0;
    SON.envol(); R.libere(G.m, 1); hud();
    if (G.m.etat === 'gagne' && !G.fini) { G.fini = true; setTimeout(victoire, 1300); }
    else dit('Un cerf-volant s\'envole !', 'طَارَتِ الطَّائِرَةُ الْوَرَقِيَّةُ!');
  }
  if (ev.envol) G.envols.push({ x: ev.envol.x, y: ev.envol.y, t: 0, type: G.dernier || 'm' });
  if (G.w.oiseau) G.dernier = G.w.oiseau.info.o;
  if (ev.fin && !G.fini) {
    const e = R.finTir(G.m); majApercu(); hud();
    if (e === 'perdu') { G.fini = true; setTimeout(defaite, 700); }
  }
  // les petits bruits de choc
  if (G.w.oiseau) { const v = Math.hypot(G.w.oiseau.velocity.x, G.w.oiseau.velocity.y); if (G.vAvant && G.vAvant - v > 6) SON.choc('roseau'); G.vAvant = v; }
}
function victoire() {
  const e = R.etoiles(G.m.utilises, G.niv.seuils), mieux = R.enregistre(prog, G.niv.id, e); sauve();
  SON.gagne(); dit(e === 3 ? 'Bravo ! Trois étoiles !' : 'Bravo ! Tous les cerfs-volants volent !', e === 3 ? 'بْرَافُو! ثَلَاثُ نُجُومٍ!' : 'بْرَافُو! كُلُّ الطَّائِرَاتِ الْوَرَقِيَّةِ تَطِيرُ!');
  $('finTitre').textContent = '🪁 Bravo !';
  $('finEt').innerHTML = [1, 2, 3].map(k => `<span class="${k <= e ? '' : 'e0'}">⭐</span>`).join('');
  $('finTxt').textContent = `Tous les cerfs-volants sont libres, avec ${G.m.utilises} oiseau${G.m.utilises > 1 ? 'x' : ''}.` + (e < 3 ? ` Pour 3 étoiles : ${G.niv.seuils[0]} oiseau${G.niv.seuils[0] > 1 ? 'x' : ''} au plus.` : '') + (mieux && G.i + 1 < NIVEAUX.length ? ' Le niveau suivant est ouvert !' : '');
  $('bSuivant').style.display = G.i + 1 < NIVEAUX.length ? '' : 'none';
  $('vFin').classList.add('on'); $('bSuivant').focus();
}
function defaite() {
  SON.perdu(); dit('Presque ! On réessaie ?', 'تَقْرِيبًا! نُحَاوِلُ مِنْ جَدِيدٍ؟');
  $('finTitre').textContent = '🐦 Presque !'; $('finEt').innerHTML = '';
  $('finTxt').textContent = `Il reste ${G.m.total - G.m.liberes} cerf${G.m.total - G.m.liberes > 1 ? 's' : ''}-volant${G.m.total - G.m.liberes > 1 ? 's' : ''} coincé${G.m.total - G.m.liberes > 1 ? 's' : ''}. Regarde bien la structure, et réessaie !`;
  $('bSuivant').style.display = 'none'; $('vFin').classList.add('on'); $('bRefaire').focus();
}
$('bSuivant').onclick = () => { SON.tic(); if (G && G.i + 1 < NIVEAUX.length) joue(G.i + 1); };
$('bRefaire').onclick = () => { SON.tic(); if (G) joue(G.i); };
$('bVersCarte').onclick = () => { $('vFin').classList.remove('on'); carte(); };

// ---------- le dessin ----------
function dessine() {
  const c = ctx, Wc = cv.width, Hc = cv.height, L = LIEUX.find(l => l.id === G.niv.lieu), f = im[L.fond];
  c.setTransform(1, 0, 0, 1, 0, 0);
  // le fond couvre tout l'écran (la photo du lieu)
  if (pret(f)) { const k = Math.max(Wc / f.naturalWidth, Hc / f.naturalHeight); const w = f.naturalWidth * k, h = f.naturalHeight * k; c.drawImage(f, (Wc - w) / 2, Math.min(0, VUE.oy + (R.SOL - 120) * VUE.s - h * .86), w, h); } else { c.fillStyle = '#87c3ee'; c.fillRect(0, 0, Wc, Hc); }
  c.setTransform(VUE.s, 0, 0, VUE.s, VUE.ox, VUE.oy);
  // le sol
  const gS = c.createLinearGradient(0, R.SOL, 0, R.SOL + 300); gS.addColorStop(0, '#c9a46b'); gS.addColorStop(1, '#8a6a3d');
  c.fillStyle = gS; c.fillRect(-2000, R.SOL, R.W + 4000, 2000); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(-2000, R.SOL, R.W + 4000, 4);
  const t = G.temps;
  // les pièces
  for (const b of G.w.corps) {
    if (b.info.type === 'pince') continue;
    c.save(); c.translate(b.position.x, b.position.y); c.rotate(b.angle);
    const { w, h, m } = b.info, pat = motif(c, m);
    c.fillStyle = pat || (m === 'roseau' ? '#d9b65a' : m === 'terre' ? '#d8743a' : '#d8d2c2'); c.fillRect(-w / 2, -h / 2, w, h);
    if (b.info.fixe) { c.fillStyle = 'rgba(40,40,50,.25)'; c.fillRect(-w / 2, -h / 2, w, h); }
    if (b.info.type === 'rampe') { c.fillStyle = 'rgba(255,255,255,.7)'; for (let x = -w / 2 + 14; x < w / 2 - 10; x += 26) { c.beginPath(); c.moveTo(x, -h / 2 + 3); c.lineTo(x + 9, 0); c.lineTo(x, h / 2 - 3); c.lineTo(x + 5, 0); c.fill(); } }
    c.strokeStyle = 'rgba(40,25,10,.7)'; c.lineWidth = 2.5; c.strokeRect(-w / 2, -h / 2, w, h);
    // niveau 2 : on montre la terre cuite qui se casse
    if (G.niv.id === 'a2' && m === 'terre' && !G.dejaTire && !reduit) { c.strokeStyle = `rgba(255,220,60,${.5 + .5 * Math.sin(t * 5)})`; c.lineWidth = 5; c.strokeRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8); }
    c.restore();
  }
  // les pinces et leurs cerfs-volants
  G.w.pinces.forEach((p, i) => {
    const k = G.kites[i], b = p.b, kim = im['kite_' + k.c];
    if (!k.libre) {
      const sx = b.position.x, sy = b.position.y, kx = sx + 30 + Math.sin(t * 1.6 + i) * (reduit ? 2 : 10), ky = sy - 120 + Math.cos(t * 2 + i) * (reduit ? 1 : 4);
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + 26, sy - 50, kx, ky + 30); c.stroke();
      if (pret(kim)) { c.save(); c.translate(kx, ky); c.rotate(Math.sin(t * 1.6 + i) * .12); c.drawImage(kim, -30, -50, 60, 60 * kim.naturalHeight / kim.naturalWidth); c.restore(); }
    } else if (k.y > -300) {
      k.t += 1 / 60; k.vy -= .03; k.x += k.vx; k.y += k.vy;
      if (pret(kim)) { c.save(); c.translate(k.x, k.y); c.rotate(Math.sin(k.t * 4) * .2); c.drawImage(kim, -30, -50, 60, 60 * kim.naturalHeight / kim.naturalWidth); c.restore(); }
    }
    c.save(); c.translate(b.position.x, b.position.y); c.rotate(b.angle);
    if (pret(im.pince)) c.drawImage(im.pince, -24, -10, 48, 15); else { c.fillStyle = '#e3c48f'; c.fillRect(-22, -8, 44, 16); }
    c.restore();
  });
  // les débris de terre cuite
  for (const d of G.debris) { d.t -= 1 / 60; d.vy += .35; d.x += d.vx; d.y = Math.min(R.SOL - 3, d.y + d.vy); c.globalAlpha = Math.max(0, Math.min(1, d.t)); c.fillStyle = d.m === 'terre' ? '#c2602a' : '#b8a27a'; c.fillRect(d.x, d.y, d.s, d.s * .6); }
  c.globalAlpha = 1; G.debris = G.debris.filter(d => d.t > 0);
  // la fronde (derrière), l'élastique, l'oiseau
  const fr = im.fronde, FH = 230, FW = pret(fr) ? FH * fr.naturalWidth / fr.naturalHeight : 180, fx = R.REPOS.x - FW / 2, fy = R.REPOS.y - 28;
  const brasG = { x: fx + FW * .1, y: fy + 18 }, brasD = { x: fx + FW * .9, y: fy + 18 };
  const tr = G.traction || (R.peutTirer(G.m) && !G.fini ? R.tractionDepuisTir(G.vise) : null);
  const ob = tr ? { x: R.REPOS.x + tr.dx * (G.traction ? 1 : .35), y: R.REPOS.y + tr.dy * (G.traction ? 1 : .35) } : null;
  // la limite visible de la traction
  if (G.geste) { c.strokeStyle = 'rgba(255,255,255,.55)'; c.setLineDash([8, 8]); c.lineWidth = 3; c.beginPath(); c.arc(R.REPOS.x, R.REPOS.y, R.TRACTION_MAX, 0, 7); c.stroke(); c.setLineDash([]); }
  c.strokeStyle = '#5a2d0c'; c.lineWidth = 7; c.lineCap = 'round';
  if (ob) { c.beginPath(); c.moveTo(brasD.x, brasD.y); c.lineTo(ob.x + 10, ob.y); c.stroke(); }
  if (pret(fr)) c.drawImage(fr, fx, fy, FW, FH);
  // les points de la trajectoire
  if (G.pts.length) for (let k = 0; k < G.pts.length; k++) { const p = G.pts[k]; c.fillStyle = `rgba(255,255,255,${.95 - k * .08})`; c.beginPath(); c.arc(p.x, p.y, 7 - k * .45, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1.5; c.stroke(); }
  if (ob) { const ty = typeCourant(), o = OISEAUX[ty], i2 = im[ty === 'p' ? 'pig_perche' : 'gold_perche'], s = o.r * 3.1; if (pret(i2)) c.drawImage(i2, ob.x - s / 2, ob.y - s * .6, s, s * i2.naturalHeight / i2.naturalWidth); c.strokeStyle = '#5a2d0c'; c.lineWidth = 7; c.beginPath(); c.moveTo(brasG.x, brasG.y); c.lineTo(ob.x - 10, ob.y + 4); c.stroke(); }
  else { c.beginPath(); c.moveTo(brasG.x, brasG.y); c.lineTo(brasD.x, brasD.y); c.stroke(); }
  // l'oiseau en vol
  const o = G.w.oiseau;
  if (o) {
    const ty = o.info.o, rr = OISEAUX[ty].r * 3.3, ang = Math.atan2(o.velocity.y, o.velocity.x), aile = Math.floor(t * 12) % 2;
    const i3 = ty === 'p' ? im.pig_vol1 : (aile ? im.gold_vol1 : im.gold_vol2);
    c.save(); c.translate(o.position.x, o.position.y); c.rotate(Math.max(-.9, Math.min(.9, ang)));
    if (ty === 'p') c.scale(1, aile ? 1 : .86);
    if (pret(i3)) c.drawImage(i3, -rr / 2, -rr / 2 * i3.naturalHeight / i3.naturalWidth, rr, rr * i3.naturalHeight / i3.naturalWidth);
    c.restore();
  }
  // l'oiseau qui repart chez lui après le tir
  for (const e of G.envols) { e.t += 1 / 60; const i4 = e.type === 'p' ? im.pig_vol1 : (Math.floor(t * 12) % 2 ? im.gold_vol1 : im.gold_vol2), x = e.x - e.t * 260, y = e.y - e.t * 300, s = OISEAUX[e.type].r * 3;
    if (pret(i4)) { c.save(); c.translate(x, y); c.scale(-1, 1); c.drawImage(i4, -s / 2, -s / 2, s, s * i4.naturalHeight / i4.naturalWidth); c.restore(); } }
  G.envols = G.envols.filter(e => e.t < 3);
  // les oiseaux qui attendent leur tour, posés au pied de la fronde
  const file = G.m.file.slice(R.peutTirer(G.m) ? 1 : 0);
  file.forEach((ty, k) => { const i5 = im[ty === 'p' ? 'pig_perche' : 'gold_perche'], s = OISEAUX[ty].r * 2.6; if (pret(i5)) c.drawImage(i5, R.REPOS.x - 62 - k * 34 - s / 2, R.SOL - s * i5.naturalHeight / i5.naturalWidth, s, s * i5.naturalHeight / i5.naturalWidth); });
  // la main du premier niveau : tirer vers l'arrière
  if (G.i === 0 && !G.dejaTire && !G.geste && !reduit) {
    const k = (t % 2.2) / 2.2, hx = R.REPOS.x - k * 110, hy = R.REPOS.y + k * 70;
    c.font = '60px system-ui'; c.globalAlpha = k < .9 ? 1 : 0; c.fillText('👆', hx - 18, hy + 50); c.globalAlpha = 1;
  }
}

// ---------- le démarrage ----------
boutonsSon();
window.__maknine = { get G() { return G; }, R, NIVEAUX, joue, carte, versMonde, get prog() { return prog; }, tire, setJoueur };
(async () => { const n = window.Famille && Famille.player ? Famille.player() : null; if (n) await setJoueur(n); })();
