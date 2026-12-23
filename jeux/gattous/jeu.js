/* Gattous — l'écran, les doigts et le clavier, les voix et les sons, la sauvegarde. Les règles sont dans regles.js. */
import { NIVEAUX, niveau, geo, nouvelle, pose, note, photo, remet, doublons, gagne, verrou, indice, revele, depense, saine } from './regles.js';
import { CHATS, tete, corps, style } from './chats.js';
import { demonstration } from './demo.js';
import { COUSSINS, dessineRefuge } from './refuge.js';

const $ = id => document.getElementById(id), chat = k => CHATS[k - 1];
const store = { get(k, d){ try{ const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); }catch(e){ return d; } }, set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} } };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const TXT = {
  mini:{ n:'🐾 Tout petit', d:'4 chats, pour commencer', ar:'المُسْتَوَى الصَّغِير' }, petit:{ n:'🐱 Petit', d:'6 chats', ar:'سِتَّةُ قِطَط' },
  facile:{ n:'😺 Facile', d:'9 chats, 45 cases données', ar:'سَهْل' }, moyen:{ n:'😼 Moyen', d:'9 chats, 36 cases données', ar:'مُتَوَسِّط' }, difficile:{ n:'🙀 Difficile', d:'9 chats, 30 cases données', ar:'صَعْب' } };

style.vrai = style.vrai && store.get('gattous-vrai', true);
/* ---------- les sons (Web Audio) et les voix ---------- */
let AC = null, sonOn = store.get('gattous-son', true), langue = store.get('gattous-langue', 'ar');
function audio(){ if(!AC) try{ AC = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){} if(AC && AC.state === 'suspended') AC.resume(); return AC; }
function son(f1, f2, d, type = 'sine', vol = .12, quand = 0){ if(!sonOn || !audio()) return; const t = AC.currentTime + quand, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02); }
function miaou(k = 1){ if(!sonOn || !audio()) return; const t = AC.currentTime, h = [1, .72, .6, 1.25, .95, 1.1, .85, .66, 1.35][k - 1], o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(); o.type = 'sawtooth'; f.type = 'bandpass'; f.Q.value = 3;
  o.frequency.setValueAtTime(430 * h, t); o.frequency.linearRampToValueAtTime(720 * h, t + .16); o.frequency.linearRampToValueAtTime(380 * h, t + .55); f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(1900, t + .2); f.frequency.linearRampToValueAtTime(700, t + .55);
  g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.28, t + .08); g.gain.exponentialRampToValueAtTime(.001, t + .58); o.connect(f).connect(g).connect(AC.destination); o.start(t); o.stop(t + .6); }
function dit(fr, ar){ if(window.FamilleVoix && !FamilleVoix.on()) return; try{ const u = new SpeechSynthesisUtterance(langue === 'ar' ? ar : fr); u.lang = langue === 'ar' ? 'ar-SA' : 'fr-FR'; speechSynthesis.cancel(); speechSynthesis.speak(u); }catch(e){} }

/* ---------- le joueur et sa sauvegarde : la partie, les notes, les indices et le refuge ---------- */
let joueur = null, sv = null;
const cle = () => 'gattous:' + joueur, neuf = () => ({ t:0, partie:null, refuge:{}, faits:{} });
let chiffres = false;
function propre(d){ const s = Object.assign(neuf(), d); if(!saine(s.partie)) s.partie = null; if(!s.refuge || Array.isArray(s.refuge)) s.refuge = {}; if(!s.faits || Array.isArray(s.faits)) s.faits = {}; return s; }   // PHP rend [] pour un objet vide
/** ce que le serveur connaît (une autre tablette) : on ne perd jamais un chat ni une grille finie, même si l'enfant a déjà commencé à jouer ici */
function fusionne(d){ const recent = (d.t || 0) > (sv.t || 0), base = recent && $('menu').classList.contains('on') && !$('dlg').open ? d : sv, autre = base === d ? sv : d; let change = base === d;
  for(const k in autre.refuge) if(!base.refuge[k]){ base.refuge[k] = autre.refuge[k]; change = true; }
  for(const k in autre.faits) if((autre.faits[k] || 0) > (base.faits[k] || 0)){ base.faits[k] = autre.faits[k]; change = true; }
  sv = base; if(change) store.set(cle(), sv); }
