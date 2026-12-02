/* 3arka : le dessin, les effets spéciaux, les commandes, les écrans, les sons et la sauvegarde.
   Le combat lui-même est dans regles.js (rien ici ne change la simulation : la caméra et les effets ne font que la montrer). */
import { Reseau } from './reseau.js';
import { nouvellePartie, pas, B, COUPS, PERSOS, HEROS, MONDES, TPS, BORD, nouvelleIA, ia, etoiles, ARMES } from './regles.js';

const $ = id => document.getElementById(id);
const IMG = new URL('./img/', import.meta.url).href;
const cv = $('cv'), cx = cv.getContext('2d');
const POSES = ['garde', 'poing', 'pied', 'lance', 'touche', 'ko', 'victoire', 'saut', 'bloc', 'bas'];
const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- réglages et sauvegarde ---------- */
const store = { get(k, d){ try{ const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } }, set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} } };
const R = Object.assign({ langue:'ar', doux:false, simple:false, flash:!reduit, son:true }, store.get('3arka-reglages', {}));
let joueur = null, sv = neuf();
function neuf(){ return { t:0, mondes:{}, heros:null, victoires:0, combats:0 }; }
function norme(x){ const m = {}; Object.entries(x.mondes || {}).forEach(([k, v]) => { if(v > 0) m[k] = v; }); x.mondes = m; return x; }   // le serveur (PHP) renvoie un objet vide comme une liste
const cle = () => '3arka:' + (joueur || 'invite');
function sauve(){ sv.t = Date.now(); store.set(cle(), sv); if(window.Famille && joueur){ try{ Famille.track('3arka', joueur, [cle()]); }catch(e){} } }
const totalEtoiles = () => Object.values(sv.mondes).reduce((a, b) => a + b, 0);
async function setJoueur(n){
  joueur = n || null; sv = norme(Object.assign(neuf(), store.get(cle(), {})));
  const k = String(n || '').toLowerCase(); if(!sv.heros && HEROS.includes(k)) sv.heros = k;
  $('bonjour').textContent = joueur ? `Salut ${joueur} ! ${totalEtoiles()} ⭐ sur 30. Le combat de la famille, à travers 10 lieux de Tunisie.` : 'Le combat de la famille, à travers 10 lieux de Tunisie.';
  if(k === 'amine' && !store.get('3arka-reglages', null)){ R.doux = true; R.simple = true; }
  if(window.Famille && joueur){ try{ Famille.track('3arka', joueur, [cle()]); const r = await Famille.load('3arka', joueur), d = r && r[cle()]; if(d && (d.t || 0) > (sv.t || 0)){ sv = norme(Object.assign(neuf(), d)); store.set(cle(), sv); } }catch(e){} }
}
async function quiJoue(annulable){
  if(!window.Famille || !Famille.choosePlayer) return;
  const n = await Famille.choosePlayer({ title:'Qui va se battre ?', cancel:annulable, extra:[{ name:'Anis', color:'#0f766e', emoji:'🧔' }, { name:'Imen', color:'#b4235a', emoji:'👩' }],
    avatar:k => `<img src="${IMG}${(k.name || '').toLowerCase()}-face.webp" alt="" onerror="this.replaceWith(document.createTextNode('${k.emoji || '🙂'}'))">` });
  if(n) await setJoueur(n);
}

/* ---------- les images ---------- */
const IM = {};
function img(n){ if(IM[n]) return IM[n]; const i = new Image(); i.decoding = 'async'; i.src = IMG + n + '.webp'; IM[n] = i; return i; }
function precharge(ids, arene){ ids.forEach(id => { POSES.forEach(p => img(id + '-' + p)); ['idle', 'poing', 'pied', 'lance', 'victoire'].forEach(a => { if(ANIM[id + '-' + a]) imgA(id + '-' + a); }); }); if(arene) img('arene-' + arene); }
/* les mouvements Wan 2.2 (anim/<id>-<anim>.webp, images côte à côte ; anims.js) : sans eux, l'image fixe de la pose */
const ANIM = window.ARKA_ANIM || {}, IMA = {}, ANIM_URL = new URL('./anim/', import.meta.url).href;
function imgA(k){ if(IMA[k]) return IMA[k]; const i = new Image(); i.decoding = 'async'; i.src = ANIM_URL + k + '.webp'; IMA[k] = i; return i; }
function animDe(f, p, i){
  const ping = (n, t) => { const m = 2 * (n - 1); const q = ((t % m) + m) % m; return q < n ? q : m - q; };
  let k = null, idx = 0;
  if(f.st === 'gagne'){ k = f.id + '-victoire'; const a = ANIM[k]; if(a) idx = Math.min(a[0] - 1, Math.floor(f.t / 5)); }
  else if(f.st === 'coup' && f.coup && COUPS[f.coup] && ['poing', 'pied', 'lance'].includes(p)){
    k = f.id + '-' + p; const a = ANIM[k], c = COUPS[f.coup];
    if(a){ const n = a[0], pic = a[4] >= 0 ? a[4] : Math.floor(n / 2), d = Math.max(1, c.dem), ac = Math.max(1, c.act), r = Math.max(1, c.rec);
      idx = f.t < d ? Math.round(f.t / d * pic) : f.t < d + ac ? pic : Math.min(n - 1, pic + Math.round((f.t - d - ac) / r * (n - 1 - pic))); } }
  else if(p === 'garde' && ['idle', 'marche'].includes(f.st)){ k = f.id + '-idle'; const a = ANIM[k]; if(a) idx = ping(a[0], Math.floor((jeu.e.tick + i * 7) / (f.st === 'marche' ? 2 : 4))); }
  if(!k || !ANIM[k]) return null; const im = imgA(k); if(!pret(im)) return null; return { im, a:ANIM[k], idx };
}
const pret = i => i && i.complete && i.naturalWidth > 0;
/* les poses qui ne regardent pas vers la droite sur l'image d'origine (vu sur la planche contact) : on les retourne */
const INVERSE = new Set(window.__3ARKA_INVERSE || []);

/* ---------- les sons : ElevenLabs (son.php) si présents, sinon de petits sons faits par le navigateur ---------- */
let AC = null, maitre = null; const BUF = {}; let sonsCharges = false, musique = null;
function ac(){ if(!AC){ try{ AC = new (window.AudioContext || window.webkitAudioContext)(); maitre = AC.createGain(); maitre.gain.value = .9; maitre.connect(AC.destination); }catch(e){} } if(AC && AC.state !== 'running') AC.resume().catch(() => {}); return AC; }
const SON_URL = new URL('./son.php', import.meta.url).href;
function chargeSons(){ if(sonsCharges) return; sonsCharges = true; const a = ac(); if(!a) return;
  fetch(SON_URL + '?liste=1').then(r => r.ok ? r.json() : []).then(l => l.forEach(n => fetch(SON_URL + '?n=' + n).then(r => r.arrayBuffer()).then(b => a.decodeAudioData(b)).then(buf => { const k = n.replace(/\d+$/, ''); (BUF[k] = BUF[k] || []).push(buf); }).catch(() => {}))).catch(() => {}); }
const DUREE = { coup:.5, coupfort:.8, bloque:.4, vent:.4, saut:.5, sol:1, tir:1.3, super:2.6, ko:2.6, cloche:2, foule:3.5 };   // les sons ElevenLabs sont coupés en douceur après ce temps
function joue(k, vol = 1, vit = 1){ if(!R.son) return; const a = ac(); if(!a) return; const l = BUF[k];
  if(l && l.length){ const s = a.createBufferSource(), g = a.createGain(); s.buffer = l[Math.floor(Math.random() * l.length)]; s.playbackRate.value = vit; g.gain.value = vol; s.connect(g).connect(maitre); const t = AC.currentTime, d = DUREE[k] || 1.5; s.start(); g.gain.setValueAtTime(vol, t + d * .75); g.gain.linearRampToValueAtTime(0, t + d); s.stop(t + d + .05); return; }
  synth(k, vol); }
