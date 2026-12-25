/* Les Écuries d'Essil — l'interface : la cour, le club-house (cours et quiz), la sellerie, le marchand, l'écurie, les concours. */
import { FILET, SELLE, ROBES, RACES, OUTILS, ORDRE, PANSAGE_QCM, HARNAIS_QCM, CHEVAUX, STATS, COULEURS, HEX, RAYONS, NOURRITURE, EPREUVES, BROSSES, DEPART_BROSSES, FINIS, SANS_FINI, COAT } from './data.js';
import { GALOPS } from './galops.js';
import { Duel } from './duel.js';
import { NOUVEAUX } from '../khayl/chevaux.js';
import { ANCRES_K } from '../khayl/ancres.js';
import { MONITEURS } from '../khayl/regles.js';
import { reprise } from './reprise.js';
import { PRESTIGE, CLUB_VENTE, POULAINS, ETAPES, ETAPE, age as ageDe, possible as educPossible, seance as educSeance, faite as educFaite, monte as educMonte, pretConcours, stats as educStats, taille as educTaille, photoDe as educPhoto, prixPoulain, AGE_JOURS } from './elevage.js';
import { ANCRES_2 } from './ancres2.js';
import { niveau, depart, xpPour, MONTEES, gainCours, gainConcours, ajoute, qualites, betises, AGE_MONTE, NIV_MAX } from './progres.js';

const $ = id => document.getElementById(id);
const IMG = new URL('img/', import.meta.url).href;   // marche depuis essil/les-ecuries.html comme depuis jeux/les-ecuries.html
const esc = s => String(s).replace(/[<>&"]/g, c => ({ '<':'&lt;', '>':'&gt;', '&':'&amp;', '"':'&quot;' }[c]));
const shuffle = a => { a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, n) => shuffle(a).slice(0, n);
const RACE_IMG = { 'Connemara':'r-connemara', 'Shetland':'r-shetland', 'Haflinger':'r-haflinger', 'Camargue':'r-camargue', 'Fjord':'r-fjord', 'Barbe':'r-barbe', 'Percheron':'r-percheron', 'Appaloosa':'c-tachete', 'Selle français':'r-sellefrancais', 'Frison':'r-frison', 'Pur-sang anglais':'r-pursang', 'Pur-sang arabe':'r-arabe', 'Pure race espagnole':'r-espagnol' };
const DEF = Object.fromEntries(CHEVAUX.map(h => [h.id, h]));
const KIMG = new URL('../khayl/img/', import.meta.url).href;     // 20/12 : les images de Khayl (chevaux des propriétaires, matériel, moniteurs, écuries)
NOUVEAUX.filter(h => h.prop).forEach(h => { DEF[h.id] = Object.assign({}, h, { k:true }); });   // les chevaux des propriétaires (pensions)
CLUB_VENTE.forEach(h => { if(!DEF[h.id]) DEF[h.id] = h; }); PRESTIGE.forEach(h => { DEF[h.id] = Object.assign({ prestige:true }, h); });   // 22/12 : plus de chevaux à vendre
const DEF0 = Object.assign({}, DEF);   // les fiches d'origine (avant les noms choisis par la cavalière)
const photo = id => DEF[id] && DEF[id].img ? `${IMG}h-${DEF[id].img}.webp` : DEF[id] && DEF[id].k ? `${KIMG}h-${id}.webp` : `${IMG}h-${id}.webp`;   // la photo réaliste du cheval (ComfyUI, 15/11)
const raceImg = r => r.h ? 'h-' + r.h : 'r-' + r.id;            // les nouvelles races : la photo du cheval de cette race
// toutes les brosses (celles d'avant + celles à acheter)
const BR = Object.fromEntries([...OUTILS.map(o => [o.id, o]), ...BROSSES.filter(b => b.n).map(b => [b.id, b])]);

/* ---------- sauvegarde ---------- */
const store = { get(k, d){ try{ const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); }catch(e){ return d; } }, set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} } };
let player = null, S = null;
const key = () => 'ecuries:' + player;
const newHorse = eq => ({ eq:eq || {}, dirt:.6, faim:55, soif:80, moral:60, t:Date.now(), gour:[], deco:{}, flots:{} });
const fresh = () => ({ v:1, t:0, coins:100, horses:{ noisette:newHorse({ licol:'marine', filet:'havane', selle:'havane' }) }, owned:{ 'licol:marine':1, 'filet:havane':1, 'selle:havane':1 }, cur:'noisette', best:{}, ecole:{}, n:{ quiz:0, pansages:0, concours:0 }, brosses:Object.fromEntries(DEPART_BROSSES.map(b => [b, 1])), galops:{}, ecuries:{ club:1 }, ecV:'club', aide:null, aideJ:null, offres:null, sable:'', annonces:[], lecons:{}, tenue:['bombe'] });
function save(){ S.t = Date.now(); store.set(key(), S); }
/* 21/11 (demandes d'Essil) : le pansage se fait une fois par jour (propre toute la journée, il faut le refaire le lendemain) ;
   un abreuvoir automatique dans le box : il n'a jamais soif ; une balle de foin : il grignote, l'appétit ne descend pas sous 60 ;
   au pré (avec Hamza) : le moral remonte tout seul. */
const aujourdhui = () => new Date().toDateString();
function decay(){ const now = Date.now(), jour = aujourdhui(); Object.values(S.horses).forEach(h => {
  if(h.pj && h.pj !== jour && h.dirt < .6){ h.dirt = .6; }
  const hrs = Math.max(0, (now - (h.t || now)) / 36e5); if(hrs < .02) return;
  if(!h.pj) h.dirt = Math.min(1, h.dirt + hrs / 9);
  h.faim = Math.max(h.foin ? Math.max(60, Math.min(h.faim, 60)) : 0, h.faim - hrs * 11);
  h.soif = h.abreuvoir ? 100 : Math.max(0, (h.soif == null ? 70 : h.soif) - hrs * 14);
  h.moral = h.pre ? Math.min(100, h.moral + hrs * 15) : Math.max(20, h.moral - hrs * 2);
  if(h.bj !== jour && !h.pre) h.moral = Math.max(20, h.moral - hrs * 1.5);   // 20/12 : un box sale (crottin, vieille litière), ça le rend grognon
  h.t = now; }); }
const tracked = new Set();
async function setPlayer(name){
  player = name; const old = store.get(key(), null); S = Object.assign(fresh(), old || {});
  if(old && !old.brosses) S.brosses = Object.fromEntries(ORDRE.map(b => [b, 1]));   // une écurie d'avant le 15/11 garde toute sa trousse de pansage
  S.galops = S.galops || {}; S.ecuries = S.ecuries || { club:1 }; S.annonces = S.annonces || []; S.lecons = S.lecons || {}; S.tenue = S.tenue || ['bombe']; if(!S.owned['plus:bombe']) S.owned['plus:bombe'] = 1;
  if(window.Famille){ if(!tracked.has(name)){ tracked.add(name); Famille.track('ecuries', name, [key()]); }
    await sync(name); }
  if(!S.horses[S.cur] || S.horses[S.cur].pension) S.cur = ownedIds()[0] || Object.keys(S.horses)[0]; refreshDefs(); decay(); echeances(); renderWho(); coins(0);
}
/* Deux appareils (PC le matin, tablette le soir) : on RÉUNIT les deux sauvegardes au lieu de garder la plus récente.
   Sinon un onglet resté ouvert sur le PC réécrivait par-dessus les achats faits sur la tablette (Essil, 11/11).
   Rien ne se perd : chevaux et matériel = tout ce qui existe d'un côté ou de l'autre, records = le meilleur, pièces = l'appareil le plus récent. */
function merge(d){
  let ch = false; const newer = (d.t || 0) > (S.t || 0);
  Object.entries(d.horses || {}).forEach(([id, h]) => { const m = S.horses[id]; if(!m){ S.horses[id] = h; ch = true; return; } const xp = Math.max(h.xp || 0, m.xp || 0), pts = [0, 1, 2, 3].map(i => Math.max((h.pts || [])[i] || 0, (m.pts || [])[i] || 0)); if((h.t || 0) > (m.t || 0)) Object.assign(m, h); if(xp > (m.xp || 0)){ m.xp = xp; ch = true; } if(pts.some((v, i) => v > ((m.pts || [])[i] || 0))){ m.pts = pts; ch = true; } });   // 25/12 : le niveau d'un cheval ne redescend jamais
  Object.keys(d.owned || {}).forEach(k => { if(!S.owned[k]){ S.owned[k] = 1; ch = true; } });
  Object.entries(d.best || {}).forEach(([k, v]) => { if(v != null && (S.best[k] == null || v < S.best[k])){ S.best[k] = v; ch = true; } });
  Object.entries(d.ecole || {}).forEach(([k, v]) => { if(v > (S.ecole[k] || 0)){ S.ecole[k] = v; ch = true; } });
  Object.entries(d.n || {}).forEach(([k, v]) => { if(v > (S.n[k] || 0)){ S.n[k] = v; ch = true; } });
  Object.keys(d.brosses || {}).forEach(k => { S.brosses = S.brosses || {}; if(!S.brosses[k]){ S.brosses[k] = 1; ch = true; } });
  Object.entries(d.galops || {}).forEach(([k, v]) => { const m = S.galops[k] = S.galops[k] || {}; ['theo', 'prat'].forEach(x => { if(v[x] && !m[x]){ m[x] = v[x]; ch = true; } }); if(v.date && !m.date){ m.date = v.date; ch = true; } });
  Object.keys(d.ecuries || {}).forEach(k => { if(!S.ecuries[k]){ S.ecuries[k] = 1; ch = true; } });
  if(newer) ['aide', 'aideJ', 'offres', 'sable', 'lecons', 'tenue'].forEach(k => { if(d[k] !== undefined && JSON.stringify(d[k]) !== JSON.stringify(S[k])){ S[k] = d[k]; ch = true; } });
  if(newer){ Object.keys(S.horses).forEach(id => { if(S.horses[id].pension && d.horses && !d.horses[id] && (S.horses[id].pension.depuis || 0) < (d.t || 0)){ delete S.horses[id]; ch = true; } }); }   // une pension rendue sur l'autre appareil
  if(newer){ if(S.coins !== d.coins){ S.coins = d.coins; ch = true; } if(d.cur && S.horses[d.cur] && !syncedOnce) S.cur = d.cur; }
  return ch;
}
let syncedOnce = false, syncing = false;
async function sync(name){
  if(!window.Famille || !name || syncing) return; syncing = true;
  try{ const r = await Famille.load('ecuries', name), d = r && r[key()];
    if(d && player === name && S){ const had = Object.keys(S.horses).length, ch = merge(d); syncedOnce = true;
      // l'autre appareil n'a pas tout ce qu'on a ici : on renvoie la sauvegarde réunie
      const more = Object.keys(S.horses).some(id => !(d.horses || {})[id]) || Object.keys(S.owned).some(k => !(d.owned || {})[k]);
      if(ch || more){ S.t = Math.max(S.t || 0, d.t || 0); store.set(key(), S); }   // sans avancer l'heure : les pièces restent celles du dernier appareil où l'on a vraiment joué
      if(ch){ coins(0); if(Object.keys(S.horses).length > had && typeof refreshAfterSync === 'function') refreshAfterSync(); } } }catch(e){}
  syncing = false;
}
function refreshAfterSync(){ if(['hub', 'market', 'concours', 'shop', 'galops'].includes(cur)) go(cur); }
// un onglet resté ouvert reprend ce qui a été fait ailleurs dès qu'on y revient, puis toutes les minutes
document.addEventListener('visibilitychange', () => { if(!document.hidden && player) sync(player); });
window.addEventListener('focus', () => { if(player) sync(player); });
setInterval(() => { if(!document.hidden && player) sync(player); }, 60000);
const KIDS = ['essil', 'salma', 'amine', 'anis', 'imen'];
const avatarOf = n => { const k = n.toLowerCase(); if(KIDS.includes(k)) return `../jeux/avatars/${k}.webp`; const h = window.Famille && Famille.head && Famille.head(n); return h ? '../jeux/' + h.img : '../jeux/avatars/mascotte-nour.webp'; };
function renderWho(){ $('who1').innerHTML = `<img src="${avatarOf(player)}" alt="">${esc(player)}`;
  const o = $('owner'); if(o) o.textContent = (/^[aeiouyhàâéèêîôû]/i.test(player) ? "d'" : 'de ') + player; }   // la page de la famille : « Les Écuries de Salma », « d'Amine »…
async function choose(){ const n = await Famille.choosePlayer({ title:'Qui monte à cheval ?', cancel:!!player, extra:[{ name:'Anis', color:'#0f766e', emoji:'🧔' }, { name:'Imen', color:'#b4235a', emoji:'👩' }], avatar:k => `<img src="../jeux/avatars/${k.name.toLowerCase()}.webp" alt="" onerror="this.replaceWith(document.createTextNode('${k.emoji}'))">` }); if(n) await setPlayer(n); return n; }

/* ---------- sons ---------- */
let AC = null, sndOn = store.get('ecuries-son', true);
function audio(){ if(!AC){ try{ AC = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){} } if(AC && AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, d = .15, type = 'sine', vol = .15, slide = 0, when = 0){ if(!sndOn || !audio()) return; const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f * slide), t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + .03); }
let noiseBuf = null;
function noise(d = .08, vol = .2, freq = 900, q = 1, when = 0){ if(!sndOn || !audio()) return; if(!noiseBuf){ noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const a = noiseBuf.getChannelData(0); for(let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const t = AC.currentTime + when, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t, Math.random() * .5, d + .02); }
let brushT = 0;
const SFX = {
  tap(){ tone(620, .06, 'triangle', .09); }, ok(){ tone(660, .12, 'triangle', .14); tone(990, .2, 'triangle', .12, 1, .09); }, ko(){ tone(200, .22, 'sawtooth', .07, .7); },
  coin(){ tone(1320, .08, 'square', .06); tone(1760, .16, 'square', .06, 1, .07); }, brosse(){ const n = performance.now(); if(n - brushT < 110) return; brushT = n; noise(.09, .12, 2600 + Math.random() * 900, .8); },
  croque(){ for(let i = 0; i < 5; i++) noise(.07, .2, 1500, 2, i * .16); }, sabot1(){ noise(.05, .16, 300, 3); }, sabot2(){ noise(.05, .2, 340, 3); }, sabot3(){ noise(.05, .22, 280, 3); noise(.05, .18, 330, 3, .09); },
  saut(){ tone(300, .25, 'sine', .1, 2.2); }, pose(){ noise(.12, .3, 180, 2); }, barre(){ tone(520, .08, 'square', .1); tone(390, .1, 'square', .1, 1, .09); noise(.2, .25, 700, 1, .05); }, refus(){ tone(240, .3, 'sawtooth', .09, .6); },
  plouf(){ noise(.4, .3, 900, .6); }, cloche(){ tone(1568, .5, 'sine', .16); tone(2093, .5, 'sine', .08); }, bravo(){ [523, 659, 784, 1047].forEach((f, i) => tone(f, .4, 'triangle', .14, 1, i * .12)); for(let k = 0; k < 14; k++) noise(.1, .08, 2500 + Math.random() * 2000, .7, .5 + k * .06); }, fin(){ tone(392, .3, 'triangle', .12); tone(330, .4, 'triangle', .12, 1, .25); },
  hennit(){ if(!sndOn || !audio()) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(), l = AC.createOscillator(), lg = AC.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(1500, t + .15); o.frequency.exponentialRampToValueAtTime(420, t + .9); l.frequency.value = 22; lg.gain.value = 120; l.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .05); g.gain.exponentialRampToValueAtTime(.001, t + .95); o.connect(g); g.connect(AC.destination); o.start(t); l.start(t); o.stop(t + 1); l.stop(t + 1); }
};
const sfx = n => { try{ SFX[n] && SFX[n](); }catch(e){} };
function setSnd(on){ sndOn = on; store.set('ecuries-son', on); document.querySelectorAll('[data-snd]').forEach(b => b.textContent = on ? '🔊' : '🔇'); }

/* ---------- petites choses communes ---------- */
let toastT = null; function toast(m, ms = 2600){ const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
function coins(n, quiet){ if(n){ S.coins = Math.max(0, S.coins + n); save(); if(n > 0 && !quiet) sfx('coin'); } document.querySelectorAll('[data-coins]').forEach(e => { e.textContent = '🪙 ' + S.coins; if(n){ e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); } }); }
function party(n = 40){ const P = $('party'), E = ['🏵️', '✨', '🥕', '⭐', '🍎', '🐴']; for(let i = 0; i < n; i++){ const s = document.createElement('i'); s.textContent = E[i % E.length]; s.style.left = Math.random() * 100 + 'vw'; s.style.fontSize = 18 + Math.random() * 24 + 'px'; s.style.animationDuration = 2.2 + Math.random() * 2.2 + 's'; s.style.animationDelay = Math.random() * .8 + 's'; P.appendChild(s); setTimeout(() => s.remove(), 5600); } }
function modal(html){ $('mBox').innerHTML = html; $('modal').classList.add('on'); }
const closeModal = () => $('modal').classList.remove('on');
const starsOf = n => n >= 9 ? 3 : n >= 7 ? 2 : n >= 5 ? 1 : 0, starTxt = k => '★'.repeat(k) + '☆'.repeat(3 - k);
const statBars = s => `<div class="st">${STATS.map((n, i) => `<span>${n}</span><i style="--w:${s[i] * 20}%"></i>`).join('')}</div>`;

/* =====================================================================
   LE CLUB-HOUSE : trois cours, chacun avec « J'apprends » et un quiz
   ===================================================================== */
const COURS = [
  { id:'harnais', ic:'🎗️', n:'Le filet et la selle', d:'Le nom de chaque partie, et à quoi elle sert', tabs:[['filet', 'Le filet'], ['selle', 'La selle'], ['quiz', '🎯 Le quiz']] },
  { id:'robes', ic:'🎨', n:'Les robes et les races', d:'Bai, alezan, isabelle… Frison, Barbe, Shetland…', tabs:[['robes', 'Les robes'], ['races', 'Les races'], ['quiz', '🎯 Le quiz']] },
  { id:'pansage', ic:'🧽', n:'Le pansage', d:'Chaque brosse, à quoi elle sert, et dans quel ordre', tabs:[['outils', 'Les brosses'], ['quiz', '🎯 Le quiz']] }
];
let cours = null, tab = null, Q = null;
function renderEcole(){ $('ecoleTiles').innerHTML = COURS.map((c, i) => `<button class="tile c${i + 1}" data-cours="${c.id}"><span aria-hidden="true">${c.ic}</span><div><b>${c.n}</b><small>${c.d}</small><small class="stars">${starTxt(starsOf(S.ecole[c.id] || 0))}${S.ecole[c.id] != null ? ' · meilleur quiz : ' + S.ecole[c.id] + ' / 10' : ''}</small></div></button>`).join('') +
  `<div class="tile" style="background:#fff8;box-shadow:none"><span aria-hidden="true">🪙</span><div><b>Comment gagner des pièces ?</b><small>5 pièces par bonne réponse du premier coup, 25 de plus pour un sans-faute. Et aussi en pansant tes chevaux et en concours.</small></div></div>`; }
$('ecoleTiles').onclick = e => { const b = e.target.closest('[data-cours]'); if(!b) return; sfx('tap'); openCours(b.dataset.cours); };
function openCours(id, t){ cours = COURS.find(c => c.id === id); go('lecon'); $('lTitle').textContent = cours.n; showTab(t || cours.tabs[0][0]); }
function showTab(t){ tab = t; $('lTabs').innerHTML = cours.tabs.map(([k, n]) => `<button class="chip ${k === t ? 'on' : ''}" data-tab="${k}">${n}</button>`).join(''); const B = $('lBody'); B.parentElement.scrollTop = 0;
  if(t === 'filet' || t === 'selle') diagram(B, t, t === 'filet' ? FILET : SELLE);
  else if(t === 'robes') B.innerHTML = `<div class="cards">${ROBES.map(r => `<div class="card"><img src="${IMG}c-${r.id}.webp" alt="" loading="lazy"><b>${r.n}</b><small>${r.d}</small></div>`).join('')}</div>`;
  else if(t === 'races') B.innerHTML = `<div class="cards">${RACES.map(r => `<div class="card"><img ${r.h ? 'class="ph" ' : ''}src="${IMG}${raceImg(r)}.webp" alt="" loading="lazy"><b>${r.n}</b><em>${r.o}</em><small>${r.d}</small></div>`).join('')}</div>`;
  else if(t === 'outils') B.innerHTML = `<p style="margin:0 0 10px;color:var(--mist)">Dans l'ordre du pansage. Ensuite, va t'entraîner pour de vrai dans nos écuries !</p><div class="cards">${OUTILS.map((o, i) => `<div class="card sq"><img src="${IMG}o-${o.id}.webp" alt="" loading="lazy"><b>${i < 7 ? (i + 1) + '. ' : ''}${o.n}</b><em>${o.ou}</em><small>${o.d}</small></div>`).join('')}</div>`;
  else startQuiz(); }
