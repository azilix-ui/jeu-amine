/* Tarsif (ترصيف, « arrangement ») : le dessin, les doigts, les sons, les voix, la sauvegarde. Les règles et le solveur sont dans regles.js. */
import { DIRS, pas, depart, gagne, bouge, chemin, coincees, indice, seuils, etoiles } from './regles.js';
import { MONDES } from './niveaux.js';

const $ = id => document.getElementById(id);
const IMG = new URL('./img/', import.meta.url).href, J = new URL('../', import.meta.url).href;
const DANS = window.TARSIF_IMAGES || null;   // la version en un seul fichier (docs/tarsif/un-fichier.py) range les images ici
const adr = n => DANS ? DANS[n] || '' : (n.includes('/') ? J : IMG) + n + '.webp';
const store = { get(k, d){ try{ const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } }, set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
const INFO = {
  nabeul:{ n:'Nabeul', ar:'نَابِل', sous:'Les oranges', e:'🍊', caisse:'caisse_orange', quoi:'d\'oranges', arq:'الْبُرْتُقَالِ', sol:'maison/tex/m_pierre', mur:'maison/tex/m_chaux', voile:'rgba(255,252,244,.4)', haut:'#fdfaf2', bord:'#2f78c4', face:'#e9e2d2' },
  douz:{ n:'Douz', ar:'دُوز', sous:'Les dattes du Sahara', e:'🌴', caisse:'caisse_datte', quoi:'de dattes', arq:'التَّمْرِ', sol:'maison/tex/s_sable', mur:'maison/tex/m_pierre', voile:'rgba(176,104,48,.55)', haut:'#d9a766', bord:'#7d4a1e', face:'#c98f55' },
  testour:{ n:'Testour', ar:'تَسْتُور', sous:'Les grenades', e:'🔴', caisse:'caisse_grenade', quoi:'de grenades', arq:'الرُّمَّانِ', sol:'maison/tex/s_terrasse', mur:'maison/tex/m_brique', voile:'rgba(200,110,66,.3)', haut:'#cf7a4c', bord:'#8f4322', face:'#ecd6b4' },
  mahdia:{ n:'Mahdia', ar:'الْمَهْدِيَّة', sous:'Le port et les sardines', e:'🐟', caisse:'caisse_poisson', quoi:'de sardines', arq:'السَّرْدِينِ', sol:'maison/tex/s_marbre', mur:'maison/tex/m_chaux', voile:'rgba(40,150,172,.6)', haut:'#5fb4c2', bord:'#0f6f80', face:'#eef3f2' },
  sfax:{ n:'Sfax', ar:'صَفَاقِس', sous:'Les olives des remparts', e:'🫒', caisse:'caisse_olive', quoi:'d\'olives', arq:'الزَّيْتُونِ', sol:'maison/tex/s_terrasse', mur:'maison/tex/m_pierre', voile:'rgba(112,134,62,.5)', haut:'#e2c17a', bord:'#7a5c18', face:'#ecd7a6' },
};
const HEROS = ['Essil', 'Salma', 'Amine', 'Anis', 'Imen', 'Nour', 'Yasmine', 'Farès'];
const sans = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const heros = () => { const h = sans(joueur); return HEROS.some(x => sans(x) === h) ? h : 'nour'; };   // un invité sans portrait joue avec Nour

/* ---------- les images ---------- */
const IM = {};
const img = n => { if(IM[n]) return IM[n]; const i = new Image(); i.decoding = 'async'; i.src = adr(n); IM[n] = i; return i; };
const pret = i => i && i.complete && i.naturalWidth > 0;

/* ---------- la sauvegarde ---------- */
let joueur = null, sv = null;
const cle = () => 'tarsif:' + joueur, petit = () => sans(joueur) === 'amine';
const neuf = () => ({ niv:{}, monde:'nabeul', t:0 });
function sauve(){ if(!joueur) return; sv.t = Date.now(); store.set(cle(), sv); }
async function setJoueur(n){
  joueur = n; sv = Object.assign(neuf(), store.get(cle(), null) || {}); store.set('tarsif-joueur', n); langue = store.get('tarsif-langue:' + n, petit() ? 'fr' : 'ar');
  if(window.Famille && Famille.track){ Famille.track('tarsif', n, [cle()]); try{ const r = await Famille.load('tarsif', n), d = r && r[cle()]; if(d && joueur === n && (d.t || 0) > (sv.t || 0)){ sv = Object.assign(neuf(), d); store.set(cle(), sv); } }catch(e){} }
  for(const p of ['face', 'marche', 'pousse', 'dos', 'joie']) img(heros() + '_' + p);
  if(!P) menu();
}
async function choisir(){
  let n = null;
  if(window.Famille) n = await Famille.choosePlayer({ title:'Qui joue ?', cancel:!!joueur, extra:[{ name:'Anis', color:'#0f766e', emoji:'🧔' }, { name:'Imen', color:'#b4235a', emoji:'👩' }], avatar:k => `<img src="${J}avatars/${k.name.toLowerCase()}.webp" alt="" onerror="this.remove()">` });
  else n = await new Promise(ok => { modal(`<h2>Qui joue ?</h2><div class="rang">${HEROS.map(h => `<button class="pill" data-h="${h}" style="flex-direction:column;border-radius:20px;width:92px"><span style="display:block;width:64px;height:64px;border-radius:50%;background:#f3d9a8 url(${adr(sans(h) + '_face')}) 50% 2px/64px no-repeat"></span>${h}</button>`).join('')}</div>`);
    $('modalC').querySelectorAll('[data-h]').forEach(b => b.onclick = () => { ferme(); ok(b.dataset.h); }); });
  if(n) await setJoueur(n); return n;
}
const total = () => Object.values(sv ? sv.niv : {}).reduce((a, x) => a + (x.e || 0), 0);
const fait = (m, i) => sv && sv.niv[m + '-' + i], cours = m => MONDES.find(x => x.monde === m).niveaux;
const gagnes = m => cours(m).filter((_, i) => fait(m, i)).length;
// Nabeul et Douz sont ouverts (Douz après 5 niveaux pour Amine) ; ensuite il faut 5 niveaux gagnés dans le marché d'avant. On peut toujours sauter un niveau difficile.
function ouvertMonde(m){ const i = MONDES.findIndex(x => x.monde === m); return i === 0 || (i === 1 && !petit()) || gagnes(m) > 0 || gagnes(MONDES[i - 1].monde) >= 5; }
const ouvertNiv = (m, i) => i <= gagnes(m) + 1 || !!fait(m, i);
const suivante = m => { const L = cours(m), i = L.findIndex((_, k) => !fait(m, k)); return i < 0 ? 0 : i; };

/* ---------- la voix : arabe par défaut, français (Lulu) pour Amine ; la touche V et « Consignes » du site coupent tout ---------- */
let langue = 'ar';
function dit(fr, ar){ if(langue === 'off' || (window.FamilleVoix && !FamilleVoix.on())) return; try{ speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(langue === 'ar' ? ar : fr); u.lang = langue === 'ar' ? 'ar' : 'fr-FR'; speechSynthesis.speak(u); }catch(e){} }

/* ---------- les sons (Web Audio) ---------- */
let AC = null, sonOn = store.get('tarsif-son', true), bruit = null;
const ac = () => { if(!AC){ try{ AC = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){} } if(AC && AC.state === 'suspended') AC.resume(); return AC; };
function ton(f, d, type = 'sine', v = .1, f2 = 0, t0 = 0){ if(!sonOn) return; const a = ac(); if(!a) return; const t = a.currentTime + t0, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if(f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + .02); }
function frotte(d, v, freq){ if(!sonOn) return; const a = ac(); if(!a) return; if(!bruit){ bruit = a.createBuffer(1, a.sampleRate * .4, a.sampleRate); const b = bruit.getChannelData(0); for(let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; }
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime; s.buffer = bruit; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f); f.connect(g); g.connect(a.destination); s.start(t); s.stop(t + d); }
const SON = { pas(){ frotte(.05, .05, 900); }, pousse(){ frotte(.2, .22, 320); ton(95, .12, 'triangle', .1, 70); }, bute(){ ton(130, .09, 'square', .04, 90); }, tap(){ ton(660, .05, 'sine', .05); },
  range(){ [659, 988].forEach((f, i) => ton(f, .22, 'triangle', .1, 0, i * .09)); }, gagne(){ [523, 659, 784, 1047, 1319].forEach((f, i) => ton(f, .32, 'triangle', .1, 0, i * .11)); }, oups(){ ton(330, .16, 'sine', .07, 262); ton(262, .2, 'sine', .07, 220, .15); } };

/* ---------- le menu ---------- */
function montre(id){ document.querySelectorAll('.ecran').forEach(e => e.classList.toggle('on', e.id === id)); }
function menu(){
  P = null; montre('menu'); const h = heros(); $('heroT').src = adr(h + '_pousse');
  $('who').innerHTML = joueur ? `<img src="${adr(h + '_face')}" alt="" style="object-position:50% 0;background:#f3d9a8">${esc(joueur)} · ⭐ ${total()}` : 'Qui joue ?';
  const m0 = (sv || neuf()).monde, k = sv ? suivante(m0) : 0; $('continuer').textContent = joueur ? `▶ ${gagnes(m0) ? 'Continuer' : 'Jouer'} : ${INFO[m0].n}, niveau ${k + 1}` : '▶ Jouer';
  $('mondes').innerHTML = MONDES.map(M => { const I = INFO[M.monde], o = ouvertMonde(M.monde);
    return `<button class="monde${m0 === M.monde ? ' on' : ''}${o ? '' : ' ferme'}" data-monde="${M.monde}" style="background-image:url(${adr('fond_' + M.monde)})"><b>${I.e} ${I.n}</b><span>${o ? I.sous + ' · ' + gagnes(M.monde) + ' / ' + M.niveaux.length : '🔒 Gagne 5 niveaux du marché d\'avant'}</span></button>`; }).join('');
  $('nivTitre').textContent = INFO[m0].e + ' ' + INFO[m0].n + ' : les niveaux';
  $('niveaux').innerHTML = cours(m0).map((_, i) => { const f = fait(m0, i), o = ouvertNiv(m0, i); return `<button class="niv${f ? ' fait' : ''}${o ? '' : ' ferme'}${i === k ? ' suite' : ''}" data-niv="${i}" aria-label="Niveau ${i + 1}${f ? ', ' + f.e + ' étoiles' : o ? '' : ', fermé'}">${o ? i + 1 : '🔒'}<small>${f ? '⭐'.repeat(f.e) : ''}</small></button>`; }).join('');
}
$('menu').addEventListener('click', async e => {
  const b = e.target.closest('button'); if(!b) return;
  if(b.id === 'who'){ choisir(); return; } if(b.id === 'bReg'){ reglages(); return; }
  if(!sv && !(await choisir())) return;
  if(b.id === 'continuer') lance(sv.monde, suivante(sv.monde));
  else if(b.dataset.monde){ if(!ouvertMonde(b.dataset.monde)){ SON.bute(); return; } sv.monde = b.dataset.monde; sauve(); SON.tap(); menu(); }
  else if(b.dataset.niv != null){ if(!ouvertNiv(sv.monde, +b.dataset.niv)){ SON.bute(); return; } lance(sv.monde, +b.dataset.niv); }
});
function modal(h){ $('modalC').innerHTML = h; $('modal').classList.add('on'); const b = $('modalC').querySelector('button'); if(b) b.focus({ preventScroll:true }); }
const ouvert = () => $('modal').classList.contains('on'), ferme = () => $('modal').classList.remove('on');
function reglages(){
  const croix = store.get('tarsif-croix', false);
  modal(`<h2>⚙️ Réglages</h2><div class="reg">La voix<button class="pill" id="rL">${{ ar:'العربية', fr:'Français', off:'🔇 Sans voix' }[langue]}</button></div><div class="reg">Les bruits<button class="pill" id="rS">${sonOn ? '🔊 Oui' : '🔇 Non'}</button></div>
    <div class="reg">Les flèches à l'écran<button class="pill" id="rC">${croix ? '✅ Oui' : 'Non'}</button></div><div class="rang"><button class="pill go" id="rF">C'est bon</button></div>`);
  $('rL').onclick = () => { langue = { ar:'fr', fr:'off', off:'ar' }[langue]; store.set('tarsif-langue:' + joueur, langue); reglages(); dit('Pousse les caisses !', 'اِدْفَعِ الصَّنَادِيقَ!'); };
  $('rS').onclick = () => { sonOn = !sonOn; store.set('tarsif-son', sonOn); reglages(); SON.range(); };
  $('rC').onclick = () => { store.set('tarsif-croix', !croix); $('croix').classList.toggle('on', !croix); taille(); reglages(); };
  $('rF').onclick = ferme;
}

/* ---------- la partie ---------- */
const cv = $('cv'), ctx = cv.getContext('2d'); let W = 0, H = 0, DPR = 1, P = null, raf = 0, last = 0;
const DUREE = .13;   // un pas
function taille(){ DPR = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); geo(); }
addEventListener('resize', taille);
function geo(){
  if(!P) return; const E = P.E, croix = store.get('tarsif-croix', false), port = H > W, haut = 84, bas = 88 + (croix && port ? 200 : 0), cote = croix && !port ? 210 : 0;
  const S = Math.floor(Math.min((W - 16 - cote * 2) / E.w, (H - haut - bas) / (E.h + .3), 110)); P.S = S; P.ox = Math.round((W - E.w * S) / 2); P.oy = Math.round(haut + (H - haut - bas - E.h * S) / 2 + S * .05); P.fond = null;
}
function lance(m, i){
  const niv = cours(m)[i]; if(!niv) return; ferme(); ac(); sv.monde = m; sauve();
  P = { m, i, niv, E:depart(niv), hist:[], file:[], anim:null, regard:'b', aide:0, montre:false, ind:null, fx:[], fini:false, calme:performance.now(), coince:[], bute:0 };
  P.vues = P.E.caisses.map(c => !!P.E.but[c]);
  montre('jeu'); $('croix').classList.toggle('on', store.get('tarsif-croix', false)); $('jTitre').textContent = INFO[m].e + ' ' + INFO[m].n + ' · ' + (i + 1); $('bulle').classList.remove('on'); taille(); hud();
  if(m === 'nabeul' && i < 2){ bulle('👆 Glisse le doigt pour avancer et pousse la caisse sur le rond rouge.', 5000); dit('Pousse la caisse sur le rond rouge !', 'اِدْفَعِ الصُّنْدُوقَ إِلَى الدَّائِرَةِ الْحَمْرَاءِ!'); }
  else if(i === 0) dit('Bienvenue au marché de ' + INFO[m].n + ' ! Range les caisses ' + INFO[m].quoi + '.', 'مَرْحَبًا بِكَ فِي سُوقِ ' + INFO[m].ar + '! رَتِّبْ صَنَادِيقَ ' + INFO[m].arq + '.');
  if(!raf){ last = performance.now(); raf = requestAnimationFrame(boucle); }
}
function hud(){ const [a] = seuils(P.niv.par, petit()); $('jPousses').textContent = P.E.pousses; $('jPar').textContent = '⭐⭐⭐ : ' + a; $('bAnnule').style.opacity = P.hist.length ? 1 : .5; }
let bulleT = 0; function bulle(t, ms = 3200){ const b = $('bulle'); b.textContent = t; b.classList.add('on'); clearTimeout(bulleT); bulleT = setTimeout(() => b.classList.remove('on'), ms); }