function synth(k, vol){ const a = AC; if(!a) return; const t = a.currentTime, g = a.createGain(); g.connect(maitre);
  const bruit = (d, f) => { const b = a.createBuffer(1, a.sampleRate * d, a.sampleRate), c = b.getChannelData(0); for(let i = 0; i < c.length; i++) c[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / c.length, 2); const s = a.createBufferSource(); s.buffer = b; const fl = a.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = f; s.connect(fl).connect(g); s.start(t); };
  const ton = (f1, f2, d, type = 'sine') => { const o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + d); o.connect(g); o.start(t); o.stop(t + d); };
  g.gain.setValueAtTime(.5 * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .5);
  if(k === 'coup' || k === 'coupfort'){ bruit(.18, k === 'coup' ? 1800 : 900); ton(160, 50, .18); }
  else if(k === 'bloque'){ ton(900, 600, .08, 'square'); bruit(.08, 4000); }
  else if(k === 'vent'){ g.gain.setValueAtTime(.15 * vol, t); bruit(.2, 2500); }
  else if(k === 'tir'){ ton(300, 900, .3, 'sawtooth'); }
  else if(k === 'super'){ g.gain.setValueAtTime(.6 * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.2); ton(80, 400, 1.1, 'sawtooth'); bruit(1, 600); }
  else if(k === 'ko'){ g.gain.exponentialRampToValueAtTime(.001, t + 1); ton(120, 30, .9, 'triangle'); bruit(.7, 400); }
  else if(k === 'saut'){ ton(300, 600, .12); }
  else if(k === 'rafale'){ g.gain.setValueAtTime(.35 * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .09); bruit(.08, 3000); ton(220, 90, .07, 'square'); }
  else if(k === 'boum'){ g.gain.setValueAtTime(.8 * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.4); bruit(1.3, 500); ton(110, 30, 1.2, 'sawtooth'); }
  else if(k === 'fusee'){ g.gain.setValueAtTime(.3 * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .8); bruit(.8, 1500); ton(200, 700, .7, 'sawtooth'); }
  else if(k === 'casse'){ g.gain.setValueAtTime(.4 * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .35); bruit(.3, 5000); ton(700, 300, .15, 'triangle'); }
  else if(k === 'tonnerre'){ g.gain.setValueAtTime(.7 * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.6); bruit(1.5, 350); bruit(.15, 6000); }
  else if(k === 'bonus'){ g.gain.setValueAtTime(.35 * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .9); [660, 880, 1320].forEach((f, n) => { const o = a.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(g); o.start(t + n * .1); o.stop(t + n * .1 + .25); }); }
  else if(k === 'sol'){ bruit(.3, 300); ton(90, 40, .3); }
  else if(k === 'cloche'){ g.gain.exponentialRampToValueAtTime(.001, t + 1.2); ton(880, 870, 1.2, 'triangle'); ton(1320, 1310, 1, 'sine'); }
}
function lanceMusique(essai = 0){ if(!R.son || musique || !jeu) return; const l = BUF.musique; const a = AC; if(!l || !a){ if(essai < 20) setTimeout(() => lanceMusique(essai + 1), 1000); return; }
  const s = a.createBufferSource(), g = a.createGain(); s.buffer = l[0]; s.loop = true; g.gain.value = .22; s.connect(g).connect(maitre); s.start(); musique = { s, g }; }
function stopMusique(){ if(musique){ try{ musique.s.stop(); }catch(e){} musique = null; } }

/* le commentateur : en arabe par défaut (voix « Mohammad » du site), ou en français (Céline) */
const ORD = ['', 'الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة'];
function dit(fr, ar){ try{ if(!('speechSynthesis' in window) || (window.FamilleVoix && !FamilleVoix.on())) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(R.langue === 'ar' ? ar : fr); u.lang = R.langue === 'ar' ? 'ar-SA' : 'fr-FR'; u.rate = 1.05; speechSynthesis.speak(u); }catch(e){} }
function annonce(txt, sous, ms = 1100){ const a = $('annonce'); a.innerHTML = txt + (sous ? `<small>${sous}</small>` : ''); a.classList.add('on'); clearTimeout(annonce.t); annonce.t = setTimeout(() => a.classList.remove('on'), ms); }

/* ---------- les entrées : clavier (2 joueurs), tactile, et l'IA ---------- */
const touches = new Set();
const K1 = { KeyA:B.G, KeyD:B.D, KeyW:B.H, KeyS:B.BAS, KeyJ:B.P, KeyK:B.F, KeyU:B.K, KeyI:B.L, KeyO:B.GARDE, KeyH:B.T, Space:B.S };
const K2 = { ArrowLeft:B.G, ArrowRight:B.D, ArrowUp:B.H, ArrowDown:B.BAS, Numpad1:B.P, Numpad2:B.F, Numpad4:B.K, Numpad5:B.L, Numpad6:B.GARDE, Numpad0:B.T, NumpadEnter:B.S };
addEventListener('keydown', e => { if($('aideJeu').classList.contains('on')){ if(['KeyP','Escape','Enter','Space'].includes(e.code)){ e.preventDefault(); fermeAide(); } return; } if(e.code === 'KeyP' || e.code === 'Escape'){ if(jeu) basculePause(); return; } if(jeu && (K1[e.code] || K2[e.code])) e.preventDefault(); touches.add(e.code); ac(); });
addEventListener('keyup', e => touches.delete(e.code));
addEventListener('blur', () => { touches.clear(); tact.clear(); if(jeu && !jeu.pause && !jeu.fini) basculePause(); });
document.addEventListener('visibilitychange', () => { if(document.hidden){ touches.clear(); tact.clear(); if(jeu && !jeu.pause && !jeu.fini) basculePause(); } });
const masque = (tab, deux) => { let m = 0; for(const k of touches) if(tab[k]) m |= tab[k]; if(!deux) for(const k of touches) if(K2[k]) m |= K2[k]; return m; };
const tact = new Map();   // pointeur → bouton
function pad(on){
  const p = $('pad'); p.innerHTML = ''; p.classList.toggle('on', !!on); if(!on) return;
  const W = innerWidth, H = innerHeight, sb = Math.max(10, parseInt(getComputedStyle(document.documentElement).getPropertyValue('padding-bottom')) || 10), s = Math.min(76, Math.max(58, Math.min(W, H) * .11));
  const bt = (id, x, y, txt, m, mini) => { const b = document.createElement('button'); b.className = 'tb'; b.id = id; b.style.cssText = `left:${x - s / 2}px;top:${y - s / 2}px;width:${s}px;height:${s}px`; b.innerHTML = txt + (mini ? `<small>${mini}</small>` : ''); b.dataset.m = m; b.setAttribute('aria-label', mini || txt); p.appendChild(b); };
  const by = H - s * 1.6 - sb, bx = s * 1.75;
  bt('tG', bx - s * 1.05, by, '◀', B.G); bt('tD', bx + s * 1.05, by, '▶', B.D); bt('tH', bx, by - s * 1.05, '▲', B.H); bt('tB', bx, by + s * 1.05, '▼', B.BAS);
  bt('tHG', bx - s * 1.05, by - s * 1.05, '↖', B.H | B.G); bt('tHD', bx + s * 1.05, by - s * 1.05, '↗', B.H | B.D);
  const rx = W - s * 1.2;
  if(R.simple){ bt('tP', rx - s * 1.2, by + s * .6, '👊', B.P, 'poing'); bt('tK', rx, by + s * .2, '🦶', B.K, 'pied'); bt('tS', rx - s * .6, by - s * .9, '★', B.S, 'spécial'); bt('tGa', rx - s * 2.3, by + s * .9, '🛡️', B.GARDE, 'garde'); }
  else { bt('tP', rx - s * 1.15, by + s * .55, '👊', B.P, 'P'); bt('tF', rx - s * 1.15, by - s * .6, '💥', B.F, 'F'); bt('tK', rx, by + s * .55, '🦶', B.K, 'K'); bt('tL', rx, by - s * .6, '⚡', B.L, 'L');
    bt('tGa', rx - s * 2.3, by + s * .9, '🛡️', B.GARDE, 'garde'); bt('tT', rx - s * 2.3, by - s * .25, '🤼', B.T, 'prise'); bt('tS', rx - s * .55, by - s * 1.75, '★', B.S, 'spécial'); }
}
function surPad(e, fin){
  if(!jeu) return; const p = $('pad'); if(!p.classList.contains('on')) return;
  if(fin){ tact.delete(e.pointerId); majPad(); return; }
  const el = document.elementFromPoint(e.clientX, e.clientY), b = el && el.closest && el.closest('.tb');
  if(b){ tact.set(e.pointerId, +b.dataset.m); e.preventDefault(); } else tact.delete(e.pointerId); majPad();
}
function majPad(){ const actifs = new Set(tact.values()); document.querySelectorAll('.tb').forEach(b => b.classList.toggle('on', actifs.has(+b.dataset.m))); }
addEventListener('pointerdown', e => { ac(); surPad(e); }, { passive:false });
addEventListener('pointermove', e => { if(tact.has(e.pointerId)) surPad(e); }, { passive:false });
addEventListener('pointerup', e => surPad(e, true)); addEventListener('pointercancel', e => surPad(e, true));
const masqueTactile = () => { let m = 0; for(const v of tact.values()) m |= v; return m; };

