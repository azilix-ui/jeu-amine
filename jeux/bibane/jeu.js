/* Bibane (بيبان) : le dessin, les doigts, les sons, les voix, la sauvegarde. Les règles et le solveur sont dans regles.js. */
import { depart, coups, joue, coupDe, grille, portee, porteSortie, peutBouger, resous, gagne, etoiles, temps, DIRS } from './regles.js';
import { MONDES } from './niveaux.js';

const $ = id => document.getElementById(id);
const J = new URL('../', import.meta.url).href, IMG = new URL('./img/', import.meta.url).href;
const store = { get(k, d){ try{ const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } }, set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
const INFO = {
  petits:{ n:'Les petits', ar:'الصِّغَارُ', sous:'Pour Amine : de grandes cases', fond:'fond_sidi', sol:'s_marbre', e:'🧒' },
  sidi:{ n:'Sidi Bou Saïd', ar:'سِيدِي بُو سَعِيد', sous:'Les premières portes', fond:'fond_sidi', sol:'s_terrasse', e:'🌊' },
  medina:{ n:'La médina', ar:'الْمَدِينَة', sous:'Des murs, des carreaux qui ne vont que dans un sens', fond:'fond_medina', sol:'s_marbre', e:'🕌' },
  djerba:{ n:'Djerba', ar:'جَرْبَة', sous:'Deux couleurs, de la glace', fond:'fond_djerba', sol:'s_marbre', e:'🌴' },
};
const COUL = { rouge:['#e63946', 'z-rouge', 'rouge', 'الأَحْمَر'], bleu:['#2f6fe0', 'z-bleu', 'bleu', 'الأَزْرَق'], jaune:['#ffcc1f', 'z-jaune', 'jaune', 'الأَصْفَر'],
  vert:['#2fae5a', 'z-vert', 'vert', 'الأَخْضَر'], violet:['#9b4fd6', 'z-violet', 'violet', 'البَنَفْسَجِي'], turquoise:['#1fc4c4', 'z-turquoise', 'turquoise', 'الفَيْرُوزِي'] };

/* ---------- les images ---------- */
const IM = {};
const img = s => { if(IM[s]) return IM[s]; const i = new Image(); i.decoding = 'async'; i.src = s; IM[s] = i; return i; };
const pret = i => i && i.complete && i.naturalWidth > 0;
for(const c in COUL){ img(J + 'kassar/img/' + COUL[c][1] + '.webp'); img(IMG + 'porte_' + c + '.webp'); }

/* ---------- la sauvegarde ---------- */
let joueur = null, sv = null;
const cle = () => 'bibane:' + joueur;
const petit = () => (joueur || '').toLowerCase() === 'amine';
const neuf = () => ({ niv:{}, mode:'tranquille', monde:'petits', t:0 });
function sauve(){ if(!joueur) return; sv.t = Date.now(); store.set(cle(), sv); }
const AV = J + 'avatars/';
async function setJoueur(n){
  joueur = n; sv = Object.assign(neuf(), store.get(cle(), {}) || {});
  if(!store.get(cle(), null)) sv.monde = petit() ? 'petits' : 'sidi';
  if(window.Famille && Famille.track){ Famille.track('bibane', n, [cle()]); try{ const r = await Famille.load('bibane', n), d = r && r[cle()]; if(d && joueur === n && (d.t || 0) > (sv.t || 0)){ sv = Object.assign(neuf(), d); store.set(cle(), sv); } }catch(e){} }
  menu();
}
async function choisir(){
  if(!window.Famille) return null;
  const n = await Famille.choosePlayer({ title:'Qui joue ?', cancel:!!joueur, extra:[{ name:'Anis', color:'#0f766e', emoji:'🧔' }, { name:'Imen', color:'#b4235a', emoji:'👩' }], avatar:k => `<img src="${AV}${k.name.toLowerCase()}.webp" alt="" onerror="this.remove()">` });
  if(n) await setJoueur(n); return n;
}
const etoilesTotal = () => Object.values(sv ? sv.niv : {}).reduce((a, x) => a + (x.e || 0), 0);
const fait = (m, i) => sv && sv.niv[m + '-' + i];
const gagnes = m => (MONDES.find(x => x.monde === m) || { niveaux:[] }).niveaux.filter((_, i) => fait(m, i)).length;
function ouvertMonde(k){ const i = MONDES.findIndex(x => x.monde === k); if(i <= 1) return true; return gagnes(MONDES[i - 1].monde) >= 5; }
const ouvertNiv = (m, i) => i === 0 || fait(m, i - 1) || fait(m, i);

/* ---------- la voix : consignes en français (Lulu pour Amine) ou en arabe ---------- */
let langue = store.get('bibane-langue', 'fr');
function dit(fr, ar){ if(langue === 'off') return; if(window.FamilleVoix && !FamilleVoix.on()) return; try{ speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(langue === 'ar' && ar ? ar : fr); u.lang = langue === 'ar' && ar ? 'ar' : 'fr-FR'; speechSynthesis.speak(u); }catch(e){} }
function boutonLangue(){ $('langue').textContent = langue === 'ar' ? '🗣️ العربية' : langue === 'fr' ? '🗣️ Français' : '🔇 Sans voix'; }
$('langue').onclick = () => { langue = langue === 'fr' ? 'ar' : langue === 'ar' ? 'off' : 'fr'; store.set('bibane-langue', langue); boutonLangue(); dit('Les carreaux rentrent chez eux !', 'الْمَرَبَّعَاتُ تَرْجِعُ إِلَى دِيَارِهَا!'); };

/* ---------- les sons : Web Audio, et les bruitages du site (porte, victoire) ---------- */
let AC = null, sonOn = store.get('bibane-son', true);
const ac = () => { if(!AC){ try{ AC = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){} } if(AC && AC.state === 'suspended') AC.resume(); return AC; };
function ton(f, d, type = 'sine', v = .1, f2 = 0, t0 = 0){ if(!sonOn) return; const a = ac(); if(!a) return; const t = a.currentTime + t0, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if(f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + .02); }
const BUF = {};
function charge(k, url){ const a = ac(); if(!a || BUF[k]) return; BUF[k] = 1; fetch(url).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, ko) => a.decodeAudioData(b, ok, ko))).then(b => BUF[k] = b).catch(() => { BUF[k] = 0; }); }
function joue_(k, v = .7){ if(!sonOn) return true; const a = ac(), b = BUF[k]; if(!a || !b || b === 1) return false; const s = a.createBufferSource(), g = a.createGain(); g.gain.value = v; s.buffer = b; s.connect(g); g.connect(a.destination); s.start(); return true; }
function sons(){ charge('porte', J + 'sons/houma-porte-ouvre.mp3'); charge('victoire', J + 'sons/jasmin-victoire.mp3'); charge('pop', J + 'houma/son.php?n=pop1'); charge('clap', J + 'houma/son.php?n=clap1'); }
const SON = {
  glisse(k){ ton(260, .12 + k * .03, 'triangle', .07, 180); },
  bute(){ ton(140, .08, 'square', .05, 90); },
  sort(){ if(!joue_('porte', .6)) ton(520, .3, 'triangle', .1, 900); setTimeout(() => { if(!joue_('pop', .5)) [784, 988, 1319].forEach((f, i) => ton(f, .2, 'triangle', .08, 0, i * .08)); }, 250); },
  non(){ ton(220, .15, 'sine', .08, 160); },
  gagne(){ if(!joue_('victoire', .7)) [523, 659, 784, 1047].forEach((f, i) => ton(f, .3, 'triangle', .1, 0, i * .12)); setTimeout(() => joue_('clap', .5), 400); },
  tap(){ ton(660, .05, 'sine', .06); },
};
function boutonSon(){ $('sonB').textContent = sonOn ? '🔊' : '🔇'; }
$('sonB').onclick = () => { sonOn = !sonOn; store.set('bibane-son', sonOn); boutonSon(); }; boutonSon();