// un pas demandé : il attend dans la file si le porteur est déjà en train de marcher
function demande(d){ if(!P || P.fini || ouvert()) return; if(P.file.length < 3) P.file.push(d); P.calme = performance.now(); }
function avance(d){
  const de = P.E.j, { E, ev } = bouge(P.E, d); P.regard = d;
  if(ev.type === 'bloque'){ P.file.length = 0; P.bute = 1; P.buteD = d; SON.bute(); if(ev.raison === 'deux') bulle('✌️ Deux caisses, c\'est trop lourd : une seule à la fois !'); else if(ev.raison === 'caisse-mur') bulle('🧱 Cette caisse est contre un mur : pousse-la d\'un autre côté.'); return; }
  P.hist.push(P.E); P.E = E; P.anim = { de, d, t:0, n:ev.type === 'pousse' ? ev.n : -1 }; P.pied = !P.pied;
  if(ev.type === 'pousse'){ P.ind = null; P.aide = 0; SON.pousse(); if(ev.range){ const c = E.caisses[ev.n]; setTimeout(SON.range, 110); if(!reduit) for(let k = 0; k < 12; k++) P.fx.push({ x:c % E.w + .5, y:Math.floor(c / E.w) + .5, a:k * .524, v:1.1 + Math.random(), t:0, c:['#ffc94a', '#fff', '#e63f2c'][k % 3] }); }
    const co = coincees(E), neuve = co.length > P.coince.length; P.coince = co;
    if(gagne(E)){ P.file.length = 0; P.fini = true; setTimeout(victoire, 480); }
    else if(neuve){ P.file.length = 0; SON.oups(); bulle('😅 Cette caisse est coincée. Appuie sur ↶ pour revenir en arrière.', 4500); dit('Oh, la caisse est coincée. Reviens en arrière !', 'الصُّنْدُوقُ عَالِقٌ. اِرْجِعْ إِلَى الْوَرَاءِ!'); } }
  else SON.pas();
  hud();
}
function annule(){ // revenir avant la dernière poussée (ou au départ), pas à chaque pas
  if(!P || P.fini || !P.hist.length) return; P.file.length = 0; P.anim = null; const n = P.E.pousses; let E = P.hist.pop(); while(P.hist.length && E.pousses === n) E = P.hist.pop();
  P.E = E; P.coince = coincees(E); P.ind = null; P.aide = 0; P.calme = performance.now(); $('bulle').classList.remove('on'); SON.tap(); hud(); }
