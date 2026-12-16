/* Mkaab (مكعّب) : le cube en 3D, les doigts, les leçons, l'aide, la voix, la sauvegarde. Le cube et le solveur : regles.js. */
import * as THREE from '../../lib/three-0.170.0.module.min.js';
import { FACES, COUL, FEM, HEX, ETAPES, resolu, copie, joue, joueTout, index, couleur, estResolu, melange, inverse, inverseTout, simplifie, lit, morceau, suivante, pourEtape, etapeEnCours, enMots } from './regles.js';

const $ = id => document.getElementById(id);
const J = new URL('../', import.meta.url).href, IMG = new URL('./img/', import.meta.url).href, AV = J + 'avatars/';
const store = { get(k, d){ try{ const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } }, set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NOMS = ['U', 'D', 'R', 'L', 'F', 'B'];
const PETITS = [1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5, 6];   // les niveaux des petits : combien de coups à défaire

/* ---------- la voix (Céline par explorateur.js ; Lulu chez Amine) ---------- */
let voixOn = store.get('mkaab-voix', true);
function dit(t){ if(!voixOn) return; if(window.FamilleVoix && !FamilleVoix.on()) return; try{ speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/[↻↺]/g, '').replace(/\(.*?\)/g, '')); u.lang = 'fr-FR'; speechSynthesis.speak(u); }catch(e){} }
let ac = null; function son(f, d = .08, v = .12, type = 'triangle'){ if(!voixOn) return; try{ ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + d); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d); }catch(e){} }
const SON = { clic:() => son(520 + Math.random() * 80, .06, .06), bravo:() => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => son(f, .25, .12), i * 110)), aide:() => son(880, .15, .08, 'sine') };

/* ---------- la sauvegarde ---------- */
let joueur = null, sv = null;
const cle = () => 'mkaab:' + joueur;
const petit = () => (joueur || '').toLowerCase() === 'amine';
const neuf = () => ({ lecons:{}, petits:0, defi:{ fait:0, best:null }, libre:{ best:null }, t:0 });
function sauve(){ if(!joueur) return; sv.t = Date.now(); store.set(cle(), sv); if(window.Famille && Famille.score) Famille.score('mkaab', 'etoiles', etoiles(), joueur).catch(() => {}); }
const etoiles = () => Object.values(sv ? sv.lecons : {}).reduce((a, x) => a + x, 0) + (sv ? Math.min(12, sv.petits) : 0) + (sv && sv.defi.fait ? 5 : 0);
async function setJoueur(n){
  joueur = n; sv = Object.assign(neuf(), store.get(cle(), {}) || {});
  if(window.Famille && Famille.track){ Famille.track('mkaab', n, [cle()]); try{ const r = await Famille.load('mkaab', n), d = r && r[cle()]; if(d && joueur === n && (d.t || 0) > (sv.t || 0)){ sv = Object.assign(neuf(), d); store.set(cle(), sv); } }catch(e){} }
  menu();
}
async function choisir(){
  if(!window.Famille) return null;
  const n = await Famille.choosePlayer({ title:'Qui joue ?', cancel:!!joueur, extra:[{ name:'Anis', color:'#0f766e', emoji:'🧔' }, { name:'Imen', color:'#b4235a', emoji:'👩' }], avatar:k => `<img src="${AV}${k.name.toLowerCase()}.webp" alt="" onerror="this.remove()">` });
  if(n) await setJoueur(n); return n;
}

/* ---------- les écrans ---------- */
function montre(id){ document.querySelectorAll('.ecran').forEach(e => e.classList.toggle('on', e.id === id)); }
function modal(h){ $('modalC').innerHTML = h; $('modal').classList.add('on'); }
const ferme = () => $('modal').classList.remove('on');
let bulleT = 0; function bulle(t, ms = 1800){ const b = $('bulle'); b.innerHTML = t; b.classList.add('on'); clearTimeout(bulleT); bulleT = setTimeout(() => b.classList.remove('on'), ms); }
const ouverte = i => i === 0 || (sv && sv.lecons[i - 1]) || (sv && sv.lecons[i]) || !petit() && joueur && ['anis', 'imen'].includes(joueur.toLowerCase());
const STARS = n => '★'.repeat(n) + '☆'.repeat(3 - n);

