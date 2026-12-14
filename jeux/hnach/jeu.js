/* Hnach (حنش) : le dessin, les commandes, les menus, la personnalisation, les missions, les trophées, la partie contre la machine.
   Règles : regles.js (testées en Node : docs/hnach/test-regles.mjs) ; machine : ia.js. */
import { CFG, MODES, BONUS, nouveauMonde, ajouteSerpent, renait, pas, rayon, classement, score, scoreEquipe, avance, departDroit, posePerle, retirePerle, rangeCorps, joueLocal, tombe, prendBonus } from './regles.js';
import { Reseau } from './reseau.js';
import { pensent } from './ia.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const IMG = new URL('./img/', import.meta.url).href, AV = new URL('../avatars/', import.meta.url).href, MAISON = new URL('../maison/', import.meta.url).href;
const store = { get(k, d){ try{ const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } }, set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} } };
const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- la personnalisation ---------- */
export const COULEURS = ['#ff4d6d', '#ff9f1c', '#ffd23f', '#7bd84a', '#2ec4b6', '#3fa7ff', '#5b6cff', '#b15cff', '#ff6ec7', '#ffffff', '#f4d6a0', '#8c5a3c', '#1b1b2f', '#c0c0c0', '#e0b84a', '#00e0ff'];
export const MOTIFS = { rayures:'Rayures', anneaux:'Anneaux', uni:'Uni à points', degrade:'Dégradé', zellige:'Zellige' };
export const YEUX = { ronds:'Ronds', rigolos:'Rigolos', coeurs:'Cœurs', etoiles:'Étoiles', lunettes:'Lunettes noires' };
// les accessoires : n = niveau qu'il faut avoir (récompenses seulement pour faire joli)
export const ACC = {
  aucun:{ n:0, t:'Rien' }, chechia:{ n:1, t:'Chéchia', src:MAISON + 'c_chechia.webp' }, jasmin:{ n:2, t:'Jasmin', src:MAISON + 'c_machmoum.webp' },
  noeud:{ n:3, t:'Nœud', src:IMG + 'a_noeud.webp' }, casquette:{ n:4, t:'Casquette', src:IMG + 'a_casquette.webp' }, paille:{ n:5, t:'Chapeau de paille', src:MAISON + 'c_paille.webp' },
  bonnet:{ n:0, noel:true, t:'Bonnet de Noël', src:IMG + 'a_bonnet.webp' }, couronne:{ n:8, t:'Couronne', src:IMG + 'a_couronne.webp' },
};
export const THEMES = { noel:{ n:'🎄 La médina sous la neige', bord:'#ff5a5a', noel:true }, medina:{ n:'🌙 La médina la nuit', bord:'#3fa7ff' }, tozeur:{ n:'🌴 L\'oasis de Tozeur', bord:'#7bd84a' }, sahara:{ n:'✨ Le ciel du Sahara', bord:'#b15cff' } };
const FAM = { essil:'Essil', salma:'Salma', amine:'Amine', anis:'Anis', imen:'Imen', nour:'Nour', yasmine:'Yasmine', fares:'Farès' };
const noelSaison = () => { const d = new Date(), m = d.getMonth(); return /[?&]noel=1/.test(location.search) || (!/[?&]noel=0/.test(location.search) && (m === 11 || (m === 0 && d.getDate() <= 6))); };
/* 10/12 : Hnach à Noël (du 1er décembre au 6 janvier) : l'arène « La médina sous la neige » (sol ComfyUI sol_noel), la neige qui tombe,
   une guirlande qui clignote sur le bord, des sapins dehors, les grelots, et les bonus déguisés (sucres d'orge, cadeau). */
const estNoel = () => G && G.theme === 'noel';
const NOEL_IMG = { bonbons:MAISON + 'sucres_orge.webp', pasteque:MAISON + 'pile_cadeaux.webp' }, NOEL_NOM = { bonbons:['Les sucres d’orge', '🍭'], pasteque:['Le paquet cadeau', '🎁'] };
const imgBonus = k => IM[(estNoel() && NOEL_IMG[k]) || IMG + 'b_' + k + '.webp'];
const SAPINS = [MAISON + 'sapin_blanc.webp', MAISON + 'sapin_petit.webp'];
if(noelSaison()) document.body.classList.add('noel');
const BOTS = ['Am Salah', 'Khalti Fatma', 'Hédi', 'Leïla', 'Béchir', 'Rim', 'Moncef', 'Zohra', 'Taher', 'Fella', 'Slim', 'Najet', 'Habib', 'Sonia', 'Kamel', 'Hela',
  'Ridha', 'Mongia', 'Lotfi', 'Wafa', 'Chokri', 'Samia', 'Fethi', 'Dorra', 'Nabil', 'Aziza', 'Mourad', 'Jamila', 'Sami', 'Nadia'];
const CHAPEAUX = ['🎩', '👒', '🧢', '👑', '🎓', '🤠', '🪖', '⛑️', '🎀', '🌼'];
const CHAPEAUX_NOEL = ['🎅', '🦌', '⛄', '🎄', '⭐'];
const BLAGUES = ['Miam miam !', 'Je suis le roi des perles !', 'Attention, j\'arrive !', 'Ouh là là !', 'Hop hop hop !', 'J\'ai faim !', 'Qui veut des bonbons ?', 'Je suis tout mou !', 'Yalla, on y va !', 'Ça chatouille !'];
const OUPS = ['Aïe aïe aïe !', 'Oups !', 'Pas juste !', 'Je reviens !', 'Ma queue !'];

/* ---------- les images ---------- */
const IM = {}; const charge = src => IM[src] || (IM[src] = Object.assign(new Image(), { src, decoding:'async' }));
const pret = im => im && im.complete && im.naturalWidth > 0;
for(const k in BONUS) charge(IMG + 'b_' + k + '.webp');
for(const k in ACC) if(ACC[k].src) charge(ACC[k].src);

// les disques du corps (un par couleur), ombrés, et une lueur par couleur pour le boost
const DT = 64, DISQ = new Map(), LUEUR = new Map();
function disque(c){
  let d = DISQ.get(c); if(d) return d;
  d = document.createElement('canvas'); d.width = d.height = DT; const x = d.getContext('2d'), r = DT / 2;
  let g = x.createRadialGradient(r * .7, r * .62, r * .08, r, r, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.18, c); g.addColorStop(.75, c); g.addColorStop(1, ombre(c));
  x.fillStyle = g; x.beginPath(); x.arc(r, r, r - 1, 0, 6.29); x.fill();
  x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2; x.stroke(); DISQ.set(c, d); return d;
}
function lueur(c){
  let d = LUEUR.get(c); if(d) return d; d = document.createElement('canvas'); d.width = d.height = 96; const x = d.getContext('2d');
  const g = x.createRadialGradient(48, 48, 4, 48, 48, 48); g.addColorStop(0, c + 'cc'); g.addColorStop(.5, c + '44'); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(0, 0, 96, 96); LUEUR.set(c, d); return d;
}
function ombre(c){ const n = parseInt(c.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; const f = v => Math.round(v * .45).toString(16).padStart(2, '0'); return '#' + f(r) + f(g) + f(b); }
function mele(a, b, u){ const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); const m = (s) => Math.round(((A >> s) & 255) * (1 - u) + ((B >> s) & 255) * u); return '#' + ((1 << 24) + (m(16) << 16) + (m(8) << 8) + m(0)).toString(16).slice(1); }
const PERLES = ['#ff4d6d', '#ff9f1c', '#ffe14d', '#59d96b', '#3fc7ff', '#6b7bff', '#d66bff', '#ff7ad1'];
const PERLE = PERLES.map(c => { const k = document.createElement('canvas'); k.width = k.height = 40; const x = k.getContext('2d');
  let g = x.createRadialGradient(20, 20, 1, 20, 20, 20); g.addColorStop(0, c + 'ee'); g.addColorStop(.35, c + '66'); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(0, 0, 40, 40);
  g = x.createRadialGradient(17, 17, 1, 20, 20, 7); g.addColorStop(0, '#ffffff'); g.addColorStop(.4, c); g.addColorStop(1, c); x.fillStyle = g; x.beginPath(); x.arc(20, 20, 6.5, 0, 6.29); x.fill(); return k; });

/* ---------- les sons : les bruitages ElevenLabs déjà sur le site, sinon fabriqués par le navigateur ---------- */
let AC = null; const ac = () => { if(!AC){ try{ AC = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){} } if(AC && AC.state === 'suspended') AC.resume(); return AC; };
let sonOn = store.get('hnach-son', true);
function ton(f, d, type = 'sine', v = .1, f2 = 0, t0 = 0){ if(!sonOn) return; const a = ac(); if(!a) return; const t = a.currentTime + t0, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if(f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + .05); }
const BRUIT = {}; let sonsCharges = false;
const SONS = new URL('../sons/', import.meta.url).href, HOUMA = new URL('../houma/son.php', import.meta.url).href;
function chargeSon(k, url){ const a = ac(); if(!a) return; fetch(url).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, ko) => { const p = a.decodeAudioData(b, ok, ko); if(p && p.catch) p.catch(() => {}); })).then(buf => { BRUIT[k] = buf; if(k === 'amb' && G && !G.W.fini) ambiance(true); }).catch(() => {}); }
function sons(){ if(sonsCharges) return; sonsCharges = true;
  chargeSon('miam', SONS + 'jasmin-piece.mp3'); chargeSon('gros', SONS + 'jasmin-gemme.mp3'); chargeSon('tombe', SONS + 'jasmin-ecrase.mp3'); chargeSon('perdu', SONS + 'jasmin-chute.mp3');
  chargeSon('victoire', SONS + 'jasmin-victoire.mp3'); chargeSon('bonus', SONS + 'jasmin-bonus.mp3'); chargeSon('nait', SONS + 'jasmin-portail.mp3'); chargeSon('boost', SONS + 'jasmin-saut.mp3');
  for(const [k, n] of [['aimant', 'aimant1'], ['feux', 'feux1'], ['hoho', 'hoho1'], ['gel', 'gel1'], ['ballon', 'ballon1'], ['pouet', 'pouet1'], ['vent', 'vent1'], ['gobe', 'gobe1'], ['amb', 'hnachamb1'], ['ambNoel', 'noelzar1'], ['grelot', 'grelot1']]) chargeSon(k, HOUMA + '?n=' + n); }