$('bAnnule').onclick = annule;
$('bRecom').onclick = () => { if(P && !P.fini){ const { montre:v } = P; lance(P.m, P.i); P.montre = v; SON.tap(); } };
$('bIndice').onclick = () => aide(); $('bPause').onclick = () => pause(); $('jRetour').onclick = () => { ferme(); menu(); };
// l'aide en 3 étapes : 1. quelle caisse ; 2. vers où ; 3. le chemin complet jusqu'au bout de cette poussée (2 étoiles au plus, sauf Amine)
function aide(seule){
  if(!P || P.fini || P.anim) return; P.calme = performance.now();
  if(!P.ind || P.ind.j !== P.E.j){ const r = indice(P.E, 60000); if(!r.ok){ bulle(r.ok === false ? '🤔 D\'ici, on ne peut plus tout ranger. Reviens en arrière avec ↶.' : '🤔 C\'est compliqué d\'ici : reviens un peu en arrière avec ↶.', 4500); dit('Reviens un peu en arrière !', 'اِرْجِعْ قَلِيلًا إِلَى الْوَرَاءِ!'); return; } P.ind = Object.assign(r, { j:P.E.j }); }
  P.aide = seule ? Math.max(1, P.aide) : Math.min(3, P.aide + 1);
  const sens = { h:['vers le haut', 'إِلَى الْأَعْلَى'], b:['vers le bas', 'إِلَى الْأَسْفَلِ'], g:['à gauche', 'إِلَى الْيَسَارِ'], d:['à droite', 'إِلَى الْيَمِينِ'] }[P.ind.dir];
  if(P.aide === 1){ bulle('💡 Regarde la caisse qui brille.'); dit('Regarde la caisse qui brille !', 'اُنْظُرْ إِلَى الصُّنْدُوقِ الَّذِي يَلْمَعُ!'); }
  else if(P.aide === 2){ bulle('💡 Pousse-la ' + sens[0] + '.'); dit('Pousse-la ' + sens[0] + ' !', 'اِدْفَعْهُ ' + sens[1] + '!'); }
  else { P.montre = true; bulle('💡 Suis les petits points.'); dit('Suis les petits points !', 'اِتْبَعِ النِّقَاطَ!'); }
}
function pause(){ if(!P || P.fini || ouvert()) return; P.file.length = 0; modal(`<h2>⏸ Pause</h2><div class="rang"><button class="pill go" id="mRep">▶ Reprendre</button><button class="pill" id="mReg">⚙️ Réglages</button><button class="pill" id="mNiv">🏠 Les niveaux</button></div>`); $('mRep').onclick = ferme; $('mReg').onclick = reglages; $('mNiv').onclick = () => { ferme(); menu(); }; }
document.addEventListener('visibilitychange', () => { if(document.hidden) pause(); });
function victoire(){
  if(!P) return; const g = P.E.pousses, e = etoiles(g, P.niv.par, petit(), P.montre), k = P.m + '-' + P.i, av = sv.niv[k];
  sv.niv[k] = { e:Math.max(e, av ? av.e : 0), g:av ? Math.min(g, av.g) : g }; sauve(); SON.gagne(); P.joie = performance.now();
  if(!reduit) for(let n = 0; n < 40; n++) P.fx.push({ x:P.E.w / 2, y:P.E.h / 2, a:Math.random() * 6.28, v:2 + Math.random() * 4, t:-Math.random() * .3, c:['#ffc94a', '#e63f2c', '#2f78c4', '#fff'][n % 4] });
  dit(e === 3 ? 'Bravo ! Trois étoiles !' : 'Bravo ! Tout est rangé !', e === 3 ? 'أَحْسَنْتَ! ثَلَاثُ نُجُومٍ!' : 'أَحْسَنْتَ! كُلُّ الصَّنَادِيقِ فِي مَكَانِهَا!');
  if(window.Famille && Famille.score){ try{ Promise.resolve(Famille.score('tarsif', 'etoiles', total(), joueur)).catch(() => {}); }catch(x){} }
  const { m, i } = P, suite = i + 1 < cours(m).length, M2 = MONDES[MONDES.findIndex(x => x.monde === m) + 1], porte = !suite && M2 && ouvertMonde(M2.monde), [a] = seuils(P.niv.par, petit());
  setTimeout(() => { if(!P || !P.fini) return;
    modal(`<img class="hero" src="${adr(heros() + '_joie')}" alt=""><h2>Bravo ${esc(joueur)} !</h2><div class="etoiles" aria-label="${e} étoiles sur 3">${'⭐'.repeat(e)}<span style="opacity:.25;filter:grayscale(1)">${'⭐'.repeat(3 - e)}</span></div><p>${g} poussée${g > 1 ? 's' : ''}${e < 3 ? (P.montre && !petit() && g <= a ? ' · la 3e étoile se gagne sans suivre les petits points' : ' · trois étoiles : ' + a + ' ou moins') : ''}</p>
      <div class="rang">${suite || porte ? `<button class="pill go" id="mS">▶ ${suite ? 'Niveau suivant' : INFO[M2.monde].n}</button>` : ''}<button class="pill" id="mR">⟲ Rejouer</button><button class="pill" id="mN">🏠 Les niveaux</button></div>`);
    if($('mS')) $('mS').onclick = () => suite ? lance(m, i + 1) : lance(M2.monde, suivante(M2.monde)); $('mR').onclick = () => lance(m, i); $('mN').onclick = () => { ferme(); menu(); }; }, 900);
}

