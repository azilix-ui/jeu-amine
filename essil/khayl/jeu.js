/* Khayl (خيل) — le centre équestre d'Essil (04/12, demandé par Essil et le papa).
   La carte du centre, l'affiche du jour (2 cours, un moniteur, une discipline, le cheval à monter ; elle change à 23 h 56),
   les 5 écuries (80 chevaux en photo, box libres chez les propriétaires), la sellerie, les paddocks et les prés,
   la préparation (licol et longe, pansage, seller, tenue), le cours en 3D (le moteur des Écuries : balade, saut, dressage, cross),
   les friandises, le Souk du Cavalier (boutique) et le sac d'équitation.
   Photos ComfyUI (docs/khayl/build_images.py), bruitages ElevenLabs (khayl/son.php). Règles : regles.js. */
import * as K from './regles.js';
import { ANCRES_K } from './ancres.js';
import { ORDRE, BROSSES, OUTILS } from '../ecuries/data.js';
import { ANCRES } from '../ecuries/ancres.js';
import { zoomPansage } from './zoom.js';
import { harnache } from './harnache.js';
import { travail } from './benevolat.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' })[c]);
const store = { get(k, d){ try{ const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); }catch(e){ return d; } }, set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} } };
const IMG = 'khayl/img/';
const hsrc = id => K.ANCIENS.has(id) ? 'ecuries/img/h-' + id + '.webp' : IMG + 'h-' + id + '.webp';
const msrc = id => IMG + 'm_' + id + '.webp', osrc = id => IMG + 'o_' + id + '.webp';
const MON = Object.fromEntries(K.MONITEURS.map(m => [m.id, m]));
const H = K.PAR_ID, EC = id => K.ECURIES[id - 1];
const OUT = {}; [...OUTILS, ...BROSSES].forEach(o => { OUT[o.id] = Object.assign({}, OUT[o.id] || {}, Object.fromEntries(Object.entries(o).filter(([, v]) => v != null))); });

/* ---------- le joueur et sa sauvegarde ---------- */
let player = null, S = null;
const key = () => 'khayl:' + player;
const garcon = () => /^(amine|anis|nour|far[eè]s)$/i.test(player || '');   // 10/12 : Amine aussi a son Khayl (« prêt », « inscrit »)
const e_ = (m, f) => garcon() ? m : f;
const fresh = () => ({ pieces:80, sac:{}, fait:{}, reussis:0, friand:{ cle:'', par:{} }, prep:null, coeurs:{}, n:0, t:0,
  dresOK:[], lecChoix:null, sauts:0, benev:{ cle:'', fait:{} }, conc:{}, flots:{ or:0, argent:0, bronze:0 }, libre:'' });   // 06/12 : leçons de dressage, bénévolat, concours
function save(){ S.t = Date.now(); store.set(key(), S); }
const tracked = new Set();
async function setPlayer(name){
  player = name; S = Object.assign(fresh(), store.get(key(), null) || {});
  if(window.Famille){ if(!tracked.has(name)){ tracked.add(name); Famille.track('khayl', name, [key()]); }
    try{ const r = await Famille.load('khayl', name), d = r && r[key()]; if(d && (d.t || 0) > (S.t || 0)){ S = Object.assign(fresh(), d); store.set(key(), S); } }catch(e){} }
  renderWho(); pieces(0);
}
const KIDS = ['essil', 'salma', 'amine', 'anis', 'imen'];
const avatarOf = n => { const k = n.toLowerCase(); if(KIDS.includes(k)) return `../jeux/avatars/${k}.webp`; const h = window.Famille && Famille.head && Famille.head(n); return h ? '../jeux/' + h.img : '../jeux/avatars/mascotte-nour.webp'; };
function renderWho(){ ['who1', 'who2'].forEach(i => { const b = $(i); if(b) b.innerHTML = player ? `<img src="${avatarOf(player)}" alt="">${esc(player)}` : 'Qui joue ?'; }); }
async function choose(){ const n = await Famille.choosePlayer({ title:'Qui monte à cheval ?', cancel:!!player, extra:[{ name:'Anis', color:'#0f766e', emoji:'🧔' }, { name:'Imen', color:'#b4235a', emoji:'👩' }], avatar:k => `<img src="../jeux/avatars/${k.name.toLowerCase()}.webp" alt="" onerror="this.replaceWith(document.createTextNode('${k.emoji}'))">` }); if(n) await setPlayer(n); return n; }

/* ---------- sons : bruitages ElevenLabs (khayl/son.php), bips de secours ---------- */
let AC = null, sndOn = store.get('khayl-son', true); const BUF = {}, SONS = ['amb1', 'hennit1', 'sabots1', 'croque1', 'seller1', 'boutique1', 'bravo1'];
function audio(){ if(!AC){ try{ AC = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){} } if(AC && AC.state === 'suspended') AC.resume(); return AC; }
function charge(){ if(!audio()) return; SONS.forEach(n => { if(BUF[n] !== undefined) return; BUF[n] = null; fetch('khayl/son.php?n=' + n).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => AC.decodeAudioData(b)).then(d => { BUF[n] = d; if(n === 'amb1' && ambOn) ambiance(true); }).catch(() => {}); }); }
function joue(n, vol = .8){ if(!sndOn || !audio() || !BUF[n]) return false; const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = BUF[n]; g.gain.value = vol; s.connect(g); g.connect(AC.destination); s.start(); return true; }
let amb = null, ambOn = false;
function ambiance(on){ ambOn = on; if(amb){ try{ amb.stop(); }catch(e){} amb = null; } if(!on || !sndOn || !audio() || !BUF.amb1) return; const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = BUF.amb1; s.loop = true; g.gain.value = .25; s.connect(g); g.connect(AC.destination); s.start(); amb = s; }
function tone(f, d = .15, type = 'sine', vol = .15, slide = 0, when = 0){ if(!sndOn || !audio()) return; const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f * slide), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + .03); }
let brushT = 0;
const SFX = { tap(){ tone(620, .06, 'triangle', .09); }, ok(){ tone(660, .12, 'triangle', .14); tone(990, .2, 'triangle', .12, 1, .09); }, ko(){ tone(200, .22, 'sawtooth', .07, .7); },
  coin(){ tone(1320, .08, 'square', .06); tone(1760, .16, 'square', .06, 1, .07); }, brosse(){ const n = performance.now(); if(n - brushT < 110) return; brushT = n; tone(2600 + Math.random() * 600, .05, 'triangle', .03); },
  croque(){ joue('croque1') || [0, .15, .3].forEach(w => tone(300, .07, 'square', .05, .6, w)); }, hennit(){ joue('hennit1') || tone(900, .8, 'sawtooth', .05, .45); }, seller(){ joue('seller1', .9) || tone(300, .2, 'triangle', .1); },
  saut(){ tone(300, .25, 'sine', .1, 2.2); }, barre(){ tone(520, .08, 'square', .1); tone(390, .1, 'square', .1, 1, .09); }, refus(){ tone(240, .3, 'sawtooth', .09, .6); }, plouf(){ tone(180, .3, 'sine', .1, .5); },
  cloche(){ tone(1568, .5, 'sine', .16); tone(2093, .5, 'sine', .08); }, bravo(){ joue('bravo1') || [523, 659, 784, 1047].forEach((f, i) => tone(f, .4, 'triangle', .14, 1, i * .12)); }, fin(){ tone(392, .3, 'triangle', .12); tone(330, .4, 'triangle', .12, 1, .25); },
  sabots(){ joue('sabots1', .7); }, porte(){ joue('boutique1') || tone(1200, .3, 'sine', .1); }, sabot1(){}, sabot2(){}, sabot3(){}, pose(){ tone(180, .1, 'sine', .1); }, cabre(){ joue('hennit1') || tone(900, .8, 'sawtooth', .05, .45); } };
const sfx = n => { try{ SFX[n] && SFX[n](); }catch(e){} };
function setSnd(on){ sndOn = on; store.set('khayl-son', on); document.querySelectorAll('[data-snd]').forEach(b => b.textContent = on ? '🔊' : '🔇'); if(!on) ambiance(false); else ambiance(true); }
document.querySelectorAll('[data-snd]').forEach(b => { b.textContent = sndOn ? '🔊' : '🔇'; b.onclick = () => { audio(); charge(); setSnd(!sndOn); }; });
// la voix du moniteur : la couche commune du site la fait dire par ElevenLabs (Céline)
function dit(t){ try{ speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; speechSynthesis.speak(u); }catch(e){} }

/* ---------- petites choses communes ---------- */
let toastT = null; function toast(m, ms = 2800){ const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
function pieces(n){ if(n){ S.pieces = Math.max(0, S.pieces + n); save(); if(n > 0) sfx('coin'); } document.querySelectorAll('[data-coins]').forEach(e => { e.textContent = '🪙 ' + (S ? S.pieces : 0); if(n){ e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); } }); }
function party(n = 40){ const P = $('party'), E = ['🏵️', '✨', '🥕', '⭐', '🍎', '🐴']; for(let i = 0; i < n; i++){ const s = document.createElement('i'); s.textContent = E[i % E.length]; s.style.left = Math.random() * 100 + 'vw'; s.style.fontSize = 18 + Math.random() * 24 + 'px'; s.style.animationDuration = 2.2 + Math.random() * 2.2 + 's'; s.style.animationDelay = Math.random() * .8 + 's'; P.appendChild(s); setTimeout(() => s.remove(), 5200); } }
function modal(html){ $('mBox').innerHTML = html; $('modal').classList.add('on'); }
const closeModal = () => $('modal').classList.remove('on');
$('modal').addEventListener('click', e => { if(e.target.id === 'modal') closeModal(); });
const etoilesTxt = k => '★'.repeat(k) + '☆'.repeat(3 - k);
const moniteurBulle = (id, txt) => `<img src="${msrc(id)}" alt="" onerror="this.remove()"><p><b>${MON[id].f ? 'Monitrice' : 'Moniteur'} ${MON[id].n} :</b> ${txt}</p>`;

