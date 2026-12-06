// Fawanis (فوانيس) — le client : dessin (Canvas 2D), doigts et clavier, réseau (l'arbitre est api/fawanis.php), initiation solo.
import * as R from './regles.js';
import { Partie, Marcheur } from './local.js';

const $ = id => document.getElementById(id);
const API = '../api/fawanis.php';
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const MOTIF_IX = Object.fromEntries(R.MOTIFS.map((m, i) => [m.id, i]));
const lisse = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- son (Web Audio, débloqué au premier geste) ----------
let AC = null, sonOn = store.get('fawanis-son', true);
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
document.addEventListener('pointerdown', ac, { once: true, capture: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden && AC && AC.state !== 'running') AC.resume().catch(() => {}); });
function note(f, d = .15, type = 'triangle', vol = .12, quand = 0) {
  if (!sonOn) return; const A = ac(); if (!A) return;
  const t = A.currentTime + quand, o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g).connect(A.destination); o.start(t); o.stop(t + d + .05);
}
const SON = {
  tic: () => note(880, .06, 'sine', .08),
  ok: () => { note(660, .12); note(990, .18, 'triangle', .12, .1); },
  non: () => note(200, .2, 'sawtooth', .06),
  lanterne: () => [523, 659, 784, 1047].forEach((f, i) => note(f, .22, 'triangle', .1, i * .08)),
  cloche: () => { note(660, .9, 'sine', .14); note(990, .7, 'sine', .07, .02); note(660, .9, 'sine', .12, .5); },
  farce: () => { note(1200, .1, 'sine', .07); note(700, .35, 'sine', .07, .08); },
  panne: () => { for (let i = 0; i < 3; i++) note(220, .18, 'square', .05, i * .25); },
  gagne: () => [392, 523, 659, 784, 1047].forEach((f, i) => note(f, .3, 'triangle', .12, i * .12)),
  perd: () => [523, 440, 349, 262].forEach((f, i) => note(f, .3, 'sine', .1, i * .15)),
};
// ---------- voix (commentaire en arabe par défaut, comme les autres jeux) ----------
let voix = store.get('fawanis-voix', 'ar');
function dit(fr, ar) {
  if (voix === 'non' || !('speechSynthesis' in window) || (window.FamilleVoix && FamilleVoix.on && !FamilleVoix.on())) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(voix === 'ar' && ar ? ar : fr); u.lang = voix === 'ar' && ar ? 'ar-SA' : 'fr-FR'; speechSynthesis.speak(u); } catch (e) {}
}
function majBoutonsReglages() { $('bSon').textContent = sonOn ? '🔊' : '🔇'; $('bVoix').textContent = { ar: '🗣️ العربية', fr: '🗣️ Français', non: '🗣️ Sans voix' }[voix]; }
$('bSon').onclick = () => { sonOn = !sonOn; store.set('fawanis-son', sonOn); majBoutonsReglages(); SON.tic(); };
$('bVoix').onclick = () => { voix = { ar: 'fr', fr: 'non', non: 'ar' }[voix]; store.set('fawanis-voix', voix); majBoutonsReglages(); };
majBoutonsReglages();

// ---------- écrans et messages ----------
function ecran(id) { document.querySelectorAll('.ecran').forEach(e => e.classList.toggle('on', e.id === id)); }
function voile(id, on) { $(id).classList.toggle('on', !!on); }
let toastT = 0;
function toast(txt, ms = 3200) { const t = $('toast'); t.textContent = txt; t.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => { t.style.display = 'none'; }, ms); }
const nomDe = id => { const j = V && V.joueurs.find(p => p.id === id); return j ? j.nom : '?'; };
const motifDe = id => { const j = V && V.joueurs.find(p => p.id === id); return j ? MOTIF_IX[j.motif] || 0 : 0; };

// ---------- qui es-tu ? ----------
let monNom = store.get('fawanis-nom', null);
if (!monNom && window.Famille && Famille.player) { const p = Famille.player(); if (R.NOMS.includes(p)) monNom = p; }
function dessineNoms(pris = []) {
  const z = $('noms'); z.innerHTML = '';
  for (const n of R.NOMS) { const b = document.createElement('button'); b.textContent = n; b.className = n === monNom ? 'on' : ''; b.disabled = pris.includes(n); b.onclick = () => { monNom = n; store.set('fawanis-nom', n); dessineNoms(pris); SON.tic(); }; z.appendChild(b); }
}
dessineNoms();
const codeUrl = new URLSearchParams(location.search).get('code') || new URLSearchParams(location.search).get('table'); if (codeUrl) $('code').value = codeUrl.toUpperCase().slice(0, 4);

// ---------- le réseau ----------
let V = null, NET = null, INIT = null;
async function api(corps) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 7000);
  try { const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps), signal: ctl.signal, credentials: 'same-origin' });
    let j = null; try { j = await r.json(); } catch (e) {} return { s: r.status, j };
  } finally { clearTimeout(to); }
}
const aid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
class Net {
  constructor(code, cle) { this.code = code; this.cle = cle; this.file = []; this.enCours = false; this.err = 0; this.t = 0; this.stop = false; this.dirEnvoyee = [0, 0]; }
  action(act, cb) { this.file.push({ act, aid: aid(), cb }); this.vite(); }
  vite() { clearTimeout(this.t); if (!this.enCours) this.t = setTimeout(() => this.poll(), 0); }
  intervalle() { if (this.err) return Math.min(8000, 400 * 2 ** this.err); const ph = V && V.phase; return ph === 'jeu' ? 250 : ph === 'reunion' ? 500 : 1000; }
  async poll() {
    if (this.stop || this.enCours) return; this.enCours = true; clearTimeout(this.t);
    const a = this.file[0]; const dir = (V && V.phase === 'jeu' && V.etat === 'actif') ? dirJoueur() : null;
    const corps = { a: 'etat', code: this.code, cle: this.cle }; if (dir) { corps.dir = dir; this.dirEnvoyee = dir; } if (a) { corps.act = a.act; corps.aid = a.aid; }
    try {
      const r = await api(corps);
      if (r.s === 401 || r.s === 404) { this.stop = true; sortieSalle(r.j && r.j.message || 'Le salon est fermé.'); return; }
      if (r.s !== 200 || !r.j) throw new Error('http ' + r.s);
      this.err = 0; reseau(true);
      if (a) { this.file.shift(); if (a.cb) a.cb(r.j.refus); else if (r.j.refus) { toast('🙈 ' + r.j.refus.message); SON.non(); } }
      if (r.j.vue) appliquer(r.j.vue);
    } catch (e) { this.err = Math.min(this.err + 1, 5); reseau(false); }
    finally { this.enCours = false; if (!this.stop) this.t = setTimeout(() => this.poll(), this.file.length ? 0 : this.intervalle()); }
  }
}
// ---------- contre l'ordinateur : le même arbitre, dans la tablette (local.js) ----------
const pauseSolo = () => $('vAide').classList.contains('on') || $('vRole').classList.contains('on');
class SoloNet {
  constructor(o) { this.P = new Partie(o); this.stop = false; this.err = 0; this.der = performance.now(); this.it = setInterval(() => this.tic(), 100); }
  envoie() { if (!this.stop) appliquer(this.P.vue('j1')); }
  action(act, cb) {
    let r = null; try { this.P.action('j1', act); } catch (e) { if (!e.fw) throw e; r = { error: e.e, message: e.message }; }
    if (cb) cb(r); else if (r) { toast('🙈 ' + r.message); SON.non(); }
    this.envoie();
  }
  vite() {}
  tic() {
    if (this.stop) { clearInterval(this.it); return; }
    const now = performance.now(), dt = Math.min(0.25, (now - this.der) / 1000); this.der = now;
    if (document.hidden || pauseSolo()) return;
    const S = this.P.S, j = S.j.j1;
    if (S.phase === 'jeu' && j.etat === 'actif' && moi.ok && R.libre(moi.x, moi.y)) { j.x = moi.x; j.y = moi.y; j.dx = j.dy = 0; }   // ici, c'est l'écran qui fait marcher le joueur
    this.P.pas(dt); this.envoie();
  }
}
let soloRobots = store.get('fawanis-robots', 4), soloRole = store.get('fawanis-solo-role', 'hasard');
function dessineSolo() {
  const z = $('nbRobots'); z.innerHTML = '';
  for (let n = 3; n <= 7; n++) { const b = document.createElement('button'); b.textContent = n; b.className = n === soloRobots ? 'on' : ''; b.onclick = () => { soloRobots = n; store.set('fawanis-robots', n); dessineSolo(); SON.tic(); }; z.appendChild(b); }
  const y = $('soloRole'); y.innerHTML = '';
  for (const [k, l] of [['hasard', '🎲 Au hasard'], ['gardien', '🏮 Gardien'], ['farceur', '😜 Farceur']]) { const b = document.createElement('button'); b.textContent = l; b.className = k === soloRole ? 'on' : ''; b.onclick = () => { soloRole = k; store.set('fawanis-solo-role', k); dessineSolo(); SON.tic(); }; y.appendChild(b); }
}
dessineSolo();
$('bSolo').onclick = () => {
  ac(); $('errAcc').textContent = ''; if (!monNom) { $('errAcc').textContent = 'Choisis d\'abord ton prénom (en haut).'; $('noms').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  INIT = null; if (NET) NET.stop = true; V = null; phaseAvant = null; etatAvant = null; finVue = false;
  for (const k of Object.keys(autres)) delete autres[k];
  NET = new SoloNet({ nom: monNom, robots: soloRobots, role: soloRole }); NET.envoie();
};

function reseau(ok) { for (const id of ['reseau', 'reseauSalon']) { const e = $(id); if (!e) continue; e.textContent = ok ? '📶' : '📶 on se reconnecte…'; e.classList.toggle('ko', !ok); } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && NET) { NET.err = 0; NET.vite(); } });   // retour de Safari : on se resynchronise tout de suite
window.addEventListener('pageshow', () => { if (NET) NET.vite(); });

