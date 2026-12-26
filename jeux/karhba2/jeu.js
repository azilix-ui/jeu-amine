/* Karhba 2 — la course moderne : les menus, le garage, la carte et la route qui arrive, les commandes, les voix, la sauvegarde.
   Les règles et les 25 mondes du tour de Tunisie sont ceux de Karhba ; la Coupe des Aventuriers (24/12) ajoute 15 mondes, seulement ici (../karhba/regles.js, circuits.js, parcours.js, rallye.js) ; le dessin 3D est dans rendu.js,
   les voitures dans voitures.js, les sons dans sons.js. */
import { CIRCUITS, CIRCUITS2, course, pas, rang, tourDe, segDe, construit, prochainVirage, meteo, obX, conseil, SEG, VMAX, KMH, etoiles } from '../karhba/regles.js';
import { EFFETS, tire, applique } from '../karhba/parcours.js';
import { Rallye } from '../karhba/rallye.js';
import { MODELES, PEINTURES, modele, peinture, jauges } from './voitures.js';
import { Rendu, SOLS } from './rendu.js';
import { Sons } from './sons.js';

const $ = id => document.getElementById(id);
const IMG = new URL('./img/', import.meta.url).href, AV = new URL('../avatars/', import.meta.url).href;
const store = { get(k, d){ try{ const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); }catch(e){ return d; } }, set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} } };
let REN = null; try{ REN = new Rendu(); $('scene').prepend(REN.cv); }catch(e){ console.error(e); $('sans3d').hidden = false; }

/* ---------- la mise en page : la scène garde le format 16/9, le tableau de bord prend la place à côté (ou dessous, tablette debout) ---------- */
const CV2 = {};
function taille(){ const w = innerWidth, h = innerHeight, g = 8, put = (id, x, y, a, b) => { const e = $(id).style; e.left = x + 'px'; e.top = y + 'px'; if(a) e.width = a + 'px'; if(b) e.height = b + 'px'; };
  const cb = Math.max(70, Math.min(112, Math.min(w, h) * .15)); $('course').style.setProperty('--cb', cb + 'px'); const nD = $('bA').hidden ? 2 : 3, lD = nD * cb + (nD - 1) * 12;
  if(w > h * 1.05){ const t = Math.max(168, Math.min(340, w * .235)), sw = Math.min(w - t - 3 * g, (h - 2 * g) * 16 / 9), sh = sw * 9 / 16, x0 = Math.max(g, (w - sw - t - g) / 2), reste = h - sh - 2 * g;
    put('scene', x0, g, sw, sh); put('tableau', x0 + sw + g, g, t, h - 2 * g); $('tableau').classList.remove('large');
    const y = reste > cb + 10 ? g + sh + Math.min(26, (reste - cb) / 2) : h - cb - g - 4; put('ctlG', x0 + 8, y); put('ctlD', x0 + sw - lD - 8, y); }
  else { const sw = w - 2 * g, sh = sw * 9 / 16, bas = cb + 22, th = Math.min(480, h - sh - bas - 3 * g); put('scene', g, g, sw, sh); put('tableau', g, sh + 2 * g, sw, Math.max(150, th)); $('tableau').classList.add('large'); const y = Math.min(h - cb - 12, sh + Math.max(150, th) + 3 * g + 12); put('ctlG', 12, y); put('ctlD', w - lD - 12, y); }
  if(REN && !$('course').hidden){ const s = $('scene'); if(REN.cv.parentElement !== s) s.prepend(REN.cv); REN.taille(s.clientWidth, s.clientHeight); }
  for(const id of ['carte', 'devant']){ const c = $(id), r = c.parentElement.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); if(!r.width) continue; c.width = Math.round(r.width * k); c.height = Math.round(r.height * k); CV2[id] = { g:c.getContext('2d'), w:r.width, h:r.height, k }; }
  fondCarte = null; }
addEventListener('resize', () => { taille(); if($('garage').classList.contains('on')) tailleG(); });

/* ---------- les couleurs de la petite route (à côté de la scène) et des voitures ---------- */
const COULEURS = Object.fromEntries(PEINTURES.map(p => [p.id, [p.c]]));
const TERRE = { herbe:'#71893f', plage:'#d6c49c', terre:'#b08e62', sable:'#d9ad60', neige:'#e8eff5', sel:'#efe3e4', pave:'#b8a88f' };
const PETIT = c => ({ herbe:TERRE[SOLS[c.id][0]], route:c.heure === 'midi' || c.heure === 'sel' ? '#8a8172' : '#5b5c62' });

/* ---------- les sons ---------- */
let sonOn = store.get('karhba-son', true), musOn = store.get('karhba2-musique', true);
const SO = new Sons(sonOn, musOn), audio = () => SO.audio(), bip = (f, d, t, v) => SO.bip(f, d, t, v), bruit = (d, v, f) => SO.souffle(d, v, f);
const moteurStop = () => SO.silence(), moteurDemarre = () => {};
function setSon(on){ sonOn = on; store.set('karhba-son', on); SO.regle(on, musOn); $('oSon').textContent = on ? '🔊 Son' : '🔇 Son coupé'; $('oSon').classList.toggle('on', on); $('bSon').textContent = on ? '🔊' : '🔇'; }
function setMus(on){ musOn = on; store.set('karhba2-musique', on); SO.regle(sonOn, on); $('oMus').textContent = on ? '🎵 Musique' : '🎵 Sans musique'; $('oMus').classList.toggle('on', on); }

/* ---------- les voix : commentaire en arabe par défaut, ou en français ---------- */
let langue = store.get('karhba-langue', 'ar'), dernierDit = 0;
function dit(fr, ar, prio){ const now = performance.now(); if(!prio && now - dernierDit < 2200) return; dernierDit = now;
  if(window.FamilleVoix && !FamilleVoix.on()) return; try{ const u = new SpeechSynthesisUtterance(langue === 'ar' ? ar : fr); u.lang = langue === 'ar' ? 'ar-SA' : 'fr-FR'; u.rate = 1.05; speechSynthesis.cancel(); speechSynthesis.speak(u); }catch(e){} }

/* ---------- le joueur et sa sauvegarde ---------- */
let joueur = null, sv = null;
const cle = () => 'karhba2:' + joueur;
const neuf = () => ({ t:0, v:2, best:{}, auto:true, rallye:{}, voit:'rih', coul:'rouge' });
/** relit une sauvegarde : l'objet vide revient de PHP en liste ; les 3 circuits du 22/12 gardent leurs étoiles (mais pas leur temps : les pistes ont changé) */
function propre(d){ const s = Object.assign(neuf(), d); if(!s.best || Array.isArray(s.best)) s.best = {}; if(!s.rallye || Array.isArray(s.rallye)) s.rallye = {}; if(d && !d.v) for(const k in s.best) s.best[k] = { etoiles:s.best[k].etoiles || 0 }; s.v = 2; return s; }
/** une autre tablette : on garde le meilleur des deux, aucune étoile perdue */
function fusionne(d){ let change = false; for(const k in d.best){ const a = sv.best[k], b = d.best[k]; if(!a){ sv.best[k] = b; change = true; } else { const e = Math.max(a.etoiles || 0, b.etoiles || 0), t = Math.min(a.temps || 1e9, b.temps || 1e9); if(e !== (a.etoiles || 0) || (t < 1e9 && t !== a.temps)){ a.etoiles = e; if(t < 1e9) a.temps = t; change = true; } } } for(const k in d.rallye) if((d.rallye[k] || 0) > (sv.rallye[k] || 0)){ sv.rallye[k] = d.rallye[k]; change = true; } if((d.t || 0) > (sv.t || 0)){ sv.voit = d.voit; sv.coul = d.coul; change = true; } if(change) store.set(cle(), sv); }
/** les étoiles de la première Karhba comptent aussi pour ouvrir les voitures */
let vieilles = 0; const compte = d => d && d.best ? Object.values(d.best).reduce((a, x) => a + (x && x.etoiles || 0), 0) : 0;
const mesEtoiles = () => Math.max(vieilles, compte(sv)), libre = m => parent() || mesEtoiles() >= m.et;
async function setJoueur(n){ joueur = n; sv = propre(store.get(cle(), {})); choix = premier(); vieilles = compte(store.get('karhba:' + n, null));
  if(window.Famille && Famille.track){ Famille.track('karhba2', n, [cle()]); Famille.load('karhba', n).then(r => { const d = r && r['karhba:' + n]; if(d && joueur === n){ vieilles = Math.max(vieilles, compte(d)); carteVoiture(); } }).catch(() => {}); try{ const r = await Famille.load('karhba2', n), d = r && r[cle()]; if(d && joueur === n){ fusionne(propre(d)); if($('menu').classList.contains('on')) choix = premier(); } }catch(e){} }
  $('qui').innerHTML = `<img src="${AV}${n.toLowerCase()}.webp" alt="" onerror="this.remove()">${n}`; autoTxt(); if($('menu').classList.contains('on')) menu(); }