async function setJoueur(n){ joueur = n; sv = propre(store.get(cle(), {})); store.set('gattous-dernier', n); photos = [];
  if(window.Famille && Famille.track){ Famille.track('gattous', n, [cle()]); menu(); try{ const r = await Famille.load('gattous', n), d = r && r[cle()]; if(d && joueur === n) fusionne(propre(d)); }catch(e){} }
  if($('menu').classList.contains('on')) menu(); }
function sauve(){ sv.t = Date.now(); store.set(cle(), sv); }
const AV = new URL('../avatars/', document.baseURI.replace(/[^/]*$/, 'x/')).href;
async function choisit(){ if(!window.Famille){ await setJoueur('Invité'); return; }
  const n = await Famille.choosePlayer({ title:'Qui joue avec les chats ?', cancel:!!joueur, extra:[{ name:'Anis', color:'#0f766e', emoji:'🧔' }, { name:'Imen', color:'#b4235a', emoji:'👩' }], avatar:k => `<img src="${AV}${k.name.toLowerCase()}.webp" alt="">` });
  if(n) await setJoueur(n); }
const nbChats = () => Object.keys(sv.refuge).length, complet = () => nbChats() >= 9;
const etoiles = () => NIVEAUX.reduce((a, n) => a + (sv.faits[n.id] || 0) * n.etoiles, 0);

/* ---------- la boîte de question ---------- */
function question(titre, html, boutons){ return new Promise(ok => { const D = $('dlg'); $('dT').textContent = titre; $('dC').innerHTML = html; $('dB').innerHTML = ''; let rep = null;
  for(const [t, v, c] of boutons){ const b = document.createElement('button'); b.className = 'b ' + (c || ''); b.textContent = t; b.onclick = () => { rep = v; D.close(); }; $('dB').append(b); }
  D.onclose = () => ok(rep); if(!D.open) D.showModal(); }); }
/** la démonstration (demo.js), puis on revient où on était */
async function voirDemo(){ audio(); const avant = [...document.querySelectorAll('.ecran')].find(e => e.classList.contains('on')).id; const bout = await demonstration({ dit, ecran, son:b => b ? (son(523, 784, .16, 'triangle', .12), miaou(4)) : son(240, 180, .2, 'triangle', .1) }); if(sv){ sv.demo = 1; sauve(); } if(avant === 'jeu' && sv.partie) ecran('jeu'); else menu(); return bout; }
/** le bouton Aide pendant la partie */
async function aide(){ audio(); dit('Je peux t\'aider ?', 'كَيْفَ أُسَاعِدُك؟'); const P = sv.partie, r = await question('Je peux t\'aider ?', `${corps(5)}`, [['🎬 Montre-moi comment on joue', 'demo', 'or'], [`🐾 Un coup de patte (${P ? P.indices : 0})`, 'patte'], ['📖 Les règles', 'regles'], ['▶ Je continue', 0]]); if(r === 'demo') await voirDemo(); else if(r === 'regles') await regles(); else if(r === 'patte'){ if(P && P.indices) patte(); else bulle('Tu as utilisé tes trois coups de patte. Regarde les cases où il manque un seul chat !'); } veille(); }
const regles = () => { dit('Chaque chat doit être une seule fois dans chaque ligne, chaque colonne et chaque carré. Touche une case, puis choisis un chat.', 'كُلُّ قِطٍّ يَظْهَرُ مَرَّةً وَاحِدَةً فِي كُلِّ سَطْرٍ وَكُلِّ عَمُودٍ وَكُلِّ مُرَبَّع. اِلْمِسْ خَانَةً ثُمَّ اخْتَرْ قِطًّا.');
  return question('Les règles', '<p>Chaque chat doit être <b>une seule fois</b> dans chaque ligne, chaque colonne et chaque carré.</p><p>👆 Touche une case, puis choisis un chat.<br>✏️ Notes : écris en petit les chats possibles.<br>🐾 Coup de patte : une aide, 3 fois par partie.<br>❗ Deux chats pareils se voient ? Ils ont un contour rouge.</p><p>Au clavier : flèches, chiffres, Retour arrière, N (notes), Z (annuler), H (coup de patte).</p>', [['C\'est compris !', 1, 'or']]); };