/* ---------- le menu ---------- */
function montre(id){ document.querySelectorAll('.ecran').forEach(e => e.classList.toggle('on', e.id === id)); }
function menu(){
  montre('menu'); boutonLangue();
  $('who').innerHTML = joueur ? `<img src="${AV}${joueur.toLowerCase()}.webp" alt="" onerror="this.remove()">${esc(joueur)} · ⭐ ${etoilesTotal()}` : 'Qui joue ?';
  document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', (sv || neuf()).mode === b.dataset.mode));
  const m0 = (sv || neuf()).monde;
  $('mondes').innerHTML = MONDES.map(M => { const I = INFO[M.monde], o = ouvertMonde(M.monde), n = gagnes(M.monde);
    return `<button class="monde${m0 === M.monde ? ' on' : ''}${o ? '' : ' ferme'}" data-monde="${M.monde}" style="background-image:url(${IMG}${I.fond}.webp)"><b>${I.e} ${I.n}</b><span>${o ? n + ' / ' + M.niveaux.length + ' · ' + I.sous : '🔒 Gagne 5 niveaux du monde d\'avant'}</span></button>`; }).join('');
  const M = MONDES.find(x => x.monde === m0) || MONDES[0];
  $('nivTitre').textContent = INFO[M.monde].e + ' ' + INFO[M.monde].n + ' : les niveaux';
  $('niveaux').innerHTML = M.niveaux.map((n, i) => { const f = fait(M.monde, i), o = ouvertNiv(M.monde, i);
    return `<button class="niv${f ? ' fait' : ''}${o ? '' : ' ferme'}" data-niv="${i}">${o ? i + 1 : '🔒'}<small>${f ? '⭐'.repeat(f.e) : ''}</small></button>`; }).join('');
}
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if(!b) return;
  if(b.dataset.mode){ if(!sv) return; sv.mode = b.dataset.mode; sauve(); SON.tap(); menu(); }
  else if(b.dataset.monde){ if(!sv && !(await choisir())) return; if(!ouvertMonde(b.dataset.monde)){ SON.non(); return; } sv.monde = b.dataset.monde; sauve(); SON.tap(); menu(); }
  else if(b.dataset.niv != null){ if(!sv && !(await choisir())) return; const i = +b.dataset.niv; if(!ouvertNiv(sv.monde, i)){ SON.non(); bulle('Gagne d\'abord le niveau ' + i + ' !'); return; } ac(); sons(); lance(sv.monde, i); }
});
$('who').onclick = () => choisir();