/* ---------- la partie ---------- */
let jeu = null;   // { e, mode, monde, ias:[cerveau|null, cerveau|null], prec, acc, fx, cam, ... }
function demarre(a, b, opts){
  const e = nouvellePartie(a, b, { graine:opts.graine || ((Date.now() & 0xffff) + 1), rounds:opts.rounds || 2, vieInf:opts.mode === 'entr', armes:opts.mode === 'duel' || opts.mode === 'ligne' ? [true, true] : [true, false] });
  const m = opts.monde ? MONDES[opts.monde - 1] : null, arene = opts.arene || (m ? m.arene : MONDES[Math.floor(Math.random() * 10)].arene);
  precharge([a, b], arene);
  jeu = { e, mode:opts.mode, monde:opts.monde || 0, arene, ias:[null, opts.mode === 'duel' || opts.mode === 'ligne' ? null : nouvelleIA(opts.mode === 'entr' ? 'facile' : (R.doux ? 'facile' : (m ? m.ia : 'normal')))], prec:[0, 0], acc:0, der:performance.now(),
    fx:[], textes:[], cam:{ x:0, z:1, sec:0 }, flash:0, pause:false, fini:false, combo:[0, 0], net:opts.net || null, hote:opts.hote !== false, noms:opts.noms || null };
  if(opts.mode === 'entr'){ jeu.ias[1].n = Object.assign({}, jeu.ias[1].n, { paresse:1 }); }   // l'entraînement : un mannequin qui ne fait rien
  document.querySelectorAll('.ecran').forEach(x => x.classList.remove('on'));
  document.body.classList.add('combat'); $('hud').classList.add('on'); $('jg1').style.display = $('jg2').style.display = 'block'; $('pause').classList.add('on');
  pad(matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window);
  [0, 1].forEach(i => { const id = e.f[i].id; $('po' + (i + 1)).src = IMG + id + '-face.webp'; $('no' + (i + 1)).textContent = opts.noms && opts.noms[i].toLowerCase() !== PERSOS[id].nom.toLowerCase() ? opts.noms[i] + ' · ' + PERSOS[id].nom : PERSOS[id].nom; $('ro' + (i + 1)).innerHTML = '<span></span>'.repeat(e.rounds); });
  chargeSons(); setTimeout(lanceMusique, 600);
  window.__3arka.jeu = jeu; ligneCommandes(); $('bPause').style.display = opts.mode === 'ligne' ? 'none' : ''; quitteArme = false; $('bQuitte').textContent = '🚪 Quitter';
  if(!store.get('3arka-aide-vue', false) && !window.__3arka.auto){ store.set('3arka-aide-vue', true); setTimeout(ouvreAide, 2600); }
}
function basculePause(){ if(!jeu || jeu.fini || jeu.mode === 'ligne') return; jeu.pause = !jeu.pause; $('bPause').textContent = jeu.pause ? '▶ Reprendre' : '⏸ Pause';
  if(jeu.pause){ annonce('Pause', 'P ou ▶ pour reprendre', 600000); try{ AC && AC.suspend(); }catch(e){} } else { $('annonce').classList.remove('on'); jeu.der = performance.now(); try{ AC && AC.resume(); }catch(e){} } }
$('bPause').onclick = basculePause;
function quitteCombat(){ jeu = null; window.__3arka.jeu = null; $('ligneCmd').classList.remove('on'); stopMusique(); document.body.classList.remove('combat'); $('hud').classList.remove('on'); $('jg1').style.display = $('jg2').style.display = 'none'; $('pause').classList.remove('on'); pad(false); $('annonce').classList.remove('on'); }

const estMoi = i => (jeu.mode === 'ligne' && !jeu.hote) ? i === 1 : i === 0;
function evenements(ev){
  const e = jeu.e;
  for(const x of ev){
    const f = x.qui != null ? e.f[x.qui] : null;
    if(x.k === 'round'){ annonce('Round ' + x.n, R.langue === 'ar' ? 'الجولة ' + (ORD[x.n] || x.n) : ''); dit('Round ' + x.n, 'الجولة ' + (ORD[x.n] || x.n)); joue('cloche', .7); }
    else if(x.k === 'combat'){ annonce('Combattez !', 'قتال!', 800); dit('Combattez !', 'قتال!'); }
    else if(x.k === 'coup'){ joue('vent', .5, x.coup === 'L' || x.coup === 'F' ? .8 : 1.1); }
    else if(x.k === 'saut') joue('saut', .4);
    else if(x.k === 'pardessus'){ texte(e.f[x.qui].x, e.f[x.qui].y + 420, 'Par-dessus !', '#8fd3ff'); }
    else if(x.k === 'arme'){ const A = ARMES[x.arme]; joue('bonus', 1); texte(f.x, 460, A.ico + ' ' + A.nom, '#ffd23c', 1.1); etincelles(f.x, 300, 30, '#ffd23c');
      if(estMoi(x.qui) || jeu.mode === 'duel'){ annonce(A.ico + ' ' + A.nom + ' !', R.langue === 'ar' ? A.ar : (jeu.mode === 'duel' ? (x.qui ? 'Joueur 2 : Entrée' : 'Joueur 1 : Espace') : 'Appuie sur ★ pour tirer !'), 1800); dit('Trois coups d\'affilée ! ' + A.dit + ' Appuie sur l\'étoile.', 'ثلاث ضربات متتالية! ' + A.ar); } }
    else if(x.k === 'tirArme'){ const A = ARMES[x.arme]; texte(f.x, 470, A.ico + ' ' + (R.langue === 'ar' ? A.ar : A.nom), '#ffd23c', 1.05); if(R.flash) jeu.flash = .4; jeu.cam.sec = 10;
      if(x.arme === 'mitraillette') for(let k = 0; k < 8; k++) setTimeout(() => joue('rafale', .8, .9 + Math.random() * .3), 20 + k * 84);
      else if(x.arme === 'bazouka') joue('fusee', 1); else if(x.arme === 'jarres') joue('vent', .8, .6); else joue('tonnerre', .5); }
    else if(x.k === 'casse'){ joue('casse', .8); etincelles(x.x, 30, 18, '#d08a4a'); poussiere(x.x); }
    else if(x.k === 'foudre'){ joue('tonnerre', 1); if(R.flash) jeu.flash = .5; jeu.cam.sec = 8; jeu.eclairs = (jeu.eclairs || []).concat([{ x:x.x, vie:16 }]); }
    else if(x.k === 'tir'){ joue(x.grand ? 'super' : 'tir', x.grand ? 1 : .7); if(x.grand){ annonce('Super !', 'ضربة خارقة!', 900); dit('Coup spécial !', 'ضربة خارقة!'); if(R.flash) jeu.flash = 1; jeu.cam.sec = 18; } }
    else if(x.k === 'touche' && x.coup === 'roquette'){ joue('boum', 1.2); etincelles(x.x, x.y, 60, '#ff7a1f'); etincelles(x.x, x.y, 30, '#ffd23c'); poussiere(x.x); texte(x.x, x.y + 60, 'BOUM ! -' + x.deg, '#ff7a1f', 1.4); if(R.flash) jeu.flash = 1; jeu.cam.sec = 24; }
    else if(x.k === 'touche'){ const fort = x.deg >= 70; joue(fort ? 'coupfort' : 'coup', fort ? 1 : .8, .9 + Math.random() * .2); etincelles(x.x, x.y, fort ? 26 : 14, x.el ? couleurEl(x.el) : '#ffd23c'); texte(x.x, x.y + 40, '-' + x.deg, '#fff');
      if(x.combo >= 2){ jeu.combo[x.de] = x.combo; texte(e.f[x.sur].x, 420, x.combo + ' coups !', '#ffb81c', 1.4); } if(fort || x.grand) jeu.cam.sec = Math.max(jeu.cam.sec, x.grand ? 20 : 8); }
    else if(x.k === 'bloque'){ joue('bloque', .7); etincelles(x.x, x.y, 8, '#8fd3ff'); }
    else if(x.k === 'annule'){ etincelles(x.x, x.y, 30, '#fff'); joue('coupfort', .8); }
    else if(x.k === 'saisi') joue('vent', .6, .7);
    else if(x.k === 'prise'){ joue('coupfort', 1, .7); texte(x.x, 300, 'Projection !', '#ffb81c'); }
    else if(x.k === 'contre'){ texte(f.x, 360, 'Dégagé !', '#8fd3ff'); joue('bloque', 1); }
    else if(x.k === 'sol'){ joue('sol', .8); poussiere(f.x); }
    else if(x.k === 'ko' || x.k === 'temps'){ joue('ko', 1); const g = x.gagnant;
      if(x.k === 'ko'){ annonce('K.O. !', 'ضربة قاضية!', 1500); dit('K.O. !', 'ضربة قاضية!'); } else { annonce('Temps !', 'انتهى الوقت', 1500); dit('Temps écoulé !', 'انتهى الوقت!'); }
      if(R.flash){ jeu.flash = .7; jeu.cam.sec = 24; }
      setTimeout(() => { if(jeu && g >= 0){ const n = PERSOS[e.f[g].id]; annonce(n.nom + ' gagne le round', n.ar, 1300); } }, 1300); }
    else if(x.k === 'fin'){ setTimeout(() => finMatch(), 600); }
  }
}

/* ---------- les effets spéciaux (dessin seulement) ---------- */
const COUL = { eclair:'#9fe6ff', jasmin:'#ffd6f0', cheval:'#ffd23c', vague:'#4ad0ff', citrouille:'#ff8c1a', ombre:'#7a5cff', masque:'#ffcc33', boulet:'#bbbbbb', lance:'#e0a060', rocher:'#d9b26a', venin:'#a6ff4d', sable:'#f0c070', fumee:'#b07cff', bulles:'#9ff0ff', foudre:'#ff4d4d', datte:'#c0782a', roquette:'#ff5a1f', jarre:'#d08a4a', orage:'#fff27a' };
const couleurEl = el => COUL[el] || '#ffd23c';
function etincelles(x, y, n, c){ for(let i = 0; i < n; i++){ const a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 12; jeu.fx.push({ x, y, vx:Math.cos(a) * v, vy:Math.sin(a) * v + 3, vie:20 + Math.random() * 14, c, r:3 + Math.random() * 4 }); } }
function poussiere(x){ for(let i = 0; i < 18; i++) jeu.fx.push({ x:x + (Math.random() - .5) * 120, y:10, vx:(Math.random() - .5) * 6, vy:Math.random() * 4, vie:30 + Math.random() * 20, c:'#d8c3a0', r:8 + Math.random() * 10, fum:true }); }
function texte(x, y, t, c, gros = 1){ jeu.textes.push({ x, y, t, c, vie:50, g:gros }); }