/* ---------- les écrans ---------- */
function ecran(id){ document.querySelectorAll('.ecran').forEach(e => e.classList.toggle('on', e.id === id)); scrollTo(0, 0); }
function menu(){ ecran('menu'); if(!sv) return;
  $('qui').innerHTML = window.Famille ? `<img src="${AV}${esc(joueur.toLowerCase())}.webp" alt=""><span class="nom">${esc(joueur)}</span>` : esc(joueur); const im = $('qui').querySelector('img'); if(im) im.onerror = () => im.remove(); $('qui').hidden = !window.Famille;
  const P = sv.partie; $('reprise').hidden = !P; if(P) $('reprTxt').textContent = `${TXT[P.niv].n} · encore ${P.vals.filter(v => !v).length} case(s)`;
  const moi = joueur === 'Amine' ? 'mini' : joueur === 'Salma' ? 'petit' : 'facile';
  $('niveaux').innerHTML = NIVEAUX.map(n => `<button class="niv ${n.id === moi ? 'moi' : ''}" data-n="${n.id}"><b>${TXT[n.id].n}</b><small>${TXT[n.id].d}</small><span class="tt">${CHATS.slice(0, Math.min(5, n.n)).map(c => tete(c.k)).join('')}</span><small>${sv.faits[n.id] ? '✅ ' + sv.faits[n.id] + ' grille(s) finie(s)' : 'Nouvelle partie'}</small></button>`).join('');
  $('nbChats').textContent = nbChats() + ' / 9'; $('apercu').innerHTML = dessineRefuge(sv.refuge);
  $('oLang').textContent = langue === 'ar' ? '🗣️ العربية' : '🗣️ Français'; $('oStyle').textContent = style.vrai ? '📷 Chats en vrai' : '🎨 Chats dessinés'; document.body.classList.toggle('vrai', style.vrai); $('oSon').textContent = sonOn ? '🔊 Son' : '🔇 Son coupé'; }
$('niveaux').onclick = async e => { const b = e.target.closest('[data-n]'); if(!b) return; audio(); if(!joueur){ await choisit(); if(!joueur) return; }
  if(sv.partie){ dit('Tu as déjà une partie. On la remplace ?', 'لَدَيْكَ لُعْبَةٌ لَمْ تَنْتَهِ. هَلْ نَبْدَأُ لُعْبَةً جَدِيدَة؟'); const r = await question('Une partie est commencée', `<p>Ta partie <b>${TXT[sv.partie.niv].n}</b> n'est pas finie. Si tu en commences une nouvelle, elle sera effacée.</p>`, [['▶ Reprendre ma partie', 'rep', 'or'], ['Nouvelle partie', 'neuf']]); if(!r) return; if(r === 'rep') return joue(); }
  if(!sv.demo) await voirDemo();   // la toute première fois : on montre comment on joue
  sv.partie = nouvelle(b.dataset.n); photos = []; sauve(); joue(true); };
$('bReprendre').onclick = () => { audio(); joue(); }; $('qui').onclick = () => choisit();
$('bRefuge').onclick = $('apercu').onclick = () => { audio(); refuge(); }; $('rMenu').onclick = menu; $('jMenu').onclick = menu; $('oAide').onclick = () => { audio(); regles(); }; $('jAide').onclick = aide; $('oDemo').onclick = () => voirDemo();
$('oStyle').onclick = () => { style.vrai = !style.vrai; store.set('gattous-vrai', style.vrai); menu(); };
$('oLang').onclick = () => { langue = langue === 'ar' ? 'fr' : 'ar'; store.set('gattous-langue', langue); menu(); dit('Je parle en français', 'أَتَكَلَّمُ بِالعَرَبِيَّة'); };
$('oSon').onclick = () => { sonOn = !sonOn; store.set('gattous-son', sonOn); menu(); if(sonOn) miaou(1); };