async function entrer(corps) {
  $('errAcc').textContent = '';
  if (!monNom) { $('errAcc').textContent = 'Choisis d\'abord ton prénom.'; return; }
  let r; try { r = await api(corps); } catch (e) { $('errAcc').textContent = 'Pas de réponse du serveur. Vérifie la connexion.'; return; }
  if (!r.j || r.s !== 200) { $('errAcc').textContent = (r.j && r.j.message) || 'Impossible pour l\'instant.'; SON.non(); return; }
  const code = r.j.vue.code; store.set('fawanis-salle', { code, cle: r.j.cle, nom: monNom, t: Date.now() });
  NET = new Net(code, r.j.cle); V = null; appliquer(r.j.vue); NET.vite();
}
$('bCree').onclick = () => entrer({ a: 'cree', nom: monNom });
$('bRejoint').onclick = () => { const c = $('code').value.trim().toUpperCase(); if (c.length !== 4) { $('errAcc').textContent = 'Le code a 4 lettres.'; return; } entrer({ a: 'rejoint', code: c, nom: monNom }); };
$('code').addEventListener('keydown', e => { if (e.key === 'Enter') $('bRejoint').click(); });
const reprise = store.get('fawanis-salle', null);
if (reprise && Date.now() - reprise.t < 3600e3) { $('reprise').style.display = 'flex'; $('bReprise').textContent = '↩ Revenir dans le salon ' + reprise.code; $('bReprise').onclick = () => { monNom = reprise.nom; entrer({ a: 'rejoint', code: reprise.code, nom: reprise.nom, cle: reprise.cle }); }; }
function sortieSalle(msg) {
  if (NET) NET.stop = true; NET = null; V = null; store.set('fawanis-salle', null);
  ['vRole', 'vTache', 'vReu', 'vFin'].forEach(v => voile(v, false)); ecran('accueil'); $('reprise').style.display = 'none'; $('errAcc').textContent = msg || '';
}
function quitter() { if (NET) { const n = NET; n.action({ k: 'quitte' }, () => {}); setTimeout(() => { n.stop = true; }, 600); } sortieSalle(''); }
$('bQuitteSalon').onclick = quitter; $('bFinQuitte').onclick = quitter;
$('bPret').onclick = () => { const moi = V && V.joueurs.find(p => p.id === V.moi); NET && NET.action({ k: 'pret', v: !(moi && moi.pret) }); SON.tic(); };
$('bLance').onclick = () => NET && NET.action({ k: 'demarre' });
$('bRevanche').onclick = () => NET && NET.action({ k: 'revanche' });
if (window.Famille && Famille.enPartie) Famille.enPartie(() => !!(NET && V && (V.phase === 'jeu' || V.phase === 'reunion')));

// ---------- appliquer l'état reçu ----------
let phaseAvant = null, etatAvant = null, eidVu = 0, reuCle = '', finVue = false;
const autres = {};      // positions affichées des autres (glissées vers la position reçue)
const moi = { x: R.DEPART.x, y: R.DEPART.y, ok: false };
function appliquer(v) {
  const ph = v.phase, avant = phaseAvant; V = v;
  if (ph === 'salon') { ecran('salon'); voile('vFin', false); finVue = false; salonVue(); }
  else ecran('jeu');
  if (ph !== 'salon' && avant !== ph) {
    if ((avant === 'salon' || avant === null || avant === 'fin') && (ph === 'jeu')) { eidVu = 0; moi.ok = false; finVue = false; voile('vFin', false); for (const k of Object.keys(autres)) delete autres[k]; montreRole(); }
    if (ph === 'reunion') { reuCle = ''; voile('vTache', false); SON.cloche(); dit('Réunion ! Tout le monde sur la Place.', 'اِجْتِمَاع ! الْجَمِيعُ إِلَى السَّاحَة'); }
    if (avant === 'reunion' && ph === 'jeu') { voile('vReu', false); moi.ok = false; }
  }
  if (v.etat === 'obs' && etatAvant === 'actif') { voile('vTache', false); SON.farce(); toast(v.raison === 'farce' ? '😴 Le Farceur t\'a endormi avec sa poudre de jasmin ! Tu regardes la suite.' : v.raison === 'vote' ? '🗳️ La médina a voté : tu pars dormir. Tu regardes la suite.' : '😴 Tu regardes la suite.', 5000); }
  phaseAvant = ph; etatAvant = v.etat;
  if (ph === 'salon') return;
  // positions
  const vus = new Set();
  for (const p of v.pos || []) {
    vus.add(p.id);
    if (p.id === v.moi) {
      const d = Math.hypot(p.x - moi.x, p.y - moi.y), arret = !dirJoueur(true);
      if (!moi.ok || d > 140 || ph !== 'jeu') { moi.x = p.x; moi.y = p.y; moi.ok = true; }
      else if (arret && d > 4) { moi.cx = p.x; moi.cy = p.y; }
      continue;
    }
    if (!autres[p.id]) autres[p.id] = { x: p.x, y: p.y }; autres[p.id].tx = p.x; autres[p.id].ty = p.y; autres[p.id].vu = performance.now();
  }
  for (const k of Object.keys(autres)) if (!vus.has(k)) delete autres[k];
  // événements publics
  for (const [id, txt] of (v.jeu && v.jeu.evts) || []) if (id > eidVu) { eidVu = id; if (id > 1 || !avant) toast(txt); if (/Panne/.test(txt)) SON.panne(); }
  hud();
  if (ph === 'reunion') reunionVue(); else voile('vReu', false);
  if (ph === 'fin' && !finVue) { finVue = true; finEcran(); }
}

// ---------- le salon ----------
function figCanvas(motif, etat = 'actif', w = 40, h = 52) { const c = document.createElement('canvas'); const d = Math.min(2, devicePixelRatio || 1); c.width = w * d; c.height = h * d; const x = c.getContext('2d'); x.scale(d, d); dessineFig(x, w / 2, h - 8, h / 2.6, motif, null, { dort: etat !== 'actif' }); return c; }
function carteJoueur(p, info) { const d = document.createElement('div'); d.className = 'jcarte' + (p.etat !== 'actif' ? ' obs' : ''); d.appendChild(figCanvas(MOTIF_IX[p.motif] || 0, p.etat)); const t = document.createElement('div'); t.innerHTML = `<div class="n"></div><div class="e"></div>`; t.querySelector('.n').textContent = p.nom; t.querySelector('.e').textContent = info; d.appendChild(t); return d; }
function salonVue() {
  $('codeGrand').textContent = V.code;
  const L = $('listeSalon'); L.innerHTML = '';
  for (const p of V.joueurs) L.appendChild(carteJoueur(p, (p.id === V.moi ? 'toi · ' : '') + (p.pret ? '✅ prêt' : '⏳ pas prêt') + (p.connecte ? '' : ' · 📵')));
  const moiJ = V.joueurs.find(p => p.id === V.moi); $('bPret').textContent = moiJ && moiJ.pret ? '✋ Pas encore prêt' : '✋ Je suis prêt';
  const n = V.joueurs.length, tous = V.joueurs.every(p => p.pret);
  $('bLance').style.display = V.hote ? '' : 'none'; $('bLance').disabled = !(n >= R.JOUEURS_MIN && n <= R.JOUEURS_MAX && tous);
  $('infoSalon').textContent = n < R.JOUEURS_MIN ? `Il faut au moins ${R.JOUEURS_MIN} joueurs (vous êtes ${n}).` : !tous ? 'On attend que tout le monde soit prêt.' : V.hote ? 'Tout le monde est prêt : lance la partie !' : 'Tout le monde est prêt : le créateur du salon va lancer la partie.';
}