/* ---------- la partie ---------- */
const cv = $('cv'), ctx = cv.getContext('2d'); let W = 0, H = 0, DPR = 1;
function taille(){ DPR = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); geo(); }
addEventListener('resize', taille);
let P = null;   // la partie : { monde, i, niv, E, hist, aide, t0, fin, anim, drag, sel, fx, geo }
function lance(m, i){
  const M = MONDES.find(x => x.monde === m), niv = M.niveaux[i]; if(!niv) return;
  P = { monde:m, i, niv, E:depart(niv), hist:[], aide:false, debut:0, tempsMax:sv.mode === 'champion' && !petit() ? temps(niv) : 0, fini:false, anim:null, drag:null, sel:-1, fx:[], indice:null, calme:performance.now(), sorties:{} };
  P.sol = img(J + 'maison/tex/' + INFO[m].sol + '.webp'); P.fond = img(IMG + INFO[m].fond + '.webp');
  montre('jeu'); $('jTitre').textContent = INFO[m].e + ' ' + INFO[m].n + ' · ' + (i + 1); $('tTemps').style.display = P.tempsMax ? '' : 'none';
  taille(); hud(); $('modal').classList.remove('on');
  if(m === 'petits' && i < 3) dit('Fais glisser le carreau jusqu\'à la porte de sa couleur !', 'اِسْحَبِ الْمُرَبَّعَ إِلَى بَابِ لَوْنِهِ!');
  else if(i === 0) dit('Bienvenue à ' + INFO[m].n + ' ! Les carreaux veulent rentrer chez eux.', 'مَرْحَبًا بِكَ فِي ' + INFO[m].ar + '!');
  if(m === 'medina' && i === 0) setTimeout(() => bulle('➡️ Les carreaux avec une flèche ne vont que dans ce sens. Les pierres ne bougent pas.', 4500), 1500);
  if(m === 'djerba' && i === 0) setTimeout(() => bulle('🎨 Un carreau à 2 couleurs sort 2 fois. ❄️ La glace fond quand d\'autres carreaux sortent.', 5000), 1500);
  if(!raf) raf = requestAnimationFrame(boucle);
}
// la géométrie : la cour au milieu, une case de marge pour les portes
function geo(){
  if(!P) return; const E = P.E, haut = 78, bas = 90, marge = 12;
  const S = Math.floor(Math.min((W - 2 * marge) / (E.w + 2.5), (H - haut - bas) / (E.h + 2.5), petit() ? 150 : 120));
  P.S = S; P.ox = Math.round((W - E.w * S) / 2); P.oy = Math.round(haut + (H - haut - bas - E.h * S) / 2);
}
const caseDe = (x, y) => [Math.floor((x - P.ox) / P.S), Math.floor((y - P.oy) / P.S)];

