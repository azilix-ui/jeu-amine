/* Chams (شمس) : le dessin, les doigts, les sons, les voix, la sauvegarde, la course en ligne. Les règles sont dans regles.js. */
import { PAS, MONDES, PAR_MONDE, niveau, programme, cycle, regarde, entend, coureur, avance, robot, robotAppuie, etoiles, garde, partieGarde, pasGarde, chams, touche } from './regles.js';

const $ = id => document.getElementById(id), J = new URL('../', import.meta.url).href, IMG = new URL('./img/', import.meta.url).href, C = window.COUR;
const store = { get(k, d){ try{ const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } }, set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c])), reduit = matchMedia('(prefers-reduced-motion: reduce)').matches, borne = (v, a, b) => Math.max(a, Math.min(b, v));
const PERSOS = { essil:'Essil', salma:'Salma', amine:'Amine', anis:'Anis', imen:'Imen', nour:'Nour', yasmine:'Yasmine', fares:'Farès' }, TAILLE = { essil:.94, salma:.84, amine:.74, anis:1.08, imen:1.02, nour:.88, yasmine:.9, fares:1.04 };
const COUL = ['#e5452f', '#1d8fd6', '#2e9e4f', '#b0459f'], POSES = ['gel1', 'gel2', 'gel3', 'oups', 'joie', 'cache', 'compte', 'cherche'];
const tete = p => J + 'avatars/' + (['nour', 'yasmine', 'fares'].includes(p) ? 'mascotte-' : '') + p + '.webp', persoDe = n => { const k = String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); return PERSOS[k] ? k : 'nour'; };

/* ---------- les images ---------- */
const IM = {}, img = s => { if(!IM[s]){ const i = new Image(); i.decoding = 'async'; i.src = s; IM[s] = i; } return IM[s]; }, pret = i => i && i.complete && i.naturalWidth > 0;
const planche = p => { img(J + `cour/p-${p}.webp?v=${C.v}`); img(J + `cour/m-${p}.webp?v=${C.v}`); };
['soleil', 'mur'].forEach(n => img(IMG + n + '.webp')); const monde = m => { img(IMG + 'bg-' + MONDES[m].id + '.webp'); img(IMG + 'g-' + MONDES[m].g + '.webp'); };

/* ---------- la sauvegarde ---------- */
let joueur = null, sv = null; const cle = () => 'chams:' + joueur, petit = () => ['Amine', 'Salma'].includes(joueur), neuf = () => ({ niv:{}, gar:{}, monde:0, t:0 });
function sauve(){ if(!joueur) return; sv.t = Date.now(); store.set(cle(), sv); }
const total = () => sv ? [...Object.values(sv.niv), ...Object.values(sv.gar)].reduce((a, x) => a + (x.e || 0), 0) : 0;
async function setJoueur(n){ joueur = n; sv = Object.assign(neuf(), store.get(cle(), {}) || {}); planche(persoDe(n));
  if(window.Famille && Famille.track){ Famille.track('chams', n, [cle()]); try{ const r = await Famille.load('chams', n), d = r && r[cle()]; if(d && joueur === n && (d.t || 0) > (sv.t || 0)){ sv = Object.assign(neuf(), d); store.set(cle(), sv); } }catch(e){} } menu(); }
async function choisir(){ if(!window.Famille) return null; const n = await Famille.choosePlayer({ title:'Qui joue ?', cancel:!!joueur, extra:[{ name:'Anis', color:'#0f766e', emoji:'🧔' }, { name:'Imen', color:'#b4235a', emoji:'👩' }], avatar:k => `<img src="${J}avatars/${k.name.toLowerCase()}.webp" alt="" onerror="this.remove()">` }); if(n) await setJoueur(n); return n; }
const fait = (m, i) => sv && sv.niv[m + '-' + i], gagnes = m => Array.from({ length:PAR_MONDE }, (_, i) => fait(m, i)).filter(Boolean).length, ouvertM = m => m === 0 || gagnes(m - 1) >= 3, ouvertN = (m, i) => i === 0 || !!fait(m, i - 1) || !!fait(m, i);

/* ---------- la voix et les sons ---------- */
let langue = store.get('chams-langue', 'ar'), sonOn = store.get('chams-son', true), AC = null, BR = {};
const voixOk = () => langue !== 'off' && sonOn && !(window.FamilleVoix && !FamilleVoix.on());
function dit(fr, ar){ if(!voixOk()) return; try{ speechSynthesis.cancel(); const a = langue === 'ar' && ar && !petit(), u = new SpeechSynthesisUtterance(a ? ar : fr); u.lang = a ? 'ar' : 'fr-FR'; speechSynthesis.speak(u); }catch(e){} }   // les petits ont toujours les consignes en français
const ac = () => { if(!AC){ try{ AC = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){} } if(AC && AC.state === 'suspended') AC.resume(); return AC; };
function ton(f, d, type = 'sine', v = .1, f2 = 0, t0 = 0){ if(!sonOn) return; const a = ac(); if(!a) return; const t = a.currentTime + t0, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if(f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + .02); }
function charge(k, url){ const a = ac(); if(!a || BR[k]) return; BR[k] = 1; fetch(url).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, ko) => a.decodeAudioData(b, ok, ko))).then(b => BR[k] = b).catch(() => { BR[k] = 0; }); }
function joue(k, v = .7, vit = 1){ if(!sonOn) return true; const a = ac(), b = BR[k]; if(!a || !b || b === 1) return false; const s = a.createBufferSource(), g = a.createGain(); g.gain.value = v; s.playbackRate.value = vit; s.buffer = b; s.connect(g); g.connect(a.destination); s.start(); return true; }
// le gardien compte : quatre petits sons de la voix du site (api/voix.php, gardés sur le serveur), joués plus ou moins vite selon le rythme ; et la darbouka, toujours
const MOTS = { ar:[['واحد', 'wahed', 'وَاحِد'], ['اثنان', 'thnin', 'اِثْنَان'], ['ثلاثة', 'tletha', 'ثَلَاثَة'], ['شمس !', 'chams !', 'شَمْس!']], fr:[['1', 'un', 'Un'], ['2', 'deux', 'Deux'], ['3', 'trois', 'Trois'], ['Soleil !', 'chams !', 'Soleil !']] };
const lg = () => langue === 'fr' ? 'fr' : 'ar';
function chargeVoix(){ if(!voixOk()) return; const l = lg(); MOTS[l].forEach((m, i) => charge('mot-' + l + i, `/api/voix.php?l=${l}&t=${encodeURIComponent(m[2])}`)); }
function sons(){ charge('victoire', J + 'sons/jasmin-victoire.mp3'); charge('clap', J + 'houma/son.php?n=clap1'); charge('pop', J + 'houma/son.php?n=pop1'); chargeVoix(); }
function mot(i, place){ if(i < 3) ton(i === 1 ? 210 : 120, .16, 'sine', .22, i === 1 ? 150 : 60); else [0, .07, .14].forEach(t => ton(240, .08, 'triangle', .16, 180, t)); const b = BR['mot-' + lg() + i]; if(voixOk() && b && b.duration) joue('mot-' + lg() + i, .95, borne(b.duration / Math.max(.25, place), .85, 1.6)); }
const SON = { pris(){ ton(330, .35, 'sawtooth', .07, 110); }, pas(){ ton(180 + Math.random() * 40, .04, 'triangle', .035, 120); }, fini(){ if(!joue('victoire', .7)) [523, 659, 784, 1047].forEach((f, i) => ton(f, .3, 'triangle', .1, 0, i * .12)); setTimeout(() => joue('clap', .5), 350); }, tap(){ ton(660, .05, 'sine', .06); }, regard(){ ton(900, .1, 'square', .05, 500); }, non(){ ton(220, .15, 'sine', .08, 160); } };
const boutons = () => { $('langue').textContent = langue === 'ar' ? '🗣️ العربية' : langue === 'fr' ? '🗣️ Français' : '🔇 Sans voix'; $('sonB').textContent = sonOn ? '🔊' : '🔇'; };
$('langue').onclick = () => { langue = langue === 'ar' ? 'fr' : langue === 'fr' ? 'off' : 'ar'; store.set('chams-langue', langue); boutons(); chargeVoix(); dit('Un, deux, trois, soleil !', 'وَاحِد، اِثْنَان، ثَلَاثَة، شَمْس!'); }; $('sonB').onclick = () => { sonOn = !sonOn; store.set('chams-son', sonOn); boutons(); }; boutons();