/* ---------- la partie ---------- */
let sel = -1, modeNotes = false, photos = [], expl = null, attente = false;
const nomDe = k => (sv.refuge[k] && sv.refuge[k].nom) || chat(k).nom;
function joue(debut){ const P = sv.partie; if(!P) return menu(); const G = geo(P.n); sel = -1; modeNotes = chiffres = false; expl = null; attente = false; if(debut) photos = []; ecran('jeu');
  $('titreJ').textContent = TXT[P.niv].n; const g = $('grille'); g.style.gridTemplate = `repeat(${P.n}, minmax(0, 1fr)) / repeat(${P.n}, minmax(0, 1fr))`; g.innerHTML = '';
  for(let i = 0; i < G.N; i++){ const b = document.createElement('button'), l = G.L[i], c = G.C[i]; b.dataset.i = i; b.dataset.g = 'case' + (c === P.n - 1 ? ' fin-d' : (c + 1) % G.bw === 0 ? ' bd' : '') + (l === P.n - 1 ? ' fin-b' : (l + 1) % G.bh === 0 ? ' bb' : ''); g.append(b); }
  $('clavier').style.setProperty('--kc', P.n === 6 ? 4 : 5);
  $('clavier').innerHTML = CHATS.slice(0, P.n).map(c => `<button class="touche" data-v="${c.k}">${tete(c.k)}<b>${c.k}</b><small></small></button>`).join('') + '<button class="touche eff" data-v="0"><span style="font-size:22px">🧽</span>Effacer</button>';
  dessine(); bulle('Touche une case, puis choisis un chat.'); dit('Touche une case, puis choisis un chat.', 'اِلْمِسْ خَانَةً ثُمَّ اخْتَرْ قِطًّا'); }
function bulle(t, html){ const b = $('bulle'); b.classList.toggle('explique', !!html); if(html) b.innerHTML = html; else b.textContent = t; }
function dessine(){ const P = sv.partie; if(!P) return; const G = geo(P.n), D = doublons(P.vals), vs = sel >= 0 ? P.vals[sel] : 0, T = new Set(expl ? expl.temoins : []);
  $('jeu').classList.toggle('chiffres', chiffres); $('jeu').classList.toggle('modeNotes', modeNotes); $('jeu').classList.toggle('aide-patte', !!expl);
  for(const b of $('grille').children){ const i = +b.dataset.i, v = P.vals[i], fx = verrou(P, i), dbl = D.has(i);
    b.className = b.dataset.g + (fx ? ' fixe' : '') + (i === sel ? ' sel' : T.has(i) ? ' temoin' : vs && v === vs ? ' meme' : sel >= 0 && G.voisins[sel].includes(i) ? ' voisin' : '') + (dbl ? ' double' : '');
    const h = v ? tete(v) + `<span class="nb">${v}</span>` + (dbl ? '<span class="alerte">!</span>' : '') + (P.reveles.includes(i) ? '<span class="patte">🐾</span>' : '')
      : P.notes[i] ? `<span class="notes" style="grid-template:repeat(${G.bh}, 1fr) / repeat(${G.bw}, 1fr)">${CHATS.slice(0, P.n).map(c => `<span>${P.notes[i] & (1 << (c.k - 1)) ? c.k : ''}</span>`).join('')}</span>` : '';
    const sig = v + '|' + dbl + '|' + P.notes[i] + '|' + P.reveles.includes(i); if(b.dataset.s !== sig){ b.dataset.s = sig; b.innerHTML = h; }
    b.tabIndex = i === (sel < 0 ? 0 : sel) ? 0 : -1;
    b.setAttribute('aria-label', `ligne ${G.L[i] + 1}, colonne ${G.C[i] + 1}, ${v ? v + ' ' + nomDe(v) : 'vide'}${P.donnees[i] ? ', case de départ' : ''}${dbl ? ', en double' : ''}`); }
  for(const b of $('clavier').children){ const v = +b.dataset.v; if(!v) continue; const r = P.n - P.vals.filter(x => x === v).length; b.querySelector('small').textContent = r > 0 ? '×' + r : '✓'; b.classList.toggle('plein', r <= 0); b.setAttribute('aria-label', `${v} ${nomDe(v)}, encore ${Math.max(0, r)}`); }
  $('tAnnule').disabled = !photos.length; $('tNotes').setAttribute('aria-pressed', modeNotes); $('tChiffres').setAttribute('aria-pressed', chiffres); $('tChiffres').innerHTML = chiffres ? '<i>🐱</i>Voir les chats' : '<i>🔢</i>Chiffres';
  $('tPatte').innerHTML = `<i>${'🐾'.repeat(P.indices) || '–'}</i>Coup de patte`; $('tPatte').disabled = P.indices < 1; }