/* ---------- les doigts : glisser = un pas par case parcourue ; toucher une case = y aller ; toucher une caisse voisine = la pousser ---------- */
let doigt = null;
cv.addEventListener('pointerdown', e => { ac(); if(!P || P.fini || doigt) return; try{ cv.setPointerCapture(e.pointerId); }catch(x){} doigt = { id:e.pointerId, x:e.clientX, y:e.clientY, n:0 }; });
cv.addEventListener('pointermove', e => { if(!doigt || e.pointerId !== doigt.id || !P) return; const dx = e.clientX - doigt.x, dy = e.clientY - doigt.y, l = Math.max(Math.abs(dx), Math.abs(dy)); if(l < (doigt.n ? Math.max(34, P.S * .85) : 22)) return;
  demande(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'd' : 'g') : (dy > 0 ? 'b' : 'h')); doigt.x = e.clientX; doigt.y = e.clientY; doigt.n++; });
cv.addEventListener('pointerup', e => { if(!doigt || e.pointerId !== doigt.id) return; const n = doigt.n; doigt = null; if(n || !P || P.fini) return;
  const E = P.E, x = Math.floor((e.clientX - P.ox) / P.S), y = Math.floor((e.clientY - P.oy) / P.S); if(x < 0 || y < 0 || x >= E.w || y >= E.h) return; const c = y * E.w + x; if(E.mur[c]) return; P.calme = performance.now();
  const v = Object.keys(DIRS).find(d => E.j + pas(E, d) === c); if(v){ P.file = [v]; return; }
  if(E.caisses.includes(c)){ bulle('Approche-toi de la caisse, puis touche-la pour la pousser.'); return; }
  const L = chemin(E, c); if(L) P.file = L; else { SON.bute(); bulle('Le chemin est bouché.', 1600); } });