/* ---------- le jour, l'affiche ---------- */
const cle = () => K.jourCle(), niv = () => K.niveau(S.reussis);
const leconDuJour = () => S.lecChoix && K.leconOuverte(S.lecChoix, S.dresOK) ? S.lecChoix : K.leconSuivante(S.dresOK);
const aff = () => K.affiche(cle(), player || 'Essil', niv(), { sauts:S.sauts, lecon:leconDuJour() });
const libre = () => S.libre === cle();   // les cours remis à zéro (100 pièces) : on peut les reprendre toute la journée
const faitDuJour = () => S.fait[cle()] || {};
function dateTxt(){ const d = new Date(Date.now() + K.RESET_MIN * 60000); return d.toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long' }); }
function hDans(){ const ms = K.prochainReset() - new Date(), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60; return `${h} h ${String(m).padStart(2, '0')}`; }

/* ---------- les écrans ---------- */
let cur = 'home';
function go(name){ cur = name; closeModal(); document.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.id === name)); document.body.classList.toggle('ph', name === 'ecurie'); document.body.classList.toggle('g3', name === 'ride');
  if(name !== 'ecurie' && ph) ph.stop(); if(name !== 'ride' && world) world.stop();
  ({ carte:renderCarte, affiche:renderAffiche, prep:renderPrep, pres:renderPres, boutique:renderBoutique, sac:renderSac, benevolat:renderBenev, concours:renderConcours })[name]?.(); }
document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { sfx('tap'); go(b.dataset.go); });
$('who1').onclick = () => { audio(); charge(); choose(); };
$('who2').onclick = () => choose();
$('enter').onclick = async () => { audio(); charge(); if(!player && !(await choose())) return; ambiance(true); sfx('hennit'); go('carte'); };
$('cBack').onclick = () => { ambiance(false); go('home'); };

function renderCarte(){
  const A = aff(), c = K.creneau(), F = faitDuJour(), co = c ? A.cours[c - 1] : null, aFaire = co && !F[c];
  const L = [
    ['affiche', '📋', 'L\'affiche du jour', aFaire ? `${K.CRENEAUX[c].n} : ${H[co.cheval].n} t'attend !` : c ? 'Ton cours est fait ✓' : 'Le centre dort : cours à 7 h', aFaire],
    ...K.ECURIES.map(e => [`ec:${e.id}`, e.ic, e.n, e.club ? `${K.TOUS.filter(h => h.ec === e.id).length} chevaux du club` : `Propriétaires · ${K.BOX_LIBRES(e.id)} box libres`]),
    ['benevolat', '🙋', 'Le bénévolat', `Aider au centre et gagner des pièces · ${K.BENEVOLAT.filter(b => benevFait(b.id)).length} / ${K.BENEVOLAT.length} aujourd'hui`],
    ['concours', '🏆', 'Les concours', `S'inscrire, monter, gagner des flots · 🥇 ${S.flots.or} 🥈 ${S.flots.argent} 🥉 ${S.flots.bronze}`],
    ['sellerie', '🧰', 'La sellerie', 'Selles, filets, brosses, couvertures…'],
    ['pres', '🌳', 'Paddocks et prés', '3 paddocks, 4 prés'],
    ['boutique', '🛍️', 'Le Souk du Cavalier', 'La boutique : tenue, friandises, sac'],
    ['sac', '🎒', 'Mon sac', S.sac.grandsac ? 'Grand sac de pansage' : S.sac.sac ? 'Sac d\'équitation' : 'Pas encore de sac']
  ];
  $('lieux').innerHTML = L.map(([id, ic, n, d, hot]) => `<button class="lieu${hot ? ' hot' : ''}" data-l="${id}"><span>${ic}</span><span><b>${n}</b><small>${esc(d)}</small></span></button>`).join('');
  $('lieux').querySelectorAll('[data-l]').forEach(b => b.onclick = () => { sfx('tap'); const l = b.dataset.l; if(l.startsWith('ec:')) ouvreEcurie(+l.slice(3)); else if(l === 'sellerie') ouvreSellerie(); else go(l); });
}

function renderAffiche(){
  const A = aff(), c = K.creneau(), F = faitDuJour();
  $('papier').innerHTML = `<h2>🐴 Centre équestre Khayl — les cours</h2><div class="date">${dateTxt()} · niveau ${niv()} · nouvelle affiche dans ${hDans()} (à 23 h 56)</div>
  <div class="cours">${A.cours.map(co => { const m = MON[co.moniteur], h = H[co.cheval], d = K.DISC[co.disc], fait = F[co.c], now = c === co.c || (libre() && c > 0);
    return `<div class="co${now ? ' now' : ''}${fait != null ? ' fini' : ''}">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:20px;color:var(--navy2)">${K.CRENEAUX[co.c].n}</b><small>${K.CRENEAUX[co.c].h}${now ? ' · <b style="color:var(--ok)">maintenant</b>' : ''}</small></div>
      <div class="mon"><img src="${msrc(m.id)}" alt="" onerror="this.remove()"><div><b>${m.f ? 'Monitrice' : 'Moniteur'} : ${m.n}</b><br><small>${m.dit}</small></div></div>
      <span class="disc">${d.ic} ${d.n}</span><small>${d.d}${co.disc !== 'balade' ? ` Niveau ${co.niv}.` : ''}</small>${detailCours(co)}
      <div class="ch"><img src="${hsrc(h.id)}" alt=""><div><b style="font-size:19px;color:var(--red)">Ton cheval : ${h.n}</b><br><small>${h.race}, ${EC(h.ec).n}, box n° ${h.box}</small></div></div>
      <table>${co.autres.map(a => `<tr><td>${a.n}</td><td>${H[a.cheval].n}</td></tr>`).join('')}<tr class="moi"><td>${esc(player || 'Toi')}</td><td>${h.n}</td></tr></table>
      ${fait != null ? `<div class="row c"><b>Cours fait : <span class="stars">${etoilesTxt(fait)}</span></b> <button class="pill" data-rejoue="${co.c}">Refaire</button></div>`
        : now ? `<button class="pill go" data-prep="${co.c}" style="height:58px;font-size:20px">Préparer ${h.n} 🧽</button>`
        : `<small style="text-align:center">${co.c === 1 && c === 2 ? 'Ce cours est passé : il revient demain avec un autre cheval.' : 'Pas encore l\'heure : reviens ' + (co.c === 1 ? 'à 7 h' : 'à 14 h') + '.'}</small>`}
    </div>`; }).join('')}</div>
  ${Object.keys(F).length ? `<div class="row c" style="margin-top:12px"><button class="pill sun" id="reset">🔄 Remettre les cours à zéro · ${K.PRIX_RESET} 🪙</button></div><p style="text-align:center;color:var(--mist);font-size:14px;margin:4px 0 0">Tu peux alors refaire les deux cours aujourd'hui, et ils paient de nouveau.</p>` : ''}`;
  if($('reset')) $('reset').onclick = reset;
  $('papier').querySelectorAll('[data-lecons]').forEach(b => b.onclick = choixLecon);
  $('papier').querySelectorAll('[data-prep]').forEach(b => b.onclick = () => { sfx('tap'); commencePrep(+b.dataset.prep); });
  $('papier').querySelectorAll('[data-rejoue]').forEach(b => b.onclick = () => { sfx('tap'); commencePrep(+b.dataset.rejoue, true); });
  const co = c && A.cours[c - 1]; if(co && F[c] == null){ const m = MON[co.moniteur]; dit(`Aujourd'hui, ${K.DISC[co.disc].n.toLowerCase()} avec ${m.f ? 'la monitrice' : 'le moniteur'} ${m.n}. Tu montes ${H[co.cheval].n}.`); }
}

// 06/12 : ce qu'on fera pendant le cours (la leçon de dressage, la détente et les hauteurs, le parcours de cross)
function detailCours(co){ const e = co.ep;
  if(co.disc === 'dressage' && e.lecon){ const L = K.LECON[e.lecon], i = K.LECONS.indexOf(L); return `<div class="lecon">${L.ic} <b>Leçon ${i + 1} / ${K.LECONS.length} : ${L.n}</b><small>${L.but}${L.cru ? ' (Sans selle : on ne met que le filet.)' : ''}</small><button class="chip" data-lecons>📘 Choisir une leçon</button></div>`; }
  if(co.disc === 'saut') return `<div class="lecon">🔥 <b>Détente, puis ${e.nb} obstacles</b><small>Barres au sol, croisillon, petit vertical… puis le parcours, de ${Math.round(e.h0 * 100)} à ${Math.round(e.h * 100)} cm.${S.sauts ? ` (${S.sauts} cours de saut réussis : ça monte !)` : ''}</small></div>`;
  if(co.disc === 'cross') return `<div class="lecon">🗺️ <b>Parcours n° ${(e.var || 0) + 1} · ${e.nb} obstacles</b><small>Troncs, haies, stères${e.var ? ', tables' : ''} et le gué : un tracé différent selon les jours.</small></div>`;
  return ''; }
function choixLecon(){ sfx('tap'); const cur = leconDuJour();
  modal(`<h2>📘 Les leçons de dressage</h2><p style="text-align:center;margin:0">On apprend petit à petit : chaque leçon réussie (2 étoiles ou plus) ouvre la suivante.</p><div class="etapes">${K.LECONS.map((l, i) => { const ok = S.dresOK.includes(l.id), ouv = K.leconOuverte(l.id, S.dresOK);
    return `<button class="etape${ok ? ' ok' : ''}${l.id === cur ? ' next' : ''}${ouv ? '' : ' lock'}" data-l="${l.id}"><span>${ouv ? l.ic : '🔒'}</span><span><b>${i + 1}. ${l.n}</b><small>${l.but}</small></span></button>`; }).join('')}</div><div class="row c"><button class="pill" id="mx">Fermer</button></div>`);
  $('mBox').querySelectorAll('[data-l]').forEach(b => b.onclick = () => { const id = b.dataset.l; if(!K.leconOuverte(id, S.dresOK)){ sfx('ko'); toast('Réussis d\'abord les leçons d\'avant 🔒'); return; } S.lecChoix = id; if(S.prep && coursPrep() && coursPrep().disc === 'dressage') S.prep.ok = {}; save(); closeModal(); sfx('ok'); renderAffiche(); });
  $('mx').onclick = closeModal; }