let ambS = null;
function ambiance(on){ const a = AC; if(ambS){ try{ ambS.stop(); }catch(e){} ambS = null; } const B = estNoel() && BRUIT.ambNoel ? BRUIT.ambNoel : BRUIT.amb; if(!on || !sonOn || !a || !B) return;
  ambS = a.createBufferSource(); const g = a.createGain(); g.gain.value = .16; ambS.buffer = B; ambS.loop = true; ambS.connect(g); g.connect(a.destination); ambS.start(); }
addEventListener('pointerdown', () => { const a = ac(); if(!a) return; try{ const b = a.createBuffer(1, 1, 22050), s = a.createBufferSource(); s.buffer = b; s.connect(a.destination); s.start(); }catch(e){} }, true);
function bruit(k, v = .8, vit = 1, max = 3){ if(!sonOn) return true; const a = ac(), b = BRUIT[k]; if(!a || !b) return false; const s = a.createBufferSource(), g = a.createGain(), t = a.currentTime, m = Math.min(b.duration / vit, max);
  g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + Math.max(0, m - .2)); g.gain.linearRampToValueAtTime(0, t + m); s.buffer = b; s.playbackRate.value = vit; s.connect(g); g.connect(a.destination); s.start(t); s.stop(t + m + .05); return true; }
let miamT = 0, miamN = 0;
const SON = {
  miam(gros){ const t = performance.now(); if(t - miamT < 110) return; miamT = t; miamN = (miamN + 1) % 6; if(bruit(gros ? 'gros' : 'miam', gros ? .4 : .22, 1 + miamN * .06, .45)) return; ton(720 + miamN * 70, .06, 'sine', .05); },
  tombe(){ if(bruit('tombe', .9, 1, 1.2)) return; ton(1600, .1, 'square', .05, 500); },
  perdu(){ if(bruit('perdu', .8, 1, 2.4)) return; ton(440, .25, 'triangle', .12, 220); ton(330, .4, 'triangle', .1, 160, .2); },
  gagne(){ if(bruit('victoire', .8)) return; [523, 659, 784, 1047, 1319].forEach((f, i) => ton(f, .35, 'triangle', .12, 0, i * .11)); },
  bonus(k){ const m = { aimant:'aimant', feux:'feux', ballon:'ballon', escargot:'gel', chameau:'pouet', bonbons:'hoho', pasteque:'gobe' }[k];
    if(m && bruit(m, .7, 1, 2)) return; if(bruit('bonus', .7, 1, 2)) return; [784, 988, 1319].forEach((f, i) => ton(f, .25, 'triangle', .1, 0, i * .09)); },
  nait(){ bruit('nait', .6, 1, 1.1); },
  boost(){ if(bruit('boost', .4, 1.2, .6)) return; ton(220, .25, 'sawtooth', .03, 520); },
  vent(){ if(bruit('vent', .7, 1, 4)) return; ton(120, 1.2, 'sawtooth', .04, 60); },
  tap(){ ton(660, .06, 'sine', .08); },
};

/* ---------- le commentaire : en arabe par défaut (voix Mohammad), en français ou coupé ---------- */
let langue = store.get('hnach-langue', 'ar');
const PHRASES = {
  go:['C\'est parti ! Mange les perles !', 'يَا اللهْ! كُلِ اللَّآلِئَ!'], tombe:['Bravo ! {n} est tombé !', 'بْرَافُو! سَقَطَ {n}!'],
  perdu:['Oh non ! On repart !', 'أُوه! نُعَاوِدُو مِنْ جْدِيدْ!'], fin:['C\'est fini ! Bravo !', 'اِنْتَهَتِ اللُّعْبَةُ! بْرَافُو!'], record:['Nouveau record !', 'رَقْمٌ قِيَاسِيٌّ جَدِيدٌ!'],
  encercle:['Encerclé ! {n} est tombé !', 'حَاصَرْتَ {n}!'], premier:['Tu es le plus grand serpent !', 'أَنْتَ أَكْبَرُ حْنَشْ!'], bonus:['{n} !', '{n}!'], tempete:['Attention ! La tempête de sable arrive !', 'اِنْتَبِهْ! الْعَاصِفَةُ قَادِمَةٌ!'],
  gagne:['Tu as gagné !', 'رَبِحْتَ!'], niveau:['Niveau {n} !', 'الْمُسْتَوَى {n}!'], equipe:['Ton équipe a gagné !', 'فَرِيقُكَ رَبِحَ!'] };
const BONUS_AR = { aimant:'الْمِغْنَاطِيسُ', bouclier:'الدِّرْعُ', the:'شَايْ بِالنَّعْنَاعْ', harissa:'الْهَرِيسَة', pasteque:'الدَّلَّاعْ', ballon:'الْبَالُونْ', bonbons:'الْحَلْوَى', escargot:'الْحَلْزُونْ', feux:'الْمَفَرْقَعَاتْ', chameau:'الْجَمَلْ' };
let parleT = 0;
function dit(k, n = '', fort = false, nar = null){ if(langue === 'off') return; const t = performance.now(); if(!fort && t - parleT < 2400) return; parleT = t;
  try{ if(!('speechSynthesis' in window)) return; speechSynthesis.cancel(); const [fr, ar] = PHRASES[k]; const u = new SpeechSynthesisUtterance(langue === 'ar' ? ar.replace('{n}', nar ?? n) : fr.replace('{n}', n)); u.lang = langue === 'ar' ? 'ar' : 'fr-FR'; speechSynthesis.speak(u); }catch(e){} }

/* ---------- la sauvegarde ---------- */
let joueur = null, sv = null, mode = store.get('hnach-mode', 'classique');
const cle = () => 'hnach:' + joueur;
const neuf = () => ({ skin:{ c:['#3fa7ff', '#ffd23f'], motif:'rayures', yeux:'ronds', acc:'aucun', visage:false }, theme:'medina', xp:0, niveau:1, best:{}, parties:0, kills:0, perles:0, bonus:0,
  trophees:[], mis:null, victoires:{}, t:0 });
function sauve(){ if(!joueur) return; sv.t = Date.now(); store.set(cle(), sv); }
const xpNiveau = n => 100 + 50 * (n - 1);
async function setJoueur(n){
  joueur = n; sv = Object.assign(neuf(), store.get(cle(), {}) || {}); const k = n.toLowerCase();
  if(!store.get(cle(), null)){ const coul = { essil:['#1f3c88', '#d7263d'], salma:['#1f6b44', '#5aaedc'], amine:['#ff8c1a', '#fff1bf'], anis:['#0f766e', '#f4d6a0'], imen:['#b4235a', '#ffd23f'] }[k]; if(coul) sv.skin.c = coul; }
  if(window.Famille && Famille.track){ Famille.track('hnach', n, [cle()]); try{ const r = await Famille.load('hnach', n), d = r && r[cle()]; if(d && joueur === n && (d.t || 0) > (sv.t || 0)){ sv = Object.assign(neuf(), d); store.set(cle(), sv); } }catch(e){} }
  if(k === 'amine' && !store.get('hnach-mode', null)) mode = 'rigolo';
  missions(); menu();
}
async function choisir(){
  if(!window.Famille) return null;
  const n = await Famille.choosePlayer({ title:'Qui joue ?', cancel:!!joueur, extra:[{ name:'Anis', color:'#0f766e', emoji:'🧔' }, { name:'Imen', color:'#b4235a', emoji:'👩' }], avatar:k => `<img src="${AV}${k.name.toLowerCase()}.webp" alt="" onerror="this.remove()">` });
  if(n) await setJoueur(n); return n;
}
const petit = () => joueur && joueur.toLowerCase() === 'amine';

/* ---------- les missions du jour et les trophées ---------- */
const POOL = [
  ['perles200', '🟡', 'Mange 200 perles', 200, g => g.perles], ['perles500', '🟡', 'Mange 500 perles en tout aujourd\'hui', 500, g => g.perles],
  ['masse200', '🐍', 'Atteins une masse de 200', 200, g => g.masseMax], ['masse500', '🐉', 'Atteins une masse de 500', 500, g => g.masseMax],
  ['survie3', '⏱️', 'Reste en vie 3 minutes d\'affilée', 180, g => g.survie], ['kills3', '💥', 'Fais tomber 3 serpents', 3, g => g.kills], ['kills1', '💥', 'Fais tomber un serpent', 1, g => g.kills], ['encercle', '🌀', 'Encercle un serpent (fais une boucle autour de lui)', 1, g => g.encercle],
  ['bonus5', '🎁', 'Attrape 5 bonus (mode rigolo)', 5, g => g.bonus], ['ballon', '🎈', 'Envole-toi avec le ballon', 1, g => g.b_ballon], ['chameau', '🐪', 'Deviens le chameau glouton', 1, g => g.b_chameau],
  ['tempete', '🌪️', 'Joue une partie de tempête', 1, g => g.m_tempete], ['equipes', '👫', 'Joue une partie en équipe', 1, g => g.m_equipes], ['boost30', '💨', 'Fonce 30 secondes en tout', 30, g => g.boostT],
];
const PETIT_OK = ['encercle', 'perles200', 'masse200', 'kills1', 'bonus5', 'ballon', 'chameau', 'equipes', 'boost30'];
const auj = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
function missions(){
  if(sv.mis && sv.mis.j === auj()) return;
  let h = 5381; for(const c of auj() + joueur) h = (h * 33 + c.charCodeAt(0)) >>> 0;
  const L = POOL.filter(m => !petit() || PETIT_OK.includes(m[0])), pris = [];
  for(let essai = 0; pris.length < 3; essai++){ h = (Math.imul(h, 1103515245) + 12345) >>> 0; const m = L[(h >>> 8) % L.length][0]; if(!pris.includes(m)) pris.push(m); else if(essai > 50) pris.push(L.find(x => !pris.includes(x[0]))[0]); }
  sv.mis = { j:auj(), l:pris, p:{}, ok:[], cumul:{} }; sauve();
}
// les progrès d'une partie comptent pour les missions (certaines se cumulent dans la journée)
function avanceMissions(g){
  missions(); const faits = [], cumul = ['perles500', 'boost30', 'bonus5'];
  for(const id of sv.mis.l){ if(sv.mis.ok.includes(id)) continue; const m = POOL.find(x => x[0] === id); let v = m[4](g) || 0;
    if(cumul.includes(id)){ sv.mis.cumul[id] = (sv.mis.cumul[id] || 0) + v; v = sv.mis.cumul[id]; }
    sv.mis.p[id] = Math.max(sv.mis.p[id] || 0, v); if(sv.mis.p[id] >= m[3]){ sv.mis.ok.push(id); faits.push(m); } }
  return faits;
}
export const TROPHEES = [
  ['premiere', '💥', 'Premier serpent tombé', s => s.kills >= 1], ['m500', '🐍', 'Masse 500', s => (s.masseMax || 0) >= 500], ['m1000', '🐉', 'Masse 1 000', s => (s.masseMax || 0) >= 1000],
  ['tempete', '🌪️', 'Gagner une tempête', s => (s.victoires.tempete || 0) >= 1], ['equipe', '🏆', 'Gagner en équipe', s => (s.victoires.equipes || 0) >= 1],
  ['bonus10', '🎁', '10 bonus dans une partie', s => (s.bonusMax || 0) >= 10], ['survie5', '⏱️', '5 minutes en vie', s => (s.survieMax || 0) >= 300], ['niveau10', '⭐', 'Niveau 10', s => s.niveau >= 10],
  ['dix', '🔟', '10 serpents tombés en tout', s => s.kills >= 10], ['lasso', '🌀', 'Encercler un serpent', s => (s.encercle || 0) >= 1], ['mille', '🟡', '1 000 perles en tout', s => s.perles >= 1000],
];