/* ---------- la boucle : simulation fixe à 60 ticks/s, dessin à chaque image ---------- */
function boucle(now){
  requestAnimationFrame(boucle);
  if(!jeu){ return; }
  if(jeu.mode === 'ligne' && !jeu.hote && jeu.net){ const v = jeu.net.vue(now); if(v) jeu.e = v; }   // en ligne, l'invité montre le combat que fait l'hôte
  let dt = now - jeu.der; jeu.der = now; if(jeu.pause || (tourneVisible() && jeu.mode !== 'ligne')){ dessine(); return; }   // en attendant que la tablette soit tournée, le combat ne commence pas
  jeu.acc += Math.min(dt, 100) * (window.__3arka.vite || 1);
  let n = 0; while(jeu.acc >= 1000 / TPS && n++ < 60){ jeu.acc -= 1000 / TPS; tick(); if(!jeu || jeu.fini) break; }
  if(!jeu) return; if(jeu.acc > 200) jeu.acc = 0;
  dessine(); hud();
}
function tick(){
  const e = jeu.e, deux = jeu.mode === 'duel';
  if(jeu.mode === 'ligne'){   // en ligne : l'hôte fait le combat avec ses commandes et celles reçues ; l'invité envoie les siennes
    let mm = masque(K1, false) | masqueTactile(); if(window.__3arka.auto){ jeu.iaT = jeu.iaT || nouvelleIA('normal'); mm = ia(e, jeu.hote ? 0 : 1, jeu.iaT); }
    if(jeu.hote){ const m = [mm, jeu.net.commandeAutre()]; const ev = pas(e, m, jeu.prec); jeu.prec = m; jeu.net.ajouteEvenements(ev); evenements(ev); }
    else jeu.net.ajouteCommande(mm);
  } else {
  const m = [masque(K1, deux) | masqueTactile(), deux ? masque(K2, true) : 0];
  if(window.__3arka.auto && !jeu.ias[0]) jeu.ias[0] = nouvelleIA('expert');   // pour les tests : l'ordinateur joue le joueur 1
  for(let i = 0; i < 2; i++) if(jeu.ias[i]) m[i] = ia(e, i, jeu.ias[i]);
  const ev = pas(e, m, jeu.prec); jeu.prec = m; evenements(ev);
  }
  // les effets avancent au rythme de la simulation (gelés pendant le hitstop pour l'impact)
  if(!e.gel){ jeu.fx.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy -= p.fum ? -.05 : .5; p.vie--; }); jeu.fx = jeu.fx.filter(p => p.vie > 0 && p.y > -20); }
  jeu.textes.forEach(t => { t.y += 1.2; t.vie--; }); jeu.textes = jeu.textes.filter(t => t.vie > 0);
  // traînées des projectiles
  if(jeu.eclairs){ jeu.eclairs.forEach(z => z.vie--); jeu.eclairs = jeu.eclairs.filter(z => z.vie > 0); }
  e.proj.forEach(p => { if(p.retard > 0 || p.el === 'orage' || p.el === 'jarre') return; if(Math.random() < (p.el === 'datte' ? .3 : .8)) jeu.fx.push({ x:p.x - p.vx * 2 + (Math.random() - .5) * p.r, y:p.y + (Math.random() - .5) * p.r, vx:-p.vx * .1, vy:(Math.random() - .5) * 2, vie:16, c:couleurEl(p.el), r:p.r * (.2 + Math.random() * .25), fum:p.el === 'fumee' || p.el === 'sable' || p.el === 'ombre' }); });
  if(jeu.cam.sec > 0) jeu.cam.sec--; if(jeu.flash > 0) jeu.flash = Math.max(0, jeu.flash - .05);
}