// ---------- rôle ----------
function montreRole() {
  const f = V.role === 'farceur';
  $('roleTitre').textContent = f ? '😜 Tu es le Farceur !' : '🏮 Tu es un Gardien des lanternes';
  $('roleTxt').innerHTML = f
    ? '<b>Chut, c\'est un secret !</b><ol class="etapes"><li>🚶 Promène-toi et fais semblant de travailler près des postes.</li><li>👀 Trouve un Gardien <b>tout seul</b> (si quelqu\'un te voit, il le dira !).</li><li>😴 Colle-toi à lui et touche <b>Farce</b> (pas avant 30 s, puis toutes les 45 s).</li><li>⚙️ Au carrefour du milieu, bloque la <b>roue des lanternes</b> : plus personne ne peut travailler.</li><li>🗣️ En réunion, dis un endroit où tu n\'étais pas près de l\'endormi… et accuse quelqu\'un !</li></ol>'
    : '<b>Rallume la médina avant l\'aube.</b><ol class="etapes"><li>🕹️ Marche avec le rond (en bas à gauche) ou les flèches.</li><li>➡️ Suis les <b>flèches dorées</b> jusqu\'à tes 2 postes (cercles dorés).</li><li>✨ Touche le gros bouton <b>Faire la tâche</b> et réussis le petit jeu.</li><li>😴 Tu vois quelqu\'un endormi ? Approche-toi et touche <b>Signaler</b>.</li><li>👀 Regarde qui se promène sans travailler : c\'est peut-être le Farceur !</li></ol>';
  const c = $('cvRole').getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 160, 200); dessineFig(c, 80, 180, 62, motifDe(V.moi), null, {});
  voile('vRole', true); SON.lanterne();
  dit(f ? 'Tu es le Farceur. Chut, c\'est un secret !' : 'Tu es un Gardien des lanternes.', f ? 'أَنْتَ الْمُشَاكِس. صَهْ، إِنَّهُ سِرّ !' : 'أَنْتَ حَارِسُ الْفَوَانِيس');
  clearTimeout(montreRole.t);
}
$('bRoleOk').onclick = () => voile('vRole', false);
$('bAide').onclick = $('bAideJeu').onclick = () => { SON.tic(); voile('vAide', true); };
$('bAideOk').onclick = () => voile('vAide', false);
$('role').onclick = () => { if (V && V.role) toast(V.role === 'farceur' ? '😜 Tu es le Farceur (chut !)' : '🏮 Tu es un Gardien'); };

// ---------- le haut de l'écran ----------
function hud() {
  if (!V || !V.jeu) return;
  const J = V.jeu, reste = Math.max(0, J.duree - J.actif), m = Math.floor(reste / 60), s = Math.floor(reste % 60);
  $('temps').textContent = '🌙 ' + m + ':' + String(s).padStart(2, '0');
  $('progTxt').textContent = `🏮 ${J.progres} / ${J.objectif} lanternes` + (J.panne ? ` · ⚙️ panne ${Math.ceil(J.panne)} s` : '');
  $('progBar').style.width = Math.min(100, 100 * J.progres / Math.max(1, J.objectif)) + '%';
  if (V.solo) { $('reseau').textContent = '🤖 contre l\'ordinateur'; $('reseau').classList.remove('ko'); }
  $('role').textContent = V.etat !== 'actif' ? '😴 tu dors' : V.role === 'farceur' ? '😜 Farceur' : '🏮 Gardien';
  const T = $('taches'); const liste = V.taches || [];
  T.style.display = liste.length ? '' : 'none';
  T.innerHTML = '<b>Mes tâches</b>' + liste.map(t => `<div class="${t.faite ? 'ok' : ''}">${t.faite ? '✅' : '✨'} ${{ carreaux: 'Les carreaux', lanterne: 'La lanterne', fontaine: 'La fontaine' }[t.type]} · ${R.LIEUX[t.lieu].nom}</div>`).join('');
  $('obsBand').style.display = V.etat !== 'actif' && V.phase === 'jeu' ? 'block' : 'none';
  if (V.solo) $('obsBand').textContent = '😴 Tu dors… Tu vois toute la médina : regarde qui est le Farceur !';
  $('joy').style.display = $('bAct').parentElement.style.display = V.etat === 'actif' && V.phase !== 'fin' ? '' : 'none';
  $('bFarce').style.display = V.role === 'farceur' && V.etat === 'actif' ? '' : 'none';
}

// ---------- commandes : joystick, clavier ----------
const joy = { id: null, dx: 0, dy: 0 }, touches = new Set();
const J = $('joy'), JI = J.querySelector('i');
function joyMaj(e) { const r = J.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2); const n = Math.hypot(dx, dy); if (n > 1) { dx /= n; dy /= n; } joy.dx = dx; joy.dy = dy; JI.style.transform = `translate(${dx * 44}px,${dy * 44}px)`; }
J.addEventListener('pointerdown', e => { e.preventDefault(); joy.id = e.pointerId; J.setPointerCapture(e.pointerId); joyMaj(e); NET && NET.vite(); });
J.addEventListener('pointermove', e => { if (e.pointerId === joy.id) joyMaj(e); });
const joyFin = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.dx = joy.dy = 0; JI.style.transform = ''; NET && NET.vite(); };
J.addEventListener('pointerup', joyFin); J.addEventListener('pointercancel', joyFin); J.addEventListener('lostpointercapture', joyFin);
window.addEventListener('blur', () => { touches.clear(); joy.dx = joy.dy = 0; JI.style.transform = ''; });
const CLES = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyQ: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyZ: [0, -1], KeyS: [0, 1] };
window.addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return;
  if (CLES[e.code]) { touches.add(e.code); e.preventDefault(); NET && NET.vite(); }
  if ((e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') && !$('vTache').classList.contains('on') && !$('vReu').classList.contains('on')) { e.preventDefault(); $('bAct').click(); }
  if (e.code === 'KeyF') $('bFarce').click();
});
window.addEventListener('keyup', e => { if (CLES[e.code]) { touches.delete(e.code); NET && NET.vite(); } });
// La direction voulue (null si on ne bouge pas, ou si une fenêtre est ouverte)
function dirJoueur(brut) {
  let dx = joy.dx, dy = joy.dy; for (const k of touches) { dx += CLES[k][0]; dy += CLES[k][1]; }
  const n = Math.hypot(dx, dy); if (n < 0.15) return brut ? null : [0, 0];
  if ($('vTache').classList.contains('on') || $('vRole').classList.contains('on') || $('vAide').classList.contains('on')) return brut ? null : [0, 0];
  return n > 1 ? [dx / n, dy / n] : [dx, dy];
}