function sauve(){ sv.t = Date.now(); store.set(cle(), sv); }
async function choisit(){ if(!window.Famille) { await setJoueur('Invité'); return; }
  const n = await Famille.choosePlayer({ title:'Qui conduit ?', cancel:!!joueur, extra:[{ name:'Anis', color:'#0f766e', emoji:'🧔' }, { name:'Imen', color:'#b4235a', emoji:'👩' }], avatar:k => `<img src="${AV}${k.name.toLowerCase()}.webp" alt="">` });
  if(n) await setJoueur(n); }

/* ---------- le menu : les 40 mondes, en deux onglets ---------- */
let choix = 0;
const parent = () => /^(anis|imen)$/i.test(joueur || '');   // papa et maman peuvent essayer tous les mondes
const MONDES = CIRCUITS.concat(CIRCUITS2), NT = CIRCUITS.length, coupe = i => i >= NT;   // le tour de Tunisie (25), puis la Coupe des Aventuriers (15), ouverte tout de suite
const debut = i => i === 0 || i === NT, ouvert = i => debut(i) || !!(sv && (sv.best[MONDES[i - 1].id] || sv.best[MONDES[i].id])) || parent();
let onglet = 0;
const premier = () => { const i = MONDES.findIndex((c, i) => !sv.best[c.id] && (debut(i) || sv.best[MONDES[i - 1].id])); return i < 0 ? 0 : i; };
function autoTxt(){ $('oAuto').classList.toggle('on', sv.auto !== false); $('oAuto').textContent = sv.auto !== false ? '⚡ La voiture accélère toute seule' : '⬆ J\'accélère moi-même'; $('oAidee').hidden = !/^amine$/i.test(joueur || ''); $('oAidee').classList.toggle('on', !!sv.aidee); $('oAidee').textContent = sv.aidee ? '🧸 Conduite aidée' : '🧸 Je conduis tout seul'; }
function onglets(){ const n = (a, b) => MONDES.slice(a, b).filter(c => sv && sv.best[c.id]).length, a = n(0, NT), b = n(NT); $('onglets').innerHTML = `<button data-o="0" class="${onglet ? '' : 'on'}"><b>🇹🇳 Le tour de Tunisie</b><small>${a} / ${NT} mondes</small></button><button data-o="1" class="${onglet ? 'on' : ''}"><b>🧭 La Coupe des Aventuriers</b><small>${b} / ${MONDES.length - NT} mondes</small>${b ? '' : '<em>NOUVEAU</em>'}</button>`; }
$('onglets').onclick = e => { const b = e.target.closest('[data-o]'); if(!b || +b.dataset.o === onglet) return; audio(); bip(660, .06); const o = +b.dataset.o, d = o ? NT : 0, f = o ? MONDES.length : NT; let i = MONDES.findIndex((c, i) => i >= d && i < f && !(sv && sv.best[c.id]) && ouvert(i)); choix = i < 0 ? d : i; menu(); if(o) dit('La Coupe des Aventuriers : quinze nouveaux mondes, avec des cadeaux et des tremplins !', 'كَأْسُ المُغَامِرِين: خَمْسَةَ عَشَرَ عَالَمًا جَدِيدًا، مَعَ الهَدَايَا وَمَنَصَّاتِ القَفْز!', true); };
function menu(){ ecran('menu'); SO.musique('menu'); carteVoiture(); onglet = coupe(choix) ? 1 : 0; onglets(); const d0 = onglet ? NT : 0;
  $('circuits').innerHTML = (onglet ? CIRCUITS2 : CIRCUITS).map((c, k) => { const i = k + d0, b = sv && sv.best[c.id], ok = ouvert(i), e = b ? b.etoiles || 0 : 0;
    return `<button class="circ ${i === choix ? 'on' : ''} ${ok ? '' : 'lock'}" data-c="${i}"><img src="${IMG}f_${c.id}.webp" alt="" loading="lazy"><span class="num">${i + 1}</span><span class="cd"><b>${c.n}</b><span class="et">${ok ? '★'.repeat(e) + '☆'.repeat(3 - e) : '🔒'}</span></span></button>`; }).join('');
  $('oLang').textContent = langue === 'ar' ? '🗣️ العربية' : '🗣️ Français'; infos(); const o = $('circuits').children[choix - d0]; if(o && choix - d0 > 5) o.scrollIntoView({ block:'center' }); }
function infos(){ const ra = sv && sv.rallye || {}; $('ralRec').textContent = ra.r180 || ra.r300 ? 'Ton record : ' + [ra.r180 && virg(ra.r180, 2) + ' km en 3 min', ra.r300 && virg(ra.r300, 2) + ' km en 5 min'].filter(Boolean).join(' · ') : ''; const c = MONDES[choix], b = sv && sv.best[c.id]; $('infos').innerHTML = `<b>${choix + 1}. ${c.ic} ${c.n}</b><small>${c.nv[0]}</small><small>${c.tours} tours${b && b.temps ? ' · ton record : ' + temps(b.temps) : ''}</small>`;
  const m = $('mini'), g = m.getContext('2d'); g.clearRect(0, 0, 208, 152); trait(g, construit(c), 208, 152, 14); }
$('circuits').onclick = e => { const b = e.target.closest('[data-c]'); if(!b) return; audio(); const i = +b.dataset.c; if(!ouvert(i)){ bip(160, .2); dit('Finis d\'abord le monde d\'avant.', 'أَكْمِلِ العَالَمَ السَّابِقَ أَوَّلًا', true); return; } choix = i; bip(660, .06); document.querySelectorAll('.circ').forEach(x => x.classList.toggle('on', +x.dataset.c === i)); infos(); dit(MONDES[i].n + '. ' + MONDES[i].nv[0], MONDES[i].ar + '. ' + MONDES[i].nv[1], true); };
$('oAide').onclick = () => { $('aide').hidden = !$('aide').hidden; };
$('qui').onclick = () => choisit();
$('oAuto').onclick = () => { if(!sv) return; sv.auto = sv.auto === false; sauve(); autoTxt(); };
$('oAidee').onclick = () => { if(!sv) return; sv.aidee = !sv.aidee; sauve(); autoTxt(); if(sv.aidee) dit('La voiture t\'aide à rester sur la route.', 'السَّيَّارَةُ تُسَاعِدُك', true); else dit('C\'est toi qui conduis !', 'أَنْتَ السَّائِق!', true); };
$('oLang').onclick = () => { langue = langue === 'ar' ? 'fr' : 'ar'; store.set('karhba-langue', langue); menu(); dit('Le commentaire sera en français', 'سَيَكُونُ التَّعْلِيقُ بِالعَرَبِيَّة', true); };
$('oSon').onclick = () => { audio(); setSon(!sonOn); };
$('oMus').onclick = () => { audio(); setMus(!musOn); };
$('go').onclick = () => depart();
function ecran(id){ document.querySelectorAll('.ecran').forEach(e => e.classList.toggle('on', e.id === id)); $('course').hidden = !!id; }