/* ---------- le menu ---------- */
let editeur = false;
function menu(){
  document.body.classList.remove('jeu'); montre('menu'); boutonLangue();
  const s = sv || neuf();
  $('who').innerHTML = joueur ? `<img src="${AV}${joueur.toLowerCase()}.webp" alt="" onerror="this.remove()">${esc(joueur)}` : 'Qui joue ?';
  $('niveau').innerHTML = joueur ? `<b>Niveau ${s.niveau}</b><div class="barre"><i style="width:${Math.min(100, s.xp / xpNiveau(s.niveau) * 100)}%"></i></div><small>${s.xp} / ${xpNiveau(s.niveau)} XP</small>` : '';
  document.querySelectorAll('.mode').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
  if(joueur && noelSaison() && !s.noelVu){ s.noelVu = 1; s.theme = 'noel'; sauve(); }
  if(s.theme === 'noel' && !noelSaison()) s.theme = 'medina';
  $('themes').innerHTML = Object.entries(THEMES).filter(([k, t]) => !t.noel || noelSaison()).map(([k, t]) => `<button class="pill${s.theme === k ? ' on' : ''}" data-th="${k}">${t.n}</button>`).join('');
  if(joueur){ missions();
    $('missions').innerHTML = s.mis.l.map(id => { const m = POOL.find(x => x[0] === id), v = Math.min(m[3], s.mis.p[id] || 0), ok = s.mis.ok.includes(id);
      return `<li class="${ok ? 'ok' : ''}"><span class="e">${m[1]}</span><span>${esc(m[2])}<div class="barre"><i style="width:${v / m[3] * 100}%"></i></div></span><b>${ok ? '✅ +40 XP' : Math.floor(v) + ' / ' + m[3]}</b></li>`; }).join('');
    $('trophees').innerHTML = TROPHEES.map(t => `<span class="tr${s.trophees.includes(t[0]) ? ' ok' : ''}" title="${esc(t[2])}">${t[1]}<small>${esc(t[2])}</small></span>`).join(''); }
  editeurRend(); apercu(); records();
}
function editeurRend(){
  const s = (sv || neuf()).skin, nv = (sv || neuf()).niveau;
  $('ed').innerHTML = `<p class="lab">Les couleurs du corps (jusqu'à 8, elles se répètent) : touche une couleur pour l'ajouter, touche la bande pour en enlever une</p>
    <div class="bande" id="bande">${s.c.map((c, i) => `<button data-del="${i}" style="background:${c}" aria-label="Enlever cette couleur"></button>`).join('')}</div>
    <div class="palette">${COULEURS.map(c => `<button data-c="${c}" style="background:${c}" aria-label="Ajouter"></button>`).join('')}</div>
    <p class="lab">Le motif</p><div class="choix">${Object.entries(MOTIFS).map(([k, t]) => `<button class="pill${s.motif === k ? ' on' : ''}" data-mo="${k}">${t}</button>`).join('')}</div>
    <p class="lab">Les yeux</p><div class="choix">${Object.entries(YEUX).map(([k, t]) => `<button class="pill${s.yeux === k ? ' on' : ''}" data-ye="${k}">${t}</button>`).join('')}
      <button class="pill${s.visage ? ' on' : ''}" data-vi="1">😀 Mon visage</button></div>
    <p class="lab">Sur la tête</p><div class="choix">${Object.entries(ACC).filter(([k, a]) => !a.noel || noelSaison()).map(([k, a]) => { const ouvert = a.n <= nv;
      return `<button class="pill${s.acc === k ? ' on' : ''}${ouvert ? '' : ' ferme'}" data-ac="${k}" ${ouvert ? '' : 'title="Niveau ' + a.n + '"'}>${a.src ? `<img src="${a.src}" alt="">` : ''}${esc(a.t)}${ouvert ? '' : ' 🔒 niv. ' + a.n}</button>`; }).join('')}</div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b || !sv) return;
  const s = sv.skin; let ch = true;
  if(b.dataset.c){ if(s.c.length < 8) s.c.push(b.dataset.c); else s.c[s.c.length - 1] = b.dataset.c; }
  else if(b.dataset.del != null){ if(s.c.length > 1) s.c.splice(+b.dataset.del, 1); }
  else if(b.dataset.mo) s.motif = b.dataset.mo; else if(b.dataset.ye){ s.yeux = b.dataset.ye; s.visage = false; } else if(b.dataset.vi) s.visage = !s.visage;
  else if(b.dataset.ac){ const a = ACC[b.dataset.ac]; if(a.n > sv.niveau){ message('🔒 Il faut le niveau ' + a.n + ' pour ' + a.t + '.'); return; } s.acc = b.dataset.ac; }
  else if(b.dataset.th){ sv.theme = b.dataset.th; menu(); sauve(); return; }
  else ch = false;
  if(ch){ SON.tap(); sauve(); editeurRend(); }
});
async function records(){
  for(const [m, el] of [['classique', 'recC'], ['rigolo', 'recR'], ['tempete', 'recT']]){
    const rows = window.Famille ? await Famille.highscores('hnach', m, 6).catch(() => null) : null;
    $(el).innerHTML = rows && rows.length ? rows.map(r => `<li>${esc(r.player)} — <b>${r.score}</b></li>`).join('') : '<p class="none">Personne encore : à toi !</p>';
  }
}
export function montre(id){ document.querySelectorAll('.ecran').forEach(e => e.classList.toggle('on', e.id === id)); }
function boutonLangue(){ $('langue').textContent = langue === 'ar' ? '🗣️ العربية' : langue === 'fr' ? '🗣️ Français' : '🔇 Sans voix'; }

// l'aperçu animé du serpent
let apT = 0;
function apercu(){
  const c = $('apercu'), x = c.getContext('2d'), sk = (sv || neuf()).skin; const w = c.width, h = c.height; x.clearRect(0, 0, w, h);
  apT += .05; const pts = []; for(let k = 0; k <= 46; k++){ const u = k / 46; pts.push(30 + u * (w - 90), h / 2 + Math.sin(u * 7 - apT * 3) * 28 * (1 - u * .4)); }
  const r = 17, fake = { skin:sk, masse:60, corps:[], x:pts[pts.length - 2], y:pts[pts.length - 1], a:0, vise:Math.sin(apT) * .6, effet:null, nom:joueur || '' };
  for(let i = pts.length - 2; i >= 0; i -= 2) fake.corps.push(pts[i], pts[i + 1]);
  dessineSerpent(x, fake, r, 1, 0, 0);
  if(document.querySelector('#menu.on')) requestAnimationFrame(apercu);
}

/* ---------- la partie ---------- */
let G = null;   // 14/12 : déclaré avant taille() (qui regarde le mode léger)
const cv = $('cv'), ctx = cv.getContext('2d'); let W = 0, H = 0, DPR = 1;
function taille(){ DPR = G && G.leger ? 1 : Math.min(matchMedia('(pointer: coarse)').matches ? 1.5 : 2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); }
addEventListener('resize', taille); taille();


const skinBot = i => { const a = COULEURS[(i * 7 + 2) % 12], b = COULEURS[(i * 5 + 5) % 12], m = Object.keys(MOTIFS)[i % 5], y = Object.keys(YEUX)[(i * 3) % 4]; return { c:i % 4 === 3 ? [a] : [a, b], motif:m, yeux:y, acc:'aucun' }; };
function nouvellePartie(){
  ac(); sons(); const M = MODES[mode], doux = petit() || mode === 'rigolo';
  const W_ = nouveauMonde({ mode, graine:(Math.random() * 1e9) | 0, doux });
  G = { W:W_, mode, moi:null, acc:0, fini:false, pause:false, cam:{ x:0, y:0, S:1 }, fx:[], debut:performance.now(), vieT:0, bulles:[],
    st:{ perles:0, kills:0, bonus:0, masseMax:0, survie:0, boostT:0 }, premier:false };
  const ordre = [...BOTS].sort(() => Math.random() - .5);
  const niveaux = petit() ? ['facile'] : mode === 'classique' ? ['facile', 'normal', 'normal', 'difficile'] : mode === 'tempete' ? ['normal', 'difficile', 'facile'] : ['facile', 'facile', 'normal'];
  const nb = M.bots;
  // le joueur (en équipe : l'équipe bleue, 0)
  G.moi = ajouteSerpent(W_, { id:0, nom:joueur || 'Moi', skin:sv ? JSON.parse(JSON.stringify(sv.skin)) : neuf().skin, eq:M.equipes ? 0 : -1 });
  G.moi.visage = sv && sv.skin.visage && joueur ? AV + 'reel/' + joueur.toLowerCase().replace('è', 'e') + '.webp' : null; if(G.moi.visage) charge(G.moi.visage);
  for(let i = 0; i < nb; i++){ const eq = M.equipes ? (i % 2 ? 0 : 1) : -1; let sk = skinBot(i + ((Math.random() * 30) | 0));
    if(M.equipes) sk = { c:eq ? ['#ff4d6d', '#ffd23f'] : ['#3fa7ff', '#ffffff'], motif:'anneaux', yeux:'ronds', acc:'aucun' };
    const s = ajouteSerpent(W_, { id:100 + i, nom:ordre[i % ordre.length], skin:sk, bot:true, niveau:niveaux[i % niveaux.length], eq, masse:mode === 'classique' ? 20 + Math.random() * 120 : 20 + Math.random() * 40 });
    if(mode === 'rigolo'){ const L = noelSaison() && Math.random() < .5 ? CHAPEAUX_NOEL : CHAPEAUX; s.chapeau = L[(Math.random() * L.length) | 0]; } }
  if(M.equipes) G.moi.skin.c = ['#3fa7ff', ...G.moi.skin.c.slice(0, 3)];
  W_.events.length = 0;
  montre('-'); document.body.classList.add('jeu'); document.body.dataset.mode = mode; $('modal').classList.remove('on');
  $('aide').style.opacity = 1; setTimeout(() => { $('aide').style.opacity = 0; }, 6000);
  G.cam.x = G.moi.x; G.cam.y = G.moi.y; last = performance.now(); SON.nait(); dit('go', '', true);
  const th = sv && THEMES[sv.theme] && (!THEMES[sv.theme].noel || noelSaison()) ? sv.theme : 'medina'; G.theme = th; G.sol = charge(IMG + 'sol_' + th + '.webp'); G.bord = THEMES[th].bord; G.motifSol = null; if(th === 'noel'){ Object.values(NOEL_IMG).concat(SAPINS).forEach(charge); G.neige = []; } if(ambS) ambiance(true);
  if(sv){ sv.parties++; sauve(); }
  taille(); if(!raf) raf = requestAnimationFrame(boucle);
}

/* ---------- la partie en ligne (04/12) : même monde sur toutes les tablettes (même graine), voir reseau.js ---------- */
function partieEnLigne(c){
  ac(); sons(); mode = c.mode; const M = MODES[c.mode], doux = c.mode === 'rigolo' || c.joueurs.some(j => /^amine$/i.test(j.nom));
  const W_ = nouveauMonde({ mode:c.mode, graine:c.graine, doux, duree:c.duree || undefined }); W_.client = !c.hote;
  if(c.duree) W_.duree = c.duree;
  G = { W:W_, mode:c.mode, net:c.net, moi:null, acc:0, fini:false, pause:false, cam:{ x:0, y:0, S:1 }, fx:[], debut:performance.now(), vieT:0, bulles:[],
    st:{ perles:0, kills:0, bonus:0, masseMax:0, survie:0, boostT:0 }, premier:false };
  // les places de départ : sur un grand cercle, en tournant (pareil sur toutes les tablettes)
  const n = c.joueurs.length + c.bots, place = i => { const a = i / n * 2 * Math.PI, R = W_.R * .55; return { x:Math.cos(a) * R, y:Math.sin(a) * R, a:a + Math.PI / 2 }; };
  c.joueurs.forEach((j, i) => { const eq = M.equipes ? i % 2 : -1, sk = JSON.parse(JSON.stringify(j.skin || neuf().skin));
    if(M.equipes) sk.c = [eq ? '#ff4d6d' : '#3fa7ff', ...sk.c.slice(0, 3)];
    const sn = ajouteSerpent(W_, Object.assign(place(i), { id:i, nom:j.nom, skin:sk, eq, invinc:2.5 })); sn.client = j.client; sn.n = 0;
    if(j.visage){ sn.visage = j.visage; charge(sn.visage); }
    if(j.client === c.moi) G.moi = sn; else if(c.hote) sn.distant = true; });   // 10/12 : chez l'hôte, le serpent d'un autre joueur est conduit (et décidé) par sa tablette
  const ordre = BOTS.map((b, i) => BOTS[(i * 7 + c.graine) % BOTS.length]);
  for(let i = 0; i < c.bots; i++){ const eq = M.equipes ? ((c.joueurs.length + i) % 2) : -1; let sk = skinBot(i + c.graine % 30);
    if(M.equipes) sk = { c:eq ? ['#ff4d6d', '#ffd23f'] : ['#3fa7ff', '#ffffff'], motif:'anneaux', yeux:'ronds', acc:'aucun' };
    const sb = ajouteSerpent(W_, Object.assign(place(c.joueurs.length + i), { id:100 + i, nom:ordre[i % ordre.length], skin:sk, bot:true, niveau:i % 3 === 2 ? 'normal' : 'facile', eq, invinc:2.5 }));
    if(c.mode === 'rigolo'){ const L = noelSaison() && i % 2 ? CHAPEAUX_NOEL : CHAPEAUX; sb.chapeau = L[(c.graine + i * 3) % L.length]; } }
  W_.events.length = 0;
  montre('-'); document.body.classList.add('jeu'); document.body.dataset.mode = c.mode; $('modal').classList.remove('on');
  G.cam.x = G.moi.x; G.cam.y = G.moi.y; last = performance.now();
  const th = sv && THEMES[sv.theme] && (!THEMES[sv.theme].noel || noelSaison()) ? sv.theme : 'medina'; G.theme = th; G.sol = charge(IMG + 'sol_' + th + '.webp'); G.bord = THEMES[th].bord; G.motifSol = null; if(th === 'noel'){ Object.values(NOEL_IMG).concat(SAPINS).forEach(charge); G.neige = []; } if(ambS) ambiance(true);
  message('3… 2… 1…', 2000); setTimeout(() => { if(G && G.net){ message('C\'est parti ! 🐍', 1600); SON.nait(); dit('go', '', true); } }, 2200);
  if(sv){ sv.parties++; sauve(); }
  taille(); if(!raf) raf = requestAnimationFrame(boucle);
  return G;
}
const NET = new Reseau({
  joueur:() => joueur, montre, message, modal, SON, posePerle, retirePerle, tombe, prendBonus,
  moiInfo:() => ({ client:NET.client, nom:joueur || 'Moi', tete:joueur ? AV + joueur.toLowerCase() + '.webp' : '', skin:sv ? sv.skin : neuf().skin,
    visage:sv && sv.skin.visage && joueur ? AV + 'reel/' + joueur.toLowerCase().replace('è', 'e') + '.webp' : null }),
  menu:() => { document.body.classList.remove('jeu'); menu(); },
  partie:c => partieEnLigne(c),
  teleporte:(s, x, y, a) => { Object.assign(s, { x, y, px:x, py:y, a, vise:a, vivant:true, invinc:1.5, cible:null, net:{ x, y, a, t:performance.now() } }); departDroit(s); },
  renaitMoi:() => { G.vieT = G.W.t; SON.nait(); message('C\'est reparti ! 🐍'); },
  fin:pq => fin(pq),
  quitter:(versSalon) => { G = null; $('modal').classList.remove('on'); document.body.classList.remove('jeu'); if(!versSalon) menu(); },
});

/* ---------- la boucle : pas fixe de 1/60 s, dessin à la fréquence de l'écran ---------- */
let raf = 0, last = 0, hudT = 0;
function boucle(t){
  raf = requestAnimationFrame(boucle);
  if(!G){ if(ambS) ambiance(false); return; }
  if(G.fini || G.pause){ if(ambS) ambiance(false); } else if(!ambS && sonOn && BRUIT.amb) ambiance(true);
  const dt = Math.min(.1, (t - last) / 1000); last = t;
  // 14/12 : si la tablette rame (gros serpent, beaucoup de perles), on passe en mode léger : moins de pixels, moins d'effets
  if(G && !G.fini && !G.pause && dt > 0){ G.ft = G.ft == null ? dt : G.ft * .97 + dt * .03; if(!G.leger && G.ft > .026 && G.W.t > 4){ G.leger = true; taille(); } }
  if(!G.pause && !G.fini){
    commandes(); G.acc += dt;
    if(G.net && !G.net.pret()){ G.acc = 0; }   // en ligne : « 3, 2, 1 » le temps que toutes les tablettes soient là
    else if(G.net && !G.net.hote){   // en ligne, chez un invité : on conduit son serpent, les autres suivent ce que dit l'hôte
      let grille = false;   // 14/12 : la grille des corps une seule fois par image (avant : à chaque petit pas, beaucoup de travail avec un gros serpent)
      while(G.acc >= CFG.pas){ G.acc -= CFG.pas; G.W.t += CFG.pas; G.net.avant(); for(const s of G.W.serpents) if(s.vivant && (s === G.moi || s.cible)){ avance(G.W, s, CFG.pas); if(s !== G.moi && s.invinc > 0) s.invinc -= CFG.pas; }
        // 10/12 : ma tablette décide pour mon serpent (perles, bonus, chute), comme chez l'hôte : plus de retard qui désavantage l'invité
        if(G.moi.vivant && !G.W.fini){ if(!grille){ rangeCorps(G.W); grille = true; } G.net.local(joueLocal(G.W, G.moi, CFG.pas)); }
        evenements(); if(!G || G.fini) break; } }
    else while(G.acc >= CFG.pas){ G.acc -= CFG.pas; if(G.net) G.net.avant(); pensent(G.W, CFG.pas); pas(G.W, CFG.pas); if(G.net) G.net.capture(G.W.events); evenements(); renaissances(); if(!G || G.fini) break; }
  }
  try{ if(G) dessine(dt); if(G && t - hudT > 250){ hudT = t; hud(); } }
  catch(e){ if(!G.errDessin){ G.errDessin = 1; window.__hnachNote && __hnachNote('dessin : ' + e.message, e.stack); } }
}
function renaissances(){
  const W_ = G.W, M = MODES[G.mode];
  for(const s of W_.serpents){ if(s.vivant) continue;
    if(s === G.moi){ if((M.renait || (petit() && !G.net)) && W_.t - s.mortT > 1.8 && !W_.fini){ renait(W_, s); s.n = (s.n || 0) + 1; G.vieT = W_.t; SON.nait(); message('C\'est reparti ! 🐍'); } continue; }
    if(G.net && s.client && !s.bot){ if(M.renait && W_.t - s.mortT > 1.8 && !W_.fini){ renait(W_, s); G.net.renait(s); } continue; }
    if(s.bot && !W_.zone && W_.t - s.mortT > 2 + Math.random() * 3){ renait(W_, s); s.ia = null; if(G.mode === 'classique') s.masse = 20 + Math.random() * 140; } }
}
function evenements(){
  const W_ = G.W, moi = G.moi;
  if(G.net && G.net.hote && !W_.fini && !MODES[G.mode].renait && W_.mode !== 'tempete' && W_.t > 3 && !W_.serpents.some(s => s.vivant && !s.bot)){ W_.fini = true; W_.gagnant = classement(W_)[0] || null; W_.events.push({ k:'fin', gagnant:W_.gagnant }); G.net.capture([W_.events[W_.events.length - 1]]); }
  for(const e of W_.events){
    if(e.k === 'tombe'){ const s = e.s;
      G.fx.push({ k:'pouf', x:s.x, y:s.y, t:0, r:rayon(s.masse), c:s.skin.c });
      if(s.bot && G.mode === 'rigolo' && Math.random() < .6) bulle(s, OUPS[(Math.random() * OUPS.length) | 0], s.x, s.y);
      if(e.par === moi && s !== moi){ G.st.kills++; SON.tombe(); if(e.pourquoi === 'encercle'){ G.st.encercle = (G.st.encercle || 0) + 1; message('🌀 Encerclé ! ' + s.nom + ' est tombé !'); dit('encercle', s.nom, true); } else { message('💥 ' + s.nom + ' est tombé !'); dit('tombe', s.nom); } }
      if(s === moi){ SON.perdu(); G.st.survie = Math.max(G.st.survie, W_.t - G.vieT);
        const pq = e.pourquoi === 'bord' ? 'Tu as touché le bord de l\'arène.' : e.pourquoi === 'tempete' ? 'La tempête de sable t\'a attrapé.' : e.pourquoi === 'encercle' ? e.par.nom + ' t\'a encerclé !' : e.par ? (e.pourquoi === 'tete' ? 'Ta tête a cogné celle de ' + e.par.nom + '.' : 'Tu as touché le corps de ' + e.par.nom + '.') : 'Oups !';
        if(G.net && !MODES[G.mode].renait){ message(pq + ' Tu regardes la fin de la partie 👀', 3200); dit('perdu', '', true); }
        else if(MODES[G.mode].renait || petit()){ message(pq + (G.net ? ' On repart dans 2 secondes !' : ' On repart !'), 2400); dit('perdu'); }
        else { dit('perdu', '', true); setTimeout(() => fin(pq), 1300); } } }
    else if(e.k === 'mange' && e.s === moi){ G.st.perles++; SON.miam(e.v >= 3); }
    else if(e.k === 'bonus'){ const B = BONUS[e.b];
      if(e.s === moi){ G.st.bonus++; G.st['b_' + e.b] = 1; SON.bonus(e.b); const NN = estNoel() && NOEL_NOM[e.b]; message((NN ? NN[1] + ' ' + NN[0] : B.e + ' ' + B.n) + ' ! ' + aideBonus(e.b), 2600); if(NN) bruit('grelot', .5); dit('bonus', B.n, true, BONUS_AR[e.b]); G.fx.push({ k:'eclat', x:moi.x, y:moi.y, t:0, e:B.e }); }
      else if(e.s.bot && Math.random() < .5) bulle(e.s, e.b === 'pasteque' ? 'Miam, la pastèque !' : 'Des bonbons !', e.s.x, e.s.y); }
    else if(e.k === 'bouclier' && e.s === moi){ message('🛡️ Le bouclier t\'a sauvé !', 2200); SON.bonus('bouclier'); }
    else if(e.k === 'encercle'){ G.fx.push({ k:'lasso', pts:e.boucle, t:0, c:e.s.skin.c[0] }); if(e.s === moi) SON.bonus('chameau'); }
    else if(e.k === 'avert'){ message('🌪️ La tempête de sable arrive dans 10 secondes !', 3000); dit('tempete', '', true); SON.vent(); }
    else if(e.k === 'fin'){ setTimeout(() => fin(), 600); }
  }
  W_.events.length = 0;
  if(moi.vivant){ if(moi.masse > G.st.masseMax) G.st.masseMax = moi.masse; if(moi.boost) G.st.boostT += CFG.pas; G.st.survie = Math.max(G.st.survie, W_.t - G.vieT);
    const cl = classement(W_); if(cl[0] === moi && cl.length > 3 && moi.masse > 150 && !G.premier){ G.premier = true; SON.bonus(); message('👑 Tu es le plus grand serpent !', 3000); dit('premier'); } }
  // les bulles rigolotes des machines
  if(G.mode === 'rigolo' && Math.random() < CFG.pas / 3){ const v = W_.serpents.filter(s => s.bot && s.vivant && Math.hypot(s.x - G.cam.x, s.y - G.cam.y) < 600); if(v.length){ const s = v[(Math.random() * v.length) | 0]; bulle(s, BLAGUES[(Math.random() * BLAGUES.length) | 0]); } }
}
const aideBonus = k => ({ aimant:'Les perles viennent à toi.', bouclier:'Un choc ne te fera pas tomber.', the:'Fonce sans maigrir !', harissa:'Super vitesse !', pasteque:'+30 d\'un coup !',
  ballon:'Tu voles au-dessus des serpents !', bonbons:'Une pluie de bonbons !', escargot:'Les autres sont tout lents !', feux:'Les autres ont peur de toi !', chameau:'Tu manges tout autour de toi !' }[k] || '');
function bulle(s, txt, x, y){ G.bulles.push({ s, txt, x, y, t:0 }); if(G.bulles.length > 4) G.bulles.shift(); }

/* ---------- la fin ---------- */
async function fin(pourquoi){
  if(!G || G.fini) return; G.fini = true; G.W.fini = true; const g = G, W_ = g.W, moi = g.moi, st = g.st, M = MODES[g.mode];
  const rang = g.net ? [...W_.serpents].sort((a, b) => b.meilleur - a.meilleur).indexOf(moi) + 1 : classement(W_).indexOf(moi) + 1;
  let titre = 'Fin de la partie', gagne = false, ligne = pourquoi || '';
  if(g.mode === 'tempete'){ gagne = W_.gagnant === moi; titre = gagne ? '🏆 Tu as gagné la tempête !' : 'La tempête est finie'; if(!pourquoi) ligne = W_.gagnant ? (gagne ? 'Tu es le dernier serpent debout !' : W_.gagnant.nom + ' est le dernier debout.') : 'Personne n\'a résisté à la tempête !'; }
  else if(g.mode === 'equipes'){ const a = scoreEquipe(W_, 0), b = scoreEquipe(W_, 1); gagne = a > b; titre = a === b ? 'Égalité !' : gagne ? '🏆 L\'équipe bleue gagne !' : 'L\'équipe rouge gagne'; ligne = `Bleus ${a} — Rouges ${b}`; }
  else if(g.net && g.mode !== 'tempete'){ titre = rang === 1 ? '🏆 Tu as gagné !' : 'Fin de la partie'; gagne = rang === 1;
    ligne = '🏆 Le plus grand serpent de chacun pendant la partie : ' + [...W_.serpents].sort((a, b) => b.meilleur - a.meilleur).slice(0, 6).map((s, i) => (['🥇', '🥈', '🥉'][i] || (i + 1) + '.') + ' ' + s.nom + ' ' + score(s.meilleur)).join(' · '); }
  else if(g.mode === 'rigolo'){ titre = 'C\'est fini !'; ligne = 'Tu étais ' + (rang === 1 ? 'le plus grand serpent ! 👑' : rang ? rang + 'ᵉ sur ' + classement(W_).length : 'en route vers la victoire'); gagne = rang === 1; }
  const scoreFin = score(st.masseMax);
  // l'expérience (cahier : 1 par 10 s, 5 par serpent tombé, 10 par victoire ; 200 au plus ; rien sous 15 s)
  const duree = W_.t; let xp = duree < 15 ? 0 : Math.min(200, Math.floor(duree / 10) + st.kills * 5 + (gagne ? 10 : 0));
  let nouveaux = [], faits = [], monte = false, record = false, r = null;
  if(sv){
    st.m_tempete = g.mode === 'tempete' ? 1 : 0; st.m_equipes = g.mode === 'equipes' ? 1 : 0;
    faits = avanceMissions(st); xp += faits.length * 40;
    sv.xp += xp; while(sv.xp >= xpNiveau(sv.niveau)){ sv.xp -= xpNiveau(sv.niveau); sv.niveau++; monte = true; }
    sv.kills += st.kills; sv.encercle = (sv.encercle || 0) + (st.encercle || 0); sv.perles += st.perles; sv.bonus += st.bonus; sv.masseMax = Math.max(sv.masseMax || 0, st.masseMax); sv.bonusMax = Math.max(sv.bonusMax || 0, st.bonus); sv.survieMax = Math.max(sv.survieMax || 0, st.survie);
    if(gagne) sv.victoires[g.mode] = (sv.victoires[g.mode] || 0) + 1;
    if(scoreFin > (sv.best[g.mode] || 0)){ record = (sv.best[g.mode] || 0) > 0; sv.best[g.mode] = scoreFin; }
    for(const t of TROPHEES) if(!sv.trophees.includes(t[0]) && t[3](sv)){ sv.trophees.push(t[0]); nouveaux.push(t); }
    sauve();
    if(window.Famille && scoreFin > 0 && g.mode !== 'equipes'){ try{ r = await Famille.score('hnach', g.mode, scoreFin, joueur); }catch(e){} }
  }
  (gagne ? SON.gagne : () => {})(); if(record){ dit('record', '', true); } else if(gagne) dit(g.mode === 'equipes' ? 'equipe' : 'gagne', '', true); else dit('fin', '', true);
  if(monte) setTimeout(() => { SON.bonus(); dit('niveau', sv.niveau, true); }, 1800);
  modal(`<div style="font-size:56px">${gagne ? '🏆' : '🐍'}</div><h2>${titre}</h2><p style="margin:0">${esc(ligne)}</p>
    <div class="res"><span>Masse la plus grande</span><b>${Math.floor(st.masseMax)}</b><span>Score</span><b>${scoreFin}</b><span>Serpents tombés</span><b>${st.kills}</b>
      <span>Perles mangées</span><b>${st.perles}</b>${M.bonus ? `<span>Bonus attrapés</span><b>${st.bonus}</b>` : ''}<span>Durée</span><b>${Math.floor(duree / 60)} min ${String(Math.floor(duree % 60)).padStart(2, '0')}</b>
      ${rang ? `<span>Place</span><b>${rang}<sup>${rang === 1 ? 'er' : 'e'}</sup></b>` : ''}${r && r.rank ? `<span>Classement de la famille</span><b>${r.rank}<sup>${r.rank === 1 ? 'er' : 'e'}</sup></b>` : ''}</div>
    ${record ? '<p class="ok">⭐ Nouveau record !</p>' : ''}<p class="ok">+${xp} XP${monte ? ` · ⭐ Niveau ${sv.niveau} !` : ''}</p>
    ${faits.map(m => `<div class="nouveau">${m[1]} Mission réussie : ${esc(m[2])}</div>`).join('')}${nouveaux.map(t => `<div class="nouveau">${t[1]} Nouveau trophée : ${esc(t[2])}</div>`).join('')}
    <div class="rang"><button class="pill go" id="mRe">🔁 Rejouer</button><button class="pill" id="mMenu">🏠 Menu</button></div>`);
  if(g.net){ const net = g.net; $('mRe').textContent = '🌐 Revenir au salon'; $('mRe').onclick = () => { $('modal').classList.remove('on'); net.retourSalon(); };
    $('mMenu').onclick = () => { net.quitte(); net.code = null; net.room = null; G = null; $('modal').classList.remove('on'); document.body.classList.remove('jeu'); menu(); }; return; }
  $('mRe').onclick = () => { $('modal').classList.remove('on'); nouvellePartie(); };
  $('mMenu').onclick = () => { G = null; $('modal').classList.remove('on'); document.body.classList.remove('jeu'); menu(); };
}
function modal(h){ $('modalC').innerHTML = h; $('modal').classList.add('on'); }
let msgT = 0;
function message(t, ms = 1800){ const m = $('msg'); m.textContent = t; m.classList.add('on'); clearTimeout(msgT); msgT = setTimeout(() => m.classList.remove('on'), ms); }

/* ---------- le dessin ---------- */
const ecranDe = (x, y) => [(x - G.cam.x) * G.cam.S + W / 2, (y - G.cam.y) * G.cam.S + H / 2];
function dessine(dt){
  const W_ = G.W, moi = G.moi, al = G.acc / CFG.pas;
  let cible = moi; if(!moi.vivant && (W_.mode === 'tempete' || (G.net && !MODES[G.mode].renait))){ cible = classement(W_)[0] || moi; }
  const hx = cible.px + (cible.x - cible.px) * al, hy = cible.py + (cible.y - cible.py) * al;
  const k = 1 - Math.exp(-dt * 8); G.cam.x += (hx - G.cam.x) * k; G.cam.y += (hy - G.cam.y) * k;
  // le zoom du cahier des charges, à la taille de l'écran
  const Z = Math.max(.35, Math.min(1.1, 1.15 / Math.sqrt(1 + moi.masse / (G.leger ? 420 : 300)))) * Math.min(W, H) / 640;
  G.cam.S += (Z - G.cam.S) * (1 - Math.exp(-dt * 2)); const S = G.cam.S;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = '#05070f'; ctx.fillRect(0, 0, W, H);
  ctx.setTransform(DPR * S, 0, 0, DPR * S, DPR * (W / 2 - G.cam.x * S), DPR * (H / 2 - G.cam.y * S));
  const vx0 = G.cam.x - W / 2 / S, vy0 = G.cam.y - H / 2 / S, vx1 = G.cam.x + W / 2 / S, vy1 = G.cam.y + H / 2 / S;
  // le sol, dans le rond de l'arène
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, W_.R, 0, 6.2832); ctx.clip();
  if(pret(G.sol)){ if(!G.motifSol){ G.motifSol = ctx.createPattern(G.sol, 'repeat'); } ctx.fillStyle = G.motifSol; } else ctx.fillStyle = '#0b1733';
  ctx.fillRect(vx0, vy0, vx1 - vx0, vy1 - vy0);
  ctx.fillStyle = 'rgba(5,8,20,.25)'; ctx.fillRect(vx0, vy0, vx1 - vx0, vy1 - vy0);
  ctx.restore();
  // le bord : une ligne lumineuse ; dehors, la nuit (ou la tempête de sable)
  ctx.lineWidth = 14; ctx.strokeStyle = W_.zone && W_.R < W_.R0 ? '#ffb347' : G.bord; ctx.globalAlpha = .55 + Math.sin(W_.t * 3) * .15; ctx.beginPath(); ctx.arc(0, 0, W_.R, 0, 6.2832); ctx.stroke(); ctx.globalAlpha = 1;
  if(estNoel()) decorNoel(W_, vx0, vy0, vx1, vy1);
  if(W_.zone && W_.R < W_.R0 - 1){ ctx.save(); ctx.beginPath(); ctx.rect(vx0, vy0, vx1 - vx0, vy1 - vy0); ctx.arc(0, 0, W_.R, 0, 6.2832, true); ctx.fillStyle = 'rgba(214,150,70,.55)'; ctx.fill('evenodd');
    ctx.strokeStyle = 'rgba(255,220,160,.35)'; ctx.lineWidth = 3; for(let i = 0; i < 40; i++){ const a = i / 40 * 6.28 + W_.t * .4, rr = W_.R + 30 + (i * 37 % 200); ctx.beginPath(); ctx.arc(0, 0, rr, a, a + .25); ctx.stroke(); } ctx.restore(); }
  // les perles
  const t = W_.t;
  for(const p of W_.perles.values()){ if(p.x < vx0 - 20 || p.x > vx1 + 20 || p.y < vy0 - 20 || p.y > vy1 + 20) continue;
    const z = (5 + Math.sqrt(p.v) * 4) * (G.leger ? 1 : 1 + Math.sin(t * 3 + p.ph) * .12) * (p.s === 3 ? 1.3 : 1); ctx.drawImage(PERLE[p.c], p.x - z * 1.6, p.y - z * 1.6, z * 3.2, z * 3.2); }
  // les bonus (rigolo)
  for(const b of W_.bonus){ if(b.x < vx0 - 60 || b.x > vx1 + 60 || b.y < vy0 - 60 || b.y > vy1 + 60) continue;
    const bob = Math.sin(t * 3 + b.id) * 6, rr = 34, im = imgBonus(b.k);
    ctx.drawImage(lueur('#ffe14d'), b.x - rr * 1.9, b.y - rr * 1.9 + bob, rr * 3.8, rr * 3.8);
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.arc(b.x, b.y + bob, rr, 0, 6.29); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3; ctx.stroke();
    if(pret(im)){ const z = rr * 1.5; ctx.drawImage(im, b.x - z / 2, b.y - z / 2 + bob, z, z); } else { ctx.font = '40px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(BONUS[b.k].e, b.x, b.y + bob); } }
  // les serpents (le joueur en dernier, par-dessus)
  const ordre = W_.serpents.filter(s => s.vivant && s !== moi); if(moi.vivant) ordre.push(moi);
  for(const s of ordre){ const r = rayon(s.masse), c = s.corps; let vu = false;
    for(let j = 0; j < c.length; j += 8) if(c[j] > vx0 - 60 && c[j] < vx1 + 60 && c[j + 1] > vy0 - 60 && c[j + 1] < vy1 + 60){ vu = true; break; }
    if(!vu) continue;
    const ox = (s.x - s.px) * (al - 1), oy = (s.y - s.py) * (al - 1);
    dessineSerpent(ctx, s, r, 1, ox, oy, t); }
  // les effets
  for(let i = G.fx.length - 1; i >= 0; i--){ const f = G.fx[i]; f.t += dt;
    if(f.k === 'pouf'){ const u = f.t / .7; if(u >= 1){ G.fx.splice(i, 1); continue; } ctx.globalAlpha = 1 - u; ctx.strokeStyle = f.c[0]; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1 + u * 4), 0, 6.29); ctx.stroke();
      for(let k2 = 0; k2 < 10; k2++){ const a = k2 / 10 * 6.28; ctx.drawImage(lueur(f.c[k2 % f.c.length]), f.x + Math.cos(a) * u * 90 - 14, f.y + Math.sin(a) * u * 90 - 14, 28, 28); } ctx.globalAlpha = 1; }
    else if(f.k === 'eclat'){ const u = f.t / 1; if(u >= 1){ G.fx.splice(i, 1); continue; } ctx.globalAlpha = 1 - u; ctx.font = (40 + u * 60) + 'px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(f.e, f.x, f.y - 40 - u * 60); ctx.globalAlpha = 1; }
    else if(f.k === 'lasso'){ const u = f.t / 1.2; if(u >= 1){ G.fx.splice(i, 1); continue; } ctx.globalAlpha = 1 - u; ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 10 + u * 20; ctx.lineJoin = 'round';
      ctx.beginPath(); for(let k2 = 0; k2 < f.pts.length; k2 += 2) k2 ? ctx.lineTo(f.pts[k2], f.pts[k2 + 1]) : ctx.moveTo(f.pts[k2], f.pts[k2 + 1]); ctx.closePath(); ctx.stroke(); ctx.globalAlpha = 1; }
    else if(f.k === 'feu'){ const u = f.t / 1.2; if(u >= 1){ G.fx.splice(i, 1); continue; } for(let k2 = 0; k2 < 14; k2++){ const a = k2 / 14 * 6.28; ctx.globalAlpha = 1 - u; ctx.drawImage(lueur(PERLES[k2 % 8]), f.x + Math.cos(a) * u * 160 - 12, f.y + Math.sin(a) * u * 160 + u * u * 40 - 12, 24, 24); } ctx.globalAlpha = 1; } }
  // le feu d'artifice du joueur : des fusées autour de lui
  if(W_.feux && W_.t < W_.feux.fin && W_.feux.par.vivant && Math.random() < dt * 3 && !reduit){ const p = W_.feux.par; G.fx.push({ k:'feu', x:p.x + (Math.random() - .5) * 400, y:p.y + (Math.random() - .5) * 300, t:0 }); }
  // les noms et les bulles
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  for(const s of ordre){ if(s === moi && !G.W.serpents.some(o => o.eq >= 0)) continue; const r = rayon(s.masse); if(s.x < vx0 || s.x > vx1 || s.y < vy0 || s.y > vy1) continue;
    ctx.font = `800 ${Math.max(14, 13 / S)}px Nunito, sans-serif`; ctx.fillStyle = s.eq === 0 ? '#9fd4ff' : s.eq === 1 ? '#ffb0bd' : 'rgba(255,255,255,.85)';
    ctx.fillText((s.chapeau ? s.chapeau + ' ' : '') + s.nom, s.x, s.y - r * 1.6 - 6); }
  for(let i = G.bulles.length - 1; i >= 0; i--){ const b = G.bulles[i]; b.t += dt; if(b.t > 2.4 || (b.s && !b.s.vivant && b.x == null)){ G.bulles.splice(i, 1); continue; }
    const x = b.x ?? b.s.x, y = (b.y ?? b.s.y) - rayon(b.s.masse) * 1.6 - 40 / S; ctx.font = `800 ${Math.max(15, 15 / S)}px Nunito, sans-serif`; const w = ctx.measureText(b.txt).width + 20 / S;
    ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - w / 2, y - 34 / S, w, 30 / S, 12 / S) : ctx.rect(x - w / 2, y - 34 / S, w, 30 / S); ctx.fill();
    ctx.fillStyle = '#1b1b2f'; ctx.fillText(b.txt, x, y - 9 / S); }
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if(estNoel() && !reduit) neige(dt);
  miniCarte();
}
const GUIRL = ['#ff4d4d', '#ffd23f', '#4dd2ff', '#7dff8a', '#ff9de0'];
function decorNoel(W_, vx0, vy0, vx1, vy1){
  const R = W_.R, t = W_.t, n = Math.max(60, Math.round(R * 6.2832 / (G.leger ? 140 : 70)));
  for(let i = 0; i < n; i++){ const a = i / n * 6.2832, x = Math.cos(a) * (R + 2), y = Math.sin(a) * (R + 2); if(x < vx0 - 30 || x > vx1 + 30 || y < vy0 - 30 || y > vy1 + 30) continue;
    const on = ((i + Math.floor(t * 2)) % 3) !== 0; ctx.globalAlpha = on ? 1 : .35; ctx.drawImage(lueur(GUIRL[i % GUIRL.length]), x - 22, y - 22, 44, 44); }
  ctx.globalAlpha = 1;
  const m = Math.max(24, Math.round(R / 90));
  for(let i = 0; i < m; i++){ const a = (i + .5) / m * 6.2832, d = R + 120 + (i % 3) * 70, x = Math.cos(a) * d, y = Math.sin(a) * d, im = IM[SAPINS[i % 2]];
    if(!pret(im) || x < vx0 - 200 || x > vx1 + 200 || y < vy0 - 260 || y > vy1 + 60) continue;
    const h = i % 2 ? 150 : 230, w = h * im.width / im.height; ctx.drawImage(im, x - w / 2, y - h, w, h); }
}
function neige(dt){
  const N = G.neige || (G.neige = []); while(N.length < 90) N.push({ x:Math.random() * W, y:Math.random() * H - H, v:30 + Math.random() * 60, r:1.5 + Math.random() * 3, ph:Math.random() * 6 });
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for(const f of N){ f.y += f.v * dt; f.x += Math.sin(G.W.t * 1.2 + f.ph) * 12 * dt; if(f.y > H + 5){ f.y = -5; f.x = Math.random() * W; }
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.2832); ctx.fill(); }
}
// un serpent : le corps de la queue à la tête (un disque par point), la tête, les yeux, l'accessoire, les effets
function dessineSerpent(x, s, r, a_, ox = 0, oy = 0, t = 0){
  const c = s.corps, sk = s.skin || { c:['#3fa7ff'], motif:'uni', yeux:'ronds', acc:'aucun' }, n = c.length / 2, cols = sk.c.length ? sk.c : ['#3fa7ff'];
  const ballon = s.effet === 'ballon', R = ballon ? r * 1.12 : r;
  // 14/12 : un gros serpent a des centaines de disques qui se recouvrent ; on en dessine un sur 2 ou 3 (même rendu, bien moins de travail)
  const pasD = Math.max(1, Math.floor(R * (G && G.leger ? .8 : .6) / 8));
  if(ballon){ x.globalAlpha = .55; }
  // la lueur du boost (ou de la harissa, ou du thé)
  if(s.boost || s.effet === 'harissa' || s.effet === 'the'){ const lc = s.effet === 'harissa' ? '#ff5a1f' : s.effet === 'the' ? '#5cff9a' : cols[0];
    const L = lueur(lc), z = R * 3.4 * (1 + Math.sin(t * 20) * .08); for(let i = n - 1; i >= 0; i -= Math.max(3, pasD * 2)) x.drawImage(L, c[2 * i] + ox - z / 2, c[2 * i + 1] + oy - z / 2, z, z); }
  if(s.effet === 'chameau'){ const L = lueur('#ffd23f'); x.drawImage(L, s.x + ox - R * 5, s.y + oy - R * 5, R * 10, R * 10); }
  for(let i = n - 1; i >= 1; i -= (i > pasD ? pasD : 1)){
    let col;
    if(sk.motif === 'rayures') col = cols[Math.floor(i / 4) % cols.length];
    else if(sk.motif === 'anneaux') col = cols[Math.floor(i / pasD) % cols.length];
    else if(sk.motif === 'uni') col = i % 6 === 0 && cols[1] ? cols[1] : cols[0];
    else if(sk.motif === 'degrade'){ const u = (i / Math.max(1, n - 1)) * (cols.length - 1), k = Math.floor(u); col = cols.length > 1 ? mele(cols[k], cols[Math.min(cols.length - 1, k + 1)], Math.round((u - k) * 4) / 4) : cols[0]; }
    else col = cols[(Math.floor(i / 2) + (i % 3 === 0 ? 1 : 0)) % cols.length];
    const z = R * 2 * (1 - i / n * .18); x.drawImage(disque(col), c[2 * i] + ox - z / 2, c[2 * i + 1] + oy - z / 2, z, z);
  }
  // la tête
  const hx = s.x + ox, hy = s.y + oy, a = s.a, HR = R * 1.12;
  if(s.visage && pret(charge(s.visage))){ const im = IM[s.visage]; x.save(); x.beginPath(); x.arc(hx, hy, HR * 1.15, 0, 6.29); x.fillStyle = cols[0]; x.fill(); x.clip();
    const w = im.naturalWidth, h = im.naturalHeight, m = Math.min(w, h); x.drawImage(im, (w - m) / 2, 0, m, m, hx - HR * 1.1, hy - HR * 1.1, HR * 2.2, HR * 2.2); x.restore(); }
  else { x.drawImage(disque(cols[0]), hx - HR, hy - HR, HR * 2, HR * 2); yeux(x, sk.yeux, hx, hy, a, s.vise ?? a, HR, t, s.effet); }
  // l'accessoire, posé sur le haut de la tête (vers l'arrière)
  const A = ACC[sk.acc]; if(A && A.src && pret(IM[A.src])){ const im = IM[A.src], z = HR * 1.7, bx = hx - Math.cos(a) * HR * .45, by = hy - Math.sin(a) * HR * .45 - HR * .7;
    x.drawImage(im, bx - z / 2, by - z / 2, z, z * im.naturalHeight / im.naturalWidth); }
  // les effets
  if(s.effet === 'bouclier'){ x.strokeStyle = 'rgba(120,220,255,.8)'; x.lineWidth = 4; x.beginPath(); x.arc(hx, hy, HR * 2 + Math.sin(t * 6) * 3, 0, 6.29); x.stroke(); }
  if(s.effet === 'aimant'){ x.strokeStyle = 'rgba(255,90,90,.45)'; x.lineWidth = 3; for(let k = 0; k < 3; k++){ const u = ((t * 1.5 + k / 3) % 1); x.beginPath(); x.arc(hx, hy, 170 * (1 - u), 0, 6.29); x.stroke(); } }
  const bi = s.effet && imgBonus(s.effet);
  if(ballon && pret(bi)){ x.globalAlpha = 1; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.moveTo(hx, hy); x.lineTo(hx + 10, hy - HR * 4); x.stroke(); const z = HR * 3; x.drawImage(bi, hx + 10 - z / 2, hy - HR * 4 - z * .9, z, z); }
  else if(s.effet === 'chameau' && pret(bi)){ const z = HR * 2.6; x.drawImage(bi, hx - z / 2, hy - HR - z, z, z); }
  else if(s.effet === 'escargot' || s.effet === 'feux' || s.effet === 'the' || s.effet === 'harissa'){ if(pret(bi)){ const z = HR * 1.5; x.drawImage(bi, hx + HR * .6, hy - HR * 2.4, z, z); } }
  x.globalAlpha = 1;
}
function yeux(x, sorte, hx, hy, a, vise, HR, t, effet){
  const px = Math.cos(a + Math.PI / 2), py = Math.sin(a + Math.PI / 2), fx = Math.cos(a), fy = Math.sin(a), e = HR * .42, d = HR * .48;
  const regard = Math.max(-1, Math.min(1, Math.atan2(Math.sin(vise - a), Math.cos(vise - a))));
  const lx = Math.cos(a + regard * .8), ly = Math.sin(a + regard * .8);
  if(sorte === 'lunettes'){ x.fillStyle = '#111'; for(const sg of [-1, 1]){ x.beginPath(); x.arc(hx + px * d * sg + fx * HR * .25, hy + py * d * sg + fy * HR * .25, e * 1.05, 0, 6.29); x.fill(); }
    x.strokeStyle = '#111'; x.lineWidth = HR * .12; x.beginPath(); x.moveTo(hx - px * d + fx * HR * .25, hy - py * d + fy * HR * .25); x.lineTo(hx + px * d + fx * HR * .25, hy + py * d + fy * HR * .25); x.stroke(); return; }
  for(const sg of [-1, 1]){
    const ex = hx + px * d * sg + fx * HR * .25, ey = hy + py * d * sg + fy * HR * .25, ee = sorte === 'rigolos' ? e * (sg < 0 ? 1.25 : .9) : e;
    x.fillStyle = '#fff'; x.beginPath(); x.arc(ex, ey, ee, 0, 6.29); x.fill(); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1.5; x.stroke();
    const pr = ee * .55, wob = sorte === 'rigolos' ? Math.sin(t * 9 + sg) * ee * .2 : 0, qx = ex + lx * ee * .38 + wob, qy = ey + ly * ee * .38 + wob * .5;
    if(sorte === 'coeurs'){ x.fillStyle = '#ff2d6f'; coeur(x, qx, qy, pr * 1.2); }
    else if(sorte === 'etoiles'){ x.fillStyle = '#ffb400'; etoile(x, qx, qy, pr * 1.25); }
    else { x.fillStyle = '#111'; x.beginPath(); x.arc(qx, qy, pr, 0, 6.29); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(qx - pr * .3, qy - pr * .3, pr * .3, 0, 6.29); x.fill(); }
  }
}
function coeur(x, cx, cy, r){ x.beginPath(); x.moveTo(cx, cy + r * .9); x.bezierCurveTo(cx - r * 1.6, cy - r * .2, cx - r * .6, cy - r * 1.3, cx, cy - r * .4); x.bezierCurveTo(cx + r * .6, cy - r * 1.3, cx + r * 1.6, cy - r * .2, cx, cy + r * .9); x.fill(); }
function etoile(x, cx, cy, r){ x.beginPath(); for(let k = 0; k < 10; k++){ const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * .45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); }

// la mini-carte ronde (en bas au milieu)
function miniCarte(){
  const c = $('carte'), x = c.getContext('2d'), w = c.width, W_ = G.W, k = (w / 2 - 6) / W_.R0;
  x.clearRect(0, 0, w, w); x.fillStyle = 'rgba(5,10,30,.6)'; x.beginPath(); x.arc(w / 2, w / 2, w / 2 - 2, 0, 6.29); x.fill();
  x.strokeStyle = W_.zone && W_.R < W_.R0 ? '#ffb347' : '#8fd3ff'; x.lineWidth = 2; x.beginPath(); x.arc(w / 2, w / 2, W_.R * k, 0, 6.29); x.stroke();
  for(const s of W_.serpents){ if(!s.vivant) continue; const big = s === G.moi; x.fillStyle = big ? '#fff' : s.eq === 0 ? '#3fa7ff' : s.eq === 1 ? '#ff4d6d' : 'rgba(255,220,120,.75)';
    x.beginPath(); x.arc(w / 2 + s.x * k, w / 2 + s.y * k, big ? 4 : 1.5 + Math.min(3, s.masse / 200), 0, 6.29); x.fill(); }
}
// le haut de l'écran : score et record à gauche, les 10 premiers à droite, la durée, le bonus en cours
function hud(){
  const W_ = G.W, moi = G.moi; $('score').textContent = score(moi.vivant ? moi.masse : 0); $('record').textContent = sv ? (sv.best[G.mode] || 0) : 0;
  const cl = classement(W_); const rg = cl.indexOf(moi) + 1;
  $('top').innerHTML = (G.mode === 'equipes' ? `<div class="eqs"><span class="b">🔵 ${scoreEquipe(W_, 0)}</span><span class="r">🔴 ${scoreEquipe(W_, 1)}</span></div>` : '') +
    cl.slice(0, petit() ? 5 : 10).map((s, i) => `<div class="${s === moi ? 'moi' : ''}"><i>${i + 1}</i>${esc(s.nom)}<b>${score(s.masse)}</b></div>`).join('') + (rg > 10 ? `<div class="moi"><i>${rg}</i>${esc(moi.nom)}<b>${score(moi.masse)}</b></div>` : '');
  let info = '';
  if(W_.duree){ const r = Math.max(0, W_.duree - W_.t); info += `⏱️ ${Math.floor(r / 60)}:${String(Math.floor(r % 60)).padStart(2, '0')}`; }
  if(W_.mode === 'tempete'){ const v = cl.length; info += ` · 🐍 ${v} en vie`; if(W_.t < W_.zone.debut) info += ` · 🌪️ dans ${Math.ceil(W_.zone.debut - W_.t)} s`; }
  $('info').textContent = info; $('info').style.display = info ? '' : 'none';
  if(moi.effet){ const B = BONUS[moi.effet]; $('effet').innerHTML = `<img src="${IMG}b_${moi.effet}.webp" alt="">${esc(B.n)} <b>${Math.ceil(moi.effetFin - W_.t)}</b>`; $('effet').style.display = ''; } else $('effet').style.display = 'none';
  $('boost').classList.toggle('vide', moi.masse <= CFG.masseMin && moi.effet !== 'the');
}

/* ---------- les commandes : joystick flottant à gauche, BOOST à droite ; souris ; clavier ---------- */
const keys = new Set(); let joy = null, boostDoigt = null, souris = null, sourisBoost = false, mode_ = 'doigt';
const joyEl = $('joy'), boostEl = $('boost');
addEventListener('keydown', e => { if(!G || G.fini) return; const k = e.key.toLowerCase();
  if(k === 'escape' || k === 'p'){ togglePause(); return; }
  if(['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' ', 'shift', 'q', 'd', 'a', 'z', 's', 'w'].includes(k)){ keys.add(k); if(k !== ' ' && k !== 'shift'){ mode_ = 'clavier'; document.body.classList.add('souris'); } e.preventDefault(); } });
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
cv.addEventListener('pointerdown', e => { ac(); sons(); if(!G || G.fini) return;
  if(e.pointerType === 'mouse'){ document.body.classList.add('souris'); mode_ = 'souris'; souris = [e.clientX, e.clientY]; sourisBoost = true; return; }
  document.body.classList.remove('souris'); mode_ = 'doigt'; if(joy) return;
  joy = { id:e.pointerId, x0:e.clientX, y0:e.clientY, x:e.clientX, y:e.clientY };
  joyEl.style.left = (e.clientX - 70) + 'px'; joyEl.style.top = (e.clientY - 70) + 'px'; joyEl.style.bottom = 'auto'; joyEl.classList.add('on'); bougeJoy(); });
addEventListener('pointermove', e => { if(e.pointerType === 'mouse'){ souris = [e.clientX, e.clientY]; if(G && !keys.size){ mode_ = 'souris'; document.body.classList.add('souris'); } return; }
  if(joy && e.pointerId === joy.id){ joy.x = e.clientX; joy.y = e.clientY; bougeJoy(); } });
function bougeJoy(){ const dx = joy.x - joy.x0, dy = joy.y - joy.y0, d = Math.hypot(dx, dy), k = Math.min(1, 46 / (d || 1)); joyEl.firstElementChild.style.transform = `translate(${dx * k}px, ${dy * k}px)`; }
const lache = e => { if(e.pointerType === 'mouse'){ sourisBoost = false; return; }
  if(joy && e.pointerId === joy.id){ joy = null; joyEl.firstElementChild.style.transform = ''; joyEl.style.left = joyEl.style.top = joyEl.style.bottom = ''; joyEl.classList.remove('on'); }
  if(boostDoigt === e.pointerId){ boostDoigt = null; boostEl.classList.remove('on'); } };
addEventListener('pointerup', lache); addEventListener('pointercancel', lache);
boostEl.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ac(); boostDoigt = e.pointerId; boostEl.classList.add('on'); if(G && G.moi.masse > CFG.masseMin) SON.boost(); if(navigator.vibrate && store.get('hnach-vib', true)) try{ navigator.vibrate(15); }catch(er){} });
boostEl.addEventListener('contextmenu', e => e.preventDefault());
function commandes(){
  if(window.__pilote) return;
  const p = G.moi; if(!p || !p.vivant) return;
  if(mode_ === 'clavier'){ let x = 0, y = 0; if(keys.has('arrowleft') || keys.has('q') || keys.has('a')) x--; if(keys.has('arrowright') || keys.has('d')) x++; if(keys.has('arrowup') || keys.has('z') || keys.has('w')) y--; if(keys.has('arrowdown') || keys.has('s')) y++; if(x || y) p.vise = Math.atan2(y, x); }
  else if(mode_ === 'souris' && souris){ const [sx, sy] = ecranDe(p.x, p.y); const dx = souris[0] - sx, dy = souris[1] - sy; if(Math.hypot(dx, dy) > 12) p.vise = Math.atan2(dy, dx); }
  else if(joy){ const dx = joy.x - joy.x0, dy = joy.y - joy.y0; if(Math.hypot(dx, dy) > 12) p.vise = Math.atan2(dy, dx); }
  const avant = p.veutBoost; p.veutBoost = boostDoigt != null || keys.has(' ') || keys.has('shift') || (mode_ === 'souris' && sourisBoost);
  if(p.veutBoost && !avant && mode_ !== 'doigt' && p.masse > CFG.masseMin) SON.boost();
}
document.addEventListener('visibilitychange', () => { if(document.hidden && G && !G.fini && !G.net){ G.pause = true; pauseFenetre(); } });
function togglePause(){ if(!G || G.fini) return; if(G.net){ G.net.demandeQuitter(); return; } G.pause = !G.pause; if(G.pause) pauseFenetre(); else { $('modal').classList.remove('on'); last = performance.now(); } }
function pauseFenetre(){ modal(`<div style="font-size:56px">⏸️</div><h2>Pause</h2><div class="rang"><button class="pill go" id="mRep">▶ Reprendre</button><button class="pill" id="mQuit">🏠 Quitter</button></div>`);
  $('mRep').onclick = () => togglePause(); $('mQuit').onclick = () => { G = null; $('modal').classList.remove('on'); document.body.classList.remove('jeu'); menu(); }; }
$('pause').onclick = () => togglePause();
function boutonSon(){ $('son').textContent = sonOn ? '🔊' : '🔇'; }
$('son').onclick = () => { sonOn = !sonOn; store.set('hnach-son', sonOn); boutonSon(); if(!sonOn) ambiance(false); }; boutonSon();

/* ---------- les boutons du menu ---------- */
$('who').onclick = () => choisir();
document.querySelectorAll('.mode').forEach(b => b.onclick = () => { mode = b.dataset.m; store.set('hnach-mode', mode); SON.tap(); menu(); });
$('enligne').onclick = async () => { if(!joueur && !(await choisir())) return; SON.tap(); NET.ouvreSalon(); };
$('jouer').onclick = async () => { if(!joueur && !(await choisir())) return; try{ nouvellePartie(); }catch(e){ window.__hnachNote && __hnachNote('départ : ' + e.message, e.stack); } };
$('langue').onclick = () => { langue = langue === 'ar' ? 'fr' : langue === 'fr' ? 'off' : 'ar'; store.set('hnach-langue', langue); boutonLangue(); dit('go', '', true); };

// pour les tests
window.__hnach = { NET, get G(){ return G; }, get sv(){ return sv; }, nouvellePartie, fin, setJoueur, prendBonus:(k) => import('./regles.js').then(m => m.prendBonus(G.W, G.moi, k)) };

(async () => { const n = window.Famille ? Famille.player() : null; if(n) await setJoueur(n); else menu(); })();