function reset(){ if(S.pieces < K.PRIX_RESET){ sfx('ko'); toast(`Il faut ${K.PRIX_RESET} pièces : fais un peu de bénévolat 🙋`, 3000); return; }
  modal(`<h2>🔄 Refaire les cours</h2><p style="text-align:center">Pour ${K.PRIX_RESET} 🪙, les deux cours d'aujourd'hui redeviennent tout neufs : tu peux les reprendre maintenant (matin ou après-midi), et ils paient de nouveau.</p><div class="row c"><button class="pill" id="mx">Non merci</button><button class="pill go" id="mok">Oui, ${K.PRIX_RESET} 🪙</button></div>`);
  $('mx').onclick = closeModal; $('mok').onclick = () => { pieces(-K.PRIX_RESET); delete S.fait[cle()]; S.libre = cle(); S.prep = null; save(); closeModal(); sfx('ok'); toast('Les cours sont remis à zéro : en selle !'); renderAffiche(); }; }

/* ---------- la préparation ---------- */
const ETAPES = [
  ['licol', '🪢', 'Licol et longe', 'Prends-les à la sellerie, puis va chercher ton cheval au box.'],
  ['pansage', '🧽', 'Le pansage', 'Cure-pied, étrille, bouchon, brosse douce… le cheval doit être tout propre.'],
  ['seller', '🪑', 'Seller', 'Tapis, amortisseur, selle, filet (et les protections pour sauter).'],
  ['tenue', '⛑️', 'Ta tenue', 'La bombe sur la tête (et le gilet en cross).'],
  ['cours', '🏇', 'Le cours', 'Rejoins le moniteur à la carrière.'],
  ['apres', '🥕', 'Après le cours', 'Desseller, la couverture s\'il fait froid, une friandise et au box.']
];
function commencePrep(c, rejoue){ const A = aff(), co = A.cours[c - 1]; if(!S.prep || S.prep.cle !== cle() || S.prep.c !== c) S.prep = { cle:cle(), c, ok:{}, pose:[], rejoue:!!rejoue }; save(); go('prep'); const m = MON[co.moniteur];
  dit(`Bonjour ! Prépare ${H[co.cheval].n}. Commence par prendre le licol et la longe à la sellerie.`); }
const coursPrep = () => S.prep && aff().cours[S.prep.c - 1];
function renderPrep(){
  const co = coursPrep(); if(!co){ go('affiche'); return; } const h = H[co.cheval], p = S.prep, m = MON[co.moniteur];
  $('prepT').textContent = `Préparer ${h.n}`;
  const i = ETAPES.findIndex(e => !p.ok[e[0]]);
  const conseil = i < 0 ? 'Bravo, tout est fait ! Ton cheval est content.' : { licol:`${h.n} est dans l'${EC(h.ec).n.toLowerCase().replace('écurie', 'écurie')}, box ${h.box}. D'abord, le licol et la longe à la sellerie !`, pansage:'On commence par les pieds avec le cure-pied, puis l\'étrille en rond, le bouchon dans le sens du poil…', seller:K.LECON[co.ep.lecon]?.cru ? 'Aujourd\'hui on monte à cru : pas de selle, seulement le filet !' : 'Fais glisser le matériel sur le cheval, dans l\'ordre : le tapis, l\'amortisseur, la selle (on sangle en plusieurs fois), et le filet en dernier.' + (K.aSeller(co.disc).includes('guetres') ? ' On saute : n\'oublie pas les guêtres et les cloches !' : ''), tenue:co.disc === 'cross' ? 'La bombe et le gilet : en cross, c\'est obligatoire !' : 'La bombe, bien attachée sous le menton !', cours:'On y va ! Écoute bien les consignes pendant le cours.', apres:'Merci pour le cours ! On dessele, ' + (K.hiver() ? 'la couverture parce qu\'il fait froid, ' : '') + 'et une friandise s\'il a été gentil.' }[ETAPES[i][0]];
  $('prepMon').innerHTML = moniteurBulle(m.id, conseil);
  $('etapes').innerHTML = ETAPES.map(([id, ic, n, d], k) => `<button class="etape${p.ok[id] ? ' ok' : k === i ? ' next' : k > i ? ' lock' : ''}" data-e="${id}"><span>${ic}</span><span><b>${n}</b><small>${d}</small></span></button>`).join('');
  $('etapes').querySelectorAll('[data-e]').forEach(b => b.onclick = () => { const e = b.dataset.e, k = ETAPES.findIndex(x => x[0] === e); if(k > i && i >= 0){ sfx('ko'); toast('Une étape après l\'autre : ' + ETAPES[i][2] + ' d\'abord'); return; } if(p.ok[e]){ toast('C\'est déjà fait ✓'); return; } sfx('tap'); etape(e); });
}
function etape(e){ const co = coursPrep(), h = H[co.cheval];
  if(e === 'licol') ouvreSellerie(e);
  else if(e === 'seller') harn({ mode:'seller', h, disc:co.disc, lecon:co.ep.lecon, onDone(){ valide('seller', `${h.n} est prêt${K.LECON[co.ep.lecon]?.cru ? ', à cru' : ''} ! 🐴`); sfx('hennit'); renderPrep(); } });
  else if(e === 'pansage') ouvreEcurie(h.ec, h.id, true);
  else if(e === 'tenue') tenue();
  else if(e === 'cours') monte();
  else if(e === 'apres') apres(); }
function valide(e, msg){ S.prep.ok[e] = 1; save(); sfx('ok'); if(msg) toast(msg); }

function tenue(){ const co = coursPrep(), L = K.tenue(co.disc);
  modal(`<h2>⛑️ Ta tenue</h2><p style="text-align:center">${L.map(x => S.sac[x] ? `✅ ${K.MATERIEL[x].n} (la tienne !)` : `🔁 ${K.MATERIEL[x].n} prêtée par le club`).join('<br>')}</p>
    <p style="text-align:center;color:var(--mist);font-size:15px">${['gants', 'boots', 'bottes', 'chaps', 'pantalon', 'polo'].filter(x => S.sac[x]).length ? 'Tu as aussi ta tenue à toi : ' + ['gants', 'boots', 'bottes', 'chaps', 'pantalon', 'polo'].filter(x => S.sac[x]).map(x => K.BT[x].n.toLowerCase()).join(', ') + '. Bonus de style !' : 'Astuce : achète tes affaires au Souk du Cavalier.'}</p>
    <div class="row c"><button class="pill go" id="tOk">Je suis ${e_('prêt', 'prête')} ⛑️</button></div>`);
  $('tOk').onclick = () => { closeModal(); valide('tenue', 'Bombe attachée : en selle !'); renderPrep(); }; }

/* ---------- seller, le licol, la couverture : pour de vrai, sur la photo du cheval (harnache.js, 06/12) ---------- */
const AN = Object.assign({}, ANCRES, ANCRES_K);
function harn(o){ const h = o.h, cru = o.lecon && K.LECON[o.lecon]?.cru, need = o.mode === 'licol' ? ['licol', 'longe'] : o.mode === 'couverture' ? ['couverture'] : K.aSellerLecon(o.disc, o.lecon);
  const autre = k => pickAutre(h.id, k), mien = id => ({ id, n:K.MATERIEL[id].n, mien:true });
  const offre = o.mode === 'licol' ? [mien('licol'), mien('longe'), { id:'licol', n:'Licol', de:autre(0) }, { id:'longe', n:'Longe', de:autre(1) }]
    : o.mode === 'couverture' ? [mien('couverture'), { id:'couverture', n:'Couverture', de:autre(4) }]
    : [...K.aSeller(o.disc).map(mien), { id:'selle', n:'Selle', de:autre(2) }, { id:'filet', n:'Filet', de:autre(3) }, ...(K.aSeller(o.disc).includes('guetres') ? [] : [mien('guetres')])];
  offre.sort((a, b) => hash2(a.id + (a.de || '')) - hash2(b.id + (b.de || '')));
  const verifie = (pose, id) => { if(o.mode === 'licol') return id === 'longe' && !pose.includes('licol') ? 'D\'abord le licol, puis on y accroche la longe' : null;
    if(o.mode === 'couverture') return null;
    if(cru) return id === 'filet' ? null : 'Aujourd\'hui on monte à cru : seulement le filet !';
    const r = K.verifieSeller(pose, id, o.disc); if(!r) return null; if(r === 'deja') return 'Déjà posé ✓'; if(r === 'inutile') return 'Pas besoin aujourd\'hui : on ne saute pas'; return `Pas encore : d'abord ${K.MATERIEL[r.split(':')[1]].n.toLowerCase()} !`; };
  return harnache({ mode:o.mode, src:hsrc(h.id), A:AN[h.id] || { w:760, h:640, a:{} }, nom:h.n, need, offre, deja:o.deja, fond:'ecuries/img/fond-pansage.webp', img:osrc, couleur:o.mode === 'couverture' ? '#1f3c88' : '#1f6fd8',
    desc:id => K.MATERIEL[id].d, verifie, sfx, toast, dit, onDone:o.onDone, onClose:o.onClose }); }