function menu(){
  arrete(); montre('menu'); $('who').textContent = joueur ? '👤 ' + joueur : 'Qui joue ?'; $('voixB').textContent = voixOn ? '🔊' : '🔇';
  const M = [
    { k:'petits', i:'🐣', t:'Les petits', s:petit() ? 'Pour toi, Amine : défais 1, 2, 3 coups !' : 'Défaire 1, 2, 3… coups (pour Amine)', x:sv ? `Niveau ${Math.min(PETITS.length, sv.petits + 1)} / ${PETITS.length}` : '' },
    { k:'lecon', i:'🎓', t:'L\'école du cube', s:'La méthode débutant, leçon par leçon', x:sv ? `${Object.keys(sv.lecons).length} / 8 leçons` : '' },
    { k:'defi', i:'🏆', t:'Le grand défi', s:'Un cube tout mélangé : le guide suit chaque étape', x:sv && sv.defi.fait ? `Réussi ${sv.defi.fait} fois` : '' },
    { k:'libre', i:'🎨', t:'Libre', s:'Mélange, tourne, chronomètre-toi', x:sv && sv.libre.best ? `Record ${temps(sv.libre.best)}` : '' } ];
  if(!petit()) M.push(M.shift());
  $('modes').innerHTML = M.map(m => `<button class="mode" data-m="${m.k}"><i>${m.i}</i><span><b>${m.t}</b>${m.s}${m.x ? `<br><small style="color:#b8860b;font-weight:800">${m.x}</small>` : ''}</span></button>`).join('');
  $('lecons').innerHTML = ETAPES.map((E, i) => { const o = ouverte(i); return `<button class="lecon${o ? '' : ' ferme'}" data-l="${i}"><span class="n">${i + 1}</span><span><b>${E.e} ${E.t}</b><small>${sv && sv.lecons[i] ? STARS(sv.lecons[i]) : o ? 'à faire' : '🔒'}</small></span></button>`; }).join('');
}
$('modes').onclick = e => { const b = e.target.closest('[data-m]'); if(!b) return; if(!joueur){ choisir(); return; } const m = b.dataset.m;
  if(m === 'lecon'){ let i = 0; while(i < 7 && sv.lecons[i]) i++; lance('lecon', i); } else lance(m, m === 'petits' ? Math.min(PETITS.length - 1, sv.petits) : 0); };
$('lecons').onclick = e => { const b = e.target.closest('[data-l]'); if(!b) return; if(!joueur){ choisir(); return; } const i = +b.dataset.l; if(!ouverte(i)){ bulle('🔒 Finis d\'abord la leçon ' + i); return; } lance('lecon', i); };
$('who').onclick = () => choisir();
$('voixB').onclick = () => { voixOn = !voixOn; store.set('mkaab-voix', voixOn); $('voixB').textContent = voixOn ? '🔊' : '🔇'; };

/* ---------- la scène 3D ---------- */
const cv = $('cv');
const rendu = new THREE.WebGLRenderer({ canvas:cv, antialias:true, alpha:true });
rendu.setPixelRatio(Math.min(2, devicePixelRatio || 1));
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(32, 1, .1, 100);
scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.6));
const soleil = new THREE.DirectionalLight(0xffffff, 1.6); soleil.position.set(4, 8, 6); scene.add(soleil);
const cube = new THREE.Group(); scene.add(cube);
// l'ombre douce sous le cube
{ const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(20,40,70,.45)'); g.addColorStop(1, 'rgba(20,40,70,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const o = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ map:new THREE.CanvasTexture(c), transparent:true, depthWrite:false })); o.rotation.x = -Math.PI / 2; o.position.y = -2.4; scene.add(o); }
// l'autocollant : un carré aux coins arrondis
const texAuto = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); (x.roundRect ? x.roundRect(6, 6, 116, 116, 22) : x.rect(6, 6, 116, 116)); x.fill();
  const g = x.createLinearGradient(0, 0, 128, 128); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const geoBloc = new THREE.BoxGeometry(.98, .98, .98), matBloc = new THREE.MeshStandardMaterial({ color:0x15171c, roughness:.55 });