// ---------- l'action du moment ----------
let actionCourante = null;
function proches() {
  if (!V || V.phase !== 'jeu' || V.etat !== 'actif') return null;
  const p = { x: moi.x, y: moi.y }, d = q => R.distance(p, q);
  for (const m of V.marq || []) if (d(m) <= R.PORTEE_SIGNAL) return { lbl: '🚨 Signaler', go: () => NET.action({ k: 'signale', m: m.id }) };
  if (V.role === 'gardien' && V.jeu.panne && d(R.PANNE_POINT) <= R.PORTEE) return { lbl: '🔧 Réparer la roue', go: () => NET.action({ k: 'repare' }, r => { if (!r) { SON.ok(); toast('🔧 La roue repart !'); } else toast('🙈 ' + r.message); }) };
  for (const t of V.taches || []) if (!t.faite && d(t) <= R.PORTEE) return { lbl: '✨ Faire la tâche', go: () => ouvreTache(t) };
  if (V.role === 'farceur' && d(R.PANNE_POINT) <= R.PORTEE) { const r = V.farceur ? V.farceur.panne : 0; return { lbl: V.jeu.panne ? '⚙️ La roue est bloquée' : r > 0 ? `⚙️ Bloquer (${Math.ceil(r)} s)` : '⚙️ Bloquer la roue', off: !!V.jeu.panne || r > 0, go: () => NET.action({ k: 'panne' }) }; }
  if (d(R.CLOCHE) <= R.PORTEE_CLOCHE) {
    const J = V.jeu, off = J.cloche || J.reunions >= J.reunionsMax || J.reunionReste > 0;
    return { lbl: J.cloche ? '🔔 Déjà sonnée' : J.reunions >= J.reunionsMax ? '🔔 Plus de réunion' : J.reunionReste > 0 ? `🔔 Dans ${Math.ceil(J.reunionReste)} s` : '🔔 Sonner la cloche', off, go: () => NET.action({ k: 'cloche' }) };
  }
  return null;
}
$('bAct').onclick = () => { ac(); if (INIT) return initAction(); if (actionCourante && !actionCourante.off) { SON.tic(); actionCourante.go(); } };
function cibleFarce() {
  if (!V || V.role !== 'farceur' || V.etat !== 'actif' || V.phase !== 'jeu') return null;
  let mieux = null, dm = 1e9; for (const [id, a] of Object.entries(autres)) { const d = Math.hypot(a.x - moi.x, a.y - moi.y); if (d < dm) { dm = d; mieux = id; } }
  return dm <= R.PORTEE_FARCE ? mieux : null;
}
$('bFarce').onclick = () => { const c = cibleFarce(); if (!c || !V.farceur || V.farceur.farce > 0) { SON.non(); return; } NET.action({ k: 'farce', c }, r => { if (!r) { SON.farce(); toast('😴 Pschitt ! ' + nomDe(c) + ' s\'endort…'); } else toast('🙈 ' + r.message); }); };
function majBoutons() {
  if (INIT) return;
  const a = proches(); actionCourante = a; const b = $('bAct');
  b.textContent = a ? a.lbl : '·'; b.disabled = !a || !!a.off; b.classList.toggle('pret', !!a && !a.off);
  if (V && V.role === 'farceur' && V.farceur) { const f = $('bFarce'), c = cibleFarce(), r = V.farceur.farce; f.textContent = r > 0 ? `😴 ${Math.ceil(r)} s` : '😴 Farce'; f.disabled = !c || r > 0; f.classList.toggle('pret', !!c && r <= 0); }
}

// ---------- les tâches (les petits jeux) ----------
let tache = null;
function ouvreTache(t) {
  const d = R.defi(t.type, t.graine); tache = { t, d, val: null };
  $('tErr').textContent = ''; const Z = $('tZone'); Z.innerHTML = '';
  if (t.type === 'carreaux') {
    $('tTitre').textContent = '🔷 Les carreaux ' + R.PRES_LIEU[t.lieu];
    $('tAide').textContent = 'Recopie le modèle : touche les carreaux pour les allumer ou les éteindre.';
    tache.val = '000000000'.split('');
    const mod = document.createElement('div'); mod.className = 'grille modele'; for (const c of d.but) { const b = document.createElement('b'); if (c === '1') b.className = 'on'; mod.appendChild(b); }
    const g = document.createElement('div'); g.className = 'grille';
    for (let i = 0; i < 9; i++) { const b = document.createElement('button'); b.setAttribute('aria-label', 'carreau ' + (i + 1)); b.onclick = () => { tache.val[i] = tache.val[i] === '1' ? '0' : '1'; b.classList.toggle('on', tache.val[i] === '1'); SON.tic(); }; g.appendChild(b); }
    const fl = document.createElement('div'); fl.textContent = '➜'; fl.style.fontSize = '34px';
    Z.append(mod, fl, g);
  } else if (t.type === 'lanterne') {
    $('tTitre').textContent = '🏮 La lanterne'; $('tAide').textContent = 'Règle la flamme avec ◀ et ▶ jusqu\'à la marque dorée ▼.';
    tache.val = d.depart;
    const f = document.createElement('div'); f.className = 'flamme';
    const maj = () => { f.innerHTML = ''; for (let i = 0; i < 9; i++) { const b = document.createElement('i'); b.style.height = (24 + i * 12) + 'px'; if (i <= tache.val) b.className = 'cur'; if (i === d.but) b.classList.add('but'); f.appendChild(b); } };
    const moins = document.createElement('button'); moins.className = 'gros'; moins.textContent = '◀'; moins.onclick = () => { tache.val = Math.max(0, tache.val - 1); maj(); SON.tic(); };
    const plus = document.createElement('button'); plus.className = 'gros'; plus.textContent = '▶'; plus.onclick = () => { tache.val = Math.min(8, tache.val + 1); maj(); SON.tic(); };
    maj(); Z.append(moins, f, plus);
  } else {
    $('tTitre').textContent = '⛲ La fontaine'; $('tAide').textContent = 'Touche chaque vasque pour verser l\'eau jusqu\'au trait doré (on recommence après 3).';
    tache.val = [0, 0, 0, 0];
    const vs = document.createElement('div'); vs.className = 'vasques';
    for (let i = 0; i < 4; i++) {
      const b = document.createElement('button'); b.className = 'vasque'; b.setAttribute('aria-label', 'vasque ' + (i + 1));
      b.innerHTML = `<div class="eau"></div><div class="trait"></div><div class="lbl"></div>`;
      const maj = () => { b.querySelector('.eau').style.height = (tache.val[i] * 30) + 'px'; b.querySelector('.trait').style.bottom = (+d.but[i] * 30) + 'px'; b.querySelector('.lbl').textContent = tache.val[i] + ' / ' + d.but[i]; };
      b.onclick = () => { tache.val[i] = (tache.val[i] + 1) % 4; maj(); SON.tic(); }; maj(); vs.appendChild(b);
    }
    Z.append(vs);
  }
  voile('vTache', true);
}
function reponseTache() { return tache.t.type === 'carreaux' ? tache.val.join('') : tache.t.type === 'lanterne' ? String(tache.val) : tache.val.join(''); }
$('tFerme').onclick = () => { voile('vTache', false); tache = null; };
$('tValide').onclick = () => {
  if (!tache) return; const rep = reponseTache(), t = tache.t;
  if (!R.verifie(t.type, t.graine, rep)) { $('tErr').textContent = 'Pas tout à fait… Regarde bien le modèle !'; SON.non(); return; }
  if (INIT) { voile('vTache', false); tache = null; return initTacheFaite(); }
  $('tValide').disabled = true;
  NET.action({ k: 'tache', p: t.id, r: rep }, refus => {
    $('tValide').disabled = false;
    if (refus) { $('tErr').textContent = refus.message; SON.non(); return; }
    voile('vTache', false); tache = null; SON.lanterne(); toast('🏮 Une lanterne de plus s\'allume !');
  });
};

