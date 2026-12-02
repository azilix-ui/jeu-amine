/* Cube : la leçon racontée et le jeu (voir cube.html et regles.js). */
import { NIVEAUX, serie, schemaBon, erreurSchema, chercheBon, opBonne, resultatBon, etoiles } from './regles.js';
const $ = id => document.getElementById(id);
const pause = ms => new Promise(r => setTimeout(r, ms));
const TUILES = ['bleu', 'jaune', 'rouge', 'turquoise', 'vert', 'violet', 'mosaique', 'sable'].map(c => `../jeux/kassar/img/z-${c}.webp`);
const cube = (i = Math.floor(Math.random() * 8), cl = '') => `<span class="cube ${cl}" style="background-image:url(${TUILES[i % 8]})"></span>`;

/* ---------- la sauvegarde (clé « salma-cube », comme les autres cours de Salma) ---------- */
const CLE = 'salma-cube';
let joueur = (window.Famille && Famille.player && Famille.player()) || 'Salma';
let sv = { t:0, niv:{}, tickets:0, lecon:false, cubes:0 };
try{ sv = Object.assign(sv, JSON.parse(localStorage.getItem(CLE) || '{}')); }catch(e){}
const norme = () => { const n = {}; Object.entries(sv.niv || {}).forEach(([k, v]) => { if(v && v.e) n[k] = v; }); sv.niv = n; };   // le serveur peut rendre une liste
norme();
function sauve(){ sv.t = Date.now(); try{ localStorage.setItem(CLE, JSON.stringify(sv)); }catch(e){} $('tickets').textContent = '🎟️ ' + (sv.tickets || 0); }
if(window.Famille && Famille.track){ try{ Famille.track(CLE, joueur, [CLE]);
  Famille.load(CLE, joueur).then(r => { const d = r && r[CLE]; if(d && (d.t || 0) > (sv.t || 0)){ sv = Object.assign(sv, d); norme(); try{ localStorage.setItem(CLE, JSON.stringify(sv)); }catch(e){} $('tickets').textContent = '🎟️ ' + (sv.tickets || 0); if(!$('z-jeu').hidden && !P) menu(); } }).catch(() => {}); }catch(e){} }
$('tickets').textContent = '🎟️ ' + (sv.tickets || 0);

/* ---------- la voix (la couche commune du site l'envoie à ElevenLabs : Céline) ---------- */
let voixOn = true, jeton = 0;
function tais(){ jeton++; try{ speechSynthesis.cancel(); }catch(e){} }
function dis(t){ if(!voixOn) return Promise.resolve(); return new Promise(res => { try{ const u = new SpeechSynthesisUtterance(t.replace(/−/g, ' moins ').replace(/\+/g, ' plus ').replace(/=/g, ' égale ')); u.lang = 'fr-FR'; u.rate = .95;
  let f = false; const fin = () => { if(!f){ f = true; res(); } }; u.onend = fin; u.onerror = fin; setTimeout(fin, 2500 + t.length * 95); speechSynthesis.speak(u); }catch(e){ res(); } }); }
$('voix').onclick = () => { voixOn = !voixOn; $('voix').textContent = voixOn ? '🔊 Voix' : '🔇 Voix'; $('voix').setAttribute('aria-pressed', String(voixOn)); if(!voixOn) tais(); };
async function raconte(etapes){   // dit les étapes l'une après l'autre en les allumant (data-e) et en jouant leurs effets
  tais(); const moi = jeton;
  for(let i = 0; i < etapes.length; i++){ if(moi !== jeton) return;
    document.querySelectorAll('#diapo [data-e]').forEach(e => e.classList.toggle('lit', +e.dataset.e === i));
    const e = etapes[i]; if(e.avant) e.avant(); await dis(e.dit); if(moi !== jeton) return; if(e.apres) e.apres(); await pause(400); }
  document.querySelectorAll('#diapo [data-e]').forEach(e => e.classList.remove('lit'));
}
function toast(t){ const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2400); }
let ac = null; function son(ok){ try{ ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const t = ac.currentTime, g = ac.createGain(); g.connect(ac.destination);
  (ok ? [660, 880, 1320] : [300, 220]).forEach((f, i) => { const o = ac.createOscillator(); o.type = ok ? 'triangle' : 'sine'; o.frequency.value = f; o.connect(g); o.start(t + i * .09); o.stop(t + i * .09 + .14); });
  g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .5); }catch(e){} }

