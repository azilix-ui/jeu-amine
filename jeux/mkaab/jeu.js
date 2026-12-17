/* Mkaab (مكعّب) : le cube en 3D, les doigts, les leçons, l'aide, la voix, la sauvegarde. Le cube et le solveur : regles.js. */
import * as THREE from '../../lib/three-0.170.0.module.min.js';
import { solution, FACES, COUL, FEM, HEX, ETAPES, resolu, copie, joue, joueTout, index, couleur, estResolu, melange, inverse, inverseTout, simplifie, lit, morceau, suivante, pourEtape, etapeEnCours, enMots } from './regles.js';

const $ = id => document.getElementById(id);
const J = new URL('../', import.meta.url).href, IMG = new URL('./img/', import.meta.url).href, AV = J + 'avatars/';
const store = { get(k, d){ try{ const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } }, set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NOMS = ['U', 'D', 'R', 'L', 'F', 'B'];
const PETITS = [1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5, 6];   // les niveaux des petits : combien de coups à défaire

/* ---------- la voix (Céline par explorateur.js ; Lulu chez Amine) ---------- */
let voixOn = store.get('mkaab-voix', true);
// les formules à voix haute : « R' » se lit « R prime », « U2 » « U deux fois » ; les balises et les flèches ne se lisent pas
const lisible = t => String(t).replace(/<[^>]+>/g, '').replace(/[↻↺]/g, '').replace(/\(.*?\)/g, '').replace(/\b([UDRLFB])(['’]|2)?(?=[\s»,.;:)]|$)/g, (m, l, q) => l + (q === '2' ? ' deux fois' : q ? ' prime' : '') + ',').replace(/[«»]/g, '');
function dit(t){ if(!voixOn) return; if(window.FamilleVoix && !FamilleVoix.on()) return; try{ speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(lisible(t)); u.lang = 'fr-FR'; speechSynthesis.speak(u); }catch(e){} }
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
function panneau(h){ $('guide').hidden = true; const p = $('panneau'); p.hidden = false; p.innerHTML = h; place(); }
function guide(){ $('guide').hidden = false; $('panneau').hidden = true; place(); }
function modal(h){ $('modalC').innerHTML = h; $('modal').classList.add('on'); }
const ferme = () => $('modal').classList.remove('on');
let bulleT = 0; function bulle(t, ms = 1800){ const b = $('bulle'); b.innerHTML = t; b.classList.add('on'); clearTimeout(bulleT); bulleT = setTimeout(() => b.classList.remove('on'), ms); }
const ouverte = i => i === 0 || (sv && sv.lecons[i - 1]) || (sv && sv.lecons[i]) || !petit() && joueur && ['anis', 'imen'].includes(joueur.toLowerCase());
const STARS = n => '★'.repeat(n) + '☆'.repeat(3 - n);

function menu(){
  arrete(); montre('menu'); $('who').textContent = joueur ? '👤 ' + joueur : 'Qui joue ?'; $('voixB').textContent = voixOn ? '🔊' : '🔇';
  const M = [
    { k:'petits', i:'🐣', t:'Les petits', s:petit() ? 'Pour toi, Amine : défais 1, 2, 3 coups !' : 'Défaire 1, 2, 3… coups (pour Amine)', x:sv ? `Niveau ${Math.min(PETITS.length, sv.petits + 1)} / ${PETITS.length}` : '' },
    { k:'decouvre', i:'🔍', t:'Découvrir le cube', s:'Commence ici : les faces, les centres, les arêtes, les coins, la marguerite', x:sv && sv.decouvre ? '✔ vu' : '' },
    { k:'video', i:'📺', t:'La vidéo du tuto', s:'Le tuto vidéo de MB Cubing : la méthode simple pour débutants, en français' },
    { k:'film', i:'🎬', t:'Le film', s:'Regarde un cube résolu pas à pas, avec les explications', x:sv && sv.film ? '✔ vu' : '' },
    { k:'lecon', i:'🎓', t:'L\'école du cube', s:'La méthode débutant, leçon par leçon', x:sv ? `${Object.keys(sv.lecons).length} / 8 leçons` : '' },
    { k:'defi', i:'🏆', t:'Le grand défi', s:'Un cube tout mélangé : le guide suit chaque étape', x:sv && sv.defi.fait ? `Réussi ${sv.defi.fait} fois` : '' },
    { k:'libre', i:'🎨', t:'Libre', s:'Mélange, tourne, chronomètre-toi', x:sv && sv.libre.best ? `Record ${temps(sv.libre.best)}` : '' } ];
  if(!petit()) M.push(M.shift());
  $('modes').innerHTML = M.map(m => `<button class="mode" data-m="${m.k}"><i>${m.i}</i><span><b>${m.t}</b>${m.s}${m.x ? `<br><small style="color:#b8860b;font-weight:800">${m.x}</small>` : ''}</span></button>`).join('');
  $('lecons').innerHTML = `<button class="lecon" data-m="decouvre"><span class="n" style="background:#e3262f">0</span><span><b>🔍 Découvrir le cube</b><small>${sv && sv.decouvre ? '✔ vu' : 'commence ici !'}</small></span></button>` + ETAPES.map((E, i) => { const o = ouverte(i); return `<button class="lecon${o ? '' : ' ferme'}" data-l="${i}"><span class="n">${i + 1}</span><span><b>${E.e} ${E.t}</b><small>${sv && sv.lecons[i] ? STARS(sv.lecons[i]) : o ? 'à faire' : '🔒'}</small></span></button>`; }).join('');
}
$('modes').onclick = e => { const b = e.target.closest('[data-m]'); if(!b) return; if(!joueur){ choisir(); return; } const m = b.dataset.m;
  if(m === 'video'){ video(); return; }
  if(m === 'lecon'){ if(!sv.decouvre){ lance('decouvre'); return; } let i = 0; while(i < 7 && sv.lecons[i]) i++; lance('lecon', i); } else lance(m, m === 'petits' ? Math.min(PETITS.length - 1, sv.petits) : 0); };
$('lecons').onclick = e => { const d = e.target.closest('[data-m]'); if(d){ if(!joueur){ choisir(); return; } lance('decouvre'); return; } const b = e.target.closest('[data-l]'); if(!b) return; if(!joueur){ choisir(); return; } const i = +b.dataset.l; if(!ouverte(i)){ bulle('🔒 Finis d\'abord la leçon ' + i); return; } lance('lecon', i); };
$('who').onclick = () => choisir();
/* 18/12 : la vidéo YouTube choisie par le papa (MB Cubing, « méthode simple pour débutants »), lue dans le site (youtube-nocookie, sans pub ciblée) */
const VIDEO = { id:'qiat-vhO-WI', debut:155 };
function video(depuis = VIDEO.debut){
  modal(`<h2>📺 Le tuto vidéo</h2><div style="position:relative;width:100%;aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:#000"><iframe id="ytb" src="https://www.youtube-nocookie.com/embed/${VIDEO.id}?start=${depuis}&rel=0&playsinline=1&modestbranding=1" title="Le tuto vidéo du cube" style="position:absolute;inset:0;width:100%;height:100%;border:0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
    <p style="font-size:15px">La vidéo de MB Cubing explique la même méthode que nos leçons. Mets pause et essaie sur ton cube !</p><div class="rang"><button class="pill" id="vDebut">⏮ Depuis le tout début</button><button class="pill go" id="vFerme">✔ Fermer</button></div>`);
  $('modal').querySelector('.boite').style.maxWidth = '900px';
}
$('modal').addEventListener('click', e => { if(e.target.id === 'vDebut') video(0); else if(e.target.id === 'vFerme'){ $('modalC').innerHTML = ''; ferme(); $('modal').querySelector('.boite').style.maxWidth = ''; } });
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
function colore(){ const ix = index(G.st), g = G.garde; for(const a of autos){ const c = couleur(ix, a.userData.p, a.userData.n); a.material.color.set(g && !g(a.userData.p, a.userData.n, c) ? '#3b3f47' : HEX[c] || '#888'); } }
const typePiece = p => p.filter(v => v).length;   // 1 = centre, 2 = arête, 3 = coin
// les étiquettes des faces (leçon « Découvrir le cube »)
const etiquettes = new THREE.Group(); etiquettes.visible = false; scene.add(etiquettes);
{ const E = { U:['HAUT · U', '#ffd21f', '#14253d'], D:['BAS · D', '#ffffff', '#14253d'], F:['DEVANT · F', '#18a84a', '#fff'], R:['DROITE · R', '#ff7a1a', '#fff'], L:['GAUCHE · L', '#e3262f', '#fff'], B:['DERRIÈRE · B', '#1f5fd6', '#fff'] };
  for(const f of NOMS){ const [t, bg, fg] = E[f], c = document.createElement('canvas'); c.width = 320; c.height = 96; const x = c.getContext('2d');
    x.fillStyle = bg; x.strokeStyle = '#14253d'; x.lineWidth = 6; x.beginPath(); (x.roundRect ? x.roundRect(4, 4, 312, 88, 30) : x.rect(4, 4, 312, 88)); x.fill(); x.stroke();
    x.fillStyle = fg; x.font = '800 44px Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 160, 52);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map:new THREE.CanvasTexture(c), depthTest:false })); sp.scale.set(1.6, .48, 1); sp.userData.n = new THREE.Vector3(...FACES[f]); sp.renderOrder = 20;
    sp.position.set(...FACES[f].map(v => v * 2.35)); etiquettes.add(sp); } }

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
window.__mkaab = { G, ETAPES, FILM: null, slide:i => slide(i), lance:(m, k) => lance(m, k), joue:m => tourne(m, 'joueur'), etat:() => ({ mode:G.mode, e:G.e, plan:G.plan.slice(), resolu:estResolu(G.st), fini:G.fini, coups:G.coups.length }) };

function lance(mode, k = 0){
  partie++;
  G.mode = mode; G.garde = null; G.fete = false; G.pause = false; G.attend = null; etiquettes.visible = false; $('carton').classList.remove('on'); guide();
  G.fini = false; G.plan = []; G.file = []; G.anim = null; G.coups = []; G.aides = 0; G.montre = false; G.t0 = 0; G.aideOn = false; G.auto = false; G.calme = performance.now();
  if(mode === 'lecon'){ G.lecon = k; G.st = pourEtape(k); G.e = k; }
  else if(mode === 'petits'){ G.niv = k; const ms = melange(Math.random, PETITS[k]); G.st = joueTout(resolu(), ms); G.plan = simplifie(inverseTout(ms)); G.e = 0; G.dit = ''; }
  else if(mode === 'decouvre' || mode === 'film'){ G.st = resolu(); }
  else if(mode === 'defi'){ G.st = joueTout(resolu(), melange()); G.e = etapeEnCours(G.st); }
  else { G.st = resolu(); G.e = 0; }
  colore(); montreFleche(null); montre('jeu'); vue.cth = .62; vue.cph = .5; $('faces').hidden = !(mode === 'libre' || store.get('mkaab-faces', false));
  $('bMontre').style.display = mode === 'libre' ? 'none' : ''; $('bAide').style.display = mode === 'libre' ? 'none' : ''; $('bNouveau').textContent = mode === 'libre' ? '🔀 Mélanger' : '⟲ Nouveau';
  rendFaces(); affiche(); place();
  if(mode === 'decouvre'){ G.slide = -1; slide(k || 0); return; }
  if(mode === 'film'){ filmDebut(k || 0); return; }
  if(mode === 'lecon'){ const E = ETAPES[k]; setTimeout(() => dit(`Leçon ${k + 1} : ${E.t}. ${E.x}`), 400); }
  else if(mode === 'petits'){ const n = PETITS[k]; setTimeout(() => dit(n === 1 ? 'Le cube a fait un seul tour. Remets-le comme avant ! Glisse ton doigt sur une face.' : `Le cube a fait ${n} tours. Remets-le comme avant !`), 300); }
  else if(mode === 'defi') setTimeout(() => dit('Le grand défi ! Le guide te dit chaque étape. Appuie sur Aide si tu es bloqué.'), 300);
}
function arrete(){ partie++; G.filmTok = (G.filmTok || 0) + 1; try{ speechSynthesis.cancel(); }catch(e){} $('carton').classList.remove('on'); etiquettes.visible = false; G.garde = null; G.mode = null; G.file = []; G.anim = null; montreFleche(null); }
const temps = ms => { const s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/* ce que dit la carte du bas */
function affiche(){
  if(!G.mode) return;
  if(G.mode === 'decouvre' || G.mode === 'film'){ $('info').innerHTML = ''; return; }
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
function tourne(m, src){ if(!G.mode || G.fini) return; if(G.mode === 'film' && src !== 'auto') return; if(src === 'joueur' && G.file.some(x => x.src === 'auto')) return; G.file.push({ m, src }); }
const pivot = new THREE.Group(); scene.add(pivot);
function demarre(){
  const it = G.file.shift(); if(!it) return; const { f, fois, sens } = lit(it.m), a = FACES[f];
  const qui = blocs.filter(b => b.userData.p[0] * a[0] + b.userData.p[1] * a[1] + b.userData.p[2] * a[2] === 1);
  pivot.rotation.set(0, 0, 0); pivot.updateMatrixWorld(); qui.forEach(b => pivot.attach(b));
  const dur = (reduit || G.vite ? 40 : it.src === 'auto' ? (G.mode === 'film' ? 620 / (G.fx || 1) : 520) : 200) * (fois === 2 ? 1.5 : 1) * (it.rapide ? .3 : 1);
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
  if(G.mode === 'decouvre' && G.attend && !G.plan.length && src === 'joueur'){ G.attend = null; SON.bravo(); dit('Bravo ! Tu sais tourner une face.'); bulle('🎉 Bravo !'); const b = $('dSuiv'); if(b) b.classList.add('go'); }
  montreFleche(G.aideOn && !G.file.length ? G.plan[0] : (G.file.length && G.file[0].src === 'auto' ? G.file[0].m : null));
  if(G.mode === 'defi' && !G.plan.length) G.e = suivante(G.st, G.e);
  verifie(); affiche();
}
let partie = 0;
const plusTard = (f, ms) => { const k = partie; setTimeout(() => { if(k === partie && G.mode) f(); }, ms); };
function verifie(){
  if(G.fini || G.mode === 'decouvre' || G.mode === 'film') return;
  if(G.mode === 'lecon'){ if(!ETAPES[G.lecon].fini(G.st) || G.file.length) return;
    G.fini = true; G.file = []; montreFleche(null); const n = G.montre ? 1 : G.aides ? 2 : 3; sv.lecons[G.lecon] = Math.max(sv.lecons[G.lecon] || 0, n); sauve(); SON.bravo();
    const E = ETAPES[G.lecon], der = G.lecon === 7;
    dit(der ? 'Bravo ! Tu as résolu tout le cube !' : `Bravo ! ${E.t} : c'est fait !`);
    G.fete = true;
    plusTard(() => panneau(`<h2>${E.e} ${der ? 'Le cube est résolu !' : 'Leçon réussie : ' + esc(E.t)} <span class="stars">${STARS(n)}</span></h2><p>${n === 3 ? 'Tout seul, sans aide : champion !' : n === 2 ? 'Avec quelques aides. La prochaine fois, essaie sans !' : 'Tu as regardé comment faire. Maintenant, essaie toi-même !'} Regarde ton cube : ${esc(VOIR[G.lecon])}</p>
      <div class="rang">${der ? '<button class="pill go" id="mDefi">🏆 Le grand défi</button>' : '<button class="pill go" id="mSuite">Leçon suivante ▶</button>'}<button class="pill" id="mRe">⟲ Encore</button><button class="pill" id="mMenu">🏠 Menu</button></div>`), 700);
    return; }
  if(!estResolu(G.st) || G.file.length) return;
  if(G.mode === 'libre' && !G.coups.length) return;
  G.fini = true; G.tFin = performance.now(); montreFleche(null); SON.bravo();
  if(G.mode === 'petits'){ sv.petits = Math.max(sv.petits, G.niv + 1); sauve(); dit('Bravo ! Le cube est comme avant !');
    G.fete = true; plusTard(() => panneau(`<h2>🐣 Bravo${joueur ? ', ' + esc(joueur) : ''} !</h2><p>Chaque face a une seule couleur.</p><div class="rang">${G.niv + 1 < PETITS.length ? '<button class="pill go" id="mSuite">Niveau suivant ▶</button>' : ''}<button class="pill" id="mRe">⟲ Encore</button><button class="pill" id="mMenu">🏠 Menu</button></div>`), 600); return; }
  const t = G.tFin - (G.t0 || G.tFin);
  if(G.mode === 'defi'){ sv.defi.fait++; if(!sv.defi.best || t < sv.defi.best) sv.defi.best = t; }
  if(G.mode === 'libre' && G.coups.length > 8 && (!sv.libre.best || t < sv.libre.best)) sv.libre.best = t;
  sauve(); dit('Incroyable ! Le cube est résolu !');
  G.fete = true; plusTard(() => panneau(`<h2>🏆 Cube résolu !</h2><p>${G.coups.length} coups en ${temps(t)}${G.aides ? ` · ${G.aides} aide${G.aides > 1 ? 's' : ''}` : ' · sans aide !'}</p><div class="rang"><button class="pill go" id="mRe">⟲ Un autre</button><button class="pill" id="mMenu">🏠 Menu</button></div>`), 700);
}
// ce qu'il faut regarder sur le cube à la fin de chaque leçon
const VOIR = ['les 4 pétales blancs autour du centre jaune, c\'est la marguerite 🌼.', 'tourne-le : la croix blanche est en bas, et chaque bras touche le centre de sa couleur.', 'tout le bas est blanc, et la première rangée de chaque côté a une seule couleur.', 'les deux premières rangées sont finies sur les 4 côtés !', 'une croix jaune sur le dessus.', 'les 4 arêtes jaunes touchent le centre de leur couleur.', 'chaque coin jaune est à sa place (même s\'il est mal tourné).', 'chaque face a une seule couleur !'];
function actionFin(e){ const id = e.target.id;
  if(id === 'mRe'){ ferme(); lance(G.mode, G.mode === 'lecon' ? G.lecon : G.niv); }
  else if(id === 'mSuite'){ ferme(); lance(G.mode, (G.mode === 'lecon' ? G.lecon : G.niv) + 1); }
  else if(id === 'mDefi'){ ferme(); lance('defi'); }
  else if(id === 'mMenu'){ ferme(); menu(); } }
$('modal').addEventListener('click', actionFin); $('panneau').addEventListener('click', actionFin);


/* ---------- 🔍 Découvrir le cube (17/12) : les faces, leurs noms, les pièces, le pétale et la marguerite ---------- */
const etat = st => { G.st = st; G.file = []; colore(); };
const garde = f => { G.garde = f; colore(); };
const DECOUVRE = [
  { t:'🧊 Voici le cube magique', x:'Il a <b>6 faces</b> de 6 couleurs, et chaque face a <b>9 petits carrés</b>. Pour le voir de tous les côtés, glisse ton doigt <b>à côté</b> du cube. Pour tourner une face, glisse ton doigt <b>sur</b> la face.',
    prep(){ etat(resolu()); garde(null); G.fete = true; } },
  { t:'⭐ Le centre ne bouge jamais', x:'Le carré du milieu de chaque face s\'appelle le <span class="mot">centre</span>. Il ne bouge <b>jamais</b> ! C\'est lui qui donne son nom à la face : la face qui a le centre vert, c\'est <b>la face verte</b>, même quand elle est toute mélangée.',
    prep(){ etat(joueTout(resolu(), ["R", "U", "F'", "L2", "D"])); garde(p => typePiece(p) === 1); G.fete = true; } },
  { t:'🧭 Les noms des faces', x:'On tient toujours le cube <b>jaune en haut</b> et <b>blanc en bas</b>. Alors : le <b>haut</b> est jaune, le <b>bas</b> est blanc, le <b>devant</b> est vert, la <b>droite</b> est orange, la <b>gauche</b> est rouge et le <b>derrière</b> est bleu. Les lettres des formules viennent de l\'anglais : U = Up (haut), D = Down (bas), F = Front (devant), R = Right (droite), L = Left (gauche), B = Back (derrière).',
    prep(){ etat(resolu()); garde(null); etiquettes.visible = true; G.fete = true; } },   // les étiquettes des faces cachées pâlissent
  { t:'🟩 Les arêtes', x:'Une <span class="mot">arête</span>, c\'est une petite pièce à <b>2 couleurs</b>, au milieu d\'un bord du cube. Il y en a <b>12</b>. Ses deux couleurs restent toujours collées : l\'arête blanche et verte reste blanche et verte, même quand elle voyage !',
    prep(){ etat(resolu()); garde(p => typePiece(p) === 2); G.fete = true; } },
  { t:'🔺 Les coins', x:'Un <span class="mot">coin</span> a <b>3 couleurs</b>. Il y en a <b>8</b>, un à chaque angle du cube. Un coin reste toujours un coin, et une arête reste toujours une arête.',
    prep(){ etat(resolu()); garde(p => typePiece(p) === 3); G.fete = true; } },
  { t:'↻ Tourner une face', x:'« Dans le sens des aiguilles d\'une montre » ↻ : on tourne comme les aiguilles, en <b>regardant la face en face</b>. Le contraire, c\'est ↺. Dans les formules, <b>R</b> veut dire : la droite ↻ ; <b>R\'</b> (« R prime ») : la droite ↺ ; <b>R2</b> : deux fois. Regarde la flèche dorée…',
    prep(){ etat(resolu()); garde(null); vise('F'); setTimeout(() => { if(G.mode === 'decouvre' && G.slide === 5){ G.file.push({ m:'R', src:'auto' }, { m:"R'", src:'auto' }); } }, 1800); } },
  { t:'🙋 À toi !', x:'Tourne la <b>face orange</b> ↻ comme la flèche : glisse ton doigt sur la face orange, vers le haut. Puis remets-la avec ↺.',
    prep(){ etat(resolu()); garde(null); vise('F'); G.plan = ['R', "R'"]; G.attend = true; G.aideOn = true; montreFleche('R'); } },
  { t:'🌼 Le pétale et la marguerite', x:'Une arête <b>blanche</b> posée en haut autour du centre jaune, avec son <b>blanc vers le haut</b>, s\'appelle un <span class="mot">pétale</span>. Avec <b>4 pétales</b>, on a une <span class="mot">marguerite</span> : une fleur blanche au cœur jaune ! C\'est la 1re étape de la méthode.',
    prep(){ etat(joueTout(resolu(), ['F2', 'R2', 'B2', 'L2'])); garde((p, n, c) => p[1] === 1 && typePiece(p) <= 2 && (n[1] === 1 || c === 'blanc')); vise('U'); } },
  { t:'✚ La croix blanche', x:'Ensuite, chaque pétale descend en bas, sous le centre de sa couleur : ils font une <span class="mot">croix blanche</span> sur la face du bas. Et chaque bras de la croix touche le centre de la même couleur sur le côté.',
    prep(){ etat(resolu()); garde(p => p[1] === -1 && typePiece(p) <= 2 || typePiece(p) === 1); vise('D'); } },
  { t:'🗺️ Le plan : 8 étapes', x:'On résout le cube <b>par étages</b>, de bas en haut : 1. la marguerite 🌼 · 2. la croix blanche ✚ · 3. les coins blancs ⬜ · 4. la 2e couronne 🎀 · 5. la croix jaune ➕ · 6. les arêtes jaunes 🔆 · 7. les coins jaunes à leur place 📍 · 8. les coins jaunes tournés 🏆. Une leçon par étape : à toi de jouer !',
    prep(){ etat(resolu()); garde(null); G.fete = true; if(sv){ sv.decouvre = true; sauve(); } } } ];
function slide(i){
  i = Math.max(0, Math.min(DECOUVRE.length - 1, i)); G.slide = i; const S = DECOUVRE[i];
  G.plan = []; G.attend = null; G.aideOn = false; G.fete = false; etiquettes.visible = false; montreFleche(null); vue.cth = .62; vue.cph = .5; while(vue.cth - vue.th > Math.PI) vue.cth -= 2 * Math.PI; while(vue.th - vue.cth > Math.PI) vue.cth += 2 * Math.PI;
  S.prep();
  const der = i === DECOUVRE.length - 1;
  panneau(`<h2>${S.t}</h2><p>${S.x}</p><div class="rang"><button class="pill" id="dPrec" ${i ? '' : 'disabled'} aria-label="Précédent">◀</button><button class="pill" id="dRedit" aria-label="Relire">🔊</button>${der ? '<button class="pill go" id="dL1">🎓 Leçon 1</button><button class="pill" id="dFilm">🎬 Le film</button>' : `<button class="pill${S.prep && i === 6 ? '' : ' go'}" id="dSuiv">Suivant ▶</button>`}</div>
    <div class="points">${DECOUVRE.map((_, k) => `<button data-s="${k}" class="${k === i ? 'on' : ''}" aria-label="Page ${k + 1}">${k + 1}</button>`).join('')}</div>`);
  dit(S.t.replace(/^\S+\s/, '') + '. ' + S.x);
}
$('panneau').addEventListener('click', e => { if(G.mode !== 'decouvre') return; const b = e.target.closest('button'); if(!b) return;
  if(b.id === 'dSuiv') slide(G.slide + 1); else if(b.id === 'dPrec') slide(G.slide - 1); else if(b.id === 'dRedit') dit(DECOUVRE[G.slide].t.replace(/^\S+\s/, '') + '. ' + DECOUVRE[G.slide].x);
  else if(b.id === 'dL1') lance('lecon', 0); else if(b.id === 'dFilm') lance('film'); else if(b.dataset.s) slide(+b.dataset.s); });

/* ---------- 🎬 Le film (17/12) : un cube mélangé résolu pas à pas, avec la voix ; les cartons sont des images ComfyUI ---------- */
const FILM = (() => {   // toujours le même cube (mélange fixe) : le film est le même pour tous
  let r = 2026; const h = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  const mel = melange(h), st = joueTout(resolu(), mel), so = solution(st), ch = ETAPES.map((E, e) => ({ e, morceaux:[], debut:null }));
  const cur = copie(st);
  for(const m of so.morceaux){ const c = ch[Math.min(7, m.etape)]; if(!c.debut) c.debut = copie(cur); c.morceaux.push(m); joueTout(cur, m.coups); }
  let prec = copie(st); for(const c of ch){ if(!c.debut) c.debut = copie(prec); prec = c.debut; }
  return { mel, debut:st, ch };
})();
const CARTONS = [
  ['🌼 Étape 1 : la marguerite', 'On monte les 4 arêtes blanches autour du centre jaune, le blanc vers le haut. Chaque arête blanche devient un pétale.'],
  ['✚ Étape 2 : la croix blanche', 'On tourne le haut jusqu\'à ce qu\'un pétale touche le centre de sa couleur, puis deux tours de cette face : le pétale descend. Quatre fois !'],
  ['⬜ Étape 3 : les coins blancs', 'On amène un coin blanc au-dessus de sa place, puis la formule « R U R\' U\' », autant de fois qu\'il faut pour qu\'il rentre.'],
  ['🎀 Étape 4 : la 2e couronne', 'Une arête sans jaune va au-dessus du centre de sa couleur, puis la formule vers la droite ou vers la gauche la range au milieu.'],
  ['➕ Étape 5 : la croix jaune', 'La formule « F R U R\' U\' F\' » fait apparaître une croix jaune sur le dessus.'],
  ['🔆 Étape 6 : les arêtes jaunes', 'La formule « R U R\' U R U2 R\' U » échange deux arêtes, jusqu\'à ce que les quatre touchent le centre de leur couleur.'],
  ['📍 Étape 7 : les coins jaunes à leur place', 'La formule « U R U\' L\' U R\' U\' L » fait tourner trois coins, jusqu\'à ce que chacun soit à sa place.'],
  ['🏆 Étape 8 : les coins jaunes tournés', 'On garde le même devant. « R\' D\' R D » par deux, jusqu\'à ce que le coin soit jaune en haut, puis on tourne seulement le haut. Le bas se dérange, puis revient tout seul !'] ];
const pause = ms => new Promise(r => setTimeout(r, ms));
function parle(t){ return new Promise(res => { const texte = lisible(t), dure = Math.max(1600, texte.length * 62);
  if(!voixOn || (window.FamilleVoix && !FamilleVoix.on())){ setTimeout(res, dure); return; }
  let fait = false; const ok = () => { if(!fait){ fait = true; res(); } };
  try{ speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(texte); u.lang = 'fr-FR'; u.onend = ok; u.onerror = ok; speechSynthesis.speak(u); }catch(e){ setTimeout(ok, dure); return; }
  setTimeout(ok, dure * 2 + 6000); }); }
function filmDebut(c){ G.fx = G.fx || 1; G.pause = false; filmJoue(c); }
function filmPanneau(titre, sous){
  const c = G.chap;
  panneau(`<h2>🎬 ${esc(titre)}</h2><p id="fSous">${esc(sous || '')}</p><div class="rang"><button class="pill go" id="fPause">${G.pause ? '▶ Reprendre' : '⏸ Pause'}</button><button class="pill" id="fPrec" aria-label="Étape précédente">⏮</button><button class="pill" id="fSuiv" aria-label="Étape suivante">⏭</button><button class="pill" id="fVite">${G.fx > 1 ? '🐇 ×2' : '🐢 ×1'}</button></div>
    <div class="points"><button data-c="-1" class="${c === -1 ? 'on' : ''}">🎬</button>${ETAPES.map((E, k) => `<button data-c="${k}" class="${k === c ? 'on' : ''}" aria-label="${esc(E.t)}">${E.e}</button>`).join('')}</div>`);
}
const sousTitre = t => { const p = $('fSous'); if(p) p.textContent = t; };
async function carton(img, titre, texte, vivant){
  const c = $('carton'); c.style.backgroundImage = `url(${IMG}${img}.webp)`; $('cT').textContent = titre; $('cX').textContent = texte;
  c.classList.remove('on'); void c.offsetWidth; c.classList.add('on');
  const t0 = performance.now(); await parle(titre.replace(/^\S+\s/, '') + '. ' + texte); while(vivant() && performance.now() - t0 < 3500) await pause(100);
  if(vivant()) c.classList.remove('on');
}
async function attendFile(vivant){ while(vivant() && (G.file.length || G.anim || G.pause)) await pause(60); }
async function filmJoue(depuis){
  const tok = G.filmTok = (G.filmTok || 0) + 1, vivant = () => tok === G.filmTok && G.mode === 'film';
  try{ speechSynthesis.cancel(); }catch(e){}
  G.file = []; G.anim = null; montreFleche(null); G.garde = null;
  if(depuis < 0){   // l'introduction : le cube résolu, puis on le mélange
    G.chap = -1; filmPanneau('Le cube magique, pas à pas', ''); etat(resolu());
    await carton('film_intro', '🎬 Le cube magique, pas à pas', 'On va résoudre un cube tout mélangé avec la méthode débutant, en 8 étapes. Regarde la flèche dorée : elle montre la face qui tourne.', vivant); if(!vivant()) return;
    sousTitre('D\'abord, on mélange le cube…'); await parle('D\'abord, on mélange le cube.'); if(!vivant()) return;
    for(const m of FILM.mel) G.file.push({ m, src:'auto', rapide:true }); await attendFile(vivant); if(!vivant()) return;
    sousTitre('Voilà : toutes les couleurs sont mélangées. Au travail !'); await parle('Voilà : toutes les couleurs sont mélangées. Au travail !'); depuis = 0;
  }
  for(let c = depuis; c < 8; c++){ if(!vivant()) return;
    const C = FILM.ch[c]; G.chap = c; filmPanneau(CARTONS[c][0].replace(/^\S+\s/, ''), CARTONS[c][1]); etat(copie(C.debut));
    await carton('film_ch' + (c + 1), CARTONS[c][0], CARTONS[c][1], vivant); if(!vivant()) return;
    let avant = '';
    for(const mc of C.morceaux){ if(!vivant()) return;
      while(G.pause && vivant()) await pause(100);
      sousTitre(mc.dit); if(mc.dit !== avant) await parle(mc.dit); avant = mc.dit; if(!vivant()) return;
      for(const m of mc.coups) G.file.push({ m, src:'auto' }); await attendFile(vivant); await pause(350 / G.fx); }
    if(!vivant()) return; sousTitre('✅ ' + ETAPES[c].t + ' : c\'est fait !'); await parle(ETAPES[c].t + ' : c\'est fait !'); await pause(600);
  }
  if(!vivant()) return;
  montreFleche(null); G.fete = true; if(sv){ sv.film = true; sauve(); }
  await carton('film_ch8', '🎉 Le cube est résolu !', 'Bravo ! Maintenant, à toi : la leçon 1 t\'attend.', vivant); if(!vivant()) return;
  panneau(`<h2>🎉 Fin du film</h2><p>Le cube est résolu, en 8 étapes. Tu peux revoir une étape, ou essayer toi-même !</p><div class="rang"><button class="pill go" id="fL1">🎓 Leçon 1</button><button class="pill" id="fRevoir">🔁 Revoir</button><button class="pill" id="mMenu">🏠 Menu</button></div>`);
}
$('panneau').addEventListener('click', e => { if(G.mode !== 'film') return; const b = e.target.closest('button'); if(!b) return;
  if(b.id === 'fPause'){ G.pause = !G.pause; b.textContent = G.pause ? '▶ Reprendre' : '⏸ Pause'; try{ G.pause ? speechSynthesis.cancel() : 0; }catch(x){} }
  else if(b.id === 'fVite'){ G.fx = G.fx > 1 ? 1 : 2; b.textContent = G.fx > 1 ? '🐇 ×2' : '🐢 ×1'; }
  else if(b.id === 'fPrec'){ G.pause = false; filmJoue(Math.max(-1, (G.chap ?? 0) - 1)); }
  else if(b.id === 'fSuiv'){ G.pause = false; if((G.chap ?? 0) < 7) filmJoue((G.chap ?? -1) + 1); }
  else if(b.dataset.c){ G.pause = false; filmJoue(+b.dataset.c); }
  else if(b.id === 'fL1') lance('lecon', 0); else if(b.id === 'fRevoir') filmJoue(-1); });

/* ---------- les doigts : glisser sur une face la tourne, glisser à côté fait pivoter le cube ---------- */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
let geste = null;
function toucheAuto(x, y){ ptr.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ptr, cam); const h = ray.intersectObjects(autos, false)[0]; return h ? h.object : null; }
const ecran = v => { const p = v.clone().project(cam); return new THREE.Vector2((p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight); };
cv.addEventListener('pointerdown', e => { if(!G.mode) return; G.fete = false; cv.setPointerCapture(e.pointerId); const a = toucheAuto(e.clientX, e.clientY);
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
  if(!G.anim && G.file.length && !G.pause) demarre();
  if(G.anim){ const A = G.anim, u = Math.min(1, (t - A.t0) / A.dur), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    pivot.setRotationFromAxisAngle(A.axe, A.angle * e); if(u >= 1) termine(); }
  if(etiquettes.visible){ const d = dirCam(); for(const sp of etiquettes.children){ const v = d.dot(sp.userData.n); sp.material.opacity = v > .05 ? 1 : .15; sp.material.transparent = true; } }
  if(G.fete && !geste){ vue.cth += dt * .45; vue.cph += (.42 - vue.cph) * dt; }
  if(!geste){ const k = 1 - Math.exp(-dt * 5); vue.th += (vue.cth - vue.th) * k; vue.ph += (vue.cph - vue.ph) * k; }
  if(aide.visible){ lueur.material.opacity = .65 + Math.sin(t / 220) * .3; fleche.rotation.z = reduit ? 0 : Math.sin(t / 300) * .12 * (fleche.scale.x); }
  posCam(); rendu.render(scene, cam);
}
requestAnimationFrame(boucle);

/* ---------- le départ ---------- */
{ const i = new Image(); i.onload = () => document.body.classList.add('fond'); i.src = IMG + 'fond.webp'; }
place();
(async () => { const n = window.Famille ? Famille.player() : null; if(n) await setJoueur(n); else menu(); })();
$('bVideo').onclick = () => { if(G.mode === 'film'){ G.pause = true; try{ speechSynthesis.cancel(); }catch(e){} } video(); };