/* ---------- la sellerie ---------- */
let selMode = null;
function ouvreSellerie(mode){ selMode = mode || null; go('sellerie'); renderSellerie(); }
$('sBack').onclick = () => { sfx('tap'); go(S.prep && selMode ? 'prep' : 'carte'); };
function renderSellerie(){
  const co = coursPrep(), h = co && H[co.cheval];
  if(selMode === 'licol'){ $('selT').textContent = 'La sellerie : licol et longe';
    $('selMsg').innerHTML = moniteurBulle(co.moniteur, `Prends <b>le licol</b> et <b>la longe</b> de ${h.n} (rangés au porte-selle « ${h.n} »).`);
    const L = [['licol', h.n], ['longe', h.n], ['licol', pickAutre(h.id, 0)], ['longe', pickAutre(h.id, 1)], ['couverture', h.n]].sort(() => Math.random() - .5); const pris = S.prep.pose;
    $('selObjs').innerHTML = L.map(([o, n], k) => `<button class="obj${n === h.n && pris.includes(o) ? ' ok' : ''}" data-o="${o}" data-n="${esc(n)}"><img src="${osrc(o)}" alt=""><b>${K.MATERIEL[o].n}</b><small>de ${esc(n)}</small></button>`).join('');
    $('selObjs').querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const o = b.dataset.o, n = b.dataset.n;
      if(o === 'couverture'){ b.classList.add('no'); toast('La couverture, ce sera pour après le cours 🧣'); sfx('ko'); return; }
      if(n !== h.n){ b.classList.add('no'); sfx('ko'); toast(`Ce ${o} est à ${n} : prends celui de ${h.n}`); return; }
      if(!pris.includes(o)){ pris.push(o); b.classList.add('ok'); sfx('ok'); }
      if(pris.includes('licol') && pris.includes('longe')){ S.prep.pose = []; save(); sfx('sabots'); toast(`Tu vas chercher ${h.n} au box ${h.box} : mets-lui son licol`, 3000);
        setTimeout(() => { go('prep'); harn({ mode:'licol', h, onDone(){ valide('licol', `${h.n} est attaché à l'aire de pansage 🪢`); renderPrep(); } }); }, 800); } else save(); });
    return; }
  if(selMode === 'seller'){ $('selT').textContent = `Seller ${h.n}`; const need = K.aSeller(co.disc), pose = S.prep.pose;
    $('selMsg').innerHTML = moniteurBulle(co.moniteur, `Pose sur ${h.n}, dans le bon ordre : ${need.map(x => (pose.includes(x) ? '✅ ' : '') + K.MATERIEL[x].n.toLowerCase()).join(', ')}.`);
    const L = [...need.map(o => [o, h.n]), ['selle', pickAutre(h.id, 2)], ['filet', pickAutre(h.id, 3)], ['couverture', h.n], ...(need.includes('guetres') ? [] : [['guetres', h.n]])].sort((a, b) => hash2(a[0] + a[1]) - hash2(b[0] + b[1]));
    $('selObjs').innerHTML = L.map(([o, n]) => `<button class="obj${n === h.n && pose.includes(o) ? ' ok pris' : ''}" data-o="${o}" data-n="${esc(n)}"><img src="${osrc(o)}" alt=""><b>${K.MATERIEL[o].n}</b><small>${['selle', 'filet'].includes(o) ? 'de ' + esc(n) : K.MATERIEL[o].d.split(':')[0]}</small></button>`).join('');
    $('selObjs').querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const o = b.dataset.o, n = b.dataset.n;
      if(n !== h.n){ b.classList.add('no'); sfx('ko'); toast(`C'est ${K.MATERIEL[o].n.toLowerCase()} de ${n} : chaque cheval a la sienne, à sa taille !`, 3200); return; }
      const r = K.verifieSeller(pose, o, co.disc);
      if(r === 'deja') return; if(r === 'inutile'){ b.classList.add('no'); sfx('ko'); toast(o === 'couverture' ? 'La couverture, ce sera pour après le cours 🧣' : 'Pas besoin pour ce cours : on ne saute pas aujourd\'hui'); return; }
      if(r){ b.classList.add('no'); sfx('ko'); const av = r.split(':')[1]; toast(`Pas encore : d'abord ${K.MATERIEL[av].n.toLowerCase()} !`, 3000); dit(`D'abord ${K.MATERIEL[av].n.toLowerCase()}.`); return; }
      pose.push(o); sfx(o === 'selle' ? 'seller' : 'ok'); toast(K.MATERIEL[o].d, 3200); save();
      if(need.every(x => pose.includes(x))){ S.prep.pose = []; valide('seller'); sfx('hennit'); toast(`${h.n} est sellé, bravo ! 🐴`, 3000); setTimeout(() => go('prep'), 900); } else renderSellerie(); });
    return; }
  // la sellerie libre : on regarde tout le matériel
  $('selT').textContent = 'La sellerie';
  $('selMsg').innerHTML = `<p style="margin:0 6px;color:var(--navy2)">Chaque cheval du club a son porte-selle avec son nom : sa selle, son filet, son licol, sa longe, sa couverture. Les brosses sont dans les caisses de pansage.</p>`;
  const M = Object.entries(K.MATERIEL).filter(([k]) => k !== 'gilet' && k !== 'bombe');
  $('selObjs').innerHTML = M.map(([k, m]) => `<div class="obj"><img src="${osrc(k)}" alt=""><b>${m.n}</b><small>${m.d}</small></div>`).join('') +
    ORDRE.map(b => `<div class="obj"><img src="ecuries/img/o-${b}.webp" alt=""><b>${OUT[b] ? OUT[b].n : b}</b><small>${OUT[b] ? (OUT[b].d || '').slice(0, 90) : ''}</small></div>`).join('');
}
const hash2 = s => K.hash(s + cle());
function pickAutre(id, k){ const club = K.TOUS.filter(h => h.club && h.id !== id); return club[K.hash(id + k + cle()) % club.length].n; }

/* ---------- les écuries, en photos (le code des Écuries d'Essil) ---------- */
let ph = null, phP = null, ecCur = 1, ecList = [], careId = null, careMode = false, tool = null, friandOn = false;
function loadPhoto(){ if(phP) return phP; phP = Promise.all([import('../ecuries/photo.js')]).then(([M]) => ph = M.createPhoto($('ph'), { sfx, pick:i => choisit(ecList[i]), spot:onSpot }, 'ecuries/img/', PO)); phP.catch(() => { phP = null; }); return phP; }
const PO = { ancres:ANCRES_K, cheval:hsrc, fondEcurie:IMG + 'bg_ecurie1.webp', fondPansage:'ecuries/img/fond-pansage.webp',
  // 06/12 : toucher une tache avec la bonne brosse ouvre le zoom (zoom.js)
  zoom(sp, done){ if(!soinOK()){ toast('Tu soigneras ce cheval une autre fois : occupe-toi de ' + (benevH ? H[benevH].n : coursPrep() ? H[coursPrep().cheval].n : 'ton cheval du jour')); return; }
    zoomPansage({ src:hsrc(sp.horse.def.id), A:AN[sp.horse.def.id] || { w:760, h:640, a:{} }, kind:sp.kind, ancre:sp.ancre, tool:sp.tool, img:'ecuries/img/o-' + sp.tool + '.webp', sole:IMG + 'z_sole.webp', sfx, toast, onDone:done }); } };
let benevH = null;   // le cheval du pansage complet (bénévolat)
const soinOK = () => careId && ((benevH && careId === benevH) || (coursPrep() && careId === coursPrep().cheval && careMode && !S.prep.ok.pansage));
async function ouvreEcurie(e, sel, pansage){
  ecCur = e; careMode = !!pansage; go('ecurie'); await loadPhoto(); PO.fondEcurie = IMG + EC(e).fond + '.webp';
  const prep = coursPrep(), propre = S.prep && S.prep.ok.pansage;
  ecList = K.TOUS.filter(h => h.ec === e).map(h => h.id);
  ph.openStable(ecList.map(id => ({ def:H[id], id, dirt:id === benevH ? .95 : prep && id === prep.cheval && !propre ? .8 : .03, complet:id === benevH, h:{} })), { at:sel ? ecList.indexOf(sel) : 0 });
  $('ecT').textContent = EC(e).n; renderEcs(); careId = null; panelEcurie();
  if(sel && pansage) choisit(sel);
}
function renderEcs(){ $('ecs').innerHTML = K.ECURIES.map(e => `<button class="chip${e.id === ecCur ? ' on' : ''}" data-ec="${e.id}">${e.ic} ${e.id}</button>`).join('');
  $('ecs').querySelectorAll('[data-ec]').forEach(b => b.onclick = () => { sfx('tap'); ouvreEcurie(+b.dataset.ec); }); }