/* ---------- les écrans ---------- */
const montre = id => { ['menu', 'salon', 'jeu'].forEach(e => $(e).classList.toggle('on', e === id)); if(id !== 'jeu') cancelAnimationFrame(raf); };
let bt = 0; const bulle = (t, ms = 1900) => { const b = $('bulle'); b.textContent = t; b.classList.add('on'); clearTimeout(bt); bt = setTimeout(() => b.classList.remove('on'), ms); };
const ferme = () => $('modal').classList.remove('on'), modal = h => { $('modalC').innerHTML = h; $('modal').classList.add('on'); const b = $('modalC').querySelector('.go'); if(b) b.focus({ preventScroll:true }); };
const st = e => '⭐'.repeat(e) + '☆'.repeat(3 - e);
function menu(){
  R = null; ferme(); montre('menu'); $('who').innerHTML = joueur ? `<img src="${tete(persoDe(joueur))}" alt=""> ${esc(joueur)} · ⭐ ${total()}` : 'Qui joue ?'; if(!sv) return;
  if(!ouvertM(sv.monde)) sv.monde = 0; const m = sv.monde, M = MONDES[m];
  $('mondes').innerHTML = MONDES.map((x, k) => `<button class="monde${k === m ? ' on' : ''}${ouvertM(k) ? '' : ' ferme'}" data-m="${k}" style="background-image:url(${IMG}bg-${x.id}.webp)"><i style="background-image:url(${IMG}g-${x.g}.webp)"></i><b>${ouvertM(k) ? '' : '🔒 '}${esc(x.n)}</b><span>${x.e} ${esc(x.gn)}</span></button>`).join('');
  $('nivTitre').innerHTML = `<b>${esc(M.gn)}</b> <span lang="ar">${M.gar}</span> : ${esc(M.truc)}`;
  $('niveaux').innerHTML = Array.from({ length:PAR_MONDE }, (_, i) => { const f = fait(m, i); return `<button class="niv${f ? ' fait' : ''}${ouvertN(m, i) ? '' : ' ferme'}" data-n="${i}">${ouvertN(m, i) ? i + 1 : '🔒'}<small>${st(f ? f.e : 0)}</small></button>`; }).join('');
  $('gardes').innerHTML = MONDES.map((x, k) => { const g = sv.gar[k]; return `<button class="pill" data-g="${k}" ${ouvertM(k) ? '' : 'disabled'}>${x.e} ${esc(x.n)} ${g ? '⭐'.repeat(g.e) : ''}</button>`; }).join('');
}
$('who').onclick = choisir;
$('mondes').onclick = e => { const b = e.target.closest('[data-m]'); if(!b) return; const k = +b.dataset.m; SON.tap(); if(!ouvertM(k)) return dit(`Gagne trois niveaux à ${MONDES[k - 1].n} pour ouvrir ce monde.`); sv.monde = k; sauve(); menu(); dit(`${MONDES[k].n}. ${MONDES[k].gn}. ${MONDES[k].truc}`); };
$('niveaux').onclick = e => { const b = e.target.closest('[data-n]'); if(!b) return; const i = +b.dataset.n; if(!ouvertN(sv.monde, i)) return SON.non(); seul(sv.monde, i); };
$('gardes').onclick = e => { const b = e.target.closest('[data-g]'); if(b) gardien(+b.dataset.g); };
$('mEnsemble').onclick = () => ensemble(); $('mLigne').onclick = () => ligne();

/* ---------- la course ---------- */
let R = null, raf = 0, dern = 0, W = 0, H = 0, D = 1; const cv = $('cv'), g = cv.getContext('2d');
function taille(){ D = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D; } addEventListener('resize', () => { taille(); if(R && R.pause) dessine(); }); taille();
const fig = (o) => Object.assign({ pose:0, dist:0, saut:0 }, o);
function lance(o){   // o : m, N, P, j:[{ C, perso, nom, moi (n° de bouton), robot }], mode
  planche && o.j.forEach(j => { planche(j.perso); j.pose = Math.floor(Math.random() * 3); j.dist = 0; }); monde(o.m); sons(); cancelAnimationFrame(raf);
  R = Object.assign({ t:-3.2, dit:-1, cyc:null, pause:false, mains:[], fx:[], ordre:[] }, o); ferme(); montre('jeu'); mains(); info(); taille(); dern = performance.now(); raf = requestAnimationFrame(boucle);
}
const info = () => { if(!R) return; const M = MONDES[R.m]; $('jInfo').innerHTML = R.mode === 'garde' ? `Tu es le gardien ! ${'☀️'.repeat(R.G.vies)}${'🌑'.repeat(3 - R.G.vies)}<small>encore <span id="jT">${Math.ceil(R.G.N.duree - R.G.t)}</span> s · ${R.G.pris} attrapé${R.G.pris > 1 ? 's' : ''}</small>` : `${esc(M.n)}${R.mode === 'seul' ? ' · ' + (R.i + 1) : ''}<small>${esc(M.gn)}</small>`; $('bPause').style.display = R.mode === 'ligne' ? 'none' : ''; };
function mains(){ const B = R.mode === 'garde' ? [] : R.j.filter(j => j.moi !== undefined); R.mains = B.map(() => false);
  $('mains').innerHTML = R.mode === 'garde' ? '<button data-c="1" style="background:#e08a1e;max-width:460px">☀️ CHAMS !</button>' : B.length === 1 ? `<button data-b="0" style="background:${COUL[0]}">🏃 Appuie pour courir</button>` : B.map((j, k) => `<button data-b="${k}" style="background:${COUL[k]}"><img src="${tete(j.perso)}" alt="">${esc(j.nom)}</button>`).join(''); }