/* ---------- le garage : choisir sa voiture et sa couleur ---------- */
let gm = 0, gc = 'rouge';
function carteVoiture(){ if(!sv){ $('maV').innerHTML = '<span style="padding-left:10px"><b>Qui conduit ?</b><small>Choisis ton pilote pour retrouver sa voiture</small></span><em>👋 Choisir</em>'; return; } const m = modele(sv.voit); $('maV').innerHTML = `<img src="${IMG}g_${m.id}_${m.fixe || sv.coul}.webp" alt="" onerror="this.style.visibility='hidden'"><span><b>${m.n} <i lang="ar">${m.ar}</i></b><small>${m.fixe ? m.t : peinture(sv.coul).n}</small></span><em>🔧 Le garage</em>`; }
function tailleG(){ const z = $('plateau'); if(!REN) return; if(REN.cv.parentElement !== z) z.prepend(REN.cv); REN.taille(z.clientWidth, z.clientHeight); }
async function garage(){ if(!joueur){ await choisit(); if(!joueur) return; } gm = Math.max(0, MODELES.findIndex(m => m.id === sv.voit)); gc = sv.coul; ecran('garage'); SO.joue('garage', .4); tailleG(); rendG(true); }
function rendG(neuve){ const m = MODELES[gm], ok = libre(m); if(neuve){ $('gCharge').hidden = false; REN && REN.montre(m.id, gc).then(b => { if(b) $('gCharge').hidden = true; }).catch(() => { $('gCharge').textContent = 'Cette voiture ne s\'affiche pas'; }); } else REN && REN.montre(m.id, gc);
  $('gNom').innerHTML = `${m.n} <i lang="ar">${m.ar}</i>`; $('gTexte').textContent = m.t; $('gJauges').innerHTML = jauges(m).map(([n, x]) => `<div><span>${n}</span><b>${'<i></i>'.repeat(x)}${'<u></u>'.repeat(5 - x)}</b></div>`).join('');
  $('gCoul').innerHTML = m.fixe ? `<p>${m.fixeT}</p>` : PEINTURES.map(p => `<button data-p="${p.id}" class="${p.id === gc ? 'on' : ''}" style="--p:${p.c}" aria-label="${p.n}"></button>`).join('');
  const dl = $('gListe').scrollLeft; $('gListe').innerHTML = MODELES.map((q, i) => `<button data-m="${i}" class="${i === gm ? 'on' : ''} ${libre(q) ? '' : 'lock'}"><img src="${IMG}g_${q.id}.webp" alt="${q.n}" onerror="this.style.visibility='hidden'">${libre(q) ? '' : `<small>🔒 ${q.et} ★</small>`}</button>`).join('');
  $('gListe').scrollLeft = dl; if(neuve){ const z = $('gListe'), o = z.children[gm]; if(o) z.scrollLeft = o.offsetLeft - z.offsetLeft - (z.clientWidth - o.offsetWidth) / 2; }
  const b = $('gOk'); b.disabled = !ok; b.textContent = ok ? '✔ Je prends celle-là' : `🔒 Encore ${m.et - mesEtoiles()} ★`; }
$('maV').onclick = () => { audio(); garage(); }; $('gRetour').onclick = () => menu();
const voisin = s => { gm = (gm + s + MODELES.length) % MODELES.length; bip(520, .06); rendG(true); dit(...MODELES[gm].dit, true); }; $('gG').onclick = () => voisin(-1); $('gD').onclick = () => voisin(1);
$('gListe').onclick = e => { const b = e.target.closest('[data-m]'); if(b && +b.dataset.m !== gm){ gm = +b.dataset.m; bip(520, .06); rendG(true); dit(...MODELES[gm].dit, true); } };
$('gCoul').onclick = e => { const b = e.target.closest('[data-p]'); if(b){ gc = b.dataset.p; SO.joue('peinture', .3, () => bruit(.3, .1, 2600)); rendG(); } };
$('gKlax').onclick = () => { audio(); SO.joue(MODELES[gm].klaxon, .7, () => bip(420, .35, 'square', .15)); };
$('gOk').onclick = () => { const m = MODELES[gm]; if(!libre(m)) return; sv.voit = m.id; sv.coul = gc; sauve(); SO.joue(m.klaxon, .6, () => bip(420, .3, 'square', .15)); menu(); };
{ const z = $('plateau'); let x0 = 0; z.addEventListener('pointerdown', e => { if(e.target.closest('button') || !REN) return; x0 = e.clientX; REN.tire = true; REN.anV = 0; try{ z.setPointerCapture(e.pointerId); }catch(_){} }); z.addEventListener('pointermove', e => { if(!REN || !REN.tire) return; const d = e.clientX - x0; x0 = e.clientX; REN.an += d * .011; REN.anV = d * .4; }); const f = () => { if(REN) REN.tire = false; }; z.addEventListener('pointerup', f); z.addEventListener('pointercancel', f); }
/** les adversaires : cinq autres modèles, toujours les mêmes dans un monde */
function parc(C){ const L = MODELES.filter(m => m.id !== C.voit), k = C.c.rallye ? C.c.seed % 7 : MONDES.indexOf(C.c); C.rivaux.forEach((r, i) => { if(!r.voit) r.voit = L[(i * 5 + k) % L.length].id; }); }
const temps = t => { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); };

/* ---------- la course ---------- */
let C = null, pause = false, cam = { off:0, ciel:0 }, msgT = 0;
const K = { gauche:false, droite:false, accel:false, frein:false, turbo:false };
async function depart(){ audio(); if(!joueur){ await choisit(); if(!joueur) return; }
  demarre(MONDES[choix], { nom:joueur, auto:sv.auto !== false, aidee:!!sv.aidee, voiture:modele(sv.voit), voit:sv.voit, peint:sv.coul }); }
/** on part quand le décor et la voiture sont chargés (en ligne, l'heure du serveur commande : on n'attend pas) */
function demarre(c, o){ C = course(c, o); const K0 = C; C.voit = o.voit || 'rih'; C.coul = o.coul || o.peint || 'rouge'; if(!o.autres) C.rivaux.forEach((r, i) => { r.coul = PEINTURES.map(p => p.id).filter(k => k !== C.coul)[i]; }); parc(C); pause = false; $('pause').classList.remove('on'); C.dits = {}; hudC = {}; dernierChiffre = 4; $('msg').classList.remove('on'); sync = true;
  $('bA').hidden = C.auto; ecran(null); taille(); moteurStop(); const m = modele(C.voit); SO.musique('musique'); SO.prepare([m.moteur, m.klaxon, 'derape', 'gravier', 'turbo', 'choc', 'splash', 'passe', 'foule', 'pluie']); C.attend = true; $('charge').hidden = false; $('charge').firstElementChild.textContent = c.ic + ' ' + c.n;
  const pret = REN ? REN.prepare(C) : Promise.resolve(); const go = () => { if(C === K0){ C.attend = false; $('charge').hidden = true; } }; pret.then(go, go); if(o.net || o.autres) setTimeout(go, 1500); return C; }