$('eBack').onclick = () => { sfx('tap'); if(careId && !benevH){ careId = null; ph.select(-1); panelEcurie(); return; } if(benevH){ benevH = null; go('benevolat'); return; } go(careMode && S.prep ? 'prep' : 'carte'); };
function panelEcurie(){
  const e = EC(ecCur), libres = K.BOX_LIBRES(ecCur), P = $('ecPanel');
  if(!careId){ P.innerHTML = `<div style="font-size:15px;color:var(--navy2);margin:0 4px 6px">Glisse pour te promener dans l'allée, touche un cheval. ${e.club ? 'Ce sont les chevaux du club.' : `Les chevaux des propriétaires : <b>${libres} box libres</b> pour accueillir de nouveaux pensionnaires.`}</div>
    <div class="boxes">${K.TOUS.filter(h => h.ec === ecCur).map(h => `<button class="chip" data-h="${h.id}">${h.box} · ${h.n}</button>`).join('')}${Array.from({ length:libres }, (_, k) => `<span class="chip libre">${e.box - libres + k + 1} · libre</span>`).join('')}</div>`;
    P.querySelectorAll('[data-h]').forEach(b => b.onclick = () => choisit(b.dataset.h)); return; }
  const h = H[careId], monCheval = soinOK();
  if(monCheval){ tool = tool || 'curepied'; ph.setTool(tool); const reste = ph.spotsLeft(), nb = Object.values(reste).reduce((a, b) => a + b, 0);
    P.innerHTML = `<div style="font-size:15px;color:var(--navy2);margin:0 4px 6px">🧽 ${benevH ? 'Le pansage complet' : 'Le pansage'} de <b>${h.n}</b> : choisis une brosse, puis <b>touche une tache</b> pour zoomer dessus et la nettoyer en détail. ${nb ? `Encore ${nb} endroit${nb > 1 ? 's' : ''}.` : ''}</div><div class="boxes">${ORDRE.map(b => `<button class="chip${b === tool ? ' on' : ''}" data-t="${b}"><img src="ecuries/img/o-${b}.webp" alt="" style="height:30px;vertical-align:middle"> ${OUT[b] ? OUT[b].n : b}</button>`).join('')}</div>`;
    P.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tool = b.dataset.t; ph.setTool(tool); sfx('tap'); panelEcurie(); }); return; }
  P.innerHTML = `<div class="horse" style="grid-template-columns:minmax(90px,150px) 1fr;background:none;box-shadow:none;padding:0"><img src="${hsrc(h.id)}" alt="" class="ph"><div><h3>${h.n}</h3><small>${h.race} · box ${h.box}${h.prop ? ` · à ${h.prop}` : ' · cheval du club'} · ${ouEst(h.id)}</small><p style="margin:4px 0;font-size:15px">${esc(h.d)}</p>
    <div class="row">${K.FRIANDISES.map(f => `<button class="pill" data-f="${f}" ${S.sac[f] ? '' : 'disabled'}>${{ carottes:'🥕', pommes:'🍎', friandises:'🍪', sucre:'🧊' }[f]} ${S.sac[f] || 0}</button>`).join('')}</div></div></div>`;
  P.querySelectorAll('[data-f]').forEach(b => b.onclick = () => donne(b.dataset.f, h.id));
}
function ouEst(id){ const dans = aff().cours.map(c => c.cheval); if(dans.includes(id)) return '🏇 au cours aujourd\'hui'; const S2 = K.sorties(cle(), new Date().getHours(), dans), p = K.PRES.find(x => S2[x.id].includes(id)); return p ? `${p.ic} en ce moment : ${p.n.toLowerCase()}` : '🏠 au box'; }
function choisit(id){ if(!id) return; const i = ecList.indexOf(id); if(i < 0) return; careId = id; sfx('tap'); ph.select(i); tool = null; panelEcurie(); }
function onSpot(ev){
  const co = coursPrep(); if(!soinOK()){ if(ev.wrong || ev.done) toast('Tu soigneras ce cheval une autre fois : occupe-toi de ' + (benevH ? H[benevH].n : co ? H[co.cheval].n : 'ton cheval du jour')); return; }
  if(ev.wrong){ sfx('ko'); toast({ boue:'De la boue séchée : d\'abord l\'étrille, en petits cercles.', poussiere:'De la poussière : c\'est le travail du bouchon.', terne:'Pour faire briller le poil : la brosse douce.', yeux:'Les yeux et les naseaux : l\'éponge humide.', noeud:'Les nœuds dans les crins : le peigne.', pied:'Les pieds : le cure-pied, du talon vers la pince.', corne:'La corne propre : un peu de graisse à pieds.', sueur:'La sueur : le couteau de chaleur.' }[ev.wrong] || 'Ce n\'est pas la bonne brosse', 3200); return; }
  if(ev.pet){ return; }
  if(ev.done){ sfx('ok'); panelEcurie();
    if(ev.left === 0 && benevH){ const h = H[benevH]; benevH = null; sfx('hennit'); toast(`${h.n} brille comme un sou neuf ! ✨`, 2400); setTimeout(() => payeBenev('pansage'), 1000); }
    else if(ev.left === 0){ valide('pansage', `${H[co.cheval].n} est tout propre ! ✨`); sfx('hennit'); setTimeout(() => go('prep'), 1200); } }
}
function donne(f, id){
  if(!S.sac[f]){ toast('Tu n\'en as plus : il y en a au Souk du Cavalier 🛍️'); return; }
  if(S.friand.cle !== cle()) S.friand = { cle:cle(), par:{} };
  if((S.friand.par[id] || 0) >= K.MAX_FRIANDISES){ sfx('ko'); toast(`${H[id].n} a eu assez de friandises aujourd'hui : trop de sucre, c'est mauvais pour lui !`, 3400); return; }
  S.sac[f]--; if(!S.sac[f]) delete S.sac[f]; S.friand.par[id] = (S.friand.par[id] || 0) + 1; S.coeurs[id] = (S.coeurs[id] || 0) + 1; save();
  sfx('croque'); if(ph && cur === 'ecurie') ph.feed(); toast(`${H[id].n} croque ${{ carottes:'sa carotte', pommes:'sa pomme', friandises:'son biscuit', sucre:'son sucre' }[f]} 💛 La main bien à plat !`, 3000);
  if(cur === 'ecurie') panelEcurie(); else if(cur === 'pres') renderPres();
  return true;
}

/* ---------- les paddocks et les prés ---------- */
let preCur = 'pr1';
function renderPres(){
  const dans = new Set(aff().cours.map(c => c.cheval)), S2 = K.sorties(cle(), new Date().getHours(), [...dans]), p = K.PRES.find(x => x.id === preCur);
  $('presTabs').innerHTML = K.PRES.map(x => `<button class="chip${x.id === preCur ? ' on' : ''}" data-p="${x.id}">${x.ic} ${x.n} · ${S2[x.id].length}</button>`).join('');
  $('presTabs').querySelectorAll('[data-p]').forEach(b => b.onclick = () => { preCur = b.dataset.p; sfx('tap'); renderPres(); });
  const sc = $('preScene'); sc.style.backgroundImage = `url(${p.fond.startsWith('..') ? p.fond.replace('../', '') : IMG + p.fond}.webp)`;
  const L = S2[p.id], n = L.length;
  sc.innerHTML = n ? L.map((id, k) => { const h = H[id], t = (h.t || 1), x = 4 + (k * 92 / Math.max(1, n)) + (k % 2 ? 2 : 0), bas = k % 2 ? 4 : 12, hh = (n > 5 ? 30 : 38) * t * (k % 2 ? 1.06 : .94); return `<button class="chev" data-h="${id}" style="left:${x}%;height:${hh}%;bottom:${bas}%;z-index:${k % 2 ? 2 : 1};${k % 3 === 1 ? 'transform:scaleX(-1)' : ''}"><img src="${hsrc(id)}" alt=""><i style="${k % 3 === 1 ? 'transform:translate(-50%,-100%) scaleX(-1)' : ''}">${h.n}</i></button>`; }).join('')
    : `<div class="vide">${new Date().getHours() < 8 || new Date().getHours() >= 18 ? '🌙 Les chevaux sont rentrés au box pour la nuit.' : 'Personne ici pour l\'instant : essaie un autre pré !'}</div>`;
  sc.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { sfx('hennit'); const h = H[b.dataset.h];
    modal(`<h2>${h.n}</h2><img src="${hsrc(h.id)}" alt="" style="width:100%;max-height:220px;object-fit:contain"><p style="text-align:center">${h.race} · ${EC(h.ec).n}, box ${h.box}${h.prop ? ` · à ${h.prop}` : ''}<br>${esc(h.d)}</p>
      <div class="row c">${K.FRIANDISES.map(f => `<button class="pill" data-f="${f}" ${S.sac[f] ? '' : 'disabled'}>${{ carottes:'🥕', pommes:'🍎', friandises:'🍪', sucre:'🧊' }[f]} ${S.sac[f] || 0}</button>`).join('')}<button class="pill" id="mx">Fermer</button></div>`);
    $('mBox').querySelectorAll('[data-f]').forEach(x => x.onclick = () => { if(donne(x.dataset.f, h.id)) closeModal(); }); $('mx').onclick = closeModal; });
}

/* ---------- le Souk du Cavalier (la boutique) et le sac ---------- */
let btCat = 'tenue';
function renderBoutique(){ sfx('porte');
  $('btTabs').innerHTML = [['sac', '🎒 Les sacs'], ['tenue', '👢 Ma tenue'], ['friandise', '🥕 Friandises']].map(([c, n]) => `<button class="chip${c === btCat ? ' on' : ''}" data-c="${c}">${n}</button>`).join('');
  $('btTabs').querySelectorAll('[data-c]').forEach(b => b.onclick = () => { btCat = b.dataset.c; sfx('tap'); renderBoutique(); });
  $('btMsg').innerHTML = `🎒 ${K.occupe(S.sac)} / ${K.places(S.sac)} places${S.sac.sac || S.sac.grandsac ? '' : ' — sans sac, tu ne peux porter que 2 choses dans les bras !'}`;
  $('btObjs').innerHTML = K.BOUTIQUE.filter(b => b.cat === btCat).map(b => { const a = b.cat !== 'friandise' && S.sac[b.id];
    return `<button class="obj${a ? ' mien' : ''}" data-b="${b.id}"><img src="${osrc(b.id === 'grandsac' ? 'sac' : b.id)}" alt=""><b>${b.n}</b><small>${b.d}</small><span class="prix">${a ? 'À toi !' : '🪙 ' + b.p}</span></button>`; }).join('');
  $('btObjs').querySelectorAll('[data-b]').forEach(x => x.onclick = () => { const r = K.achete(S.sac, S.pieces, x.dataset.b);
    if(!r.ok){ sfx('ko'); x.classList.add('no'); setTimeout(() => x.classList.remove('no'), 400); toast({ deja:'Tu l\'as déjà !', pieces:'Pas assez de pièces : monte à cheval pour en gagner 🐴', place:'Ton sac est plein ! Achète un sac (ou un plus grand) pour tout ranger 🎒', besoin:'Il faut d\'abord le sac d\'équitation', inconnu:'?' }[r.raison], 3000); return; }
    S.sac = r.sac; const d = S.pieces - r.pieces; S.pieces = r.pieces; pieces(0); save(); sfx('coin'); toast(`${K.BT[x.dataset.b].n} : dans ton sac ! (− ${d} 🪙)`); renderBoutique(); }); }