/* ---------- le schéma en barres (dessin) ---------- */
function schema(h1, h2, bas, opt = {}){   // h1, h2, bas : nombres ou '?' ; opt.prop : largeurs proportionnelles ; opt.etiq ; opt.id
  const v = x => typeof x === 'number' ? x : 0, w1 = opt.prop && v(h1) && v(h2) ? v(h1) : opt.prop && v(bas) && v(h1) ? v(h1) : 1,
    w2 = opt.prop && v(h1) && v(h2) ? v(h2) : opt.prop && v(bas) && v(h1) ? v(bas) - v(h1) : 1, et = opt.etiq || ['', '', ''];
  const b = (x, cl, w, e) => `<div class="barre ${cl}${x === '?' ? ' q' : ''}" style="flex:${w} 1 0">${e ? `<small>${e}</small>` : ''}${x}</div>`;
  return `<div class="schema" ${opt.id ? `id="${opt.id}"` : ''}><div class="ligne">${b(h1, 'apparait', w1, et[0])}${b(h2, 'apparait', w2, et[1])}</div><div class="ligne">${b(bas, 'tout apparait', 1, et[2])}</div></div>`;
}

/* ---------- la leçon (d'après la fiche P3 de la classe de Salma) ---------- */
const DIAPOS = [
  { titre:'Des cubes aux barres', html:() => `<div class="enonce etape" data-e="0">Salma a 7 cubes. Amine a 5 cubes. Combien de cubes ont-ils ensemble ?</div>
      <div class="etape" data-e="1" style="margin-top:10px"><div class="rangee"><span class="nom">Salma</span>${Array.from({ length:7 }, (_, i) => cube(0)).join('')}</div>
      <div class="rangee" style="margin-top:4px"><span class="nom">Amine</span>${Array.from({ length:5 }, () => cube(3)).join('')}</div></div>
      <p class="fleche etape" data-e="2">Avec des petits nombres, on peut aligner les cubes, comme des <b>réglettes</b>, et les compter : 7 + 5 = 12.</p>
      <p class="fleche etape" data-e="3">Mais avec <b>24</b> et <b>31</b>, il faudrait dessiner 55 cubes ! Quand les nombres deviennent trop grands, on remplace les réglettes par des <b>barres blanches</b> et on écrit les nombres dedans. C'est le <b>schéma en barres</b>.</p>
      <div id="sch0"></div>`,
    etapes:[{ dit:'Salma a 7 cubes. Amine a 5 cubes. Combien de cubes ont-ils ensemble ?' }, { dit:'On peut aligner les cubes, comme des réglettes : les 7 cubes de Salma, et les 5 cubes d\'Amine.' },
      { dit:'Avec des petits nombres, on compte les cubes : 7 plus 5, ça fait 12.' },
      { dit:'Mais avec 24 et 31, il faudrait dessiner 55 cubes ! Quand les nombres deviennent trop grands, on remplace les réglettes par des barres blanches, et on écrit les nombres dedans. C\'est le schéma en barres.', apres:() => { $('sch0').innerHTML = schema(24, 31, '?', { prop:true }); } }] },
  { titre:'Je cherche le tout', html:() => `<div class="enonce etape" data-e="0">Salma a 24 cubes. Amine a 31 cubes. Combien de cubes ont-ils ensemble ?</div>
      <p class="fleche etape" data-e="1">➜ Je cherche combien Salma et Amine ont de cubes <b>en tout</b>.</p>
      <div id="sch1"></div>
      <p class="fleche etape" data-e="3">Les deux parties sont connues, je cherche le tout : il faut faire une <b>addition</b>.</p>
      <div class="calc etape" data-e="4" id="c1" style="visibility:hidden">24 + 31 = 55</div><div class="phrase etape" data-e="5" id="p1" style="visibility:hidden">Ils ont 55 cubes ensemble.</div>`,
    etapes:[{ dit:'Salma a 24 cubes. Amine a 31 cubes. Combien de cubes ont-ils ensemble ?' }, { dit:'Je cherche combien Salma et Amine ont de cubes en tout.' },
      { dit:'Je dessine le schéma. En haut, les deux parties : la barre de Salma, 24, et la barre d\'Amine, 31. En bas, la grande barre du tout : c\'est ce que je cherche, j\'écris un point d\'interrogation.', avant:() => { $('sch1').innerHTML = schema(24, 31, '?', { prop:true, etiq:['Salma', 'Amine', 'en tout'] }); } },
      { dit:'Les deux parties sont connues, je cherche le tout : il faut faire une addition.' },
      { dit:'24 plus 31 égale 55.', avant:() => { $('c1').style.visibility = 'visible'; } }, { dit:'Ils ont 55 cubes ensemble.', avant:() => { $('p1').style.visibility = 'visible'; } }] },
  { titre:'Je cherche une partie', html:() => `<div class="enonce etape" data-e="0">J'ai 48 dattes en tout dans mes deux couffins. J'ai 25 dattes dans un couffin. Combien de dattes ai-je dans l'autre couffin ?</div>
      <p class="fleche etape" data-e="1">➜ Je cherche le nombre de dattes dans l'autre couffin : je cherche donc <b>une partie</b>.</p>
      <div id="sch2"></div>
      <p class="fleche etape" data-e="3">Le tout est connu, et une partie aussi : il faut faire une <b>soustraction</b>.</p>
      <div class="calc etape" data-e="4" id="c2" style="visibility:hidden">48 − 25 = 23</div><div class="phrase etape" data-e="5" id="p2" style="visibility:hidden">J'ai 23 dattes dans l'autre couffin.</div>`,
    etapes:[{ dit:'J\'ai 48 dattes en tout dans mes deux couffins. J\'ai 25 dattes dans un couffin. Combien de dattes ai-je dans l\'autre couffin ?' },
      { dit:'Je cherche le nombre de dattes dans l\'autre couffin : je cherche donc une partie.' },
      { dit:'Je dessine le schéma. En bas, la grande barre du tout : 48, tout ce que j\'ai. En haut, une partie connue, 25, et la partie que je cherche, le point d\'interrogation.', avant:() => { $('sch2').innerHTML = schema(25, '?', 48, { prop:true, etiq:['un couffin', 'l\'autre', 'en tout'] }); } },
      { dit:'Le tout est connu, et une partie aussi : il faut faire une soustraction.' },
      { dit:'48 moins 25 égale 23.', avant:() => { $('c2').style.visibility = 'visible'; } }, { dit:'J\'ai 23 dattes dans l\'autre couffin.', avant:() => { $('p2').style.visibility = 'visible'; } }] },
  { titre:'Ce qu\'il faut retenir', html:() => `<div class="regle"><div class="r1 etape" data-e="0">Je cherche <b>le tout</b> (ensemble, en tout) :<br>les deux parties sont connues.<b class="op">➕ addition</b>${schema(24, 31, '?', { prop:true })}</div>
      <div class="r2 etape" data-e="1">Je cherche <b>une partie</b> :<br>le tout et une partie sont connus.<b class="op">➖ soustraction</b>${schema(25, '?', 48, { prop:true })}</div></div>
      <p class="fleche etape" data-e="2" style="text-align:center">💡 Le <b>tout</b>, c'est toujours la <b>grande barre du bas</b>. Les <b>parties</b> sont en haut.</p>
      <div style="text-align:center"><button class="gros or" id="vaJouer">🎮 Je joue à Cube !</button></div>`,
    etapes:[{ dit:'Ce qu\'il faut retenir. Si je cherche le tout, les deux parties sont connues : je fais une addition.' },
      { dit:'Si je cherche une partie, le tout et une partie sont connus : je fais une soustraction.' },
      { dit:'Le tout, c\'est toujours la grande barre du bas. Les parties sont en haut. Maintenant, à toi de jouer à Cube !', apres:() => { if(!sv.lecon){ sv.lecon = true; sv.tickets = (sv.tickets || 0) + 1; sauve(); toast('🎟️ Un ticket pour avoir suivi la leçon !'); } } }] },
];
let d = 0;
function montreDiapo(n){ d = Math.max(0, Math.min(DIAPOS.length - 1, n)); const D = DIAPOS[d];
  $('diapo').innerHTML = `<h2>${d + 1}. ${D.titre}</h2>` + D.html();
  $('points').innerHTML = DIAPOS.map((_, i) => `<i class="${i === d ? 'on' : ''}"></i>`).join('');
  $('prec').disabled = d === 0; $('suiv').hidden = d === DIAPOS.length - 1;
  const vj = $('vaJouer'); if(vj) vj.onclick = () => onglet('jeu');
  raconte(D.etapes); }