/* ---------- le dessin ---------- */
let W = 0, H = 0, DPR = 1;
function taille(){ DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; cx.setTransform(DPR, 0, 0, DPR, 0, 0); if(jeu) pad($('pad').classList.contains('on')); }
addEventListener('resize', taille); taille();
function vue(){   // caméra : le milieu des deux combattants, zoom selon l'écart (lissé au rendu seulement)
  const e = jeu.e, [a, b] = e.f, mid = (a.x + b.x) / 2, ecart = Math.abs(a.x - b.x) + 700;
  const zCible = Math.min(1.25, Math.max(.62, W / ecart * 0.62 * (W / Math.max(W, 900) + .1)));
  const c = jeu.cam; c.x += (mid - c.x) * .12; c.z += (zCible - c.z) * .08;
  const echelle = Math.min(W / 1500, H / 760) * c.z * 1.25;
  const sol = H * (H > W ? .56 : .84);
  const demi = W / 2 / echelle; c.x = Math.max(-BORD - 250 + demi, Math.min(BORD + 250 - demi, c.x));
  let sx = 0, sy = 0; if(c.sec > 0 && R.flash){ sx = (Math.random() - .5) * c.sec * .8; sy = (Math.random() - .5) * c.sec * .6; }
  return { s:echelle, ox:W / 2 - c.x * echelle + sx, sol:sol + sy };
}
function dessine(){
  const e = jeu.e, v = vue(); cx.clearRect(0, 0, W, H);
  // le décor (parallaxe légère)
  const fond = img('arene-' + jeu.arene);
  if(pret(fond)){ const h = H > W ? Math.max(H * .62, v.sol + 60) : H * 1.04, w = h * fond.naturalWidth / fond.naturalHeight, x = W / 2 - w / 2 - jeu.cam.x * v.s * .25;
    const xx = Math.max(Math.min(0, x), W - w); cx.drawImage(fond, xx, H > W ? v.sol + 60 - h : H - h, w, h); }
  else { const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a2016'); g.addColorStop(1, '#140b08'); cx.fillStyle = g; cx.fillRect(0, 0, W, H); }
  if(H > W){ cx.fillStyle = '#140b08'; cx.fillRect(0, v.sol + 60, W, H); }
  // ombres au sol
  e.f.forEach(f => { const X = v.ox + f.x * v.s, r = 90 * v.s * Math.max(.4, 1 - f.y / 500); cx.fillStyle = 'rgba(0,0,0,.35)'; cx.beginPath(); cx.ellipse(X, v.sol + 4, r, r * .22, 0, 0, 7); cx.fill(); });
  // les combattants (celui qui attaque devant)
  const ordre = e.f.map((f, i) => i).sort((i, j) => (e.f[i].st === 'coup' ? 1 : 0) - (e.f[j].st === 'coup' ? 1 : 0));
  ordre.forEach(i => combattant(e.f[i], i, v));
  // les projectiles
  e.proj.forEach(p => projectile(p, v)); eclairs(v);
  // particules
  cx.save(); cx.globalCompositeOperation = 'lighter';
  jeu.fx.forEach(p => { if(p.fum) return; cx.globalAlpha = Math.min(1, p.vie / 18); cx.fillStyle = p.c; cx.beginPath(); cx.arc(v.ox + p.x * v.s, v.sol - p.y * v.s, p.r * v.s * 1.4, 0, 7); cx.fill(); });
  cx.restore();
  jeu.fx.forEach(p => { if(!p.fum) return; cx.globalAlpha = Math.min(.55, p.vie / 50); cx.fillStyle = p.c; cx.beginPath(); cx.arc(v.ox + p.x * v.s, v.sol - p.y * v.s, p.r * v.s * 1.6, 0, 7); cx.fill(); }); cx.globalAlpha = 1;
  // les textes (dégâts, combos)
  jeu.textes.forEach(t => { cx.globalAlpha = Math.min(1, t.vie / 20); cx.font = `800 ${Math.round(30 * t.g * Math.max(.8, v.s * 1.4))}px 'Baloo 2', sans-serif`; cx.textAlign = 'center'; cx.lineWidth = 5; cx.strokeStyle = '#000'; const X = v.ox + t.x * v.s, Y = v.sol - t.y * v.s; cx.strokeText(t.t, X, Y); cx.fillStyle = t.c; cx.fillText(t.t, X, Y); }); cx.globalAlpha = 1;
  if(jeu.flash > 0){ cx.fillStyle = `rgba(255,255,255,${jeu.flash * .7})`; cx.fillRect(0, 0, W, H); }
}
const RATIO = { garde:1, poing:.98, pied:.95, lance:.97, touche:.95, victoire:1.1, saut:.78, bloc:.97, bas:.66, ko:.42 };
function pose(f){
  if(f.st === 'gagne') return 'victoire';
  if(f.st === 'ko' || f.st === 'sol') return 'ko';
  if(f.st === 'chute' || f.st === 'touche' || f.st === 'saisi') return 'touche';
  if(f.st === 'blocstun' || (f.garde && ['idle', 'marche'].includes(f.st))) return f.blocAccroupi ? 'bas' : 'bloc';
  if(f.st === 'accroupi') return 'bas';
  if(f.coup) return COUPS[f.coup].pose === 'saut' ? 'pied' : COUPS[f.coup].pose;
  if(f.st === 'saut') return 'saut';
  return 'garde';
}
function tenue(f, X, Y, base){   // l'arme dans les mains pendant le tir : un tube à harissa ou une « mitraillette » en bois de palmier
  const s = base / 400, d = f.face; cx.save(); cx.translate(X + d * 70 * s, Y - base * .55); cx.scale(d, 1);
  cx.fillStyle = '#2f6b3a'; cx.fillRect(-30 * s, -18 * s, 170 * s, 36 * s); cx.fillStyle = '#c8102e'; cx.fillRect(10 * s, -18 * s, 18 * s, 36 * s); cx.fillRect(110 * s, -18 * s, 14 * s, 36 * s);
  cx.fillStyle = '#7a4a1c'; cx.fillRect(20 * s, 18 * s, 22 * s, 40 * s); cx.fillStyle = '#ffd23c'; cx.beginPath(); cx.arc(150 * s, 0, 14 * s, 0, 7); cx.fill(); cx.restore(); }
function combattant(f, i, v){
  const p = pose(f), im = img(f.id + '-' + p), base = PERSOS[f.id].haut * 1.18 * v.s;
  const X = v.ox + f.x * v.s, Y = v.sol - f.y * v.s;
  if(!pret(im)){ cx.fillStyle = i ? '#e63b2e' : '#2f7de1'; cx.fillRect(X - 40 * v.s, Y - base, 80 * v.s, base); return; }
  let h = base * (RATIO[p] || 1), w = h * im.naturalWidth / im.naturalHeight;
  if(p === 'ko'){ w = base * 1.25; h = w * im.naturalHeight / im.naturalWidth; }
  let dx = 0; if(p === 'poing' || p === 'pied' || p === 'lance') dx = w * .18 * f.face;   // le corps reste à sa place, le bras / la jambe dépasse
  const bob = ['idle', 'marche'].includes(f.st) && p === 'garde' ? Math.sin((jeu.e.tick + i * 20) / (f.st === 'marche' ? 5 : 14)) * 4 * v.s : 0;
  const an = animDe(f, p, i);
  let ax = 0; if(an){ const k = base / 440; w = an.a[1] * k; h = an.a[2] * k; dx = 0; ax = an.a[3] * k; }
  const retourne = an ? f.face < 0 : (f.face < 0) !== INVERSE.has(f.id + '-' + p);
  cx.save(); cx.translate(X + dx, Y + (an ? 0 : bob));
  if(f.st === 'chute'){ cx.rotate(-f.face * Math.min(1.2, f.t / 18)); }
  if(f.invul > 0 && (jeu.e.tick >> 2) % 2) cx.globalAlpha = .55;
  if(retourne) cx.scale(-1, 1);
  // aura pendant le super et quand la jauge est pleine
  if(f.coup === 'super' || f.jauge >= 100){ cx.save(); cx.globalCompositeOperation = 'lighter'; const g = cx.createRadialGradient(0, -h * .5, h * .1, 0, -h * .5, h * .7); g.addColorStop(0, couleurEl(PERSOS[f.id].el) + '66'); g.addColorStop(1, '#0000'); cx.fillStyle = g; cx.fillRect(-h, -h * 1.2, h * 2, h * 1.4); cx.restore(); }
  if(an) cx.drawImage(an.im, an.idx * an.a[1], 0, an.a[1], an.a[2], -ax, -h, w, h); else cx.drawImage(im, -w / 2, -h, w, h);
  cx.restore();
  if(f.coup === 'arme' && f.t < 34) tenue(f, X, Y, base);
  if(f.arme){ const by = Y - base * 1.12 + Math.sin(jeu.e.tick / 8) * 6, r = 26 * v.s + 10; cx.save(); cx.fillStyle = 'rgba(255,210,60,.3)'; cx.beginPath(); cx.arc(X, by, r * 1.3, 0, 7); cx.fill();
    cx.font = `${Math.round(r * 1.3)}px sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(ARMES[f.arme].ico, X, by); cx.font = `800 ${Math.round(r * .55)}px 'Baloo 2', sans-serif`; cx.lineWidth = 4; cx.strokeStyle = '#000'; cx.strokeText('★ prêt !', X, by - r * 1.4); cx.fillStyle = '#ffd23c'; cx.fillText('★ prêt !', X, by - r * 1.4); cx.restore(); }
  if(p === 'ko' && (f.st === 'ko' || f.st === 'sol')){ for(let k = 0; k < 3; k++){ const a = jeu.e.tick / 9 + k * 2.1; cx.font = `${Math.round(26 * v.s * 1.4)}px sans-serif`; cx.fillText('⭐', X + Math.cos(a) * 50 * v.s, Y - 120 * v.s + Math.sin(a) * 14 * v.s); } }
}
function projectile(p, v){
  if(p.retard > 0){ if(p.el === 'orage'){ const o = jeu.e.f[1 - p.qui], X = v.ox + o.x * v.s, a = .35 + .3 * Math.sin(jeu.e.tick * .5);   // l'orage prévient : un cercle au sol sous l'autre
      cx.save(); cx.strokeStyle = `rgba(255,242,122,${a})`; cx.lineWidth = 5; cx.beginPath(); cx.ellipse(X, v.sol + 4, 110 * v.s, 26 * v.s, 0, 0, 7); cx.stroke(); cx.restore(); } return; }
  if(p.el === 'datte' || p.el === 'roquette' || p.el === 'jarre' || p.el === 'orage') return arme(p, v);
  const X = v.ox + p.x * v.s, Y = v.sol - p.y * v.s, r = p.r * v.s * 1.3, c = couleurEl(p.el), t = jeu.e.tick;
  cx.save(); cx.translate(X, Y); cx.globalCompositeOperation = 'lighter';
  const g = cx.createRadialGradient(0, 0, r * .1, 0, 0, r * 1.6); g.addColorStop(0, '#ffffff'); g.addColorStop(.35, c); g.addColorStop(1, '#0000'); cx.fillStyle = g; cx.beginPath(); cx.arc(0, 0, r * 1.6, 0, 7); cx.fill();
  cx.globalCompositeOperation = 'source-over'; cx.strokeStyle = c; cx.fillStyle = c; cx.lineWidth = Math.max(2, r * .08);
  if(p.el === 'eclair' || p.el === 'foudre'){ cx.strokeStyle = '#fff'; for(let k = 0; k < 5; k++){ cx.beginPath(); let a = k * 1.26 + t * .3; cx.moveTo(0, 0); for(let s = 1; s < 5; s++) cx.lineTo(Math.cos(a) * r * s / 3 + (Math.random() - .5) * r * .4, Math.sin(a) * r * s / 3 + (Math.random() - .5) * r * .4); cx.stroke(); } }
  else if(p.el === 'jasmin'){ for(let k = 0; k < 8; k++){ cx.save(); cx.rotate(t * .15 + k * .785); cx.fillStyle = k % 2 ? '#ffffff' : '#ffd6f0'; cx.beginPath(); cx.ellipse(r * .55, 0, r * .32, r * .13, 0, 0, 7); cx.fill(); cx.restore(); } cx.fillStyle = '#ffd23c'; cx.beginPath(); cx.arc(0, 0, r * .16, 0, 7); cx.fill(); }
  else if(p.el === 'vague'){ cx.lineWidth = r * .18; for(let k = 0; k < 3; k++){ cx.strokeStyle = ['#ffffff', '#4ad0ff', '#1a7fd6'][k]; cx.beginPath(); cx.arc(-Math.sign(p.vx) * r * .3 * k, 0, r * (1 - k * .22), -1.2, 1.2); cx.stroke(); } }
  else if(p.el === 'citrouille'){ cx.fillStyle = '#ff8c1a'; cx.beginPath(); cx.ellipse(0, 0, r * .6, r * .5, 0, 0, 7); cx.fill(); cx.fillStyle = '#2a1000'; cx.beginPath(); cx.moveTo(-r * .3, -r * .1); cx.lineTo(-r * .15, -r * .3); cx.lineTo(-r * .02, -r * .1); cx.fill(); cx.beginPath(); cx.moveTo(r * .3, -r * .1); cx.lineTo(r * .15, -r * .3); cx.lineTo(r * .02, -r * .1); cx.fill(); cx.beginPath(); cx.ellipse(0, r * .18, r * .3, r * .1, 0, 0, 3.14); cx.fill(); cx.fillStyle = '#3a8a2a'; cx.fillRect(-r * .06, -r * .62, r * .12, r * .16); }
  else if(p.el === 'cheval'){ cx.font = `${Math.round(r * 1.2)}px sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; if(p.vx < 0) cx.scale(-1, 1); cx.fillText('🐎', 0, 0); }
  else if(p.el === 'masque'){ cx.rotate(t * .2); cx.fillStyle = '#ffcc33'; cx.beginPath(); cx.ellipse(0, 0, r * .6, r * .35, 0, 0, 7); cx.fill(); cx.fillStyle = '#2a1400'; cx.beginPath(); cx.ellipse(-r * .25, 0, r * .12, r * .07, 0, 0, 7); cx.ellipse(r * .25, 0, r * .12, r * .07, 0, 0, 7); cx.fill(); }
  else if(p.el === 'boulet' || p.el === 'rocher'){ cx.fillStyle = p.el === 'boulet' ? '#333' : '#b08850'; cx.beginPath(); for(let k = 0; k < 9; k++){ const a = k / 9 * 6.28, rr = r * (p.el === 'rocher' ? .55 + ((k * 7) % 3) * .08 : .55); cx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } cx.fill(); }
  else if(p.el === 'lance'){ cx.rotate(p.vx < 0 ? Math.PI : 0); cx.strokeStyle = '#8a5a2a'; cx.lineWidth = r * .12; cx.beginPath(); cx.moveTo(-r, 0); cx.lineTo(r * .5, 0); cx.stroke(); cx.fillStyle = '#e0a060'; cx.beginPath(); cx.moveTo(r * .9, 0); cx.lineTo(r * .4, -r * .2); cx.lineTo(r * .4, r * .2); cx.fill(); }
  else if(p.el === 'venin' || p.el === 'bulles'){ for(let k = 0; k < 6; k++){ const a = k + t * .1; cx.globalAlpha = .8; cx.beginPath(); cx.arc(Math.cos(a) * r * .45, Math.sin(a * 1.3) * r * .45, r * .2, 0, 7); p.el === 'bulles' ? cx.stroke() : cx.fill(); } }
  else { for(let k = 0; k < 7; k++){ const a = k + t * .12; cx.globalAlpha = .5; cx.beginPath(); cx.arc(Math.cos(a) * r * .4, Math.sin(a) * r * .4, r * .45, 0, 7); cx.fill(); } }
  cx.restore();
}
function arme(p, v){   // les projectiles des armes spéciales (dessinés par le code, pour rire)
  const X = v.ox + p.x * v.s, Y = v.sol - p.y * v.s, s = v.s, t = jeu.e.tick, d = Math.sign(p.vx) || 1;
  cx.save(); cx.translate(X, Y);
  if(p.el === 'datte'){ cx.scale(d, 1); cx.fillStyle = '#5a2a0c'; cx.beginPath(); cx.ellipse(0, 0, 30 * s, 13 * s, 0, 0, 7); cx.fill(); cx.fillStyle = '#9a5a22'; cx.beginPath(); cx.ellipse(-4 * s, -4 * s, 20 * s, 5 * s, 0, 0, 7); cx.fill();
    cx.strokeStyle = 'rgba(255,220,150,.6)'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(-36 * s, 0); cx.lineTo(-90 * s, 0); cx.stroke(); }
  else if(p.el === 'roquette'){ cx.scale(d, 1);
    for(let k = 0; k < 6; k++){ cx.fillStyle = ['#ffd23c', '#ff8c1a', '#ff3b1f'][k % 3]; cx.globalAlpha = .8; cx.beginPath(); cx.arc((-80 - k * 22 - Math.random() * 10) * s, (Math.random() - .5) * 20 * s, (22 - k * 3) * s, 0, 7); cx.fill(); } cx.globalAlpha = 1;
    cx.fillStyle = '#c8102e'; cx.beginPath(); cx.moveTo(70 * s, 0); cx.quadraticCurveTo(30 * s, -30 * s, -60 * s, -22 * s); cx.lineTo(-60 * s, 22 * s); cx.quadraticCurveTo(30 * s, 30 * s, 70 * s, 0); cx.fill();   // un gros piment rouge (la harissa !)
    cx.fillStyle = '#2f8a2a'; cx.beginPath(); cx.moveTo(-60 * s, -14 * s); cx.lineTo(-84 * s, -26 * s); cx.lineTo(-84 * s, 26 * s); cx.lineTo(-60 * s, 14 * s); cx.fill();
    cx.fillStyle = 'rgba(255,255,255,.45)'; cx.beginPath(); cx.ellipse(10 * s, -12 * s, 40 * s, 5 * s, -.08, 0, 7); cx.fill(); }
  else if(p.el === 'jarre'){ cx.rotate(Math.sin(t * .3 + p.x) * .25); cx.fillStyle = '#c9763a'; cx.beginPath(); cx.ellipse(0, 0, 38 * s, 46 * s, 0, 0, 7); cx.fill(); cx.fillRect(-16 * s, -62 * s, 32 * s, 22 * s);
    cx.fillStyle = '#e8b27a'; cx.fillRect(-22 * s, -66 * s, 44 * s, 8 * s); cx.strokeStyle = '#1f3c88'; cx.lineWidth = 5 * s; cx.beginPath(); cx.arc(0, 0, 30 * s, .3, 2.8); cx.stroke(); cx.beginPath(); cx.arc(0, -6 * s, 30 * s, 3.5, 5.9); cx.stroke(); }
  cx.restore();
}
function eclairs(v){ if(!jeu.eclairs) return; jeu.eclairs.forEach(z => { const X = v.ox + z.x * v.s; cx.save(); cx.globalAlpha = Math.min(1, z.vie / 10); cx.strokeStyle = '#fffbd0'; cx.shadowColor = '#fff27a'; cx.shadowBlur = 25; cx.lineWidth = 10 * v.s + 4;
  cx.beginPath(); let x = X + (Math.random() - .5) * 30, y = 0; cx.moveTo(x, y); while(y < v.sol){ y += 40 + Math.random() * 40; x = X + (Math.random() - .5) * 90 * v.s; cx.lineTo(x, Math.min(y, v.sol)); } cx.stroke(); cx.restore(); }); }
function hud(){
  const e = jeu.e;
  e.f.forEach((f, i) => { const k = i + 1, frac = Math.max(0, f.pv / f.pvMax); $('vi' + k).style.transform = `scaleX(${frac})`; $('vu' + k).style.transform = `scaleX(${frac})`;
    const j = $('jg' + k); j.firstChild.style.transform = `scaleX(${f.jauge / 100})`; j.classList.toggle('plein', f.jauge >= 100);
    [...$('ro' + k).children].forEach((s, n) => s.classList.toggle('g', n < f.gagnes)); });
  $('chrono').textContent = Math.ceil(e.timer / TPS);
  const bS = $('tS'), moi = e.f[jeu.mode === 'ligne' && !jeu.hote ? 1 : 0]; if(bS){ const html = moi.arme ? ARMES[moi.arme].ico + '<small>tire !</small>' : '★<small>' + (R.simple ? 'spécial' : 'spécial') + '</small>'; if(bS.dataset.h !== html){ bS.dataset.h = html; bS.innerHTML = html; bS.classList.toggle('arme', !!moi.arme); } }
  const ts = $('tS'); if(ts) ts.classList.toggle('pret', e.f[0].jauge >= 100);
}

/* ---------- les écrans ---------- */
const ecran = id => { document.querySelectorAll('.ecran').forEach(x => x.classList.toggle('on', x.id === id)); };
document.querySelectorAll('[data-retour]').forEach(b => b.onclick = () => ecran('eTitre'));
let choixHeros = null, apresHeros = null;
function grilleHeros(titre, sous, liste, defaut, suite){
  $('hTitre').textContent = titre; $('hSous').textContent = sous || ''; choixHeros = defaut || liste[0]; apresHeros = suite;
  $('gHeros').innerHTML = liste.map(id => { const p = PERSOS[id]; return `<button class="carte${id === choixHeros ? ' choisi' : ''}" data-id="${id}"><img src="${IMG}${id}-garde.webp" alt="" onerror="this.src='${IMG}${id}-face.webp';this.onerror=null"><b>${p.nom}</b><small>${p.style || ''} · <span class="ar">${p.ar}</span></small></button>`; }).join('');
  $('gHeros').querySelectorAll('.carte').forEach(b => b.onclick = () => { choixHeros = b.dataset.id; $('gHeros').querySelectorAll('.carte').forEach(x => x.classList.toggle('choisi', x === b)); joue('bloque', .4); });
  ecran('eHeros');
}
$('bHerosOk').onclick = () => { ac(); if(apresHeros) apresHeros(choixHeros); };
function ouvert(n){ return n === 1 || (sv.mondes[n - 1] || 0) > 0; }
function carteMondes(){
  $('gMondes').innerHTML = MONDES.map(m => { const o = ouvert(m.id), s = sv.mondes[m.id] || 0, p = PERSOS[m.mechant];
    return `<button class="carte monde${o ? '' : ' ferme'}" data-m="${m.id}" ${o ? '' : 'aria-disabled="true"'}><img class="fond" src="${IMG}arene-${m.arene}.webp" alt=""><img class="mech" src="${IMG}${m.mechant}-garde.webp" alt="" onerror="this.remove()"><span class="cad">${o ? m.id : '🔒'}</span><b>${m.lieu}</b><small>${p.nom}<br><span class="etoiles">${'★'.repeat(s)}${'☆'.repeat(3 - s)}</span></small></button>`; }).join('');
  $('gMondes').querySelectorAll('.carte').forEach(b => b.onclick = () => { const n = +b.dataset.m; if(!ouvert(n)){ joue('bloque', .5); return; } lanceMonde(n); });
  ecran('eMondes');
}
function lanceMonde(n){
  const m = MONDES[n - 1];
  annonce(`Monde ${n} · ${m.lieu}`, `${PERSOS[sv.heros || 'anis'].nom} contre ${PERSOS[m.mechant].nom}`, 2200);
  demarre(sv.heros || 'anis', m.mechant, { mode:'aventure', monde:n });
  dit(`Monde ${n}, ${m.lieu}. ${PERSOS[sv.heros || 'anis'].nom} contre ${PERSOS[m.mechant].nom} !`, `${m.ar}. ${PERSOS[sv.heros || 'anis'].ar} ضد ${PERSOS[m.mechant].ar}!`);
}
function finMatch(){
  if(!jeu) return; const e = jeu.e, fin = e.fin, mode = jeu.mode, n = jeu.monde; jeu.fini = true;
  const g = fin.gagnant, gp = PERSOS[e.f[g].id];
  annonce(gp.nom + ' gagne !', gp.ar + ' يفوز!', 2200); dit(gp.nom + ' gagne le combat !', gp.ar + ' يفوز!');
  sv.combats++; let st = 0;
  if(mode === 'ligne'){ const moiI = jeu.hote ? 0 : 1, nom = jeu.noms ? jeu.noms[g] : gp.nom, net = jeu.net; if(g === moiI) sv.victoiresLigne = (sv.victoiresLigne || 0) + 1;
    joue('foule', .8); sauve(); if(window.Famille && joueur && g === moiI) Famille.score('3arka', 'duels', sv.victoiresLigne, joueur).catch(() => {}); net.finCombat();
    setTimeout(() => { quitteCombat(); $('fTitre').textContent = g === moiI ? `Bravo ${joueur || ''} ! Tu as gagné le duel !` : `${nom} gagne le duel !`; $('fEt').textContent = g === moiI ? '🏆' : '🤝';
      $('fTexte').textContent = `Rounds : ${fin.rounds[0]} à ${fin.rounds[1]}.` + (g === moiI ? '' : ' Pas grave : la revanche t\'attend !');
      $('fBoutons').innerHTML = ''; [['⚔️ Revanche', () => net.ouvre(), 'gros or'], ['🏠 Menu', () => { net.quitter(); ecran('eTitre'); }, 'petit']].forEach(([t, f, c]) => { const b = document.createElement('button'); b.className = c; b.textContent = t; b.onclick = f; $('fBoutons').appendChild(b); }); ecran('eFin'); }, 2600);
    return; }
  if(mode === 'aventure'){ st = etoiles(fin, 0); if(st){ sv.victoires++; sv.mondes[n] = Math.max(sv.mondes[n] || 0, st); } }
  if(mode !== 'aventure' || st) joue('foule', .8); sauve(); if(window.Famille && joueur && mode === 'aventure') Famille.score('3arka', 'etoiles', totalEtoiles(), joueur).catch(() => {});
  setTimeout(() => {
    const mech = mode === 'aventure' ? PERSOS[MONDES[n - 1].mechant].nom : '';
    quitteCombat();
    $('fTitre').textContent = mode === 'aventure' ? (st ? `Bravo ! Tu as battu ${mech} !` : `${mech} a gagné cette fois…`) : `${gp.nom} gagne le duel !`;
    $('fEt').textContent = mode === 'aventure' ? '★'.repeat(st) + '☆'.repeat(3 - st) : '🏆';
    $('fTexte').textContent = mode === 'aventure' ? (st ? (n < 10 ? `Le monde ${n + 1} est ouvert : ${MONDES[n].lieu}.` : 'Tu as délivré toute la Tunisie ! Tu es le champion de 3arka 🏆') : 'Pas grave : réessaie, garde-toi (🛡️) quand il attaque, et lance ton coup spécial ★ quand ta jauge brille.') : `Rounds : ${fin.rounds[0]} à ${fin.rounds[1]}.`;
    const bt = []; if(mode === 'aventure'){ bt.push(['🔁 Rejouer', () => lanceMonde(n), 'gros']); if(st && n < 10) bt.push(['➡️ Monde suivant', () => lanceMonde(n + 1), 'gros or']); bt.push(['🗺️ Les mondes', carteMondes, 'petit']); }
    else { bt.push(['🔁 Revanche', () => demarre(e.f[0].id, e.f[1].id, { mode, arene:jeu ? jeu.arene : null }), 'gros or']); bt.push(['🏠 Menu', () => ecran('eTitre'), 'petit']); }
    $('fBoutons').innerHTML = ''; bt.forEach(([t, f, c]) => { const b = document.createElement('button'); b.className = c; b.textContent = t; b.onclick = f; $('fBoutons').appendChild(b); });
    ecran('eFin');
  }, 2600);
}

$('bAventure').onclick = async () => { ac(); if(!joueur) await quiJoue(true); grilleHeros('Choisis ton héros', 'Ton héros garde ses étoiles dans chaque monde.', HEROS, sv.heros, h => { sv.heros = h; sauve(); carteMondes(); }); };
$('bDuel').onclick = () => { ac(); const libres = HEROS.concat(MONDES.filter(m => (sv.mondes[m.id] || 0) > 0).map(m => m.mechant));
  grilleHeros('Joueur 1 : choisis ton combattant', 'Les méchants battus dans l\'aventure peuvent aussi se battre ici.', libres, sv.heros, a => grilleHeros('Joueur 2 : à toi !', 'Joueur 2 : flèches et pavé numérique, ou une manette.', libres, libres.find(x => x !== a), b => demarre(a, b, { mode:'duel' }))); };
$('bEntr').onclick = () => { ac(); grilleHeros('Entraînement', 'Le mannequin ne riposte pas, ta vie et ta jauge se remplissent : essaie tous les coups.', HEROS, sv.heros, h => demarre(h, 'golem', { mode:'entr', rounds:9 })); };
$('bJoueur').onclick = () => quiJoue(true);
$('bCmd').onclick = () => { $('cmdTexte').innerHTML = `<b>Sur tablette :</b> la croix à gauche pour bouger (▲ sauter, ▼ s'accroupir), à droite 👊 poing, 💥 poing fort, 🦶 pied, ⚡ pied fort, 🛡️ garde (avec ▼ : garde basse), 🤼 projection (de près), ★ coup spécial (il choisit tout seul : boule d'énergie de loin, ruée de près, coup en l'air si l'autre saute, et le <b>super</b> quand ta jauge brille).<br><br>
  <b>Au clavier, joueur 1 :</b> <kbd>Z Q S D</kbd> ou <kbd>W A S D</kbd> bouger · <kbd>J</kbd> poing · <kbd>K</kbd> poing fort · <kbd>U</kbd> pied · <kbd>I</kbd> pied fort · <kbd>O</kbd> garde · <kbd>H</kbd> projection · <kbd>Espace</kbd> spécial.<br>
  <b>Joueur 2 :</b> flèches · pavé numérique <kbd>1</kbd> <kbd>2</kbd> <kbd>4</kbd> <kbd>5</kbd> · <kbd>6</kbd> garde · <kbd>0</kbd> projection · <kbd>Entrée</kbd> spécial. <kbd>P</kbd> pause.<br><br>
  <b>Les coups secrets</b> (avant = vers l'adversaire) : ▼ puis avant puis 👊 = boule d'énergie · ▼ puis arrière puis 🦶 = ruée · ▼ puis ▲ puis 💥 = coup en l'air · avant + 💥 = coup par-dessus (il passe la garde basse) · ▼ + ⚡ = balayage (il passe la garde debout) · 👊 👊 💥 puis un spécial = combo.<br><br>
  <b>Garder :</b> 🛡️, ou reculer quand l'autre attaque. Debout, on arrête les coups hauts ; accroupi, les coups bas. Une projection ne se garde pas, mais on s'en dégage en appuyant aussitôt sur 🤼.`; ecran('eCmd'); };
$('bRegl').onclick = () => { $('rLangue').value = R.langue; $('rDoux').checked = R.doux; $('rSimple').checked = R.simple; $('rFlash').checked = R.flash; $('rSon').checked = R.son; ecran('eRegl'); };
['rLangue', 'rDoux', 'rSimple', 'rFlash', 'rSon'].forEach(id => $(id).onchange = () => { R.langue = $('rLangue').value; R.doux = $('rDoux').checked; R.simple = $('rSimple').checked; R.flash = $('rFlash').checked; R.son = $('rSon').checked; store.set('3arka-reglages', R); if(!R.son) stopMusique(); majAideTitre(); });
$('bRec').onclick = async () => { ecran('eRec'); $('recTexte').textContent = '…'; const rows = window.Famille ? await Famille.highscores('3arka', 'etoiles', 10).catch(() => null) : null;
  $('recTexte').innerHTML = rows && rows.length ? rows.map((r, i) => `${['🥇', '🥈', '🥉'][i] || (i + 1) + '.'} <b>${r.player || r.name || ''}</b> : ${r.score} ⭐`).join('<br>') : 'Pas encore de record : sois le premier à gagner des étoiles !'; };
$('bTourne').onclick = () => { document.body.classList.add('portraitok'); if(jeu) jeu.der = performance.now(); };
const PORTRAIT = matchMedia('(orientation:portrait) and (max-width:900px)');
const tourneVisible = () => PORTRAIT.matches && !document.body.classList.contains('portraitok');


/* ---------- l'aide : les touches expliquées (accueil, ❔ pendant le combat, et avant le tout premier combat) ---------- */
function aideHTML(complet){
  const tab = window.matchMedia('(pointer:coarse)').matches;
  const t = (ic, txt, cl = '') => `<div class="t"><i class="${cl}">${ic}</i><span>${txt}</span></div>`;
  let h = `<h3>${complet ? '🎮 Comment jouer ?' : '🎮 Comment jouer ? (en bref)'}</h3><div class="cols">
    ${t('◀ ▶', '<b>Bouger</b> : la croix à gauche (vers l\'autre = avancer)', 'croix')}
    ${t('▲', '<b>Sauter</b> · ▼ <b>s\'accroupir</b>')}
    ${t('↗', '<b>Saut en avant</b> (haut + vers lui) : tu passes <b>par-dessus</b> et tu retombes derrière lui !')}
    ${t('👊', '<b>Poing</b> (rapide)')}
    ${R.simple ? '' : t('💥', '<b>Poing fort</b> (lent mais il fait mal)')}
    ${t('🦶', '<b>Pied</b> (plus long)')}
    ${R.simple ? '' : t('⚡', '<b>Pied fort</b> · avec ▼ : balayage')}
    ${t('🛡️', '<b>Garde</b> : tiens-la quand il attaque (avec ▼ : garde basse)')}
    ${R.simple ? '' : t('🤼', '<b>Projection</b> : tout près de lui')}
    ${t('★', '<b>Coup spécial</b> : il lance ton pouvoir ; quand ta <b>jauge brille</b>, c\'est le SUPER !')}
    ${t('🎁', '<b>3 coups d\'affilée</b> sans en recevoir : tu gagnes une <b>arme spéciale</b> 🌴 mitraillette à dattes, 🌶️ bazouka à harissa, 🏺 pluie de jarres ou ⚡ orage de Djerba. Appuie sur ★ pour la tirer : elle ne se garde pas !')}
  </div>`;
  h += `<div class="clav">⌨️ <b>Au clavier</b> — joueur 1 : <kbd>Z Q S D</kbd> ou <kbd>W A S D</kbd> bouger · <kbd>J</kbd> poing · <kbd>K</kbd> poing fort · <kbd>U</kbd> pied · <kbd>I</kbd> pied fort · <kbd>O</kbd> garde · <kbd>H</kbd> projection · <kbd>Espace</kbd> spécial · <kbd>P</kbd> pause.`
    + (complet ? `<br>Joueur 2 (duel) : <kbd>flèches</kbd> · pavé <kbd>1</kbd> poing <kbd>2</kbd> poing fort <kbd>4</kbd> pied <kbd>5</kbd> pied fort · <kbd>6</kbd> garde · <kbd>0</kbd> projection · <kbd>Entrée</kbd> spécial.` : '') + `</div>`;
  if(complet) h += `<div class="secret">💡 <b>Astuces</b> : reculer quand il frappe, ça garde aussi. Debout tu arrêtes les coups hauts, accroupi les coups bas. Une projection ne se garde pas : appuie vite sur 🤼 pour t'en dégager. Enchaîne 👊 👊 💥 puis ★ pour un combo !</div>`;
  if(!tab && complet) h += '';
  return h;
}
function majAideTitre(){ const a = $('aideTitre'); if(a) a.innerHTML = aideHTML(false) + `<div style="text-align:center;margin-top:6px"><button class="petit" id="bAideTout">📖 Tous les coups secrets</button></div>`; const b = $('bAideTout'); if(b) b.onclick = () => $('bCmd').onclick(); }
let aidePause = false;
function ouvreAide(){ if(!jeu) return; aidePause = !jeu.pause && jeu.mode !== 'ligne'; if(aidePause) basculePause(); $('annonce').classList.remove('on'); $('aideJeuTexte').innerHTML = aideHTML(true); $('aideJeu').classList.add('on'); dit('Voici les touches. Touche Reprendre quand tu es prêt.', 'هذه هي الأزرار. اضغط للمواصلة عندما تكون جاهزا.'); }
function fermeAide(){ $('aideJeu').classList.remove('on'); if(jeu && aidePause && jeu.pause) basculePause(); aidePause = false; }
$('bAideJeu').onclick = ouvreAide; $('bAideOk').onclick = fermeAide;

/* ---------- la ligne des commandes en haut, et « Quitter » (29/11, demande du papa) ---------- */
function ligneCommandes(){
  const l = $('ligneCmd'); if(!jeu){ l.classList.remove('on'); return; }
  const tact = $('pad').classList.contains('on');
  const t1 = tact ? (R.simple ? '◀ ▶ bouger · ▲ sauter · ↗ par-dessus · 👊 poing · 🦶 pied · 🛡️ garde · ★ spécial' : '◀ ▶ bouger · ▲ sauter · ↗ ↖ saut en avant (par-dessus !) · ▼ accroupi · 👊 poing · 💥 fort · 🦶 pied · ⚡ fort · 🛡️ garde · 🤼 prise · ★ spécial')
    : 'Z Q S D (ou W A S D) bouger · Z/W sauter · Z/W + D : saut par-dessus · S accroupi · J poing · K fort · U pied · I fort · O garde · H prise · Espace spécial';
  const t2 = jeu.mode === 'duel' ? ' — Joueur 2 : flèches · 1 poing · 2 fort · 4 pied · 5 fort · 6 garde · 0 prise · Entrée spécial' : '';
  l.textContent = t1 + t2 + (jeu.mode === 'ligne' ? '' : (tact ? '' : ' · P pause')); l.classList.add('on');
}
let quitteArme = false, quitteT = 0;
$('bQuitte').onclick = () => {
  if(!jeu) return;
  if(!quitteArme){ quitteArme = true; $('bQuitte').textContent = '🚪 Sûr ? Touche encore'; clearTimeout(quitteT); quitteT = setTimeout(() => { quitteArme = false; $('bQuitte').textContent = '🚪 Quitter'; }, 3000); return; }
  const mode = jeu.mode, net = jeu.net; quitteArme = false; $('aideJeu').classList.remove('on');
  if(mode === 'ligne' && net) net.quitter();
  quitteCombat(); if(mode === 'aventure') carteMondes(); else ecran('eTitre');
};

/* ---------- le duel en ligne (chacun sur sa tablette, sur invitation) ---------- */
const NET = new Reseau({
  joueur:() => joueur, heros:() => sv.herosLigne || sv.heros || 'anis', tete:h => (IMG + h + '-face.webp').replace(location.origin, ''), PERSOS,
  message:(t, ms) => annonce(t, '', ms || 2500), son:k => joue(k, .6), dit,
  montre:id => ecran(id), menu:() => ecran('eTitre'),
  areneAuHasard:() => MONDES[Math.floor(Math.random() * MONDES.length)].arene,
  choisitHeros:cb => choisitLigne(cb),
  demarreLigne:o => { demarre(o.a, o.b, { mode:'ligne', graine:o.graine, arene:o.arene, net:o.net, hote:o.hote, noms:o.noms, rounds:2 }); annonce('⚔️ Duel en ligne', o.noms[0] + ' contre ' + o.noms[1], 2200); },
  etat:() => (jeu && jeu.mode === 'ligne' ? jeu.e : null),
  recoitEvenements:ev => { if(jeu && jeu.mode === 'ligne' && !jeu.hote) evenements(ev); },
  quitteLigne:() => { if(jeu && jeu.mode === 'ligne'){ quitteCombat(); ecran('eTitre'); } }
});
function choisitLigne(cb){ const libres = HEROS.concat(MONDES.filter(m => (sv.mondes[m.id] || 0) > 0).map(m => m.mechant));
  grilleHeros('Duel en ligne : choisis ton combattant', 'Ton adversaire joue sur sa tablette ou son ordinateur. Les méchants battus dans l\'aventure peuvent aussi se battre.', libres, sv.herosLigne || sv.heros, h => { sv.herosLigne = h; sauve(); cb(); }); }
$('bLigne').onclick = async () => { ac(); if(!joueur) await quiJoue(true); if(!joueur) return; choisitLigne(() => NET.ouvre()); };
try{ if(window.Famille && Famille.enPartie) Famille.enPartie(() => !!(NET.enJeu && !NET.fini)); }catch(e){}
/* ---------- départ ---------- */
majAideTitre();
window.__3arka = { NET, R, get sv(){ return sv; }, demarre, PERSOS, MONDES, jeu:null, quitteCombat };
requestAnimationFrame(boucle);
const p0 = window.Famille ? Famille.player() : null; if(p0) setJoueur(p0); else setTimeout(() => quiJoue(false), 400);