const geoAuto = new THREE.PlaneGeometry(.86, .86);
const blocs = [], autos = [];
for(let x = -1; x <= 1; x++) for(let y = -1; y <= 1; y++) for(let z = -1; z <= 1; z++){ if(!x && !y && !z) continue;
  const g = new THREE.Group(); g.position.set(x, y, z); g.userData.p = [x, y, z]; g.add(new THREE.Mesh(geoBloc, matBloc));
  for(const f of NOMS){ const n = FACES[f]; if(n[0] && n[0] !== x || n[1] && n[1] !== y || n[2] && n[2] !== z) continue;
    const m = new THREE.Mesh(geoAuto, new THREE.MeshStandardMaterial({ map:texAuto, transparent:true, alphaTest:.5, roughness:.35, metalness:0 }));
    m.position.set(n[0] * .5 + n[0] * .002, n[1] * .5 + n[1] * .002, n[2] * .5 + n[2] * .002); m.lookAt(n[0] * 2, n[1] * 2, n[2] * 2);
    m.userData = { p:[x, y, z], n }; g.add(m); autos.push(m); }
  cube.add(g); blocs.push(g); }
function colore(){ const ix = index(G.st); for(const a of autos){ const c = couleur(ix, a.userData.p, a.userData.n); a.material.color.set(HEX[c] || '#888'); } }

// la flèche de l'aide (un arc avec une pointe), posée devant la face à tourner
const matFl = new THREE.MeshBasicMaterial({ color:0xffe14d, transparent:true, opacity:.95, side:THREE.DoubleSide, depthTest:false });
const matFlB = new THREE.MeshBasicMaterial({ color:0x14253d, side:THREE.DoubleSide, depthTest:false });
const fleche = new THREE.Group(); fleche.renderOrder = 10;
{ const arc = new THREE.Mesh(new THREE.TorusGeometry(1.02, .085, 10, 48, Math.PI * 1.45), matFl); arc.rotation.z = .25; arc.renderOrder = 11; fleche.add(arc);
  const bord = new THREE.Mesh(new THREE.TorusGeometry(1.02, .13, 10, 48, Math.PI * 1.45), matFlB); bord.rotation.z = .25; bord.renderOrder = 10; fleche.add(bord);
  const a = .25 + Math.PI * 1.45, pointe = new THREE.Mesh(new THREE.ConeGeometry(.27, .5, 18), matFl); pointe.position.set(Math.cos(a) * 1.02, Math.sin(a) * 1.02, 0); pointe.rotation.z = a; pointe.renderOrder = 11; fleche.add(pointe); }
const lueur = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.strokeStyle = '#ffe14d'; x.lineWidth = 16; x.beginPath(); (x.roundRect ? x.roundRect(12, 12, 232, 232, 30) : x.rect(12, 12, 232, 232)); x.stroke();
  return new THREE.Mesh(new THREE.PlaneGeometry(3.3, 3.3), new THREE.MeshBasicMaterial({ map:new THREE.CanvasTexture(c), transparent:true, opacity:.9, depthWrite:false, depthTest:false })); })();   // un cadre doré autour de la face
const deuxFois = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#14253d'; x.beginPath(); (x.roundRect ? x.roundRect(4, 4, 120, 56, 26) : x.rect(4, 4, 120, 56)); x.fill(); x.fillStyle = '#ffe14d'; x.font = '800 44px Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('× 2', 64, 34);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:new THREE.CanvasTexture(c), depthTest:false })); s.scale.set(.9, .45, 1); s.renderOrder = 12; return s; })();
const aide = new THREE.Group(); aide.add(lueur, fleche, deuxFois); aide.visible = false; scene.add(aide);
function montreFleche(m){
  if(!m){ aide.visible = false; return; }
  const { f, fois, sens } = lit(m), n = new THREE.Vector3(...FACES[f]);
  aide.visible = true; aide.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); aide.position.copy(n.clone().multiplyScalar(1.56)); lueur.position.set(0, 0, -.05);
  fleche.scale.x = sens === 1 ? -1 : 1; deuxFois.visible = fois === 2; deuxFois.position.set(0, 0, .15);
  if(!visible(n)) vise(f);
}

/* ---------- la caméra : on tourne autour du cube ---------- */
const vue = { th:.62, ph:.5, cth:.62, cph:.5, d:12 };
const VUES = { U:[.45, 1, .6], D:[.4, -1, .6], F:[.35, .45, 1], B:[-.35, .45, -1], R:[1, .45, .35], L:[-1, .45, .35] };
function vise(f){ const [x, y, z] = VUES[f], l = Math.hypot(x, y, z); vue.cth = Math.atan2(x, z); vue.cph = Math.asin(y / l);
  // le plus court chemin autour
  while(vue.cth - vue.th > Math.PI) vue.cth -= 2 * Math.PI; while(vue.th - vue.cth > Math.PI) vue.cth += 2 * Math.PI; }