/** un petit coup de pouce pour les petits : après 25 s sans rien faire, une case facile clignote (sans dire quel chat) */
let veilleT = 0; function veille(){ clearTimeout(veilleT); document.querySelectorAll('.pousse').forEach(b => b.classList.remove('pousse')); veilleT = setTimeout(() => { const P = sv && sv.partie; if(!P || P.n > 6 || !$('jeu').classList.contains('on') || $('dlg').open || expl) return; const h = indice(P); if(!h) return; $('grille').children[h.i].classList.add('pousse'); bulle('👀 Regarde bien la case qui brille : un seul chat manque.'); dit('Regarde bien la case qui brille. Quel chat manque ?', 'اُنْظُرْ إِلَى الخَانَةِ المُضِيئَة. أَيُّ قِطٍّ غَائِب؟'); }, 25000); }
['pointerdown', 'keydown'].forEach(t => addEventListener(t, () => veille(), true));
function choisitCase(i){ const P = sv.partie; sel = i; expl = null; son(520, 620, .07, 'triangle', .06);
  if(attente){ if(P.vals[i]){ bulle('Choisis une case vide pour le coup de patte.'); return dessine(); } attente = false; dessine(); return proposeRevele(); }
  bulle(P.donnees[i] ? '🔒 C\'est une case de départ, elle ne bouge pas.' : P.reveles.includes(i) ? '🐾 Cette case vient d\'un coup de patte.' : P.vals[i] ? nomDe(P.vals[i]) + ' est ici.' : modeNotes ? 'Écris en petit les chats possibles.' : 'Choisis un chat.'); dessine(); }
$('grille').onclick = e => { const b = e.target.closest('.case'); if(b){ audio(); choisitCase(+b.dataset.i); } };
function tape(v){ const P = sv.partie; if(!P) return; if(sel < 0){ bulle('Touche d\'abord une case.'); dit('Touche d\'abord une case', 'اِلْمِسْ خَانَةً أَوَّلًا'); return; }
  if(verrou(P, sel)){ bulle('🔒 Cette case ne bouge pas.'); son(200, 150, .15, 'triangle', .1); return; }
  const f = photo(P), n = modeNotes && v > 0; if(n && P.vals[sel]){ bulle('Efface d\'abord le chat pour mettre des notes.'); return; }
  const ok = n ? note(P, sel, v) : pose(P, sel, P.vals[sel] === v ? 0 : v); if(!ok) return;
  photos.push(f); if(photos.length > 200) photos.shift(); expl = null; sauve();
  if(!n && P.vals[sel]){ if(doublons(P.vals).has(sel)){ son(240, 170, .22, 'triangle', .12); const dir = ou(P, sel); bulle(`❗ ${nomDe(v)} est déjà ${dir[0]}.`); dit('Ce chat est déjà ' + dir[0], dir[1]); } else { son(520, 880, .14, 'triangle', .1); bulle(''); } } else { son(420, 360, .08, 'triangle', .06); bulle(''); }
  dessine(); if(gagne(P)) return setTimeout(victoire, 450); if(!P.vals.includes(0)) bulle('La grille est pleine, mais des chats sont en double : regarde les contours rouges.'); }