const main = (k, v) => { if(!R || R.mains[k] === undefined) return; if(R.mains[k] !== v){ R.mains[k] = v; const b = $('mains').querySelector(`[data-b="${k}"]`); if(b) b.classList.toggle('bas', v); } };
const doigts = new Map();   // chaque doigt garde son bouton, même s'il glisse un peu
$('mains').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if(!b || !R) return; e.preventDefault(); ac(); if(b.dataset.c) return crie(); doigts.set(e.pointerId, +b.dataset.b); main(+b.dataset.b, true); });
cv.addEventListener('pointerdown', e => { if(!R) return; e.preventDefault(); ac(); if(R.mode === 'garde') return tape(e.clientX, e.clientY); if(R.mains.length === 1){ doigts.set(e.pointerId, 0); main(0, true); } });   // tout seul : on peut appuyer n'importe où
['pointerup', 'pointercancel'].forEach(n => addEventListener(n, e => { const k = doigts.get(e.pointerId); if(k === undefined) return; doigts.delete(e.pointerId); if(![...doigts.values()].includes(k)) main(k, false); }));
addEventListener('blur', () => { doigts.clear(); if(R) R.mains.forEach((_, k) => main(k, false)); }); addEventListener('contextmenu', e => { if(R) e.preventDefault(); });
const TOUCHES = [['Space', 'KeyA', 'KeyQ'], ['Enter', 'KeyP'], ['KeyV'], ['KeyM', 'Semicolon']];
addEventListener('keydown', e => { if(!R || $('modal').classList.contains('on')) return; if(e.code === 'Escape' || (e.code === 'KeyP' && R.mains.length < 2)) return pause(); if(R.mode === 'garde'){ if(e.code === 'Space' && !e.repeat){ e.preventDefault(); crie(); } return; } const k = R.mains.length === 1 && ['Space', 'Enter', 'ArrowRight'].includes(e.code) ? 0 : TOUCHES.findIndex(t => t.includes(e.code)); if(k >= 0 && k < R.mains.length){ e.preventDefault(); main(k, true); } });
addEventListener('keyup', e => { if(!R) return; const k = R.mains.length === 1 && ['Space', 'Enter', 'ArrowRight'].includes(e.code) ? 0 : TOUCHES.findIndex(t => t.includes(e.code)); if(k >= 0) main(k, false); });
function pause(){ if(!R || R.mode === 'ligne' || R.fin) return; R.pause = true; modal(`<h2>⏸ Pause</h2><div class="rang" style="margin-top:12px"><button class="pill go" id="pOk">▶ Continuer</button><button class="pill" id="pRe">⟲ Recommencer</button><button class="pill" id="pX">← Les niveaux</button></div>`); $('pOk').onclick = () => { ferme(); R.pause = false; dern = performance.now(); raf = requestAnimationFrame(boucle); }; $('pRe').onclick = () => R.encore(); $('pX').onclick = menu; }
$('bPause').onclick = pause; $('jRetour').onclick = () => { if(R && R.mode === 'ligne') return quitteLigne(); menu(); }; document.addEventListener('visibilitychange', () => { if(document.hidden && R && R.mode !== 'ligne' && !R.fin && !R.pause) pause(); });

function boucle(now){
  if(!R || R.pause) return; raf = requestAnimationFrame(boucle);
  let dt = Math.min(.1, (now - dern) / 1000); dern = now; R.reste = (R.reste || 0) + dt;
  if(R.mode === 'ligne'){ const vrai = (Date.now() - R.dep) / 1000, d = vrai - R.t - R.reste; if(Math.abs(d) > .05) R.reste = Math.max(0, R.reste + (Math.abs(d) > 3 ? d : borne(d, -.02, .05))); }   // l'heure du départ est la même partout
  let n = 0; while(R && R.reste >= PAS && n++ < 400){ R.reste -= PAS; pas(); } if(R) dessine();
}
function pas(){
  const av = R.t; R.t += PAS; const t = R.t;
  [-3, -2, -1, 0].forEach(k => { if(av < k && t >= k){ if(k < 0) ton(440, .12, 'square', .05); else ton(880, .3, 'square', .06); R.compte = k; } });
  if(R.mode === 'garde'){ if(t < 0) return; return pasG(); }
  if(t < 0) return; const c = cycle(R.P, t);
  if(R.cyc !== c){ R.cyc = c; R.dit = -1; } c.mots.forEach((x, i) => { if(i > R.dit && t >= x){ R.dit = i; mot(i, (i < 3 ? c.mots[i + 1] : c.tour) - x); } }); if(av < c.tour && t >= c.tour) SON.regard();
  R.j.forEach((j, k) => {
    if(j.loin) return; const app = j.robot ? robotAppuie(j.C, R.N, R.P, t) : R.mains[j.moi] && !R.fin, avant = j.C.st, e = avance(j.C, j.N || R.N, R.P, t, app); if(j.moi === 0 && j.C.st === 'court' && Math.floor(t * 7) !== Math.floor(av * 7)) SON.pas();
    if(avant === 'court' && j.C.st === 'fige') j.pose = Math.floor(Math.random() * 3);
    if(e === 'pris'){ if(j.moi !== undefined){ SON.pris(); if(navigator.vibrate) try{ navigator.vibrate(60); }catch(x){} bulle(R.mains.length > 1 ? `👀 ${j.nom} a bougé !` : '👀 Vu ! Tu recules un peu…'); if(R.mains.length === 1 && j.C.pris <= 2) dit('Vu ! Lâche dès qu’il dit chams.', 'رَأَيْتُكَ! لَا تَتَحَرَّكْ!'); } }
    if(e === 'entendu' && entend(R.P, t)){ bulle('👂 Il t’a entendu ! Cours plus doucement.'); ton(700, .2, 'square', .06, 1100); }
    if(e === 'fini') arrive(j);
  });
  if(R.apres) R.apres();
  if(!R.fin && R.mode !== 'ligne' && t > 200) finit();
}
function arrive(j){ R.ordre.push(j); j.rang = R.ordre.length; for(let i = 0; i < 26; i++) R.fx.push({ x:0, y:0, vx:(Math.random() - .5) * 420, vy:-Math.random() * 480, t:1.6, c:['#ffd24a', '#ff7a1a', '#fff', '#2e9e4f', '#e5452f'][i % 5], j }); if(j.moi !== undefined){ SON.fini(); } else ton(660, .2, 'triangle', .06, 990);
  if(R.mode === 'seul' && j.moi === 0) return void setTimeout(finit, 1300); if(R.mode === 'ensemble' && R.ordre.filter(x => x.moi !== undefined).length >= 1) setTimeout(finit, 1500); }

