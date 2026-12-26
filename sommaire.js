/* Le sommaire des cours (10/12, demande du papa) : pour chaque enfant, chaque cours avec sa logique en deux phrases,
   et où en est l'enfant : pas commencé, commencé (x / y) ou terminé, d'après les sauvegardes (api/famille.php, action « summary »,
   mot de passe parent comme la Progression). Une ligne par cours dans COURS ; « etat(d, P) » rend [fait, total, détail]. */
'use strict';

/* ---------- les aides pour compter ---------- */
const nbEt = (d, n) => [Object.keys((d && d.stars) || {}).filter(k => d.stars[k] > 0).length, n];          // étapes avec au moins une étoile
const nbNiv = (d, n) => [Object.values((d && d.niv) || {}).filter(x => x && x.e).length, n];               // niveaux réussis
const somme = o => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0);
// une série de leçons rangées sous plusieurs clés (salma-pip1…10) : une leçon est finie quand elle a « nb » étapes réussies
const serie = (pref, n, nb) => (P, qui) => { let f = 0, c = 0; for(let i = 1; i <= n; i++){ const d = P(qui, pref + i); if(d){ c++; if(nbEt(d, nb)[0] >= nb) f++; } } return c ? [f, n, c + ' leçon' + (c > 1 ? 's' : '') + ' ouverte' + (c > 1 ? 's' : '')] : null; };
// les cours « vidéo + exercices » (Maths 5e, triangles, angles) : fini quand les 3 séries ont des étoiles
const serieEx = (pref, n) => (P, qui) => { let f = 0, c = 0; for(let i = 1; i <= n; i++){ const d = P(qui, pref + i); if(d){ c++; const e = d.etoiles || {}; if(['entrainement', 'vie', 'defi'].every(k => e[k] > 0)) f++; } } return c ? [f, n, c + ' leçon' + (c > 1 ? 's' : '') + ' ouverte' + (c > 1 ? 's' : '')] : null; };
const un = (cle, f) => (P, qui) => { const d = P(qui, cle); return d ? f(d) : null; };