$('lTabs').onclick = e => { const b = e.target.closest('[data-tab]'); if(!b) return; sfx('tap'); showTab(b.dataset.tab); };
function pins(parts, cls = () => ''){ return parts.map((p, i) => `<button class="pin ${cls(p, i)}" style="left:${p.x}%;top:${p.y}%" data-pin="${p.id}" aria-label="Partie ${i + 1}">${i + 1}</button>`).join(''); }
function diagram(B, which, parts){
  B.innerHTML = `<div class="diagram"><img src="${IMG}${which}.webp" alt="">${pins(parts)}</div><div class="info" id="dInfo"><b>Touche un numéro</b><span>pour découvrir le nom de la partie et à quoi elle sert.</span></div>`;
  B.querySelector('.diagram').onclick = e => { const b = e.target.closest('[data-pin]'); if(!b) return; sfx('tap'); const p = parts.find(x => x.id === b.dataset.pin); B.querySelectorAll('.pin').forEach(x => x.classList.toggle('on', x === b)); $('dInfo').innerHTML = `<b>${p.n}</b><span>${p.r}</span>`; };
}
// ----- le quiz : 10 questions -----
function buildQuiz(id){
  const qcm = x => ({ type:'qcm', q:x.q, opts:shuffle(x.o).map(t => ({ t })), a:x.a, why:x.w });
  if(id === 'harnais'){ const f = pick(FILET, 4).map(p => ({ type:'pin', img:'filet', parts:FILET, target:p })), s = pick(SELLE, 3).map(p => ({ type:'pin', img:'selle', parts:SELLE, target:p }));
    return shuffle([...f, ...s]).concat(pick(HARNAIS_QCM, 3).map(qcm)); }
  if(id.startsWith('galop')){ const g = GALOPS.find(x => 'galop' + x.n === id); return pick(g.q, 10).map(qcm); }
  if(id === 'robes'){ const one = (list, pre, x, quoi) => ({ type:'qcm', q:quoi, img:pre === 'r-' ? raceImg(x) : pre + x.id, opts:shuffle([x, ...pick(list.filter(y => y.id !== x.id), 3)]).map(y => ({ t:y.n })), a:x.n, why:x.n + ' : ' + x.d });
    return shuffle([...pick(ROBES, 5).map(x => one(ROBES, 'c-', x, 'Quelle est cette robe ?')), ...pick(RACES, 5).map(x => one(RACES, 'r-', x, 'Quelle est cette race ?'))]); }
  const CLUE = { curepied:'Avec quel outil enlève-t-on la terre et les cailloux sous les sabots ?', etrille:'Quel outil en caoutchouc décolle la boue séchée quand on frotte en faisant des ronds ?', bouchon:'Quelle brosse aux poils durs chasse la poussière du corps et des jambes ?', brossedouce:'Quelle est la seule brosse qu\'on a le droit de passer sur la tête ?', eponge:'Avec quoi nettoie-t-on le coin des yeux et les naseaux ?', peigne:'Avec quoi démêle-t-on la crinière et la queue, mèche par mèche ?', graisse:'Que met-on au pinceau sur les sabots propres, tout à la fin ?', couteau:'Avec quoi racle-t-on l\'eau sur le corps après la douche ?' };
  const tool = x => ({ type:'qcm', q:CLUE[x.id], pics:true, opts:shuffle([x, ...pick(OUTILS.filter(y => y.id !== x.id), 3)]).map(y => ({ t:y.n, img:'o-' + y.id })), a:x.n, why:x.n + ' : ' + x.d });
  return [...pick(OUTILS, 4).map(tool), { type:'ordre' }, ...pick(PANSAGE_QCM, 5).map(qcm)];
}
function startQuiz(){ Q = { list:buildQuiz(cours.id), i:0, good:0, gain:0 }; showQ(); }
function showQ(){
  const B = $('lBody'), q = Q.list[Q.i]; B.parentElement.scrollTop = 0; let first = true, done = false;
  const head = `<div class="qhead"><span>Question ${Q.i + 1} / ${Q.list.length}</span><div class="bar"><i style="width:${Q.i / Q.list.length * 100}%"></i></div><span>✔ ${Q.good}</span></div>`;
  const finish = (ok, why) => { if(done) return; done = true; if(ok && first){ Q.good++; Q.gain += 5; coins(5); } $('qWhy').innerHTML = (ok ? (first ? '✔ <b>Oui !</b> ' : '✔ ') : '') + why; $('qNext').hidden = false; };
  const foot = `<div class="why" id="qWhy"></div><div class="row c"><button class="pill go" id="qNext" hidden>${Q.i + 1 < Q.list.length ? 'Suivant →' : 'Voir mon résultat →'}</button></div>`;
  if(q.type === 'qcm'){
    B.innerHTML = `<div class="quiz">${head}<div class="qq">${q.q}</div>${q.img ? `<img class="qimg" src="${IMG}${q.img}.webp" alt="">` : ''}<div class="opts ${q.pics ? 'pics' : ''}">${q.opts.map(o => `<button class="opt" data-v="${esc(o.t)}">${o.img ? `<img src="${IMG}${o.img}.webp" alt="">` : ''}${o.t}</button>`).join('')}</div>${foot}</div>`;
    B.querySelector('.opts').onclick = e => { const b = e.target.closest('.opt'); if(!b || done) return; if(b.dataset.v === q.a){ b.classList.add('ok'); sfx('ok'); finish(true, q.why); } else { b.classList.add('ko'); sfx('ko'); first = false; $('qWhy').textContent = 'Pas tout à fait… essaie encore !'; } };
  } else if(q.type === 'pin'){
    B.innerHTML = `<div class="quiz" style="max-width:820px">${head}<div class="qq">Touche : <span style="color:var(--red)">${q.target.n.toLowerCase()}</span></div><div class="diagram"><img src="${IMG}${q.img}.webp" alt="">${q.parts.map(p => `<button class="pin" style="left:${p.x}%;top:${p.y}%" data-pin="${p.id}" aria-label="?">?</button>`).join('')}</div>${foot}</div>`;
    B.querySelector('.diagram').onclick = e => { const b = e.target.closest('[data-pin]'); if(!b || done) return; if(b.dataset.pin === q.target.id){ b.classList.add('ok'); b.textContent = '✔'; sfx('ok'); finish(true, q.target.n + ' — ' + q.target.r); } else { b.classList.add('ko'); sfx('ko'); first = false; const w = q.parts.find(p => p.id === b.dataset.pin); b.textContent = '✖'; $('qWhy').textContent = 'Ça, c\'est ' + w.n.toLowerCase() + '. Essaie encore !'; } };
  } else {   // remettre le pansage dans l'ordre
    let seq = []; const draw = () => { B.querySelector('.seq').innerHTML = ORDRE.map((id, k) => seq[k] ? `<img src="${IMG}o-${seq[k]}.webp" alt="">` : `<span>${k + 1}</span>`).join(''); };
    B.innerHTML = `<div class="quiz">${head}<div class="qq">Le pansage dans l'ordre : touche les outils du premier au dernier.</div><div class="seq"></div><div class="opts pics">${shuffle(ORDRE).map(id => { const o = OUTILS.find(x => x.id === id); return `<button class="opt" data-v="${id}"><img src="${IMG}o-${id}.webp" alt="">${o.n}</button>`; }).join('')}</div>${foot}</div>`; draw();
    B.querySelector('.opts').onclick = e => { const b = e.target.closest('.opt'); if(!b || done || b.disabled) return; const want = ORDRE[seq.length];
      if(b.dataset.v === want){ seq.push(want); b.disabled = true; b.classList.add('ok'); sfx('tap'); draw(); if(seq.length === ORDRE.length){ sfx('ok'); finish(true, 'Cure-pied, étrille, bouchon, brosse douce, éponge, peigne, et la graisse à la fin : parfait !'); } }
      else { b.classList.add('ko'); setTimeout(() => b.classList.remove('ko'), 600); sfx('ko'); first = false; $('qWhy').textContent = seq.length === 0 ? 'On commence toujours par les pieds…' : 'Pas encore celui-là. Pense : on décolle la saleté, on la chasse, on fait briller, puis les détails.'; } };
  }
  $('qNext').onclick = () => { sfx('tap'); Q.i++; if(Q.i < Q.list.length) showQ(); else endQuiz(); };
}
function endQuiz(){
  if(cours.galop) return endGalopTheo();
  const n = Q.good, perfect = n === Q.list.length, st = starsOf(n); if(perfect){ Q.gain += 25; coins(25); } S.ecole[cours.id] = Math.max(S.ecole[cours.id] || 0, n); S.n.quiz++; save(); if(st >= 2) party(); sfx(st ? 'bravo' : 'fin');
  $('lBody').innerHTML = `<div class="quiz" style="text-align:center;align-items:center"><div class="medal">${perfect ? '🏆' : st >= 2 ? '🥇' : st ? '🥈' : '📚'}</div><h2 style="font-size:34px;color:var(--navy2)">${n} / ${Q.list.length} du premier coup</h2><div class="stars" style="font-size:40px">${starTxt(st)}</div>
    <p style="margin:0;font-size:19px">Tu gagnes <b>${Q.gain} pièces</b> 🪙${perfect ? ' (dont 25 pour le sans-faute !)' : ''}</p><div class="row c"><button class="pill go" id="qAgain">🔁 Encore un quiz</button><button class="pill" id="qLearn">📖 Revoir la leçon</button><button class="pill sun" data-go="hub">🏠 La cour</button></div></div>`;
  $('qAgain').onclick = () => { sfx('tap'); startQuiz(); }; $('qLearn').onclick = () => { sfx('tap'); showTab(cours.tabs[0][0]); };
}

/* =====================================================================
   LA SELLERIE ET LE MARCHAND
   ===================================================================== */
let rayon = 'brosses', fini = '';
const hexOf = v => HEX[String(v || '').split('~')[0]] || '#555';
const owns = (r, c) => !!S.owned[r + ':' + c];
function renderShop(){
  $('shopTabs').innerHTML = `<button class="chip ${rayon === 'brosses' ? 'on' : ''}" data-r="brosses">🧽 Brosses</button><button class="chip ${rayon === 'boxes' ? 'on' : ''}" data-r="boxes">🎀 Les boxes</button><button class="chip ${rayon === 'plus' ? 'on' : ''}" data-r="plus">🎒 Encore plus</button>` + RAYONS.map(r => `<button class="chip ${r.id === rayon ? 'on' : ''}" data-r="${r.id}">${r.ic} ${r.n}</button>`).join('');
  if(rayon === 'brosses') return renderBrosses();
  if(rayon === 'boxes') return renderBoxes();
  if(rayon === 'plus') return renderPlus();
  const r = RAYONS.find(x => x.id === rayon), cur = S.horses[S.cur], d = DEF[S.cur], fl = SANS_FINI.includes(r.id) ? FINIS.slice(0, 1) : FINIS, F = fl.find(f => f[0] === fini) || fl[0], prix = Math.round(r.prix * F[2] / 5) * 5;
  $('shopInfo').innerHTML = `${r.d} <b>${prix} 🪙</b> la couleur. Tu habilles : <b>${d.n}</b>.` + (fl.length > 1 ? `<div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap">${fl.map(f => `<button class="chip ${f[0] === F[0] ? 'on' : ''}" data-fini="${f[0]}">${f[1]}</button>`).join('')}</div>` : '');
  $('shopGrid').innerHTML = r.cols.map(c0 => { const c = c0 + (F[0] ? '~' + F[0] : ''), col = COULEURS.find(x => x[0] === c0), has = owns(r.id, c), on = cur.eq[r.id] === c;
    return `<div class="item"><div class="sw ${F[0] ? 'f' + F[0] : ''}" style="background-color:${col[2]}">${r.ic}</div><b>${r.n} ${col[1].toLowerCase()}${F[0] ? ' ' + F[1].replace(/^\S+ /, '').toLowerCase() : ''}</b>${has ? `<button class="pill ${on ? 'go' : ''}" data-eq="${c}">${on ? '✔ Sur ' + d.n : 'Mettre à ' + d.n}</button>` : `<button class="pill sun" data-buy="${c}" ${S.coins < prix ? 'disabled' : ''}>${prix} 🪙</button>`}</div>`; }).join('');
}
// les brosses : on en a trois au départ (cure-pied, étrille, brosse douce), les autres s'achètent (15/11)
function renderBrosses(){
  $('shopInfo').innerHTML = 'Pour le pansage complet, il te faut toute la trousse. Les brosses servent pour tous tes chevaux.';
  const tout = [...ORDRE.filter(id => !BROSSES.some(b => b.id === id)).map(id => ({ id, prix:0 })), ...BROSSES];
  $('shopGrid').innerHTML = tout.map(b => { const o = BR[b.id], has = S.brosses[b.id];
    return `<div class="item"><img src="${IMG}o-${b.id}.webp" alt="" style="width:92px;height:92px;border-radius:16px;object-fit:cover"><b>${o.n.replace(/^(Le |La |L')/, '')}</b><small style="color:var(--mist);font-size:13px;line-height:1.25">${esc(b.d || o.d)}</small>${has ? '<button class="pill go" disabled>✔ Dans ta trousse</button>' : `<button class="pill sun" data-buyb="${b.id}" ${S.coins < b.prix ? 'disabled' : ''}>${b.prix} 🪙</button>`}</div>`; }).join(''); }
/* les boxes (21/11, demandé par Essil) : décorer le box de chaque cheval, un abreuvoir (jamais soif) et une balle de foin */
const BOX = [
  { id:'abreuvoir', n:'Abreuvoir automatique', prix:60, h:1, d:'Il boit quand il veut : il n\'a jamais soif.' },
  { id:'foin', n:'Balle de foin', prix:40, h:1, d:'Il grignote toute la journée : son appétit ne descend jamais sous 60.' },
  { id:'plaque', n:'Plaque dorée', prix:30, d:'Son nom sur une belle plaque en laiton.' },
  { id:'fanions', n:'Guirlande de fanions', prix:30, d:'Des fanions de toutes les couleurs au-dessus du box.' },
  { id:'fleurs', n:'Jardinière de géraniums', prix:35, d:'Des fleurs rouges devant la porte.' },
  { id:'jasmin', n:'Pot de jasmin', prix:35, d:'Le jasmin de Sidi Bou Saïd, qui sent si bon.' },
  { id:'lanterne', n:'Lanterne tunisienne', prix:45, d:'Une lanterne en cuivre aux verres de couleur.' },
  { id:'kilim', n:'Kilim au mur', prix:50, d:'Un tapis tunisien accroché au mur du box.' },
  { id:'fer', n:'Fer porte-bonheur', prix:25, d:'Un fer à cheval avec un ruban rouge, pour la chance.' },
  { id:'couverture', n:'Couverture d\'écurie', prix:40, d:'Pliée sur la barre : pour les nuits fraîches.' } ];
const aBox = (h, b) => b.h ? !!h[b.id] : !!(h.deco || {})[b.id];
const montreBox = (h, b) => b.h ? !!h[b.id] : (h.deco || {})[b.id] === 1;
function renderBoxes(){
  const h = S.horses[S.cur], d = DEF[S.cur]; h.deco = h.deco || {};
  $('shopInfo').innerHTML = `Pour le box de <b>${d.n}</b>. Change de cheval : ${ownedIds().map(id => `<button class="chip ${id === S.cur ? 'on' : ''}" data-hb="${id}">${DEF[id].n}</button>`).join(' ')}`;
  $('shopGrid').innerHTML = BOX.map(b => { const has = aBox(h, b), on = montreBox(h, b);
    return `<div class="item"><img src="${IMG}d-${b.id}.webp" alt="" style="width:92px;height:92px;object-fit:contain">${'<b>' + b.n + '</b>'}<small style="color:var(--mist);font-size:13px;line-height:1.25">${b.d}</small>${has ? (b.h ? '<button class="pill go" disabled>✔ Dans son box</button>' : `<button class="pill ${on ? 'go' : ''}" data-bx="${b.id}">${on ? '✔ Accroché' : 'Accrocher'}</button>`) : `<button class="pill sun" data-bb="${b.id}" ${S.coins < b.prix ? 'disabled' : ''}>${b.prix} 🪙</button>`}</div>`; }).join(''); }
$('shopInfo').onclick = e => { const f = e.target.closest('[data-fini]'); if(f){ sfx('tap'); fini = f.dataset.fini; renderShop(); return; } const b = e.target.closest('[data-hb]'); if(!b) return; sfx('tap'); S.cur = b.dataset.hb; save(); renderShop(); };
$('shopTabs').onclick = e => { const b = e.target.closest('[data-r]'); if(!b) return; sfx('tap'); rayon = b.dataset.r; renderShop(); };
$('shopGrid').onclick = e => {
  const bx = e.target.closest('[data-bb],[data-bx]'); if(bx){ const h = S.horses[S.cur], b = BOX.find(x => x.id === (bx.dataset.bb || bx.dataset.bx)); h.deco = h.deco || {};
    if(bx.dataset.bb){ if(S.coins < b.prix){ sfx('ko'); return; } if(b.h){ h[b.id] = true; if(b.id === 'abreuvoir') h.soif = 100; if(b.id === 'foin') h.faim = Math.max(h.faim, 60); } else h.deco[b.id] = 1; coins(-b.prix); sfx('coin'); toast(`${b.n} pour le box de ${DEF[S.cur].n} !`); }
    else { h.deco[b.id] = h.deco[b.id] === 1 ? 2 : 1; sfx('tap'); save(); }
    renderShop(); return; }
  const bb = e.target.closest('[data-buyb]'); if(bb){ const x = BROSSES.find(y => y.id === bb.dataset.buyb); if(S.coins < x.prix){ sfx('ko'); return; } S.brosses[x.id] = 1; coins(-x.prix); sfx('coin'); toast(`${BR[x.id].n} rejoint ta trousse de pansage !`); renderShop(); return; }
  const b = e.target.closest('[data-buy],[data-eq]'); if(!b) return; const r = RAYONS.find(x => x.id === rayon), cur = S.horses[S.cur];
  const F = FINIS.find(f => f[0] === (String(b.dataset.buy || '').split('~')[1] || '')) || FINIS[0], prix = Math.round(r.prix * F[2] / 5) * 5;
  if(b.dataset.buy){ if(S.coins < prix){ sfx('ko'); return; } S.owned[r.id + ':' + b.dataset.buy] = 1; cur.eq[r.id] = b.dataset.buy; coins(-prix); sfx('coin'); toast(`${r.n} acheté et mis à ${DEF[S.cur].n} !`); }
  else { cur.eq[r.id] = cur.eq[r.id] === b.dataset.eq && r.id !== 'filet' && r.id !== 'selle' ? null : b.dataset.eq; sfx('tap'); save(); }
  renderShop(); };
/* =====================================================================
   LA 3D : chargée seulement quand on entre à l'écurie ou en concours
   ===================================================================== */
let world = null, worldP = null;
function loadWorld(){
  if(worldP) return worldP;
  worldP = (async () => { const THREE = await import('../../lib/three-0.170.0.module.min.js'), M = await import('./monde.js'); try{ await document.fonts.load('800 50px "Baloo 2"'); }catch(e){}
    world = M.createWorld(THREE, $('gl'), { sfx, toast, hud:rideHud, finish:rideEnd, autres:() => duel && duel.actif ? duel.fantomes() : null, pick:i => openCare(ownedIds()[i]), spot:onSpot }); await world.modeles(player); return world; })();
  worldP.catch(() => { worldP = null; }); return worldP;
}
const ORDRE_CH = Object.fromEntries([...CHEVAUX, ...CLUB_VENTE, ...PRESTIGE].map((h, i) => [h.id, i]));
const ownedIds = () => Object.keys(S.horses).filter(id => DEF[id] && !S.horses[id].pension).sort((a, b) => (ORDRE_CH[a] ?? 900) - (ORDRE_CH[b] ?? 900));
const formOf = id => { const h = S.horses[id]; return (S.sable === aujourdhui() ? .03 : 0) + (h.bj === aujourdhui() ? .01 : 0) + .8 + .1 * (1 - h.dirt) + .08 * Math.min(1, h.faim / 70) + .03 * Math.min(1, (h.soif == null ? 70 : h.soif) / 70) + .05 * (h.moral / 100); };

/* ---------- l'écurie : en photos réalistes (15/11) ; le 3D ne sert plus qu'à voir le cheval harnaché ---------- */
let care = null, tool = null, feedOn = false, ph = null, phP = null, equip3D = false;
function loadPhoto(){ if(phP) return phP; phP = import('./photo.js').then(M => ph = M.createPhoto($('ph'), { sfx, pick:i => openCare(stableIds()[i]), spot:onSpot }, IMG, PO)); phP.catch(() => { phP = null; }); return phP; }
const PO = { ancres:Object.assign({}, ANCRES_K, ANCRES_2), cheval:photo, fondEcurie:null };
const TRAY = () => [...ORDRE, 'couteau', 'brossecrins', 'gant', 'lustrant'];
async function openStable(sel){
  decay(); save(); $('sHint').style.display = ''; $('sHint').textContent = 'J\'ouvre les écuries…'; ['sSide', 'sNavs', 'sTray', 'sBars'].forEach(id => $(id).style.display = 'none');
  try{ await loadPhoto(); }catch(e){ toast('Les écuries ne s\'ouvrent pas sur cet appareil.'); go('hub'); return; }
  if(cur !== 'stable') return; document.body.classList.add('ph'); equip3D = false;
  if(sel && S.horses[sel]) S.ecV = ecOf(sel); if(!S.ecuries[S.ecV || 'club']) S.ecV = 'club'; const E = ECS.find(e => e.id === (S.ecV || 'club')); PO.fondEcurie = E.fond ? KIMG + E.fond + '.webp' : null;
  const ids = stableIds(); ph.openStable(ids.map(id => ({ def:DEF[id], eq:S.horses[id].eq, dirt:S.horses[id].dirt, sueur:S.horses[id].sueur, id, h:S.horses[id] })), { at:Math.max(0, ids.indexOf(S.cur)) });
  care = null; stableUI(); if(sel) openCare(sel);
}
function stableUI(){
  const on = !!care, E = ECS.find(e => e.id === (S.ecV || 'club')); $('sName').textContent = on ? `${DEF[care].n} · ${DEF[care].race}` : E.n; ecChips(on);
  if(on){ $('sMove').style.display = S.horses[care].pension ? 'none' : ''; $('sNom').style.display = S.horses[care].pension ? 'none' : ''; $('sEduc').style.display = S.horses[care].poulain ? '' : 'none'; } ['sSide', 'sNavs', 'sTray', 'sBars'].forEach(id => $(id).style.display = on ? '' : 'none'); $('sNavs').style.display = on && stableIds().length > 1 ? '' : 'none';
  $('sHint').style.display = on ? 'none' : ''; $('sHint').textContent = !stableIds().length ? (E.prop ? 'Personne ici pour l\'instant : accueille un cheval chez « Les propriétaires »' : 'Cette écurie est vide : déménage un cheval ici (bouton 🚚 Déménager)') : stableIds().length > 1 ? 'Glisse pour te promener, touche un cheval pour t\'en occuper' : 'Touche ta ponette pour t\'en occuper'; if(on){ gauges(); tray(); }
}
/* ---------- 25/12 : le niveau de chaque cheval et les bêtises des poulains (progres.js) ---------- */
function xpDe(id){ const h = S.horses[id]; if(!h) return 0; if(h.xp == null) h.xp = xpPour(depart(DEF0[id] || DEF[id], h.poulain ? MONTEES.filter(e => educFaite(h.poulain, e)).length : null)); return h.xp; }
const nivDe = id => niveau(xpDe(id));
// pourquoi on ne peut pas (encore) monter ce cheval : null = on peut. Un poulain se monte dès 3 ans, même pas fini de débourrer
function pasMontable(id){ const p = S.horses[id] && S.horses[id].poulain; if(!p) return null; const a = ageDe(p); if(a >= AGE_MONTE) return null; const j = Math.max(1, Math.ceil((AGE_MONTE - a) * AGE_JOURS));
  return `${DEF[id].n} n'a que ${Math.floor(a)} an${a >= 2 ? 's' : ''} : son dos est trop fragile. On pourra le monter à 3 ans, dans ${j} jour${j > 1 ? 's' : ''}. En attendant, éduque-le à pied (🍼 à l'écurie) !`; }
// un poulain pas encore équipé : le moniteur lui prête une selle et un filet
const harnais = id => { const h = S.horses[id]; return h.poulain ? Object.assign({ filet:'havane', selle:'havane', tapis:'marine' }, h.eq) : h.eq; };
const betisesDe = (id, ep) => { const h = S.horses[id]; if(!h || !h.poulain || ep.essai || ep.galop || (duel && duel.actif)) return null; const b = betises(nivDe(id).n, { concours:!ep.cours && !ep.educ, petit:player === 'Amine' || player === 'Salma' });
  return b && ep.educ && ep.educ.etape === 'debourrage' ? Object.assign(b, { pas:true }) : b; };
function gagne(id, g){ const h = S.horses[id]; if(!h) return ''; xpDe(id); const avant = DEF[id].s.slice(), r = ajoute(h, g, !!h.poulain); refreshDefs(); const plus = DEF[id].s.map((v, i) => +(v - avant[i]).toFixed(1)).map((v, i) => v > 0 ? `${STATS[i].toLowerCase()} + ${String(v).replace('.', ',')}` : '').filter(Boolean), monte = r.apres.n > r.avant.n;
  if(monte) setTimeout(() => { sfx('bravo'); party(24); }, 500);
  return `<div class="nivc ${monte ? 'up' : ''}"><b>⭐ ${esc(DEF[id].n)} : niveau ${monte ? r.avant.n + ' → ' : ''}${r.apres.n}</b> <span>${r.apres.titre}</span><i><u style="width:${Math.round(r.apres.part * 100)}%"></u></i><small>${r.apres.n >= NIV_MAX ? 'Le niveau maximum : un champion !' : `+ ${g.xp} points · encore ${r.apres.reste} pour le niveau ${r.apres.n + 1}`}${plus.length ? ' · ' + plus.join(', ') : ''}</small></div>`; }