// ---------- la réunion ----------
let choixMsg = null;
function texteMsg(m, p) {
  const M = R.MESSAGES[m]; let i = 0;
  return M.t.replace(/\{(\w+)\}/g, (_, k) => { const v = p[i++]; return k === 'lieu' ? (M.t.includes('près') ? R.PRES_LIEU[v] : R.AU_LIEU[v]) : nomDe(v); });
}
function reunionVue() {
  const r = V.reu; if (!r) return; voile('vReu', true);
  $('rTitre').textContent = r.motif === 'signal' ? `🚨 ${nomDe(r.par)} a trouvé ${nomDe(r.victime)} endormi(e)` + (r.lieu ? ' ' + R.AU_LIEU[r.lieu] : '') : `🔔 ${nomDe(r.par)} a sonné la cloche`;
  const total = r.phase === 'parle' ? R.DISCUSSION : r.phase === 'vote' ? R.VOTE : R.RESULTAT;
  $('rSous').textContent = r.phase === 'parle' ? `💬 On discute (${Math.ceil(r.reste)} s) : dis où tu étais, ce que tu as vu.` : r.phase === 'vote' ? `🗳️ On vote (${Math.ceil(r.reste)} s) : qui est le Farceur ? Ou « passer ».` : '📜 Le résultat';
  $('rCompte').style.width = Math.max(0, 100 * r.reste / total) + '%';
  // les joueurs
  const L = $('rJoueurs'); L.innerHTML = '';
  for (const p of V.joueurs) {
    if (p.parti && p.etat !== 'actif') continue;
    const info = p.etat !== 'actif' ? '😴 endormi' : r.phase === 'vote' ? (r.aVote.includes(p.id) ? '✔ a voté' : '…') : r.phase === 'resultat' && r.res ? `🗳️ ${(r.res.compte || {})[p.id] || 0}` : (p.id === V.moi ? 'toi' : '');
    const c = carteJoueur(p, info);
    if (r.phase === 'vote' && V.etat === 'actif' && !r.monVote && p.etat === 'actif') { c.onclick = () => voter(p.id); c.title = 'Voter pour ' + p.nom; }
    if (r.monVote === p.id) c.classList.add('choisi');
    L.appendChild(c);
  }
  // les messages
  const F = $('rFil'), cle = r.msgs.length + r.phase;
  if (cle !== reuCle) {
    F.innerHTML = r.msgs.length ? '' : '<p class="petit">Personne n\'a encore parlé.</p>';
    for (const [pid, m, p] of r.msgs) { const e = document.createElement('p'); const b = document.createElement('b'); b.textContent = nomDe(pid) + ' : '; e.append(b, texteMsg(m, p)); F.appendChild(e); }
    F.scrollTop = 1e6;
    if (r.phase === 'resultat' && r.res) { const e = document.createElement('p'); e.style.color = '#ffe08a'; e.style.fontWeight = '800';
      e.textContent = r.res.sort ? `🗳️ ${nomDe(r.res.sort)} part dormir.` : `🗳️ Personne ne part (« passer » : ${r.res.passer}).`; F.appendChild(e); if (reuCle.indexOf('resultat') < 0) dit(e.textContent.replace('🗳️ ', ''), r.res.sort ? '' : 'لَا أَحَدَ يَخْرُج'); }
    reuCle = cle;
    outilsReunion();
  }
  if (r.phase === 'vote') outilsReunion(true);
}
function outilsReunion(voteSeul) {
  const r = V.reu, O = $('rOutils'); if (voteSeul && O.dataset.ph === 'vote' + (r.monVote || '')) return; O.innerHTML = ''; O.dataset.ph = r.phase + (r.monVote || '');
  if (V.etat !== 'actif') { O.innerHTML = '<p class="petit">😴 Tu dors : tu regardes, sans parler ni voter.</p>'; return; }
  if (r.phase === 'parle') {
    const z = document.createElement('div'); z.className = 'modeles';
    if (!choixMsg) R.MESSAGES.forEach((M, i) => { const b = document.createElement('button'); b.textContent = M.t.replace('{lieu}', '…').replace('{joueur}', '…'); b.onclick = () => { choixMsg = { m: i, p: [] }; suiteMsg(); }; z.appendChild(b); });
    else {
      const besoin = R.MESSAGES[choixMsg.m].p[choixMsg.p.length];
      const opts = besoin === 'lieu' ? R.ORDRE_LIEUX.map(k => [k, R.LIEUX[k].nom]) : V.joueurs.filter(p => p.id !== V.moi).map(p => [p.id, p.nom]);
      opts.forEach(([v, l]) => { const b = document.createElement('button'); b.textContent = l; b.onclick = () => { choixMsg.p.push(v); suiteMsg(); }; z.appendChild(b); });
      const x = document.createElement('button'); x.textContent = '✖'; x.onclick = () => { choixMsg = null; outilsReunion(); }; z.appendChild(x);
    }
    O.appendChild(z);
  } else if (r.phase === 'vote') {
    if (r.monVote) { O.innerHTML = `<p>✔ Tu as voté${r.monVote === 'passer' ? ' : passer' : ''}. On attend les autres…</p>`; return; }
    const p = document.createElement('p'); p.className = 'petit'; p.textContent = 'Touche un joueur pour voter contre lui, ou :';
    const b = document.createElement('button'); b.className = 'btn'; b.textContent = '⏭ Passer'; b.onclick = () => voter('passer');
    O.append(p, b);
  }
}
function suiteMsg() {
  const M = R.MESSAGES[choixMsg.m];
  if (choixMsg.p.length < M.p.length) return outilsReunion();
  const c = choixMsg; choixMsg = null;
  if (INIT) { initMsg(c); outilsReunion(); return; }
  NET.action({ k: 'msg', m: c.m, p: c.p }, refus => { if (refus) toast('🙈 ' + refus.message); reuCle = ''; });
  outilsReunion();
}
function voter(c) { SON.tic(); if (INIT) return initVote(c); NET.action({ k: 'vote', c }, refus => { if (refus) toast('🙈 ' + refus.message); }); }

// ---------- la fin ----------
function finEcran() {
  const F = V.fin, gardiens = F.gagnant === 'gardiens', moiGagne = (V.role === 'farceur') !== gardiens;
  const txt = { 'gardiens-vote': 'Le Farceur a été démasqué par le vote !', 'gardiens-taches': 'Toutes les lanternes nécessaires sont allumées : la médina brille jusqu\'à l\'aube !',
    'farceur-temps': 'L\'aube est arrivée avant que les lanternes soient rallumées.', 'farceur-nombre': 'Il ne reste plus assez de Gardiens éveillés.', 'farceur-parti': 'Le Farceur a quitté la partie.' }[F.motif];
  $('fTitre').textContent = gardiens ? '🏮 Les Gardiens gagnent !' : '😜 Le Farceur gagne !';
  $('fTxt').textContent = txt + (moiGagne ? ' Bravo, tu as gagné !' : ' Ce sera pour la prochaine fois !');
  const L = $('fRoles'); L.innerHTML = '';
  for (const p of V.joueurs) if (F.roles[p.id]) L.appendChild(carteJoueur(p, F.roles[p.id] === 'farceur' ? '😜 le Farceur' : '🏮 Gardien'));
  $('bRevanche').style.display = V.hote ? '' : 'none'; $('fInfo').textContent = V.hote ? '' : 'Le créateur du salon peut lancer une revanche (même code).';
  voile('vReu', false); voile('vTache', false); voile('vFin', true);
  if (moiGagne) SON.gagne(); else SON.perd();
  dit(gardiens ? 'Les Gardiens gagnent !' : 'Le Farceur gagne !', gardiens ? 'فَازَ الْحُرَّاس !' : 'فَازَ الْمُشَاكِس !');
  sauveStats(moiGagne);
}
function sauveStats(gagne) {
  const qui = (window.Famille && Famille.player && Famille.player()) || monNom; if (!qui) return;
  const k = 'fawanis:' + qui, sv = store.get(k, { parties: 0, victoires: 0, farceur: 0, gardien: 0 });
  sv.parties++; if (gagne) sv.victoires++; sv[V.role === 'farceur' ? 'farceur' : 'gardien']++; sv.t = Date.now(); store.set(k, sv);
  if (window.Famille) { try { Famille.track('fawanis', qui, [k]); if (gagne) Famille.score('fawanis', 'victoires', sv.victoires, qui).catch(() => {}); } catch (e) {} }
}

// ---------- le dessin ----------
const cv = $('cv'), ctx = cv.getContext('2d');
let DPR = 1, CW = 0, CH = 0;
function taille() { DPR = Math.min(2, devicePixelRatio || 1); CW = cv.clientWidth; CH = cv.clientHeight; cv.width = Math.round(CW * DPR); cv.height = Math.round(CH * DPR); }
window.addEventListener('resize', taille); window.addEventListener('orientationchange', () => setTimeout(taille, 200));
// motifs des figurines
const PAT = R.MOTIFS.map(m => { const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'); x.fillStyle = m.c; x.fillRect(0, 0, 16, 16); x.strokeStyle = x.fillStyle = 'rgba(255,244,220,.85)'; x.lineWidth = 2;
  switch (m.id) {
    case 'rayures': x.fillRect(0, 2, 16, 3); x.fillRect(0, 10, 16, 3); break;
    case 'points': x.beginPath(); x.arc(4, 4, 2, 0, 7); x.arc(12, 12, 2, 0, 7); x.fill(); break;
    case 'zigzag': x.beginPath(); x.moveTo(0, 10); x.lineTo(4, 4); x.lineTo(8, 10); x.lineTo(12, 4); x.lineTo(16, 10); x.stroke(); break;
    case 'vagues': x.beginPath(); x.moveTo(0, 8); x.quadraticCurveTo(4, 2, 8, 8); x.quadraticCurveTo(12, 14, 16, 8); x.stroke(); break;
    case 'etoiles': x.font = '10px sans-serif'; x.fillText('★', 2, 10); break;
    case 'chevrons': x.beginPath(); x.moveTo(0, 12); x.lineTo(8, 4); x.lineTo(16, 12); x.stroke(); break;
    case 'cercles': x.beginPath(); x.arc(8, 8, 4, 0, 7); x.stroke(); break;
    case 'carres': x.strokeRect(4, 4, 8, 8); break;
  } return c; });