/* ---------- le Grand Rallye : seul contre la machine, ou en ligne (rallye.js) ---------- */
const TETE = /^(essil|salma|amine|anis|imen|nour|yasmine|far[eè]s)$/i;
const RAL = new Rallye({ joueur:() => joueur, tete:n => n && TETE.test(n) ? '/jeux/avatars/' + (/^[nyf]/i.test(n) ? 'reel/' : '') + n.toLowerCase().replace('è', 'e') + '.webp' : '', ecran:id => ecran(id), menu:() => menu(), choisit:() => choisit(), dit, message:t => message(t, 1.8),
  lance:o => { demarre({ id:'rallye', rallye:true, n:'Le Grand Rallye rigolo', ic:'🎪', tours:1, vit:1, duree:o.duree, seed:o.seed, heure:'jour' }, { nom:joueur, auto:sv.auto !== false, aidee:!!sv.aidee, voiture:modele(sv.voit), voit:sv.voit, peint:sv.coul, autres:o.autres, place:o.place, coul:o.coul }); if(o.t0){ C.t0 = o.t0; C.t = Math.min(-.1, (Date.now() - o.t0) / 1000); setTimeout(() => RAL.envoie({ k:'auto', v:sv.voit }), 900); } return C; },
  effet:(K1, q, e) => { const M = K1.moi; if(e.k === 'auto'){ if(MODELES.some(m => m.id === e.v)) q.voit = e.v; } else if(e.k === 'huile'){ const s = K1.R.S[Math.floor(e.d / SEG)]; if(s) s.obs.push({ k:'huile', x:+e.x || 0, w:.24 }); }
    else if(e.k === 'fx' && (e.a === RAL.client || e.a === '*') && !M.fini && EFFETS[e.f]){ const x = EFFETS[e.f]; if(applique(M, e.f)){ message(x.e + ' ' + x.n, 1.4); bip(260, .3, 'sawtooth', .12); if(e.f === 'envers') dit('Attention, tu conduis à l\'envers !', 'اِنْتَبِه، المِقْوَدُ بِالمَقْلُوب!', true); } else message('🫧 PROTÉGÉ !', 1.2); } } });
$('ralGo').onclick = () => { audio(); RAL.ouvre(); }; $('salonRetour').onclick = () => RAL.quitteSalon(); $('salonCorps').onclick = e => { audio(); RAL.clic(e); };
function ouvreCadeau(){ const M = C.moi, la = C.rivaux.filter(q => !q.parti), k = tire(rang(C), la.length + 1), x = EFFETS[k], av = q => q.d - (q.dep || 0), moi = M.d - (M.dep || 0), vise = (q, f) => { if(q.net) RAL.envoie({ k:'fx', f, a:q.client }); else applique(q, f === 'envers' ? 'escargot' : f); }; [880, 1174, 1568].forEach((f, i) => setTimeout(() => bip(f, .1, 'square', .08), i * 70));
  if(k === 'huile'){ const d = M.d - 4 * SEG, s = C.R.S[mod(Math.floor(d / SEG), C.R.S.length)]; if(s) s.obs.push({ k:'huile', x:M.x, w:.24 }); if(C.net) RAL.envoie({ k:'huile', d:Math.round(d), x:+M.x.toFixed(2) }); }
  else if(k === 'escargot'){ const q = la.filter(q => av(q) > moi).sort((a, b) => av(a) - av(b))[0]; if(q) vise(q, k); } else if(k === 'envers'){ const q = la.slice().sort((a, b) => av(b) - av(a))[0]; if(q) vise(q, k); }
  else if(k === 'saut'){ if(C.net) RAL.envoie({ k:'fx', f:'saut', a:'*' }); else { applique(M, 'saut'); la.forEach(q => applique(q, 'saut')); } } else applique(M, k);
  message(x.e + ' ' + x.n, 1.3); dit(x.fr, x.ar); }
function message(t, d = 1.2){ const m = $('msg'); m.textContent = t; m.classList.add('on'); msgT = d; }
function quitte(){ if(C && C.net) RAL.partir(); else if(C && C.duree) RAL.status = 'menu'; C = null; pause = false; $('pause').classList.remove('on'); moteurStop(); $('charge').hidden = true; menu(); }
/** en ligne, pas de pause (les autres roulent) : le même écran propose de rester ou de quitter */
function togglePause(){ if(!C || C.fin) return; pause = !pause; $('pause').classList.toggle('on', pause); $('pTitre').textContent = C.net ? 'QUITTER ?' : 'PAUSE'; $('pRep').textContent = C.net ? '▶ Je reste' : '▶ Reprendre'; $('pQuit').textContent = C.net ? '🚪 Quitter le rallye' : '🏠 Le menu'; if(pause && !C.net) moteurStop(); else moteurDemarre(); }
$('bPause').onclick = togglePause; $('pRep').onclick = togglePause; $('pQuit').onclick = quitte;
$('bSon').onclick = () => { audio(); setSon(!sonOn); if(sonOn && C) moteurDemarre(); };