function ou(P, i){ const G = geo(P.n), j = G.voisins[i].filter(j => P.vals[j] === P.vals[i]); return j.some(j => G.L[j] === G.L[i]) ? ['dans cette ligne', 'هَذَا القِطُّ مَوْجُودٌ فِي هَذَا السَّطْر'] : j.some(j => G.C[j] === G.C[i]) ? ['dans cette colonne', 'هَذَا القِطُّ مَوْجُودٌ فِي هَذَا العَمُود'] : ['dans ce carré', 'هَذَا القِطُّ مَوْجُودٌ فِي هَذَا المُرَبَّع']; }
$('clavier').onclick = e => { const b = e.target.closest('.touche'); if(b){ audio(); tape(+b.dataset.v); } };
function annule(){ if(!photos.length) return; remet(sv.partie, photos.pop()); expl = null; sauve(); son(420, 300, .1, 'triangle', .07); bulle(''); dessine(); }
$('tAnnule').onclick = annule;
const basculeNotes = () => { modeNotes = !modeNotes; bulle(modeNotes ? '✏️ Notes : les chats s\'écrivent en petit.' : 'Les chats se posent en grand.'); dessine(); }; $('tNotes').onclick = basculeNotes;
/* les chiffres à la place des chats : seulement pour la partie en cours (23/12 : gardé pour toujours, un appui par erreur faisait disparaître les photos) */
$('tChiffres').onclick = () => { chiffres = !chiffres; bulle(chiffres ? '🔢 Les chats sont cachés. Touche « Voir les chats » pour les retrouver.' : ''); dessine(); };

/* ---------- le coup de patte ---------- */
async function patte(){ const P = sv.partie; if(!P || P.indices < 1) return; audio(); const h = indice(P, sel);
  if(!h){ if(sel >= 0 && !P.vals[sel]) return proposeRevele(); attente = true; expl = null; sel = -1; dessine(); bulle('🐾 Touche la case vide que tu veux découvrir.'); dit('Touche la case vide que tu veux découvrir', 'اِلْمِسِ الخَانَةَ الفَارِغَةَ الَّتِي تُرِيدُ كَشْفَهَا'); return; }
  dit('J\'ai trouvé une case où un seul chat peut entrer. Je te la montre ?', 'وَجَدْتُ خَانَةً لَا يَدْخُلُهَا إِلَّا قِطٌّ وَاحِد. هَلْ أُرِيكَ إِيَّاهَا؟');
  const r = await question('Un coup de patte ?', `${corps(5)}<p>J'ai trouvé une case où <b>un seul chat</b> peut entrer. Je te la montre et je t'explique pourquoi ?</p><p>Il te reste ${P.indices} coup(s) de patte.</p>`, [['🐾 Oui, montre-moi', 1, 'or'], ['Non, je cherche', 0]]);
  if(!r || P !== sv.partie || !depense(P)) return; sauve(); expl = h; sel = h.i; modeNotes = false; dessine(); miaou(5);
  const l = (a, o) => a.length ? `<b>${a.join(', ')}</b> ${o}` : '', t = [l(h.vu.ligne, 'dans la ligne'), l(h.vu.colonne, 'dans la colonne'), l(h.vu.carre, 'dans le carré')].filter(Boolean).join(' ; ');
  bulle('', `🐾 Dans la case bleue, seul <b>${esc(nomDe(h.v))} (${h.v})</b> peut entrer. Les autres sont déjà là (cases orange) : ${t}.`);
  dit(`Dans la case bleue, seul le chat numéro ${h.v} peut entrer : tous les autres sont déjà dans la ligne, la colonne ou le carré.`, `فِي الخَانَةِ الزَّرْقَاء، يَدْخُلُ فَقَطِ القِطُّ رَقْم ${h.v}، لِأَنَّ القِطَطَ الأُخْرَى مَوْجُودَةٌ فِي السَّطْرِ أَوِ العَمُودِ أَوِ المُرَبَّع`); }