const dirCam = () => new THREE.Vector3(Math.cos(vue.ph) * Math.sin(vue.th), Math.sin(vue.ph), Math.cos(vue.ph) * Math.cos(vue.th));
const visible = n => dirCam().dot(n) > .3;
function place(){
  const w = innerWidth, h = innerHeight; rendu.setSize(w, h, false); cam.aspect = w / h;
  const carte = document.querySelector('#jeu .carte'), bas = carte && $('jeu').classList.contains('on') ? carte.offsetHeight + 10 : 0, haut = 70;
  const libre = Math.max(200, h - bas - haut), vf = THREE.MathUtils.degToRad(cam.fov), hf = 2 * Math.atan(Math.tan(vf / 2) * w / h);
  const ang = Math.min(vf * libre / h, hf); vue.d = 3.05 / Math.sin(ang / 2) * 1.02;
  cam.setViewOffset(w, h, 0, (bas - haut) / 2, w, h); cam.updateProjectionMatrix();
}
addEventListener('resize', place);
function posCam(){ const d = dirCam(); cam.position.copy(d.multiplyScalar(vue.d)); cam.lookAt(0, 0, 0); }

/* ---------- l'état du jeu ---------- */
const G = { mode:null, st:resolu(), e:0, plan:[], dit:'', file:[], anim:null, coups:[], aides:0, montre:false, t0:0, fini:false, lecon:0, niv:0, auto:false, aideOn:false, calme:0 };
window.__mkaab = { G, ETAPES, joue:m => tourne(m, 'joueur'), etat:() => ({ mode:G.mode, e:G.e, plan:G.plan.slice(), resolu:estResolu(G.st), fini:G.fini, coups:G.coups.length }) };