$('prec').onclick = () => montreDiapo(d - 1); $('suiv').onclick = () => montreDiapo(d + 1); $('rejoue').onclick = () => montreDiapo(d);

/* ---------- le jeu ---------- */
let P = null;   // la partie : { N, liste, k, err, errP, cubes }
const ouvert = id => id === 1 || ((sv.niv[id - 1] || {}).e || 0) > 0;
function menu(){ P = null; tais();
  $('jeu').innerHTML = `<p class="sous" style="margin-top:6px">Chaque problème réussi pose un cube de zellige sur ta tour. ${sv.lecon ? '' : '<b>Conseil : regarde d\'abord la leçon 📘.</b>'}</p>
    <div class="niveaux">${NIVEAUX.map(N => { const e = (sv.niv[N.id] || {}).e || 0, o = ouvert(N.id);
      return `<button class="niveau${o ? '' : ' ferme'}" data-n="${N.id}" ${o ? '' : 'aria-disabled="true"'}><b>${o ? '' : '🔒 '}${N.id}. ${N.nom}</b>${N.sous} · ${N.n} problèmes<div class="et">${'★'.repeat(e)}${'☆'.repeat(3 - e)}</div></button>`; }).join('')}</div>`;
  $('jeu').querySelectorAll('.niveau').forEach(b => b.onclick = () => { const n = +b.dataset.n; if(!ouvert(n)){ dis('Gagne d\'abord une étoile au niveau ' + (n - 1) + ' !'); return; } commence(n); });
}
function commence(n){
  const N = NIVEAUX.find(x => x.id === n);
  P = { N, liste:serie(n, (Date.now() % 100000) + n), k:0, err:0, cubes:0 };
  probleme();
}
function cadre(contenu){
  const p = P.liste[P.k];
  $('jeu').innerHTML = `<div class="partie"><div><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><b style="color:#1d4f7a">Niveau ${P.N.id} · problème ${P.k + 1} / ${P.liste.length}</b><button class="pill" id="quitte">✕ Arrêter</button></div>
      <div class="prog"><i style="width:${P.k / P.liste.length * 100}%"></i></div>
      <div class="enonce">${p.e} ${p.texte}<br>${p.question} <button class="pill" id="relis" aria-label="Relire le problème" style="min-height:40px">🔊</button></div>
      <div id="etape">${contenu}</div></div>
    <div class="tour"><div class="pile" id="pile">${Array.from({ length:P.cubes }, (_, i) => cube(i)).join('')}</div><div class="cpt">🧊 ${P.cubes} cube${P.cubes > 1 ? 's' : ''}</div></div></div>`;
  $('relis').onclick = () => dis(p.texte + ' ' + p.question);
  $('quitte').onclick = () => menu();
}
/* l'anti-hasard : après une erreur, les boutons attendent un peu ; 2 erreurs sur une étape = on montre et on explique */
let fauteEtape = 0;
async function faute(texte, boutons){ P.errP = true; fauteEtape++; son(false); boutons.forEach(b => b.disabled = true);
  const a = document.createElement('div'); a.className = 'aide'; a.textContent = '🤔 ' + texte; $('etape').appendChild(a); await dis(texte); await pause(500); boutons.forEach(b => b.disabled = false); return fauteEtape >= 2; }