async function proposeRevele(){ const P = sv.partie, i = sel; dit('Je découvre le chat de cette case ?', 'هَلْ أَكْشِفُ القِطَّ فِي هَذِهِ الخَانَة؟');
  const r = await question('Un coup de patte ?', `${corps(5)}<p>Aucune case n'est évidente en ce moment. Je découvre le chat de <b>la case que tu as choisie</b> ?</p><p>Il te reste ${P.indices} coup(s) de patte.</p>`, [['🐾 Oui, découvre-la', 1, 'or'], ['Non, je cherche', 0]]);
  if(!r || P !== sv.partie || !revele(P, i)) return; sauve(); miaou(5); expl = null; dessine(); bulle(`🐾 C'était ${nomDe(P.vals[i])} (${P.vals[i]}) !`); if(gagne(P)) setTimeout(victoire, 600); }
$('tPatte').onclick = patte;
addEventListener('keydown', e => { if($('dlg').open || !$('jeu').classList.contains('on') || !sv || !sv.partie) return; const P = sv.partie, n = P.n, k = e.key;
  if((k === 'z' || k === 'Z')){ e.preventDefault(); return annule(); } if(e.ctrlKey || e.metaKey || e.altKey) return;
  const d = { ArrowUp:-n, ArrowDown:n, ArrowLeft:-1, ArrowRight:1 }[k];
  if(d){ e.preventDefault(); if(sel < 0) sel = 0; else if(Math.abs(d) === n) sel = (sel + d + n * n) % (n * n); else sel = Math.floor(sel / n) * n + (sel % n + d + n) % n; choisitCase(sel); if(!$('dlg').open) $('grille').children[sel].focus(); }
  else if(/^[1-9]$/.test(k) && +k <= n) tape(+k); else if(k === 'Backspace' || k === 'Delete' || k === '0'){ e.preventDefault(); tape(0); } else if(k === 'n' || k === 'N') basculeNotes(); else if(k === 'h' || k === 'H') patte(); });

/* ---------- la victoire : un nouveau chat arrive, on lui donne un nom ---------- */
let nouveau = 0;
function victoire(){ const P = sv.partie; if(!P || !gagne(P)) return; const avant = nbChats(); sv.faits[P.niv] = (sv.faits[P.niv] || 0) + 1; sv.partie = null; photos = [];
  nouveau = (CHATS.find(c => !sv.refuge[c.k]) || { k:0 }).k; if(nouveau) sv.refuge[nouveau] = { nom:chat(nouveau).nom, coussin:'' }; sauve();
  if(window.Famille) try{ Famille.score('gattous', 'etoiles', etoiles(), joueur); }catch(e){}
  [523, 659, 784, 1046].forEach((f, i) => son(f, f, .28, 'triangle', .12, i * .13)); setTimeout(() => miaou(nouveau || 3), 1500);
  const c = chat(nouveau || 1 + Math.floor(Math.random() * 9)), e = niveau(P.niv).etoiles; $('vTitre').textContent = 'Bravo ! ' + '⭐'.repeat(e); $('vChat').innerHTML = (style.vrai ? '<video muted loop playsinline autoplay src="gattous/vid/fete.mp4" poster="gattous/vid/fete.webp"></video>' : '') + corps(c.k, 'entre'); $('vNom').hidden = !nouveau;
  if(nouveau){ $('vTxt').textContent = `Un nouveau pensionnaire : ${c.d}. « ${c.nom} » veut dire « ${c.mot} ».`; $('vInput').value = ''; $('vInput').placeholder = c.nom; const L = [c.nom, ...['Bisbis', 'Simsim', 'Loulou', 'Bouboule', 'Warda', 'Nejma', 'Kaki', 'Tarbouch'].sort(() => Math.random() - .5).slice(0, 3)];
    $('vNoms').innerHTML = L.map(n => `<button class="b" data-nom="${n}">${n}</button>`).join(''); $('vOk').textContent = '🏠 Bienvenue au refuge !'; dit('Bravo ! Un nouveau chat arrive au refuge. Quel nom lui donnes-tu ?', 'أَحْسَنْت! قِطٌّ جَدِيدٌ يَصِلُ إِلَى المَلْجَأ. مَا اسْمُه؟'); }
  else { $('vTxt').textContent = `${nomDe(c.k)} fait la fête sur le toit avec toi. Tu as ${etoiles()} étoiles.`; $('vOk').textContent = '🏠 Voir le refuge'; dit('Bravo ! La grille est finie.', 'أَحْسَنْت! أَنْهَيْتَ الشَّبَكَة.'); }
  finiNeuf = avant === 8 && nouveau > 0; ecran('victoire'); }