const patCache = new WeakMap();
// Une figurine de poterie : un petit vase avec une tête ronde, émaillé de sa couleur et de son motif.
function dessineFig(c, x, y, s, mi, nom, o = {}) {
  const m = R.MOTIFS[mi] || R.MOTIFS[0];
  c.save(); c.translate(x, y);
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, 0, s * .75, s * .22, 0, 0, 7); c.fill();
  if (o.dort) { c.rotate(-1.25); c.translate(s * .2, -s * .1); }
  const b = o.bond || 0; c.translate(0, -b);
  const corps = new Path2D(); corps.moveTo(-s * .28, -s * 1.25); corps.bezierCurveTo(-s * .95, -s * .95, -s * .9, -s * .05, -s * .45, 0); corps.lineTo(s * .45, 0); corps.bezierCurveTo(s * .9, -s * .05, s * .95, -s * .95, s * .28, -s * 1.25); corps.closePath();
  let p = patCache.get(c); if (!p) { p = PAT.map(cn => c.createPattern(cn, 'repeat')); patCache.set(c, p); }
  c.fillStyle = m.c; c.fill(corps); c.save(); c.clip(corps); c.globalAlpha = .55; c.fillStyle = p[mi] || m.c; c.translate(-s, -s * 1.4); c.scale(s / 18, s / 18); c.fillRect(0, 0, 40, 40); c.restore();
  const lum = c.createLinearGradient(-s, 0, s, 0); lum.addColorStop(0, 'rgba(255,255,255,.28)'); lum.addColorStop(.45, 'rgba(255,255,255,0)'); lum.addColorStop(1, 'rgba(0,0,0,.25)'); c.fillStyle = lum; c.fill(corps);
  c.lineWidth = Math.max(1, s * .07); c.strokeStyle = 'rgba(60,30,10,.7)'; c.stroke(corps);
  // col et tête en terre cuite
  c.fillStyle = '#c9773e'; c.beginPath(); c.ellipse(0, -s * 1.27, s * .3, s * .1, 0, 0, 7); c.fill();
  c.beginPath(); c.arc(0, -s * 1.62, s * .4, 0, 7); const t = c.createRadialGradient(-s * .12, -s * 1.75, s * .05, 0, -s * 1.62, s * .42); t.addColorStop(0, '#f2b27a'); t.addColorStop(1, '#b8642c'); c.fillStyle = t; c.fill(); c.stroke();
  c.fillStyle = m.c; c.beginPath(); c.arc(0, -s * 1.86, s * .3, Math.PI * 1.05, Math.PI * 1.95); c.fill();   // petite calotte de sa couleur
  c.fillStyle = '#2a160a';
  if (o.dort) { c.lineWidth = s * .06; c.beginPath(); c.moveTo(-s * .2, -s * 1.6); c.lineTo(-s * .06, -s * 1.6); c.moveTo(s * .06, -s * 1.6); c.lineTo(s * .2, -s * 1.6); c.strokeStyle = '#2a160a'; c.stroke(); }
  else { c.beginPath(); c.arc(-s * .13, -s * 1.6, s * .055, 0, 7); c.arc(s * .13, -s * 1.6, s * .055, 0, 7); c.fill(); c.beginPath(); c.arc(0, -s * 1.5, s * .1, .2, Math.PI - .2); c.lineWidth = s * .04; c.strokeStyle = '#2a160a'; c.stroke(); }
  c.restore();
  if (o.dort && o.zzz) { c.fillStyle = '#cfe2ff'; c.font = `800 ${s * .6}px Nunito`; c.fillText('z', x + s * .8, y - s * 1.2); c.font = `800 ${s * .45}px Nunito`; c.fillText('z', x + s * 1.15, y - s * 1.6); }
  if (nom) { c.font = `800 ${Math.max(11, s * .5)}px Nunito`; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(10,15,35,.85)'; c.strokeText(nom, x, y - s * 2.2); c.fillStyle = '#fff4dc'; c.fillText(nom, x, y - s * 2.2); c.textAlign = 'start'; }
}
// La carte est dessinée une fois, à 1 unité = 1 pixel.
const CARTE = document.createElement('canvas'); CARTE.width = R.W; CARTE.height = R.H;
(function carte() {
  const c = CARTE.getContext('2d'); let s = 77;
  const h = () => (s = (s * 48271) % 2147483647) / 2147483647;
  c.fillStyle = '#5e3a1e'; c.fillRect(0, 0, R.W, R.H);
  for (let i = 0; i < 420; i++) { c.fillStyle = `rgba(${110 + h() * 40},${66 + h() * 26},${32 + h() * 16},.35)`; c.fillRect(Math.round(h() * 40) * 40, Math.round(h() * 25) * 40, 40 + Math.round(h() * 2) * 40, 40 + Math.round(h()) * 40); }   // toits des maisons
  for (let i = 0; i < 60; i++) { const x = h() * R.W, y = h() * R.H; if (R.libre(x, y)) continue; c.fillStyle = '#f2ead8'; c.beginPath(); c.arc(x, y, 10 + h() * 12, 0, 7); c.fill(); c.fillStyle = 'rgba(0,0,0,.15)'; c.beginPath(); c.arc(x + 4, y + 4, 8, 0, 7); c.fill(); }   // coupoles
  for (const z of R.RUES) {
    c.fillStyle = z.id === 'raccourci' ? '#9a6a3a' : '#d9b37c'; c.fillRect(z.x, z.y, z.w, z.h);
    c.strokeStyle = 'rgba(80,45,15,.5)'; c.lineWidth = 3; c.strokeRect(z.x + 1.5, z.y + 1.5, z.w - 3, z.h - 3);
    if (z.id === 'raccourci') { c.strokeStyle = 'rgba(60,30,10,.5)'; c.lineWidth = 2; for (let x = z.x + 10; x < z.x + z.w; x += 22) { c.beginPath(); c.moveTo(x, z.y); c.lineTo(x, z.y + z.h); c.stroke(); } }
    else for (let i = 0; i < z.w * z.h / 900; i++) { c.fillStyle = 'rgba(120,80,40,.18)'; c.fillRect(z.x + h() * z.w, z.y + h() * z.h, 6, 4); }
  }
  const SOL = { place: ['#2f6fbf', '#f2ead8'], four: ['#b5562e', '#cf7a48'], toits: ['#efe7d6', '#e2d6bc'], atelier: ['#1f4f8f', '#e8f0ff'], fontaine: ['#159a9a', '#bff0ec'], jardin: ['#4f8f3a', '#6fae4e'] };
  for (const k of R.ORDRE_LIEUX) {
    const L = R.LIEUX[k], [a, b] = SOL[k]; c.fillStyle = b; c.fillRect(L.x, L.y, L.w, L.h);
    for (let x = L.x; x < L.x + L.w; x += 40) for (let y = L.y; y < L.y + L.h; y += 40) {
      c.fillStyle = a; c.globalAlpha = k === 'jardin' ? .25 + h() * .3 : .55;
      if (k === 'place' || k === 'atelier' || k === 'fontaine') { c.beginPath(); c.moveTo(x + 20, y + 4); c.lineTo(x + 36, y + 20); c.lineTo(x + 20, y + 36); c.lineTo(x + 4, y + 20); c.fill(); }
      else if (k === 'four') { if (((x + y) / 40) % 2 === 0) c.fillRect(x, y, 40, 40); }
      else if (k === 'jardin') { c.beginPath(); c.arc(x + 20, y + 20, 14, 0, 7); c.fill(); }
      else { c.fillRect(x + 2, y + 2, 36, 36); }
    }
    c.globalAlpha = 1; c.strokeStyle = 'rgba(60,30,10,.65)'; c.lineWidth = 5; c.strokeRect(L.x + 2.5, L.y + 2.5, L.w - 5, L.h - 5);
    c.font = "800 22px 'Baloo 2', Nunito"; c.lineWidth = 5; c.strokeStyle = 'rgba(30,18,8,.8)'; c.strokeText(L.nom, L.x + 14, L.y + 30); c.fillStyle = '#ffe08a'; c.fillText(L.nom, L.x + 14, L.y + 30);
  }
  if (true) { const z = R.RUES.find(r => r.id === 'raccourci'); c.font = '800 15px Nunito'; c.fillStyle = '#fff4dc'; c.fillText('passerelle (raccourci)', z.x + 70, z.y + 38); }
  // décor : arbres du jardin, fontaine, four
  const F = R.LIEUX.fontaine; c.fillStyle = '#8fdcf0'; c.beginPath(); c.arc(F.x + 170, F.y + 140, 42, 0, 7); c.fill(); c.strokeStyle = '#e8f8ff'; c.lineWidth = 6; c.stroke();
  const Fo = R.LIEUX.four; c.fillStyle = '#7a3a1a'; c.beginPath(); c.arc(Fo.x + 150, Fo.y + 150, 40, Math.PI, 0); c.fill(); c.fillStyle = '#ffb347'; c.beginPath(); c.arc(Fo.x + 150, Fo.y + 150, 18, Math.PI, 0); c.fill();
  const Ja = R.LIEUX.jardin; for (const [dx, dy] of [[60, 170], [240, 150], [150, 110]]) { c.fillStyle = '#2f6a2a'; c.beginPath(); c.arc(Ja.x + dx, Ja.y + dy, 26, 0, 7); c.fill(); c.fillStyle = '#ff9f2a'; c.beginPath(); c.arc(Ja.x + dx + 8, Ja.y + dy - 6, 5, 0, 7); c.fill(); }
})();
// les lanternes de la médina : elles s'allument avec la progression de l'équipe
const LANTERNES = [[250, 140], [760, 60], [1000, 238], [1350, 400], [1100, 780], [500, 780], [250, 420], [800, 400], [500, 500], [1100, 500], [800, 640], [430, 238]];
function dessineIcone(c, t, x, y, s, fait) {
  c.save(); c.translate(x, y);
  if (t === 'carreaux') { for (let i = 0; i < 4; i++) { c.fillStyle = i % 3 ? '#2f8fd8' : '#ffe08a'; c.fillRect(-s + (i % 2) * s, -s + (i >> 1) * s, s - 2, s - 2); } }
  else if (t === 'lanterne') { c.fillStyle = '#7a4a1a'; c.fillRect(-s * .5, -s, s, s * 1.8); c.fillStyle = fait ? '#ffd24a' : '#3a2a20'; c.fillRect(-s * .35, -s * .8, s * .7, s * 1.3); }
  else if (t === 'fontaine') { c.fillStyle = '#6fd0ff'; c.beginPath(); c.ellipse(0, 0, s, s * .6, 0, 0, 7); c.fill(); c.strokeStyle = '#e8f8ff'; c.lineWidth = 3; c.stroke(); }
  else if (t === 'roue') { c.strokeStyle = '#ffe08a'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, s, 0, 7); c.stroke(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + performance.now() / (V && V.jeu && V.jeu.panne ? 1e9 : 900); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * s, Math.sin(a) * s); c.stroke(); } }
  else if (t === 'cloche') { c.fillStyle = '#e0a020'; c.beginPath(); c.moveTo(-s * .8, s * .5); c.quadraticCurveTo(-s * .7, -s, 0, -s); c.quadraticCurveTo(s * .7, -s, s * .8, s * .5); c.closePath(); c.fill(); c.fillStyle = '#7a4a10'; c.beginPath(); c.arc(0, s * .55, s * .2, 0, 7); c.fill(); }
  c.restore();
}
const nuit = document.createElement('canvas');
function boucle(tms) {
  requestAnimationFrame(boucle);
  if (!$('jeu').classList.contains('on')) return;
  if (cv.width !== Math.round(cv.clientWidth * DPR) || !CW) taille();
  const dt = Math.min(0.05, (tms - (boucle.t || tms)) / 1000); boucle.t = tms;
  // je me déplace tout de suite sur mon écran (le serveur suit et corrige)
  const enJeu = V && V.phase === 'jeu' && V.etat === 'actif';
  if (enJeu) {
    const d = dirJoueur(true);
    if (d) { [moi.x, moi.y] = R.deplace(moi.x, moi.y, d[0], d[1], dt); moi.cx = null; moi.pas = (moi.pas || 0) + dt; }
    else if (moi.cx != null) { moi.x += (moi.cx - moi.x) * .2; moi.y += (moi.cy - moi.y) * .2; if (Math.hypot(moi.cx - moi.x, moi.cy - moi.y) < .5) moi.cx = null; }
  }
  for (const a of Object.values(autres)) { if (a.tx == null) continue; const k = Math.min(1, dt * 9); a.x += (a.tx - a.x) * k; a.y += (a.ty - a.y) * k; }
  majBoutons();
  // caméra
  const vue = Math.min(CW / 980, CH / 700) * DPR, cx = moi.x, cy = moi.y;
  const ox = cv.width / 2 - cx * vue, oy = cv.height / 2 - cy * vue;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#0d1430'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(vue, 0, 0, vue, ox, oy);
  ctx.drawImage(CARTE, 0, 0);
  const lit = V && V.jeu ? Math.round(LANTERNES.length * V.jeu.progres / Math.max(1, V.jeu.objectif)) : 0;
  LANTERNES.forEach(([x, y], i) => dessineIcone(ctx, 'lanterne', x, y, 10, i < lit));
  dessineIcone(ctx, 'roue', R.PANNE_POINT.x, R.PANNE_POINT.y, 26);
  if (V && V.jeu && V.jeu.panne) { ctx.strokeStyle = `rgba(255,60,60,${.5 + .4 * Math.sin(tms / 150)})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(R.PANNE_POINT.x, R.PANNE_POINT.y, 40, 0, 7); ctx.stroke(); }
  dessineIcone(ctx, 'cloche', R.CLOCHE.x, R.CLOCHE.y + 10, 20);
  const mesT = (V && V.taches) || [];
  for (const p of R.POSTES) { const t = mesT.find(q => q.id === p.id); dessineIcone(ctx, p.type, p.x, p.y, 13, t && t.faite);
    if (t && !t.faite) { ctx.strokeStyle = `rgba(255,214,90,${.6 + .4 * Math.sin(tms / 200)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, 30, 0, 7); ctx.stroke(); } }
  for (const m of (V && V.marq) || []) { dessineFig(ctx, m.x, m.y, 20, motifDe(m.pid), nomDe(m.pid), { dort: true, zzz: true }); }
  // les autres, puis moi
  const liste = Object.entries(autres).map(([id, a]) => ({ id, x: a.x, y: a.y, moving: Math.hypot(a.tx - a.x, a.ty - a.y) > 2 }));
  if (V && (V.etat === 'actif' || V.phase === 'fin')) liste.push({ id: V.moi, x: moi.x, y: moi.y, moving: !!dirJoueur(true), moi: true });
  liste.sort((a, b) => a.y - b.y);
  for (const p of liste) dessineFig(ctx, p.x, p.y, 23, motifDe(p.id), nomDe(p.id), { bond: p.moving && !lisse ? Math.abs(Math.sin(tms / 110)) * 3 : 0 });
  // la nuit : seule la lumière de ma lanterne et les lanternes allumées éclairent
  if (nuit.width !== cv.width || nuit.height !== cv.height) { nuit.width = cv.width; nuit.height = cv.height; }
  const n = nuit.getContext('2d'); n.setTransform(1, 0, 0, 1, 0, 0); n.globalCompositeOperation = 'source-over'; n.clearRect(0, 0, nuit.width, nuit.height);
  n.fillStyle = V && V.etat !== 'actif' && V.phase === 'jeu' ? 'rgba(6,10,30,.55)' : 'rgba(6,10,30,.86)'; n.fillRect(0, 0, nuit.width, nuit.height);
  n.globalCompositeOperation = 'destination-out'; n.setTransform(vue, 0, 0, vue, ox, oy);
  const trou = (x, y, r, a) => { const g = n.createRadialGradient(x, y, r * .35, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); n.fillStyle = g; n.beginPath(); n.arc(x, y, r, 0, 7); n.fill(); };
  if (V && (V.etat === 'actif' || V.phase === 'fin')) trou(moi.x, moi.y, R.VUE, 1);
  LANTERNES.forEach(([x, y], i) => { if (i < lit) trou(x, y, 120, .8); });
  if (INIT) trou(R.POSTE.atelier1.x, R.POSTE.atelier1.y, 90, .9);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(nuit, 0, 0);
  // flèches vers mes tâches hors de l'écran
  if (enJeu) for (const t of mesT) if (!t.faite) {
    const sx = t.x * vue + ox, sy = t.y * vue + oy, m = 60 * DPR;
    if (sx > m && sx < cv.width - m && sy > m && sy < cv.height - m) continue;
    const a = Math.atan2(sy - cv.height / 2, sx - cv.width / 2), rx = cv.width / 2 - m, ry = cv.height / 2 - m, k = Math.min(rx / Math.abs(Math.cos(a) || 1e-6), ry / Math.abs(Math.sin(a) || 1e-6));
    ctx.save(); ctx.translate(cv.width / 2 + Math.cos(a) * k, cv.height / 2 + Math.sin(a) * k); ctx.rotate(a); ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = '#3a2300'; ctx.lineWidth = 3 * DPR;
    ctx.beginPath(); ctx.moveTo(22 * DPR, 0); ctx.lineTo(-12 * DPR, -14 * DPR); ctx.lineTo(-12 * DPR, 14 * DPR); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
}
requestAnimationFrame(boucle);

// ---------- l'initiation (seul, sans serveur) ----------
const FAUX = [{ id: 'n', nom: 'Nour', motif: 'points' }, { id: 'y', nom: 'Yasmine', motif: 'vagues' }, { id: 'f', nom: 'Farès', motif: 'chevrons' }];
$('bInit').onclick = () => {
  ac(); if (!monNom) monNom = 'Amine';
  INIT = { etape: 0 }; if (NET) NET.stop = true; NET = null; moi.x = R.DEPART.x; moi.y = R.DEPART.y; moi.ok = true;
  for (const k of Object.keys(autres)) delete autres[k];
  autres.n = { x: 700, y: 760, tx: 700, ty: 760 }; autres.y = { x: 900, y: 760, tx: 900, ty: 760 }; autres.f = { x: 800, y: 700, tx: 800, ty: 700 };
  // Nour, Yasmine et Farès se promènent dans la médina (avant, ils restaient plantés sur la Place)
  INIT.marche = Object.fromEntries(Object.entries(autres).map(([k, a]) => [k, Object.assign(new Marcheur(a.x, a.y, 0.6), { pause: Math.random() })]));
  V = { phase: 'jeu', moi: 'moi', role: 'gardien', etat: 'actif', code: '—', hote: false,
    joueurs: [{ id: 'moi', nom: monNom, motif: 'rayures', etat: 'actif' }, ...FAUX.map(f => ({ ...f, etat: 'actif' }))],
    jeu: { actif: 0, duree: 120, progres: 0, objectif: 1, panne: null, reunions: 0, reunionsMax: 1, reunionReste: 0, cloche: false, evts: [] },
    taches: [{ id: 'atelier1', type: 'carreaux', lieu: 'atelier', x: R.POSTE.atelier1.x, y: R.POSTE.atelier1.y, graine: 4242, faite: false }], pos: [], marq: [] };
  phaseAvant = 'jeu'; etatAvant = 'actif'; ecran('jeu'); hud();
  initEtape('🕹️ Glisse le doigt sur le rond (ou les flèches) pour marcher. Suis la flèche dorée jusqu\'à l\'Atelier !', 'Va jusqu\'à l\'Atelier en suivant la flèche dorée.');
  clearInterval(INIT.t); INIT.t = setInterval(initTic, 250);
};
function initEtape(txt, parle) { toast(txt, 60000); if (parle) dit(parle); }
function initTic() {
  if (!INIT) return;
  if (INIT.etape === 0 && R.distance(moi, R.POSTE.atelier1) <= R.PORTEE) { INIT.etape = 1; initEtape('✨ Tu y es ! Touche le bouton « Faire la tâche ».', 'Bravo ! Touche le bouton : faire la tâche.'); }
  if (INIT.etape === 1 && R.distance(moi, R.POSTE.atelier1) > R.PORTEE + 20) { INIT.etape = 0; initEtape('↩ Reviens près du poste doré de l\'Atelier.'); }
  const b = $('bAct');
  if (INIT.etape <= 1) { const ok = INIT.etape === 1; b.textContent = ok ? '✨ Faire la tâche' : '·'; b.disabled = !ok; b.classList.toggle('pret', ok); }
  if (INIT.etape < 3) for (const [k, m] of Object.entries(INIT.marche || {})) {
    if (m.pause > 0) { m.pause -= .25; continue; }
    if (m.but && R.distance(m, m.but) < 12) { m.but = null; m.pause = 1.5 + Math.random() * 3; continue; }   // arrivé : il s'arrête un peu
    if (!m.but) { const L = R.LIEUX[R.ORDRE_LIEUX[Math.floor(Math.random() * 6)]]; m.va({ x: L.x + 60 + Math.random() * (L.w - 120), y: L.y + 60 + Math.random() * (L.h - 120) }); }
    m.pas(.25); autres[k].tx = m.x; autres[k].ty = m.y;
  }
  if (INIT.etape === 3 && V.reu) { V.reu.reste = Math.max(0, V.reu.reste - .25); initReuTic(); reunionVue(); }
}
function initAction() { if (INIT.etape === 1) ouvreTache(V.taches[0]); }
function initTacheFaite() {
  V.taches[0].faite = true; V.jeu.progres = 1; hud(); SON.lanterne(); INIT.etape = 2;
  initEtape('🏮 Super ! Une lanterne s\'allume. Maintenant, une réunion pour t\'entraîner…', 'Super ! Maintenant, une réunion pour t\'entraîner.');
  setTimeout(() => { if (!INIT) return; INIT.etape = 3; INIT.script = 0; V.phase = 'reunion'; SON.cloche();
    V.reu = { motif: 'cloche', par: 'n', victime: null, lieu: null, phase: 'parle', reste: 25, msgs: [], aVote: [], monVote: null, res: null }; reuCle = ''; reunionVue();
    toast('💬 Lis ce que disent les autres, puis envoie un message (choisis une phrase).', 8000); }, 2500);
}
const SCRIPT = [['n', 0, ['jardin']], ['f', 0, ['jardin']], ['y', 1, ['f', 'four']], ['n', 4, ['y']], ['f', 5, []]];
function initReuTic() {
  const r = V.reu; INIT.k = (INIT.k || 0) + 1;
  if (r.phase === 'parle' && INIT.script < SCRIPT.length && INIT.k % 12 === 0) { r.msgs.push(SCRIPT[INIT.script++]); reuCle = ''; SON.tic(); }
  if (r.phase === 'parle' && r.reste <= 0) { r.phase = 'vote'; r.reste = 30; toast('🗳️ Nour et Farès disent tous les deux qu\'ils étaient au Jardin, mais Nour n\'y a vu personne… et Yasmine a vu Farès près du Four ! Touche le joueur que tu soupçonnes.', 12000); dit('Qui est le Farceur ? Touche le joueur que tu soupçonnes.'); }
  if (r.phase === 'vote' && r.reste <= 0 && !r.monVote) initVote('passer');
}
function initMsg(c) { V.reu.msgs.push(['moi', c.m, c.p]); reuCle = ''; }
function initVote(c) {
  const r = V.reu; if (r.monVote) return; r.monVote = c; r.aVote = ['moi', 'n', 'y', 'f'];
  const votes = { moi: c, n: 'f', y: 'f', f: 'y' }; const res = R.resultatVote(votes); r.res = { sort: res.sort, compte: res.compte, passer: res.passer }; r.phase = 'resultat'; r.reste = 8; reuCle = ''; reunionVue();
  INIT.etape = 4; clearInterval(INIT.t);
  setTimeout(() => {
    voile('vReu', false); const bien = c === 'f';
    $('fTitre').textContent = bien ? '🎓 Bravo, tu as trouvé !' : '🎓 C\'était Farès !';
    $('fTxt').textContent = (bien ? 'Farès disait être au Jardin, mais Nour n\'y a vu personne et Yasmine l\'a vu près du Four : c\'était lui le Farceur. ' : 'Farès disait être au Jardin, mais Nour n\'y a vu personne et Yasmine l\'a vu près du Four. Écoute bien ce que chacun raconte ! ')
      + 'Tu sais jouer ! Essaie « Jouer contre l\'ordinateur », ou crée un salon avec la famille (4 à 8 joueurs).';
    $('fRoles').innerHTML = ''; for (const p of V.joueurs) $('fRoles').appendChild(carteJoueur(p, p.id === 'f' ? '😜 le Farceur' : '🏮 Gardien'));
    $('bRevanche').style.display = 'none'; $('fInfo').textContent = ''; $('bFinQuitte').textContent = '🏠 Retour'; voile('vFin', true);
    if (bien) SON.gagne(); dit(bien ? 'Bravo, tu as trouvé le Farceur !' : 'C\'était Farès, le Farceur !');
    $('bFinQuitte').onclick = () => { INIT = null; V = null; $('bFinQuitte').textContent = '🏠 Quitter'; $('bFinQuitte').onclick = quitter; voile('vFin', false); $('toast').style.display = 'none'; ecran('accueil'); };
  }, 4000);
}

window.__fawanis = { get V() { return V; }, get NET() { return NET; }, get INIT() { return INIT; }, moi, autres, R, proches };