// ce que le poulain a fait pendant la séance
function motBetises(id, b){ if(!b || !(b.refus + b.contourne + b.ruades)) return S.horses[id] && S.horses[id].poulain && nivDe(id).n < 9 ? '<p class="bet">🍼 Aucune bêtise aujourd\'hui : bravo à vous deux !</p>' : ''; const L = [], n = (k, un, des) => { if(b[k]) L.push(b[k] + ' ' + (b[k] > 1 ? des : un)); };
  n('refus', 'refus', 'refus'); n('contourne', 'obstacle contourné', 'obstacles contournés'); n('ruades', 'ruade', 'ruades'); n('chutes', 'petite chute', 'petites chutes'); n('tenus', 'fois bien tenu 💪', 'fois bien tenu 💪');
  return `<p class="bet">🍼 ${L.join(' · ')}. C'est un jeune : plus tu lui donnes de cours, moins il en fait.</p>`; }
function gauges(){ const h = S.horses[care]; $('sBars').innerHTML = [...(h.pension ? [] : [[`⭐ Niveau ${nivDe(care).n} · ${nivDe(care).titre}`, nivDe(care).part * 100]]), ['🧼 Propreté', 100 - h.dirt * 100], ['🥕 Appétit rassasié', h.faim], ['💧 Eau' + (h.abreuvoir ? ' (abreuvoir)' : ''), h.abreuvoir ? 100 : (h.soif == null ? 70 : h.soif)], ['💛 Moral', h.moral], ['🧹 Box' + (h.bj === aujourdhui() ? ' (fait)' : ''), h.bj === aujourdhui() ? 100 : 25]].map(([n, v]) => `<div class="gauge">${n}<i><b style="width:${Math.round(Math.max(0, Math.min(100, v)))}%;${n[0] === '⭐' ? 'background:#7a4fd0' : v < 35 ? 'background:var(--red)' : v < 65 ? 'background:var(--gold)' : ''}"></b></i></div>`).join(''); }
function tray(){
  const T = $('sTray');
  if(feedOn){ T.innerHTML = NOURRITURE.map(f => `<button class="tool" data-food="${f.id}" title="${esc(f.d)}"><span class="e">${f.ic}</span>${f.n}</button>`).join('') + `<button class="tool" data-brush="1"><span class="e">🧽</span>Les brosses</button>`; return; }
  const left = ph ? ph.spotsLeft() : {};
  // les brosses qu'on a ; celles qui manquent mais dont on aurait besoin apparaissent avec un 🛒
  T.innerHTML = `<button class="tool ${tool === 'main' ? 'on' : ''}" data-tool="main"><span class="e">✋</span>Caresser</button>` + TRAY().filter(id => S.brosses[id] || left[id]).map(id => { const o = BR[id], has = S.brosses[id], n = left[id] || (id === 'brossecrins' ? left.peigne : 0);
    return `<button class="tool ${tool === id ? 'on' : ''} ${has ? '' : 'lock'}" data-tool="${id}"><img src="${IMG}o-${id}.webp" alt="">${o.n.replace(/^(Le |La |L')/, '')}${n ? `<u>${n}</u>` : ''}</button>`; }).join('');
}
function openCare(id){ if(!id) return; sfx('tap'); if(S.horses[id].pre){ S.horses[id].pre = null; toast(`Hamza ramène ${DEF[id].n} du pré 🌳`); } care = id; if(!S.horses[id].pension) S.cur = id; save(); feedOn = false; ph.select(stableIds().indexOf(id)); $('sEquip').textContent = '👗 Équiper'; if(!tool || (tool !== 'main' && !S.brosses[tool])) tool = 'curepied'; ph.setTool(tool); stableUI(); if(Math.random() < .4) sfx('hennit');
  const h = S.horses[id]; if(h.sueur) toast('Il a transpiré au concours : passe le couteau de chaleur pour racler la sueur.', 3800); else if(h.dirt > .05) toast('Choisis une brosse en bas, puis frotte les taches. On commence par le cure-pied !', 3600); else toast(`${DEF[id].n} est tout propre${h.pj === aujourdhui() ? ' : le pansage du jour est fait' : ''}. Tu peux le caresser avec la brosse douce 💛`, 3200); }
$('sTray').onclick = e => { const b = e.target.closest('[data-tool],[data-food],[data-brush]'); if(!b) return;
  if(b.dataset.brush){ sfx('tap'); feedOn = false; tray(); return; }
  if(b.dataset.tool === 'main'){ sfx('tap'); tool = 'main'; ph.setTool('main'); tray(); toast(`Caresse ${DEF[care].n} avec la main : l'encolure, l'épaule, le dos… 💛`); return; }
  if(b.dataset.tool){ const id = b.dataset.tool, o = BR[id];
    if(!S.brosses[id]){ sfx('ko'); const x = BROSSES.find(y => y.id === id); modal(`<h2>${o.n}</h2><img src="${IMG}o-${id}.webp" alt="" style="width:160px;border-radius:18px;align-self:center"><p style="margin:0;text-align:center">Il te manque cet outil pour finir le pansage. Il est à la sellerie pour <b>${x ? x.prix : 30} 🪙</b>.</p><div class="row c"><button class="pill sun" id="mYes">🛒 La sellerie</button><button class="pill" id="mNo">Plus tard</button></div>`); $('mNo').onclick = () => { sfx('tap'); closeModal(); }; $('mYes').onclick = () => { sfx('tap'); closeModal(); rayon = 'brosses'; go('shop'); }; return; }
    sfx('tap'); tool = id; ph.setTool(tool); tray(); toast(`${o.n} : ${o.ou.toLowerCase()}.`); return; }
  const f = NOURRITURE.find(x => x.id === b.dataset.food), h = S.horses[care], now = Date.now();
  if(f.gour){ h.gour = (h.gour || []).filter(t => now - t < 36e5); if(h.gour.length >= 3){ sfx('ko'); toast('Pas trop de friandises : c\'est très sucré ! Reviens plus tard.'); return; } h.gour.push(now); }
  else if(h.faim >= 98 && f.id !== 'eau'){ sfx('ko'); toast(`${DEF[care].n} n'a plus faim.`); return; }
  if(f.id === 'eau'){ if(h.abreuvoir){ toast(`${DEF[care].n} a son abreuvoir : il boit quand il veut 💧`); return; } h.soif = 100; }
  h.faim = Math.min(100, h.faim + f.f); h.moral = Math.min(100, h.moral + f.m); h.t = now; save(); ph.feed(); sfx('croque'); gauges(); toast(f.d, 3400); };
function onSpot(ev){
  if(ev.wrong){ const txt = { boue:'De la boue séchée : il faut d\'abord la décoller avec l\'étrille.', poussiere:'De la poussière : c\'est le travail du bouchon.', terne:'Pour faire briller le poil (et pour la tête), prends la brosse douce.', yeux:'Les yeux et les naseaux, c\'est avec l\'éponge humide.', noeud:'Des nœuds dans les crins : prends le peigne (ou la brosse à crins).', pied:'Les pieds se curent avec le cure-pied.', corne:'Le sabot est propre : un coup de graisse à pieds !', sueur:'De la sueur : on la racle avec le couteau de chaleur.' }[ev.wrong];
    sfx('ko'); toast((txt || ('Prends ' + BR[ev.need].n.toLowerCase())) + (S.brosses[ev.need] ? '' : ' Tu ne l\'as pas encore : il est à la sellerie 🛒'), 3400); return; }
  const h = S.horses[care]; if(!h) return;
  if(ev.pet){ h.moral = Math.min(100, h.moral + (ev.main ? 3 : ev.gant ? 4 : 2)); h.t = Date.now(); gauges(); if(ev.main){ if(Math.random() < .35) sfx('hennit'); const L = ['Il ferme les yeux de bonheur 💛', 'Il pose sa tête contre toi 🥰', 'Il souffle doucement par les naseaux : il est content', 'Il tend l\'encolure pour avoir encore des caresses']; if(Math.random() < .5) toast(L[Math.floor(Math.random() * L.length)], 2200); save(); } return; }
  if(ev.lustre){ coins(15); h.moral = Math.min(100, h.moral + 5); sfx('bravo'); gauges(); save(); toast(`${DEF[care].n} brille comme un sou neuf ! + 15 pièces ✨`, 3200); return; }
  if(ev.done){ sfx('ok'); const total = 16; h.dirt = Math.min(h.dirt, ev.left / total); tray(); gauges();
    if(ev.left === 0){ h.dirt = 0; h.sueur = false; h.pj = aujourdhui(); h.moral = Math.min(100, h.moral + 15); h.t = Date.now(); S.n.pansages++; const gain = 30; coins(gain); party(24); sfx('bravo'); gauges(); toast(`${DEF[care].n} brille ! Pansage complet : + ${gain} pièces 🪙 Il est propre pour toute la journée.${S.brosses.lustrant ? ' Un coup de spray lustrant pour finir ?' : ''}`, 4200); }
    save(); }
}
$('sFeed').onclick = () => { sfx('tap'); feedOn = !feedOn; tray(); };
$('sDeco').onclick = () => { sfx('tap'); if(care) S.cur = care; save(); rayon = 'boxes'; go('shop'); };
// Équiper : on montre le cheval harnaché en 3D (les couleurs achetées), puis on revient aux photos
$('sEquip').onclick = async () => { sfx('tap');
  try{ await loadWorld(); }catch(e){ equipPanel(); return; }
  equip3D = true; document.body.classList.remove('ph'); document.body.classList.add('g3');
  world.openStable([{ def:DEF[care], eq:S.horses[care].eq, dirt:0, id:care }], { at:0 }); world.select(0); world.harness(true); equipPanel(); };
function leaveEquip(){ if(!equip3D) return; equip3D = false; world.stop(); document.body.classList.remove('g3'); document.body.classList.add('ph'); }
function equipPanel(){
  const h = S.horses[care];
  modal(`<h2>Équiper ${DEF[care].n}</h2>${RAYONS.map(r => { const mine = Object.keys(S.owned).filter(k => k.startsWith(r.id + ':')).map(k => k.slice(r.id.length + 1)); return `<div class="eqrow"><span>${r.ic} ${r.n}</span><div class="row">${r.id !== 'filet' && r.id !== 'selle' ? `<button class="dot ${!h.eq[r.id] ? 'on' : ''}" data-r="${r.id}" data-c="" aria-label="Sans">✖</button>` : ''}${mine.map(c => `<button class="dot ${h.eq[r.id] === c ? 'on' : ''} ${c.includes('~') ? 'f' + c.split('~')[1] : ''}" data-r="${r.id}" data-c="${c}" style="background-color:${hexOf(c)}" aria-label="${c}"></button>`).join('')}${mine.length ? '' : '<small style="color:var(--mist)">pas encore acheté</small>'}</div></div>`; }).join('')}
    <div class="row c"><button class="pill go" id="eOk">✔ C'est bon</button><button class="pill sun" id="eShop">🛒 La sellerie</button></div>`);
  $('mBox').onclick = e => { const b = e.target.closest('[data-r]'); if(!b) return; sfx('tap'); h.eq[b.dataset.r] = b.dataset.c || null; save(); if(equip3D) world.refreshEquip(); equipPanel(); };
  $('eOk').onclick = () => { sfx('tap'); closeModal(); $('mBox').onclick = null; leaveEquip(); toast(`${DEF[care].n} est prêt pour le concours !`); };
  $('eShop').onclick = () => { sfx('tap'); closeModal(); $('mBox').onclick = null; leaveEquip(); go('shop'); };
}
$('sNom').onclick = () => { sfx('tap'); if(care) renomme(care); };
$('sPlus').onclick = () => { sfx('tap'); if(!care) return; const pen = S.horses[care].pension;
  modal(`<h2>${esc(nomDe(care))}</h2><div class="taches"><button data-pl="sInfo"><span>ℹ️</span>Sa fiche</button><button data-pl="sDeco"><span>🎀</span>Décorer son box</button>${pen ? '' : '<button data-pl="sNom"><span>✏️</span>Le renommer</button><button data-pl="sMove"><span>🚚</span>Le déménager dans une autre écurie</button>'}</div><div class="row c"><button class="pill" id="mNo">Fermer</button></div>`);
  $('mNo').onclick = () => { sfx('tap'); closeModal(); }; $('mBox').querySelectorAll('[data-pl]').forEach(b => b.onclick = () => { closeModal(); $(b.dataset.pl).click(); }); };
$('sCoif').onclick = () => { sfx('tap'); if(care && HAB) coiffure(care); };
$('sCouv').onclick = () => { sfx('tap'); if(care) couvertureMenu(care); };
$('sEduc').onclick = () => { sfx('tap'); if(care) educMenu(care); };
$('sInfo').onclick = () => { sfx('tap'); const d = DEF[care], r = RACES.find(x => x.n === d.race || x.h === d.id || d.race.startsWith(x.n.split(' ')[0])); modal(`<h2>${d.n}</h2><img src="${photo(d.id)}" alt="" style="width:100%;border-radius:16px;background:linear-gradient(#e9f3ff,#f7ead2)"><p style="margin:0"><b>${d.race}</b> · ${d.d}</p>${r ? `<p style="margin:0;color:var(--mist);font-size:15px">${r.d}</p>` : ''}${statBars(d.s)}<div class="row c"><button class="pill go" id="mNo">Fermer</button></div>`); $('mNo').onclick = () => { sfx('tap'); closeModal(); }; };
const stepCare = d => { const ids = stableIds(), i = (ids.indexOf(care) + d + ids.length) % ids.length; openCare(ids[i]); };
$('sPrev').onclick = () => stepCare(-1); $('sNext').onclick = () => stepCare(1);
$('sBack').onclick = () => { sfx('tap'); if(equip3D){ closeModal(); leaveEquip(); return; } if(care){ care = null; ph.select(-1); stableUI(); } else go('hub'); };

/* ---------- les concours ---------- */
let rideEp = null;
const rankOf = id => S.best[id] == null ? 9 : S.best[id];
function renderConcours(){
  decay(); const ids = ownedIds(); $('cHorses').innerHTML = ids.map(id => `<button class="chip ${id === S.cur ? 'on' : ''}" data-h="${id}">${DEF[id].n}</button>`).join('');
  const h = S.horses[S.cur], d = DEF[S.cur], f = formOf(S.cur); $('cForm').innerHTML = `${d.race} · ${STATS.map((n, i) => n.toLowerCase() + ' ' + String(d.s[i]).replace('.', ',')).join(', ')}. Forme du jour : <b>niveau ${nivDe(S.cur).n}</b>, <b>${f > 1 ? 'excellente' : f > .94 ? 'bonne' : f > .88 ? 'moyenne' : 'petite forme'}</b>${h.dirt > .5 ? ' (il aurait besoin d\'un bon pansage)' : ''}${h.faim < 40 ? ' (il a faim)' : ''}.`;
  $('cList').innerHTML = EPREUVES.map(ep => { const lock = ep.need && rankOf(ep.need) > 2, r = rankOf(ep.id); if(ep.haut && lock && rankOf(EPREUVES.find(x => x.id === ep.need).need || '') > 2) return '';
    return `<button class="ep ${lock ? 'lock' : ''}" data-ep="${ep.id}"><span>${lock ? '🔒' : ep.ic}</span><div><b>${ep.n}</b><small>${lock ? 'Gagne d\'abord une médaille dans ' + EPREUVES.find(x => x.id === ep.need).n : !qualifiee(ep) ? (S.invits && S.invits[ep.id] ? '📬 Tu as une invitation ! · ' : '📞 Sur invitation ou après un test · ') + ep.d : ep.d + ' · jusqu\'à ' + ep.gain[0].toLocaleString('fr-FR') + ' 🪙' + (ep.loin ? ' · 🚛 on y va en camion' : '')}</small></div><span>${['🥇', '🥈', '🥉', '🎗️'][r] || ''}</span></button>`; }).join('');
}
$('cHorses').onclick = e => { const b = e.target.closest('[data-h]'); if(!b) return; sfx('tap'); S.cur = b.dataset.h; save(); renderConcours(); };
$('cList').onclick = e => { const b = e.target.closest('[data-ep]'); if(!b) return; const ep = EPREUVES.find(x => x.id === b.dataset.ep), h = S.horses[S.cur];
  if(ep.need && rankOf(ep.need) > 2){ sfx('ko'); toast('Cette épreuve se débloque avec une médaille dans l\'épreuve d\'avant.'); return; }
  if(!qualifiee(ep)){ sfx('tap'); qualifMenu(ep); return; }
  { const r = niveauCheval(ep); if(r){ sfx('ko'); toast(r, 4200); return; } }
  if(h.poulain && !pretConcours(h.poulain)){ sfx('ko'); toast(pasMontable(S.cur) || `${DEF[S.cur].n} est encore en éducation : tu peux déjà le monter dans « Les cours », et il fera des concours quand toutes ses étapes 🍼 seront finies.`, 4600); return; }
  if(!h.eq.filet || !h.eq.selle){ sfx('ko'); toast('Il faut un filet et une selle pour monter !'); return; }
  if(h.faim < 15){ sfx('ko'); toast(`${DEF[S.cur].n} a trop faim pour travailler : va le nourrir à l'écurie.`); return; }
  sfx('tap'); briefing(ep); };
function briefing(ep){
  const txt = ep.k === 'cso' ? ['Saute les obstacles <b>dans l\'ordre des numéros</b>, le fanion rouge à ta droite.', 'Appuie sur 🐎 juste avant la barre : ni trop tôt, ni trop tard.', 'Barre tombée ou refus : 4 points. 3 refus : éliminée. Le temps compte aussi.']
    : ep.k === 'cross' ? ['Suis la piste claire et saute les obstacles naturels dans l\'ordre.', 'Le gué se traverse sans sauter, entre les deux piquets.', 'Refus : 20 points. Le galop fatigue ton cheval : surveille la barre verte et repasse au trot pour qu\'il souffle.']
    : ep.k === 'course' ? [`Une course de galop : <b>${ep.tours} tour${ep.tours > 1 ? 's' : ''}</b> de piste contre ${ep.rivaux} chevaux. Passe toutes les balises dans l'ordre.`, 'Reste près de la corde (la lice blanche à l\'intérieur) : c\'est le chemin le plus court.', 'Le galop fatigue : si la barre verte baisse trop, repasse un peu au trot, et garde des forces pour le dernier tour !']
    : ep.k === 'hunter' ? ['Comme un parcours d\'obstacles, mais <b>le jury note le style</b> : un galop régulier du début à la fin.', 'Ne repasse pas au trot entre les obstacles, et saute à la bonne distance (ni trop tôt, ni trop tard).', 'Barre tombée : − 10 ; refus : − 15. Il te faut 70 % pour la médaille d\'or.']
    : ep.k === 'western' ? ['Le <b>barrel racing</b> : fais le tour des 3 tonneaux en trèfle, puis reviens vite à la ligne d\'arrivée.', 'Tonneau 1 par la droite, tonneaux 2 et 3 par la gauche : la flèche te montre le prochain.', 'Un tonneau touché : 5 secondes de pénalité. Tourne serré, mais pas trop près !']
    : ['Suis la figure dessinée au sol, <b>à l\'allure demandée</b> : bleu = pas, jaune = trot, rose = galop.', 'Le juge note chaque figure sur 10 : plus tu es précise, mieux c\'est.', 'Pour l\'arrêt en X : passe à l\'arrêt dans le rond et ne bouge plus pendant 3 secondes.'];
  modal(`<h2>${ep.ic} ${ep.n}</h2><p style="margin:0;text-align:center;color:var(--mist)">avec ${DEF[S.cur].n}</p><ul style="margin:0;padding-left:20px;line-height:1.5;font-size:16.5px">${txt.map(t => `<li>${t}</li>`).join('')}</ul>
    <p style="margin:0;font-size:15px;color:var(--mist)">◀ ▶ pour tourner · ＋ － pour changer d'allure (pas, trot, galop)${['cso', 'cross', 'hunter'].includes(ep.k) ? ' · 🐎 pour sauter' : ''}. Au clavier : les flèches${['cso', 'cross', 'hunter'].includes(ep.k) ? ' et Espace' : ''}.</p><div class="row c"><button class="pill go" id="mYes">En selle !</button><button class="pill" id="mNo">Retour</button></div>`);
  $('mNo').onclick = () => { sfx('tap'); closeModal(); }; $('mYes').onclick = () => { sfx('tap'); closeModal(); transport(ep, () => prepare(ep)); };
}
async function startRide(ep){
  if(!ep.essai && pasMontable(S.cur)){ const m = pasMontable(S.cur), autre = duel && duel.actif ? ownedIds().find(id => !pasMontable(id)) : null; toast(m, 4600); if(!autre){ sfx('ko'); return; } S.cur = autre; }   // un poulain de moins de 3 ans ne se monte jamais
  capUI(null);
  if(!ep.essai && S.horses[S.cur] && S.horses[S.cur].pre){ S.horses[S.cur].pre = null; save(); }
  // 20/12 : une reprise de dressage différente à chaque fois (reprise.js) ; en duel, la même pour les deux
  if(ep.k === 'dressage' && !ep.moves && !ep.galop){ const niv = +(ep.id.match(/\d/) || [1])[0], graine = duel && duel.actif ? 'duel-' + aujourdhui() + ep.id : player + '-' + Date.now(); ep = Object.assign({}, ep, { moves:reprise(Math.min(3, niv), graine, Math.max(0, niv - 3) * 3 - (ep.test ? 3 : 0)).moves, niv }); }
  rideEp = ep; go('ride'); $('count').textContent = '…';
  try{ await loadWorld(); await world.modeles(player, ep.k === 'course' || !!ep.avec); }catch(e){ toast('La 3D ne démarre pas sur cet appareil.'); go('concours'); return; }
  if(cur !== 'ride') return; document.body.classList.add('g3'); const dres = ep.k === 'dressage', saute = ['cso', 'cross', 'hunter'].includes(ep.k);
  const libre = ep.k === 'libre'; $('bJ').style.visibility = saute ? '' : 'hidden'; $('rmove').style.display = dres ? 'block' : 'none'; $('arrow').style.display = dres || libre ? 'none' : ''; $('rPen').style.display = dres || libre ? 'none' : ''; $('rNext').style.display = libre ? 'none' : ''; hudC = {};
  if(libre) toast(`${ep.ic} Balade libre : va où tu veux ! Touche ✖ en haut à gauche pour rentrer.`, 4200);
  $('rPen').style.background = '';
  const hid = ep.essai || S.cur;
  world.openRide({ def:DEF[hid], eq:ep.essai ? { filet:'havane', selle:'havane', tapis:'marine', amortisseur:'blanc' } : harnais(hid) }, ep, { cavalier:player, caprice:betisesDe(hid, ep), form:ep.essai ? 1 : formOf(hid) + tenueBonus(ep), prof:ep.moniteur ? KIMG + 'p_' + ep.moniteur + '.webp' : null, meteo:meteo().k, compagnons:ep.avec ? compagnonsDe() : null });
}
const GA = ['Arrêt', 'Pas', 'Trot', 'Galop']; let hudC = {}, msgT = null;
const mapX = $('map').getContext('2d');
// les bêtises du poulain : le gros bouton ✊ (ruade), la flèche à tenir (il contourne), « remonter en selle » (chute)
function capUI(c){ const b = $('bTiens'); $('bL').classList.toggle('tenir', !!c && c.k === 'derobe' && c.sens < 0); $('bR').classList.toggle('tenir', !!c && c.k === 'derobe' && c.sens > 0); b.className = '';
  if(c && c.k === 'ruade'){ b.className = 'on'; b.innerHTML = `<span>✊</span>Tiens bon !<small>${'●'.repeat(Math.min(c.faut, c.touches))}${'○'.repeat(Math.max(0, c.faut - c.touches))}</small>`; }
  else if(c && c.k === 'chute' && c.pret){ b.className = 'on selle'; b.innerHTML = '<span>🐴</span>Remonter en selle'; } }
