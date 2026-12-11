/* Ma Houma — les ajouts du 04/12 (demande du papa : « faire tous les points »), chargés après le jeu (comme ligne.js) :
   1. Noël : neige et guirlandes, sapin à décorer boule par boule, cadeaux à offrir (on les ouvre le 25 décembre) ;
   2. le jour et la nuit selon la vraie heure, les animaux qui se promènent tout seuls, les personnages qui bâillent le soir ;
   3. les 3 missions du jour (lues à voix haute), récompensées en dinars et en tickets du savoir (Serpent Légendes) ;
   4. le souk aux dinars : on paie avec des pièces (prix adaptés à chaque enfant), on vend les œufs, le lait et la laine ;
   5. jouer ensemble presque en direct : chez un ami, son monde se met à jour toutes les 1,5 s, et les personnages glissent au lieu de sauter.
   Les nouveaux lieux (boulangerie, hammam, port, fête foraine) et l'école en vrai sont dans ma-houma.html. */
(function(){
const AUJ = () => { const n = new Date(); return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); };
const ENFANT = () => (player || '').toLowerCase();
const PETIT = () => ENFANT() === 'amine';
const GRAND = () => !['amine', 'salma'].includes(ENFANT());
const noelSaison = () => { const d = new Date(), m = d.getMonth(), j = d.getDate(); return m === 11 || (m === 0 && j <= 6) || /[?&]noel=1/.test(location.search); };
const noelOuvert = () => { const d = new Date(), m = d.getMonth(), j = d.getDate(); return (m === 11 && j >= 25) || (m === 0 && j <= 6) || /[?&]noel=25/.test(location.search); };
const dodos = () => { const n = new Date(), y = n.getMonth() === 0 ? n.getFullYear() - 1 : n.getFullYear(); return Math.max(0, Math.ceil((new Date(y, 11, 25) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5)); };
const dehorsLieu = pid => !pid || ['plage', 'port', 'fete', 'souk'].includes(pid) || (typeof dehors === 'function' && isRoom(pid) && dehors(pid));

/* ---------- les nouvelles découvertes ---------- */
DISC.push(['sommeil', '🥱', 'Quelqu’un a sommeil'], ['missions', '📋', 'Les 3 missions du jour'], ['achat', '🪙', 'Acheter au souk'], ['vente', '🧺', 'Vendre au souk'],
  ['sapin', '🎄', 'Décorer le sapin'], ['cadeau', '🎁', 'Ouvrir un cadeau'], ['promenade', '🐾', 'Les animaux se promènent'],
  ['tresor', '🏺', 'Un trésor du souk'], ['enigme', '🧩', 'Résoudre une énigme'], ['defi', '🏅', 'Un défi en 3 étapes']);

/* ---------- le style ---------- */
const st = document.createElement('style');
st.textContent = `
#nuage{font-size:13px;font-weight:800;opacity:.85;margin-left:6px;white-space:nowrap}#nuage.ko{color:#ffd0d0}
#bMis{position:relative}#bMis b{position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;border-radius:10px;background:#e5484d;color:#fff;font-size:12px;display:grid;place-items:center;padding:0 4px}
.ciel{position:absolute;left:0;top:0;width:1280px;height:720px;pointer-events:none;z-index:8500;transition:opacity 1s}
.ciel.nuit{background:linear-gradient(#0b1240,#1b2a6b 60%,#2b2a5b);mix-blend-mode:multiply}
.ciel.soir{background:linear-gradient(#ff9a4a,#c86a8a 70%,#7a5a9a);mix-blend-mode:multiply}
.ciel.matin{background:linear-gradient(#ffd6b0,#ffe9d6);mix-blend-mode:multiply}
.etoiles{position:absolute;left:0;top:0;width:1280px;height:330px;pointer-events:none;z-index:8501}
.etoiles i{position:absolute;width:3px;height:3px;border-radius:50%;background:#fff;box-shadow:0 0 6px #fff;animation:scint 2.4s ease-in-out infinite alternate}
@keyframes scint{to{opacity:.25}}
.neigeH{position:absolute;left:0;top:0;width:1280px;height:720px;pointer-events:none;z-index:8600;overflow:hidden}
.neigeH i{position:absolute;top:-12px;width:9px;height:9px;border-radius:50%;background:#fff;opacity:.9;animation:tombe linear infinite}
@keyframes tombe{to{transform:translate(40px,740px)}}
.guirl{position:absolute;left:0;top:0;width:1280px;height:60px;pointer-events:none;z-index:8650;display:flex;justify-content:space-around}
.guirl i{width:14px;height:22px;border-radius:50% 50% 45% 45%;margin-top:var(--y);background:var(--c);box-shadow:0 0 14px 5px var(--c);animation:luitH 1.6s ease-in-out infinite;animation-delay:var(--d)}
@keyframes luitH{50%{opacity:.35}}
.boule{position:absolute;width:18px;height:18px;border-radius:50%;box-shadow:inset -3px -3px 0 #0003,0 0 8px #fff8;pointer-events:none;animation:pop .4s ease}
.pieces{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:10px 0}
.piece{width:76px;height:76px;border-radius:50%;border:4px solid #a77b12;background:radial-gradient(circle at 35% 30%,#fff4b0,#e3b23c 55%,#b8860b);font:800 17px/1.05 Nunito,sans-serif;color:#5a3d00;display:grid;place-items:center;text-align:center;box-shadow:0 4px 0 #8a6408}
.piece.ar{background:radial-gradient(circle at 35% 30%,#fff,#cfd6df 55%,#9aa5b3);border-color:#7b8594;color:#333;box-shadow:0 4px 0 #6b7584}
.piece.pt{width:60px;height:60px;font-size:14px}
.plateau{min-height:90px;border-radius:18px;background:#f6e7c8;border:3px dashed #c9a66b;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;padding:8px}
.prix{font:800 30px 'Baloo 2',Nunito,sans-serif;color:#1d6fb8}
.mis{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:16px;background:#fff6e0;margin:6px 0;text-align:left}
.mis.ok{background:#e3f7e6;text-decoration:line-through;opacity:.8}.mis span{font-size:34px}
.etiq{position:absolute;transform:translate(-50%,-100%);z-index:8400;pointer-events:none;background:#fffbe8;border:2px solid #c9a227;color:#7a5200;font:800 12px/1 Nunito,sans-serif;padding:3px 5px;border-radius:10px 10px 10px 2px;box-shadow:0 2px 0 #0002;white-space:nowrap;font-style:normal}
#bTresor{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(96px + env(safe-area-inset-bottom));z-index:60;min-height:52px;font-size:18px;box-shadow:0 4px 14px #0004}
.kit{position:relative}.kit .kn,.kit .kprix{position:absolute;top:4px;right:4px;font-style:normal;background:#2e9e4f;color:#fff;border-radius:10px;padding:2px 6px;font-size:12px}
.kit .kprix{background:#c9a227;position:static;margin-top:2px}.kit.verrou img{filter:grayscale(.7) brightness(.9);opacity:.7}.kvide{padding:20px;font-size:17px}#bTresor[hidden]{display:none}
.enig{background:#efe6ff;border-radius:16px;padding:12px;margin:10px 0;text-align:left}.enig h3{margin:0 0 6px;font-size:18px}.enig q{display:block;font-style:italic;font-size:17px;quotes:'« ' ' »'}
.enig .ind{background:#fff;border-radius:12px;padding:6px 10px;margin-top:6px;font-size:15px}.enig.ok{background:#e3f7e6}
.etape{display:flex;gap:8px;align-items:center;padding:6px 8px;border-radius:12px;margin:4px 0;background:#fff;opacity:.55}.etape.cur{opacity:1;box-shadow:0 0 0 3px #ffc93c}.etape.fait{opacity:.8;text-decoration:line-through;background:#e3f7e6}
`;
document.head.appendChild(st);

/* ---------- la barre du haut : missions et nuage de sauvegarde ---------- */
const bM = document.createElement('button'); bM.className = 'tb'; bM.id = 'bMis'; bM.setAttribute('aria-label', 'Les missions du jour et mes dinars'); bM.innerHTML = '📋<b hidden></b>';
$('bDisc').before(bM);
const nu = document.createElement('span'); nu.id = 'nuage'; nu.textContent = '☁️✓'; $('title').after(nu);
bM.onclick = () => { sfx.tap(); panneauMissions(); };

/* ---------- l'argent et les missions (dans la sauvegarde du joueur) ---------- */
function etat(){ if(!S) return null; if(!S.argent && S.argent !== 0){ S.argent = 10000; } if(typeof S.tickets !== 'number') S.tickets = 0; if(!S.mis || S.mis.j !== AUJ()) S.mis = { j:AUJ(), l:tireMissions(), ok:[] }; if(!S.mis.en) tireEnigme(S.mis); return S; }
const dt = m => { const d = Math.floor(m / 1000), r = m % 1000; return r ? `${d},${String(r).padStart(3, '0')} DT` : `${d} DT`; };
const dtDit = m => { const d = Math.floor(m / 1000), r = m % 1000; return (d ? `${d} dinar${d > 1 ? 's' : ''}` : '') + (r ? `${d ? ' et ' : ''}${r} millimes` : '') || '0 dinar'; };

const POOL = [
  ['the', '🫖', 'Prépare le thé et sers un verre'], ['manger', '😋', 'Donne à manger à quelqu’un'], ['dodo', '😴', 'Mets quelqu’un au lit'], ['bain', '🛁', 'Donne un bain'],
  ['jasmin', '🌼', 'Fais fleurir le jasmin avec l’arrosoir'], ['radio', '🎶', 'Mets la musique'], ['chat', '🐈', 'Caresse le chat'], ['oiseau', '🐤', 'Fais chanter le canari'],
  ['darbouka', '🥁', 'Joue de la darbouka'], ['tableau', '🧑‍🏫', 'Écris au tableau de l’école'], ['cloche', '🔔', 'Sonne la cloche de l’école'], ['eleve', '🎒', 'Assieds un élève à son pupitre'],
  ['baignade', '🏊', 'Va te baigner à la plage'], ['glace', '🍦', 'Mange une glace à la plage'], ['chateau', '🏰', 'Construis un château de sable'], ['barque', '⛵', 'Monte dans une barque'],
  ['pain', '🫓', 'Cuis du pain à la boulangerie'], ['hammam', '♨️', 'Va te reposer au hammam'], ['peche', '🐟', 'Ramène des sardines du port'], ['manege', '🎠', 'Fais un tour de manège'],
  ['barbeapapa', '🍭', 'Prends une barbe à papa à la fête'], ['fermier', '🐔', 'Nourris un animal de la ferme'], ['recolte', '🥚', 'Ramasse un œuf, du lait ou de la laine'],
  ['achat', '🪙', 'Achète quelque chose au souk'], ['vente', '🧺', 'Vends ta récolte au souk'], ['geste', '💃', 'Fais faire un geste à quelqu’un'], ['citron', '🍋', 'Cueille un citron']
];
function tireMissions(){ let h = 0; const g = AUJ() + (player || ''); for(const c of g) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const pool = POOL.filter(m => !(PETIT() && ['vente'].includes(m[0]))).concat(noelSaison() ? [['sapin', '🎄', 'Décore un sapin de Noël (catalogue 🛋️ › Noël)']] : []);
  const out = []; for(let essai = 0; out.length < 3 && essai < 200; essai++){ h = (Math.imul(h, 1103515245) + 12345) >>> 0; const m = pool[(h >>> 8) % pool.length]; if(!out.includes(m[0])) out.push(m[0]); } return out; }
const misDe = id => POOL.find(m => m[0] === id) || (id === 'sapin' ? ['sapin', '🎄', 'Décore un sapin de Noël (catalogue 🛋️ › Noël)'] : [id, '⭐', id]);
/* ---------- 04/12 (Salma) : plus dur ! l'énigme du jour et le défi en 3 étapes ---------- */
// [découverte qui résout, emoji, énigme, indice 1 (où), indice 2 (quoi faire)]
const ENIG = [
  ['scorpion', '🦂', 'Je dors au fond d’une grande jarre de terre. J’ai huit pattes et une queue qui pique. Réveille-moi !', 'Je suis au souk de la médina.', 'Touche la grande jarre du souk.'],
  ['herisson', '🦔', 'J’ai des centaines de piquants sur le dos et, quand on me touche, je deviens une boule. Trouve-moi !', 'Je me promène dans la cour de l’école.', 'Touche le hérisson dans la cour.'],
  ['cigogne', '🕊️', 'Je suis un grand oiseau blanc aux longues pattes rouges. Je vis près des grands bassins ronds d’une ville très ancienne.', 'Prends le louage pour Kairouan.', 'Aux bassins des Aghlabides, touche la cigogne.'],
  ['grenouille', '🐸', 'Je suis verte, je saute et je chante « croâ » au bord de l’eau.', 'Je vis à Kairouan et dans la cour de l’école.', 'Touche la grenouille.'],
  ['tisser', '🧶', 'Fil après fil, on me fabrique pendant des jours. Ensuite, on marche sur moi ! Fabrique-moi.', 'On me tisse au souk des tapis de Kairouan.', 'Touche 4 fois le métier à tisser.'],
  ['makroud', '🍯', 'Je suis un gâteau en forme de losange, plein de dattes et trempé dans le miel. Fabrique-moi !', 'On me fait à Kairouan.', 'Pose la pâte dans la bassine de la boutique des makrouds.'],
  ['birbarouta', '🐪', 'Je tourne en rond toute la journée pour remonter l’eau d’un puits très ancien.', 'Je suis à Kairouan, à Bir Barouta.', 'Touche la noria.'],
  ['drapeau', '🇹🇳', 'Je suis rouge et blanc, avec un croissant et une étoile. Fais-moi flotter !', 'Je suis dans la cour de l’école.', 'Touche le drapeau.'],
  ['dattes', '🌴', 'Je suis un fruit brun et très sucré qui pousse tout en haut d’un grand arbre du désert.', 'Cherche un palmier, à la plage ou à Kairouan.', 'Touche le palmier.'],
  ['poulpe', '🐙', 'J’ai huit bras, pas de pieds, et je nage dans la mer. Trouve-moi !', 'Je suis à la plage.', 'Touche le poulpe ou le poisson dans l’eau.'],
  ['peche', '🐟', 'Les bateaux partent la nuit et reviennent le matin avec moi, tout frais. Qui suis-je ?', 'Va au port de pêche.', 'Ramène les sardines du port.'],
  ['fontaine', '⛲', 'Je chante sans bouche et je coule sans pleurer. Ouvre-moi !', 'Je suis à Dar Yasmine et dans la cour de l’école.', 'Touche la fontaine.'],
  ['citron', '🍋', 'Je suis jaune et acide, et je pends à un arbre de la maison. Cueille-moi !', 'Cherche le citronnier de Dar Yasmine.', 'Touche le citronnier.'],
  ['oiseau', '🐤', 'Je suis tout petit et jaune, je vis dans une cage et je chante quand on vient me voir.', 'Je suis au café du Jasmin.', 'Touche la cage du canari.'],
  ['veillee', '🛋️', 'Le soir, trois personnes s’assoient ensemble sur les banquettes pour parler et boire le thé. Organise ce moment !', 'C’est à Dar Yasmine.', 'Assieds 3 personnes sur les banquettes de Dar Yasmine.'],
  ['petrin', '🥣', 'Avant d’aller au four, la pâte passe par moi. Qui suis-je ?', 'Je suis à la boulangerie.', 'Touche le pétrin.'],
  ['machmoum', '💐', 'Je suis un petit bouquet blanc qui sent très bon. On me porte derrière l’oreille.', 'On me vend au souk, et le jasmin me fait pousser.', 'Pose le machmoum sur un personnage.'],
  ['chechia', '🧢', 'Je suis un chapeau rouge en laine, très tunisien. Pose-moi sur une tête !', 'On me trouve au souk.', 'Pose la chéchia sur un personnage.'],
  ['piano', '🎹', 'J’ai des touches noires et blanches, mais je ne suis pas un ordinateur. Fais-moi chanter !', 'Je suis dans le catalogue 🛋️ du salon.', 'Pose un piano chez toi et touche-le.'],
  ['farceur', '🐾', 'Quand tu voyages dans le quartier, un animal traverse parfois l’écran pour te faire une farce. Attrape-le !', 'Change souvent de lieu.', 'Touche l’animal farceur pendant qu’il passe.']
];
// [id, emoji, titre, [[découverte, consigne] ×3]] : les étapes se font dans l'ordre
const DEFIS = [
  ['boulanger', '🧑‍🍳', 'Le petit boulanger', [['petrin', 'Pétris la pâte'], ['pain', 'Cuis le pain au four'], ['manger', 'Fais manger quelqu’un']]],
  ['kairouan', '🚐', 'Le voyage à Kairouan', [['kairouan', 'Pars à Kairouan en louage'], ['tisser', 'Tisse un tapis'], ['makroud', 'Fais des makrouds']]],
  ['plage', '🏖️', 'La journée à la plage', [['plagiste', 'Mets une tenue de plage à quelqu’un'], ['baignade', 'Va te baigner'], ['glace', 'Mange une glace']]],
  ['ferme', '🐔', 'Le petit fermier', [['fermier', 'Nourris un animal de la ferme'], ['recolte', 'Ramasse un œuf, du lait ou de la laine'], ['vente', 'Vends ta récolte au souk']]],
  ['fete', '🎡', 'La fête foraine', [['trad', 'Mets une tenue de fête à quelqu’un'], ['manege', 'Fais un tour de manège'], ['barbeapapa', 'Prends une barbe à papa']]],
  ['ecole', '🎒', 'La journée d’école', [['eleve', 'Assieds un élève à son pupitre'], ['tableau', 'Écris au tableau'], ['cloche', 'Sonne la cloche']]],
  ['soir', '🌙', 'Le soir à la maison', [['pyjama', 'Mets un pyjama à quelqu’un'], ['lampe', 'Allume la lumière'], ['dodo', 'Mets quelqu’un au lit']]],
  ['deco', '🛋️', 'Le décorateur', [['achat', 'Achète quelque chose au souk'], ['meuble', 'Pose un meuble chez toi'], ['peintre', 'Change la couleur des murs']]],
  ['musique', '🎶', 'Le petit musicien', [['radio', 'Mets la musique'], ['darbouka', 'Joue de la darbouka'], ['piano', 'Joue du piano']]]
];
function tireEnigme(m){ let h = 7; const g = AUJ() + '#' + (player || ''); for(const c of g) h = (h * 33 + c.charCodeAt(0)) >>> 0;
  const E = ENIG.filter(x => !(PETIT() && ['veillee', 'tisser'].includes(x[0]))), D = DEFIS.filter(x => !(PETIT() && x[0] === 'ferme'));
  m.en = E[h % E.length][0]; m.ind = 0; m.enOk = false; h = (Math.imul(h, 1103515245) + 12345) >>> 0; m.ch = D[(h >>> 8) % D.length][0]; m.cs = 0; }
const enDe = id => ENIG.find(x => x[0] === id), chDe = id => DEFIS.find(x => x[0] === id);
function enigme(id){ if(window.HL && HL.visite) return; const e = etat(); if(!e || e.mis.enOk || e.mis.en !== id) return;
  e.mis.enOk = true; const gain = Math.max(3000, 6000 - e.mis.ind * 1000); e.argent += gain; e.tickets += 2;
  if(!bruit('mission', .7)) sfx.star(); [0, 1, 2, 3].forEach(i => setTimeout(() => tone(659 + i * 131, .2, 'triangle', .1), i * 150));
  setTimeout(() => { toast(`🧩 Énigme résolue ! ${e.mis.ind ? '' : 'Sans indice, bravo ! '}+${dtDit(gain)} 🪙 et 2 tickets 🎟️`, 4200); fx(640, 260, '🧩'); found('enigme'); }, 1200); badgeMis(); save(); }
function defi(id){ if(window.HL && HL.visite) return; const e = etat(); if(!e) return; const D = chDe(e.mis.ch); if(!D || e.mis.cs >= 3 || D[3][e.mis.cs][0] !== id) return;
  e.mis.cs++; if(e.mis.cs < 3){ setTimeout(() => toast(`🏅 ${D[2]} : étape ${e.mis.cs} réussie ! Maintenant : ${D[3][e.mis.cs][1].toLowerCase()}.`, 3800), 1500); tone(880, .2, 'triangle', .1); }
  else { e.argent += 6000; e.tickets += 2; setTimeout(() => { toast(`🏅 Défi « ${D[2]} » réussi ! +6 dinars 🪙 et 2 tickets 🎟️`, 4200); fx(640, 260, '🏅'); if(!bruit('mission', .7)) sfx.star(); found('defi'); }, 1500); }
  badgeMis(); save(); }
function badgeMis(){ const e = etat(), b = bM.querySelector('b'); if(!e){ b.hidden = true; return; } const reste = e.mis.l.filter(m => !e.mis.ok.includes(m)).length + (e.mis.enOk ? 0 : 1) + (e.mis.cs >= 3 ? 0 : 1); b.hidden = !reste; b.textContent = reste; }
function missionFaite(id){ if(window.HL && HL.visite) return; const e = etat(); if(!e || !e.mis.l.includes(id) || e.mis.ok.includes(id)) return;
  e.mis.ok.push(id); e.argent += 3000; e.tickets += 1; const m = misDe(id); if(!bruit('mission', .7)){ sfx.star(); [0, 1, 2].forEach(i => setTimeout(() => tone(784 + i * 196, .18, 'triangle', .1), i * 140)); }
  toast(`📋 Mission réussie : ${m[2]} ! +3 dinars 🪙 et un ticket 🎟️`, 3600);
  if(e.mis.ok.length === e.mis.l.length){ e.argent += 5000; e.tickets += 2; setTimeout(() => { toast('🌟 Bravo ! Les 3 missions du jour sont finies : +5 dinars et 2 tickets en plus !', 4200); found('missions'); }, 3800); }
  badgeMis(); save(); }
function blocEnigme(e){ const E = enDe(e.mis.en); if(!E) return ''; const ind = e.mis.ind || 0;
  return `<div class="enig${e.mis.enOk ? ' ok' : ''}"><h3>🧩 L’énigme du jour ${e.mis.enOk ? '✅' : `<small>(+${dt(Math.max(3000, 6000 - ind * 1000))})</small>`}</h3><q>${E[2]}</q>
    ${e.mis.enOk ? `<div class="ind">C’était ${E[1]} ! Bravo.</div>` : `${ind >= 1 ? `<div class="ind">💡 ${E[3]}</div>` : ''}${ind >= 2 ? `<div class="ind">💡 ${E[4]}</div>` : ''}
    ${ind < 2 ? `<button class="pill ghost" id="enInd">💡 Un indice</button>` : ''}<button class="pill ghost" id="enLire">🔊 L’énigme</button>`}</div>`; }
function blocDefi(e){ const D = chDe(e.mis.ch); if(!D) return ''; const cs = e.mis.cs || 0;
  return `<div class="enig${cs >= 3 ? ' ok' : ''}"><h3>${D[1]} Le défi : ${D[2]} ${cs >= 3 ? '✅' : '<small>(3 étapes dans l’ordre, +6 DT)</small>'}</h3>
    ${D[3].map((x, i) => `<div class="etape${i < cs ? ' fait' : i === cs ? ' cur' : ''}">${i < cs ? '✅' : i + 1 + '.'} ${x[1]}</div>`).join('')}</div>`; }
function panneauMissions(){ const e = etat(); if(!e){ toast('Choisis d’abord qui joue 👤'); return; }
  const P = S.panier || {}, vend = ['oeuf', 'lait', 'laine'].filter(k => P[k] > 0);
  panel(`<h2>📋 Mes missions du jour</h2>${e.mis.l.map(id => { const m = misDe(id), ok = e.mis.ok.includes(id); return `<div class="mis${ok ? ' ok' : ''}"><span>${ok ? '✅' : m[1]}</span><div><b>${m[2]}</b></div></div>`; }).join('')}
    ${blocEnigme(e)}${blocDefi(e)}
    <p style="margin:12px 0 4px">🪙 Mon porte-monnaie : <b>${dt(e.argent)}</b> · 🎟️ ${e.tickets} ticket${e.tickets > 1 ? 's' : ''}</p>
    <p style="margin:0 0 8px;font-size:15px">Les tickets vont dans la boutique de Serpent Légendes. Les dinars servent au souk.</p>
    ${vend.length ? `<button class="pill" id="misVend">🧺 Vendre ma récolte au souk (${vend.map(k => `${P[k]} ${({ oeuf:'🥚', lait:'🥛', laine:'🧶' })[k]}`).join(' ')})</button>` : ''}
    <button class="pill ghost" id="misLire">🔊 Écouter</button><button class="pill ghost" data-close>Fermer</button>`);
  const lire = () => say('Tes missions du jour. ' + e.mis.l.map((id, i) => `${i + 1} : ${misDe(id)[2].replace(/\(.*\)/, '')}${e.mis.ok.includes(id) ? ', c’est fait !' : '.'}`).join(' ') + (e.mis.enOk ? '' : ' L’énigme du jour : ' + enDe(e.mis.en)[2]));
  const bi = $('enInd'); if(bi) bi.onclick = () => { e.mis.ind = Math.min(2, e.mis.ind + 1); save(); sfx.tap(); panneauMissions(); say(enDe(e.mis.en)[2 + e.mis.ind]); };
  const be = $('enLire'); if(be) be.onclick = () => say(enDe(e.mis.en)[2]);
  $('misLire').onclick = lire; lire();
  if($('misVend')) $('misVend').onclick = () => { if(place !== 'souk'){ toast('Va au souk 🧺 pour vendre ta récolte'); closePanel(); return; } vendre(); };
}
function vendre(){ const P = S.panier || {}, PX = { oeuf:500, lait:1000, laine:2000 }; let tot = 0; Object.keys(PX).forEach(k => { tot += (P[k] || 0) * PX[k]; P[k] = 0; });
  if(!tot){ toast('Tu n’as rien à vendre : va ramasser à la ferme 🐔'); return; } S.argent += tot; closePanel(); if(!bruit('caisse')) sfx.star(); toast(`Le marchand te donne ${dtDit(tot)} 🪙 Merci !`, 3600); found('vente'); save(); }

/* ---------- le souk : payer avec des pièces ---------- */
const PRIX = { orange:1, pasteque:3, tomate:1, carotte:1, raisin:2, harissa:2, piment:1, pain:1, poterie:5, chechia:4, paille:3, machmoum:2, darbouka:6, fouta:4, lunettes:3, panier:2 };
const prixDe = t => prixV(PRIX[t]);
function prixV(p){ if(!p) return 0; if(PETIT()) return p * 1000; if(!GRAND()) return p * 1000 + (p % 2 ? 500 : 0); return p * 1000 + [200, 500, 700, 300][p % 4]; }
const PIECES = () => PETIT() ? [1000] : !GRAND() ? [5000, 2000, 1000, 500] : [5000, 2000, 1000, 500, 200, 100];
const nomPiece = v => v >= 1000 ? `${v / 1000}<br>DT` : `${v}<br>mil.`;
/* payer(o, prix, ok) : le plateau du marchand ; o = { n, e (emoji) ou img } ; ok() quand le prix exact est posé */
function payer(o, prix, ok){ const e = etat(); let pose = [];
  const somme = () => pose.reduce((a, b) => a + b, 0);
  const vue = () => { const s = somme();
    panel(`<h2>${o.t || '🧺 Au souk'}</h2><p>${o.img ? `<img src="${o.img}" alt="" style="height:90px;max-width:160px;object-fit:contain"><br>` : o.e ? `<span style="font-size:44px">${o.e}</span><br>` : ''}<b>${o.n}</b> coûte</p><div class="prix">${dt(prix)}</div>
      <p style="margin:6px 0">${PETIT() ? 'Pose une pièce pour chaque dinar.' : 'Pose les pièces pour faire le prix exact.'}</p>
      <div class="plateau" id="plat">${pose.length ? pose.map((v, i) => `<button class="piece${v < 1000 ? ' ar pt' : ''}" data-i="${i}">${nomPiece(v)}</button>`).join('') : '<span style="opacity:.6">Le plateau du marchand</span>'}</div>
      <p style="margin:6px 0;font-weight:800">Tu as posé : ${dt(s)}</p>
      <div class="pieces" id="mes">${PIECES().map(v => `<button class="piece${v < 1000 ? ' ar' : ''}" data-v="${v}">${nomPiece(v)}</button>`).join('')}</div>
      <p style="font-size:15px;margin:0">🪙 Dans ton porte-monnaie : ${dt(e.argent - s)}</p>
      <button class="pill ghost" data-close>Plus tard</button>`);
    $('mes').onclick = ev => { const b = ev.target.closest('[data-v]'); if(!b) return; const v = +b.dataset.v; if(e.argent - somme() < v){ toast('Tu n’as plus assez de dinars : fais tes missions 📋 ou vends ta récolte 🧺'); return; }
      pose.push(v); if(!bruit('piece', .6)) sfx.drop(); if(PETIT()) say(String(pose.length)); const s2 = somme();
      if(s2 === prix){ e.argent -= prix; closePanel(); if(!bruit('caisse')) sfx.star(); ok(); found('achat'); save(); return; }
      if(s2 > prix){ toast(`C’est trop : ${dt(s2)} au lieu de ${dt(prix)}. Touche une pièce du plateau pour la reprendre.`, 3600); }
      vue(); };
    $('plat').onclick = ev => { const b = ev.target.closest('[data-i]'); if(!b) return; pose.splice(+b.dataset.i, 1); sfx.tap(); vue(); };
  };
  if(e.argent < prix){ toast(`${o.n} coûte ${dtDit(prix)} et tu as ${dtDit(e.argent)}. Fais tes missions 📋 pour gagner des dinars !`, 4200); return true; }
  vue(); say(`${o.n} coûte ${dtDit(prix)}`); return true; }
function paie(id){ const t = typeOf(id), prix = prixDe(t), T = IT(id); if(!prix) return false;
  return payer({ n:T.n, e:T.e, img:COUFFIN[t] && KAT[COUFFIN[t]] ? decoRoot + COUFFIN[t] + '.webp' : '' }, prix, () => {
    S.panier = S.panier || {}; S.panier[t] = (S.panier[t] || 0) + 1; const it = S.items[id]; fx(it.x, it.y - 60, '🪙');
    toast(`Merci ! ${T.n[0].toUpperCase() + T.n.slice(1)} est dans ton couffin 🧺. À la maison, ouvre le catalogue 🛋️ › 🧺 Mon couffin pour le poser.`, 4600); }); }

/* ---------- 04/12 (Salma) : ce qu'on achète se pose à la maison ; le marchand de trésors ---------- */
const COUFFIN = { orange:'c_orange', pasteque:'c_pasteque', tomate:'c_tomate', carotte:'c_carotte', raisin:'c_raisin', harissa:'c_harissa', piment:'c_piment', pain:'c_pain',
  poterie:'c_poterie', chechia:'c_chechia', paille:'c_paille', machmoum:'c_machmoum', darbouka:'c_darbouka', fouta:'c_fouta', lunettes:'c_lunettes', panier:'c_panier' };
const DE_COUFFIN = Object.fromEntries(Object.entries(COUFFIN).map(([t, k]) => [k, t]));
const TRESORS = { lanterne_cuivre:8, table_mosaique:10, tabouret_nacre:6, miroir_nabeul:9, jarre_guellala:7, mergoum:8, fauteuil_cuir:12, service_the:6, coffre_cuivre:10, lampe_sel:7, cage_doree:9 };
// 11/12 : les souvenirs de la boutique de Port El Kantaoui (Sousse), rangés avec les trésors
const SOUVENIRS = { maquette_bateau:8, phare_lampe:9, coffre_pirate:10, aquarium_mer:12, ancre_murale:6, hublot:7 }; Object.assign(TRESORS, SOUVENIRS);
const aMoi = k => DE_COUFFIN[k] ? ((S.panier || {})[DE_COUFFIN[k]] || 0) : ((S.tresors || {})[k] || 0);
const ajoute = (k, n) => { if(DE_COUFFIN[k]){ S.panier = S.panier || {}; S.panier[DE_COUFFIN[k]] = Math.max(0, (S.panier[DE_COUFFIN[k]] || 0) + n); } else { S.tresors = S.tresors || {}; S.tresors[k] = Math.max(0, (S.tresors[k] || 0) + n); } };
function boutique(kantaoui){ if(!etat()) return; const L = Object.keys(kantaoui ? SOUVENIRS : TRESORS).filter(k => KAT[k] && (kantaoui || !SOUVENIRS[k]));
  panel(`<h2>${kantaoui ? '🐚 La boutique de souvenirs' : '🏺 Le marchand de trésors'}</h2><p>Choisis un ${kantaoui ? 'souvenir' : 'trésor'} pour ta maison. Tu le paies avec tes pièces, puis tu le poses avec le catalogue 🛋️ › 🏺 Trésors du souk.</p>
    <div class="kgrid">${L.map(k => `<button class="kit" data-t="${k}" aria-label="${esc(KAT[k].n)}"><img src="${decoRoot}${k}.webp" alt="" loading="lazy"><span>${esc(KAT[k].n.replace(/^(le |la |les |l'|l’)/, ''))}</span><em class="kprix">${dt(prixV(TRESORS[k]))}</em>${aMoi(k) ? `<em class="kn">×${aMoi(k)}</em>` : ''}</button>`).join('')}</div>
    <p style="margin:4px 0">🪙 Mon porte-monnaie : <b>${dt(etat().argent)}</b></p><button class="pill ghost" data-close>Fermer</button>`);
  say(kantaoui ? 'Bienvenue à la boutique ! Choisis un souvenir de Port El Kantaoui.' : 'Bonjour ! Choisis un trésor pour ta maison.');
  $('panel').querySelector('.kgrid').onclick = ev => { const b = ev.target.closest('[data-t]'); if(!b) return; const k = b.dataset.t; sfx.tap();
    payer({ n:KAT[k].n, img:decoRoot + k + '.webp', t:kantaoui ? '🐚 À la boutique' : '' }, prixV(TRESORS[k]), () => { ajoute(k, 1); fx(640, 300, '✨'); toast(`Bravo ! ${KAT[k].n} est à toi. À la maison, ouvre le catalogue 🛋️ › 🏺 Trésors du souk.`, 4600); found(kantaoui ? 'souvenir' : 'tresor'); }); }; }
const bT = document.createElement('button'); bT.id = 'bTresor'; bT.className = 'pill'; bT.innerHTML = '🏺 Le marchand de trésors'; bT.hidden = true; document.body.appendChild(bT);
bT.onclick = () => { sfx.tap(); boutique(); };
const montreBT = () => { bT.hidden = !(place === 'souk' && !(window.HL && HL.visite)); };
// les étiquettes de prix au-dessus de ce qu'on peut acheter
function etiq(id){ const old = document.getElementById('etq-' + id), e = ents.get(id), it = S && S.items[id];
  const ok = e && it && place === 'souk' && it.p === 'souk' && !it.h && PRIX[typeOf(id)] && !(window.HL && HL.visite) && !e.el.classList.contains('hide');
  if(!ok){ if(old) old.remove(); return; }
  const t = old || Object.assign(document.createElement('i'), { id:'etq-' + id, className:'etiq' }); if(!old) e.el.parentNode.appendChild(t);
  t.textContent = dt(prixDe(typeOf(id))).replace(' DT', ' DT'); t.style.left = (e.el.offsetLeft + e.el.offsetWidth / 2) + 'px'; const ix = PLACES.souk.items.findIndex(x => x[0] === id); t.style.top = (e.el.offsetTop - 2 - (ix % 2) * 24) + 'px'; }
const _drawItem = drawItem; drawItem = function(id){ _drawItem(id); try{ etiq(id); }catch(e){} };
const etiquettes = () => { document.querySelectorAll('.etiq').forEach(x => x.remove()); if(place === 'souk' && S) Object.keys(S.items).forEach(id => etiq(id)); };
// le catalogue : deux onglets de plus, « Mon couffin » et « Trésors du souk »
CATS.push(['couffin', '🧺 Mon couffin'], ['souk', '🏺 Trésors du souk']); CATS.splice(CATS[0][0] === 'noel' ? 1 : 0, 0, ['nouveau', '✨ Nouveautés']);
const NOUVEAUX = ['bouee_deco', 'filet_peche', 'coquillages_bocal', 'poisson_bois', 'transat_raye', 'parasol_paille', 'coussins_marins', 'planche_surf', 'chateau_sable', 'lit_bateau', 'sapin_blanc', 'sapin_petit', 'cheminee_noel', 'traineau', 'pile_cadeaux', 'renne_peluche', 'pere_noel', 'casse_noisette', 'maison_pain_epices', 'sucres_orge', 'boule_neige', 'bougies_noel', 'chaussettes_noel', 'etoile_lumiere', 'luge', 'village_noel', 'lutin_peluche', 'canape_angle', 'lampe_arc', 'table_marbre', 'strelitzia', 'lit_mezzanine', 'neon_coeur', 'etagere_peluches', 'lampe_lune', 'coussin_etoile', 'frigo_retro', 'ilot_cuisine', 'maisonnette', 'potager', 'nichoir', 'lampions', 'banc_zellige', 'chaise_sidi', 'fontaine_murale', 'tapis_rose', 'tapis_bleu', 'tapis_vert', 'tapis_kairouan', 'tapis_oriental', 'tapis_noel', 'tapis_sapin', 'lit_baldaquin', 'canape_rose', 'fauteuil_rotin', 'pouf_poire', 'cheval_peluche', 'hamster', 'bureau_salma', 'commode_rose', 'table_chevet', 'lampe_nuage', 'miroir_pied', 'tableau_chevaux',
  'tapis_rond', 'miroir_soleil', 'cadres_photos', 'plante_suspendue', 'vitrine', 'micro_ondes', 'etagere_epices', 'table_ronde', 'gateau_fraises', 'bocal_bonbons', 'baignoire_pieds', 'meuble_vasque',
  'balancelle', 'bassin_poissons', 'rosier', 'banc_jardin', 'ping_pong'];
const _catalogue = catalogue;
catalogue = function(cat){ _catalogue(cat);
  if(catOn === 'nouveau'){ const g = $('panel').querySelector('.kgrid'); if(g) g.innerHTML = NOUVEAUX.filter(k => KAT[k]).map(k => `<button class="kit" data-t="${k}" aria-label="${esc(KAT[k].n)}"><img src="${decoRoot}${k}.webp" alt="" loading="lazy"><span>${esc(KAT[k].n.replace(/^(le |la |les |l'|l’)/, ''))}</span></button>`).join(''); return; }
  // 05/12 : l'onglet 🧶 Les tapis montre aussi les tapis d'avant (le tapis, le tapis rond, le kilim, le tapis route ; le mergoum reste au souk)
  if(catOn === 'tapis'){ const g = $('panel').querySelector('.kgrid'); if(g) g.insertAdjacentHTML('beforeend', ['tapis', 'tapis_rond', 'kilim', 'tapis_route'].filter(k => KAT[k]).map(k => `<button class="kit" data-t="${k}" aria-label="${esc(KAT[k].n)}"><img src="${decoRoot}${k}.webp" alt="" loading="lazy"><span>${esc(KAT[k].n.replace(/^(le |la |les |l'|l’)/, ''))}</span></button>`).join('')); return; }
  if(!['couffin', 'souk'].includes(catOn)) return; const g = $('panel').querySelector('.kgrid'); if(!g) return;
  let vus = 0;
  g.querySelectorAll('[data-t]').forEach(b => { const k = b.dataset.t, n = aMoi(k);
    if(catOn === 'couffin' && !n){ b.remove(); return; } vus++;
    b.insertAdjacentHTML('beforeend', n ? `<em class="kn">×${n}</em>` : `<em class="kprix">🔒 ${dt(prixV(TRESORS[k] || 0))}</em>`); if(!n) b.classList.add('verrou'); });
  if(!vus) g.outerHTML = `<p class="kvide">${catOn === 'couffin' ? 'Ton couffin est vide. Va au souk 🧺 et touche ce que tu veux acheter : les fruits, la poterie, la chéchia…' : ''}</p>`;
  else g.onclick = e => { const b = e.target.closest('[data-t]'); if(!b) return; const k = b.dataset.t;
    if(!aMoi(k)){ toast('Ce trésor s’achète au souk, chez le marchand de trésors 🏺'); return; }
    const uid = addDeco(k); if(!uid) return; ajoute(k, -1); closePanel(); save(); render(); select(uid); pulse(uid, 'pop'); sfx.star(); say(KAT[k].n); }; };
// jeter un objet acheté : il retourne dans le couffin (on ne perd pas ses dinars)
const _jette = jette; jette = function(uid){ const d = S.deco[uid], k = d && d.t; const achete = k && (DE_COUFFIN[k] || TRESORS[k]); _jette(uid); if(achete && !(window.HL && HL.visite)){ ajoute(k, 1); toast(`${KAT[k].n} retourne dans ${DE_COUFFIN[k] ? 'ton couffin 🧺' : 'tes trésors 🏺'}`); save(); } };

/* ---------- Noël : décorations du catalogue ---------- */
const NOEL_KAT = [['sapin_noel', 'le sapin de Noël', 'noel', 300, 'sol'], ['cadeau_r', 'le cadeau rouge', 'noel', 70, 'sol'], ['cadeau_b', 'le cadeau bleu', 'noel', 70, 'sol'],
  ['bonhomme_neige', 'le bonhomme de neige', 'noel', 190, 'sol'], ['couronne_noel', 'la couronne de Noël', 'noel', 110, 'mur'], ['guirlande_noel', 'la guirlande', 'noel', 70, 'mur']];
const ND = window.HOUMA_NOEL_DIMS || {};
NOEL_KAT.forEach(([id, n, cat, h, ou]) => { if(ND[id]){ DIMS[id] = ND[id]; KAT[id] = { id, n, cat, h, ou }; } });
if(noelSaison() && Object.keys(ND).length) CATS.unshift(['noel', '🎄 Noël']);
const BOULES = ['#e5484d', '#ffc93c', '#3aa0d8', '#d6338a', '#f08a24', '#fff', '#2e9e4f', '#9b5de5'];
const PLACE_B = [[.5, .22], [.38, .38], [.62, .4], [.3, .56], [.5, .52], [.7, .58], [.24, .72], [.42, .7], [.6, .74], [.78, .76]];
function boules(uid){ const d = S && S.deco && S.deco[uid], el = typeof decoEl === 'function' && decoEl(uid); if(!d || !el || d.t !== 'sapin_noel') return; el.querySelectorAll('.boule').forEach(b => b.remove());
  const n = +d.b || 0, T = FIXED['d:' + uid]; if(!T) return; for(let i = 0; i < n && i < PLACE_B.length; i++){ const b = document.createElement('i'); b.className = 'boule'; const [px, py] = PLACE_B[i];
    b.style.left = ((d.f ? 1 - px : px) * T.w - 9) + 'px'; b.style.top = (py * T.h - 9) + 'px'; b.style.background = BOULES[i % BOULES.length]; el.appendChild(b); } }
const _tapDeco = tapDeco;
tapDeco = function(uid){ const d = S.deco[uid];
  // le sapin : 1er toucher = le choisir (comme les autres meubles), ensuite chaque toucher accroche une boule
  if(d && d.t === 'sapin_noel' && sel === uid && !(window.HL && HL.visite)){ lastTap = { id:'', t:0 };
    d.b = ((+d.b || 0) + 1) % (PLACE_B.length + 1); boules(uid); tone(880 + (d.b % 5) * 110, .2, 'triangle', .1); if(d.b >= 5) found('sapin'); if(d.b === PLACE_B.length){ toast('Le sapin est magnifique ! 🎄✨'); sfx.star(); } save(); return; }
  if(d && d.t === 'sapin_noel' && sel !== uid) setTimeout(() => toast('Touche encore le sapin pour accrocher une boule 🎄'), 50);
  if(d && (d.t === 'cadeau_r' || d.t === 'cadeau_b') && !(window.HL && HL.visite)){
    if(!noelOuvert()){ const n = dodos(); toast(`🎁 Patience ! On ouvre les cadeaux le 25 décembre : encore ${n} dodo${n > 1 ? 's' : ''}. Tu peux l’offrir à un ami avec l’échange 🤝`, 4200); return _tapDeco(uid); }
    const choix = Object.keys(KAT).filter(k => ['enfants', 'chambre', 'jardin', 'salon'].includes(KAT[k].cat) && !NOEL_KAT.some(x => x[0] === k)), t = choix[Math.floor(Math.random() * choix.length)];
    const x = d.x, y = d.y; delete S.deco[uid]; const nu = addDeco(t, x, y, d.p, true); render(); if(nu) pulse(nu, 'pop'); if(!bruit('cadeau')) sfx.star();
    ['🎉', '✨', '🎊'].forEach((e2, i) => setTimeout(() => fx(x + i * 30 - 30, y - 120, e2), i * 160)); toast(`🎁 Surprise ! Tu as reçu ${KAT[t].n} !`, 3600); found('cadeau'); save(); return; }
  return _tapDeco(uid); };
const _drawFixed = drawFixed;
drawFixed = function(f){ _drawFixed(f); if(f && f.T && f.T.deco && f.T.t === 'sapin_noel') boules(f.id); };

/* ---------- le ciel, la neige, les guirlandes : posés par-dessus chaque lieu ---------- */
function phase(){ if(store.get('houma-ciel', 'vrai') === 'jour') return 'jour'; const hu = /[?&]heure=(\d+)/.exec(location.search), h = hu ? +hu[1] : new Date().getHours() + new Date().getMinutes() / 60;   // ?heure=21 pour essayer
  return h >= 20 || h < 6.5 ? 'nuit' : h >= 17.5 ? 'soir' : h < 8 ? 'matin' : 'jour'; }
function habille(){ const root = $('map') || stage; if(!root) return; root.querySelectorAll('.ciel,.etoiles,.neigeH,.guirl').forEach(e => e.remove());
  const dehors_ = !place || dehorsLieu(place), ph = phase();
  if(ph !== 'jour'){ const c = document.createElement('div'); c.className = 'ciel ' + ph; c.style.opacity = ph === 'nuit' ? (dehors_ ? .62 : .38) : ph === 'soir' ? .32 : .2; root.appendChild(c);
    if(ph === 'nuit' && dehors_){ const e = document.createElement('div'); e.className = 'etoiles'; e.innerHTML = Array.from({ length:40 }, (_, i) => `<i style="left:${(i * 137) % 1280}px;top:${(i * 53) % 300}px;animation-delay:${(i % 7) * .3}s"></i>`).join(''); root.appendChild(e); } }
  if(noelSaison()){ const g = document.createElement('div'); g.className = 'guirl'; const C = ['#ffd84a', '#ff5a5a', '#5ad1ff', '#7dff8a', '#ff9de0'];
    g.innerHTML = Array.from({ length:22 }, (_, i) => `<i style="--c:${C[i % 5]};--d:${(i % 6) * .27}s;--y:${6 + Math.round(Math.sin(i * .9) * 6 + 6)}px"></i>`).join(''); root.appendChild(g);
    if(dehors_ && !calm()){ const n = document.createElement('div'); n.className = 'neigeH'; n.innerHTML = Array.from({ length:46 }, (_, i) => { const sz = 5 + (i * 7) % 8; return `<i style="left:${(i * 97) % 1280}px;width:${sz}px;height:${sz}px;animation-duration:${7 + (i % 6)}s;animation-delay:-${(i * 1.3) % 9}s"></i>`; }).join(''); root.appendChild(n); } }
}
const _render = render; render = function(){ _render(); habille(); try{ etiquettes(); montreBT(); }catch(e){} if(S && S.deco) Object.keys(S.deco).forEach(u => { if(S.deco[u].t === 'sapin_noel' && S.deco[u].p === place) boules(u); }); };
const _go = go; go = function(pid){ _go(pid); if(pid === 'map') habille(); badgeMis(); montreBT(); };
setInterval(() => { if(document.hidden) return; const root = $('map') || stage, c = root && root.querySelector('.ciel'); const ph = phase(); if((c ? c.classList[1] : 'jour') !== ph) habille(); }, 60000);

/* ---------- les personnages qui bâillent le soir ---------- */
const _tapChar = tapChar;
tapChar = function(id){ if(phase() === 'nuit' && Math.random() < .5){ const c = S.chars[id]; pulse(id, 'hop'); tone(330, .5, 'sine', .08, 0, 200); fx(c.x, c.y - 230 * CH[id].k, '🥱'); say(pick(['Haaa… j’ai sommeil !', 'Il fait nuit… on va au lit ?', 'Je bâille, c’est l’heure de dormir !'])); found('sommeil'); bubble(id); return; } _tapChar(id); };

/* ---------- les animaux se promènent tout seuls ---------- */
let pas = 0;
setInterval(() => { if(!S || !place || document.hidden || D || $('veil').classList.contains('on')) return;
  const F = (PLACES[place].floors || [])[0]; if(!F) return;
  const ids = Object.keys(S.items).filter(id => { const it = S.items[id], T = IT(id); return T && T.pet && it.p === place && !it.h && !hidden(it); }); if(!ids.length) return;
  const id = ids[Math.floor(Math.random() * ids.length)], it = S.items[id], T = IT(id), e = ents.get(id); if(!e) return;
  const nx = Math.max(F[0] + 30, Math.min(F[1] - 30, it.x + (Math.random() < .5 ? -1 : 1) * (40 + Math.random() * 90)));
  const fly = T.fly; e.el.style.transition = 'left 2.6s linear, top 2.6s ease-in-out'; it.x = Math.round(nx); if(fly) it.y = Math.max(150, Math.min(H - 60, it.y + Math.random() * 60 - 30));
  const sp = e.el.querySelector('.spr'); if(sp) sp.style.transform = nx < parseFloat(e.el.style.left) + T.z / 2 ? 'scaleX(-1)' : '';
  drawItem(id); setTimeout(() => { if(e.el) e.el.style.transition = ''; }, 2700); if(++pas >= 6) found('promenade'); }, 4500);

/* ---------- les missions : chaque action qui fait une découverte compte, même déjà trouvée ---------- */
const _found = found; found = function(id){ try{ missionFaite(id); enigme(id); defi(id); }catch(e){ console.warn(e); } return _found(id); };

/* ---------- le souk : toucher un objet d'un étal = l'acheter ---------- */
const _tapItem = tapItem; tapItem = function(id){ if(place === 'souk' && !(window.HL && HL.visite) && PRIX[typeOf(id)] && !S.items[id].h){ pulse(id, 'hop'); if(paie(id)) return; } return _tapItem(id); };

/* ---------- presque en direct ---------- */
const _pousseTard = poussePlusTard;
poussePlusTard = function(){ const regarde = window.HL && (HL.enLigne || []).some(x => x.chez === player); if(!regarde) return _pousseTard(); clearTimeout(pousseT); pousseT = setTimeout(pousse, 700); nuage('…'); };
if(typeof suitAmi === 'function'){
  suitAmi = async function(){ if(!HL.visite || D || $('veil').classList.contains('on')) return; const nom = HL.visite.nom;
    const r = await Famille.load('houma', nom), d = r && r['houma:' + nom];
    if(!HL.visite || HL.visite.nom !== nom || !d || (d.t || 0) <= HL.visite.t || D) return;
    const avant = S, lourd = k => JSON.stringify(avant[k] || {}) !== JSON.stringify(d[k] || {});
    HL.visite.t = d.t || 0; S = fill(d); if(!place) return;
    if(['deco', 'mur', 'peint', 'fx'].some(lourd)) { render(); return; }   // un meuble ajouté ou un mur repeint : on redessine tout
    CHARS.forEach(C => { const e = ents.get(C.id); if(e){ e.el.style.transition = 'left .9s ease-in-out, top .9s ease-in-out'; drawChar(C.id); setTimeout(() => { e.el.style.transition = ''; }, 950); } });
    Object.keys(S.items).forEach(id => { if(ents.get(id)) drawItem(id); }); bar(); };
  const _visite = visite; visite = async function(nom, lieu){ await _visite(nom, lieu); if(HL.visite){ clearInterval(rafraichit); rafraichit = setInterval(suitAmi, 1500); } };
}
// Qui me regarde ? une petite bulle chez celui qui reçoit
setInterval(() => { if(!window.HL || !player) return; const v = (HL.enLigne || []).filter(x => x.chez === player).map(x => x.nom); const s = v.join(','); if(s && s !== habille._vus) toast(`👀 ${v.join(' et ')} ${v.length > 1 ? 'regardent' : 'regarde'} ta maison en direct !`); habille._vus = s; }, 3000);

/* ---------- réglage : le jour et la nuit ---------- */
const _menu = $('bMenu').onclick;
$('bMenu').addEventListener('click', () => setTimeout(() => { const p = $('panel'); if(!p || p.querySelector('#cielReg')) return;
  const b = document.createElement('button'); b.className = 'pill ghost'; b.id = 'cielReg'; const maj = () => { b.textContent = store.get('houma-ciel', 'vrai') === 'jour' ? '☀️ Toujours le jour (toucher : la vraie heure)' : '🌙 Le jour et la nuit : la vraie heure (toucher : toujours le jour)'; };
  maj(); b.onclick = () => { store.set('houma-ciel', store.get('houma-ciel', 'vrai') === 'jour' ? 'vrai' : 'jour'); maj(); habille(); }; const last = p.querySelector('[data-close]'); if(last) last.before(b); else p.appendChild(b); }, 30));

/* ---------- au démarrage ---------- */
const prete = setInterval(() => { if(!S || !player) return; clearInterval(prete); etat(); badgeMis(); if(place) render(); else habille(); }, 300);
let dernier = null; setInterval(() => { if(player !== dernier){ dernier = player; if(S){ etat(); badgeMis(); } } }, 800);
window.__houmaPlus = { etat, missionFaite, paie, prixDe, phase, habille, noelSaison, boules, vendre, payer, prixV, boutique, dt };
})();