function lance(mode, k = 0){
  partie++;
  G.mode = mode; G.fini = false; G.plan = []; G.file = []; G.anim = null; G.coups = []; G.aides = 0; G.montre = false; G.t0 = 0; G.aideOn = false; G.auto = false; G.calme = performance.now();
  if(mode === 'lecon'){ G.lecon = k; G.st = pourEtape(k); G.e = k; }
  else if(mode === 'petits'){ G.niv = k; const ms = melange(Math.random, PETITS[k]); G.st = joueTout(resolu(), ms); G.plan = simplifie(inverseTout(ms)); G.e = 0; G.dit = ''; }
  else if(mode === 'defi'){ G.st = joueTout(resolu(), melange()); G.e = etapeEnCours(G.st); }
  else { G.st = resolu(); G.e = 0; }
  colore(); montreFleche(null); montre('jeu'); vue.cth = .62; vue.cph = .5; $('faces').hidden = !(mode === 'libre' || store.get('mkaab-faces', false));
  $('bMontre').style.display = mode === 'libre' ? 'none' : ''; $('bAide').style.display = mode === 'libre' ? 'none' : ''; $('bNouveau').textContent = mode === 'libre' ? '🔀 Mélanger' : '⟲ Nouveau';
  rendFaces(); affiche(); place();
  if(mode === 'lecon'){ const E = ETAPES[k]; setTimeout(() => dit(`Leçon ${k + 1} : ${E.t}. ${E.x}`), 400); }
  else if(mode === 'petits'){ const n = PETITS[k]; setTimeout(() => dit(n === 1 ? 'Le cube a fait un seul tour. Remets-le comme avant ! Glisse ton doigt sur une face.' : `Le cube a fait ${n} tours. Remets-le comme avant !`), 300); }
  else if(mode === 'defi') setTimeout(() => dit('Le grand défi ! Le guide te dit chaque étape. Appuie sur Aide si tu es bloqué.'), 300);
}
function arrete(){ partie++; G.mode = null; G.file = []; G.anim = null; montreFleche(null); }
const temps = ms => { const s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/* ce que dit la carte du bas */
function affiche(){
  if(!G.mode) return;
  let E, titre, x;
  if(G.mode === 'petits'){ E = { e:'🐣' }; titre = `Les petits · niveau ${G.niv + 1}`; x = `Défais ${PETITS[G.niv] === 1 ? 'le tour' : 'les ' + PETITS[G.niv] + ' tours'} pour que chaque face ait une seule couleur.`; }
  else if(G.mode === 'libre'){ E = { e:'🎨' }; titre = 'Libre'; x = 'Mélange, puis essaie de tout remettre. Le chrono part au premier coup.'; }
  else { const e = Math.min(7, G.mode === 'lecon' ? G.lecon : G.e); E = ETAPES[e]; titre = (G.mode === 'lecon' ? `Leçon ${e + 1} · ` : `Étape ${e + 1} / 8 · `) + E.t; x = E.x; }
  $('eE').textContent = E.e; $('eT').textContent = titre; $('eX').textContent = x;
  const m = G.aideOn && G.plan[0];
  $('conseil').innerHTML = m ? `👉 Tourne <span class="pastille" style="background:${HEX[COUL[m[0]]]}"></span> ${esc(enMots(m))}${G.dit ? ` <small style="font-weight:700;color:#456">— ${esc(G.dit)}</small>` : ''}` : (G.mode === 'petits' ? '💡 Si tu ne sais pas, appuie sur Aide : une flèche te montre.' : '');
  const nc = G.coups.length, info = [`🔄 ${nc} coup${nc > 1 ? 's' : ''}`]; if(G.mode === 'libre' || G.mode === 'defi') info.push('⏱️ ' + temps(G.t0 ? (G.fini ? G.tFin : performance.now()) - G.t0 : 0));
  $('info').innerHTML = info.map(t => `<span>${t}</span>`).join('');
}
setInterval(() => { if(G.mode && (G.mode === 'libre' || G.mode === 'defi') && G.t0 && !G.fini) affiche();
  // chez Amine : si rien ne bouge depuis 7 s, l'aide arrive toute seule
  if(G.mode === 'petits' && !G.fini && !G.aideOn && !G.anim && performance.now() - G.calme > (petit() ? 7000 : 15000)){ G.calme = performance.now(); aider(false); } }, 500);

/* ---------- l'aide ---------- */
function planifie(){
  if(G.plan.length) return true;
  if(G.mode === 'petits' || estResolu(G.st)) return false;
  // l'étape : en leçon, celle de la leçon (sauf si quelque chose d'avant s'est défait) ; la dernière « colle » (le bas se dérange exprès)
  const e = G.mode === 'lecon' ? (G.lecon === 7 ? 7 : Math.min(G.lecon, etapeEnCours(G.st))) : suivante(G.st, G.e);
  let mc = morceau(G.st, e); if(!mc || !mc.coups.length) mc = morceau(G.st);
  if(!mc || !mc.coups.length) return false;
  G.plan = mc.coups.slice(); G.dit = mc.dit; if(G.mode !== 'lecon') G.e = mc.etape; return true;
}
function aider(compte = true){
  if(G.fini || G.anim || G.file.length) return;
  if(!planifie()){ bulle('Rien à faire ici !'); return; }
  if(compte && !G.aideOn) G.aides++;
  G.aideOn = true; SON.aide(); montreFleche(G.plan[0]); affiche();
  dit('Tourne ' + enMots(G.plan[0]) + (G.dit && G.plan.length > 1 ? '. ' + G.dit : ''));
}
function montreMoi(){
  if(G.fini || G.anim || G.file.length) return;
  if(!planifie()) return; G.montre = true; G.aideOn = true;
  const ms = G.plan.slice(); dit(G.dit || 'Regarde bien !');
  ms.forEach(m => G.file.push({ m, src:'auto' }));
}
$('bAide').onclick = () => aider(); $('bMontre').onclick = () => montreMoi();
$('bAnnule').onclick = () => { if(G.anim || G.file.length || !G.coups.length || G.fini) return; const m = G.coups.pop(); tourne(inverse(m), 'annule'); };
$('bNouveau').onclick = () => { if(G.mode === 'libre'){ G.st = joueTout(resolu(), melange()); G.coups = []; G.t0 = 0; G.fini = false; colore(); affiche(); dit('Mélangé ! À toi de jouer.'); } else lance(G.mode, G.mode === 'lecon' ? G.lecon : G.niv); };
$('bFaces').onclick = () => { const h = !$('faces').hidden; $('faces').hidden = h; store.set('mkaab-faces', !h); place(); };
$('bVue').onclick = () => { vue.cth = .62; vue.cph = .5; while(vue.cth - vue.th > Math.PI) vue.cth -= 2 * Math.PI; while(vue.th - vue.cth > Math.PI) vue.cth += 2 * Math.PI; };
$('jRetour').onclick = () => menu();
$('bFormules').onclick = () => modal(`<h2>📖 Les formules</h2><div class="aidebox"><p>Tiens le cube <b>jaune en haut</b>. Choisis une face de <b>devant</b> :</p><ul>
  <li><b>F</b> = la face de devant · <b>R</b> = celle de droite · <b>L</b> = celle de gauche · <b>U</b> = le haut (jaune) · <b>D</b> = le bas (blanc)</li>
  <li>Une lettre seule = un quart de tour dans le sens des aiguilles d'une montre, en regardant cette face. <b>'</b> = dans l'autre sens. <b>2</b> = deux fois.</li></ul>
  <p>🌼 → ✚ Marguerite puis croix : <span class="formule">F2</span> pour descendre un pétale</p>
  <p>⬜ Coin blanc : <span class="formule">R U R' U'</span> (à répéter)</p>
  <p>🎀 Vers la droite : <span class="formule">U R U' R' U' F' U F</span><br>Vers la gauche : <span class="formule">U' L' U L U F U' F'</span></p>
  <p>➕ Croix jaune : <span class="formule">F R U R' U' F'</span></p>
  <p>🔆 Arêtes jaunes : <span class="formule">R U R' U R U2 R' U</span></p>
  <p>📍 Coins à leur place : <span class="formule">U R U' L' U R' U' L</span></p>
  <p>🏆 Coins tournés : <span class="formule">R' D' R D</span> (par deux)</p></div><div class="rang"><button class="pill go" id="mOk">OK</button></div>`);
$('modal').addEventListener('click', e => { if(e.target.id === 'mOk') ferme(); });

/* les boutons des faces (et le clavier) */
let sensB = 1;
function rendFaces(){ $('faces').innerHTML = NOMS.map(f => `<button data-f="${f}" style="background:${HEX[COUL[f]]}" aria-label="Tourner la face ${COUL[f]}">${sensB === 1 ? '↻' : '↺'}</button>`).join('') + `<button class="sens" id="bSens">${sensB === 1 ? '↻ aiguilles' : '↺ inverse'}</button>`; }
$('faces').onclick = e => { const b = e.target.closest('button'); if(!b) return; if(b.id === 'bSens'){ sensB = -sensB; rendFaces(); return; } tourne(b.dataset.f + (sensB === 1 ? '' : "'"), 'joueur'); };
addEventListener('keydown', e => { if(!G.mode || $('modal').classList.contains('on')) return; const k = e.key.toUpperCase(); if(NOMS.includes(k)){ tourne(k + (e.shiftKey ? "'" : ''), 'joueur'); e.preventDefault(); }
  if(e.key === 'h' || e.key === '?') aider(); if(e.key === 'Backspace') $('bAnnule').onclick(); if(e.key === 'Escape') menu(); });

/* ---------- tourner une face ---------- */
function tourne(m, src){ if(!G.mode || G.fini) return; if(src === 'joueur' && G.file.some(x => x.src === 'auto')) return; G.file.push({ m, src }); }
const pivot = new THREE.Group(); scene.add(pivot);
function demarre(){
  const it = G.file.shift(); if(!it) return; const { f, fois, sens } = lit(it.m), a = FACES[f];
  const qui = blocs.filter(b => b.userData.p[0] * a[0] + b.userData.p[1] * a[1] + b.userData.p[2] * a[2] === 1);
  pivot.rotation.set(0, 0, 0); pivot.updateMatrixWorld(); qui.forEach(b => pivot.attach(b));
  const dur = (reduit || G.vite ? 40 : it.src === 'auto' ? 520 : 200) * (fois === 2 ? 1.5 : 1);
  G.anim = { it, qui, axe:new THREE.Vector3(...a), angle:-sens * fois * Math.PI / 2, t0:performance.now(), dur };
  if(it.src === 'auto') montreFleche(it.m); else if(!G.aideOn) montreFleche(null);
  SON.clic();
}
function termine(){
  const { it, qui } = G.anim; qui.forEach(b => { cube.attach(b); b.position.set(...b.userData.p); b.rotation.set(0, 0, 0); }); pivot.rotation.set(0, 0, 0);
  G.anim = null; joue(G.st, it.m); colore(); apres(it.m, it.src);
}
function apres(m, src){
  G.calme = performance.now();
  if(src !== 'annule') G.coups.push(m);
  if(!G.t0 && G.mode !== 'lecon' && !(G.mode === 'libre' && estResolu(G.st))) G.t0 = performance.now();
  // le plan : le bon coup avance ; un autre coup s'ajoute à défaire (« oups, reviens en arrière »)
  if(G.plan.length){
    if(G.plan[0] === m) G.plan.shift();
    else if(G.plan[0][0] === m[0]){ G.plan = simplifie([inverse(m), G.plan[0]]).concat(G.plan.slice(1)); }
    else { G.plan = simplifie([inverse(m)].concat(G.plan)); if(G.plan.length > 10 && G.mode !== 'petits'){ G.plan = []; G.aideOn = false; } }
    if(G.mode === 'petits' && src !== 'auto' && G.plan.length > PETITS[G.niv] + 2) G.aideOn = true;   // il s'éloigne : l'aide revient
  }
  if(!G.plan.length){ G.aideOn = false; G.dit = ''; }
  montreFleche(G.aideOn && !G.file.length ? G.plan[0] : (G.file.length && G.file[0].src === 'auto' ? G.file[0].m : null));
  if(G.mode === 'defi' && !G.plan.length) G.e = suivante(G.st, G.e);
  verifie(); affiche();
}
let partie = 0;
const plusTard = (f, ms) => { const k = partie; setTimeout(() => { if(k === partie && G.mode) f(); }, ms); };
function verifie(){
  if(G.fini) return;
  if(G.mode === 'lecon'){ if(!ETAPES[G.lecon].fini(G.st) || G.file.length) return;
    G.fini = true; G.file = []; montreFleche(null); const n = G.montre ? 1 : G.aides ? 2 : 3; sv.lecons[G.lecon] = Math.max(sv.lecons[G.lecon] || 0, n); sauve(); SON.bravo();
    const E = ETAPES[G.lecon], der = G.lecon === 7;
    dit(der ? 'Bravo ! Tu as résolu tout le cube !' : `Bravo ! ${E.t} : c'est fait !`);
    plusTard(() => modal(`<div style="font-size:60px">${E.e}</div><h2>${der ? 'Le cube est résolu !' : 'Leçon réussie !'}</h2><p style="font-size:40px;color:#e0a100;margin:4px">${STARS(n)}</p><p>${n === 3 ? 'Tout seul, sans aide : champion !' : n === 2 ? 'Avec quelques aides. La prochaine fois, essaie sans !' : 'Tu as regardé comment faire. Maintenant, essaie toi-même !'}</p>
      <div class="rang"><button class="pill" id="mRe">⟲ Encore</button>${der ? '<button class="pill go" id="mDefi">🏆 Le grand défi</button>' : '<button class="pill go" id="mSuite">Leçon suivante ▶</button>'}<button class="pill" id="mMenu">🏠 Menu</button></div>`), 700);
    return; }
  if(!estResolu(G.st) || G.file.length) return;
  if(G.mode === 'libre' && !G.coups.length) return;
  G.fini = true; G.tFin = performance.now(); montreFleche(null); SON.bravo();
  if(G.mode === 'petits'){ sv.petits = Math.max(sv.petits, G.niv + 1); sauve(); dit('Bravo ! Le cube est comme avant !');
    plusTard(() => modal(`<div style="font-size:60px">🐣</div><h2>Bravo${joueur ? ', ' + esc(joueur) : ''} !</h2><p>Chaque face a une seule couleur.</p><div class="rang">${G.niv + 1 < PETITS.length ? '<button class="pill go" id="mSuite">Niveau suivant ▶</button>' : ''}<button class="pill" id="mRe">⟲ Encore</button><button class="pill" id="mMenu">🏠 Menu</button></div>`), 600); return; }
  const t = G.tFin - (G.t0 || G.tFin);
  if(G.mode === 'defi'){ sv.defi.fait++; if(!sv.defi.best || t < sv.defi.best) sv.defi.best = t; }
  if(G.mode === 'libre' && G.coups.length > 8 && (!sv.libre.best || t < sv.libre.best)) sv.libre.best = t;
  sauve(); dit('Incroyable ! Le cube est résolu !');
  plusTard(() => modal(`<div style="font-size:60px">🏆</div><h2>Cube résolu !</h2><p>${G.coups.length} coups en ${temps(t)}${G.aides ? ` · ${G.aides} aide${G.aides > 1 ? 's' : ''}` : ' · sans aide !'}</p><div class="rang"><button class="pill go" id="mRe">⟲ Un autre</button><button class="pill" id="mMenu">🏠 Menu</button></div>`), 700);
}
$('modal').addEventListener('click', e => { const id = e.target.id;
  if(id === 'mRe'){ ferme(); lance(G.mode, G.mode === 'lecon' ? G.lecon : G.niv); }
  else if(id === 'mSuite'){ ferme(); lance(G.mode, (G.mode === 'lecon' ? G.lecon : G.niv) + 1); }
  else if(id === 'mDefi'){ ferme(); lance('defi'); }
  else if(id === 'mMenu'){ ferme(); menu(); } });

/* ---------- les doigts : glisser sur une face la tourne, glisser à côté fait pivoter le cube ---------- */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
let geste = null;
function toucheAuto(x, y){ ptr.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ptr, cam); const h = ray.intersectObjects(autos, false)[0]; return h ? h.object : null; }
const ecran = v => { const p = v.clone().project(cam); return new THREE.Vector2((p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight); };
cv.addEventListener('pointerdown', e => { if(!G.mode) return; cv.setPointerCapture(e.pointerId); const a = toucheAuto(e.clientX, e.clientY);
  geste = { id:e.pointerId, x:e.clientX, y:e.clientY, lx:e.clientX, ly:e.clientY, auto:a, fait:false, orbite:!a }; });
cv.addEventListener('pointermove', e => { if(!geste || e.pointerId !== geste.id) return;
  const dx = e.clientX - geste.x, dy = e.clientY - geste.y;
  if(geste.orbite){ vue.th -= (e.clientX - geste.lx) * .008; vue.ph = Math.max(-1.35, Math.min(1.35, vue.ph + (e.clientY - geste.ly) * .008)); vue.cth = vue.th; vue.cph = vue.ph; geste.lx = e.clientX; geste.ly = e.clientY; return; }
  if(geste.fait || Math.hypot(dx, dy) < 16) return;
  geste.fait = true;
  const { p, n } = geste.auto.userData, P = new THREE.Vector3(...p).add(new THREE.Vector3(...n).multiplyScalar(.5)), s0 = ecran(P), d = new THREE.Vector2(dx, dy).normalize();
  // les deux directions dans le plan de la face : laquelle suit le doigt ?
  let mieux = null;
  for(let k = 0; k < 3; k++){ if(n[k]) continue; const u = [0, 0, 0]; u[k] = 1; const su = ecran(P.clone().add(new THREE.Vector3(...u).multiplyScalar(.5))).sub(s0); const l = su.length(); if(l < 1) continue;
    const c = su.dot(d) / l; if(!mieux || Math.abs(c) > Math.abs(mieux.c)) mieux = { u, c }; }
  if(!mieux) return;
  const dir = mieux.u.map(v => v * Math.sign(mieux.c)), w = [n[1] * dir[2] - n[2] * dir[1], n[2] * dir[0] - n[0] * dir[2], n[0] * dir[1] - n[1] * dir[0]];
  const couche = p[0] * w[0] + p[1] * w[1] + p[2] * w[2];
  if(couche === 0){ geste.orbite = true; geste.lx = e.clientX; geste.ly = e.clientY; return; }   // la tranche du milieu : on fait pivoter le cube
  const face = NOMS.find(f => FACES[f].every((v, i) => v === w[i] * couche));
  tourne(face + (couche === 1 ? "'" : ''), 'joueur');
});
const fin = e => { if(geste && e.pointerId === geste.id) geste = null; };
cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);

/* ---------- la boucle ---------- */
let last = performance.now();
function boucle(t){
  requestAnimationFrame(boucle);
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  if(!G.mode) return;
  if(!G.anim && G.file.length) demarre();
  if(G.anim){ const A = G.anim, u = Math.min(1, (t - A.t0) / A.dur), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    pivot.setRotationFromAxisAngle(A.axe, A.angle * e); if(u >= 1) termine(); }
  if(!geste){ const k = 1 - Math.exp(-dt * 5); vue.th += (vue.cth - vue.th) * k; vue.ph += (vue.cph - vue.ph) * k; }
  if(aide.visible){ lueur.material.opacity = .65 + Math.sin(t / 220) * .3; fleche.rotation.z = reduit ? 0 : Math.sin(t / 300) * .12 * (fleche.scale.x); }
  posCam(); rendu.render(scene, cam);
}
requestAnimationFrame(boucle);

/* ---------- le départ ---------- */
{ const i = new Image(); i.onload = () => document.body.classList.add('fond'); i.src = IMG + 'fond.webp'; }
place();
(async () => { const n = window.Famille ? Famille.player() : null; if(n) await setJoueur(n); else menu(); })();