function rideHud(o){
  if(o.cap !== undefined){ capUI(o.cap); return; }
  if(duel && duel.actif) duel.hud(o);
  if(o.msg){ const m = $('rmsg'); m.textContent = o.msg; m.className = 'on ' + (o.kind || ''); clearTimeout(msgT); msgT = setTimeout(() => m.classList.remove('on'), 1700); return; }
  if(o.halt != null && o.time == null){ if(o.halt > 0) $('rNext').innerHTML = `${Math.min(3, o.halt * 3).toFixed(1).replace('.', ',')} s<small>immobile</small>`; return; }
  const set = (k, v, f) => { if(hudC[k] !== v){ hudC[k] = v; f(v); } };
  if(o.appel != null) set('ap', o.appel, v => { const b = $('bJ'); b.classList.toggle('go', v === 2); b.classList.toggle('pret', v === 1); });   // 10/12 : le bouton du saut devient orange puis vert
  set('t', o.time.toFixed(1), v => $('rTime').innerHTML = `${v.replace('.', ',')} s<small>${o.opt && o.opt < 900 ? 'temps accordé : ' + Math.round(o.opt) + ' s' : 'temps'}</small>`);
  set('c', o.count, v => $('count').textContent = v > 0 ? v : '');
  set('g', o.gait + '|' + (o.want || 0), () => { const l = $('gaitL'); l.textContent = GA[o.gait]; l.classList.toggle('ko', !!o.want && o.gait !== o.want); });
  set('s', Math.round(o.stam / 4), () => { const i = $('stam').firstElementChild; i.style.width = o.stam + '%'; i.style.background = o.stam < 25 ? 'var(--red)' : o.stam < 55 ? 'var(--gold)' : 'var(--ok)'; });
  if(o.kind === 'dressage'){ set('m', o.mi, () => { $('rmove').innerHTML = o.move ? `<b>${o.mi + 1} / ${o.mn}</b> · ${o.move}${o.want ? ` <span style="color:${['', '#1f6fd8', '#b98a00', '#d7266d'][o.want]}">(${GA[o.want].toLowerCase()})</span>` : ''}` : 'Terminé !'; $('rNext').innerHTML = (o.notes.length ? String(o.notes[o.notes.length - 1]).replace('.', ',') : '–') + '<small>dernière note</small>'; }); set('lv', o.live, v => { $('rPen').style.display = v == null ? 'none' : ''; if(v != null) $('rPen').innerHTML = ['🎯 sur la ligne', '↔ un peu à côté', '⚠ trop loin'][v] + '<small>le juge regarde</small>'; $('rPen').style.background = v == null ? '' : ['#d8f5e0', '#fff1c2', '#ffd9d9'][v]; }); }
  else { set('p', o.kind + o.pen + '|' + (o.place || 0), () => $('rPen').innerHTML = o.kind === 'course' ? `${o.place}<sup>${o.place === 1 ? 'er' : 'e'}</sup><small>place / ${o.nb2}</small>` : o.kind === 'hunter' ? `${Math.round(o.score)} %<small>style</small>` : o.kind === 'western' ? `+ ${o.pen} s<small>tonneaux</small>` : `${o.pen}<small>points</small>`);
    set('n', o.kind + o.next, v => $('rNext').innerHTML = o.kind === 'course' ? `${Math.min(o.tour, o.tours)} / ${o.tours}<small>tour</small>` : o.kind === 'western' ? `${Math.min(o.next + 1, 4)} / 4<small>${o.next < 3 ? 'tonneau' : 'arrivée'}</small>` : `${Math.min(o.next + 1, o.nb)} / ${o.nb}<small>obstacle</small>`);
    if(o.dir != null){ $('arrow').firstElementChild.style.transform = `rotate(${(-o.dir * 180 / Math.PI).toFixed(0)}deg)`; } }
  // la petite carte
  const g = mapX, m = o.map, b = m.b, Wm = 264, sc = Math.min(Wm / (b[1] - b[0]), Wm / (b[3] - b[2])) * .94, X = x => Wm / 2 - (x - (b[0] + b[1]) / 2) * sc, Y = z => Wm / 2 - (z - (b[2] + b[3]) / 2) * sc * -1;
  g.clearRect(0, 0, Wm, Wm); const Yf = z => Wm - Y(z);
  if(m.letters){ g.strokeStyle = '#9a8a60'; g.lineWidth = 3; g.strokeRect(X(10), Yf(20), (20) * sc, 40 * sc); g.fillStyle = '#7a6a40'; g.font = '800 20px Nunito'; g.textAlign = 'center'; g.textBaseline = 'middle'; Object.entries(m.letters).forEach(([k, [x, z]]) => { if(k !== 'X') g.fillText(k, X(x * 1.22), Yf(z * 1.1)); });
    if(m.path){ g.strokeStyle = '#ffb000'; g.lineWidth = 4; g.beginPath(); m.path.forEach(([x, z], i) => i ? g.lineTo(X(x), Yf(z)) : g.moveTo(X(x), Yf(z))); g.stroke(); } if(m.halt){ g.strokeStyle = '#ffb000'; g.lineWidth = 4; g.beginPath(); g.arc(X(m.halt[0]), Yf(m.halt[1]), 9, 0, 7); g.stroke(); } }
  m.obs.forEach(([x, z, a, st, w], i) => { g.save(); g.translate(X(x), Yf(z)); g.rotate(-a); g.fillStyle = st === 2 ? '#d7263d' : st === 1 ? '#9aa3ad' : '#1f3c88'; g.fillRect(-Math.max(7, w * sc / 2), -3, Math.max(14, w * sc), 6); g.restore(); if(st === 2){ g.strokeStyle = '#d7263d'; g.lineWidth = 3; g.beginPath(); g.arc(X(x), Yf(z), 13, 0, 7); g.stroke(); } });
  if(duel && duel.actif) duel.carte(g, X, Yf);
  g.save(); g.translate(X(m.x), Yf(m.z)); g.rotate(-m.a + Math.PI); g.fillStyle = '#1c2340'; g.beginPath(); g.moveTo(0, 12); g.lineTo(8, -8); g.lineTo(0, -3); g.lineTo(-8, -8); g.closePath(); g.fill(); g.restore();
}
function rideEnd(res){
  if(duel && duel.actif) duel.fin(res);
  if(rideEp.galop) return galopEnd(res);
  if(rideEp.cours) return coursEnd(res);
  if(rideEp.essai) return essaiEnd(res);
  if(rideEp.educ) return educEnd(res);
  if(rideEp.test) return testEnd(res);
  if(res.kind === 'libre' && duel && duel.actif) return;
  const ep = rideEp, h = S.horses[S.cur], d = DEF[S.cur], rank = res.rank, gain = ep.gain[rank], better = rank < rankOf(ep.id);
  if(better) S.best[ep.id] = rank; if(ep.haut || /3$/.test(ep.id)) contact(ep, rank); S.n.concours++; h.sueur = true; if(h.pj !== aujourdhui()) h.dirt = Math.min(1, h.dirt + (ep.k === 'cross' ? .5 : .3)); h.flots = h.flots || {}; if(!res.elim && rank === 0) h.flots.or = (h.flots.or || 0) + 1; else if(!res.elim && rank < 3) h.flots.bleu = (h.flots.bleu || 0) + 1; h.faim = Math.max(0, h.faim - (ep.k === 'cross' ? 30 : 20)); h.moral = Math.min(100, h.moral + (rank < 3 ? 12 : 3)); h.t = Date.now(); coins(gain); if(rank < 3) party(); const nv = motBetises(S.cur, h.poulain && res.bet) + gagne(S.cur, gainConcours(ep.k, rank, res.elim)); save();
  const f = n => String(Math.round(n * 10) / 10).replace('.', ',');
  const lines = res.kind === 'dressage' ? `<span>Note finale</span><b>${f(res.pct)} %</b></div><details class="feuille"><summary>📋 La feuille du juge (${res.notes.length} figures)</summary><ol>${res.notes.map((n, i) => `<li><b>${f(n)} / 10</b> ${esc(res.figs && res.figs[i] || '')}${res.why && res.why[i] ? `<small>${esc(res.why[i])}</small>` : ''}</li>`).join('')}</ol><p>Le juge ne note pas au hasard : sur chaque figure, il regarde <b>la distance à la ligne</b> (plus ton cheval est fort en dressage, plus il pardonne) et <b>le temps passé à la bonne allure</b>. Un arrêt : 3 secondes immobile, dans le rond.</p></details><div class="res">` :
    res.kind === 'course' ? `<span>Ta place</span><b>${res.place}${res.place === 1 ? 're' : 'e'} sur ${res.nb}</b><span>Temps</span><b>${f(res.time)} s</b>` :
    res.kind === 'hunter' ? `<span>Note de style</span><b>${f(res.pct)} %</b><span>Barres, refus</span><b>${res.bars} · ${res.refus}</b><span>Galop régulier</span><b>${res.regul}</b>` :
    res.kind === 'western' ? `<span>Temps</span><b>${f(res.time)} s</b><span>Tonneaux touchés</span><b>${res.touches} (+ ${res.touches * 5} s)</b><span>Total</span><b>${f(res.total)} s</b>` :
    `<span>Fautes aux obstacles</span><b>${res.jumpPen} pt${res.jumpPen > 1 ? 's' : ''}</b><span>Temps (accordé : ${Math.round(res.opt)} s)</span><b>${f(res.time)} s</b><span>Temps dépassé</span><b>${f(res.timePen)} pt${res.timePen > 1 ? 's' : ''}</b><span>Total</span><b>${f(res.pen)} pt${res.pen > 1 ? 's' : ''}</b>`;
  modal(`<div class="medal">${res.elim ? '🙈' : ['🥇', '🥈', '🥉', '🎗️'][rank]}</div><h2>${res.elim ? 'Éliminée… on réessaie !' : [res.kind === 'dressage' ? 'Première ! Quelle reprise !' : res.kind === 'course' ? 'Première ! Quelle course !' : res.kind === 'hunter' ? 'Première ! Quel style !' : res.kind === 'western' ? 'Première ! Yee-haw !' : 'Première ! Sans faute !', 'Deuxième place !', 'Troisième place !', res.kind === 'dressage' ? 'Reprise terminée' : 'Parcours terminé'][rank]}</h2><p style="margin:0;text-align:center;color:var(--mist)">${ep.n} · ${d.n}</p><div class="res">${lines}<span>Gain</span><b>+ ${gain} 🪙</b></div>${nv}
    <p style="margin:0;font-size:15px;color:var(--mist);text-align:center">${d.n} a bien travaillé : il a transpiré, il mérite un coup de couteau de chaleur et un bon repas.${!res.elim && rank < 3 ? ' Son flot est accroché à son box 🏵️' : ''}</p><div class="row c"><button class="pill go" id="rAgain">🔁 ${res.kind === 'dressage' ? 'La même reprise' : 'Rejouer'}</button>${res.kind === 'dressage' ? '<button class="pill sun" id="rNew">🎲 Une autre reprise</button>' : ''}<button class="pill sun" id="rStable">🏠 À l'écurie</button><button class="pill" id="rList">🏆 Les concours</button></div>`);
  $('rAgain').onclick = () => { sfx('tap'); closeModal(); if(h.faim < 15){ toast(`${d.n} a trop faim : direction l'écurie.`); go('stable'); } else startRide(ep); };
  if($('rNew')) $('rNew').onclick = () => { sfx('tap'); closeModal(); const e = Object.assign({}, ep); delete e.moves; startRide(e); };
  $('rStable').onclick = () => { sfx('tap'); closeModal(); go('stable'); }; $('rList').onclick = () => { sfx('tap'); closeModal(); go('concours'); };
}
// les commandes
function hold(id, on, off){ const b = $(id); const dn = e => { e.preventDefault(); audio(); b.classList.add('dn'); try{ b.setPointerCapture(e.pointerId); }catch(_){} on(); }, up = () => { if(!b.classList.contains('dn')) return; b.classList.remove('dn'); off && off(); }; b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up); }
let sL = false, sR = false; const steer = () => world && world.steer((sL ? 1 : 0) - (sR ? 1 : 0));
$('bTiens').addEventListener('pointerdown', e => { e.preventDefault(); audio(); if(world) world.tiens(); });
hold('bL', () => { sL = true; steer(); }, () => { sL = false; steer(); }); hold('bR', () => { sR = true; steer(); }, () => { sR = false; steer(); });
hold('bUp', () => world && world.gaitBy(1)); hold('bDn', () => world && world.gaitBy(-1)); hold('bJ', () => world && world.jump());
addEventListener('keydown', e => { if(cur !== 'ride' || !world || $('modal').classList.contains('on')) return; const k = e.key; if(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(k)) e.preventDefault(); if(e.repeat) return;
  if(k === 'ArrowLeft'){ sL = true; steer(); } else if(k === 'ArrowRight'){ sR = true; steer(); } else if(k === 'ArrowUp') world.gaitBy(1); else if(k === 'ArrowDown') world.gaitBy(-1); else if(k === ' ' || (k === 'Enter' && $('bTiens').classList.contains('on'))) world.jump(); });
addEventListener('keyup', e => { if(e.key === 'ArrowLeft'){ sL = false; steer(); } else if(e.key === 'ArrowRight'){ sR = false; steer(); } });
$('rQuit').onclick = () => { sfx('tap'); if(rideEp && rideEp.k === 'libre' && world){ world.termine(); return; } go(rideEp && rideEp.essai ? 'market' : rideEp && rideEp.educ ? 'stable' : rideEp && rideEp.cours ? 'cours' : 'concours'); };

/* =====================================================================
   LES GALOPS 1 À 7 (15/11) : une théorie (8 sur 10) puis une épreuve à cheval ; le diplôme reste dans S.galops
   ===================================================================== */