cv.addEventListener('pointercancel', () => doigt = null);
$('croix').addEventListener('pointerdown', e => { const b = e.target.closest('[data-d]'); if(b){ e.preventDefault(); ac(); demande(b.dataset.d); } });
$('croix').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if(b && e.detail === 0) demande(b.dataset.d); });   // au clavier
addEventListener('keydown', e => {
  if(!P || !$('jeu').classList.contains('on')) return; const k = e.key.toLowerCase();
  if(ouvert()){ if(k === 'escape' && !P.fini) ferme(); return; }
  const d = { arrowup:'h', arrowdown:'b', arrowleft:'g', arrowright:'d' }[k]; if(d){ e.preventDefault(); if(P.file.length < 2) demande(d); }
  else if(k === 'z' || k === 'backspace'){ e.preventDefault(); annule(); } else if(k === 'p' || k === 'escape') pause(); else if(k === 'r') $('bRecom').click(); else if(k === 'i') aide();
});

/* ---------- le dessin ---------- */
function boucle(t){
  if(!P){ raf = 0; return; } raf = requestAnimationFrame(boucle); const dt = Math.min(.05, Math.max(0, (t - last) / 1000)); last = t;
  if(P.anim){ P.anim.t += dt / DUREE; if(P.anim.t >= 1) P.anim = null; }
  if(!P.anim && P.file.length && !P.fini && !ouvert()) avance(P.file.shift());
  if(P.bute) P.bute = Math.max(0, P.bute - dt * 6);
  if(petit() && !P.fini && !P.ind && !ouvert() && performance.now() - P.calme > 15000) aide(true);   // Amine : après 15 s, la bonne caisse brille toute seule
  dessine(dt, performance.now() / 1000);
}
function rond(c, x, y, w, h, r){ c.beginPath(); if(c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
// le décor qui ne bouge pas (lieu, sol, ronds, murs) est dessiné une seule fois
function decor(){
  const { E, S, ox, oy, m } = P, I = INFO[m], lieu = img('fond_' + m), sol = img(I.sol), r = img('rond'), c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.scale(DPR, DPR);
  g.fillStyle = '#c79a68'; g.fillRect(0, 0, W, H); if(pret(lieu)){ const k = Math.max(W / lieu.naturalWidth, H / lieu.naturalHeight); g.drawImage(lieu, (W - lieu.naturalWidth * k) / 2, (H - lieu.naturalHeight * k) / 2, lieu.naturalWidth * k, lieu.naturalHeight * k); }
  g.fillStyle = 'rgba(50,18,8,.38)'; g.fillRect(0, 0, W, H);
  const mot = pret(sol) ? g.createPattern(sol, 'repeat') : null; if(mot && mot.setTransform){ const k = S * 3 / sol.naturalWidth; mot.setTransform(new DOMMatrix([k, 0, 0, k, ox, oy])); }
  for(let i = 0; i < E.mur.length; i++){ if(E.dehors[i]) continue; const x = ox + i % E.w * S, y = oy + Math.floor(i / E.w) * S; g.fillStyle = mot || '#e6c79a'; g.fillRect(x, y, S + .5, S + .5); if(E.mur[i]) continue;
    if((i % E.w + Math.floor(i / E.w)) % 2){ g.fillStyle = 'rgba(70,30,10,.09)'; g.fillRect(x, y, S, S); } g.strokeStyle = 'rgba(70,30,10,.16)'; g.lineWidth = 1; g.strokeRect(x + .5, y + .5, S - 1, S - 1);
    if(E.but[i]){ const q = S * .84, a = (S - q) / 2; g.fillStyle = '#d8301f'; g.beginPath(); g.arc(x + S / 2, y + S / 2, q / 2, 0, 6.29); g.fill(); if(pret(r)) g.drawImage(r, x + a, y + a, q, q); } }
  // les murs : le dessus en matière du lieu ; là où le mur s'arrête, une façade qui descend un peu sur la case d'en dessous (les caisses et le porteur passent devant)
  const L = S * .24, tm = img(I.mur), mm = pret(tm) ? g.createPattern(tm, 'repeat') : null, M = i => i >= 0 && i < E.mur.length && E.mur[i] && !E.dehors[i]; if(mm && mm.setTransform){ const k = S * 2 / tm.naturalWidth; mm.setTransform(new DOMMatrix([k, 0, 0, k, ox, oy])); }
  for(let i = 0; i < E.mur.length; i++){ if(!M(i)) continue; const x = ox + i % E.w * S, y = oy + Math.floor(i / E.w) * S;
    if(!M(i + E.w)){ g.fillStyle = 'rgba(40,12,5,.22)'; g.fillRect(x, y + S + L, S + .5, S * .1); g.fillStyle = I.face; g.fillRect(x, y + S, S + .5, L); } }
  for(let i = 0; i < E.mur.length; i++){ if(!M(i)) continue; const X = i % E.w, x = ox + X * S, y = oy + Math.floor(i / E.w) * S, q = S * .08; g.fillStyle = mm || I.haut; g.fillRect(x, y, S + .5, S + .5); g.fillStyle = I.voile; g.fillRect(x, y, S + .5, S + .5); g.fillStyle = I.bord;
    if(!M(i + E.w)) g.fillRect(x, y + S - q, S + .5, q); if(!M(i - E.w)) g.fillRect(x, y, S + .5, q); if(X === 0 || !M(i - 1)) g.fillRect(x, y, q, S + .5); if(X === E.w - 1 || !M(i + 1)) g.fillRect(x + S - q, y, q, S + .5); }
  P.fond = c; P.fondPret = pret(lieu) && pret(sol) && pret(r) && pret(tm);
}
function dessine(dt, t){
  if(!P.fond || !P.fondPret) decor(); const { E, S, ox, oy } = P, A = P.anim, u = A ? A.t : 1; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(P.fond, 0, 0); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if(P.ind && P.aide === 3 && !P.fini) points(t);
  const [dx, dy] = A ? DIRS[A.d] : [0, 0], im = img(INFO[P.m].caisse), hx = E.j % E.w - dx * (1 - u), hy = Math.floor(E.j / E.w) - dy * (1 - u);
  const parLigne = Array.from({ length:E.h }, () => []); E.caisses.forEach((c, n) => { const b = A && A.n === n ? 1 - u : 0, x = c % E.w - dx * b, y = Math.floor(c / E.w) - dy * b; parLigne[Math.min(E.h - 1, Math.ceil(y))].push([y, () => caisse(im, x, y, n, t)]); });
  parLigne[Math.min(E.h - 1, Math.ceil(hy))].push([hy + .01, () => porteur(hx, hy, A, u, t)]);
  // de haut en bas, pour que ce qui est devant cache ce qui est derrière
  for(let y = 0; y < E.h; y++)parLigne[y].sort((a, b) => a[0] - b[0]).forEach(q => q[1]());
  if(P.ind && P.aide >= 2 && !P.fini) fleche(t);
  for(let k = P.fx.length - 1; k >= 0; k--){ const f = P.fx[k]; f.t += dt; if(f.t > .9){ P.fx.splice(k, 1); continue; } if(f.t < 0) continue; ctx.globalAlpha = 1 - f.t / .9; ctx.fillStyle = f.c; const q = S * .13; ctx.save(); ctx.translate(ox + (f.x + Math.cos(f.a) * f.v * f.t) * S, oy + (f.y + Math.sin(f.a) * f.v * f.t + f.t * f.t) * S); ctx.rotate(f.a + f.t * 5); ctx.fillRect(-q / 2, -q / 2, q, q); ctx.restore(); ctx.globalAlpha = 1; }
}
function caisse(im, x, y, n, t){
  const { S, ox, oy, E } = P, px = ox + x * S, py = oy + y * S, ici = E.but[E.caisses[n]] && !(P.anim && P.anim.n === n), brille = P.ind && P.aide >= 1 && P.ind.n === n && !P.fini, w = S * .94, h = S * .98;
  ctx.fillStyle = 'rgba(40,12,5,.28)'; rond(ctx, px + S * .05, py + S * .16, S * .94, S * .84, S * .1); ctx.fill();
  if(ici || brille){ ctx.save(); ctx.shadowColor = brille ? '#fff27a' : '#ffc94a'; ctx.shadowBlur = S * (brille ? .3 + .15 * Math.sin(t * 6) : .2); ctx.fillStyle = brille ? '#fff27a' : '#ffc94a'; rond(ctx, px + S * .01, py - S * .07, S * .98, S * 1.05, S * .1); ctx.fill(); ctx.restore(); }
  if(pret(im)) ctx.drawImage(im, px + (S - w) / 2, py - S * .04, w, h); else { ctx.fillStyle = '#c98b45'; rond(ctx, px + S * .04, py, w, h * .96, S * .08); ctx.fill(); }
  if(ici){ const r = S * .15, cx = px + S * .84, cy = py + S * .08; ctx.fillStyle = '#1f8a4c'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = S * .04; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - r * .45, cy); ctx.lineTo(cx - r * .1, cy + r * .4); ctx.lineTo(cx + r * .5, cy - r * .35); ctx.stroke(); }
  if(P.coince.includes(n)){ ctx.font = `${S * .42}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('😅', px + S * .5, py + S * .3); }
}
function porteur(x, y, A, u, t){
  const { S, ox, oy, E } = P, d = P.regard, devant = E.caisses.includes(E.j + pas(E, d)), pousse = (A && A.n >= 0) || (P.bute > 0 && devant) || (!A && devant && d !== 'b'), pose = P.fini && P.joie ? 'joie' : d === 'h' ? 'dos' : d === 'b' ? 'face' : pousse ? 'pousse' : A ? 'marche' : 'face';
  const im = img(heros() + '_' + pose), cote = d === 'g' && (pose === 'pousse' || pose === 'marche') ? -1 : 1, hop = pose === 'joie' ? Math.abs(Math.sin(t * 7)) * .22 : A ? Math.sin(u * Math.PI) * .06 : 0, but = P.bute ? Math.sin(P.bute * Math.PI) * .07 : 0, [bx, by] = P.bute ? DIRS[P.buteD] : [0, 0];
  // dans la position « pousse », les bras tendus touchent la caisse : on recule un peu le corps
  const px = ox + (x + .5 + bx * but - (pose === 'pousse' ? cote * .06 : 0)) * S, py = oy + (y + .9 + by * but) * S;
  ctx.fillStyle = 'rgba(40,12,5,.32)'; ctx.beginPath(); ctx.ellipse(px, py - S * .02, S * .27, S * .09, 0, 0, 6.29); ctx.fill();
  const h = S * 1.32 * (pose === 'pousse' ? .94 : 1); ctx.save(); ctx.translate(px, py - hop * S); ctx.scale(cote, 1); if(A && !reduit) ctx.rotate((P.pied ? 1 : -1) * Math.sin(u * Math.PI) * .05);
  if(pret(im)){ const w = h * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, -w / 2, -h, w, h); } else { ctx.fillStyle = '#d8301f'; ctx.beginPath(); ctx.arc(0, -S * .4, S * .3, 0, 6.29); ctx.fill(); }
  ctx.restore();
}
const centre = i => [P.ox + (i % P.E.w + .5) * P.S, P.oy + (Math.floor(i / P.E.w) + .5) * P.S];
function points(t){ let c = P.E.j; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#8a2b1c'; ctx.lineWidth = 2; P.ind.dirs.forEach((d, k) => { c += pas(P.E, d); const [x, y] = centre(c); ctx.beginPath(); ctx.arc(x, y, P.S * (.1 + .04 * Math.sin(t * 6 - k)), 0, 6.29); ctx.fill(); ctx.stroke(); }); }
function fleche(t){ const S = P.S, [x0, y0] = centre(P.E.caisses[P.ind.n]), [x1, y1] = centre(P.ind.vers), [dx, dy] = DIRS[P.ind.dir], q = S * .2, b = Math.sin(t * 5) * S * .05; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for(const [c, l] of [['#8a2b1c', S * .17], ['#fff27a', S * .09]]){ ctx.strokeStyle = c; ctx.lineWidth = l; const X = x1 + dx * b, Y = y1 + dy * b; ctx.beginPath(); ctx.moveTo(x0 + dx * S * .1, y0 + dy * S * .1); ctx.lineTo(X, Y); ctx.moveTo(X - dx * q - dy * q, Y - dy * q - dx * q); ctx.lineTo(X, Y); ctx.lineTo(X - dx * q + dy * q, Y - dy * q + dx * q); ctx.stroke(); } }

window.__tarsif = { get P(){ return P; }, get sv(){ return sv; }, lance, setJoueur, demande, aide, annule, MONDES };
(async () => { img('rond'); for(const m in INFO) img(INFO[m].caisse); const n = window.Famille ? Famille.player() : store.get('tarsif-joueur', null); if(n) await setJoueur(n); else menu(); })();