function probleme(){
  const p = P.liste[P.k]; P.errP = false; fauteEtape = 0;
  cadre(`<p class="question">1. Que cherche-t-on ?</p><div class="choix"><button class="gros or" data-c="tout">🟨 Le tout<br><small>(tout ensemble)</small></button><button class="gros" data-c="partie">🟦 Une partie</button></div>`);
  dis(p.texte + ' ' + p.question + ' Que cherche-t-on : le tout, ou une partie ?');
  const bs = [...$('etape').querySelectorAll('[data-c]')];
  bs.forEach(b => b.onclick = async () => {
    tais(); if(chercheBon(p, b.dataset.c)){ son(true); return etapeSchema(); }
    b.classList.add('faux');
    const montre = await faute(p.type === 'tout' ? 'Relis la question : on veut savoir combien il y en a en tout, tout ensemble. On cherche le tout !' : 'Relis bien : le nombre total est déjà donné dans le problème. Ce qu\'on cherche, c\'est un morceau : une partie !', bs);
    if(montre) etapeSchema();
  });
}
function etapeSchema(){
  const p = P.liste[P.k]; fauteEtape = 0;
  const jetons = [...p.connus.map(String), '?'];
  const place = { h1:null, h2:null, bas:null }; let pris = null;
  const et = p.etiq || ['', '', ''];
  const rend = () => {
    $('etape').innerHTML = `<p class="question">2. Construis le schéma : touche un nombre, puis la barre où il va.</p>
      <div class="jetons">${jetons.map((j, i) => `<button class="jeton${j === '?' ? ' q' : ''}${pris === i ? ' pris' : ''}${Object.values(place).includes(i) ? ' place' : ''}" data-j="${i}">${j}</button>`).join('')}</div>
      <div class="schema"><div class="ligne">${['h1', 'h2'].map((s, k) => `<div class="barre slot${place[s] !== null ? ' plein' + (jetons[place[s]] === '?' ? ' q' : '') : ''}${pris !== null && place[s] === null ? ' vise' : ''}" data-s="${s}" style="flex:1 1 0"><small>${et[k]}</small>${place[s] !== null ? jetons[place[s]] : '…'}</div>`).join('')}</div>
        <div class="ligne"><div class="barre slot tout${place.bas !== null ? ' plein' + (jetons[place.bas] === '?' ? ' q' : '') : ''}${pris !== null && place.bas === null ? ' vise' : ''}" data-s="bas" style="flex:1 1 0"><small>${et[2]}</small>${place.bas !== null ? jetons[place.bas] : '…'}</div></div></div>
      <div class="actions" style="justify-content:center"><button class="gros vert" id="verif" ${Object.values(place).includes(null) ? 'disabled' : ''}>✔ Vérifier mon schéma</button></div>`;
    $('etape').querySelectorAll('.jeton').forEach(b => b.onclick = () => { pris = pris === +b.dataset.j ? null : +b.dataset.j; rend(); });
    $('etape').querySelectorAll('.slot').forEach(b => b.onclick = () => { const s = b.dataset.s;
      if(place[s] !== null){ place[s] = null; rend(); return; }   // toucher une barre remplie la vide
      if(pris === null) return; place[s] = pris; pris = null; rend(); });
    $('verif').onclick = async () => {
      const s = { h1:jetons[place.h1], h2:jetons[place.h2], bas:jetons[place.bas] };
      if(schemaBon(p, s)){ son(true); return etapeOperation(); }
      const montre = await faute(erreurSchema(p, s), [$('verif')]);
      if(montre){ $('etape').insertAdjacentHTML('beforeend', `<p class="question">Voici le bon schéma :</p>${schema(p.haut[0], p.haut[1], p.bas, { prop:true, etiq:et })}<div class="actions" style="justify-content:center"><button class="gros or" id="cont">J'ai compris →</button></div>`); $('cont').onclick = () => etapeOperation(); }
      else { place.h1 = place.h2 = place.bas = null; rend(); }
    };
  };
  rend(); dis('Construis le schéma. Le tout va dans la grande barre du bas, les parties en haut. Le point d\'interrogation va là où se trouve ce que tu cherches.');
}
function etapeOperation(){
  const p = P.liste[P.k]; fauteEtape = 0;
  $('etape').innerHTML = schema(p.haut[0], p.haut[1], p.bas, { prop:true, etiq:p.etiq }) + `<p class="question">3. Quelle opération faut-il faire ?</p>
    <div class="choix"><button class="gros vert" data-o="+">➕ Une addition</button><button class="gros rouge" data-o="-">➖ Une soustraction</button></div>`;
  dis('Bravo, ton schéma est juste ! Quelle opération faut-il faire ?');
  const bs = [...$('etape').querySelectorAll('[data-o]')];
  bs.forEach(b => b.onclick = async () => { tais();
    if(opBonne(p, b.dataset.o)){ son(true); return etapeCalcul(); }
    b.classList.add('faux');
    const montre = await faute(p.type === 'tout' ? 'On cherche le tout : on rassemble les deux parties, c\'est une addition.' : 'On cherche une partie : on enlève la partie connue du tout, c\'est une soustraction.', bs);
    if(montre) etapeCalcul(); });
}
function etapeCalcul(){
  const p = P.liste[P.k], [x, y] = p.calcul, sig = p.op === '+' ? '+' : '−'; fauteEtape = 0; let rep = '';
  const voirCubes = P.N.cubes ? `<button class="gros blanc" id="cubes">🧊 Montre-moi avec les cubes</button>` : '';
  $('etape').innerHTML = schema(p.haut[0], p.haut[1], p.bas, { prop:true, etiq:p.etiq }) + `<p class="question">4. Calcule :</p>
    <div class="calcul"><span>${x} ${sig} ${y} =</span><span class="rep" id="rep">…</span></div>
    <div class="pave" id="pave">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => `<button>${n}</button>`).join('')}<button data-x="1">⌫</button><button class="ok" id="okc">✔</button></div>
    <div class="actions" style="justify-content:center">${voirCubes}</div><div id="vcubes"></div>`;
  dis('Calcule : ' + x + (p.op === '+' ? ' plus ' : ' moins ') + y + '.');
  const maj = () => { $('rep').textContent = rep || '…'; };
  $('pave').querySelectorAll('button').forEach(b => b.onclick = () => { if(b.id === 'okc') return; if(b.dataset.x){ rep = rep.slice(0, -1); } else if(rep.length < 4) rep += b.textContent; maj(); });
  if($('cubes')) $('cubes').onclick = () => { const v = $('vcubes');
    v.innerHTML = p.op === '+' ? `<div class="rangee" style="margin-top:10px">${Array.from({ length:x }, () => cube(0)).join('')}${Array.from({ length:y }, () => cube(3)).join('')}</div><p class="fleche">Compte tous les cubes ensemble !</p>`
      : `<div class="rangee" style="margin-top:10px">${Array.from({ length:x }, (_, i) => cube(i < y ? 0 : 3, i < y ? 'raye' : '')).join('')}</div><p class="fleche">J'enlève les ${y} cubes grisés : compte ceux qui restent !</p>`;
    dis(p.op === '+' ? 'Compte tous les cubes ensemble.' : 'J\'enlève les ' + y + ' cubes grisés. Compte ceux qui restent.'); };
  $('okc').onclick = async () => {
    if(!rep) return;
    if(resultatBon(p, rep)) return reussi();
    const n = +rep, ecart = Math.abs(n - p.resultat);
    const conseil = p.op === '+' ? (ecart === 10 || ecart === 100 ? 'Attention à la retenue !' : 'Pose l\'addition en colonnes : les unités sous les unités.') : (ecart === 10 || ecart === 100 ? 'Attention à la retenue de la soustraction !' : 'Vérifie : ta réponse plus ' + y + ' doit faire ' + x + '.');
    const montre = await faute('Ce n\'est pas tout à fait ça. ' + conseil, [$('okc')]);
    rep = ''; maj();
    if(montre){ $('rep').textContent = p.resultat; await dis(x + (p.op === '+' ? ' plus ' : ' moins ') + y + ' égale ' + p.resultat + '.'); reussi(true); }
  };
}
async function reussi(aide){
  const p = P.liste[P.k]; if(P.errP) P.err++;
  son(true); P.cubes++; sv.cubes = (sv.cubes || 0) + 1;
  $('etape').insertAdjacentHTML('beforeend', `<div class="bravo">${aide ? '👍' : '⭐ Bravo !'} ${p.rep}</div>`);
  // le cube s'envole vers la tour
  const pile = $('pile'), dep = $('rep').getBoundingClientRect(), arr = pile.getBoundingClientRect();
  const c = document.createElement('div'); c.className = 'voler'; c.innerHTML = `<span class="cube" style="width:44px;height:44px;background-image:url(${TUILES[(P.cubes - 1) % 8]})"></span>`; c.style.left = dep.left + 'px'; c.style.top = dep.top + 'px'; document.body.appendChild(c);
  requestAnimationFrame(() => { c.style.transform = `translate(${arr.left + arr.width / 2 - dep.left - 22}px, ${arr.bottom - dep.top - 44}px) rotate(360deg)`; });
  await dis((aide ? '' : 'Bravo ! ') + p.rep);
  setTimeout(() => c.remove(), 900);
  pile.insertAdjacentHTML('beforeend', cube(P.cubes - 1));
  await pause(700); P.k++;
  if(P.k < P.liste.length) probleme(); else finNiveau();
}
function finNiveau(){
  const N = P.N, st = etoiles(P.err, P.liste.length), av = (sv.niv[N.id] || {}).e || 0;
  const gain = Math.max(0, st - av); sv.niv[N.id] = { e:Math.max(av, st), d:Date.now() }; sv.tickets = (sv.tickets || 0) + gain; sauve();
  $('jeu').innerHTML = `<div class="fin"><h2 style="font-family:'Baloo 2';color:#1f6b44;margin:6px 0">Bravo ${joueur} ! Niveau ${N.id} réussi !</h2><div class="et">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</div>
    <p style="font-size:19px">Ta tour a ${P.cubes} cubes de zellige. ${gain ? '🎟️ +' + gain + ' ticket' + (gain > 1 ? 's' : '') + ' pour Serpent Légendes.' : ''}</p>
    <div class="rangee" style="justify-content:center">${Array.from({ length:P.cubes }, (_, i) => cube(i)).join('')}</div>
    <div class="actions" style="justify-content:center">${N.id < 4 ? `<button class="gros or" id="suivant">➡️ Niveau ${N.id + 1}</button>` : ''}<button class="gros" id="rejouer">🔁 Rejouer</button><button class="gros blanc" id="niveaux">🧊 Les niveaux</button></div></div>`;
  dis(`Bravo ! Tu as réussi le niveau ${N.id}, avec ${st} étoile${st > 1 ? 's' : ''} !` + (st < 3 ? ' Rejoue pour avoir trois étoiles.' : ''));
  if($('suivant')) $('suivant').onclick = () => commence(N.id + 1);
  $('rejouer').onclick = () => commence(N.id); $('niveaux').onclick = menu; P = null;
}

/* ---------- les onglets ---------- */
function onglet(n){ $('o-lecon').classList.toggle('on', n === 'lecon'); $('o-jeu').classList.toggle('on', n === 'jeu'); $('z-lecon').hidden = n !== 'lecon'; $('z-jeu').hidden = n !== 'jeu'; tais();
  if(n === 'jeu') menu(); else montreDiapo(d); }
$('o-lecon').onclick = () => onglet('lecon'); $('o-jeu').onclick = () => onglet('jeu');
if(sv.lecon) onglet('jeu'); else montreDiapo(0);
window.__cube = { get sv(){ return sv; }, get P(){ return P; }, commence, menu, onglet };