const galopOk = n => !!(S.galops[n] && S.galops[n].theo && S.galops[n].prat);
const galopOuvert = n => n === 1 || galopOk(n - 1);
function renderGalops(){
  $('gList').innerHTML = GALOPS.map(g => { const st = S.galops[g.n] || {}, open = galopOuvert(g.n), fini = galopOk(g.n);
    return `<div class="galop ${open ? '' : 'lock'}"><span>${open ? g.ic : '🔒'}</span><div><b>${g.titre}${fini ? ' ✔' : ''}</b><small>${g.theme}</small>
      <small>📝 Théorie : ${st.theo ? '<b style="color:var(--ok)">réussie</b>' : 'à passer'} · 🐎 Épreuve : ${st.prat ? '<b style="color:var(--ok)">réussie</b>' : g.prat.d}</small>
      ${open ? `<div class="row">${fini ? `<button class="pill sun" data-dip="${g.n}">🎓 Mon diplôme</button>` : `<button class="pill ${st.theo ? '' : 'go'}" data-theo="${g.n}">📝 Théorie</button><button class="pill ${st.theo && !st.prat ? 'go' : ''}" data-prat="${g.n}" ${st.theo ? '' : 'disabled'}>🐎 Épreuve</button>`}</div>` : `<small>Réussis d'abord le galop ${g.n - 1}.</small>`}</div></div>`; }).join(''); }
$('gList').onclick = e => { const b = e.target.closest('[data-theo],[data-prat],[data-dip]'); if(!b) return; sfx('tap');
  if(b.dataset.dip) return diplome(+b.dataset.dip);
  const g = GALOPS.find(x => x.n === +(b.dataset.theo || b.dataset.prat));
  if(b.dataset.theo){ cours = { id:'galop' + g.n, n:g.titre + ' · la théorie', galop:g, tabs:[['quiz', '📝 L\'examen']] }; go('lecon'); $('lTitle').textContent = cours.n; $('lecon').querySelector('[data-go]').dataset.go = 'galops'; showTab('quiz'); return; }
  const h = S.horses[S.cur]; if(pasMontable(S.cur)){ sfx('ko'); toast(pasMontable(S.cur), 4600); return; } if(!h.poulain && (!h.eq.filet || !h.eq.selle)){ sfx('ko'); toast('Il faut un filet et une selle pour monter !'); return; }
  const base = g.prat.id ? EPREUVES.find(x => x.id === g.prat.id) : { id:'galop' + g.n, k:g.prat.k, h:g.prat.h, nb:g.prat.nb };
  const ep = Object.assign({}, base, { n:g.titre + ' · ' + g.prat.n, ic:g.ic, gain:[0, 0, 0, 0], galop:g, need:null });
  modal(`<h2>${g.ic} ${g.titre} : l'épreuve</h2><p style="margin:0;text-align:center">${g.prat.d}</p><p style="margin:0;text-align:center;color:var(--mist)">avec ${DEF[S.cur].n} (change de cheval dans « Les concours »)</p><div class="row c"><button class="pill go" id="mYes">En selle !</button><button class="pill" id="mNo">Retour</button></div>`);
  $('mNo').onclick = () => { sfx('tap'); closeModal(); }; $('mYes').onclick = () => { sfx('tap'); closeModal(); briefing(ep); }; };
function endGalopTheo(){
  const g = cours.galop, n = Q.good, ok = n >= 8; S.n.quiz++;
  if(ok){ S.galops[g.n] = Object.assign(S.galops[g.n] || {}, { theo:Date.now() }); party(); sfx('bravo'); } else sfx('fin'); save();
  $('lBody').innerHTML = `<div class="quiz" style="text-align:center;align-items:center"><div class="medal">${ok ? '📜' : '📚'}</div><h2 style="font-size:32px;color:var(--navy2)">${n} / 10 du premier coup</h2>
    <p style="margin:0;font-size:19px">${ok ? `Théorie du ${g.titre} <b>réussie</b> ! Maintenant, l'épreuve à cheval : ${g.prat.d.toLowerCase()}.` : 'Il faut 8 bonnes réponses sur 10. Relis les explications et réessaie : les questions changent !'}</p>
    <div class="row c">${ok ? '<button class="pill go" id="gPrat">🐎 Passer l\'épreuve</button>' : '<button class="pill go" id="gAgain">🔁 Repasser la théorie</button>'}<button class="pill" data-go="galops">🎓 Les galops</button></div></div>`;
  const a = $('gAgain'); if(a) a.onclick = () => { sfx('tap'); startQuiz(); };
  const pr = $('gPrat'); if(pr) pr.onclick = () => { go('galops'); const b = document.querySelector(`[data-prat="${g.n}"]`); if(b) b.click(); };
}
function galopEnd(res){
  const ep = rideEp, g = ep.galop, h = S.horses[S.cur], P = g.prat;
  const ok = !res.elim && (P.pct != null ? res.pct >= P.pct : res.pen <= P.pen);
  h.sueur = true; if(h.pj !== aujourdhui()) h.dirt = Math.min(1, h.dirt + .3); h.faim = Math.max(0, h.faim - 15); h.t = Date.now();
  const f = n => String(Math.round(n * 10) / 10).replace('.', ',');
  const detail = P.pct != null ? `Ta note : <b>${f(res.pct || 0)} %</b> (il fallait ${P.pct} %)` : `Tes points : <b>${f(res.pen || 0)}</b> (${P.pen} au plus)`;
  if(ok){ S.galops[g.n] = Object.assign(S.galops[g.n] || {}, { prat:Date.now(), date:Date.now() }); coins(g.gain); party(60); save(); }
  else save();
  modal(`<div class="medal">${ok ? '🎓' : res.elim ? '🙈' : '💪'}</div><h2>${ok ? `Bravo, tu as ton ${g.titre} !` : 'Pas encore… on réessaie !'}</h2><p style="margin:0;text-align:center">${detail}${ok ? `<br>Tu gagnes <b>${g.gain} 🪙</b>` : ''}</p><div class="row c">${ok ? '<button class="pill sun" id="gDip">🎓 Voir mon diplôme</button>' : '<button class="pill go" id="gRe">🔁 Réessayer</button>'}<button class="pill" id="gList2">Les galops</button></div>`);
  const d = $('gDip'); if(d) d.onclick = () => { sfx('tap'); closeModal(); go('galops'); diplome(g.n); };
  const re = $('gRe'); if(re) re.onclick = () => { sfx('tap'); closeModal(); startRide(ep); };
  $('gList2').onclick = () => { sfx('tap'); closeModal(); go('galops'); };
}
function diplome(n){
  const g = GALOPS.find(x => x.n === n), st = S.galops[n] || {}, date = new Date(st.date || st.prat || Date.now()).toLocaleDateString('fr-FR', { day:'numeric', month:'long', year:'numeric' });
  modal(`<div class="diplome"><div style="font-size:54px">${g.ic}</div><h2>Diplôme du ${g.titre}</h2><p style="margin:0">Le club des écuries certifie que</p><div class="nom">${esc(player)}</div><p style="margin:0">a réussi la théorie et l'épreuve à cheval<br><i>${g.theme}</i></p><p style="margin:0;color:var(--mist)">le ${date}</p></div><div class="row c"><button class="pill go" id="mNo">Fermer</button></div>`);
  $('mNo').onclick = () => { sfx('tap'); closeModal(); }; sfx('bravo'); }

/* =====================================================================
   LES PRÉS (21/11, demandé par Essil) : 3 prés, 3 chevaux au plus dans chacun ; Hamza, le palefrenier, les y emmène
   et tient le tableau « qui est où ». Au pré, le moral remonte tout seul (decay) ; un cheval qu'on soigne ou qui part
   en concours revient à l'écurie.
   ===================================================================== */
const PRES = [{ id:'oliviers', n:'Le pré des oliviers' }, { id:'ruisseau', n:'Le pré du ruisseau' }, { id:'grand', n:'Le grand pré' },
  { id:'palmiers', n:'Le pré des palmiers', img:KIMG + 'bg_pre4.webp' }, { id:'sable', n:'Le paddock de sable', img:KIMG + 'bg_paddock.webp' }];   // 20/12 : deux prés de plus
const MAXPRE = 3;
const auPre = p => ownedIds().filter(id => S.horses[id].pre === p);
function hamza(t){ const b = $('pBulle'); if(b){ b.textContent = t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } }
function renderPres(msg){
  decay(); save();
  $('pTableau').innerHTML = `<h3>📋 Le tableau de Hamza</h3><table>${PRES.map(p => { const l = auPre(p.id); return `<tr><th>${p.n}</th><td>${l.length ? l.map(id => esc(DEF[id].n)).join(', ') : '<i>personne</i>'}</td><td>${l.length} / ${MAXPRE}</td></tr>`; }).join('')}<tr><th>🏠 À l'écurie</th><td colspan="2">${ownedIds().filter(id => !S.horses[id].pre).map(id => esc(DEF[id].n)).join(', ') || '<i>personne</i>'}</td></tr></table>`;
  $('pListe').innerHTML = PRES.map(p => { const l = auPre(p.id);
    return `<div class="pre" style="background-image:url(${p.img || IMG + 'pre-' + p.id + '.webp'})"><div class="pnom">${p.n} <small>${l.length} / ${MAXPRE}</small></div>
      ${l.map((id, k) => `<button class="pch" data-pch="${id}" style="left:${12 + k * 28}%;--d:${(k * 1.7 + 6).toFixed(1)}s;--k:${k}"><img src="${photoHabillee(id)}" alt=""><span>${esc(DEF[id].n)}</span></button>`).join('')}
      ${l.length < MAXPRE ? `<button class="pill sun pmet" data-pmet="${p.id}">＋ Mettre un cheval</button>` : '<span class="pplein">Complet</span>'}</div>`; }).join('');
  const M = meteo(); $('pListe').className = 'met-' + M.k;
  hamza(msg || (ownedIds().length ? `${M.ic} ${M.n} aujourd'hui${M.froid ? ' : pense à leur mettre une couverture (🧥 à l\'écurie) !' : '.'} ` + 'Bonjour ! Je suis Hamza. Dis-moi quel cheval emmener au pré : 3 chevaux au plus par pré, pour qu\'ils aient de la place pour galoper.' : 'Bonjour ! Achète d\'abord un cheval chez le marchand.'));
}
$('pListe').onclick = e => {
  const m = e.target.closest('[data-pmet]'), c = e.target.closest('[data-pch]');
  if(m){ const p = PRES.find(x => x.id === m.dataset.pmet), libres = ownedIds().filter(id => !S.horses[id].pre); sfx('tap');
    if(auPre(p.id).length >= MAXPRE){ hamza(`${p.n} est complet : 3 chevaux au plus !`); sfx('ko'); return; }
    if(!libres.length){ hamza('Tous tes chevaux sont déjà au pré !'); return; }
    modal(`<h2>Qui va au ${p.n.replace(/^Le /, '')} ?</h2><div class="pchoix">${libres.map(id => `<button data-pv="${id}"><img src="${photo(id)}" alt=""><b>${esc(DEF[id].n)}</b></button>`).join('')}</div><div class="row c"><button class="pill" id="mNo">Annuler</button></div>`);
    $('mNo').onclick = () => { sfx('tap'); closeModal(); };
    $('mBox').querySelector('.pchoix').onclick = ev => { const b = ev.target.closest('[data-pv]'); if(!b) return; $('mBox').onclick = null; closeModal(); const h = S.horses[b.dataset.pv];
      if(auPre(p.id).length >= MAXPRE){ hamza(`${p.n} est complet : 3 chevaux au plus !`); return; }
      decay(); h.pre = p.id; h.t = Date.now(); save(); sfx('hennit'); renderPres(`C'est parti : j'emmène ${DEF[b.dataset.pv].n} au ${p.n.replace(/^Le /, '')} ! Il va brouter et galoper, son moral va remonter 💛`); };
    return; }
  if(c){ const id = c.dataset.pch, h = S.horses[id], p = PRES.find(x => x.id === h.pre); sfx('tap');
    modal(`<h2>${esc(DEF[id].n)}</h2><img src="${photo(id)}" alt="" style="width:100%;border-radius:16px;background:linear-gradient(#e9f3ff,#e4f3d8)"><p style="margin:0;text-align:center">Au ${p ? p.n.replace(/^Le /, '') : 'pré'} · moral ${Math.round(h.moral)} / 100</p>
      <div class="row c"><button class="pill go" id="pRet">🏠 Le ramener à l'écurie</button>${PRES.filter(q => q.id !== h.pre && auPre(q.id).length < MAXPRE).map(q => `<button class="pill" data-pchg="${q.id}">➡ ${q.n}</button>`).join('')}<button class="pill" id="mNo">Fermer</button></div>`);
    $('mNo').onclick = () => { sfx('tap'); closeModal(); };
    $('pRet').onclick = () => { closeModal(); decay(); h.pre = null; save(); sfx('tap'); renderPres(`Je ramène ${DEF[id].n} dans son box 🏠`); };
    $('mBox').querySelectorAll('[data-pchg]').forEach(b => b.onclick = () => { closeModal(); decay(); h.pre = b.dataset.pchg; save(); sfx('hennit'); renderPres(`${DEF[id].n} change de pré : direction ${PRES.find(q => q.id === b.dataset.pchg).n.toLowerCase()} !`); }); }
};

/* =====================================================================
   20/12 — LES DEMANDES D'ESSIL : les écuries en plus, déménager, faire le box, le personnel payé chaque semaine,
   les pensions (200 par mois), la carrière, les cours (avec Salma et Amine), seller pour de vrai, la tenue
   ===================================================================== */
const ECS = [
  { id:'club', n:'Les écuries du club', ic:'🏠', prix:0, fond:null, max:99 },
  { id:'oliviers', n:'L\'écurie des Oliviers', ic:'🫒', prix:600, fond:'bg_ecurie2', max:8 },
  { id:'palmiers', n:'L\'écurie des Palmiers', ic:'🌴', prix:900, fond:'bg_ecurie3', max:8 },
  { id:'proprios', n:'L\'écurie des propriétaires', ic:'💼', prix:500, fond:'bg_ecurie4', max:8, prop:true } ];
const ecOf = id => (S.horses[id] && S.horses[id].ec) || (S.horses[id] && S.horses[id].pension ? 'proprios' : 'club');
const pensionIds = () => Object.keys(S.horses).filter(id => S.horses[id].pension && DEF[id]);
const stableIds = () => [...ownedIds(), ...pensionIds()].filter(id => ecOf(id) === (S.ecV || 'club'));
const nbDans = e => [...ownedIds(), ...pensionIds()].filter(id => ecOf(id) === e).length;
function ecChips(on){ const el = $('sEcs'); if(on || equip3D){ el.style.display = 'none'; return; } el.style.display = '';
  el.innerHTML = ECS.map(e => S.ecuries[e.id] ? `<button class="chip ${e.id === (S.ecV || 'club') ? 'on' : ''}" data-ec="${e.id}">${e.ic} ${e.n.replace(/^(Les |L')/, '')} · ${nbDans(e.id)}</button>` : `<button class="chip" data-ecb="${e.id}">🔒 ${e.ic} ${e.n.replace(/^(Les |L')/, '')} · ${e.prix} 🪙</button>`).join(''); }
$('sEcs').onclick = e => { const b = e.target.closest('[data-ec],[data-ecb]'); if(!b) return; sfx('tap');
  if(b.dataset.ec){ S.ecV = b.dataset.ec; save(); openStable(); return; }
  const E = ECS.find(x => x.id === b.dataset.ecb);
  modal(`<h2>${E.ic} ${E.n}</h2><img src="${KIMG + E.fond}.webp" alt="" style="width:100%;border-radius:16px"><p style="margin:0;text-align:center">${E.prop ? 'Une écurie rien que pour les chevaux des propriétaires : chacun te paie <b>200 🪙 par mois</b>.' : `${E.max} box de plus pour tes chevaux.`} Elle coûte <b>${E.prix} 🪙</b>.</p><div class="row c"><button class="pill sun" id="mYes" ${S.coins < E.prix ? 'disabled' : ''}>Construire · ${E.prix} 🪙</button><button class="pill" id="mNo">Plus tard</button></div>`);
  $('mNo').onclick = () => { sfx('tap'); closeModal(); };
  $('mYes').onclick = () => { if(S.coins < E.prix) return; S.ecuries[E.id] = 1; S.ecV = E.id; coins(-E.prix); closeModal(); party(30); sfx('bravo'); toast(`${E.n} est à toi ! 🎉`); openStable(); }; };
$('sMove').onclick = () => { sfx('tap'); if(!care) return; const h = S.horses[care], mien = ecOf(care);
  const L = ECS.filter(e => !e.prop && e.id !== mien);
  modal(`<h2>🚚 Déménager ${esc(DEF[care].n)}</h2><p style="margin:0;text-align:center">Dans quelle écurie va-t-il habiter ?</p><div class="taches">${L.map(e => { const ok = S.ecuries[e.id], plein = nbDans(e.id) >= e.max;
    return `<button data-mv="${e.id}" ${!ok || plein ? 'disabled style="opacity:.5"' : ''}><span>${e.ic}</span>${e.n}<small style="margin-left:auto;color:var(--mist)">${!ok ? '🔒 à construire' : plein ? 'complète' : nbDans(e.id) + ' / ' + (e.max > 50 ? '∞' : e.max)}</small></button>`; }).join('')}</div><div class="row c"><button class="pill" id="mNo">Annuler</button></div>`);
  $('mNo').onclick = () => { sfx('tap'); closeModal(); };
  $('mBox').querySelectorAll('[data-mv]').forEach(b => b.onclick = () => { const e = ECS.find(x => x.id === b.dataset.mv); h.ec = e.id; h.t = Date.now(); S.ecV = e.id; save(); closeModal(); sfx('hennit'); toast(`${DEF[care].n} s'installe dans ${e.n.toLowerCase()} 🏡`, 3000); const id = care; care = null; openStable(id); }); };
// faire le box : crottin, litière, foin (box.js)
$('sBox').onclick = async () => { sfx('tap'); if(!care) return; const id = care, h = S.horses[id];
  if(h.bj === aujourdhui()){ toast(`Le box de ${DEF[id].n} est déjà fait aujourd'hui ✨`); return; }
  const M = await import('./box.js'); M.faireBox({ IMG, KIMG, nom:DEF[id].n, sfx, toast, onFin(){ h.bj = aujourdhui(); h.moral = Math.min(100, h.moral + 10); h.t = Date.now(); coins(15); save(); gauges(); toast(`Box tout propre : + 15 pièces 🪙 ${DEF[id].n} est ravi !`, 3200); } }); };

/* ---------- la tenue de la cavalière et le matériel en plus (la sellerie, rayon « Encore plus ») ---------- */
const PLUS = [
  { id:'bombe', n:'Bombe', prix:0, cav:true, d:'Le casque d\'équitation : obligatoire pour monter. Offerte par le club !' },
  { id:'gilet', n:'Gilet de protection', prix:90, cav:true, d:'Il protège le dos : indispensable en cross (+3 % de forme en cross).' },
  { id:'gants', n:'Gants', prix:25, cav:true, d:'Les rênes ne glissent pas.' },
  { id:'bottes', n:'Bottes', prix:80, cav:true, d:'De vraies bottes d\'équitation, en cuir.' },
  { id:'chaps', n:'Mini-chaps', prix:45, cav:true, d:'Des jambières en cuir, avec des boots.' },
  { id:'pantalon', n:'Pantalon d\'équitation', prix:50, cav:true, d:'Avec des basanes : il ne glisse pas sur la selle.' },
  { id:'polo', n:'Polo de concours', prix:35, cav:true, d:'Blanc pour les concours, avec le logo du club.' },
  { id:'cravache', n:'Cravache', prix:20, cav:true, d:'Pour renforcer la jambe, tout doucement.' },
  { id:'doudoune', n:'Doudoune', prix:60, cav:true, d:'Pour monter quand il fait froid.' },
  { id:'couverture', n:'Couverture d\'extérieur', prix:70, d:'Pour le pré quand il pleut ou qu\'il fait froid (son moral baisse moins).' },
  { id:'longe', n:'Longe', prix:20, d:'Pour attacher ton cheval à l\'aire de pansage.' },
  { id:'filet_foin', n:'Filet à foin', prix:30, d:'Il mange plus lentement : c\'est meilleur pour son ventre.' },
  { id:'mash', n:'Mash', prix:25, d:'Une bouillie tiède après un gros effort : il récupère.' } ];
const aPlus = id => !!S.owned['plus:' + id];
function tenueBonus(ep){ const t = (S.tenue || []).filter(aPlus); return Math.min(.04, t.filter(x => x !== 'gilet').length * .005) + (ep.k === 'cross' && t.includes('gilet') ? .03 : 0); }
function renderPlus(){
  $('shopInfo').innerHTML = 'La tenue de la cavalière (tu la mets avant chaque cours et concours) et du matériel en plus pour tes chevaux.';
  $('shopGrid').innerHTML = PLUS.map(x => `<div class="item"><img src="${KIMG}o_${x.id}.webp" alt="" style="width:92px;height:92px;object-fit:contain"><b>${x.n}</b><small style="color:var(--mist);font-size:13px;line-height:1.25">${x.d}</small>${aPlus(x.id) ? '<button class="pill go" disabled>✔ À toi</button>' : `<button class="pill sun" data-buyp="${x.id}" ${S.coins < x.prix ? 'disabled' : ''}>${x.prix} 🪙</button>`}</div>`).join(''); }
document.addEventListener('click', e => { const b = e.target.closest('[data-buyp]'); if(!b) return; const x = PLUS.find(y => y.id === b.dataset.buyp); if(S.coins < x.prix){ sfx('ko'); return; }
  S.owned['plus:' + x.id] = 1; if(x.cav && !S.tenue.includes(x.id)) S.tenue.push(x.id); coins(-x.prix); sfx('coin'); toast(`${x.n} : c'est à toi !`); renderShop(); });

/* ---------- avant de monter : seller pour de vrai (harnache.js de Khayl) et mettre sa tenue ---------- */
const BASE_SELLE = ['tapis', 'amortisseur', 'selle', 'filet'];
function aSellerPour(ep, id){ const eq = S.horses[id].eq, saute = ['cso', 'cross', 'hunter'].includes(ep.k); const L = BASE_SELLE.filter(k => eq[k] || k === 'selle' || k === 'filet'); if(saute){ if(eq.guetres) L.push('guetres'); if(eq.cloches) L.push('cloches'); } return L; }
function prepare(ep){ const id = S.cur, A = S.aide && AIDES.find(a => a.id === S.aide.id); let selle = false;
  const draw = () => { const T = PLUS.filter(x => x.cav && aPlus(x.id));
    modal(`<h2>Avant de monter</h2><p style="margin:0;text-align:center;color:var(--mist)">${ep.ic} ${esc(ep.n)} · avec ${esc(DEF[id].n)}</p>
      <h3 style="margin:4px 0 0">1. Seller ${esc(DEF[id].n)} ${selle ? '✔' : ''}</h3><div class="row c">${selle ? '<span style="color:var(--ok);font-weight:800">Il est sellé, prêt à partir !</span>' : `<button class="pill sun" id="pSel">🪢 Seller pour de vrai (+ 5 🪙)</button>${A ? `<button class="pill" id="pAide">🧑‍🌾 ${A.n} selle pour moi</button>` : ''}`}</div>
      <h3 style="margin:4px 0 0">2. Ta tenue</h3><div class="row c" style="flex-wrap:wrap">${T.map(x => `<button class="chip ${S.tenue.includes(x.id) ? 'on' : ''}" data-ten="${x.id}" ${x.id === 'bombe' ? 'disabled' : ''}><img src="${KIMG}o_${x.id}.webp" alt="" style="width:28px;height:28px;object-fit:contain;vertical-align:middle"> ${x.n}${x.id === 'bombe' ? ' (obligatoire)' : ''}</button>`).join('')}</div>
      ${ep.k === 'cross' && !aPlus('gilet') ? '<p style="margin:0;font-size:15px;color:var(--red)">Pour le cross, un gilet de protection, c\'est mieux : il est à la sellerie, rayon « Encore plus ».</p>' : ''}
      <div class="row c"><button class="pill go" id="pGo" ${selle ? '' : 'disabled'}>🐴 En selle !</button><button class="pill" id="mNo">Retour</button></div>`);
    $('mNo').onclick = () => { sfx('tap'); closeModal(); };
    $('mBox').querySelectorAll('[data-ten]').forEach(b => b.onclick = () => { sfx('tap'); const k = b.dataset.ten; S.tenue = S.tenue.includes(k) ? S.tenue.filter(x => x !== k) : [...S.tenue, k]; if(!S.tenue.includes('bombe')) S.tenue.push('bombe'); save(); draw(); });
    if($('pAide')) $('pAide').onclick = () => { sfx('ok'); selle = true; toast(`${A.n} a sellé ${DEF[id].n} : tapis, selle, filet. Merci ${A.n} !`); draw(); };
    if($('pSel')) $('pSel').onclick = async () => { sfx('tap'); closeModal(); await seller(ep, id, () => { selle = true; coins(5); draw(); }, () => draw()); };
    $('pGo').onclick = () => { if(!selle) return; sfx('tap'); closeModal(); startRide(ep); }; };
  draw(); }
async function seller(ep, id, onDone, onClose){ const { harnache } = await import('../khayl/harnache.js'); const need = aSellerPour(ep, id), nom = DEF[id].n, autre = ownedIds().find(x => x !== id);
  const offre = [...need.map(k => ({ id:k, n:{ tapis:'Tapis', amortisseur:'Amortisseur', selle:'Selle', filet:'Filet', guetres:'Guêtres', cloches:'Cloches' }[k], mien:true })), ...(autre ? [{ id:'selle', n:'Selle', de:DEF[autre].n }, { id:'filet', n:'Filet', de:DEF[autre].n }] : [])].sort(() => Math.random() - .5);
  const verifie = (pose, k) => { if(!need.includes(k)) return 'Pas besoin aujourd\'hui'; if(pose.includes(k)) return 'Déjà posé ✓'; const base = BASE_SELLE.filter(x => need.includes(x)), i = base.indexOf(k); if(i > 0 && !pose.includes(base[i - 1])) return `Pas encore : d'abord ${{ tapis:'le tapis', amortisseur:'l\'amortisseur', selle:'la selle' }[base[i - 1]]} !`; return null; };
  const desc = k => ({ tapis:'Le tapis, bien à plat sur le dos, un peu en avant du garrot', amortisseur:'L\'amortisseur sur le tapis : il protège le dos des chocs', selle:'La selle par-dessus, puis on sangle doucement', filet:'Le filet : le mors dans la bouche, la têtière derrière les oreilles', guetres:'Les guêtres protègent les tendons', cloches:'Les cloches protègent les talons des pieds de devant' }[k] || '');
  harnache({ mode:'seller', src:photo(id), A:Object.assign({}, ANCRES_ALL[id] || { w:760, h:640, a:{} }), nom, need, offre, fond:IMG + 'fond-pansage.webp', img:k => KIMG + 'o_' + k + '.webp', desc, verifie, sfx, toast, dit:() => {}, onDone, onClose }); }
let ANCRES_ALL = Object.assign({}, ANCRES_K, ANCRES_2); import('./ancres.js').then(M => { ANCRES_ALL = Object.assign({}, M.ANCRES || {}, ANCRES_K, ANCRES_2, ANCRES_ALL); }).catch(() => {});

/* ---------- le personnel : 5 pièces par semaine, payées automatiquement ; chaque jour il demande quoi faire ---------- */
const AIDES = [
  { id:'rania', n:'Rania', f:true, d:'Douce et patiente : les chevaux l\'adorent. Son point fort : le pansage.' },
  { id:'slim', n:'Slim', f:false, d:'Ancien palefrenier de haras, costaud : les box et le sable, c\'est son affaire.' },
  { id:'mehdi', n:'Mehdi', f:false, d:'Jeune et plein d\'énergie, il rit tout le temps et n\'oublie jamais rien.' } ];
const SALAIRE = 5, SEMAINE = 7 * 864e5, MOIS = 30 * 864e5;
const TACHES = [{ id:'sable', ic:'🏜️', n:'Le sable de la carrière', d:'Herser la carrière' }, { id:'box', ic:'🧹', n:'Les box', d:'Crottin, litière neuve, foin frais' }, { id:'pansage', ic:'🧽', n:'Le pansage', d:'Tous les chevaux, propres pour la journée' }, { id:'nourrir', ic:'🌾', n:'Nourrir les chevaux', d:'Foin, granulés et eau fraîche pour tout le monde' }];
const aideDe = () => S.aide && AIDES.find(a => a.id === S.aide.id);
const ee = a => a && a.f ? 'e' : '';
function echeances(){ const now = Date.now(), msgs = []; const A = aideDe();
  if(A){ let n = 0; while(now - S.aide.paye >= SEMAINE){ if(S.coins < SALAIRE){ msgs.push(`😢 Il n'y avait plus assez de pièces pour payer ${A.n} : ${A.f ? 'elle' : 'il'} est parti${ee(A)}. Tu pourras réembaucher quelqu'un au « Personnel ».`); S.aide = null; break; } S.coins -= SALAIRE; S.aide.paye += SEMAINE; n++; }
    if(n) msgs.push(`💸 ${A.n} a été payé${ee(A)} automatiquement : ${n} semaine${n > 1 ? 's' : ''}, ${n * SALAIRE} 🪙.`); }
  pensionIds().forEach(id => { const p = S.horses[id].pension; let n = 0; while(now - p.paye >= MOIS){ p.paye += MOIS; n++; } if(n){ S.coins += 200 * n; msgs.push(`💶 ${p.prop} t'a payé ${200 * n} 🪙 pour la pension de ${DEF[id].n}${n > 1 ? ' (' + n + ' mois)' : ''}.`); } });
  if(msgs.length){ S.annonces = [...(S.annonces || []), ...msgs].slice(-12); save(); } }
function faitTache(t){ const jour = aujourdhui(), all = Object.values(S.horses);
  if(t === 'sable') S.sable = jour; if(t === 'box') all.forEach(h => { h.bj = jour; }); if(t === 'pansage') all.forEach(h => { h.pj = jour; h.dirt = 0; h.sueur = false; }); if(t === 'nourrir') all.forEach(h => { h.faim = 100; h.soif = 100; h.t = Date.now(); });
  S.aideJ = S.aideJ && S.aideJ.jour === jour ? S.aideJ : { jour, t:{} }; S.aideJ.t[t] = 1; save(); }
function demandeAide(){ const A = aideDe(); if(!A) return; const jour = aujourdhui(); if(S.aideJ && S.aideJ.jour === jour && S.aideJ.vu) return;
  const ch = new Set(); const draw = () => {
    modal(`<div class="hamza"><img src="${IMG}a-${A.id}.webp" alt="${A.n}" style="border-radius:16px;object-fit:cover"><div class="bulle">Bonjour ${esc(player)} ! Qu'est-ce que je fais aujourd'hui ?</div></div>
      <div class="taches">${TACHES.map(t => `<button data-t="${t.id}" class="${ch.has(t.id) ? 'on' : ''}"><span>${t.ic}</span><div>${t.n}<br><small style="color:var(--mist);font-weight:600">${t.d}</small></div>${ch.has(t.id) ? '<b style="margin-left:auto">✔</b>' : ''}</button>`).join('')}</div>
      <div class="row c"><button class="pill sun" id="aTout">✨ Tout</button><button class="pill go" id="aOk" ${ch.size ? '' : 'disabled'}>C'est noté !</button><button class="pill" id="mNo">Rien, je m'en occupe</button></div>`);
    $('mBox').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { sfx('tap'); ch.has(b.dataset.t) ? ch.delete(b.dataset.t) : ch.add(b.dataset.t); draw(); });
    $('aTout').onclick = () => { TACHES.forEach(t => ch.add(t.id)); $('aOk').disabled = false; $('aOk').click(); };
    $('aOk').onclick = () => { closeModal(); ch.forEach(faitTache); S.aideJ.vu = 1; save(); sfx('ok'); toast(`${A.n} s'en occupe : ${[...ch].map(t => TACHES.find(x => x.id === t).n.toLowerCase()).join(', ')} 💪`, 3600); go(cur); };
    $('mNo').onclick = () => { closeModal(); S.aideJ = S.aideJ && S.aideJ.jour === jour ? S.aideJ : { jour, t:{} }; S.aideJ.vu = 1; save(); sfx('tap'); toast(`D'accord ! Je reste là si tu changes d'avis (au « Personnel »).`); }; };
  draw(); }
function renderPersonnel(){ const A = aideDe(), B = $('peBody'), jour = aujourdhui(), fait = S.aideJ && S.aideJ.jour === jour ? S.aideJ.t : {};
  if(!A){ B.innerHTML = `<p style="font-size:17px;margin:0 0 12px">Embauche quelqu'un pour t'aider : chaque jour, il te demande ce qu'il doit faire (le sable, les box, le pansage, ou tout). Son salaire : <b>${SALAIRE} 🪙 par semaine</b> (comme 5 euros), payé <b>automatiquement</b>, même si tu ne viens pas.</p>` +
      AIDES.map(a => `<div class="carte"><img src="${IMG}a-${a.id}.webp" alt=""><div><b>${a.n}</b><small>${a.d}</small><div class="row"><button class="pill sun" data-emb="${a.id}" ${S.coins < SALAIRE ? 'disabled' : ''}>Embaucher · ${SALAIRE} 🪙 / semaine</button></div></div></div>`).join(''); return; }
  const jours = Math.ceil((S.aide.paye + SEMAINE - Date.now()) / 864e5);
  B.innerHTML = `<div class="carte"><img src="${IMG}a-${A.id}.webp" alt=""><div><b>${A.n}</b><small>${A.d}</small><small>Embauché${ee(A)} le ${new Date(S.aide.depuis).toLocaleDateString('fr-FR')} · ${SALAIRE} 🪙 par semaine, payé${ee(A)} automatiquement · prochaine paie dans ${jours} jour${jours > 1 ? 's' : ''}.</small></div></div>
    <h3>Aujourd'hui</h3><div class="taches">${TACHES.map(t => `<button data-dt="${t.id}" class="${fait[t.id] ? 'on' : ''}" ${fait[t.id] ? 'disabled' : ''}><span>${t.ic}</span><div>${t.n}<br><small style="color:var(--mist);font-weight:600">${fait[t.id] ? 'Fait par ' + A.n + ' ✔' : 'Demander à ' + A.n}</small></div></button>`).join('')}</div>
    <div class="row c"><button class="pill sun" id="peTout">✨ Tout faire</button><button class="pill" id="peFin">👋 Se séparer de ${A.n}</button></div>`;
  B.querySelectorAll('[data-dt]').forEach(b => b.onclick = () => { faitTache(b.dataset.dt); sfx('ok'); toast(`${A.n} s'en occupe 💪`); renderPersonnel(); });
  $('peTout').onclick = () => { TACHES.forEach(t => faitTache(t.id)); sfx('bravo'); toast(`${A.n} fait tout : le sable, les box, le pansage et les repas 💪`); renderPersonnel(); };
  $('peFin').onclick = () => { modal(`<h2>Se séparer de ${A.n} ?</h2><p style="margin:0;text-align:center">${A.n} te dit merci pour tout. Tu pourras réembaucher quelqu'un plus tard.</p><div class="row c"><button class="pill sun" id="mYes">Oui</button><button class="pill" id="mNo">Non, ${A.f ? 'elle' : 'il'} reste</button></div>`);
    $('mNo').onclick = () => { sfx('tap'); closeModal(); }; $('mYes').onclick = () => { closeModal(); S.aide = null; save(); sfx('tap'); renderPersonnel(); }; };
}
$('peBody').addEventListener('click', e => { const b = e.target.closest('[data-emb]'); if(!b) return; const a = AIDES.find(x => x.id === b.dataset.emb); if(S.coins < SALAIRE){ sfx('ko'); return; }
  coins(-SALAIRE); S.aide = { id:a.id, depuis:Date.now(), paye:Date.now() }; S.aideJ = null; save(); sfx('bravo'); party(20); toast(`${a.n} est embauché${ee(a)} ! La première semaine est payée (${SALAIRE} 🪙).`, 3200); renderPersonnel(); setTimeout(demandeAide, 900); });

/* ---------- les propriétaires : ils proposent leurs chevaux en pension, 200 pièces par mois ---------- */
const BESOINS = ['Il a besoin d\'un pansage tous les jours.', 'Elle adore sortir au pré, au moins un peu chaque jour.', 'Il prépare des concours : du foin à volonté.', 'Elle est un peu peureuse : beaucoup de caresses !', 'Il aime les carottes, mais pas plus de 3 par jour.', 'Elle est âgée : une litière bien épaisse, toujours propre.', 'Il a les pieds fragiles : la graisse à pieds chaque jour.'];
const PRIX_PENSION = 200, MAX_PENSION = 8;
function offres(){ const j = Math.floor(Date.now() / (2 * 864e5)); if(S.offres && S.offres.j === j) return S.offres.list;
  const libres = NOUVEAUX.filter(h => h.prop && !S.horses[h.id]).sort(() => Math.random() - .5).slice(0, 3);
  S.offres = { j, list:libres.map(h => ({ id:h.id, prop:h.prop, besoin:BESOINS[Math.floor(Math.random() * BESOINS.length)] })) }; save(); return S.offres.list; }
function renderProprios(){ const B = $('prBody'), L = offres(), P = pensionIds(), aEc = !!S.ecuries.proprios;
  B.innerHTML = `<p style="font-size:17px;margin:0 0 10px">Des propriétaires cherchent une écurie pour leur cheval. Choisis ceux que tu accueilles : chacun te paie <b>${PRIX_PENSION} 🪙 par mois</b>, automatiquement. Tu t'en occupes comme des tiens (pansage, box, repas, caresses). De nouvelles propositions arrivent tous les 2 jours.</p>
    ${aEc ? '' : `<div class="carte"><img src="${KIMG}bg_ecurie4.webp" alt=""><div><b>💼 Il te faut l'écurie des propriétaires</b><small>Une écurie spéciale de ${MAX_PENSION} box, rien que pour eux. 500 🪙.</small><div class="row"><button class="pill sun" id="prEc" ${S.coins < 500 ? 'disabled' : ''}>Construire · 500 🪙</button></div></div></div>`}
    <h3>📬 Les propositions (${L.length})</h3>${L.length ? L.map(o => { const d = DEF[o.id]; return `<div class="carte"><img src="${photo(o.id)}" alt=""><div><b>${esc(d.n)} · ${esc(d.race)}</b><small><b style="font-size:15px">${esc(o.prop)}</b> : « Bonjour ! Pouvez-vous accueillir ${esc(d.n)} ? ${esc(o.besoin)} »</small><small>${esc(d.d)}</small><div class="row"><button class="pill go" data-acc="${o.id}" ${!aEc || P.length >= MAX_PENSION ? 'disabled' : ''}>✔ Accueillir · ${PRIX_PENSION} 🪙 / mois</button><button class="pill" data-ref="${o.id}">Non merci</button></div></div></div>`; }).join('') : '<p>Pas de nouvelle demande pour l\'instant : reviens dans un jour ou deux.</p>'}
    <h3>🐴 En pension chez toi (${P.length} / ${MAX_PENSION})</h3>${P.length ? P.map(id => { const p = S.horses[id].pension, d = DEF[id], j = Math.ceil((p.paye + MOIS - Date.now()) / 864e5); return `<div class="carte"><img src="${photo(id)}" alt=""><div><b>${esc(d.n)}</b><small>À ${esc(p.prop)} · ${esc(p.besoin || '')}</small><small>Prochain paiement : ${PRIX_PENSION} 🪙 dans ${j} jour${j > 1 ? 's' : ''}.</small><div class="row"><button class="pill sun" data-voir="${id}">🏠 S'en occuper</button><button class="pill" data-rend="${id}">Rendre à ${esc(p.prop)}</button></div></div></div>`; }).join('') : '<p>Personne pour l\'instant.</p>'}`;
  if($('prEc')) $('prEc').onclick = () => { if(S.coins < 500) return; S.ecuries.proprios = 1; coins(-500); party(30); sfx('bravo'); toast('L\'écurie des propriétaires est construite ! 🎉'); renderProprios(); };
  B.querySelectorAll('[data-acc]').forEach(b => b.onclick = () => { const o = L.find(x => x.id === b.dataset.acc); if(!o || pensionIds().length >= MAX_PENSION) return;
    const h = newHorse({ licol:'marine', filet:'havane', selle:'havane' }); h.pension = { prop:o.prop, depuis:Date.now(), paye:Date.now(), besoin:o.besoin }; h.ec = 'proprios'; S.horses[o.id] = h;
    S.offres.list = S.offres.list.filter(x => x.id !== o.id); coins(PRIX_PENSION); party(24); sfx('hennit'); toast(`${DEF[o.id].n} arrive dans l'écurie des propriétaires ! ${o.prop} te paie le premier mois : + ${PRIX_PENSION} 🪙`, 4000); renderProprios(); });
  B.querySelectorAll('[data-ref]').forEach(b => b.onclick = () => { sfx('tap'); S.offres.list = S.offres.list.filter(x => x.id !== b.dataset.ref); save(); renderProprios(); });
  B.querySelectorAll('[data-voir]').forEach(b => b.onclick = () => { sfx('tap'); S.ecV = 'proprios'; save(); go('stable'); setTimeout(() => { if(ph && cur === 'stable') openCare(b.dataset.voir); }, 700); });
  B.querySelectorAll('[data-rend]').forEach(b => b.onclick = () => { const id = b.dataset.rend, p = S.horses[id].pension; modal(`<h2>Rendre ${esc(DEF[id].n)} ?</h2><p style="margin:0;text-align:center">${esc(p.prop)} viendra le chercher. La pension s'arrête.</p><div class="row c"><button class="pill sun" id="mYes">Oui</button><button class="pill" id="mNo">Non</button></div>`);
    $('mNo').onclick = () => { sfx('tap'); closeModal(); }; $('mYes').onclick = () => { closeModal(); delete S.horses[id]; save(); sfx('tap'); toast(`${p.prop} te remercie d'avoir si bien soigné ${DEF[id].n} 💛`); renderProprios(); }; });
}

/* ---------- la carrière : herser le sable (soi-même, avec le jeu du bénévolat de Khayl, ou par le personnel) ---------- */
function renderCarriere(){ const B = $('caBody'), ok = S.sable === aujourdhui(), A = aideDe();
  B.innerHTML = `<div class="carte"><img src="${KIMG}${ok ? 'bg_sable_lisse' : 'bg_sable_creuse'}.webp" alt=""><div><b>${ok ? '✨ Le sable est hersé aujourd\'hui' : '🏜️ Le sable est creusé par les sabots'}</b><small>La grande carrière fait maintenant <b>90 × 64 m</b> pour le saut, et le rectangle de dressage 20 × 40 m.</small><small>Un sable bien hersé : ton cheval glisse moins, il est en meilleure forme pour les cours et les concours (+ 3 %).</small>
    <div class="row">${ok ? '' : `<button class="pill sun" id="caMoi">🧑‍🌾 Je le fais moi-même (+ 20 🪙)</button>${A ? `<button class="pill" id="caAide">Demander à ${A.n}</button>` : ''}`}</div></div></div>`;
  if($('caAide')) $('caAide').onclick = () => { faitTache('sable'); sfx('ok'); toast(`${A.n} passe la herse 🚜`); renderCarriere(); };
  if($('caMoi')) $('caMoi').onclick = async () => { sfx('tap'); const M = await import('../khayl/benevolat.js');
    M.travail('sable', { IMG:KIMG, chevaux:[], hsrc:photo, sfx, toast, dit:() => {}, onFin(){ S.sable = aujourdhui(); coins(20); save(); party(20); sfx('bravo'); toast('Le sable est tout lisse : + 20 pièces 🪙'); renderCarriere(); }, onClose(){ renderCarriere(); } }); };
}

/* ---------- les cours : un moniteur de Khayl, Salma et Amine qui montent à côté (en 3D) ---------- */
const PONEYS = { Essil:'tonnerre', Salma:CHEVAUX.find(h => h.race === 'Connemara') && CHEVAUX.find(h => h.race === 'Connemara').id, Amine:CHEVAUX.find(h => h.race === 'Shetland') && CHEVAUX.find(h => h.race === 'Shetland').id };
const COPAINS = [{ n:'Essil', col:'#1f3c88', jacket:'#1f3c88' }, { n:'Salma', col:'#1f6b44', jacket:'#2f9e44' }, { n:'Amine', col:'#2a1f4f', jacket:'#ff8c1a' }];
function compagnonsDe(){ const moi = (player || '').toLowerCase(); let L = COPAINS.filter(c => c.n.toLowerCase() !== moi); if(L.length > 2) L = L.filter(c => c.n !== 'Essil');
  return L.map(c => ({ n:c.n, col:c.col, jacket:c.jacket, def:DEF[PONEYS[c.n]] || CHEVAUX[0] })); }
const COURS_TYPES = [
  { id:'dres', ic:'🎩', n:'Cours de dressage', d:'Une reprise nouvelle à chaque cours : cercles, diagonales, serpentines, arrêts.' },
  { id:'saut', ic:'🚧', n:'Cours de saut', d:'Un petit parcours dans la grande carrière, avec le moniteur au bord de la piste.' },
  { id:'libre', ic:'🌿', n:'Balade libre', d:'Sans balise, où tu veux : forêt, montagnes, dunes, oasis, champs de fleurs ou plage.' } ];
const nivCours = () => Math.min(3, 1 + Math.floor((S.lecons.dres || 0) / 3));
function renderCours(){ const B = $('coBody'); S.moniteur = S.moniteur || 'sonia'; if(S.coursAvec == null) S.coursAvec = true; const ids = ownedIds();
  if(!ids.length){ B.innerHTML = '<p>Achète d\'abord un cheval chez le marchand.</p>'; return; }
  if(!ids.includes(S.cur)) S.cur = ids[0];
  B.innerHTML = `<h3>Ton moniteur</h3><div class="mon">${MONITEURS.map(m => `<button class="${m.id === S.moniteur ? 'on' : ''}" data-mon="${m.id}"><img src="${KIMG}m_${m.id}.webp" alt="">${m.n}<br><small style="color:var(--mist);font-weight:600">${m.dit}</small></button>`).join('')}</div>
    <h3 style="margin-top:12px">Ton cheval</h3><div class="row c" style="flex-wrap:wrap">${ids.map(id => `<button class="chip ${id === S.cur ? 'on' : ''}" data-ch="${id}">${S.horses[id].poulain ? '🍼 ' : ''}${esc(DEF[id].n)} <small style="opacity:.75">${pasMontable(id) ? Math.floor(ageDe(S.horses[id].poulain)) + ' an' + (ageDe(S.horses[id].poulain) >= 2 ? 's' : '') : 'niv. ' + nivDe(id).n}</small></button>`).join('')}</div>
    <p class="bet">${pasMontable(S.cur) || (S.horses[S.cur].poulain && nivDe(S.cur).n < 9 ? `🍼 ${esc(DEF[S.cur].n)} est jeune : il peut refuser, contourner un obstacle ou ruer. Chaque cours fait monter son niveau, et il fait moins de bêtises.` : `⭐ ${esc(DEF[S.cur].n)}, niveau ${nivDe(S.cur).n} (${nivDe(S.cur).titre.toLowerCase()}). Chaque cours fait monter son niveau.`)}</p>
    <div class="row c" style="margin:10px 0"><button class="chip ${S.coursAvec ? 'on' : ''}" id="coAvec" style="min-height:52px">${S.coursAvec ? '✔' : '✖'} ${compagnonsDe().map(c => c.n).join(' et ')} montent avec toi</button></div>
    <h3>Le cours</h3>${COURS_TYPES.map(t => `<button class="ep" data-co="${t.id}"><span>${t.ic}</span><div><b>${t.n}${t.id === 'dres' ? ' · niveau ' + nivCours() : ''}</b><small>${t.d}${S.lecons[t.id] ? ' · déjà ' + S.lecons[t.id] + ' cours' : ''}</small></div><span></span></button>`).join('')}`;
  B.querySelectorAll('[data-mon]').forEach(b => b.onclick = () => { sfx('tap'); S.moniteur = b.dataset.mon; save(); renderCours(); });
  B.querySelectorAll('[data-ch]').forEach(b => b.onclick = () => { sfx('tap'); S.cur = b.dataset.ch; save(); renderCours(); });
  $('coAvec').onclick = () => { sfx('tap'); S.coursAvec = !S.coursAvec; save(); renderCours(); };
  B.querySelectorAll('[data-co]').forEach(b => b.onclick = () => { const h = S.horses[S.cur], t = COURS_TYPES.find(x => x.id === b.dataset.co), m = MONITEURS.find(x => x.id === S.moniteur);
    if(pasMontable(S.cur)){ sfx('ko'); toast(pasMontable(S.cur), 4600); return; }
    if(!h.poulain && (!h.eq.filet || !h.eq.selle)){ sfx('ko'); toast('Il faut un filet et une selle pour monter !'); return; }
    if(h.faim < 15){ sfx('ko'); toast(`${DEF[S.cur].n} a trop faim pour travailler : va le nourrir à l'écurie.`); return; }
    const base = { cours:t.id, n:t.n, ic:t.ic, moniteur:m.id, avec:S.coursAvec };
    const ep = t.id === 'dres' ? Object.assign(base, { id:'cours-dres', k:'dressage', niv:nivCours(), moves:reprise(nivCours(), player + Date.now()).moves })
      : t.id === 'saut' ? Object.assign({}, EPREUVES.find(e => e.id === 'cso1'), base, { id:'cours-saut', nb:h.poulain && nivDe(S.cur).n < 4 ? 4 : 6, h:h.poulain ? Math.min(.5 + .1 * nivCours(), .28 + .06 * nivDe(S.cur).n) : .5 + .1 * nivCours() })
      : t.id === 'plage' ? Object.assign(base, { id:'cours-plage', k:'plage', nb:9 }) : Object.assign(base, { id:'cours-balade', k:'balade', nb:8 });
    if(t.id === 'libre'){ sfx('tap'); choixLieu(base); return; }
    sfx('tap'); const tip = { dres:'Regarde bien la ligne au sol et la couleur : bleu le pas, jaune le trot, rose le galop. Le juge, c\'est moi aujourd\'hui !', saut:'Garde un galop régulier et appuie sur 🐎 juste avant la barre.', plage:'On longe la mer en passant entre les balises. Profite du paysage !', balade:'On suit les balises, et au gué on passe tranquillement dans l\'eau.' }[t.id];
    modal(`<div class="hamza"><img src="${KIMG}m_${m.id}.webp" alt="${m.n}" style="border-radius:16px;object-fit:cover"><div class="bulle">Bonjour ${esc(player)} ! ${tip}${h.poulain && nivDe(S.cur).n < 9 ? (t.id === 'saut' ? ` ${esc(DEF[S.cur].n)} est jeune : s'il veut passer à côté, tiens la flèche qui s'allume. S'il rue, touche vite ✊ !` : ` ${esc(DEF[S.cur].n)} est jeune : s'il rue, touche vite ✊ pour rester en selle !`) : ''}${ep.avec ? ' ' + compagnonsDe().map(c => c.n).join(' et ') + ' sont déjà en selle.' : ''}</div></div><p style="margin:0;font-size:15px;color:var(--mist)">◀ ▶ pour tourner · ＋ － pour changer d'allure${t.id === 'saut' ? ' · 🐎 pour sauter' : ''}.</p><div class="row c"><button class="pill go" id="mYes">C'est parti !</button><button class="pill" id="mNo">Retour</button></div>`);
    $('mNo').onclick = () => { sfx('tap'); closeModal(); }; $('mYes').onclick = () => { sfx('tap'); closeModal(); prepare(ep); }; });
}
function coursEnd(res){ const ep = rideEp, h = S.horses[S.cur], d = DEF[S.cur], m = MONITEURS.find(x => x.id === ep.moniteur) || MONITEURS[0], f = n => String(Math.round(n * 10) / 10).replace('.', ',');
  const et = res.elim ? 0 : ep.k === 'dressage' ? (res.pct >= 75 ? 3 : res.pct >= 60 ? 2 : res.pct >= 45 ? 1 : 0) : ep.k === 'cso' ? [3, 2, 1, 0][res.rank] : 3;
  const gain = ep.k === 'dressage' || ep.k === 'cso' ? 30 + 25 * et : ep.k === 'libre' ? Math.min(60, 10 + Math.round(res.time / 6)) : 40;
  S.lecons[ep.cours] = (S.lecons[ep.cours] || 0) + (et > 0 ? 1 : 0); h.moral = Math.min(100, h.moral + (ep.k === 'libre' ? Math.min(25, 5 + res.time / 12) : ep.cours === 'plage' ? 25 : ep.cours === 'balade' ? 18 : 8)); h.faim = Math.max(0, h.faim - 12); h.sueur = true; h.t = Date.now(); coins(gain); if(et >= 2) party(); const nv = motBetises(S.cur, h.poulain && res.bet) + gagne(S.cur, gainCours(ep.cours, et, res.time, res.bet ? res.bet.tenus : 0)); save();
  const mot = ep.k === 'dressage' ? (et === 3 ? 'Magnifique reprise, bravo !' : et === 2 ? 'C\'est bien ! Regarde ta feuille : on travaillera les figures les moins bien notées.' : et === 1 ? 'Pas mal. Reste bien sur la ligne et garde la bonne allure.' : 'On recommence tranquillement : suis bien la ligne au sol.') : ep.k === 'cso' ? (et === 3 ? (res.bet && res.bet.refus + res.bet.contourne ? `Beau travail ! ${d.n} a fait son jeune cheval, mais tu l'as remis sur le bon chemin.` : 'Sans faute ! Tu montes de mieux en mieux.') : 'Pense à sauter au bon moment, quand le bouton devient vert.') : 'Quelle belle balade ! ' + d.n + ' est tout content.';
  const lignes = ep.k === 'dressage' ? `<div class="res"><span>Note</span><b>${f(res.pct)} %</b></div><details class="feuille"><summary>📋 Ta feuille de reprise</summary><ol>${res.notes.map((n, i) => `<li><b>${f(n)} / 10</b> ${esc(res.figs[i] || '')}<small>${esc((res.why || [])[i] || '')}</small></li>`).join('')}</ol></details>` : ep.k === 'cso' ? `<div class="res"><span>Fautes</span><b>${res.pen} pt${res.pen > 1 ? 's' : ''}</b></div>` : '';
  modal(`<div class="medal">${'⭐'.repeat(et) || '🙂'}</div><h2>${ep.ic} ${ep.n} terminé${['plage', 'balade', 'libre'].includes(ep.k) ? 'e' : ''}</h2><div class="hamza"><img src="${KIMG}m_${m.id}.webp" alt="" style="border-radius:16px;object-fit:cover;width:84px;height:100px"><div class="bulle">${mot}</div></div>${lignes}<div class="res"><span>Gain</span><b>+ ${gain} 🪙</b></div>${nv}
    <div class="row c"><button class="pill go" id="rAgain">🔁 Un autre cours</button><button class="pill sun" id="rStable">🏠 À l'écurie</button></div>`);
  $('rAgain').onclick = () => { sfx('tap'); closeModal(); go('cours'); }; $('rStable').onclick = () => { sfx('tap'); closeModal(); go('stable'); }; }

/* ---------- la cour : les nouvelles (paies, pensions) et la question du jour du personnel ---------- */
function hubPlus(){ const A = aideDe(), jour = aujourdhui(), fait = S.aideJ && S.aideJ.jour === jour ? Object.keys(S.aideJ.t).length : 0;
  $('hubAide').textContent = A ? `${A.n} · ${fait ? fait + ' tâche' + (fait > 1 ? 's' : '') + ' faite' + (fait > 1 ? 's' : '') + ' aujourd\'hui' : 'attend tes consignes'}` : 'Embauche quelqu\'un pour t\'aider chaque jour · 5 🪙 / semaine';
  const P = pensionIds().length; $('hubProp').textContent = P ? `${P} cheva${P > 1 ? 'ux' : 'l'} en pension · ${P * PRIX_PENSION} 🪙 par mois` : `${(offres() || []).length} proposition${(offres() || []).length > 1 ? 's' : ''} · 200 🪙 par mois et par cheval`;
  { const M = meteo(); const t = document.querySelector('[data-go="pres"] small'); if(t) t.textContent = `${M.ic} ${M.n} · Hamza emmène tes chevaux brouter`; }
  $('hubSable').textContent = S.sable === jour ? 'Le sable est hersé ✨ · 90 × 64 m' : 'Le sable est à herser · 90 × 64 m';
  if(S.annonces && S.annonces.length){ const L = S.annonces; S.annonces = []; save();
    modal(`<h2>📬 Pendant ton absence</h2><ul style="margin:0;padding-left:20px;line-height:1.5;font-size:16.5px">${L.map(t => `<li>${esc(t)}</li>`).join('')}</ul><div class="row c"><button class="pill go" id="mNo">Merci !</button></div>`); coins(0);
    $('mNo').onclick = () => { sfx('tap'); closeModal(); setTimeout(demandeAide, 300); }; return; }
  setTimeout(demandeAide, 400); }

/* =====================================================================
   22/12 — LES CHEVAUX D'ESSIL : plus de chevaux, les essayer, les poulains à éduquer, les renommer
   ===================================================================== */
// les fiches de la cavalière : noms choisis, poulains (taille, qualités et photo selon l'âge)
function refreshDefs(){ Object.keys(DEF).forEach(k => { if(!DEF0[k]) delete DEF[k]; else DEF[k] = DEF0[k]; });
  Object.entries(S.horses).forEach(([id, h]) => {
    if(h.poulain){ const b = POULAINS.find(x => x.id === h.poulain.base); if(!b) return; const img = educPhoto(b, h.poulain);
      DEF[id] = { id, n:h.nom || b.n, race:b.race, robe:b.robe, t:educTaille(b, h.poulain), s:qualites(educStats(b, h.poulain), h.pts), prix:0, img, pou:true, d:`${Math.floor(ageDe(h.poulain))} an${ageDe(h.poulain) >= 2 ? 's' : ''} · ${b.car.join(', ')}` };
      PO.ancres[id] = ANCRES_2[img]; ANCRES_ALL[id] = ANCRES_2[img]; }
    else if((h.nom || h.pts) && DEF[id]) DEF[id] = Object.assign({}, DEF[id], { n:h.nom || DEF[id].n, s:qualites(DEF[id].s, h.pts) }); }); }
const nomDe = id => DEF[id] ? DEF[id].n : id;

/* ---------- le marchand : 4 rayons ---------- */
let marche = 'club';
const MARCHES = [['club', '🐴 Les chevaux du club'], ['nouveaux', '🌟 Nouveaux chevaux'], ['prestige', '💎 Grand prix'], ['poulains', '🍼 Les poulains']];
function carteCheval(h){ const has = !!S.horses[h.id], car = h.car ? `<small>💬 ${h.car.join(' · ')}</small>` : '';
  return `<div class="horse"><img class="ph" src="${photo(h.id)}" alt="" loading="lazy"><div><h3>${esc(nomDe(h.id))}${h.prestige ? ' 💎' : ''}</h3><small><b>${h.race}</b> · ${h.d}</small>${car}${statBars(h.s)}
    <div class="row" style="gap:6px;flex-wrap:wrap">${has ? `<button class="pill go" data-see="${h.id}">✔ Dans ton écurie</button>` : `<button class="pill" data-fiche="${h.id}">ℹ️ Le connaître</button><button class="pill" data-essai="${h.id}">🏇 L'essayer</button><button class="pill sun" data-buyh="${h.id}" ${S.coins < h.prix ? 'disabled' : ''}>Acheter · ${h.prix.toLocaleString('fr-FR')} 🪙</button>`}</div></div></div>`; }
function renderMarket(){
  const tabs = `<div class="row c" style="grid-column:1/-1;flex-wrap:wrap;gap:6px">${MARCHES.map(([k, n]) => `<button class="chip ${k === marche ? 'on' : ''}" data-mk="${k}">${n}</button>`).join('')}</div>`;
  let body = '';
  if(marche === 'club') body = CHEVAUX.map(carteCheval).join('');
  else if(marche === 'nouveaux') body = `<p style="grid-column:1/-1;margin:0">Des chevaux qui arrivent du centre équestre Khayl : chacun son caractère. Tu peux les essayer avant de les acheter.</p>` + CLUB_VENTE.map(carteCheval).join('');
  else if(marche === 'prestige') body = `<p style="grid-column:1/-1;margin:0">Des chevaux de très haut niveau, pour les grands concours. Ils sont chers : essaie-les d'abord !</p>` + PRESTIGE.map(h => carteCheval(DEF[h.id])).join('');
  else body = `<p style="grid-column:1/-1;margin:0">Adopte un poulain de 1 à 5 ans et éduque-le toi-même : le licol, marcher en main, donner les pieds, la longe, la selle… jusqu'au débourrage et aux concours. À partir de 3 ans tu peux déjà le monter, même s'il fait encore des bêtises (refus, ruades…) : les cours lui apprennent. Il grandit d'un an tous les ${AGE_JOURS} jours.</p>` +
    POULAINS.map(b => { const id = 'p_' + b.id, has = !!S.horses[id];
      return `<div class="horse"><img class="ph" src="${IMG}h-pou_${b.id}.webp" alt="" loading="lazy"><div><h3>${b.n}</h3><small><b>${b.race}</b> · 💬 ${b.car.join(' · ')}</small>${statBars(b.s)}<small>Ses qualités quand il sera grand et bien éduqué.</small>
        ${has ? `<button class="pill go" data-see="${id}">✔ ${esc(nomDe(id))} est à toi</button>` : `<div class="row" style="gap:6px;flex-wrap:wrap">${[1, 2, 3, 4, 5].map(a => `<button class="pill ${a === 1 ? 'sun' : ''}" data-adopte="${b.id}" data-age="${a}" ${S.coins < prixPoulain(b, a) ? 'disabled' : ''}>${a} an${a > 1 ? 's' : ''} · ${prixPoulain(b, a)} 🪙</button>`).join('')}</div>`}</div></div>`; }).join('');
  $('marketGrid').innerHTML = tabs + body;
}
function nouveauCheval(id, extra){ const first = Object.keys(S.owned).find(k => k.startsWith('licol:'));
  S.horses[id] = Object.assign(newHorse({ licol:first ? first.split(':')[1] : 'marine', filet:(Object.keys(S.owned).find(k => k.startsWith('filet:')) || 'filet:havane').split(':')[1], selle:(Object.keys(S.owned).find(k => k.startsWith('selle:')) || 'selle:havane').split(':')[1] }), { dirt:.3, faim:70, bj:aujourdhui() }, extra || {}); }
$('marketGrid').onclick = e => {
  const t = e.target.closest('[data-mk]'); if(t){ sfx('tap'); marche = t.dataset.mk; renderMarket(); return; }
  const b = e.target.closest('[data-buyh],[data-see],[data-fiche],[data-essai],[data-adopte]'); if(!b) return;
  if(b.dataset.see){ sfx('tap'); S.cur = b.dataset.see; save(); go('stable'); return; }
  if(b.dataset.fiche) return fiche(b.dataset.fiche);
  if(b.dataset.essai) return essai(b.dataset.essai);
  if(b.dataset.adopte){ const base = POULAINS.find(x => x.id === b.dataset.adopte), a = +b.dataset.age, prix = prixPoulain(base, a); if(S.coins < prix){ sfx('ko'); return; }
    modal(`<h2>Adopter ${base.n} ?</h2><img src="${IMG}h-${a < 3 ? 'pou' : 'jeu'}_${base.id}.webp" alt="" style="width:100%;border-radius:16px;background:linear-gradient(#e9f3ff,#f7ead2)"><p style="margin:0;text-align:center">${a} an${a > 1 ? 's' : ''} · ${prix} 🪙</p>
      <label style="font-weight:800">Son nom : <input id="pNom" maxlength="18" value="" placeholder="${base.n.replace('Poulain ', '')}" style="font:inherit;padding:10px;border-radius:12px;border:2px solid #d9c79e;width:100%;box-sizing:border-box"></label>
      <div class="row c"><button class="pill go" id="mYes">Oui, je l'adopte !</button><button class="pill" id="mNo">Pas maintenant</button></div>`);
    $('mNo').onclick = () => { sfx('tap'); closeModal(); };
    $('mYes').onclick = () => { const nom = ($('pNom').value || '').trim().slice(0, 18) || base.n.replace('Poulain ', '').replace(/^./, c => c.toUpperCase()); closeModal(); const id = 'p_' + base.id;
      S.horses[id] = Object.assign(newHorse({ licol:'marine' }), { dirt:.3, faim:70, bj:aujourdhui(), nom, poulain:{ base:base.id, age0:a, ne:Date.now(), seances:{}, jour:{} } });
      S.cur = id; coins(-prix); refreshDefs(); save(); sfx('hennit'); party(); toast(`Bienvenue ${nom} ! À l'écurie, touche-le puis 🍼 « Son éducation ».`, 4200); renderMarket(); };
    return; }
  const h = DEF[b.dataset.buyh]; if(S.coins < h.prix){ sfx('ko'); return; }
  modal(`<h2>Acheter ${h.n} ?</h2><img src="${photo(h.id)}" alt="" style="width:100%;border-radius:16px;background:linear-gradient(#e9f3ff,#f7ead2)"><p style="margin:0;text-align:center">${h.race} · ${h.prix.toLocaleString('fr-FR')} 🪙</p><div class="row c"><button class="pill go" id="mYes">Oui, bienvenue ${h.n} !</button><button class="pill" id="mNo">Pas maintenant</button></div>`);
  $('mNo').onclick = () => { sfx('tap'); closeModal(); };
  $('mYes').onclick = () => { closeModal(); nouveauCheval(h.id); S.cur = h.id; coins(-h.prix); sfx('hennit'); party(); toast(`${h.n} arrive dans ton écurie ! 🐴`); renderMarket(); };
};
// le connaître : son caractère, ce qu'il aime, ce qu'en dit le marchand
const AIME = ['les carottes', 'qu\'on lui gratte le garrot', 'galoper dans les grands prés', 'sauter des barres', 'les balades en forêt', 'la brosse douce', 'les pommes', 'qu\'on lui parle doucement', 'les bains au jet d\'eau'];
const AIMEPAS = ['la tondeuse', 'les sacs plastique qui volent', 'attendre longtemps', 'le vent fort', 'qu\'on le presse', 'les flaques d\'eau', 'les camions'];
function fiche(id){ const d = DEF[id], k = [...id].reduce((a, c) => a + c.charCodeAt(0), 0);
  modal(`<h2>${esc(d.n)}</h2><img src="${photo(id)}" alt="" style="width:100%;border-radius:16px;background:linear-gradient(#e9f3ff,#f7ead2)"><p style="margin:0"><b>${d.race}</b> · ${d.d}</p>
    ${d.car ? `<p style="margin:0">💬 <b>Caractère</b> : ${d.car.join(', ')}</p>` : ''}<p style="margin:0">💛 Il aime ${AIME[k % AIME.length]} et ${AIME[(k % AIME.length + 1 + (k >> 2) % (AIME.length - 1)) % AIME.length]}.</p><p style="margin:0">😬 Il n'aime pas ${AIMEPAS[k % AIMEPAS.length]}.</p>
    <p style="margin:0;color:var(--mist)">🧑‍🌾 Le marchand : « ${d.s[1] >= 5 ? 'Un vrai sauteur, il passe tout.' : d.s[2] >= 5 ? 'Les juges de dressage l\'adorent.' : d.s[0] >= 5 ? 'Une fusée au galop !' : d.s[3] >= 5 ? 'Il ne se fatigue jamais.' : 'Un cheval gentil et sûr, pour progresser.'} Essayez-le, vous verrez ! »</p>${statBars(d.s)}
    <div class="row c"><button class="pill" id="fEs">🏇 L'essayer</button><button class="pill go" id="mNo">Fermer</button></div>`);
  $('mNo').onclick = () => { sfx('tap'); closeModal(); }; $('fEs').onclick = () => { closeModal(); essai(id); }; }
// l'essayer : un petit parcours ou une petite reprise, sans rien gagner ni perdre
function essai(id){ const d = DEF[id];
  modal(`<h2>🏇 Essayer ${esc(d.n)}</h2><p style="margin:0;text-align:center">Le marchand le selle pour toi. Comment veux-tu l'essayer ?</p><div class="taches">
    <button data-ek="cso"><span>🚧</span><div>Un petit parcours<br><small style="color:var(--mist);font-weight:600">4 obstacles dans la grande carrière</small></div></button>
    <button data-ek="dressage"><span>🎩</span><div>Une petite reprise<br><small style="color:var(--mist);font-weight:600">pas, trot, galop, des cercles</small></div></button>
    <button data-ek="balade"><span>🌿</span><div>Une balade<br><small style="color:var(--mist);font-weight:600">dans la campagne, tranquillement</small></div></button></div><div class="row c"><button class="pill" id="mNo">Retour</button></div>`);
  $('mNo').onclick = () => { sfx('tap'); closeModal(); };
  $('mBox').querySelectorAll('[data-ek]').forEach(b => b.onclick = () => { closeModal(); sfx('tap'); const k = b.dataset.ek;
    const ep = k === 'cso' ? { id:'essai-cso', k:'cso', nb:4, h:.7, n:'Essai de ' + d.n, ic:'🏇', essai:id } : k === 'dressage' ? { id:'essai-dres', k:'dressage', moves:reprise(1, 'essai' + Date.now()).moves.slice(0, 7), n:'Essai de ' + d.n, ic:'🏇', essai:id } : { id:'essai-balade', k:'balade', nb:6, n:'Essai de ' + d.n, ic:'🏇', essai:id };
    startRide(ep); }); }
function essaiEnd(res){ const id = rideEp.essai, d = DEF[id], s = d.s;
  const avis = [s[0] >= 4 ? 'il a du moteur, ça galope !' : 'il est tranquille, facile à mener', s[1] >= 4 ? 'il saute avec plaisir' : 'il saute, mais sans plus', s[2] >= 4 ? 'il est très souple et attentif' : 'il faudra travailler le dressage'];
  modal(`<div class="medal">🏇</div><h2>Alors, ${esc(d.n)} ?</h2><img src="${photo(id)}" alt="" style="width:100%;border-radius:16px;background:linear-gradient(#e9f3ff,#f7ead2)"><p style="margin:0">Ce que tu as senti : ${avis.join(', ')}.</p>${res.kind === 'dressage' ? `<p style="margin:0">Ta petite reprise : ${Math.round(res.pct)} %.</p>` : res.kind === 'cso' ? `<p style="margin:0">Ton parcours : ${res.pen} point${res.pen > 1 ? 's' : ''} de pénalité.</p>` : ''}
    <div class="row c"><button class="pill sun" id="eAch" ${S.coins < d.prix || S.horses[id] ? 'disabled' : ''}>Je l'achète · ${d.prix.toLocaleString('fr-FR')} 🪙</button><button class="pill" id="eRe">🔁 Le réessayer</button><button class="pill go" id="mNo">Retour au marchand</button></div>`);
  $('mNo').onclick = () => { sfx('tap'); closeModal(); go('market'); }; $('eRe').onclick = () => { closeModal(); essai(id); };
  $('eAch').onclick = () => { if(S.coins < d.prix) return; closeModal(); nouveauCheval(id); S.cur = id; coins(-d.prix); sfx('hennit'); party(); toast(`${d.n} est à toi ! 🐴`); go('stable'); }; }

/* ---------- l'éducation du poulain ---------- */
function educMenu(id){ const h = S.horses[id], p = h && h.poulain; if(!p) return; refreshDefs(); const a = ageDe(p), prochain = Math.ceil((AGE_JOURS - (a % 1) * AGE_JOURS) * 10) / 10;
  modal(`<h2>🍼 L'éducation de ${esc(nomDe(id))}</h2><p style="margin:0;text-align:center">${Math.floor(a)} an${a >= 2 ? 's' : ''}${a < 25 ? ` · il aura ${Math.floor(a) + 1} ans dans ${prochain} jour${prochain > 1 ? 's' : ''}` : ''}. Une séance par étape et par jour.${a >= AGE_MONTE ? ' <b>Il a 3 ans ou plus : tu peux aussi le monter dans « Les cours ».</b>' : ''}</p>
    <div class="taches">${ETAPES.map(e => { const r = educPossible(p, e.id), n = (p.seances || {})[e.id] || 0, f = educFaite(p, e.id);
      return `<button data-et="${e.id}" class="${f ? 'on' : ''}" ${r && !f ? 'style="opacity:.6"' : ''}><span>${e.ic}</span><div>${e.n} <small style="color:var(--mist)">(${Math.min(n, e.fois)} / ${e.fois})</small><br><small style="color:var(--mist);font-weight:600">${f ? 'Appris ✔' : r ? r : e.d}</small></div></button>`; }).join('')}</div>
    <div class="row c"><button class="pill go" id="mNo">Fermer</button></div>`);
  $('mNo').onclick = () => { sfx('tap'); closeModal(); };
  $('mBox').querySelectorAll('[data-et]').forEach(b => b.onclick = () => { const e = ETAPE[b.dataset.et], r = educPossible(p, e.id); if(r){ sfx('ko'); toast(r, 3400); return; } closeModal(); educLance(id, e); }); }
function educFin(id, e){ const h = S.horses[id]; xpDe(id); const r = educSeance(h.poulain, e.id); if(!r.ok){ toast(r.raison); return; }
  if(e.ride) gagne(id, { xp:25, pts:e.ride === 'barres' ? [0, .1, 0, 0] : [0, 0, .1, 0] });
  h.moral = Math.min(100, h.moral + 6); h.t = Date.now();
  if(r.fini && e.id === 'selle') h.eq.selle = h.eq.selle || 'havane'; if(r.fini && e.id === 'couverture') h.eq.tapis = h.eq.tapis || 'marine'; if(r.fini && e.id === 'filet') h.eq.filet = h.eq.filet || 'havane';
  coins(10); refreshDefs(); save(); party(r.fini ? 30 : 10); sfx(r.fini ? 'bravo' : 'ok');
  toast(r.fini ? `${nomDe(id)} a appris : ${e.n.toLowerCase()} ! 🎉 + 10 pièces` : `Bonne séance ! Encore ${r.reste} séance${r.reste > 1 ? 's' : ''} (une par jour). + 10 pièces`, 4000);
  if(r.fini && e.id === 'pret') setTimeout(() => modal(`<div class="medal">🏅</div><h2>${esc(nomDe(id))} est prêt !</h2><p style="margin:0;text-align:center">Tu l'as éduqué depuis tout petit : il peut maintenant faire les cours, les balades et les concours.</p><div class="row c"><button class="pill go" id="mNo">Bravo moi !</button></div>`) || ($('mNo').onclick = () => closeModal()), 1500); }
async function educLance(id, e){ const nom = nomDe(id), A = ANCRES_ALL[id] || { w:760, h:640, a:{} };
  if(['licol', 'main', 'pieds', 'longe'].includes(e.id)){ const M = await import('./educ.js'); M.educ(e.id, { src:photo(id), A, nom, fond:IMG + 'fond-pansage.webp', licol:KIMG + 'o_licol.webp', sfx, toast, onFin:() => educFin(id, e) }); return; }
  if(['couverture', 'selle', 'filet'].includes(e.id)){ const { harnache } = await import('../khayl/harnache.js'); const need = e.id === 'couverture' ? ['couverture'] : e.id === 'selle' ? ['tapis', 'selle'] : ['filet'];
    const NOMS = { couverture:'Couverture', tapis:'Tapis', selle:'Selle', filet:'Filet' };
    harnache({ mode:e.id === 'couverture' ? 'couverture' : 'seller', src:photo(id), A, nom, need, offre:need.map(k => ({ id:k, n:NOMS[k], mien:true })), fond:IMG + 'fond-pansage.webp', img:k => KIMG + 'o_' + k + '.webp', couleur:'#1f3c88',
      desc:k => ({ couverture:'Tout doucement sur le dos : il découvre la couverture', tapis:'Le tapis d\'abord : il le sent, il s\'habitue', selle:'La selle par-dessus, puis on sangle un trou à la fois', filet:'Le mors dans la bouche, doucement : il apprend à le garder' }[k]),
      verifie:(pose, k) => pose.includes(k) ? 'Déjà posé ✓' : k === 'selle' && !pose.includes('tapis') ? 'D\'abord le tapis !' : null, sfx, toast, dit:() => {}, onDone:() => educFin(id, e), onClose:() => {} }); return; }
  // les étapes à cheval : en 3D
  S.cur = id; save(); const avec = { n:'Éducation de ' + nom, ic:e.ic, educ:{ id, etape:e.id }, moniteur:'hedi' };
  const ep = e.ride === 'pas' ? Object.assign(avec, { id:'educ-pas', k:'dressage', moves:reprise(1, 'pas' + Date.now()).moves.slice(0, 6).map(m => m.g ? Object.assign({}, m, { g:1, txt:m.txt.replace(/au (trot|galop)/g, 'au pas') }) : m) })
    : e.ride === 'allures' ? Object.assign(avec, { id:'educ-all', k:'dressage', moves:reprise(1, 'all' + Date.now()).moves })
    : Object.assign(avec, { id:'educ-barres', k:'cso', nb:e.id === 'pret' ? 6 : 3, h:e.id === 'pret' ? .6 : .35 });
  modal(`<div class="hamza"><img src="${KIMG}m_hedi.webp" alt="Hédi" style="border-radius:16px;object-fit:cover"><div class="bulle">${e.d} Je suis à côté de toi. ${e.ride === 'pas' ? 'Reste au pas tout le temps !' : ''}</div></div><div class="row c"><button class="pill go" id="mYes">En selle !</button><button class="pill" id="mNo">Plus tard</button></div>`);
  $('mNo').onclick = () => { sfx('tap'); closeModal(); }; $('mYes').onclick = () => { closeModal(); startRide(ep); }; }
function educEnd(res){ const { id, etape } = rideEp.educ, e = ETAPE[etape], ok = !res.elim && (res.kind !== 'dressage' || res.pct >= 45);
  go('stable'); setTimeout(() => { if(ok) educFin(id, e); else { sfx('ko'); toast(`Pas encore… ${nomDe(id)} a besoin d'une autre séance (reste bien sur la ligne et à la bonne allure).`, 4000); } }, 900); }
// renommer
function renomme(id){ modal(`<h2>✏️ Renommer ${esc(nomDe(id))}</h2><input id="rnNom" maxlength="18" value="${esc(S.horses[id].nom || '')}" placeholder="${esc((DEF0[id] || DEF[id]).n)}" style="font:inherit;font-size:20px;padding:12px;border-radius:12px;border:2px solid #d9c79e">
  <p style="margin:0;color:var(--mist)">Laisse vide pour garder son nom d'origine.</p><div class="row c"><button class="pill go" id="mYes">C'est son nom !</button><button class="pill" id="mNo">Annuler</button></div>`);
  $('mNo').onclick = () => { sfx('tap'); closeModal(); }; $('mYes').onclick = () => { const v = ($('rnNom').value || '').trim().slice(0, 18); if(v) S.horses[id].nom = v; else delete S.horses[id].nom; S.horses[id].t = Date.now(); refreshDefs(); save(); closeModal(); sfx('ok'); toast(`Il s'appelle maintenant ${nomDe(id)} 💛`); if(cur === 'stable') stableUI(); }; }

/* ---------- 22/12 : la coiffure, le nœud papillon, la couverture (dessinés sur la photo : habille.js) ---------- */
let HAB = null; import('./habille.js').then(M => { HAB = M; }).catch(() => {});
PO.deco = (ctx, P, it, A) => { if(!HAB) return; const h = S.horses[it.def.id]; if(!h) return; const c = COAT[DEF[it.def.id].robe] || {};
  HAB.dessine(ctx, P, A, { crin:c.m || '#3a2a1e', coif:h.coif, noeud:h.eq.noeud ? hexOf(h.eq.noeud) : null, noeudP:String(h.eq.noeud || '').includes('~p'), couv:h.eq.couverture ? hexOf(h.eq.couverture) : null, couvFin:String(h.eq.couverture || '').split('~')[1], bonnet:h.eq.bonnet ? hexOf(h.eq.bonnet) : null }); };
PO.porte = () => IMG + 'porte-bois.webp';
function coiffure(id){ const h = S.horses[id]; h.coif = h.coif || {}; const NOEUDS = COULEURS.map(c => c[0]);
  const draw = () => modal(`<h2>💇 La coiffure de ${esc(nomDe(id))}</h2>
    <h3 style="margin:0">La crinière</h3><div class="row" style="gap:6px;flex-wrap:wrap">${HAB.COIFFURES.criniere.map(([k, n]) => `<button class="chip ${(h.coif.criniere || 'libre') === k ? 'on' : ''}" data-cr="${k}">${n}</button>`).join('')}</div>
    <h3 style="margin:0">La queue</h3><div class="row" style="gap:6px;flex-wrap:wrap">${HAB.COIFFURES.queue.map(([k, n]) => `<button class="chip ${(h.coif.queue || 'libre') === k ? 'on' : ''}" data-qu="${k}">${n}</button>`).join('')}</div>
    <h3 style="margin:0">🎀 Le nœud papillon (pour les concours)</h3><div class="row" style="gap:6px;flex-wrap:wrap"><button class="dot ${!h.eq.noeud ? 'on' : ''}" data-nd="" aria-label="Sans">✖</button>${NOEUDS.map(c => ['', '~p'].map(f => `<button class="dot ${h.eq.noeud === c + f ? 'on' : ''} ${f ? 'fp' : ''}" data-nd="${c + f}" style="background-color:${HEX[c]}" aria-label="${c}${f ? ' pailleté' : ''}"></button>`).join('')).join('')}</div>
    <p style="margin:0;color:var(--mist);font-size:15px">Les pastilles qui brillent sont pailletées. Le nœud se voit sur la nuque et sur la queue, à l'écurie et en concours.</p>
    <div class="row c"><button class="pill go" id="mNo">C'est beau !</button></div>`);
  draw();
  $('mBox').onclick = e => { const b = e.target.closest('[data-cr],[data-qu],[data-nd]'); if(b){ sfx('brosse'); if(b.dataset.cr) h.coif.criniere = b.dataset.cr; if(b.dataset.qu) h.coif.queue = b.dataset.qu; if(b.dataset.nd != null) h.eq.noeud = b.dataset.nd || null; h.t = Date.now(); save(); draw(); return; }
    if(e.target.id === 'mNo'){ sfx('ok'); closeModal(); $('mBox').onclick = null; if(h.coif.criniere && h.coif.criniere !== 'libre') toast('Superbe ! Les tresses tiennent jusqu\'au concours 🎀'); } }; }
function couvertureMenu(id){ const h = S.horses[id], mes = Object.keys(S.owned).filter(k => k.startsWith('couverture:')).map(k => k.slice(11));
  if(!mes.length){ modal(`<h2>🧥 Pas encore de couverture</h2><p style="margin:0;text-align:center">Elles sont à la sellerie, rayon « 🧥 Couverture » (unies, pailletées ou douces).</p><div class="row c"><button class="pill sun" id="mYes">🛒 La sellerie</button><button class="pill" id="mNo">Plus tard</button></div>`);
    $('mNo').onclick = () => { sfx('tap'); closeModal(); }; $('mYes').onclick = () => { closeModal(); rayon = 'couverture'; go('shop'); }; return; }
  modal(`<h2>🧥 La couverture de ${esc(nomDe(id))}</h2><p style="margin:0;text-align:center">${meteo().froid ? 'Il fait froid aujourd\'hui : au pré, une couverture, c\'est mieux !' : 'Il ne fait pas très froid : il peut s\'en passer.'}</p>
    <div class="row c" style="flex-wrap:wrap;gap:8px"><button class="dot ${!h.eq.couverture ? 'on' : ''}" data-cv="" aria-label="Sans">✖</button>${mes.map(c => `<button class="dot ${h.eq.couverture === c ? 'on' : ''} ${c.includes('~') ? 'f' + c.split('~')[1] : ''}" data-cv="${c}" style="background-color:${hexOf(c)}" aria-label="${c}"></button>`).join('')}</div><div class="row c"><button class="pill go" id="mNo">C'est bon</button></div>`);
  $('mNo').onclick = () => { sfx('tap'); closeModal(); };
  $('mBox').querySelectorAll('[data-cv]').forEach(b => b.onclick = () => { h.eq.couverture = b.dataset.cv || null; h.t = Date.now(); save(); sfx('ok'); closeModal(); toast(h.eq.couverture ? 'Couverture mise : il est bien au chaud 🧥' : 'Couverture enlevée'); }); }
// une photo du cheval habillé (pour les prés) : la photo + la couverture et la coiffure
const PHOTO_HAB = {};
function photoHabillee(id){ const h = S.horses[id]; if(!HAB || !h || (!h.eq.couverture && !h.coif && !h.eq.noeud && !h.eq.bonnet)) return photo(id);
  const k = id + JSON.stringify([h.eq.couverture, h.coif, h.eq.noeud, h.eq.bonnet]); if(PHOTO_HAB[k]) return PHOTO_HAB[k];
  const A = ANCRES_ALL[id] || PO.ancres[id]; if(!A) return photo(id);
  const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = A.w; c.height = A.h; const g = c.getContext('2d'); g.drawImage(im, 0, 0, A.w, A.h); PO.deco(g, { x:0, y:0, w:A.w, h:A.h }, { def:DEF[id] }, A);
    PHOTO_HAB[k] = c.toDataURL('image/webp', .85); if(cur === 'pres') renderPres(); }; im.src = photo(id); PHOTO_HAB[k] = photo(id); return photo(id); }

/* ---------- 22/12 : la météo du jour (on est en hiver : neige, pluie, brouillard, nuages…) ---------- */
const METEOS = { soleil:{ ic:'☀️', n:'Grand soleil' }, nuages:{ ic:'⛅', n:'Nuageux' }, gris:{ ic:'☁️', n:'Ciel tout gris' }, pluie:{ ic:'🌧️', n:'Il pleut' }, brouillard:{ ic:'🌫️', n:'Brouillard' }, neige:{ ic:'❄️', n:'Il neige !' }, vent:{ ic:'💨', n:'Du vent' } };
function meteo(t = Date.now()){ const d = new Date(t), m = d.getMonth(), hiver = [11, 0, 1].includes(m), ete = [5, 6, 7].includes(m), cle = d.getFullYear() * 10000 + (m + 1) * 100 + d.getDate() + Math.floor(d.getHours() / 6) * .25;
  let x = Math.sin(cle * 12.9898) * 43758.5453; x -= Math.floor(x);
  const T = hiver ? [['neige', .22], ['pluie', .2], ['brouillard', .14], ['gris', .16], ['nuages', .16], ['vent', .06], ['soleil', .06]] : ete ? [['soleil', .6], ['nuages', .25], ['vent', .1], ['pluie', .05]] : [['soleil', .3], ['nuages', .25], ['pluie', .2], ['gris', .1], ['brouillard', .08], ['vent', .07]];
  let a = 0, k = T[T.length - 1][0]; for(const [n, p] of T){ a += p; if(x < a){ k = n; break; } }
  return Object.assign({ k, froid:hiver || k === 'neige' || k === 'pluie' }, METEOS[k]); }

/* ---------- 22/12 : le très haut niveau : invitations, tests, camion ; les balades libres ; les portes ouvertes ---------- */
const qualifiee = ep => !ep.haut || (S.qualif && S.qualif[ep.id]);
const STATS_N = ['vitesse', 'saut', 'dressage', 'endurance'];
function niveauCheval(ep, id = S.cur){ if(!ep.req) return null; const d = DEF[id]; return d.s[ep.req[0]] >= ep.req[1] ? null : `${d.n} n'a pas encore le niveau : il faut un cheval avec ${STATS_N[ep.req[0]]} ${ep.req[1]} ou plus (regarde au marchand, rayon 💎 Grand prix).`; }
// l'organisateur te contacte quand tu gagnes à haut niveau
function contact(ep, rank){ if(rank > 0) return; const suite = EPREUVES.find(e => e.need === ep.id && e.haut); if(!suite || qualifiee(suite)) return;
  S.invits = S.invits || {}; if(S.invits[suite.id]) return; S.invits[suite.id] = { de:['M. Ben Ammar, président du jury', 'Mme Gharbi, organisatrice', 'Le comité du concours'][Math.floor(Math.random() * 3)], t:Date.now() }; save();
  setTimeout(() => { modal(`<div class="medal">📞</div><h2>On t'appelle !</h2><p style="margin:0;text-align:center"><b>${S.invits[suite.id].de}</b> : « Bravo pour ta victoire ! Nous serions très heureux de vous accueillir au <b>${esc(suite.n)}</b>, à ${esc(suite.loin)}. »</p><div class="row c"><button class="pill go" id="mYes">J'accepte l'invitation !</button><button class="pill" id="mNo">Plus tard</button></div>`);
    $('mNo').onclick = () => { sfx('tap'); closeModal(); }; $('mYes').onclick = () => { S.qualif = S.qualif || {}; S.qualif[suite.id] = 1; delete S.invits[suite.id]; save(); closeModal(); sfx('bravo'); party(); toast(`Tu es inscrite au ${suite.n} !`); }; }, 2600); }
function qualifMenu(ep){ const inv = S.invits && S.invits[ep.id];
  modal(`<h2>${ep.ic} ${esc(ep.n)}</h2><p style="margin:0;text-align:center">${esc(ep.d)}</p><p style="margin:0">À ce niveau, on ne s'inscrit pas comme ça : il faut <b>être invitée</b> (gagne l'épreuve d'avant, l'organisateur t'appellera) ou <b>réussir un test</b> devant le jury.</p>
    ${inv ? `<p style="margin:0">📬 <b>${esc(inv.de)}</b> t'a invitée !</p>` : ''}
    <div class="row c">${inv ? '<button class="pill go" id="qInv">✔ Accepter l\'invitation</button>' : ''}<button class="pill sun" id="qTest" ${S.coins < 50 ? 'disabled' : ''}>📞 Demander un test · 50 🪙</button><button class="pill" id="mNo">Retour</button></div>`);
  $('mNo').onclick = () => { sfx('tap'); closeModal(); };
  if($('qInv')) $('qInv').onclick = () => { S.qualif = S.qualif || {}; S.qualif[ep.id] = 1; delete S.invits[ep.id]; save(); closeModal(); sfx('bravo'); renderConcours(); };
  $('qTest').onclick = () => { const r = niveauCheval(ep); if(r){ sfx('ko'); toast(r, 4200); return; } closeModal(); coins(-50);
    const t = Object.assign({}, ep, { id:ep.id, test:true, n:'Test · ' + ep.n, nb:ep.nb ? Math.ceil(ep.nb * .6) : ep.nb, tours:ep.tours ? 1 : ep.tours });
    modal(`<h2>📞 Le test</h2><p style="margin:0;text-align:center">Le jury t'attend pour une épreuve plus courte. Il faut finir dans les deux premiers (ou 65 % en dressage) pour être acceptée.</p><div class="row c"><button class="pill go" id="mYes">C'est parti</button></div>`);
    $('mYes').onclick = () => { closeModal(); transport(t, () => prepare(t)); }; }; }
function testEnd(res){ const ep = rideEp, ok = !res.elim && (res.kind === 'dressage' ? res.pct >= 65 : res.rank <= 1);
  if(ok){ S.qualif = S.qualif || {}; S.qualif[ep.id] = 1; save(); party(); }
  modal(`<div class="medal">${ok ? '🎫' : '🙂'}</div><h2>${ok ? 'Test réussi !' : 'Pas cette fois…'}</h2><p style="margin:0;text-align:center">${ok ? `Le jury t'accepte au <b>${esc(EPREUVES.find(e => e.id === ep.id).n)}</b>. Tu peux t'y inscrire quand tu veux.` : 'Le jury te conseille de t\'entraîner encore un peu. Tu pourras redemander un test.'}</p><div class="row c"><button class="pill go" id="mNo">${ok ? '🏆 Aux concours' : 'D\'accord'}</button></div>`);
  $('mNo').onclick = () => { sfx('tap'); closeModal(); go('concours'); }; }
// le camion : on choisit le cheval qu'on montera, on le charge, on roule jusqu'au concours
function transport(ep, suite){ if(!ep.loin){ suite(); return; } const ids = ownedIds().filter(id => !S.horses[id].poulain || pretConcours(S.horses[id].poulain));
  const draw = () => modal(`<h2>🚛 Le départ pour ${esc(ep.loin)}</h2><p style="margin:0;text-align:center">Quel cheval emmènes-tu ?</p>
    <div class="row c" style="flex-wrap:wrap;gap:6px">${ids.map(id => `<button class="chip ${id === S.cur ? 'on' : ''}" data-vh="${id}">${esc(nomDe(id))}</button>`).join('')}</div>
    <div class="van"><img class="vc" src="${IMG}van.webp" alt="Le camion"><img class="vh" id="vH" src="${photo(S.cur)}" alt=""></div>
    <div class="zbar" style="width:100%;flex:none;height:14px"><i id="vP"></i></div><p id="vT" style="margin:0;text-align:center;font-weight:800">Touche « Charger » : ${esc(nomDe(S.cur))} monte dans le camion par la rampe.</p>
    <div class="row c"><button class="pill go" id="vGo">🐴 Charger ${esc(nomDe(S.cur))}</button><button class="pill" id="mNo">Annuler</button></div>`);
  draw();
  $('mBox').onclick = e => { const b = e.target.closest('[data-vh]'); if(b){ const r = niveauCheval(ep, b.dataset.vh); if(r && !ep.test){ sfx('ko'); toast(r, 3800); return; } sfx('tap'); S.cur = b.dataset.vh; save(); draw(); return; }
    if(e.target.id === 'mNo'){ sfx('tap'); $('mBox').onclick = null; closeModal(); return; }
    if(e.target.id === 'vGo'){ const bt = e.target; bt.disabled = true; sfx('hennit'); $('vH').classList.add('monte'); $('vT').textContent = `${nomDe(S.cur)} monte dans le camion… On ferme la rampe, on attache la longe.`;
      setTimeout(() => { $('vT').textContent = `En route vers ${ep.loin} ! 🛣️`; sfx('sabot1'); let p = 0; const iv = setInterval(() => { p += 4; const i = $('vP'); if(i) i.style.width = p + '%';
        if(p >= 100){ clearInterval(iv); $('vT').textContent = `Arrivée à ${ep.loin} ! On décharge ${nomDe(S.cur)}, il regarde partout 👀`; sfx('ok'); setTimeout(() => { $('mBox').onclick = null; closeModal(); suite(); }, 1400); } }, 90); }, 1500); } }; }

/* ---------- les balades libres (cours) ---------- */
const LIEUX = [['foret', '🌲', 'La forêt d\'Aïn Draham', 'Des chênes-lièges et des pins, un chemin sous les arbres'], ['montagne', '⛰️', 'Les montagnes de Kroumirie', 'De grandes collines vertes et des rochers'], ['desert', '🏜️', 'Les dunes de Douz', 'Le Sahara, le sable doré à perte de vue'], ['oasis', '🌴', 'L\'oasis de Tozeur', 'Un lac bleu entouré de palmiers'], ['fleurs', '🌺', 'Les champs du Cap Bon', 'Des coquelicots et des fleurs jaunes, des oliviers'], ['plage', '🏖️', 'La plage d\'Hammamet', 'Le long de la mer, sur le sable']];
function choixLieu(base){ modal(`<h2>🌿 Où vas-tu te balader ?</h2><p style="margin:0;text-align:center">Pas de balise : tu vas où tu veux. Touche ✖ en haut pour rentrer.</p><div class="taches">${LIEUX.map(([k, ic, n, d]) => `<button data-li="${k}"><span>${ic}</span><div>${n}<br><small style="color:var(--mist);font-weight:600">${d}</small></div></button>`).join('')}</div><div class="row c"><button class="pill" id="mNo">Retour</button></div>`);
  $('mNo').onclick = () => { sfx('tap'); closeModal(); };
  $('mBox').querySelectorAll('[data-li]').forEach(b => b.onclick = () => { closeModal(); const L = LIEUX.find(x => x[0] === b.dataset.li); prepare(Object.assign({}, base, { id:'libre-' + L[0], k:'libre', env:L[0], n:'Balade · ' + L[2], ic:L[1] })); }); }

/* ---------- la journée portes ouvertes : inviter Salma et Amine (en ligne), monter et se balader ensemble ---------- */
const PO_EPS = [{ id:'po-foret', k:'libre', env:'foret', n:'Balade ensemble en forêt', ic:'🌲', d:'Tout le monde se promène librement dans la forêt d\'Aïn Draham' }, { id:'po-plage', k:'libre', env:'plage', n:'Balade ensemble à la plage', ic:'🏖️', d:'Au bord de la mer, chacun son cheval' }, { id:'po-oasis', k:'libre', env:'oasis', n:'Balade ensemble à l\'oasis', ic:'🌴', d:'Autour du lac, sous les palmiers' }, { id:'po-fleurs', k:'libre', env:'fleurs', n:'Balade dans les champs de fleurs', ic:'🌺', d:'Les coquelicots du Cap Bon' }];
async function portesOuvertes(){ go('duel'); const d = duelObj(); if(!d.room){ await d.cree(); }
  const qui = COPAINS.map(c => c.n).filter(n => n.toLowerCase() !== (player || '').toLowerCase());
  modal(`<h2>🎉 Journée portes ouvertes</h2><p style="margin:0;text-align:center">Qui invites-tu aux Écuries ? Ils recevront un message sur leur tablette, et quand ils ouvriront les Écuries ils pourront rejoindre ta journée avec le code <b>${d.code || '…'}</b>.</p>
    <div class="row c">${qui.map(n => `<button class="chip on" data-pq="${n}">✔ ${n}</button>`).join('')}</div><p style="margin:0;color:var(--mist);font-size:15px">Ensuite, choisis ce que vous faites : une balade ensemble (forêt, plage, oasis, fleurs) ou un concours entre vous. Chacun monte son cheval.</p>
    <div class="row c"><button class="pill go" id="mYes">✉️ Envoyer les invitations</button><button class="pill" id="mNo">Pas maintenant</button></div>`);
  const choix = new Set(qui); $('mBox').querySelectorAll('[data-pq]').forEach(b => b.onclick = () => { const n = b.dataset.pq; choix.has(n) ? choix.delete(n) : choix.add(n); b.classList.toggle('on'); b.textContent = (choix.has(n) ? '✔ ' : '') + n; });
  $('mNo').onclick = () => { sfx('tap'); closeModal(); };
  $('mYes').onclick = async () => { closeModal(); let ok = 0;
    for(const n of choix){ try{ const f = new FormData(); f.append('action', 'ecrit'); f.append('de', player || ''); f.append('a', n); f.append('texte', `🎉 ${player} t'invite à sa journée portes ouvertes aux Écuries ! Ouvre « Les Écuries » puis « Concours entre nous » et entre le code ${d.code} : on monte et on se balade ensemble 🐴`);
      const r = await fetch('/api/houma.php', { method:'POST', body:f, credentials:'same-origin' }); const j = await r.json().catch(() => ({})); if(r.ok && j.id) ok++; }catch(e){} }
    sfx('cloche'); toast(ok ? `Invitations envoyées à ${[...choix].join(' et ')} ✉️ Code : ${d.code}` : `Donne-leur le code ${d.code} : ils l'entrent dans « Concours entre nous ».`, 5000); d.rend(); }; }