/* ---------- les doigts ---------- */
cv.addEventListener('pointerdown', e => {
  ac(); sons(); if(!P || P.fini || P.anim) return; cv.setPointerCapture(e.pointerId);
  const [cx, cy] = caseDe(e.clientX, e.clientY), g = grille(P.E); if(cx < 0 || cy < 0 || cx >= P.E.w || cy >= P.E.h) return;
  const i = g[cy * P.E.w + cx]; if(i < 0) return; const b = P.E.blocs[i];
  if(b.glace > 0){ SON.non(); secoue(i); bulle('❄️ Ce carreau est pris dans la glace : fais d\'abord sortir ' + b.glace + ' autre' + (b.glace > 1 ? 's' : '') + ' carreau' + (b.glace > 1 ? 'x' : '') + '.'); return; }
  P.sel = i; P.drag = { i, x0:e.clientX, y0:e.clientY, axe:null, d:0, id:e.pointerId }; P.calme = performance.now(); P.indice = null;
});
cv.addEventListener('pointermove', e => {
  const D = P && P.drag; if(!D || e.pointerId !== D.id) return; const dx = e.clientX - D.x0, dy = e.clientY - D.y0, b = P.E.blocs[D.i];
  if(!D.axe){ if(Math.hypot(dx, dy) < 8) return; D.axe = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; if(b.axe === 'h') D.axe = 'x'; if(b.axe === 'v') D.axe = 'y';
    const g = grille(P.E), d1 = D.axe === 'x' ? 'd' : 'b', d0 = D.axe === 'x' ? 'g' : 'h';
    D.max = peutBouger(b, d1) ? portee(P.E, g, b, d1) : 0; D.min = peutBouger(b, d0) ? portee(P.E, g, b, d0) : 0;
    D.sortP = peutBouger(b, d1) && !!porteSortie(P.E, g, b, d1, D.max); D.sortM = peutBouger(b, d0) && !!porteSortie(P.E, g, b, d0, D.min); }
  const v = (D.axe === 'x' ? dx : dy) / P.S, hi = D.max + (D.sortP ? 1.4 : .18), lo = -(D.min + (D.sortM ? 1.4 : .18));
  const avant = D.d; D.d = Math.max(lo, Math.min(hi, v)); if((avant < D.max + .02 && D.d >= D.max + .15 && !D.sortP) || (avant > -D.min - .02 && D.d <= -D.min - .15 && !D.sortM)) SON.bute();
});
const lache = e => {
  const D = P && P.drag; if(!D || e.pointerId !== D.id) return; P.drag = null; if(!D.axe) return;
  const pos = D.d >= 0, dir = D.axe === 'x' ? (pos ? 'd' : 'g') : (pos ? 'b' : 'h'), m = pos ? D.max : D.min, s = pos ? D.sortP : D.sortM, a = Math.abs(D.d);
  let c = null;
  if(s && a > m + .45) c = coupDe(P.E, D.i, dir, 0, true);
  else { const k = Math.min(m, Math.round(a)); if(k >= 1) c = coupDe(P.E, D.i, dir, k, false); }
  if(c) jouer(c, D.d); else { P.anim = { i:D.i, dir, de:D.d, a:0, t:0, dur:.15, retour:true }; }
};
cv.addEventListener('pointerup', lache); cv.addEventListener('pointercancel', lache);
// le clavier : Tab choisit un carreau, les flèches le font glisser d'une case (ou sortir), Échap ou P pause
addEventListener('keydown', e => {
  if(!P || P.fini || !document.querySelector('#jeu.on') || $('modal').classList.contains('on')) { if(e.key === 'Escape' && $('modal').classList.contains('on') && P && !P.fini) $('modal').classList.remove('on'); return; }
  const k = e.key; if(k === 'p' || k === 'P' || k === 'Escape'){ pause(); return; }
  if((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z'){ annule(); e.preventDefault(); return; }
  if(k === 'Tab'){ e.preventDefault(); const L = P.E.blocs.filter(b => !b.out); if(!L.length) return; const j = L.findIndex(b => b.i === P.sel); P.sel = L[(j + (e.shiftKey ? L.length - 1 : 1)) % L.length].i; SON.tap(); return; }
  const dir = { ArrowUp:'h', ArrowDown:'b', ArrowLeft:'g', ArrowRight:'d' }[k]; if(!dir || P.sel < 0 || P.anim) return; e.preventDefault();
  const b = P.E.blocs[P.sel]; if(!b || b.out) return; const g = grille(P.E); if(!peutBouger(b, dir)){ SON.non(); return; }
  const m = portee(P.E, g, b, dir); const c = m >= 1 ? coupDe(P.E, P.sel, dir, 1, false) : coupDe(P.E, P.sel, dir, 0, true);
  if(c) jouer(c, 0); else { SON.bute(); secoue(P.sel); }
});

/* ---------- jouer un coup ---------- */
function jouer(c, de){
  if(!P.debut) P.debut = performance.now();
  const { E, ev } = joue(P.E, c); P.hist.push(P.E); P.E = E; P.calme = performance.now(); P.indice = null;
  const sgn = c.dir === 'd' || c.dir === 'b' ? 1 : -1, cible = c.sortie ? sgn * (c.k + (c.dir === 'g' || c.dir === 'd' ? P.E.w : P.E.h) + 1) : sgn * c.k;
  // l'animation part de là où le doigt a lâché le carreau (de, en cases), et la position logique est déjà la nouvelle
  P.anim = { i:c.b, dir:c.dir, de:de - sgn * c.k, a:0, t:0, dur:c.sortie ? .42 : Math.min(.3, .1 + .04 * c.k), sortie:c.sortie, k:c.k, ev, couleur:ev.couleur };
  if(c.sortie){ SON.sort(); const b = E.blocs[c.b]; P.sorties[ev.couleur] = performance.now();
    if(ev.fini) for(let n = 0; n < 14; n++) P.fx.push({ x:0, y:0, i:c.b, dir:c.dir, t:0, a:Math.random() * 6.28, v:60 + Math.random() * 140, c:COUL[ev.couleur][0] });
    if(b.c.length) setTimeout(() => bulle('🎨 Et maintenant, la porte ' + COUL[b.c[0]][2] + ' !'), 300);
    if(ev.degel.length) setTimeout(() => { bulle('❄️ La glace a fondu !'); SON.tap(); }, 400); }
  else SON.glisse(c.k);
  hud();
  if(gagne(P.E)) setTimeout(victoire, 650);
}
function annule(){ if(!P || P.fini || !P.hist.length || P.anim) return; P.E = P.hist.pop(); SON.tap(); hud(); }
function recommence(){ if(!P || P.anim) return; lance(P.monde, P.i); }
$('bAnnule').onclick = annule; $('bRecom').onclick = recommence;
$('bIndice').onclick = () => indice(true);
$('bPause').onclick = () => pause();
$('jRetour').onclick = () => { P = null; menu(); };
function indice(demande){
  if(!P || P.fini || P.anim) return; const r = resous(P.E, 60000);
  if(!r.ok){ bulle(r.ok === false ? 'Oups, plus de solution d\'ici : appuie sur ↶ ou ⟲ !' : 'Je cherche… essaie un geste, puis redemande 💡'); return; }
  const c = r.coups[0]; P.indice = { c, t:0 }; if(demande && !(P.monde === 'petits')) P.aide = true; P.sel = c.b;
  const b = P.E.blocs[c.b]; bulle(c.sortie ? '💡 Ce carreau peut sortir par la porte ' + COUL[b.c[0]][2] + ' !' : '💡 Fais glisser ce carreau ' + { h:'vers le haut', b:'vers le bas', g:'à gauche', d:'à droite' }[c.dir] + '.');
}
function pause(){ if(!P || P.fini) return; P.pauseT = performance.now(); modal(`<div style="font-size:50px">⏸️</div><h2>Pause</h2><div class="rang"><button class="pill go" id="mRep">▶ Reprendre</button><button class="pill" id="mNiv">🏠 Les niveaux</button></div>`);
  $('mRep').onclick = () => { if(P.debut) P.debut += performance.now() - P.pauseT; $('modal').classList.remove('on'); }; $('mNiv').onclick = () => { $('modal').classList.remove('on'); P = null; menu(); }; }
document.addEventListener('visibilitychange', () => { if(document.hidden && P && !P.fini && P.debut && !$('modal').classList.contains('on')) pause(); });
function victoire(){
  if(!P || P.fini) return; P.fini = true; const g = P.E.gestes, e = etoiles(g, P.niv.par, P.monde === 'petits', P.aide), cleN = P.monde + '-' + P.i, avant = sv.niv[cleN];
  let record = false; if(!avant || e > avant.e || (e === avant.e && g < avant.g)){ sv.niv[cleN] = { e:Math.max(e, avant ? avant.e : 0), g:avant ? Math.min(g, avant.g) : g }; record = !!avant; }
  sauve(); SON.gagne(); dit(e === 3 ? 'Bravo ! Trois étoiles !' : 'Bravo ! Tous les carreaux sont rentrés !', e === 3 ? 'بْرَافُو! ثَلَاثُ نُجُومٍ!' : 'بْرَافُو! رَجَعَتْ كُلُّ الْمُرَبَّعَاتِ!');
  if(window.Famille && Famille.score) Famille.score('bibane', 'etoiles', etoilesTotal(), joueur).catch(() => {});
  const M = MONDES.find(x => x.monde === P.monde), suite = P.i + 1 < M.niveaux.length;
  modal(`<h2>🚪 Tous rentrés !</h2><div class="etoiles">${'⭐'.repeat(e)}${'☆'.repeat(3 - e)}</div><p style="font-size:19px;margin:4px 0">${g} geste${g > 1 ? 's' : ''} · le moins possible : ${P.niv.par}${P.tempsMax ? ' · ' + Math.round((performance.now() - P.debut) / 1000) + ' s' : ''}</p>
    ${P.aide ? '<p style="margin:2px 0">💡 Avec une aide : 2 étoiles au plus.</p>' : ''}${e < 3 && !P.aide ? `<p style="margin:2px 0">Pour ⭐⭐⭐ : ${P.niv.par + (P.monde === 'petits' ? 2 : 1)} gestes ou moins.</p>` : ''}
    <div class="rang">${suite ? '<button class="pill go" id="mSuite">▶ Niveau suivant</button>' : ''}<button class="pill" id="mRe">⟲ Rejouer</button><button class="pill" id="mNiv">🏠 Les niveaux</button></div>`);
  if(suite) $('mSuite').onclick = () => { $('modal').classList.remove('on'); lance(P.monde, P.i + 1); };
  $('mRe').onclick = () => { $('modal').classList.remove('on'); lance(P.monde, P.i); }; $('mNiv').onclick = () => { $('modal').classList.remove('on'); P = null; menu(); };
}
function tempsFini(){
  if(!P || P.fini) return; P.fini = true; SON.non(); dit('Le temps est fini ! On réessaie ?', 'اِنْتَهَى الْوَقْتُ! نُعَاوِدُ؟');
  modal(`<div style="font-size:50px">⏰</div><h2>Le temps est fini !</h2><p style="font-size:18px">Tu y étais presque. On réessaie ? (En mode 🐢 Tranquille, il n'y a pas de chrono.)</p><div class="rang"><button class="pill go" id="mRe">⟲ Réessayer</button><button class="pill" id="mNiv">🏠 Les niveaux</button></div>`);
  $('mRe').onclick = () => { $('modal').classList.remove('on'); lance(P.monde, P.i); }; $('mNiv').onclick = () => { $('modal').classList.remove('on'); P = null; menu(); };
}
function modal(h){ $('modalC').innerHTML = h; $('modal').classList.add('on'); }
let bulleT = 0; function bulle(t, ms = 2600){ const b = $('bulle'); b.textContent = t; b.classList.add('on'); clearTimeout(bulleT); bulleT = setTimeout(() => b.classList.remove('on'), ms); }
function secoue(i){ P.secoue = { i, t:0 }; }
function hud(){ if(!P) return; $('jGestes').textContent = P.E.gestes; $('jPar').textContent = 'gestes (⭐⭐⭐ : ' + (P.niv.par + (P.monde === 'petits' ? 2 : 1)) + ')'; }

/* ---------- le dessin ---------- */
let raf = 0, last = 0;
function boucle(t){
  raf = requestAnimationFrame(boucle); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
  if(!P || !document.querySelector('#jeu.on')) return;
  if(P.anim){ const A = P.anim; A.t += dt; if(A.t >= A.dur){ P.anim = null; } }
  if(P.secoue){ P.secoue.t += dt; if(P.secoue.t > .4) P.secoue = null; }
  if(P.indice) P.indice.t += dt;
  // le chrono (Champion)
  if(P.tempsMax && P.debut && !P.fini && !$('modal').classList.contains('on')){ const r = Math.max(0, P.tempsMax - (performance.now() - P.debut) / 1000);
    $('jTemps').textContent = Math.floor(r / 60) + ':' + String(Math.floor(r % 60)).padStart(2, '0'); $('tTemps').classList.toggle('peu', r < 10); if(r <= 0) tempsFini(); }
  else if(P.tempsMax && !P.debut){ const r = P.tempsMax; $('jTemps').textContent = Math.floor(r / 60) + ':' + String(r % 60).padStart(2, '0'); }
  // Amine : après 15 s sans rien faire, la main montre un bon geste
  if(P.monde === 'petits' && !P.fini && !P.indice && !P.drag && !P.anim && performance.now() - P.calme > 15000){ P.calme = performance.now(); indice(false); }
  dessine(dt);
}
function decorFond(){
  if(pret(P.fond)){ const i = P.fond, r = Math.max(W / i.naturalWidth, H / i.naturalHeight); ctx.drawImage(i, (W - i.naturalWidth * r) / 2, (H - i.naturalHeight * r) / 2, i.naturalWidth * r, i.naturalHeight * r); }
  else { ctx.fillStyle = '#9fd3ff'; ctx.fillRect(0, 0, W, H); }
  ctx.fillStyle = 'rgba(15,30,55,.35)'; ctx.fillRect(0, 0, W, H);
}
// la position affichée d'un carreau (en cases) : la position logique, + le doigt, + l'animation
function decalage(b){
  let dx = 0, dy = 0, a = 1, s = 1; const D = P.drag, A = P.anim;
  if(D && D.i === b.i && D.axe){ if(D.axe === 'x') dx = D.d; else dy = D.d; }
  if(A && A.i === b.i){ const u = Math.min(1, A.t / A.dur), ease = 1 - Math.pow(1 - u, 3);
    if(A.retour){ const v = A.de * (1 - ease); if(A.dir === 'g' || A.dir === 'd') dx = v; else dy = v; }
    else { const [ux, uy] = DIRS[A.dir], v = A.de * (1 - ease); dx += ux ? v : 0; dy += uy ? v : 0;
      if(A.sortie){ const loin = A.ev.fini ? ease * 2.2 : Math.sin(ease * Math.PI) * .9; dx += ux * loin; dy += uy * loin; a = A.ev.fini ? 1 - ease * .9 : 1; s = A.ev.fini ? 1 - ease * .25 : 1; } } }
  if(P.secoue && P.secoue.i === b.i) dx += Math.sin(P.secoue.t * 50) * .06 * (1 - P.secoue.t / .4);
  return { dx, dy, a, s };
}
function dessine(dt){
  const E = P.E, S = P.S, ox = P.ox, oy = P.oy, t = performance.now() / 1000;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); decorFond();
  // le mur blanc autour de la cour
  const m = S * .32; ctx.fillStyle = '#f7f3ea'; ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6; rond(ox - m, oy - m, E.w * S + 2 * m, E.h * S + 2 * m, m); ctx.fill(); ctx.shadowColor = 'transparent';
  // le sol
  ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, E.w * S, E.h * S); ctx.clip();
  if(pret(P.sol)){ const pat = ctx.createPattern(P.sol, 'repeat'); const k = S * 2 / P.sol.naturalWidth; pat.setTransform && pat.setTransform(new DOMMatrix([k, 0, 0, k, ox, oy])); ctx.fillStyle = pat; } else ctx.fillStyle = '#e9c9a0';
  ctx.fillRect(ox, oy, E.w * S, E.h * S); ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 1;
  for(let x = 1; x < E.w; x++){ ctx.beginPath(); ctx.moveTo(ox + x * S, oy); ctx.lineTo(ox + x * S, oy + E.h * S); ctx.stroke(); }
  for(let y = 1; y < E.h; y++){ ctx.beginPath(); ctx.moveTo(ox, oy + y * S); ctx.lineTo(ox + E.w * S, oy + y * S); ctx.stroke(); }
  ctx.restore();
  // les portes : une rangée de portes de Sidi Bou Saïd de la couleur, collées au mur, et une bande de couleur dans la cour
  for(const p of E.portes) porte(p, t);
  // les murs (pierres)
  for(const k of E.murs){ const x = k % E.w, y = Math.floor(k / E.w), px = ox + x * S, py = oy + y * S;
    ctx.fillStyle = '#a89a86'; rond(px + 2, py + 2, S - 4, S - 4, S * .14); ctx.fill(); ctx.fillStyle = '#c9bca6'; rond(px + 5, py + 4, S - 10, S - 14, S * .12); ctx.fill();
    ctx.strokeStyle = 'rgba(80,60,40,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px + S * .2, py + S * .45); ctx.lineTo(px + S * .8, py + S * .45); ctx.moveTo(px + S * .5, py + S * .1); ctx.lineTo(px + S * .5, py + S * .45); ctx.stroke(); }
  // les carreaux (celui qu'on bouge par-dessus)
  const ordre = E.blocs.filter(b => !b.out || (P.anim && P.anim.i === b.i && P.anim.sortie)).sort((a, b) => (a.i === P.sel) - (b.i === P.sel));
  for(const b of ordre) carreau(b, t);
  // les étincelles de sortie
  for(let k = P.fx.length - 1; k >= 0; k--){ const f = P.fx[k]; f.t += dt; if(f.t > .8){ P.fx.splice(k, 1); continue; }
    const b = E.blocs[f.i], [ux, uy] = DIRS[f.dir], c = centre(b), x = ox + (c[0] + ux * 1.2) * S + Math.cos(f.a) * f.v * f.t, y = oy + (c[1] + uy * 1.2) * S + Math.sin(f.a) * f.v * f.t;
    ctx.globalAlpha = 1 - f.t / .8; ctx.fillStyle = f.c; etoile(x, y, 7 + 6 * (1 - f.t)); ctx.globalAlpha = 1; }
  // l'indice : une main qui montre le geste
  if(P.indice){ const c = P.indice.c, b = E.blocs[c.b]; if(b && !b.out){ const [ux, uy] = DIRS[c.dir], ce = centre(b), u = (P.indice.t % 1.4) / 1.4, L = c.sortie ? 2 : c.k;
    const x = ox + (ce[0] + ux * L * u) * S, y = oy + (ce[1] + uy * L * u) * S;
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 6; ctx.setLineDash([10, 10]); ctx.beginPath(); ctx.moveTo(ox + ce[0] * S, oy + ce[1] * S); ctx.lineTo(ox + (ce[0] + ux * L) * S, oy + (ce[1] + uy * L) * S); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = `${S * .7}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('👆', x + S * .15, y + S * .3); } }
}
function centre(b){ let sx = 0, sy = 0; for(const [x, y] of b.cells){ sx += x; sy += y; } return [b.x + sx / b.cells.length + .5, b.y + sy / b.cells.length + .5]; }
function rond(x, y, w, h, r){ ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
function etoile(cx, cy, r){ ctx.beginPath(); for(let k = 0; k < 10; k++){ const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * .45 : r; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
function porte(p, t){
  const E = P.E, S = P.S, ox = P.ox, oy = P.oy, ep = S * .95, L = p.long * S, im = IM[IMG + 'porte_' + p.c + '.webp'], col = COUL[p.c][0];
  ctx.save();
  // le repère : origine au début de la porte, contre le mur, les portes « debout » vers l'extérieur
  if(p.cote === 'h'){ ctx.translate(ox + p.debut * S, oy); }
  else if(p.cote === 'b'){ ctx.translate(ox + (p.debut + p.long) * S, oy + E.h * S); ctx.rotate(Math.PI); }
  else if(p.cote === 'g'){ ctx.translate(ox, oy + (p.debut + p.long) * S); ctx.rotate(-Math.PI / 2); }
  else { ctx.translate(ox + E.w * S, oy + p.debut * S); ctx.rotate(Math.PI / 2); }
  // la bande de couleur dans la cour (là où l'on sort)
  const ouvre = Math.max(0, 1 - (performance.now() - (P.sorties[p.c] || 0)) / 700);
  ctx.fillStyle = col; ctx.globalAlpha = .35 + .15 * Math.sin(t * 3) + ouvre * .4; ctx.fillRect(2, 0, L - 4, S * .22); ctx.globalAlpha = 1;
  // les portes : autant que la largeur le permet
  const n = Math.max(1, Math.round(L / (ep * .95))), w = L / n;
  for(let k = 0; k < n; k++){ ctx.save(); ctx.translate(k * w, 0);
    if(pret(im)){ const h = ep * (1 + ouvre * .08); ctx.drawImage(im, 2, -h - S * .04, w - 4, h); }
    else { ctx.fillStyle = col; rond(4, -ep, w - 8, ep - 4, w / 2); ctx.fill(); }
    ctx.restore(); }
  ctx.restore();
}
function carreau(b, t){
  const S = P.S, ox = P.ox, oy = P.oy, d = decalage(b), c0 = b.c[0] || (P.anim && P.anim.i === b.i ? P.anim.couleur : 'rouge'), col = COUL[c0], ce = centre(b);
  ctx.save(); ctx.globalAlpha = d.a;
  const cx = ox + (ce[0] + d.dx) * S, cy = oy + (ce[1] + d.dy) * S; ctx.translate(cx, cy); ctx.scale(d.s, d.s); ctx.translate(-cx, -cy);
  const set = new Set(b.cells.map(([x, y]) => x + ',' + y)), tuile = IM[J + 'kassar/img/' + col[1] + '.webp'], sel = b.i === P.sel && !b.out;
  // l'ombre
  ctx.fillStyle = 'rgba(0,0,0,.25)'; for(const [x, y] of b.cells){ rond(ox + (b.x + x + d.dx) * S + 3, oy + (b.y + y + d.dy) * S + 6, S - 4, S - 4, S * .16); ctx.fill(); }
  for(const [x, y] of b.cells){ const px = ox + (b.x + x + d.dx) * S, py = oy + (b.y + y + d.dy) * S;
    ctx.save(); rond(px + 2, py + 2, S - 4, S - 4, S * .16); ctx.clip();
    if(pret(tuile)) ctx.drawImage(tuile, px, py, S, S); else { ctx.fillStyle = col[0]; ctx.fillRect(px, py, S, S); }
    // une 2e couleur : un carré au milieu de chaque case
    if(b.c.length > 1){ const t2 = IM[J + 'kassar/img/' + COUL[b.c[1]][1] + '.webp'], q = S * .42; ctx.fillStyle = '#fff'; rond(px + (S - q) / 2 - 3, py + (S - q) / 2 - 3, q + 6, q + 6, 6); ctx.fill();
      if(pret(t2)) ctx.drawImage(t2, px + (S - q) / 2, py + (S - q) / 2, q, q); else { ctx.fillStyle = COUL[b.c[1]][0]; ctx.fillRect(px + (S - q) / 2, py + (S - q) / 2, q, q); } }
    ctx.restore();
    // le bord : un trait seulement où la case n'a pas de voisine du même carreau (le carreau a l'air d'une seule pièce)
    ctx.strokeStyle = sel ? '#fff' : 'rgba(30,20,10,.55)'; ctx.lineWidth = sel ? 5 : 3; ctx.beginPath();
    if(!set.has(x + ',' + (y - 1))){ ctx.moveTo(px + 2, py + 2); ctx.lineTo(px + S - 2, py + 2); }
    if(!set.has(x + ',' + (y + 1))){ ctx.moveTo(px + 2, py + S - 2); ctx.lineTo(px + S - 2, py + S - 2); }
    if(!set.has((x - 1) + ',' + y)){ ctx.moveTo(px + 2, py + 2); ctx.lineTo(px + 2, py + S - 2); }
    if(!set.has((x + 1) + ',' + y)){ ctx.moveTo(px + S - 2, py + 2); ctx.lineTo(px + S - 2, py + S - 2); }
    ctx.stroke(); }
  // le visage : deux yeux qui regardent vers la porte de sa couleur, et un sourire
  const p = P.E.portes.find(q => q.c === c0), fx = ox + (ce[0] + d.dx) * S, fy = oy + (ce[1] + d.dy) * S;
  let lx = 0, ly = 0; if(p){ const px = p.cote === 'g' ? 0 : p.cote === 'd' ? P.E.w : p.debut + p.long / 2, py = p.cote === 'h' ? 0 : p.cote === 'b' ? P.E.h : p.debut + p.long / 2; const dx = px - ce[0] - d.dx, dy = py - ce[1] - d.dy, n = Math.hypot(dx, dy) || 1; lx = dx / n; ly = dy / n; }
  const e = S * .13, gl = b.glace > 0, bouge = P.drag && P.drag.i === b.i;
  for(const sg of [-1, 1]){ const ex = fx + sg * S * .17, ey = fy - S * .1; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, e, 0, 6.29); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 1.5; ctx.stroke();
    if(gl){ ctx.strokeStyle = '#1d2a3a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(ex - e * .6, ey); ctx.lineTo(ex + e * .6, ey); ctx.stroke(); }
    else { ctx.fillStyle = '#1d2a3a'; ctx.beginPath(); ctx.arc(ex + lx * e * .4, ey + ly * e * .4, e * .55, 0, 6.29); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + lx * e * .4 - e * .18, ey + ly * e * .4 - e * .18, e * .18, 0, 6.29); ctx.fill(); } }
  ctx.strokeStyle = '#1d2a3a'; ctx.lineWidth = Math.max(2, S * .04); ctx.lineCap = 'round'; ctx.beginPath();
  if(gl){ ctx.moveTo(fx - S * .1, fy + S * .14); ctx.lineTo(fx + S * .1, fy + S * .14); }
  else ctx.arc(fx, fy + S * .06, S * (bouge ? .15 : .11), .15 * Math.PI, .85 * Math.PI); ctx.stroke();
  // une flèche si le carreau ne va que dans un sens
  if(b.axe){ ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.strokeStyle = '#1d2a3a'; ctx.lineWidth = 2; const ar = S * .2, ay = fy + S * .3;
    ctx.font = `800 ${S * .32}px Nunito, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeText(b.axe === 'h' ? '⟷' : '↕', fx, ay); ctx.fillText(b.axe === 'h' ? '⟷' : '↕', fx, ay); }
  // la glace
  if(gl){ ctx.fillStyle = 'rgba(190,235,255,.55)'; for(const [x, y] of b.cells){ rond(ox + (b.x + x) * S + 2, oy + (b.y + y) * S + 2, S - 4, S - 4, S * .16); ctx.fill(); }
    ctx.fillStyle = '#0b4a7a'; ctx.font = `800 ${S * .3}px Nunito, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('❄️' + b.glace, fx, fy + S * .32); }
  ctx.restore();
}

window.__bibane = { get P(){ return P; }, get sv(){ return sv; }, lance, setJoueur, resous, coups, joue:c => jouer(c, 0), MONDES };
(async () => { taille(); const n = window.Famille ? Famille.player() : null; if(n) await setJoueur(n); else menu(); })();