/* ---------- le dessin ---------- */
const geo = () => { const p = H > W, y0 = H * (p ? .56 : .6), y1 = H * (p ? .8 : W > 700 && H < 560 ? .8 : .85); return { p, y0, y1, x0:W * (p ? .13 : .12), x1:W * (p ? .7 : .745), sk:W * (p ? .13 : .11), h:Math.min(H * .25, W * (p ? .24 : .17)), gx:W * (p ? .86 : .885), gh:Math.min(H * .44, W * (p ? .42 : .3)) }; };
function couvre(i){ const k = Math.max(W / i.naturalWidth, H / i.naturalHeight), w = i.naturalWidth * k, h = i.naturalHeight * k; g.drawImage(i, (W - w) / 2, (H - h) * .5, w, h); }
function perso(p, x, y, h, quoi, n, miroir){ const m = quoi === 'loup', i = img(J + `cour/${m ? 'm' : 'p'}-${p}.webp?v=${C.v}`), s = h * TAILLE[p] / C.H, cw = m ? C.mw : C.cw, ch = m ? C.mh : C.ch, k = m ? n % 12 : POSES.indexOf(quoi), col = m ? 6 : 4;
  g.fillStyle = 'rgba(30,10,0,.25)'; g.beginPath(); g.ellipse(x, y, h * .24 * TAILLE[p], h * .045, 0, 0, 7); g.fill(); if(!pret(i)) return; g.save(); g.translate(x, y); if(miroir) g.scale(-1, 1); g.drawImage(i, (k % col) * cw, Math.floor(k / col) * ch, cw, ch, -(m ? C.mx : C.px) * s, -(m ? C.my : C.py) * s, cw * s, ch * s); g.restore(); }