/* =====================================================================
   CONCOURS ENTRE NOUS (21/11, demandé par Essil) : en ligne, voir duel.js
   ===================================================================== */
let duel = null;
const duelObj = () => duel || (duel = new Duel({ joueur:() => player, avatar:n => new URL(avatarOf(n), location.href).pathname, ecran:() => cur, go, toast, sfx, coins, party, EPREUVES:[...PO_EPS, ...EPREUVES],
  chevalDef:() => { const d = DEF[S.cur]; return d ? { id:d.id, n:d.n, race:d.race, robe:d.robe, t:d.t } : null; },
  cheval:() => DEF[S.cur] ? DEF[S.cur].n : '', fermeModal:closeModal,
  peutMonter:() => { const h = S.horses[S.cur]; if(!h.eq.filet || !h.eq.selle){ toast('Il faut un filet et une selle pour monter !'); return false; } if(h.faim < 15){ toast(`${DEF[S.cur].n} a trop faim : va le nourrir à l'écurie.`); return false; } return true; },
  depart:ep => { closeModal(); if(S.horses[S.cur].pre) S.horses[S.cur].pre = null; if(ep.k === 'libre' && duel && duel.room){ const i = duel.room.joueurs.findIndex(j => j.client === duel.client); ep = Object.assign({}, ep, { dx:(i % 2 ? 1 : -1) * Math.ceil(i / 2) * 3.2 }); } toast(`${ep.ic} ${ep.n} : tout le monde part en même temps !`, 3000); startRide(ep); } }));