/* ---------- le catalogue : [enfant, matière, emoji, titre, adresse, logique, etat] ---------- */
const COURS = [
  // ===== Essil =====
  ['Essil', 'Maths', '🫓', 'Kesra : les fractions', 'essil/kesra.html', 'Sa fiche « Les fractions » de 5e en 6 parties : le cours lu, un atelier à manipuler, puis les exercices de la fiche en 3 niveaux (★, ★★, ★★★), contrôlés. Ensuite le défi du four et la mini-évaluation sur 20.', un('essil-kesra', d => [Object.values(d.niv || {}).filter(e => e > 0).length, 18, (d.eval && d.eval.best ? 'évaluation ' + d.eval.best + '/20' : 'évaluation pas encore faite')])],
  ['Essil', 'Maths', '📐', 'Maths 5e (10 cours)', 'essil/maths-5e.html', 'Chaque cours : une vidéo au tableau, un mémo, des flash cards, puis 3 séries d\'exercices (entraînement, dans la vie, défi) corrigés pas à pas. Un cours est fini quand les 3 séries ont des étoiles.', serieEx('essil-m5-', 10)],
  ['Essil', 'Maths', '🧭', 'Birkar : la géométrie au compas', 'essil/birkar.html', 'Médiatrice, médiane, hauteur et bissectrice : un dessin animé, puis 24 constructions au compas seul en 6 lieux de Tunisie, avec une question de mot-clé après chacune. Le détective (10 triangles) et un mémo à imprimer.', un('essil-birkar', d => { const [f, t] = nbNiv(d, 24); return [f, t, (d.film ? 'dessin animé vu' : 'dessin animé pas encore vu') + (d.det ? ', détective ' + d.det + ' / 10' : '')]; })],
  ['Essil', 'Maths', '🧭', 'Les triangles au compas', 'essil/triangles.html', 'D\'après sa fiche et sa Série 4 : dessin animé, cours au tableau, l\'atelier du compas, mémo, flash cards et 3 séries d\'exercices.', serieEx('essil-tri', 3)],
  ['Essil', 'Maths', '📐', 'Les angles (5e)', 'essil/angles.html', 'Adjacents, complémentaires, opposés, alternes-internes, correspondants : dessin animé, tableau, atelier où l\'on fait tourner les droites, exercices.', serieEx('essil-ang', 3)],
  ['Essil', 'Histoire', '🕌', 'L\'empire abbasside', 'essil/abbassides.html', 'Son chapitre 3 : une carte mentale, le cours en 6 parties (images, « Le savais-tu ? », activités, quiz contrôlé), la carte, la frise, le plan de la mosquée et le grand quiz de 15 questions.', un('essil-abb', d => [Object.values(d.p || {}).filter(x => x && x.e).length, 6, 'grand quiz : ' + ((d.quiz && d.quiz.best) || 0) + '/15'])],
  ['Essil', 'Français', '📚', 'Français 5e (6 cours)', 'essil/francais-5e.html', 'Avec Plume la huppe : un dessin animé où Essil est l\'héroïne, puis 7 étapes (3 niveaux d\'exercices, les pièges, les phrases dans l\'ordre, le texte à trous, le bilan).', serie('essil-fr', 6, 7)],
  ['Essil', 'Anglais', '🇬🇧', 'English B2 (10 leçons)', 'essil/english-b2.html', 'Avec Miss Yasmine : un dessin animé en Tunisie, puis 8 étapes (grammaire, conjugaison, compréhension, vocabulaire, phrases, oral, chasse aux erreurs, bilan).', serie('essil-en', 10, 8)],
  ['Essil', 'Allemand', '🚆', 'Deutsch Express', 'essil/deutsch-express.html', 'D\'après son cours du 9 octobre : 14 unités d\'épreuves, de l\'XP et des grades.', un('essil-deutsch', d => [new Set(Object.keys(d.best || {}).map(k => k.split(':')[0])).size, 14, (d.xp || 0) + ' XP'])],
  ['Essil', 'Allemand', '🚆', 'Deutsch Express 2', 'essil/deutsch-express-2.html', 'La suite avec Frau Eule : l\'heure, l\'accusatif, les verbes forts et de modalité, wo + datif, le parfait, les courses, la ville. 8 étapes contrôlées.', un('essil-deutsch2', d => nbEt(d, 8))],
  ['Essil', 'Latin', '🏛️', 'Via Romana', 'essil/via-romana.html', '10 étapes : vocabulaire, grammaire, civilisation.', un('essil-latin', d => [new Set(Object.keys(d.best || {}).map(k => k.split(':')[0])).size, 10, (d.xp || 0) + ' XP'])],
  ['Essil', 'Latin', '🏛️', 'Via Romana II', 'essil/via-romana-2.html', 'Avec Noctua : 4 conjugaisons, 3e déclinaison, les cas, imparfait et parfait, adjectifs, version, l\'Afrique romaine, étymologie. 8 étapes.', un('essil-latin2', d => nbEt(d, 8))],
  // ===== Salma =====
  ['Salma', 'Français', '😴', 'Noum : le verbe en pyjama', 'salma/noum.html', 'Ses leçons C57 et G5 : la leçon racontée en 7 parties, puis 5 niveaux (l\'infinitif, radical et terminaison, le verbe conjugué, le groupe sujet, le grand défi). Aide à la 1re erreur, correction à la 2e, la question revient.', un('salma-noum', d => { const [f, t] = nbNiv(d, 5); return [f, t, d.lecon ? 'leçon vue' : 'leçon pas encore vue']; })],
  ['Salma', 'Français', '📒', 'Salma & Filou (5 leçons)', 'salma/francais-filou.html', 'Le français de CE2 avec Filou le fennec : un dessin animé, puis 8 étapes (observer, compléter, transformer, dictée, phrases, lecture à voix haute, pièges, bilan).', serie('salma-fr', 5, 8)],
  ['Salma', 'Français', '✍️', 'L\'Atelier des Verbes', 'salma/atelier-des-verbes.html', 'Ses fiches C58 et C59 : les groupes du verbe et le présent, en 8 étapes.', un('salma-verbes', d => nbEt(d, 8))],
  ['Salma', 'Français', '🧩', 'La Fabrique des Phrases', 'salma/fabrique-des-phrases.html', 'La phrase, l\'ordre des mots, la nature des mots, le pluriel, le féminin, a/à, et/est. 8 étapes.', un('salma-phrases', d => nbEt(d, 8))],
  ['Salma', 'Français', '🧩', 'La Fabrique des Phrases 2', 'salma/fabrique-des-phrases-2.html', 'Le verbe, le sujet, l\'accord, la négation, la ponctuation, les temps, on/ont, son/sont, ou/où. 8 étapes.', un('salma-phrases2', d => nbEt(d, 8))],
  ['Salma', 'Français', '⏳', 'La Machine du Futur', 'salma/machine-du-futur.html', 'Le futur simple : un dessin animé, puis 8 étapes contrôlées.', un('salma-futur', d => nbEt(d, 8))],
  ['Salma', 'Maths', '🐪', 'Mia : + 100 ou − 100', 'salma/mia.html', 'Sa leçon CM 3 : la leçon racontée (plaques, tableau, la flèche « +1c »), puis 4 niveaux (+ 100, + et −, les bonds de 100, jusqu\'à 9 999). Contrôlé comme Noum.', un('salma-mia', d => { const [f, t] = nbNiv(d, 4); return [f, t, d.lecon ? 'leçon vue' : 'leçon pas encore vue']; })],
  ['Salma', 'Maths', '🧊', 'Cube : le schéma en barres', 'salma/cube.html', 'Sa leçon P3 : le tout ou une partie ? La leçon racontée, puis 4 niveaux de problèmes en 4 étapes (que cherche-t-on, le schéma, l\'opération, le calcul).', un('salma-cube', d => { const [f, t] = nbNiv(d, 4); return [f, t, d.lecon ? 'leçon vue' : 'leçon pas encore vue']; })],
  ['Salma', 'Maths', '✖️', 'Les Tables du Souk', 'salma/tables-du-souk.html', 'La multiplication : un dessin animé au souk, puis 8 étapes (rangées, tables de 2, 3, 4, 5, 10, multiplier pour diviser).', un('salma-tables', d => nbEt(d, 8))],
  ['Salma', 'Maths', '✌️', 'Les Doubles d\'Ollie', 'salma/les-doubles.html', 'Les doubles, les moitiés, la division : un dessin animé, puis 8 étapes contrôlées.', un('salma-doubles', d => nbEt(d, 8))],
  ['Salma', 'Maths', '🥧', 'La Pâtisserie d\'Ollie', 'salma/patisserie-d-ollie.html', 'Les fractions et la soustraction avec la tarte d\'Ollie. 8 étapes.', un('salma-patisserie', d => nbEt(d, 8))],
  ['Salma', 'Maths', '🪙', 'Le Marché d\'Ollie', 'salma/marche-d-ollie.html', 'La monnaie (fiches MES 1 et MES 2) dans un marché en 3D. 8 étapes.', un('salma-monnaie', d => nbEt(d, 8))],
  ['Salma', 'Maths', '🔷', 'L\'Atelier des Formes', 'salma/atelier-des-formes.html', 'Les polygones (GEOM 6) avec équerre, règle et ardoise à figures. 7 étapes.', un('salma-geometrie', d => nbEt(d, 7))],
  ['Salma', 'Maths', '🪞', 'Le Miroir Magique', 'salma/miroir-magique.html', 'La symétrie : plier, l\'axe, colorier le reflet, point par point. 7 étapes.', un('salma-symetrie', d => nbEt(d, 7))],
  ['Salma', 'Maths', '🌻', 'Le Jardin des Nombres', 'salma/jardin-des-nombres.html', 'La soustraction avec retenue, méthode de sa maîtresse. 8 étapes.', un('salma-maths', d => [Object.keys(d.stars || {}).filter(k => d.stars[k] > 0).length, 8])],
  ['Salma', 'Maths', '🕓', 'Je lis les nombres et l\'heure', 'salma/nombres-et-heure.html', 'Taper un nombre et l\'entendre expliqué, régler l\'horloge, puis des défis (pas de fin : on compte les défis réussis).', (P, qui) => { const d = P(qui, 'nombres-heure', 'nombres-heure:' + qui); return d ? [0, 0, (d.nb || 0) + ' défis nombres · ' + (d.h || 0) + ' défis heure'] : null; }],
  ['Salma', 'Anglais', '🕊️', 'Salma & Pip (10 leçons)', 'salma/english-pip.html', 'L\'anglais depuis zéro (A1) avec Pip la cigogne : un dessin animé, puis 8 étapes (écouter, répéter au micro, lire, la règle, écrire, phrases, dialogue, bilan).', serie('salma-pip', 10, 8)],
  ['Salma', 'Anglais', '👋', 'My First English (5 cours)', 'salma/first-english-1.html', 'Hello, les couleurs, les nombres, les animaux, la famille : dessin animé, écouter, répéter, lire, épeler. 6 étapes chacun.', serie('salma-en', 5, 6)],
  ['Salma', 'Anglais', '🏠', 'Ollie\'s House', 'salma/ollies-house.html', 'La maison en anglais : pièces, meubles, in/on/under, there is/are. 8 étapes.', un('salma-house', d => nbEt(d, 8))],
  ['Salma', 'Anglais', '⛅', 'Weather Station', 'salma/weather-station.html', 'La météo et les saisons : 5 activités (Learn, Listen, Memory, Dress up, On air).', un('salma-meteo', d => nbEt(d, 5))],
  ['Salma', 'Anglais', '🦉', 'English Garden', 'salma/english-garden.html', '8 thèmes (Hello, animaux, couleurs, nombres, fruits, famille, jours, mois) avec Ollie le hibou.', (P, qui) => { const d = P(qui, 'salma-english', 'salma-stars'); return d ? [Object.values(d).filter(v => +v > 0).length, 8] : null; }],
  ['Salma', 'Arabe', '🦌', 'Salma & Ghazala (10 épisodes)', 'salma/arabe-ghazala.html', 'L\'arabe lettre par lettre avec Ghazala : un dessin animé, puis 8 étapes (la lettre, les voyelles, les formes, les mots, lire, répéter, retenir, bilan).', serie('salma-ar', 10, 8)],
  ['Salma', 'Arabe', '✍️', 'L\'Ardoise arabe', 'salma/ardoise-arabe.html', 'Écrire les 28 lettres dans leurs formes (environ 100 tracés) : regarder, repasser, écrire seule.', un('salma-arabe', d => [Object.keys(d.stars || {}).length, 100])],
  ['Salma', 'Le cheval', '🐴', 'Le Grand Galop', 'salma/le-grand-galop.html', 'Le quiz de son exposé « Le cheval » : 6 Galops et le Grand Prix.', un('salma-cheval', d => [Object.keys(d.stars || {}).filter(k => k !== 'grandprix' && d.stars[k] > 0).length, 6])],
  // ===== Amine =====
  ['Amine', 'Lire et écrire', '📖', 'Je lis !', 'amine/je-lis.html', 'Les voyelles, les sons qui chantent, les syllabes, les premiers mots, tout lu par Lulu. 4 étapes de 6 questions.', un('amine-lecture', d => nbEt(d, 4))],
  ['Amine', 'Lire et écrire', '✏️', 'L\'Ardoise magique', 'amine/ardoise-magique.html', 'Écrire les lettres (attaché, majuscules, script) et son prénom : regarder, repasser, écrire seul.', un('amine-ecriture', d => [Object.keys(d.stars || {}).length, 81, somme(d.stars) + ' étoiles'])],
  ['Amine', 'Nombres', '👽', 'La Planète des Nombres', 'amine/planete-des-nombres.html', 'Compter, trouver le nombre entendu, avant/après, plus grand/plus petit, donner des étoiles (5 jeux).', un('amine-nombres', d => [Object.values(d.stars || {}).filter(v => +v > 0).length, 5, 'jusqu\'à ' + (d.max || 50)])],
  ['Amine', 'Nombres', '🧺', 'L\'Épicerie de Lulu', 'amine/epicerie-de-lulu.html', 'Compter, remplir le panier, lire le mot et l\'étiquette, le plus/le moins, les courses (6 ateliers).', un('amine-epicerie', d => [Object.values(d.stars || {}).filter(v => +v > 0).length, 6])],
  ['Amine', 'Nombres', '⭐', 'Les dessins animés de Lumi', 'amine/lumi.html', 'Deux dessins animés, puis compter une étoile à la fois, les paquets de 10, les caisses de 100, le train des syllabes (5 jeux).', un('amine-lumi', d => [Object.values(d.et || {}).filter(v => +v > 0).length, 5, somme(d.vus) + ' films regardés'])],
  ['Amine', 'Anglais', '🐫', 'Amine & Kiko (20 leçons)', 'amine/english-kiko.html', 'L\'anglais tout à l\'oral avec Kiko le chameau : un dessin animé, puis 6 étapes (écouter, répéter, oui/non, Kiko says, phrases, la fête).', serie('amine-kiko', 20, 6)],
  ['Amine', 'Histoires', '🪁', 'Le grand cerf-volant', 'amine/cerf-volant.html', 'Une histoire en dessin animé avec toute la famille, 4 questions, puis « Mon cerf-volant ».', un('amine-cerfvolant', d => [(d.vus ? 1 : 0) + Object.values(d.q || {}).filter(Boolean).length + (d.et ? 1 : 0), 6, (d.vus || 0) + ' fois regardé'])],
  ['Amine', 'Histoires', '🦌', 'Le Noël de Flocon', 'amine/flocon.html', 'Le dessin animé du petit renne, 4 questions, puis le sapin, les cadeaux du traîneau et le mémo.', un('amine-flocon', d => [(d.vus ? 1 : 0) + (d.sapin ? 1 : 0) + ((d.et || {}).cadeaux ? 1 : 0) + (d.memo ? 1 : 0), 4, (d.vus || 0) + ' fois regardé'])],
  ['Amine', 'Derja', '🇹🇳', 'Nahki Tounsi', 'amine/nahki-tounsi.html', '56 mots de derja en 7 thèmes, avec la voix de papa.', (P, qui) => { const d = P(qui, 'amine-tounsi', 'amine-tounsi-etoiles'); return d != null ? [0, 0, (+d || 0) + ' étoiles'] : null; }],
];
// Salma voit aussi Flocon (avec ses questions de calcul)
COURS.push(['Salma', 'Histoires', '🦌', 'Le Noël de Flocon', 'amine/flocon.html?qui=salma', 'Le dessin animé du petit renne, avec des questions de calcul pour Salma.', un('salma-flocon', d => [(d.vus ? 1 : 0) + Object.values(d.q || {}).filter(Boolean).length, 5, (d.vus || 0) + ' fois regardé'])]);