function bande(t, x, y, f, fond, coul){ g.font = `800 ${f}px Nunito, sans-serif`; const w = g.measureText(t).width + f; g.fillStyle = fond; g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - f * .85, w, f * 1.4, f * .5) : g.rect(x - w / 2, y - f * .85, w, f * 1.4); g.fill(); g.fillStyle = coul; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y - f * .12); }
function dessine(){
  if(!R) return; const q = geo(), M = MONDES[R.m], t = R.t, G = R.G; g.setTransform(D, 0, 0, D, 0, 0); g.fillStyle = '#e9b872'; g.fillRect(0, 0, W, H); const fond = img(IMG + 'bg-' + M.id + '.webp'); if(pret(fond)) couvre(fond);
  const face = G ? G.face > 0 && t > 0 : t > 0 && regarde(R.P, t), c = G || t < 0 ? null : cycle(R.P, t), feinte = c && c.feinte && t >= c.feinte && t < c.feinte + .5, X = p => q.x0 + (q.x1 - q.x0) * p, n = R.j.length, Y = k => n === 1 ? (q.y0 + q.y1) / 2 : q.y0 + (q.y1 - q.y0) * k / (n - 1), ech = k => .84 + .2 * (n === 1 ? .5 : k / (n - 1)), S = k => n === 1 ? 0 : (.5 - k / (n - 1)) * q.sk;   // S : les couloirs du fond partent un peu plus à droite, on voit tout le monde
  // les couloirs, le sable mou, l'arrivée
  R.j.forEach((j, k) => { g.strokeStyle = M.id === 'nuit' ? 'rgba(190,215,255,.28)' : 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.setLineDash([12, 14]); g.beginPath(); g.moveTo(q.x0 + S(k), Y(k)); g.lineTo(q.x1 + S(k), Y(k)); g.stroke(); g.setLineDash([]); });
  if(R.N && R.N.sable) R.N.sable.forEach(([a, b]) => { const h = q.sk / 2, u = 18; g.fillStyle = 'rgba(125,58,8,.3)'; g.strokeStyle = 'rgba(255,225,170,.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(a) + h, q.y0 - u); g.lineTo(X(b) + h, q.y0 - u); g.lineTo(X(b) - h, q.y1 + u); g.lineTo(X(a) - h, q.y1 + u); g.closePath(); g.fill(); g.stroke(); bande('🌀 sable mou', (X(a) + X(b)) / 2 + h, q.y0 - 34, 15, 'rgba(58,36,19,.75)', '#fff'); });
  // le mur et le soleil
  const mh = q.gh * 1.12, by = (q.y0 + q.y1) / 2 + 12, mur = img(IMG + 'mur.webp'); if(pret(mur)){ const mw = mh * mur.naturalWidth / mur.naturalHeight; g.drawImage(mur, q.gx - mw * .1, by - mh - 8, mw, mh); }
  const sol = img(IMG + 'soleil.webp'); if(pret(sol)){ const s = q.gh * .42, b = reduit ? 1 : 1 + Math.sin(performance.now() / 500) * .03; g.save(); g.translate(q.gx + q.gh * .3, by - mh * .72); g.shadowColor = '#ffd24a'; g.shadowBlur = 26; g.scale(b, b); g.drawImage(sol, -s / 2, -s / 2, s, s); g.restore(); }
  // le regard : un rayon rouge quand il est retourné
  if(face){ const r = g.createLinearGradient(q.gx, 0, q.x0, 0); r.addColorStop(0, 'rgba(255,70,40,.42)'); r.addColorStop(1, 'rgba(255,70,40,.05)'); g.fillStyle = r; g.beginPath(); g.moveTo(q.gx - q.gh * .1, by - q.gh * .86); g.lineTo(0, q.y0 - q.h * 1.15); g.lineTo(0, q.y1 + 16); g.lineTo(q.gx - q.gh * .1, by - q.gh * .74); g.fill(); }
  const dess = [{ y:by, f(){ const gi = img(IMG + 'g-' + M.g + '.webp'), k = R.fin && R.ordre.length ? 3 : face ? 0 : feinte ? 2 : 1, s = q.gh / 500, tr = !reduit && c && t > c.tour - .08 && t < c.tour + .12 ? 1.06 : 1; g.fillStyle = 'rgba(30,10,0,.28)'; g.beginPath(); g.ellipse(q.gx, by, q.gh * .2, q.gh * .035, 0, 0, 7); g.fill(); if(pret(gi)) g.drawImage(gi, k * C.gw, 0, C.gw, C.gh, q.gx - 200 * s * tr, by - 512 * s * tr, C.gw * s * tr, C.gh * s * tr); } }];
  R.j.forEach((j, k) => { const K = j.C, e = ech(k), x = X(K.p) + S(k), y = Y(k); j.x = x; j.y = y; j.h = q.h * e * TAILLE[j.perso]; if(K.st === 'court') j.dist += K.v * (q.x1 - q.x0) / Math.max(1, j.h) * (1 / 60) * (performance.now() - (j.der || performance.now())) / 16.7; j.der = performance.now();
    const rang = R.mode === 'ligne' ? (K.fini ? 1 + R.j.filter(o => o.C.fini && o.C.fini < K.fini).length : 0) : j.rang; dess.push({ y, f(){ const fini = K.st === 'fini'; let quoi = fini ? 'joie' : K.st === 'oups' ? 'oups' : K.st === 'court' ? 'loup' : K.st === 'pret' ? 'loup' : ['gel1', 'gel2', 'gel3'][j.pose], n2 = K.st === 'court' ? Math.floor(j.dist * 13) : 0, dx = 0; if(K.st === 'vacille') dx = Math.sin(performance.now() / 38) * j.h * .05; const dy = fini && !reduit ? -Math.abs(Math.sin(performance.now() / 190)) * j.h * .16 : 0;
      perso(j.perso, x + dx, y + dy, q.h * e, quoi, n2, K.st === 'oups' && false); if(j.moi !== undefined && R.mode !== 'garde') { g.fillStyle = COUL[j.moi]; g.beginPath(); const ty = y - j.h * 1.32 + (reduit ? 0 : Math.sin(performance.now() / 260) * 4); g.moveTo(x - 13, ty - 12); g.lineTo(x + 13, ty - 12); g.lineTo(x, ty + 6); g.fill(); }
      if(R.mode === 'ligne' || R.mode === 'ensemble') bande(j.nom + (rang ? ' ' + rang + (rang === 1 ? 'er' : 'e') : ''), x, y + 20, 15, j.moi !== undefined ? COUL[j.moi] : 'rgba(58,36,19,.75)', '#fff'); else if(j.rang) bande(j.rang === 1 ? '1er' : j.rang + 'e', x, y + 20, 16, '#ffc42e', '#3a2413');
      if(K.st === 'oups') bande('Oups !', x, y - j.h * 1.18, 20, '#e5452f', '#fff'); } }); });
  dess.sort((a, b) => a.y - b.y).forEach(o => o.f());
  // la nuit : des ombres douces, la lumière autour des coureurs
  if(M.id === 'nuit'){ g.fillStyle = 'rgba(6,12,44,.2)'; g.fillRect(0, 0, W, H); }
  // les grandes oreilles : la jauge du bruit
  const mo = R.j.find(j => j.moi === 0); if(R.N && R.N.oreille && mo && R.mode === 'seul'){ const w = Math.min(280, W * .4), x = W / 2 - w / 2, y = H * (q.p ? .845 : .73) + (q.p ? 0 : H * .02), b = mo.C.bruit; g.fillStyle = 'rgba(255,253,246,.92)'; g.beginPath(); g.roundRect ? g.roundRect(x - 46, 74, w + 60, 38, 19) : g.rect(x - 46, 74, w + 60, 38); g.fill(); g.font = '24px sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('👂', x - 38, 94); g.fillStyle = '#e8dcc4'; g.fillRect(x, 86, w, 14); g.fillStyle = b > .7 ? '#e5452f' : b > .4 ? '#ff9f1a' : '#2e9e4f'; g.fillRect(x, 86, w * b, 14); }
  // ce que dit le gardien
  if(t >= 0){ const L = MOTS[lg()], k = G ? (G.face > 0 ? 3 : G.dos < G.N.mini ? Math.min(2, Math.floor(G.dos / G.N.mini * 3)) : 2) : R.dit, tx = face ? (lg() === 'ar' ? '👀 لا تتحرّك !' : '👀 Ne bouge plus !') : k >= 0 ? L[k][0] : ''; if(tx){ const f = Math.min(W * .075, H * .1, 74) * (k === 3 || face ? 1.08 : 1), byy = Math.max(f * 1.7 + 60, by - q.gh * 1.02); g.font = `800 ${f}px Nunito, sans-serif`; const lb = (g.measureText(tx).width + f) / 2, bx = Math.max(lb + 8, Math.min(W - lb - 8, q.gx - q.gh * .3 - lb)); bande(tx, bx, byy, f, face ? '#e5452f' : k === 3 ? '#ffc42e' : '#fff', face ? '#fff' : '#3a2413'); if(face && lg() === 'ar') bande('Ne bouge plus !', bx, byy + f * 1.05, f * .42, 'rgba(58,36,19,.8)', '#fff'); if(!face && k >= 0) bande(`${k < 3 ? k + 1 + ' · ' : '☀️ '}${L[k][1]}`, bx, byy + f * 1.05, f * .42, 'rgba(58,36,19,.8)', '#fff'); } }
  else { const k = Math.ceil(-t); bande(k > 3 ? 'Prêts ?' : String(k), W / 2, H * .34, Math.min(W * .2, 130), '#ffc42e', '#3a2413'); }
  if(R.compte === 0 && t < .8 && t >= 0) bande('Partez !', W / 2, H * .34, Math.min(W * .13, 90), '#2e9e4f', '#fff');
  // les confettis
  R.fx = R.fx.filter(f => (f.t -= 1 / 60) > 0); if(!reduit) R.fx.forEach(f => { f.vy += 14; f.x += f.vx / 60; f.y += f.vy / 60; g.fillStyle = f.c; g.fillRect((f.j.x || 0) + f.x, (f.j.y || 0) - (f.j.h || 0) + f.y, 9, 9); });
}

/* ---------- tout seul ---------- */
const autres = (sauf, n) => ['nour', 'yasmine', 'fares', 'salma', 'amine', 'essil', 'imen', 'anis'].filter(p => !sauf.includes(p)).slice(0, n);
function seul(m, i){
  const N = niveau(m, i, joueur), gr = 1 + Math.floor(Math.random() * 1e9), moi = persoDe(joueur), B = autres([moi], 3); const j = [{ C:coureur(), perso:moi, nom:joueur, moi:0 }, ...B.map((p, k) => ({ C:robot(k, gr, N), perso:p, nom:PERSOS[p], robot:true }))]; j.splice(2, 0, j.shift());
  lance({ mode:'seul', m, i, N, P:programme(N, gr), j, encore:() => seul(m, i) }); const M = MONDES[m];
  if(i === 0 || !fait(m, i)) dit(m === 0 && i === 0 ? 'Appuie pour courir quand Khalti Zohra compte. Dès qu’elle dit chams, lâche et ne bouge plus !' : `${M.gn} ! ${M.truc}`, m === 0 ? 'اُرْكُضْ عِنْدَمَا تَعُدُّ خَالَتِي زُهْرَة. عِنْدَمَا تَقُولُ شَمْس، لَا تَتَحَرَّكْ!' : ''); if(i === 0) bulle(M.truc, 3600);
}
function finit(){
  if(!R || R.fin) return; R.fin = true; if(R.mode === 'ensemble') return finEnsemble(); const j = R.j.find(x => x.moi === 0), m = R.m, i = R.i, e = j.C.fini ? etoiles(j.C.pris, j.rang) : 0, k = m + '-' + i, a = sv.niv[k];
  if(e && (!a || e > a.e)) sv.niv[k] = { e, t:Math.round(j.C.fini * 10) / 10 }; sauve(); if(window.Famille && Famille.score) try{ Famille.score('chams', 'etoiles', total(), joueur); }catch(x){}
  const der = i === PAR_MONDE - 1, sui = der ? (m < 4 && ouvertM(m + 1) ? [m + 1, 0] : null) : [m, i + 1], T = !e ? 'La nuit tombe… On recommence ?' : e === 3 ? 'Bravo ! Premier, sans être vu !' : j.rang === 1 ? 'Premier au soleil !' : 'Tu as touché le soleil !';
  modal(`<div class="etoiles">${st(e)}</div><h2>${T}</h2><p>${j.rang ? (j.rang === 1 ? '🥇 1er' : j.rang + 'e') + ' · ' : ''}vu ${j.C.pris} fois</p><div class="rang">${sui && e ? '<button class="pill go" id="fS">▶ Suivant</button>' : ''}<button class="pill ${sui && e ? '' : 'go'}" id="fR">⟲ Rejouer</button><button class="pill" id="fM">← Les niveaux</button></div>`);
  dit(T, e ? 'أَحْسَنْتَ! لَمَسْتَ الشَّمْس!' : ''); if($('fS')) $('fS').onclick = () => { sv.monde = sui[0]; sauve(); seul(sui[0], sui[1]); }; $('fR').onclick = () => seul(m, i); $('fM').onclick = menu;
}

/* ---------- c'est moi le gardien ---------- */
function gardien(m){ const N = garde(m, joueur), G = partieGarde(N, 1 + Math.floor(Math.random() * 1e9)), B = autres([persoDe(joueur)], N.n); G.j.forEach(c => c.pris = 0);
  lance({ mode:'garde', m, G, N:null, j:G.j.map((c, k) => ({ C:c, perso:B[k], nom:PERSOS[B[k]] })), encore:() => gardien(m) }); bulle('Laisse-les avancer… puis crie CHAMS !', 3200); dit('C’est toi le gardien ! Touche le bouton pour crier chams, puis touche vite ceux qui bougent encore.', 'أَنْتَ الْحَارِس! قُلْ شَمْس، ثُمَّ اِلْمِسْ مَنْ يَتَحَرَّك!'); }
let sec = -1;
function pasG(){ const G = R.G, avant = G.face; if(R.fin) return; const ev = pasGarde(G); if(avant > 0 && G.face <= 0) R.dit2 = 0; if(G.face <= 0){ const k = Math.min(2, Math.floor(G.dos / G.N.mini * 3)); if((R.dit2 || 0) <= k && G.dos < G.N.mini){ R.dit2 = k + 1; mot(k, G.N.mini / 3); } }
  R.j.forEach(j => { if(j.av === 'court' && j.C.st === 'fige') j.pose = Math.floor(Math.random() * 3); j.av = j.C.st; }); const b = $('mains').querySelector('button'); if(b) b.disabled = G.face > 0 || G.dos < G.N.mini;
  ev.forEach(([k, n]) => { if(k === 'touche'){ SON.non(); bulle(`☀️ ${R.j[n].nom} a touché le soleil !`); info(); } if(k === 'fin') setTimeout(finGarde, 700); }); const s = Math.ceil(G.N.duree - G.t); if(s !== sec){ sec = s; info(); } }
function crie(){ if(!R || R.t < 0 || R.fin) return; if(chams(R.G)){ mot(3, .5); SON.regard(); } }
function tape(x, y){ if(!R || R.t < 0 || R.fin) return; let k = -1, d = 1e9; R.j.forEach((j, i) => { const dx = Math.abs(x - j.x), dy = y - (j.y - j.h / 2), r = Math.hypot(dx, dy * .7); if(dx < Math.max(44, j.h * .5) && Math.abs(dy) < Math.max(50, j.h * .72) && r < d){ d = r; k = i; } }); if(k < 0) return; const e = touche(R.G, k); if(e === 'pris'){ SON.pris(); info(); } else if(e === 'rate'){ SON.non(); bulle(`${R.j[k].nom} ne bougeait pas ! Il avance un peu 😄`); } }
function finGarde(){ if(!R || R.fin) return; R.fin = true; const G = R.G, e = Math.max(0, G.vies), m = R.m, a = sv.gar[m]; if(e && (!a || e > a.e)) sv.gar[m] = { e, p:G.pris }; sauve(); if(e && window.Famille && Famille.score) try{ Famille.score('chams', 'etoiles', total(), joueur); }catch(x){} if(e) SON.fini();
  const T = e ? (e === 3 ? 'Quel gardien ! Personne n’est passé !' : 'Bravo, le soleil est bien gardé !') : 'Ils sont trop forts ! On réessaie ?'; modal(`<div class="etoiles">${st(e)}</div><h2>${T}</h2><p>${G.pris} attrapé${G.pris > 1 ? 's' : ''}</p><div class="rang"><button class="pill go" id="fR">⟲ Rejouer</button><button class="pill" id="fM">← Le menu</button></div>`); dit(T); $('fR').onclick = () => gardien(m); $('fM').onclick = menu; }

/* ---------- 2 à 4 sur la même tablette ---------- */
let equipe = [], vict = {};
function ensemble(){ if(equipe.length < 2) equipe = [persoDe(joueur), ...autres([persoDe(joueur)], 1)]; montre('salon'); vict = {};
  const vue = () => { $('salonC').innerHTML = `<div class="haut"><button class="pill" id="eX">←</button></div><div class="carte" style="text-align:center"><h2>🖐️ Qui court ? (2 à 4)</h2><p>Chacun son bouton de couleur, en bas de l’écran. Le premier à 3 soleils gagne !</p><div class="tetes">${Object.keys(PERSOS).map(p => `<button data-p="${p}" class="${equipe.includes(p) ? 'on' : ''}" aria-pressed="${equipe.includes(p)}"><img src="${tete(p)}" alt="">${PERSOS[p]}<small>${equipe.includes(p) ? 'joueur ' + (equipe.indexOf(p) + 1) : ''}</small></button>`).join('')}</div><div class="rang" style="margin-top:14px"><button class="pill go" id="eOk" ${equipe.length < 2 ? 'disabled' : ''}>▶ C’est parti !</button></div></div>`;
    $('eX').onclick = menu; $('eOk').onclick = manche; $('salonC').querySelectorAll('[data-p]').forEach(b => b.onclick = () => { SON.tap(); const p = b.dataset.p; if(equipe.includes(p)) equipe = equipe.filter(x => x !== p); else if(equipe.length < 4) equipe.push(p); vue(); }); }; vue(); }
function manche(){ const m = Math.floor(Math.random() * 4), N = niveau(m, 1, 'nour'), gr = 1 + Math.floor(Math.random() * 1e9); lance({ mode:'ensemble', m, N, P:programme(N, gr), j:equipe.map((p, k) => ({ C:coureur(), perso:p, nom:PERSOS[p], moi:k, N:niveau(m, 1, p) })), encore:manche }); bulle(MONDES[m].gn + ' : ' + MONDES[m].truc, 3000); }
function finEnsemble(){ const v = R.ordre.find(x => x.moi !== undefined); if(v) vict[v.perso] = (vict[v.perso] || 0) + 1; const g3 = v && vict[v.perso] >= 3; modal(`<h2>${v ? (g3 ? '🏆 ' : '☀️ ') + esc(v.nom) + (g3 ? ' gagne la partie !' : ' touche le soleil !') : 'La nuit tombe…'}</h2><div class="tetes" style="margin:12px 0">${equipe.map(p => `<div class="${v && v.perso === p ? 'on' : ''}"><img src="${tete(p)}" alt="">${PERSOS[p]}<small>${'☀️'.repeat(vict[p] || 0) || '—'}</small></div>`).join('')}</div><div class="rang"><button class="pill go" id="fS">${g3 ? '🔁 Nouvelle partie' : '▶ Course suivante'}</button><button class="pill" id="fM">← Le menu</button></div>`);
  if(v) dit(g3 ? `${v.nom} gagne la partie ! Bravo à tous.` : `${v.nom} touche le soleil !`); $('fS').onclick = () => { if(g3) vict = {}; manche(); }; $('fM').onclick = menu; }

/* ---------- chacun sa tablette (api/chams.php) ---------- */
let L = null, poll = 0, liste = 0, presents = [], presT = 0, prevenus = new Set(), occupe = false;
const client = () => { let c = store.get('houma-client', ''); if(!/^[0-9a-z]{8,40}$/.test(c)){ c = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); store.set('houma-client', c); } return c; };
async function poste(url, f){ const d = new FormData(); Object.entries(f).forEach(([k, v]) => d.append(k, v)); const r = await fetch(url, { method:'POST', body:d, cache:'no-store' }); let j = null; try{ j = await r.json(); }catch(e){} if(!r.ok || !j){ const e = new Error((j && j.error) || 'Le serveur ne répond pas. Réessaie dans un moment.'); e.code = r.status; throw e; } return j; }
const net = f => poste('../api/chams.php', Object.assign({ client:client(), nom:joueur, perso:persoDe(joueur) }, L ? { code:L.code } : {}, f));
function ligne(txt){ L = null; R = null; clearInterval(poll); clearInterval(liste); ferme(); montre('salon'); $('salonC').innerHTML = `<div class="haut"><button class="pill" id="eX">←</button></div><div class="carte" style="text-align:center"><h2>📱 Chacun sa tablette</h2><p id="lM" aria-live="polite">${esc(txt || 'Crée une course, ou rejoins celle d’un ami.')}</p><div class="rang" id="lO"></div><div class="rang" style="margin-top:12px"><button class="pill go" id="lC">➕ Créer une course</button></div></div>`;
  $('eX').onclick = () => { clearInterval(liste); menu(); }; $('lC').onclick = () => entre({ action:'cree' }); const f = async () => { if(!$('lO')) return clearInterval(liste); try{ const r = await net({ action:'ouvertes' }); if($('lO')) $('lO').innerHTML = r.parties.map(p => `<button class="pill go vert" data-c="${esc(p.code)}">🚪 Rejoindre ${esc(p.hote)} (${p.n})</button>`).join(''); }catch(e){ if($('lM')) $('lM').textContent = e.message; } }; f(); liste = setInterval(f, 2500); $('lO').onclick = e => { const b = e.target.closest('[data-c]'); if(b) entre({ action:'rejoins', code:b.dataset.c }); }; }
async function entre(f){ clearInterval(liste); try{ const r = await net(f); L = { code:r.code, course:r.course, ec:1e9, dep:0 }; recoit(r); poll = setInterval(tic, 450); }catch(e){ ligne(e.message); } }
let nT = 0;
async function tic(){ if(!L || occupe || document.hidden) return; const cours = R && R.mode === 'ligne'; if(!cours && ++nT % 3) return; occupe = true;
  try{ const f = { action:'etat' }; if(cours){ const j = R.j.find(x => x.moi === 0); Object.assign(f, { course:L.course, p:j.C.p.toFixed(4), v:j.C.v.toFixed(4), pris:j.C.pris, st:j.C.st, fini:j.C.fini ? Math.round(j.C.fini * 1000) : 0 }); } const a = Date.now(), r = await net(f); r.rtt = Date.now() - a; recoit(r); }catch(e){ if(e.code === 404 || e.code === 403) ligne('La course est finie.'); } occupe = false; }
async function agis(f){ try{ recoit(await net(f)); }catch(e){ const p = $('lM'); if(p) p.textContent = e.message; } }
async function quitteLigne(){ const c = L; clearInterval(poll); R = null; if(c) try{ await net({ action:'quitte' }); }catch(e){} L = null; menu(); }
addEventListener('pagehide', () => { if(L) try{ const d = new FormData(); Object.entries({ action:'quitte', client:client(), nom:joueur, code:L.code }).forEach(([k, v]) => d.append(k, v)); navigator.sendBeacon('../api/chams.php', d); }catch(e){} });
function recoit(r){ if(!L) return; const ec = (r.rtt || 200) / 2; const dep = Date.now() - r.depuis - ec; L.der = r;
  if(r.phase === 'course'){ if(L.course !== r.course || !R || R.mode !== 'ligne'){ L.course = r.course; L.dep = dep; L.mr = ec; departLigne(r); } else { if(ec < L.mr){ L.mr = ec; L.dep = dep; R.dep = dep; } loin(r); } }
  else { if(r.phase === 'fin' && R && R.mode === 'ligne' && !R.fin){ loin(r); finLigne(r); } else if(!R || R.mode !== 'ligne') salonLigne(r); else if(R.fin) { const p = $('lH'); if(p) p.hidden = !r.hote; } } }
function departLigne(r){ const m = r.monde, N = niveau(m, 1, 'nour'); N.oreille = 0; const j = r.j.map(x => ({ C:coureur(), perso:x.perso, nom:x.nom, id:x.id, loin:x.id !== r.moi, moi:x.id === r.moi ? 0 : undefined, N:x.id === r.moi ? Object.assign(niveau(m, 1, joueur), { oreille:0 }) : null })), B = autres(r.j.map(x => x.perso), r.robots); B.forEach((p, k) => j.push({ C:robot(k, r.graine, N), perso:p, nom:PERSOS[p] + ' 🤖', robot:true }));
  lance({ mode:'ligne', m, N, P:programme(N, r.graine), j, encore(){}, apres:suitLoin, dep:L.dep }); R.t = Math.min(0, (Date.now() - L.dep) / 1000); R.reste = 0; bulle(MONDES[m].gn + ' : ' + MONDES[m].truc, 3000); }
function loin(r){ if(!R) return; r.j.forEach(x => { const j = R.j.find(q => q.id === x.id); if(!j || !j.loin) return; j.but = x; j.recu = Date.now(); }); R.j = R.j.filter(j => !j.loin || r.j.some(x => x.id === j.id)); }
function suitLoin(){ R.j.forEach(j => { if(!j.loin || !j.but) return; const b = j.but, K = j.C, vise = b.st === 'court' ? Math.min(1, b.p + b.v * Math.min(.9, (Date.now() - j.recu) / 1000 + .2)) : b.p; if(b.fini && !K.fini && R.t * 1000 >= b.fini){ K.p = 1; K.fini = b.fini / 1000; K.st = 'fini'; arrive(j); return; } if(K.fini) return; const d = vise - K.p; K.v = Math.abs(d) < .002 ? 0 : borne(d * 5, -.9, .3); K.p = borne(K.p + K.v * PAS, 0, .995); const av = K.st; K.st = b.st === 'oups' ? 'oups' : K.v > .012 ? 'court' : 'fige'; K.v = Math.max(0, K.v); if(av === 'court' && K.st === 'fige') j.pose = Math.floor(Math.random() * 3); K.pris = b.pris; }); }
function finLigne(r){ R.fin = true; const Q = r.j.slice().sort((a, b) => (a.fini || 1e12) - (b.fini || 1e12)), v = Q[0] && Q[0].fini ? Q[0] : null; modal(`<h2>${v ? '☀️ ' + esc(v.nom) + ' touche le soleil !' : 'La nuit tombe…'}</h2><div class="tetes" style="margin:12px 0">${Q.map((x, k) => `<div class="${v && x.id === v.id ? 'on' : ''}"><img src="${tete(x.perso)}" alt="">${esc(x.nom)}<small>${x.fini ? (k ? k + 1 + 'e' : '1er') + ' · ' + (x.fini / 1000).toFixed(1).replace('.', ',') + ' s' : 'en route'}</small><small>${'☀️'.repeat(Math.min(6, x.vic)) || '—'}</small></div>`).join('')}</div><div class="rang"><button class="pill go" id="fS">▶ Continuer</button><button class="pill" id="fM">← Quitter</button></div>`); if(v) dit(v.id === r.moi ? 'Bravo ! Tu as gagné la course !' : `${v.nom} a gagné la course !`, v.id === r.moi ? 'أَحْسَنْتَ! لَمَسْتَ الشَّمْس!' : ''); $('fS').onclick = () => { R = null; ferme(); montre('salon'); salonLigne(L.der); }; $('fM').onclick = quitteLigne; }
function salonLigne(r){ if(!$('salon').classList.contains('on')) montre('salon'); if(Date.now() - presT > 5000){ presT = Date.now(); poste('../api/houma.php', { action:'presents' }).then(x => { presents = (x.en_ligne || []).filter(p => p.nom !== joueur); }).catch(() => {}); }
  const M = MONDES[r.monde], ab = presents.filter(p => !r.j.some(j => j.nom === p.nom)), h = `<div class="haut"><button class="pill" id="eX">← Quitter</button></div><div class="carte" style="text-align:center"><h2>📱 ${r.j.length > 1 ? 'Prêts pour la course ?' : 'On attend les amis…'}</h2><p id="lM" aria-live="polite">${r.hote ? 'Tu choisis le lieu et tu lances la course.' : 'Celui qui a créé la course la lance.'}</p><div class="tetes">${r.j.map(j => `<div class="${j.id === r.moi ? 'on' : ''}"><img src="${tete(j.perso)}" alt="">${esc(j.nom)}<small>${'☀️'.repeat(Math.min(6, j.vic)) || 'prêt'}</small></div>`).join('')}</div>
    ${r.hote ? `<div class="mondes" style="margin-top:14px">${MONDES.map((x, k) => `<button class="monde${k === r.monde ? ' on' : ''}" data-m="${k}" style="min-height:130px;background-image:url(${IMG}bg-${x.id}.webp)"><b>${esc(x.n)}</b><span>${x.e} ${esc(x.gn)}</span></button>`).join('')}</div><div class="rang" style="margin-top:14px"><button class="pill" data-r="-1" aria-label="Un robot de moins">➖</button><b style="font-size:20px">🤖 ${r.robots} robot${r.robots > 1 ? 's' : ''}</b><button class="pill" data-r="1" aria-label="Un robot de plus">➕</button></div><div class="rang" style="margin-top:14px"><button class="pill go" id="lG">▶ Partez !</button></div>` : `<p style="margin-top:12px">${M.e} ${esc(M.n)} · ${esc(M.gn)}</p>`}
    ${ab.length ? `<p style="margin-top:14px"><b>Sur le site en ce moment :</b></p><div class="rang">${ab.map(p => `<button class="pill" data-i="${esc(p.nom)}">${prevenus.has(p.nom) ? '✅ ' + esc(p.nom) + ' est prévenu' : '📣 Inviter ' + esc(p.nom)}</button>`).join('')}</div>` : ''}</div>`;
  const c = $('salonC'); if(c.dataset.h === h && $('lM')) return; const y = $('salon').scrollTop; c.innerHTML = h; c.dataset.h = h; $('salon').scrollTop = y; $('eX').onclick = quitteLigne; if($('lG')) $('lG').onclick = () => { ac(); sons(); agis({ action:'lance' }); };
  c.querySelectorAll('[data-m]').forEach(b => b.onclick = () => agis({ action:'regle', monde:b.dataset.m, robots:r.robots })); c.querySelectorAll('[data-r]').forEach(b => b.onclick = () => agis({ action:'regle', monde:r.monde, robots:borne(r.robots + +b.dataset.r, 0, 4) }));
  c.querySelectorAll('[data-i]').forEach(b => b.onclick = async () => { prevenus.add(b.dataset.i); try{ await poste('../api/houma.php', { action:'ecrit', de:joueur, a:b.dataset.i, texte:'☀️ Viens jouer à Chams (1, 2, 3, soleil) avec moi ! Ouvre Chams, puis « Chacun sa tablette ».' }); }catch(e){ prevenus.delete(b.dataset.i); } salonLigne(L.der); }); }

window.__chams = { get R(){ return R; }, get L(){ return L; }, seul, gardien, main, crie, touche:k => R && touche(R.G, k), finit, get sv(){ return sv; }, img:IM };
(async () => { const p = window.Famille && Famille.player && Famille.player(); if(p) await setJoueur(p); else { menu(); await choisir(); } if(/[?&]ligne/.test(location.search) && joueur) ligne(); })();