const M0 = () => C.moi;
function evenements(){ const E = C.evts.slice(), c = C.c;
  for(const e of E){
    if(e === 'turbo'){ SO.joue('turbo', .7, () => bruit(.6, .2, 1600)); message('TURBO !', .9); dit('Turbo !', 'تُورْبُو!'); }
    else if(e === 'herbe'){ bruit(.25, .12, 300); if(!C.dits.herbe){ C.dits.herbe = 1; dit('Reviens sur la route !', 'اِرْجِعْ إِلَى الطَّرِيق!'); } }
    else if(e === 'huile'){ message('HUILE !', 1); dit('Attention, de l\'huile !', 'اِنْتَبِهْ، زَيْت!'); }
    else if(e === 'glace'){ message('GLACE !', 1); dit('Attention, ça glisse !', 'اِنْتَبِهْ، جَلِيد!'); }
    else if(e === 'flaque'){ SO.joue('splash', .7, () => bruit(.4, .16, 900)); message('SPLASH !', .8); }
    else if(e === 'sable'){ bruit(.4, .14, 500); }
    else if(e === 'cone' || e === 'choc'){ M0().choc = C.t; SO.joue('choc', .8, () => bip(90, .25, 'sawtooth', .2)); message('BOUM !', .7); }
    else if(e === 'pluie'){ message('🌧️ LA PLUIE !', 1.8); dit('Il pleut, la route glisse. Tourne doucement !', 'اِنَّهَا تُمْطِر، الطَّرِيقُ يَنْزَلِق!', true); }
    else if(e === 'nuit'){ message('🌙 LA NUIT TOMBE', 1.8); dit('La nuit tombe, on allume les phares.', 'حَلَّ اللَّيْل، أَشْعِلِ الأَضْوَاء.', true); }
    else if(e === 'cadeau') ouvreCadeau();
    else if(e === 'tremplin'){ [300, 420, 600].forEach((f, i) => setTimeout(() => bip(f, .12, 'triangle', .14), i * 60)); message('YOUPI !', .9); }
    else if(e === 'fleche'){ bruit(.4, .16, 1900); bip(980, .1); }
    else if(e === 'poule'){ [900, 700, 1000, 760].forEach((f, i) => setTimeout(() => bip(f, .06, 'square', .08), i * 70)); message('COT COT !', .8); }
    else if(e === 'mouton'){ bip(330, .5, 'sawtooth', .1); message('BÊÊÊ !', .9); dit('Attention au mouton !', 'اِنْتَبِهْ إِلَى الخَرُوف!'); }
    else if(e === 'pasteque'){ bruit(.35, .2, 500); message('SPLATCH ! 🍉', .9); }
    else if(e === 'ecrase') bruit(.2, .2, 300);
    else if(e === 'nid'){ SO.joue('choc', .5, () => bip(110, .15, 'square', .15), .8); message('BADABOUM !', .8); }
    else if(e === 'tonneau'){ SO.joue('choc', .7, () => bip(140, .2, 'sawtooth', .18), 1.4); message('UN TONNEAU !', .9); }
    else if(e === 'attaque'){ SO.joue('grosklaxon', .55, () => bip(300, .5, 'square', .14)); message('😤 ' + C.qui + ' attaque !', 1.6); dit(C.dits.att ? 'Attention, il arrive !' : 'Attention ! Un adversaire veut te pousser. Échappe-toi !', C.dits.att ? 'اِنْتَبِهْ، إِنَّهُ قَادِم!' : 'اِنْتَبِه! مُنَافِسٌ يُرِيدُ أَنْ يَدْفَعَك، اُهْرُبْ!', !C.dits.att); C.dits.att = 1; }
    else if(e === 'pousse'){ SO.joue('choc', .8, () => bip(90, .25, 'sawtooth', .2), 1.1); message('💥 POUSSÉ !', .9); }
    else if(e === 'repousse'){ bip(1500, .08, 'sine', .2); message('🛡️ RATÉ !', 1); }
    else if(e === 'pop'){ bip(1500, .08, 'sine', .2); message('🫧 POP !', .8); }
    else if(e === 'temps'){ const g = C.moi.rang; SO.joue('foule', .6); bip(1046, .3, 'square', .15); setTimeout(() => bip(1318, .4), 160); message('TERMINÉ !', 3); dit(g === 1 ? 'Terminé ! Tu es premier !' : 'Terminé ! Bravo, quel rallye !', g === 1 ? 'اِنْتَهَى! أَنْتَ الأَوَّل!' : 'اِنْتَهَى! أَحْسَنْت!', true); }
    else if(e === 'accrochage'){ SO.joue('choc', .5, () => bip(120, .18, 'sawtooth', .15), 1.2); }
    else if(e === 'chameau'){ message('🐪 !', 1.4); dit('Un chameau traverse la route !', 'جَمَلٌ يَعْبُرُ الطَّرِيق!', true); }
    else if(e === 'tour'){ bip(880, .15); message('TOUR ' + tourDe(C, C.moi.d) + '/' + C.tours, 1.4); dit('Deuxième tour', 'الدَّوْرَةُ الثَّانِيَة', true); }
    else if(e === 'dernier'){ bip(880, .15); bip(1320, .25); message('DERNIER TOUR !', 1.6); dit('Dernier tour !', 'الدَّوْرَةُ الأَخِيرَة!', true); }
    else if(e === 'arrivee'){ const r = C.moi.rang; SO.joue('foule', .6); bip(1046, .3, 'square', .15); setTimeout(() => bip(1318, .4), 160); message(r === 1 ? 'VICTOIRE !' : r + (r === 1 ? 'ER' : 'E') + ' !', 3);
      dit(r === 1 ? 'Victoire ! Tu es premier !' : `Arrivée ! Tu es ${r}e.`, r === 1 ? 'اِنْتِصَار! أَنْتَ الأَوَّل!' : 'وُصُول! أَحْسَنْت!', true); }
  }
}
// le décompte
let dernierChiffre = 4;
function decompte(){ const n = Math.ceil(-C.t); if(C.t < 0 && n !== dernierChiffre && n <= 3){ dernierChiffre = n; bip(440, .15); message(String(n), .8); if(n === 3) dit('Trois, deux, un… partez !', 'ثَلَاثَة، اِثْنَان، وَاحِد… اِنْطَلِق!', true); }
  if(C.t >= 0 && dernierChiffre !== 0){ dernierChiffre = 0; bip(880, .35); message('GO !', .9); } }