let finiNeuf = false;
const nomPropre = s => s.replace(/[<>&"]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12);
$('vNoms').onclick = e => { const b = e.target.closest('[data-nom]'); if(b){ $('vInput').value = b.dataset.nom; miaou(nouveau); } };
$('vInput').onkeydown = e => { if(e.key === 'Enter') $('vOk').click(); };
$('vOk').onclick = async () => { const k = nouveau; if(k){ const n = nomPropre($('vInput').value); if(n){ sv.refuge[k].nom = n; sauve(); } } nouveau = 0; refuge(k);
  if(finiNeuf){ finiNeuf = false; dit('Les neuf chats sont réunis ! Touche un chat pour lui choisir un coussin.', 'اِجْتَمَعَتِ القِطَطُ التِّسْعَة! اِلْمِسْ قِطًّا لِتَخْتَارَ لَهُ وِسَادَة.'); await question('Les neuf chats sont là !', '<p>🎉 Le refuge est complet. Tu as débloqué les <b>coussins colorés</b> : touche un chat pour choisir le sien.</p>', [['Super !', 1, 'or']]); } };

/* ---------- le refuge ---------- */
function refuge(arrive = 0){ if(!sv) return menu(); ecran('refuge'); const n = nbChats(); $('rTxt').textContent = complet() ? '9 / 9 · touche un chat pour son coussin' : `${n} / 9 · ${n ? 'touche un chat pour changer son nom' : 'finis une grille pour accueillir ton premier chat'}`; $('toit').innerHTML = dessineRefuge(sv.refuge, { actif:true, arrive }); }
async function toucheChat(k){ audio(); miaou(k); const g = $('toit').querySelector(`[data-k="${k}"]`); g.classList.remove('saute', 'arrive'); void g.getBoundingClientRect(); g.classList.add('saute'); const c = chat(k), h = sv.refuge[k]; let coussin = h.coussin;
  const p = question(h.nom, `${corps(k)}<p>${esc(c.d[0].toUpperCase() + c.d.slice(1))}.</p><label for="rNom">Son nom</label><br><input type="text" id="rNom" maxlength="12" autocomplete="off" value="${esc(h.nom)}">` + (complet() ? `<p style="margin-bottom:0">Son coussin</p><div class="coussins">${COUSSINS.map(q => `<button class="cou" data-q="${q.id}" aria-label="coussin ${q.id}" aria-pressed="${q.id === h.coussin}" style="background:${q.c};color:${q.m}">◆</button>`).join('')}</div>` : '<p>🔒 Les coussins colorés arrivent quand les neuf chats sont réunis.</p>'), [['✔ C\'est bon', 1, 'or']]);
  const Q = $('dC').querySelector('.coussins'); if(Q) Q.onclick = e => { const b = e.target.closest('[data-q]'); if(!b) return; coussin = coussin === b.dataset.q ? '' : b.dataset.q; Q.querySelectorAll('.cou').forEach(x => x.setAttribute('aria-pressed', x.dataset.q === coussin)); son(500, 760, .1, 'triangle', .08); };
  const I = $('rNom'); I.onkeydown = e => { if(e.key === 'Enter') $('dB').querySelector('.or').click(); };
  if(await p){ h.nom = nomPropre(I.value) || c.nom; h.coussin = coussin; sauve(); refuge(); } }
$('toit').onclick = e => { const g = e.target.closest('[data-k]'); if(g) toucheChat(+g.dataset.k); };
$('toit').onkeydown = e => { const g = e.target.closest('[data-k]'); if(g && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); toucheChat(+g.dataset.k); } };

/* ---------- le départ ---------- */
{ const f = window.Famille ? Famille.player() : 'Invité'; if(f) setJoueur(f); else { $('apercu').innerHTML = dessineRefuge({}); choisit(); } }
window.__gattous = { voirDemo, aide, get sv(){ return sv; }, joue, tape, choisitCase, refuge, victoire, menu };