/* =====================================================================
   NAVIGATION
   ===================================================================== */
let cur = 'home';
function go(name){
  if(world && name !== 'stable' && name !== 'ride'){ world.stop(); document.body.classList.remove('g3'); } if(name !== 'ride'){ sL = sR = false; }
  if(name !== 'stable'){ if(ph) ph.stop(); document.body.classList.remove('ph'); equip3D = false; } if(name === 'ride') document.body.classList.remove('ph');
  cur = name; document.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.id === name)); coins(0);
  if(name === 'hub'){ decay(); const n = ownedIds().length, dirty = ownedIds().filter(id => S.horses[id].dirt > .5 || S.horses[id].faim < 40).length; $('hubStable').textContent = `${n} cheva${n > 1 ? 'ux' : 'l'} · ${dirty ? dirty + ' à soigner' : 'tous en pleine forme'}`; $('hubMarket').textContent = `${CHEVAUX.length + CLUB_VENTE.length + PRESTIGE.length - n} chevaux et ${POULAINS.length} poulains à adopter`; $('hubStars').textContent = COURS.map(c => starTxt(starsOf(S.ecole[c.id] || 0))).join('  '); const ng = GALOPS.filter(g => galopOk(g.n)).length; $('hubGalops').textContent = ng ? `Tu as ${ng === 1 ? 'le galop 1' : 'les galops 1 à ' + ng}${ng < 7 ? ' · prochain : galop ' + (ng + 1) : ' : tous !'}` : 'Passe tes examens, du galop 1 au galop 7'; }
  if(name === 'hub'){ echeances(); hubPlus(); } if(name === 'cours') renderCours(); if(name === 'personnel') renderPersonnel(); if(name === 'proprios') renderProprios(); if(name === 'carriere') renderCarriere();
  if(name === 'galops') renderGalops(); if(name === 'lecon' && !(cours && cours.galop)) $('lecon').querySelector('[data-go]').dataset.go = 'ecole';
  if(name === 'pres') renderPres(); if(name === 'duel'){ duelObj().ouvre(); } else if(duel && !duel.actif && duel.status === 'salon' && name !== 'ride' && name !== 'concours') duel.status = 'menu';
  if(name === 'ecole') renderEcole(); if(name === 'shop') renderShop(); if(name === 'market') renderMarket(); if(name === 'concours') renderConcours(); if(name === 'stable') openStable();
}
document.addEventListener('click', e => { const s = e.target.closest('[data-snd]'); if(s){ setSnd(!sndOn); sfx('tap'); return; } const b = e.target.closest('[data-go]'); if(b){ audio(); sfx('tap'); go(b.dataset.go); } });
$('who1').onclick = async () => { sfx('tap'); await choose(); };
$('tPO').onclick = () => { sfx('tap'); portesOuvertes(); };
$('play').onclick = async () => { audio(); sfx('hennit'); if(!player && !(await choose())) return; go('hub'); };
$('modal').addEventListener('click', e => { if(e.target.id === 'modal' && $('mNo')) $('mNo').click(); });
addEventListener('pagehide', () => { if(S) save(); });
setSnd(sndOn);
(async () => { const p = window.Famille && Famille.player(); if(p) await setPlayer(p); else { player = null; $('who1').innerHTML = 'Qui joue ?'; } window.__ecu = { get S(){ return S; }, get dobj(){ return duelObj(); }, transport, qualifMenu, choixLieu, portesOuvertes, startRide, rideEnd, get rideEp(){ return rideEp; }, openCare, DEF, refreshDefs, educMenu, educLance, essai, renomme, echeances, demandeAide, faitTache, offres, seller, prepare, get world(){ return world; }, get duel(){ return duel; }, go, coins, save }; })();