/* ---------- le tableau de bord : la carte de la piste, et la route qui arrive ---------- */
let fondCarte = null;
/** dessine la piste entière dans un cadre et rend la fonction (point → écran) */
function trait(g, R, w, h, m){ let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for(const p of R.pts){ x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  const k = Math.min((w - 2 * m) / (x1 - x0), (h - 2 * m) / (y1 - y0)), ox = (w - k * (x1 - x0)) / 2 - k * x0, oy = (h - k * (y1 - y0)) / 2 - k * y0, f = p => [p[0] * k + ox, p[1] * k + oy], ep = Math.max(5, Math.min(12, w / 24));
  const chemin = () => { g.beginPath(); R.pts.forEach((p, i) => { if(i % 3) return; const q = f(p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); }; g.lineJoin = 'round';
  chemin(); g.strokeStyle = '#fff'; g.lineWidth = ep + 3; g.stroke(); chemin(); g.strokeStyle = '#4d4760'; g.lineWidth = ep; g.stroke();
  g.lineWidth = ep; g.strokeStyle = '#ff3d7f'; let on = false; R.S.forEach((s, i) => { if(s.tunnel){ const q = f(s.p); if(!on){ g.beginPath(); g.moveTo(q[0], q[1]); on = true; } else g.lineTo(q[0], q[1]); } else if(on){ g.stroke(); on = false; } });   // le tunnel, en rose
  const a = R.pts[0], b = R.pts[4], n = Math.atan2(b[1] - a[1], b[0] - a[0]), q = f(a); g.save(); g.translate(q[0], q[1]); g.rotate(n); for(let i = 0; i < 4; i++) for(let c = 0; c < 2; c++){ g.fillStyle = (i + c) % 2 ? '#fff' : '#111'; const z = (ep + 8) / 4; g.fillRect((c - 1) * z, -((ep + 8) / 2) + i * z, z, z); } g.restore(); return f; }
const PIEGE = { nid:'#2c211e', tonneau:'#a0703c', cadeau:'#ff5fa2', fleche:'#3ff2ff', tremplin:'#ffd23f', mouton:'#ffffff', poule:'#ffffff', pasteque:'#2fae4a', huile:'#0d0b16', glace:'#bfe9ff', flaque:'#3f9fe0', sable:'#f0b850', cone:'#ff7a1a', pierre:'#b9b4c4' };
const mod = (a, n) => ((a % n) + n) % n;
/** dans le rallye, la piste est trop longue pour une carte : le classement en direct */
function classementDirect({ g, w, h, k }){ const M = C.moi, L = [{ n:joueur, d:M.d - M.dep, coul:C.coul, moi:true }, ...C.rivaux.map(q => ({ n:q.n, d:q.d - q.dep, coul:q.coul, parti:q.parti }))].sort((a, b) => (!!a.parti - !!b.parti) || b.d - a.d), e = Math.min(34, (h - 8) / L.length), tete = L[0].d, z = Math.min(15, e * .52); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w * k, h * k); g.setTransform(k, 0, 0, k, 0, 0); g.textBaseline = 'middle';
  L.forEach((q, i) => { const y = 4 + i * e; g.globalAlpha = q.parti ? .4 : 1; g.fillStyle = q.moi ? 'rgba(255,210,63,.28)' : 'rgba(255,255,255,.06)'; g.fillRect(4, y, w - 8, e - 3); g.fillStyle = COULEURS[q.coul][0]; g.fillRect(4, y, 6, e - 3); g.fillStyle = '#fff'; g.font = `800 ${z}px Nunito, sans-serif`; g.textAlign = 'left'; g.fillText(`${i + 1}. ${q.n}`, 15, y + e / 2 - 1, w - 80); g.textAlign = 'right'; g.fillText(i ? '-' + Math.max(0, Math.round((tete - q.d) / 180)) + ' m' : (Math.max(0, q.d) / 180000).toFixed(1) + ' km', w - 9, y + e / 2 - 1); }); g.globalAlpha = 1; g.textBaseline = 'alphabetic'; }
const ICO = { tonneau:'🛢️', cadeau:'🎁', mouton:'🐑', pasteque:'🍉', poule:'🐔', tremplin:'⏫', fleche:'⚡' };
function carte(){ const Z = CV2.carte; if(!Z || !C) return; if(C.c.rallye) return classementDirect(Z); const { g, w, h, k } = Z, R = C.R, N = R.S.length; 
  if(!fondCarte || fondCarte.R !== R){ const c = document.createElement('canvas'); c.width = w * k; c.height = h * k; const q = c.getContext('2d'); q.scale(k, k); const f = trait(q, R, w, h, 16); R.S.forEach(s => s.obs.forEach(o => { const p = f(s.p); q.fillStyle = PIEGE[o.k]; q.strokeStyle = '#fff'; q.lineWidth = 1.2; q.beginPath(); q.arc(p[0], p[1], 4.2, 0, 7); q.fill(); q.stroke(); })); fondCarte = { R, c, f }; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w * k, h * k); g.drawImage(fondCarte.c, 0, 0); g.setTransform(k, 0, 0, k, 0, 0);
  const pt = d => fondCarte.f(R.pts[mod(Math.floor(d / SEG), N)]), rond = (p, r, c, b) => { g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 2; g.strokeStyle = b; g.stroke(); };
  C.rivaux.forEach(r => rond(pt(r.d), 5, COULEURS[r.coul][0], '#1a0b2e')); rond(pt(C.moi.d), 8, COULEURS[C.coul][0], '#ffd23f'); }
/** la route qui arrive, vue du ciel : ma voiture en bas, le vrai tracé devant, les pièges et les autres à leur place sur la route */
function devant(){ const Z = CV2.devant; if(!Z || !C) return; const { g, w, h, k } = Z, R = C.R, N = R.S.length, M = C.moi, VUE = 120, i0 = Math.floor(M.d / SEG), a = R.pts[mod(i0, N)], b = R.pts[mod(i0 + 4, N)], cap = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, pasS = Math.hypot(R.pts[1][0] - R.pts[0][0], R.pts[1][1] - R.pts[0][1]), basY = h - 26, z = (basY - 6) / (VUE * pasS), dr = Math.max(17, Math.min(36, w * .125));
  g.setTransform(k, 0, 0, k, 0, 0); const P = PETIT(C.c.rallye ? CIRCUITS[R.S[mod(i0, N)].k] : C.c); g.fillStyle = P.herbe; g.fillRect(0, 0, w, h); const co = Math.cos(-cap), si = Math.sin(-cap);
  const f = d => { const u = d / SEG, i = Math.floor(u), t = u - i, p = R.pts[mod(i, N)], q = R.pts[mod(i + 1, N)], e = (M.d / SEG) - i0, ox = a[0] + (R.pts[mod(i0 + 1, N)][0] - a[0]) * e, oy = a[1] + (R.pts[mod(i0 + 1, N)][1] - a[1]) * e, x = p[0] + (q[0] - p[0]) * t - ox, y = p[1] + (q[1] - p[1]) * t - oy; return [w / 2 + (x * co - y * si) * z, basY + (x * si + y * co) * z]; };
  const L = []; for(let n = -14; n <= VUE + 30; n += 2) L.push(f(M.d + n * SEG)); const tr = (c, e) => { g.beginPath(); L.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.strokeStyle = c; g.lineWidth = e; g.stroke(); }; g.lineJoin = 'round'; tr('#fff', dr * 2 + 5); tr(P.route, dr * 2);
  g.setLineDash([6, 8]); g.lineDashOffset = (M.d / SEG) * pasS * z % 14; tr('rgba(255,255,255,.55)', 1.5); g.setLineDash([]);
  const pose = (d, x) => { const p = f(d), q = f(d + 2 * SEG), n = Math.atan2(q[1] - p[1], q[0] - p[0]); return [p[0] - Math.sin(n) * x * dr, p[1] + Math.cos(n) * x * dr, n]; };
  for(let n = -6; n < VUE + 20; n++){ const s = R.S[mod(i0 + n, N)]; s.obs.forEach(o => { if(o.pris !== undefined) return; const p = pose((i0 + n) * SEG, obX(o, C.t)); if(ICO[o.k]){ g.font = Math.round(dr * .62) + 'px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(ICO[o.k], p[0], p[1] + dr * .2); return; } const r = Math.max(5.5, o.w * dr); g.fillStyle = PIEGE[o.k]; g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); if(o.k === 'cone'){ g.moveTo(p[0], p[1] - 8); g.lineTo(p[0] + 7, p[1] + 6); g.lineTo(p[0] - 7, p[1] + 6); g.closePath(); } else g.ellipse(p[0], p[1], r, r * .8, 0, 0, 7); g.fill(); g.stroke(); }); if(s.chameau){ const p = pose((i0 + n) * SEG, 0); g.font = '20px sans-serif'; g.textAlign = 'center'; g.fillText('🐪', p[0], p[1]); } }
  const auto = (p, c, t) => { g.save(); g.translate(p[0], p[1]); g.rotate(p[2] + Math.PI / 2); g.fillStyle = c; g.strokeStyle = t === 2 ? '#ff2a2a' : t ? '#ffd23f' : '#1a0b2e'; g.lineWidth = t === 2 ? 4 : 2; g.beginPath(); g.rect(-6, -9, 12, 18); g.fill(); g.stroke(); g.restore(); };
  C.rivaux.forEach(r => { let e = mod(r.d - M.d + R.L / 2, R.L) - R.L / 2; if(e > -10 * SEG && e < (VUE + 10) * SEG) auto(pose(M.d + e, Math.max(-.85, Math.min(.85, r.x))), COULEURS[r.coul][0], r.rage > 0 ? 2 : 0); });
  auto(pose(M.d, Math.max(-1.3, Math.min(1.3, M.x))), COULEURS[C.coul][0], true);
  // l'état de la route, en bas
  const Q = C.ciel || meteo(C), et = [Q.pluie > .25 ? '🌧️ ça glisse' : Q.adh < .85 ? '❄️ ça glisse' : '', Q.nuit > .5 ? '🌙' : ''].filter(Boolean).join(' '); if(et){ g.font = '800 14px Nunito, sans-serif'; g.textAlign = 'left'; const l = g.measureText(et).width + 14; g.fillStyle = 'rgba(20,6,44,.82)'; g.fillRect(4, h - 28, l, 24); g.fillStyle = '#fff'; g.fillText(et, 11, h - 11); }
  // le panneau du prochain virage
  const v = prochainVirage(R, M.d, 170), s = Math.min(54, w * .28, h * .34); if(v){ const x = v.sens > 0 ? w - s - 6 : 6, y = 6, c = ['', '#2fa84a', '#ff8c1a', '#e3262f'][v.niveau]; g.globalAlpha = v.dist ? 1 : .95; g.fillStyle = c; g.beginPath(); g.roundRect ? g.roundRect(x, y, s, s, 10) : g.rect(x, y, s, s); g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke();
    g.save(); g.translate(x + s / 2, y + s / 2); g.scale(v.sens * s / 54, s / 54); g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); if(v.niveau === 3){ g.moveTo(-13, 17); g.lineTo(-13, -4); g.arc(-1, -4, 12, Math.PI, 0); g.lineTo(11, 6); g.stroke(); g.beginPath(); g.moveTo(1, 5); g.lineTo(21, 5); g.lineTo(11, 18); } else { const h2 = v.niveau === 2 ? -6 : -12; g.moveTo(-10, 17); g.quadraticCurveTo(-10, h2, 6, h2); g.stroke(); g.beginPath(); g.moveTo(5, h2 - 10); g.lineTo(5, h2 + 10); g.lineTo(18, h2); } g.fillStyle = '#fff'; g.fill(); g.restore(); g.globalAlpha = 1; } }

/* ---------- la boucle ---------- */
let last = performance.now(), sync = false;
function boucle(t){ requestAnimationFrame(boucle); const brut = (t - last) / 1000, dt = Math.min(.05, brut); last = t;
  if($('garage').classList.contains('on')){ if(REN) REN.dessineG(dt); return; }
  if(!C || $('course').hidden) return;
  if((C.net || !pause) && !C.attend){ const k = pause ? {} : Object.assign({}, K), un = d => { if(C.net) RAL.avance(C, d); pas(C, d, k); decompte(); evenements(); };
    if(C.t0){ let q = (Date.now() - C.t0) / 1000 - C.t, n = 0; while(q > .004 && n++ < 900 && !C.fin){ const d = Math.min(.034, q); un(d); q -= d; } } else un(dt);   // en ligne : l'heure du serveur fait foi, même si la tablette a ralenti
    sonsCourse(dt); if(C.fin && !C.finFaite){ C.finFaite = true; setTimeout(arrivee, C.duree ? 100 : 600); } }
  if(msgT > 0){ msgT -= dt; if(msgT <= 0) $('msg').classList.remove('on'); }
  if(REN && !C.attend){ REN.dessine(C, pause && !C.net ? 0 : dt, K, sync); sync = false; if(C.c.rallye) noms(); }
  hud(); carte(); devant(); }
requestAnimationFrame(boucle);
/** le moteur suit la vitesse ; les pneus crissent dans les virages serrés et sur l'huile ; le gravier, la pluie, les voitures qu'on croise */
function sonsCourse(dt){ const M = C.moi, X = M.fx || {}, v = M.v / VMAX, tu = M.turboT > 0 || X.fusee > 0 || X.boost > 0, s = segDe(C.R, M.d), dehors = Math.abs(M.x) > 1 && !(M.air > 0); if(C.fin) return SO.silence(); SO.moteur(modele(C.voit).moteur, C.t < 0 ? .12 + Math.max(0, Math.sin(C.t * 5)) * .12 : v, tu);
  const tourne = K.gauche !== K.droite, cr = M.glisse > 0 ? .3 : !dehors && tourne && v > .6 && Math.abs(s.curve) > 1.6 ? .1 * Math.min(1, Math.abs(s.curve) / 3) : Math.abs(M.derape || 0) > .8 && v > .4 ? .14 : 0; SO.boucle('derape', cr, .92 + v * .2); SO.boucle('gravier', dehors && v > .08 ? .3 * Math.min(1, v * 1.6) : 0, .7 + v * .6); SO.boucle('pluie', s.tunnel ? .03 : (C.ciel ? C.ciel.pluie : 0) * .3);
  C.rivaux.forEach(r => { const e = r.d - M.d, a = r.e0; r.e0 = e; if(a !== undefined && a * e < 0 && Math.abs(e) < 400 && Math.abs(r.v - M.v) > 900 && C.t - (C.passe || -9) > 1.2){ C.passe = C.t; SO.joue('passe', .35); } }); }
/** dans le rallye : le nom et la tête de chaque pilote au-dessus de sa voiture */
function noms(){ const z = $('noms'); C.rivaux.forEach((q, i) => { const v = REN.VR.get(q); let e = z.children[i]; if(!e){ e = document.createElement('div'); z.append(e); } if(!v || !v.g.visible || !v.pos || v.pos[0] < -3 || v.pos[0] > 150){ e.hidden = true; return; } if(e.dataset.q !== q.n){ e.dataset.q = q.n; e.innerHTML = (q.tete ? `<img src="${esc(q.tete)}" alt="">` : '') + '<b></b><i></i>'; e.querySelector('b').textContent = q.n; e.style.setProperty('--p', COULEURS[q.coul][0]); }
    const p = REN.qv.copy(v.g.position); p.y += 2.4; p.project(REN.cam); e.hidden = p.z > 1; e.style.transform = `translate(${(p.x + 1) * REN.w / 2}px, ${(1 - p.y) * REN.h / 2}px) translate(-50%,-100%) scale(${Math.max(.55, Math.min(1, 26 / (v.pos[0] + 14)))})`; const f = v.pos[1], ic = f & 4 ? '🐌' : f & 32 ? '🙃' : f & 2 ? '🚀' : f & 8 ? '🫧' : ''; if(e.dataset.ic !== ic){ e.dataset.ic = ic; e.querySelector('i').textContent = ic; } }); while(z.children.length > C.rivaux.length) z.lastChild.remove(); }
let hudC = {};
/** les petits : une grosse flèche et le bouton qui clignote montrent de quel côté appuyer */
let flecheV = 0;
function montreFleche(){ const f = C.fin || pause ? 0 : conseil(C); if(f !== flecheV){ flecheV = f; $('bG').classList.toggle('ici', f < 0); $('bD').classList.toggle('ici', f > 0); $('fl').className = f ? (f < 0 ? 'g on' : 'd on') : ''; if(f && !(C.dits['f' + f] > C.t)){ C.dits['f' + f] = C.t + 12; f < 0 ? dit('Tourne à gauche !', 'إِلَى اليَسَار!') : dit('Tourne à droite !', 'إِلَى اليَمِين!'); } } }
function hud(){ montreFleche(); { const X = C.moi.fx || {}, ic = X.escargot > 0 ? '🐌' : X.envers > 0 ? '🙃' : ''; if(hudC.ic !== ic){ hudC.ic = ic; $('moiIc').textContent = ic; } if(!C.c.rallye && $('noms').firstChild) $('noms').textContent = ''; } const M = C.moi, set = (k, v, f) => { if(hudC[k] !== v){ hudC[k] = v; f(v); } };
  if(C.duree){ set('t', Math.ceil(Math.max(0, C.duree - Math.max(0, C.t))), v => { $('hTour').innerHTML = `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}<small>RESTE</small>`; if(v <= 5 && v > 0 && C.t > 5) bip(660, .1); }); set('c', (Math.max(0, M.d - M.dep) / 180000).toFixed(1), v => $('hTemps').innerHTML = `${v}<small>KM</small>`); }
  else set('t', tourDe(C, Math.max(0, M.d)), v => $('hTour').innerHTML = `${v}/${C.tours}<small>TOUR</small>`);
  set('r', rang(C), v => $('hRang').innerHTML = `${v}/${C.rivaux.length + 1}<small>RANG</small>`);
  if(!C.duree) set('c', Math.floor(Math.max(0, M.fini || C.t) * 10), v => $('hTemps').innerHTML = `${temps(v / 10)}<small>CHRONO</small>`);
  set('b', M.turbo + (M.turboT > 0 ? 'x' : ''), () => { $('nT').textContent = 'turbo × ' + M.turbo; $('bT').classList.toggle('vide', !M.turbo && M.turboT <= 0); });
  set('v', KMH(M.v), v => $('vit').innerHTML = `${v}<small>KM/H</small>`); }

/* ---------- l'arrivée : le podium, les étoiles, le record ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c])), virg = (n, d) => n.toFixed(d).replace('.', ',');
async function finRallye(){ const K1 = C, d = K1.duree, cl = 'r' + d; moteurStop(); if(K1.net){ message('📊 …', 9); await RAL.fin(K1); if(C !== K1) return; } else RAL.status = 'menu';
  const L = RAL.resultats(K1, joueur), g = L.findIndex(x => x.moi) + 1, moi = L[g - 1].km, rec = !(sv.rallye[cl] >= moi); if(rec) sv.rallye[cl] = +moi.toFixed(3); sv.rallye.parties = (sv.rallye.parties || 0) + 1; if(g === 1) sv.rallye.victoires = (sv.rallye.victoires || 0) + 1; sauve(); if(window.Famille) try{ Famille.score('karhba2', 'rallye' + d / 60, Math.round(moi * 1000), joueur); }catch(e){}
  $('fTitre').textContent = g === 1 ? 'VICTOIRE !' : 'QUEL RALLYE !'; $('fSous').textContent = `🎪 Le Grand Rallye · ${d / 60} minutes · ${virg(moi, 2)} km${rec ? ' · 🏅 ton record !' : ''}`; $('fEt').textContent = ['🥇', '🥈', '🥉'][g - 1] || '👏';
  $('fPodium').innerHTML = L.map((x, i) => `<div class="ligne ${x.moi ? 'moi' : ''}"><span class="r">${i + 1}</span><span class="car" style="background:${COULEURS[x.coul][0]}"></span>${x.moi || x.tete ? `<img src="${esc(x.moi ? AV + String(joueur).toLowerCase() + '.webp' : x.tete)}" alt="">` : ''}<span>${esc(x.n)}${x.moi ? ' (toi)' : ''}</span><span>${x.parti ? 'parti' : virg(x.km, 2) + ' km'}</span></div>`).join(''); $('fPodium').querySelectorAll('img').forEach(i => i.onerror = () => i.remove());
  $('fSuite').hidden = true; $('fRe').textContent = '🔁 Encore un rallye'; ecran('fin'); }
function arrivee(){ if(!C) return; if(C.duree) return finRallye(); $('fRe').textContent = '🔁 Rejouer'; moteurStop(); const M = C.moi, c = C.c, r = M.rang || rang(C), et = etoiles(r);
  const avant = mesEtoiles(), b = sv.best[c.id] || {}; sv.best[c.id] = { etoiles:Math.max(b.etoiles || 0, et), temps:b.temps ? Math.min(b.temps, M.fini) : M.fini }; sauve();
  const total = Object.values(sv.best).reduce((a, x) => a + (x.etoiles || 0), 0); if(window.Famille) try{ Famille.score('karhba2', 'etoiles', total, joueur); }catch(e){}
  const L = [{ n:joueur, d:M.d, fini:M.fini, moi:true, coul:C.coul }, ...C.rivaux.map(x => ({ n:x.n, d:x.d, fini:x.fini, coul:x.coul }))]
    .sort((a, b) => (a.fini != null) !== (b.fini != null) ? (a.fini != null ? -1 : 1) : a.fini != null ? a.fini - b.fini : b.d - a.d);
  $('fTitre').textContent = r === 1 ? 'VICTOIRE !' : 'ARRIVÉE !'; $('fSous').textContent = `${c.ic} ${c.n} · ${r}${r === 1 ? 'er' : 'e'} sur 6 · ${temps(M.fini)}`;
  $('fEt').textContent = '★'.repeat(et) + '☆'.repeat(3 - et);
  $('fPodium').innerHTML = L.map((x, i) => `<div class="ligne ${x.moi ? 'moi' : ''}"><span class="r">${i + 1}</span><span class="car" style="background:${COULEURS[x.coul][0]}"></span>${x.moi ? `<img src="${AV}${String(joueur).toLowerCase()}.webp" alt="" onerror="this.remove()">` : ''}<span>${x.n}${x.moi ? ' (toi)' : ''}</span><span>${x.fini != null ? temps(x.fini) : '…'}</span></div>`).join('')
    + `<p style="margin:10px 0 0;font-weight:800">${choix === NT - 1 ? '🏆 Tu as fini le tour de Tunisie ! La Coupe des Aventuriers t\'attend.' : choix === MONDES.length - 1 ? '🌟 Tu as gagné la Coupe des Aventuriers !' : `🔓 Monde ${choix + 2} ouvert : ${MONDES[choix + 1].ic} ${MONDES[choix + 1].n}`}</p>`;
  $('fSuite').hidden = choix >= MONDES.length - 1;
  { const n = MODELES.filter(m => m.et && m.et <= mesEtoiles() && m.et > avant); if(n.length) $('fPodium').innerHTML += n.map(m => `<p class="neuve"><img src="${IMG}g_${m.id}.webp" alt=""> 🎉 Nouvelle voiture au garage : ${m.n} !</p>`).join(''); }
  ecran('fin'); }
const refait = () => { if(C && C.duree){ C = null; RAL.revanche(); } else depart(); }; $('fRe').onclick = refait; $('fSuite').onclick = () => { choix = Math.min(MONDES.length - 1, choix + 1); depart(); }; $('fAutre').onclick = () => { if(C && C.duree){ const n = C.net; C = null; return n ? RAL.quitteSalon() : menu(); } C = null; if(choix < MONDES.length - 1) choix++; menu(); };

/* ---------- les commandes : clavier, et gros boutons pour les doigts ---------- */
const TOUCHES = { ArrowLeft:'gauche', ArrowRight:'droite', ArrowUp:'accel', ArrowDown:'frein', ' ':'turbo' };
addEventListener('keydown', e => { if(e.target.tagName === 'INPUT') return; audio();
  if(e.key === 'Enter'){ e.preventDefault(); if($('menu').classList.contains('on')) depart(); else if($('fin').classList.contains('on')) refait(); return; }
  if(e.key === 'p' || e.key === 'P'){ togglePause(); return; }
  if(e.key === 'm' || e.key === 'M'){ setSon(!sonOn); if(sonOn && C && !pause) moteurDemarre(); return; }
  const k = TOUCHES[e.key]; if(k){ e.preventDefault(); K[k] = true; } });
addEventListener('keyup', e => { const k = TOUCHES[e.key]; if(k) K[k] = false; });
function tient(id, k){ const b = $(id); const dn = e => { e.preventDefault(); audio(); K[k] = true; b.classList.add('dn'); try{ b.setPointerCapture(e.pointerId); }catch(_){} }, up = () => { K[k] = false; b.classList.remove('dn'); };
  b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up); }
tient('bG', 'gauche'); tient('bD', 'droite'); tient('bF', 'frein'); tient('bA', 'accel'); tient('bT', 'turbo');
addEventListener('blur', () => { Object.keys(K).forEach(k => K[k] = false); if(C && !C.fin && !pause && !C.net) togglePause(); });
document.addEventListener('visibilitychange', () => { if(document.hidden && C && !C.fin && !pause && !C.net) togglePause(); });

/* ---------- au démarrage ---------- */
setSon(sonOn); setMus(musOn);
window.__karhba2 = { REN, SO, garage, boucle, set gm(i){ gm = i; }, rendG };
window.__karhba = { get C(){ return C; }, depart, K, get sv(){ return sv; }, MONDES, menu, setChoix:i => { choix = i; }, taille, arrivee, RAL, demarre, quitte };
(async () => { const n = window.Famille ? Famille.player() : null; if(n) await setJoueur(n); else menu(); const t = new URLSearchParams(location.search).get('table'); if(t && /^[A-Z0-9]{4}$/i.test(t)) RAL.rejoindre(t.toUpperCase()); })();