function renderSac(){ const L = Object.entries(S.sac).filter(([k, v]) => v && K.BT[k]);
  $('sacInfo').innerHTML = `🏵️ Tes flots de concours : 🥇 ${S.flots.or} · 🥈 ${S.flots.argent} · 🥉 ${S.flots.bronze} · 📘 leçons de dressage : ${S.dresOK.length} / ${K.LECONS.length}<br>` + (S.sac.grandsac ? '🧳 Ton grand sac de pansage' : S.sac.sac ? '🎒 Ton sac d\'équitation' : '🙌 Pas de sac : tu portes tout dans les bras') + ` · ${K.occupe(S.sac)} / ${K.places(S.sac)} places · 🪙 ${S.pieces}`;
  $('sacObjs').innerHTML = L.length ? L.map(([k, v]) => `<div class="obj"><img src="${osrc(k === 'grandsac' ? 'sac' : k)}" alt=""><b>${K.BT[k].n.replace(/ \(\d+\)/, '')}</b><small>${K.BT[k].cat === 'friandise' ? '× ' + v : K.BT[k].d}</small></div>`).join('') : '<p style="color:var(--mist)">Ton sac est vide : va au Souk du Cavalier !</p>'; }

/* ---------- le cours, en 3D (le moteur des Écuries) ---------- */
let world = null, worldP = null, rideCo = null;
function loadWorld(){ if(worldP) return worldP; worldP = (async () => { const THREE = await import('../../lib/three-0.170.0.module.min.js'), M = await import('../ecuries/monde.js'); try{ await document.fonts.load('800 50px "Baloo 2"'); }catch(e){} world = M.createWorld(THREE, $('gl'), { sfx, toast, hud:rideHud, finish:rideEnd, pick(){}, spot(){}, sparkle(){} }); await world.modeles(player); return world; })(); worldP.catch(() => { worldP = null; }); return worldP; }
const EQ = { filet:'havane', selle:'havane', tapis:'marine', amortisseur:'blanc', guetres:'noir', cloches:'marine' };
let rideCtx = null;
function monte(){ const co = coursPrep(), L = co.disc === 'dressage' && co.ep.lecon ? K.LECON[co.ep.lecon] : null;
  lanceRide({ type:'cours', co, h:H[co.cheval], disc:co.disc, ep:L ? Object.assign({}, co.ep, { moves:L.moves }) : co.ep, moniteur:co.moniteur, lecon:L }); }
async function lanceRide(x){ rideCo = x.co || null; rideCtx = x; const h = x.h, m = x.moniteur && MON[x.moniteur]; go('ride'); toast(x.type === 'concours' ? 'Le terrain de concours se prépare…' : 'La carrière se prépare…'); await loadWorld(); await world.modeles(player);
  const eq = { ...EQ }; if(!K.aSeller(x.disc).includes('guetres')){ delete eq.guetres; delete eq.cloches; } if(x.lecon && x.lecon.cru){ delete eq.selle; delete eq.tapis; delete eq.amortisseur; }
  const saute = x.disc === 'saut' || x.disc === 'cross', dres = x.disc === 'dressage';
  $('bJ').style.visibility = saute ? '' : 'hidden'; $('rmove').style.display = 'none'; $('arrow').style.display = dres ? 'none' : ''; $('rPen').style.display = dres || x.disc === 'balade' ? 'none' : ''; hudC = {};
  world.openRide({ def:h, eq }, x.ep, { cavalier:player, form:1, prof:m ? IMG + 'p_' + m.id + '.webp' : null });
  actions(x); $('rprof').style.display = '';
  const consigne = x.type === 'concours' ? { saut:'Le parcours dans l\'ordre, sans faute et dans le temps !', dressage:'Ta reprise : précision et douceur.', cross:'Garde du souffle et saute bien droit.' }[x.disc]
    : x.lecon ? `Leçon : ${x.lecon.n.toLowerCase()}. ${x.lecon.but}` : { balade:'Suis les balises blanches, au pas ou au trot, et passe le gué. Profite du paysage !', saut:'On commence par la détente : les barres au sol au trot, puis le croisillon et le petit vertical. Ensuite le parcours, de plus en plus haut !', dressage:'Suis le tracé et l\'allure demandée. Précision et douceur !', cross:'Garde du souffle pour la fin, et saute bien droit. Le gué, c\'est rigolo !' }[x.disc];
  if(!dres) prof(m ? msrc(m.id) : null, consigne);   // en dressage, c'est la figure en cours (rideHud)
  setTimeout(() => { if(!m) toast(consigne, 4000); dit(consigne); }, 600); }
// le moniteur en haut de l'écran, avec la consigne (06/12 : « que les consignes soient marquées en haut et que le prof soit vraiment là »)
function prof(src, txt, petit, rouge){ const P = $('rprof'); P.innerHTML = `${src ? `<img src="${src}" alt="">` : '<span>🎖️</span>'}<div>${petit ? `<small>${petit}</small>` : ''}<b>${esc(txt)}</b>${rouge && rouge.length ? `<em>👉 ${rouge.map(esc).join(' · ')}</em>` : ''}</div>`; }
// les boutons de la leçon : étriers, trot assis, rassembler / allonger, cabrer
function actions(x){ const A = $('ract'), M = (x.ep.moves || []), a = { etr:M.some(m => m.etr || ['sans', 'avec', 'etriv'].includes(m.act)), assis:M.some(m => m.assis !== undefined), mode:M.some(m => m.mode !== undefined), cabre:M.some(m => m.act === 'cabre') };
  A.innerHTML = (a.etr ? `<button class="chip" data-etr="avec">🦶 Avec étriers</button><button class="chip" data-etr="sans">✖ Sans étriers</button><button class="chip" data-etr="etriv">🪢 Pieds dans les étrivières</button>` : '')
    + (a.assis ? `<button class="chip" data-assis>🪑 Trot assis</button>` : '') + (a.mode ? `<button class="chip" data-mode="ras">🔽 Rassembler</button><button class="chip" data-mode="">Trot de travail</button><button class="chip" data-mode="all">🔼 Allonger</button>` : '')
    + (a.cabre ? `<button class="chip sun" data-cabre>🐎 Cabrer</button>` : '');
  A.style.display = A.innerHTML ? '' : 'none';
  A.querySelectorAll('[data-etr]').forEach(b => b.onclick = () => { world.setEtr(b.dataset.etr); toast({ avec:'Les étriers sont chaussés', sans:'Étriers croisés devant la selle : les jambes descendent', etriv:'Les pieds glissés dans les étrivières' }[b.dataset.etr], 1800); });
  A.querySelectorAll('[data-assis]').forEach(b => b.onclick = () => { const r = world.ride(); world.setAssis(!(r && r.assis)); });
  A.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => world.setMode(b.dataset.mode || null));
  A.querySelectorAll('[data-cabre]').forEach(b => b.onclick = () => { if(world.cabrer()) toast('Le cheval se lève sur ses postérieurs… penche-toi en avant, les mains légères !', 2600); }); }