/* ---------- la page ---------- */
const API = 'api/famille.php', $ = s => document.querySelector(s);
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
let pass = null; try{ pass = sessionStorage.getItem('famille-pass') || localStorage.getItem('nahki-pass'); }catch(e){}
async function post(f){ const fd = new FormData(); Object.entries(f).forEach(([k, v]) => fd.append(k, v)); const r = await fetch(API, { method:'POST', body:fd }); let j = {}; try{ j = await r.json(); }catch(e){} if(!r.ok){ const e = new Error(j.error || 'Erreur du serveur (' + r.status + ')'); e.status = r.status; throw e; } return j; }
function ago(iso){ if(!iso) return ''; const s = (Date.now() - Date.parse(iso)) / 1000; if(s < 3600) return 'il y a ' + Math.max(1, Math.round(s / 60)) + ' min'; if(s < 86400) return 'il y a ' + Math.round(s / 3600) + ' h'; const d = Math.round(s / 86400); return d === 1 ? 'hier' : 'il y a ' + d + ' jours'; }

async function start(){
  if(pass){ try{ return montre(await post({ action:'summary', pass })); }catch(e){ if(e.status !== 403 && e.status !== 409){ $('#msg').textContent = e.message; } pass = null; } }
  $('#login').hidden = false;
  $('#f').onsubmit = async e => { e.preventDefault(); const p = $('#p1').value; $('#msg').textContent = '…';
    try{ const S = await post({ action:'summary', pass:p }); pass = p; try{ sessionStorage.setItem('famille-pass', p); }catch(e){} $('#login').hidden = true; montre(S); }
    catch(err){ $('#msg').textContent = err.status === 403 ? 'Ce n\'est pas le bon mot de passe.' : err.message; } };
}
let S = null, enfant = 'Essil';
function montre(s){ S = s; $('#login').hidden = true; $('#board').hidden = false; dessine(); }
function lis(qui, course, cle){ const p = S.progress.find(x => x.player.toLowerCase() === qui.toLowerCase() && x.course === course); if(!p || !p.data) return null; const d = p.data[cle || course]; if(d == null) return null; if(typeof d === 'object') Object.defineProperty(d, '_maj', { value:p.updated, enumerable:false, configurable:true }); return d; }
function dessine(){
  $('#onglets').innerHTML = ['Essil', 'Salma', 'Amine'].map(n => `<button class="${n === enfant ? 'on' : ''}" data-n="${n}"><img src="jeux/avatars/${n.toLowerCase()}.webp" alt="">${n}</button>`).join('');
  $('#onglets').querySelectorAll('button').forEach(b => b.onclick = () => { enfant = b.dataset.n; dessine(); });
  const L = COURS.filter(c => c[0] === enfant).map(c => { let e = null; try{ e = c[6](lis, enfant); }catch(err){ e = null; } return { c, e }; });
  const stat = ({ e }) => !e ? 'pas' : e[1] && e[0] >= e[1] ? 'fini' : 'en';
  const n = { fini:0, en:0, pas:0 }; L.forEach(x => n[stat(x)]++);
  const mats = [...new Set(L.map(x => x.c[1]))];
  $('#contenu').innerHTML = `<div class="bilan"><span class="b fini">✔ ${n.fini} terminé${n.fini > 1 ? 's' : ''}</span><span class="b en">⏳ ${n.en} commencé${n.en > 1 ? 's' : ''}</span><span class="b pas">○ ${n.pas} pas commencé${n.pas > 1 ? 's' : ''}</span></div>` +
    mats.map(m => `<section class="mat"><h2>${esc(m)}</h2>${L.filter(x => x.c[1] === m).map(x => { const [, , ic, titre, url, logique] = x.c, e = x.e, s = stat(x);
      const pct = e && e[1] ? Math.min(100, Math.round(e[0] / e[1] * 100)) : 0;
      const etat = s === 'pas' ? 'Pas encore commencé' : s === 'fini' ? 'Terminé entièrement ✔' : e[1] ? `Commencé : ${e[0]} / ${e[1]}` : 'Commencé';
      return `<article class="cours ${s}"><div class="tete"><span class="ic">${ic}</span><a href="${url}" target="_blank" rel="noopener">${esc(titre)}</a><span class="etat">${etat}</span></div>
        <p class="logique">${esc(logique)}</p>${e && e[1] ? `<div class="barre"><i style="width:${pct}%"></i></div>` : ''}${e && e[2] ? `<p class="det">${esc(e[2])}</p>` : ''}</article>`; }).join('')}</section>`).join('') +
    `<p class="note">« Terminé » = toutes les étapes ou tous les niveaux réussis au moins une fois. Le détail (étoiles, erreurs à revoir) est dans la <a href="progression.html">Progression</a>.</p>`;
}
start();
window.__sommaire = { COURS, get S(){ return S; }, dessine };