const GA = ['Arrêt', 'Pas', 'Trot', 'Galop']; let hudC = {}, msgT = null;
const mapX = $('map').getContext('2d');
function rideHud(o){
  if(o.msg){ const m = $('rmsg'); m.textContent = o.msg; m.className = 'on ' + (o.kind || ''); clearTimeout(msgT); msgT = setTimeout(() => m.classList.remove('on'), 1700); return; }
  if(o.halt != null && o.time == null){ if(o.halt > 0) $('rNext').innerHTML = `${Math.min(3, o.halt * 3).toFixed(1).replace('.', ',')} s<small>immobile</small>`; return; }
  const set = (k, v, f) => { if(hudC[k] !== v){ hudC[k] = v; f(v); } };
  set('t', o.time.toFixed(1), v => $('rTime').innerHTML = `${v.replace('.', ',')} s<small>${o.opt && o.opt < 900 ? 'temps accordé : ' + Math.round(o.opt) + ' s' : 'temps'}</small>`);
  set('c', o.count, v => $('count').textContent = v > 0 ? v : '');
  set('g', o.gait + '|' + (o.want || 0), () => { const l = $('gaitL'); l.textContent = GA[o.gait]; l.classList.toggle('ko', !!o.want && o.gait !== o.want); });
  set('s', Math.round(o.stam / 4), () => { const i = $('stam').firstElementChild; i.style.width = o.stam + '%'; i.style.background = o.stam < 25 ? 'var(--red)' : o.stam < 55 ? 'var(--gold)' : 'var(--ok)'; });
  if(o.kind === 'dressage'){ const x = rideCtx, m = x && x.moniteur && MON[x.moniteur];
    set('m', o.mi + '|' + (o.req || []).join(), () => { prof(m ? msrc(m.id) : null, o.move || 'Terminé !', o.move ? `Figure ${o.mi + 1} / ${o.mn}${o.want ? ' · ' + GA[o.want].toLowerCase() : ''}` : '', o.req); $('rNext').innerHTML = `${(o.notes || []).length}<small>figures notées</small>`; });
    set('dit', o.mi, () => { if(o.move && o.mi > 0) dit(o.move); });
    set('b', o.etr + (o.assis ? 'A' : 'E') + (o.mode || ''), () => { $('ract').querySelectorAll('[data-etr]').forEach(b => b.classList.toggle('on', b.dataset.etr === o.etr)); $('ract').querySelectorAll('[data-assis]').forEach(b => { b.classList.toggle('on', !!o.assis); b.textContent = o.assis ? '🪑 Trot assis ✓' : '🪑 Trot assis'; }); $('ract').querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', (b.dataset.mode || null) === (o.mode || null))); }); }
  else { set('p', o.kind + o.pen, () => $('rPen').innerHTML = `${o.pen}<small>points</small>`);
    set('ap', o.appel || 0, v => { const b = $('bJ'); b.classList.toggle('go', v === 2); b.classList.toggle('pret', v === 1); });
    set('n', o.kind + o.next, () => { $('rNext').innerHTML = o.lab ? `${o.lab}<small>${o.lab[0] === 'D' ? 'détente' : 'obstacle sur ' + (o.nb - (o.det || 0))}</small>` : `${Math.min(o.next + 1, o.nb)} / ${o.nb}<small>${o.kind === 'balade' ? 'balise' : 'obstacle'}</small>`;
      const x = rideCtx, m = x && x.moniteur && MON[x.moniteur]; if(o.kind === 'cso' && o.lab) prof(m ? msrc(m.id) : null, o.lab[0] === 'D' ? { D1:'Détente : les barres au sol, au trot, bien au milieu', D2:'Détente : le petit croisillon, au galop', D3:'Détente : le petit vertical, et on part sur le parcours' }[o.lab] : `Obstacle ${o.lab}${o.hNext ? ' : ' + Math.round(o.hNext * 100) + ' cm' : ''}. Bien droit : le bouton 🐎 devient orange à l'approche, puis vert : saute à ce moment-là !`); });
    if(o.dir != null){ $('arrow').firstElementChild.style.transform = `rotate(${(-o.dir * 180 / Math.PI).toFixed(0)}deg)`; } }
  const g = mapX, m = o.map; if(!m) return; const b = m.b, Wm = 264, sc = Math.min(Wm / (b[1] - b[0]), Wm / (b[3] - b[2])) * .94, X = x => Wm / 2 - (x - (b[0] + b[1]) / 2) * sc, Yf = z => Wm - (Wm / 2 + (z - (b[2] + b[3]) / 2) * sc);
  g.clearRect(0, 0, Wm, Wm);
  if(m.path){ g.strokeStyle = '#ffb000'; g.lineWidth = 4; g.beginPath(); m.path.forEach(([x, z], i) => i ? g.lineTo(X(x), Yf(z)) : g.moveTo(X(x), Yf(z))); g.stroke(); }
  m.obs.forEach(([x, z, a, st, w]) => { g.save(); g.translate(X(x), Yf(z)); g.rotate(-a); g.fillStyle = st === 2 ? '#d7263d' : st === 1 ? '#9aa3ad' : '#1f3c88'; g.fillRect(-Math.max(7, w * sc / 2), -3, Math.max(14, w * sc), 6); g.restore(); });
  g.save(); g.translate(X(m.x), Yf(m.z)); g.rotate(-m.a); g.fillStyle = '#ffc928'; g.strokeStyle = '#143068'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(-8, 9); g.closePath(); g.fill(); g.stroke(); g.restore();
}
function rideEnd(res){
  if(rideCtx && rideCtx.type === 'concours') return finConcours(res);
  const co = rideCo, h = H[co.cheval], m = MON[co.moniteur], et = K.etoiles(res), F = S.fait[cle()] = S.fait[cle()] || {}, deja = F[co.c] != null, L = rideCtx && rideCtx.lecon;
  let bonus = '';
  if(L && et >= 2 && !S.dresOK.includes(L.id)){ S.dresOK.push(L.id); S.lecChoix = null; const n = K.LECONS[K.LECONS.indexOf(L) + 1]; bonus = `<p style="text-align:center;font-size:18px">📘 Leçon réussie ! ${n ? `La prochaine fois : <b>${n.n}</b>` : `Tu as fini toutes les leçons : ${e_('bravo, cavalier', 'bravo, cavalière')} de dressage !`}</p>`; }
  else if(L && et < 2) bonus = `<p style="text-align:center">On refera cette leçon : il faut 2 étoiles pour passer à la suivante.</p>`;
  if(co.disc === 'saut' && et >= 2 && !deja){ S.sauts = (S.sauts || 0) + 1; if(S.sauts % 2 === 0) bonus = '<p style="text-align:center;font-size:18px">⬆️ Bravo : la prochaine fois, les barres seront 5 cm plus haut !</p>'; }
  const aMoi = ['bombe', 'gants', 'boots', 'bottes', 'chaps', 'pantalon', 'polo', 'gilet'].filter(x => S.sac[x]).length, g = deja ? 0 : K.gain(et, aMoi);
  if(!deja || et > F[co.c]) F[co.c] = et; if(!deja){ S.n++; if(et >= 2) S.reussis++; } if(S.prep) S.prep.ok.cours = 1; save(); if(g) pieces(g);
  const bilan = { balade:et >= 3 ? 'Superbe balade, tu as suivi toutes les balises !' : 'Belle balade !', saut:res.pen === 0 && !res.elim ? 'Sans faute ! Quel parcours !' : `${res.pen || 0} points de pénalité : on retravaillera les abords.`, dressage:`${Math.round(res.pct || 0)} % : ${res.pct >= 70 ? 'très précis, bravo !' : 'on continue à travailler la précision.'}`, cross:res.elim ? 'Éliminée… ce n\'est pas grave, on recommencera !' : `${res.pen || 0} points : ${res.pen ? 'pas mal du tout !' : 'parfait !'}` }[co.disc];
  if(et >= 2){ sfx('bravo'); party(); }
  modal(`<h2>${et >= 2 ? '🏅' : '🐴'} Fin du cours</h2><div class="mon-bulle">${moniteurBulle(m.id, bilan)}</div><p style="text-align:center;font-size:30px" class="stars">${etoilesTxt(et)}</p>
    <p style="text-align:center">${deja ? 'Cours refait pour s\'entraîner (pas de pièces).' : `+ ${g} 🪙${aMoi ? ` (dont ${5 * aMoi} pour ta tenue à toi)` : ''}`}</p>${bonus}<div class="row c"><button class="pill go" id="fOk">Ramener ${h.n} 🥕</button></div>`);
  dit(bilan); $('fOk').onclick = () => { closeModal(); go('prep'); };
}
$('rQuit').onclick = () => { if(world) world.stop(); go(rideCtx && rideCtx.type === 'concours' ? 'concours' : 'prep'); };
function hold(id, on, off){ const b = $(id); const dn = e => { e.preventDefault(); audio(); b.classList.add('dn'); try{ b.setPointerCapture(e.pointerId); }catch(_){} on(); }, up = () => { if(!b.classList.contains('dn')) return; b.classList.remove('dn'); off && off(); }; b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up); }
let sL = false, sR = false; const steer = () => world && world.steer((sL ? 1 : 0) - (sR ? 1 : 0));
hold('bL', () => { sL = true; steer(); }, () => { sL = false; steer(); }); hold('bR', () => { sR = true; steer(); }, () => { sR = false; steer(); });
hold('bUp', () => world && world.gaitBy(1)); hold('bDn', () => world && world.gaitBy(-1)); hold('bJ', () => world && world.jump());
addEventListener('keydown', e => { if(cur !== 'ride' || !world) return; const k = e.key; if(k === 'ArrowLeft'){ sL = true; steer(); } else if(k === 'ArrowRight'){ sR = true; steer(); } else if(k === 'ArrowUp') world.gaitBy(1); else if(k === 'ArrowDown') world.gaitBy(-1); else if(k === ' ') world.jump(); });
addEventListener('keyup', e => { if(e.key === 'ArrowLeft'){ sL = false; steer(); } else if(e.key === 'ArrowRight'){ sR = false; steer(); } });

/* ---------- après le cours ---------- */
function apres(){ const co = coursPrep(), h = H[co.cheval], froid = K.hiver(), need = K.aSellerLecon(co.disc, co.ep.lecon);
  const L = ['desseller', ...(froid ? ['couverture'] : []), 'friandise', 'box'], fait = new Set();
  const draw = () => modal(`<h2>🥕 Après le cours</h2><p style="text-align:center">${h.n} a bien travaillé. Occupe-toi de lui :</p><div class="etapes">${L.map(x => `<button class="etape${fait.has(x) ? ' ok' : ''}" data-x="${x}"><span>${{ desseller:'🪑', couverture:'🧣', friandise:'🥕', box:'🏠' }[x]}</span><span><b>${{ desseller:'Desseller', couverture:'La couverture', friandise:'Une friandise', box:'Au box (ou au pré)' }[x]}</b><small>${{ desseller:'On enlève tout, du dernier posé au premier, et on range à la sellerie.', couverture:'Il fait froid en décembre : la couverture sur le dos, sangles fermées.', friandise:S.sac.carottes || S.sac.pommes || S.sac.friandises || S.sac.sucre ? 'Une friandise de ton sac, la main bien à plat.' : 'Ton sac est vide : un câlin à la place 💛', box:'De l\'eau fraîche, du foin, et au repos !' }[x]}</small></span></button>`).join('')}</div>`);
  const fini = x => { fait.add(x); if(fait.size === L.length){ closeModal(); valide('apres', `${h.n} est au repos. Merci, ${player} ! 🐴`); sfx('hennit'); S.prep = null; save(); setTimeout(() => go('affiche'), 1300); } else { draw(); brancher(); } };
  const brancher = () => $('mBox').querySelectorAll('[data-x]').forEach(b => b.onclick = () => { const x = b.dataset.x, i = L.indexOf(x); if(fait.has(x)) return;
    if(L.slice(0, i).some(y => !fait.has(y))){ sfx('ko'); toast('Dans l\'ordre !'); return; }
    if(x === 'desseller'){ closeModal(); harn({ mode:'desseller', h, disc:co.disc, lecon:co.ep.lecon, onDone(){ fini(x); }, onClose(){ draw(); brancher(); } }); return; }
    if(x === 'couverture'){ closeModal(); harn({ mode:'couverture', h, onDone(){ toast(`${h.n} a chaud sous sa couverture 🧣`); fini(x); }, onClose(){ draw(); brancher(); } }); return; }
    if(x === 'friandise'){ const fr = K.FRIANDISES.find(k => S.sac[k]); if(fr) donne(fr, h.id); else { sfx('ok'); toast(`${h.n} adore les câlins 💛`); } } else if(x === 'box') sfx('sabots');
    fini(x); });
  draw(); brancher(); }

/* ---------- le bénévolat (06/12) ---------- */
const benevFait = id => S.benev && S.benev.cle === cle() && S.benev.fait[id];
function renderBenev(){
  $('benevL').innerHTML = `<div class="mon-bulle">${moniteurBulle('hedi', 'Tu veux nous aider ? Chaque travail est payé, une fois par jour. Merci, ça nous rend bien service !')}</div>
    <div class="eplist" style="margin-top:10px">${K.BENEVOLAT.map(b => `<button class="ep${benevFait(b.id) ? ' lock' : ''}" data-b="${b.id}"><span>${b.ic}</span><div><b>${b.n}</b><small>${b.d}</small></div><div class="prix">${benevFait(b.id) ? '✓ fait' : '+ ' + b.paie + ' 🪙'}</div></button>`).join('')}</div>`;
  $('benevL').querySelectorAll('[data-b]').forEach(x => x.onclick = () => { const id = x.dataset.b; if(benevFait(id)){ sfx('ko'); toast('Déjà fait aujourd\'hui, merci ! Reviens demain 🙂'); return; } sfx('tap'); benev(id); }); }
function benev(id){
  if(id === 'pansage'){ const club = K.TOUS.filter(h => h.club), h = club[K.hash('benev' + cle()) % club.length]; benevH = h.id; toast(`${h.n} s'est roulé dans la boue… À toi de jouer !`, 3000); ouvreEcurie(h.ec, h.id, true); return; }
  const chevaux = K.chevauxANourrir(cle()).map(i => ({ id:i, n:H[i].n, box:H[i].box, ec:H[i].ec, ration:K.ration(H[i]) }));
  travail(id, { IMG, hsrc, chevaux, sfx, toast, dit, onFin(){ payeBenev(id); }, onClose(){ renderBenev(); } });
  dit({ crottins:'Pique les crottins avec la fourche et mets-les dans la brouette.', sable:'D\'abord le sable neuf, puis la herse partout.', nourrir:'Lis bien le tableau des rations.' }[id]); }
function payeBenev(id){ if(!S.benev || S.benev.cle !== cle()) S.benev = { cle:cle(), fait:{} }; S.benev.fait[id] = 1; const b = K.BV[id]; pieces(b.paie); save(); sfx('bravo'); party(24); go('benevolat');
  modal(`<h2>🙋 Merci !</h2><div class="mon-bulle">${moniteurBulle('hedi', `${b.n} : du beau travail. Voici ta paie !`)}</div><p style="text-align:center;font-size:26px">+ ${b.paie} 🪙</p><div class="row c"><button class="pill go" id="mx">Avec plaisir</button></div>`); $('mx').onclick = closeModal; }

/* ---------- les concours (06/12) : s'inscrire, choisir son cheval, seller, monter, le classement et les flots ---------- */
const concDuJour = () => K.concours(cle(), niv()), etatConc = id => (S.conc[cle()] || {})[id];
function renderConcours(){ const L = concDuJour();
  $('concL').innerHTML = `<div class="mon-bulle">${moniteurBulle('karim', `Concours du jour à <b>${L[0].lieu}</b>. On s'inscrit au secrétariat (l'engagement se paie), et les 3 premiers gagnent un flot et des pièces !`)}</div>
    <p style="margin:8px 4px;color:var(--navy2)">Tes flots : 🥇 ${S.flots.or} · 🥈 ${S.flots.argent} · 🥉 ${S.flots.bronze}</p>
    <div class="eplist">${L.map(k => { const e = etatConc(k.id), lock = niv() < k.minNiv;
      return `<div class="ep${lock ? ' lock' : ''}"><span>${k.ic}</span><div><b>${k.n}</b><small>${k.eng} 🪙 d'engagement · prix : ${k.prix.join(' / ')} 🪙 · 8 partants</small>${e && e.place ? `<small><b>${['', '🥇', '🥈', '🥉'][e.place] || ''} ${e.place}${e.place === 1 ? 're' : 'e'} place</b></small>` : ''}</div>
        <div>${lock ? '<small>🔒 niveau ' + k.minNiv + '</small>' : e && e.place ? '✓' : e ? `<button class="pill go" data-monte="${k.id}">Monter 🐴</button>` : `<button class="pill sun" data-ins="${k.id}">S'inscrire</button>`}</div></div>`; }).join('')}</div>`;
  $('concL').querySelectorAll('[data-ins]').forEach(b => b.onclick = () => inscrit(b.dataset.ins));
  $('concL').querySelectorAll('[data-monte]').forEach(b => b.onclick = () => choixCheval(b.dataset.monte)); }
function inscrit(id){ const k = concDuJour().find(x => x.id === id); if(S.pieces < k.eng){ sfx('ko'); toast(`Il faut ${k.eng} pièces pour l'engagement : fais un cours ou du bénévolat`, 3000); return; }
  modal(`<h2>📝 Inscription</h2><p style="text-align:center"><b>${k.n}</b><br>${k.lieu}<br>Engagement : ${k.eng} 🪙</p><div class="row c"><button class="pill" id="mx">Annuler</button><button class="pill go" id="mok">Je m'inscris</button></div>`);
  $('mx').onclick = closeModal; $('mok').onclick = () => { pieces(-k.eng); (S.conc[cle()] = S.conc[cle()] || {})[id] = { inscrit:1 }; save(); closeModal(); sfx('ok'); toast(e_('Inscrit', 'Inscrite') + ' ! Ton numéro de dossard : ' + (100 + K.hash(player + id) % 300)); renderConcours(); }; }
function chevauxConc(k){ const P = K.profil(player), club = K.TOUS.filter(h => h.club && h.t >= P.tMin && h.t <= P.tMax); return [...club].sort((a, b) => K.hash(cle() + k.id + a.id) - K.hash(cle() + k.id + b.id)).slice(0, 3); }
function choixCheval(id){ const k = concDuJour().find(x => x.id === id), L = chevauxConc(k);
  modal(`<h2>🐴 Quel cheval ?</h2><p style="text-align:center;margin:0">Le club te prête un cheval pour ${k.n}.</p><div class="pchoix">${L.map(h => `<button data-h="${h.id}"><img src="${hsrc(h.id)}" alt=""><b>${h.n}</b><small>${h.race}</small></button>`).join('')}</div><div class="row c"><button class="pill" id="mx">Annuler</button></div>`);
  $('mx').onclick = closeModal;
  $('mBox').querySelectorAll('[data-h]').forEach(b => b.onclick = () => { const h = H[b.dataset.h]; closeModal(); sfx('hennit');
    harn({ mode:'seller', h, disc:k.disc, onDone(){ toast(`${h.n} est prêt : en piste !`); lanceRide({ type:'concours', k, h, disc:k.disc, ep:k.ep, moniteur:null }); }, onClose(){ renderConcours(); } }); }); }
function finConcours(res){ const x = rideCtx, k = x.k, et = K.etoiles(res), rank = res.elim ? 3 : res.rank == null ? 3 : res.rank, place = K.place(rank, cle() + k.id + player), g = K.prixPlace(place, k.prix);
  (S.conc[cle()] = S.conc[cle()] || {})[k.id] = { place, et }; if(place <= 3) S.flots[K.FLOT[place]] = (S.flots[K.FLOT[place]] || 0) + 1; pieces(g); save();
  const cl = [...k.rivaux]; cl.splice(place - 1, 0, (player || 'Toi') + ' (' + x.h.n + ')');
  if(place <= 3){ sfx('bravo'); party(); }
  const det = res.kind === 'dressage' ? `${Math.round(res.pct || 0)} %` : res.elim ? 'éliminée' : `${res.pen || 0} point${(res.pen || 0) > 1 ? 's' : ''}`;
  modal(`<h2>${['', '🥇', '🥈', '🥉'][place] || '🏇'} ${place}${place === 1 ? 're' : 'e'} place !</h2><p style="text-align:center;margin:0">${k.n} · ${det}</p>
    ${place <= 3 ? `<div class="medal">🏵️</div><p style="text-align:center;margin:0">Le flot ${['', 'd\'or', 'd\'argent', 'de bronze'][place]} est accroché au filet de ${x.h.n} !</p>` : ''}
    <div class="tableau"><h3>Le classement</h3><table>${cl.map((n, i) => `<tr${i === place - 1 ? ' style="color:var(--red);font-weight:800"' : ''}><td>${i + 1}</td><td>${esc(n)}</td></tr>`).join('')}</table></div>
    <p style="text-align:center;font-size:22px">+ ${g} 🪙</p><div class="row c"><button class="pill go" id="mx">Retour au secrétariat</button></div>`);
  dit(place <= 3 ? `Bravo ! ${place === 1 ? 'Première' : place === 2 ? 'Deuxième' : 'Troisième'} place !` : `${place}e place. On s'entraîne et on revient !`);
  $('mx').onclick = () => { closeModal(); go('concours'); }; }

/* ---------- démarrage ---------- */
(async () => { const p = window.Famille && Famille.player(); if(p) await setPlayer(p); else { S = fresh(); renderWho(); }
  window.__khayl = { get S(){ return S; }, K, go, aff, commencePrep, valide, ouvreEcurie, ouvreSellerie, monte, rideEnd, donne, get world(){ return world; }, get ph(){ return ph; }, harn, benev, payeBenev, reset, choixLecon, lanceRide, concDuJour, etape }; })();
