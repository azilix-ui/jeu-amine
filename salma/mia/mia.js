/* Mia : la leçon racontée et le jeu (voir mia.html et regles.js). */
import { NIVEAUX, serie, juste, aide, explique, etoiles, nb, centaines } from './regles.js';
const $ = id => document.getElementById(id);
const pause = ms => new Promise(r => setTimeout(r, ms));

/* ---------- la sauvegarde (clé « salma-mia ») ---------- */
const CLE = 'salma-mia';
let joueur = (window.Famille && Famille.player && Famille.player()) || 'Salma';
let sv = { t:0, niv:{}, tickets:0, lecon:false, sacs:0 };
try{ sv = Object.assign(sv, JSON.parse(localStorage.getItem(CLE) || '{}')); }catch(e){}
const norme = () => { const n = {}; Object.entries(sv.niv || {}).forEach(([k, v]) => { if(v && v.e) n[k] = v; }); sv.niv = n; };
norme();
function sauve(){ sv.t = Date.now(); try{ localStorage.setItem(CLE, JSON.stringify(sv)); }catch(e){} $('tickets').textContent = '🎟️ ' + (sv.tickets || 0); }
if(window.Famille && Famille.track){ try{ Famille.track(CLE, joueur, [CLE]);
  Famille.load(CLE, joueur).then(r => { const d = r && r[CLE]; if(d && (d.t || 0) > (sv.t || 0)){ sv = Object.assign(sv, d); norme(); try{ localStorage.setItem(CLE, JSON.stringify(sv)); }catch(e){} $('tickets').textContent = '🎟️ ' + (sv.tickets || 0); if(!$('z-jeu').hidden && !P) menu(); } }).catch(() => {}); }catch(e){} }
$('tickets').textContent = '🎟️ ' + (sv.tickets || 0);

/* ---------- la voix (la couche commune du site l'envoie à ElevenLabs : Céline) ---------- */
let voixOn = true, jeton = 0;
function tais(){ jeton++; try{ speechSynthesis.cancel(); }catch(e){} }
const pourLire = t => t.replace(/(\d) (\d)/g, '$1$2').replace(/−/g, ' moins ').replace(/\+/g, ' plus ').replace(/=/g, ' égale ').replace(/→/g, ', ').replace(/\?/g, ' ? ').replace(/«|»/g, '');
function dis(t){ if(!voixOn || !t) return Promise.resolve(); return new Promise(res => { try{ const u = new SpeechSynthesisUtterance(pourLire(t)); u.lang = 'fr-FR'; u.rate = .95;
  let f = false; const fin = () => { if(!f){ f = true; res(); } }; u.onend = fin; u.onerror = fin; setTimeout(fin, 2500 + t.length * 95); speechSynthesis.speak(u); }catch(e){ res(); } }); }
$('voix').onclick = () => { voixOn = !voixOn; $('voix').textContent = voixOn ? '🔊 Voix' : '🔇 Voix'; $('voix').setAttribute('aria-pressed', String(voixOn)); if(!voixOn) tais(); };
function toast(t){ const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2400); }
let ac = null; function son(ok){ try{ ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const t = ac.currentTime, g = ac.createGain(); g.connect(ac.destination);
  (ok ? [660, 880, 1320] : [300, 220]).forEach((f, i) => { const o = ac.createOscillator(); o.type = ok ? 'triangle' : 'sine'; o.frequency.value = f; o.connect(g); o.start(t + i * .09); o.stop(t + i * .09 + .14); });
  g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .5); }catch(e){} }

/* ---------- les dessins ---------- */
// un nombre avec son chiffre des centaines entouré (span.c) : on l'allume en ajoutant « lit »
function chiffresC(n, lit){ if(n === '?') return '?'; const s = nb(n), k = String(n).length - 3; if(k < 0) return s;
  let i = -1; return s.split('').map(ch => { if(/\d/.test(ch)) i++; return /\d/.test(ch) && i === k ? `<span class="c${lit ? ' lit' : ''}">${ch}</span>` : ch; }).join(''); }
// la fiche de la classe : (482) + 100 = (582) avec la flèche « +1c » au-dessus
function fiche(n, op, r, opt = {}){ const S = op === '+' ? '+' : '−', pas = opt.pas || 100;
  return `<div class="fiche"><div class="arc${opt.arc ? ' lit' : ''}${op === '-' ? ' moins' : ''}" ${opt.idArc ? `id="${opt.idArc}"` : ''}><b>${opt.signe === '?' ? '?' : S} ${pas / 100}c</b></div>
    <div class="ov${n === '?' ? ' q' : ''}"><span>${chiffresC(n, opt.lit)}</span></div><div class="op">${opt.signe === '?' ? '<span style="color:#d7263d">?</span>' : S} ${pas} =</div><div class="ov${r === '?' ? ' q' : ''}" ${opt.idR ? `id="${opt.idR}"` : ''}><span>${chiffresC(r, opt.lit)}</span></div></div>`; }
// le tableau m c d u
function tableau(n, opt = {}){ const s = String(n).padStart(4, ' ').split(''), mille = n >= 1000;
  const cols = [['m', 'milliers'], ['cc', 'centaines'], ['d', 'dizaines'], ['u', 'unités']].slice(mille ? 0 : 1), v = mille ? s : s.slice(1);
  return `<table class="tab" ${opt.id ? `id="${opt.id}"` : ''}><tr>${cols.map(([c, t]) => `<th class="${c}">${t}</th>`).join('')}</tr><tr>${v.map((d, i) => `<td class="${cols[i][0] === 'cc' && opt.lit ? 'lit' : ''}">${d.trim()}</td>`).join('')}</tr></table>`; }
// les plaques (centaines), barres (dizaines) et cubes (unités) d'un nombre < 1000 ; opt.ajout : une plaque neuve ; opt.retire : la dernière s'en va
function plaques(n, opt = {}){ const c = Math.floor(n / 100), d = Math.floor(n / 10) % 10, u = n % 10;
  const P = Array.from({ length:c }, (_, i) => `<i class="pl${opt.retire && i === c - 1 ? ' part' : ''}"></i>`).join('') + (opt.ajout ? '<i class="pl neuve"></i>' : '');
  return `<div class="plaques">${P}<span style="width:10px"></span>${'<i class="ba"></i>'.repeat(d)}<span style="width:8px"></span><span style="display:flex;flex-wrap:wrap;gap:2px;width:42px">${'<i class="un"></i>'.repeat(u)}</span></div>`; }
const sac = () => '<span class="sac">100</span>';

/* ---------- la leçon (d'après la fiche CM 3 de la classe de Salma) ---------- */
const DIAPOS = [
  { titre:'100, c\'est 1 centaine', html:() => `<p class="fleche etape" data-e="0">Voici <b>une plaque de 100</b> : 10 barres de 10, collées. <b>100, c'est 1 centaine.</b></p>
      <div class="plaques"><i class="pl"></i><span class="legende">= 10 dizaines = 100</span></div>
      <p class="fleche etape" data-e="1">Le nombre <b>482</b>, c'est <b>4 centaines</b>, 8 dizaines et 2 unités :</p><div id="pl0"></div><div id="tb0"></div>
      <p class="fleche etape" data-e="2">Le <b>chiffre des centaines</b> de 482, c'est le <span class="c lit">4</span>. C'est lui qui compte les plaques de 100.</p>`,
    etapes:[{ dit:'Voici une plaque de 100 : 10 barres de 10, collées ensemble. 100, c\'est une centaine.' },
      { dit:'Le nombre 482, c\'est 4 centaines, 8 dizaines et 2 unités.', avant:() => { $('pl0').innerHTML = plaques(482); $('tb0').innerHTML = tableau(482); } },
      { dit:'Le chiffre des centaines de 482, c\'est le 4. C\'est lui qui compte les plaques de 100.', avant:() => { $('tb0').innerHTML = tableau(482, { lit:true }); } }] },
  { titre:'Ajouter 100', html:() => `<div id="f1">${fiche(482, '+', '?')}</div><div id="pl1"></div>
      <p class="fleche etape" data-e="1">J'ajoute <b>une plaque de 100</b> : le chiffre des centaines passe de 4 à <b>5</b>.</p>
      <p class="fleche etape" data-e="2">Les dizaines et les unités (82) <b>ne bougent pas</b>.</p>
      <div class="regle etape" data-e="3">100 c'est 1 centaine. Pour ajouter 100 à un nombre, j'ajoute 1 à son chiffre des centaines. Je ne touche pas au reste.</div>`,
    etapes:[{ dit:'482 plus 100. Combien ça fait ?', avant:() => { $('pl1').innerHTML = plaques(482); } },
      { dit:'J\'ajoute une plaque de 100. Le chiffre des centaines passe de 4 à 5.', avant:() => { $('pl1').innerHTML = plaques(482, { ajout:true }); $('f1').innerHTML = fiche(482, '+', 582, { arc:true, lit:true }); } },
      { dit:'Les dizaines et les unités, 82, ne bougent pas. 482 plus 100 égale 582.' },
      { dit:'100, c\'est une centaine. Pour ajouter 100 à un nombre, j\'ajoute 1 à son chiffre des centaines. Je ne touche pas au reste.' }] },
  { titre:'Soustraire 100', html:() => `<div id="f2">${fiche(482, '-', '?')}</div><div id="pl2"></div>
      <p class="fleche etape" data-e="1">J'enlève <b>une plaque de 100</b> : le chiffre des centaines passe de 4 à <b>3</b>.</p>
      <p class="fleche etape" data-e="2">Les dizaines et les unités (82) <b>ne bougent pas</b>.</p>
      <div class="regle etape" data-e="3">100 c'est 1 centaine. Pour soustraire 100 à un nombre, j'enlève 1 à son chiffre des centaines. Je ne touche pas au reste.</div>`,
    etapes:[{ dit:'482 moins 100. Combien ça fait ?', avant:() => { $('pl2').innerHTML = plaques(482); } },
      { dit:'J\'enlève une plaque de 100. Le chiffre des centaines passe de 4 à 3.', avant:() => { $('pl2').innerHTML = plaques(482, { retire:true }); $('f2').innerHTML = fiche(482, '-', 382, { arc:true, lit:true }); } },
      { dit:'Les dizaines et les unités, 82, ne bougent pas. 482 moins 100 égale 382.' },
      { dit:'100, c\'est une centaine. Pour soustraire 100 à un nombre, j\'enlève 1 à son chiffre des centaines. Je ne touche pas au reste.' }] },
  { titre:'Attention au 9 !', html:() => `<p class="fleche etape" data-e="0">Avec les milliers, c'est pareil : <b>3 482 + 100 = 3 582</b>. Seul le chiffre des centaines change.</p>
      <div class="etape" data-e="1">${fiche(950, '+', 1050, { arc:true })}<p class="fleche">Dans <b>950</b>, il y a déjà <b>9 centaines</b>. 9 + 1 = <b>10 centaines</b>, et 10 centaines, c'est <b>1 millier</b> ! Le reste (50) ne bouge pas : <b>1 050</b>.</p></div>
      <div class="etape" data-e="2">${fiche(1030, '-', 930, { arc:true })}<p class="fleche">Dans <b>1 030</b>, il n'y a <b>pas de centaine</b> à enlever : je casse le millier en 10 centaines. 10 − 1 = <b>9 centaines</b>. Le reste (30) ne bouge pas : <b>930</b>.</p></div>`,
    etapes:[{ dit:'Avec les milliers, c\'est pareil : 3482 plus 100 égale 3582. Seul le chiffre des centaines change.' },
      { dit:'Attention au 9 ! Dans 950, il y a déjà 9 centaines. 9 plus 1, ça fait 10 centaines, et 10 centaines, c\'est un millier ! Le reste, 50, ne bouge pas : 950 plus 100 égale 1050.' },
      { dit:'Et dans l\'autre sens : dans 1030, il n\'y a pas de centaine à enlever. Je casse le millier en 10 centaines. 10 moins 1 égale 9 centaines. Le reste, 30, ne bouge pas : 1030 moins 100 égale 930.' }] },
  { titre:'Ce qu\'il faut retenir', html:() => `<div class="deux"><div class="etape" data-e="0"><b style="font:800 26px 'Baloo 2';color:#1f6b44">Ajouter 100</b>${fiche(482, '+', 582, { arc:true, lit:true })}<div class="regle">100 c'est 1 centaine. Pour ajouter 100 à un nombre, j'ajoute 1 à son chiffre des centaines. Je ne touche pas au reste.</div></div>
      <div class="etape" data-e="1"><b style="font:800 26px 'Baloo 2';color:#d7263d">Soustraire 100</b>${fiche(482, '-', 382, { arc:true, lit:true })}<div class="regle">100 c'est 1 centaine. Pour soustraire 100 à un nombre, j'enlève 1 à son chiffre des centaines. Je ne touche pas au reste.</div></div></div>
      <div class="actions"><button class="gros or" id="vaJouer">🐪 Je joue avec Mia !</button></div>`,
    etapes:[{ dit:'Ce qu\'il faut retenir. Pour ajouter 100, j\'ajoute 1 au chiffre des centaines.' },
      { dit:'Pour soustraire 100, j\'enlève 1 au chiffre des centaines. Je ne touche pas au reste. Maintenant, à toi de jouer avec Mia, le chameau !', apres:() => { if(!sv.lecon){ sv.lecon = true; sv.tickets = (sv.tickets || 0) + 1; sauve(); toast('🎟️ Un ticket pour avoir suivi la leçon !'); } } }] },
];
let d = 0;
async function raconte(etapes){ tais(); const moi = jeton;
  for(let i = 0; i < etapes.length; i++){ if(moi !== jeton) return;
    document.querySelectorAll('#diapo [data-e]').forEach(e => e.classList.toggle('lit', +e.dataset.e === i));
    const e = etapes[i]; if(e.avant) e.avant(); await dis(e.dit); if(moi !== jeton) return; if(e.apres) e.apres(); await pause(400); }
  document.querySelectorAll('#diapo [data-e]').forEach(e => e.classList.remove('lit')); }
function montreDiapo(n){ d = Math.max(0, Math.min(DIAPOS.length - 1, n)); const D = DIAPOS[d];
  $('diapo').innerHTML = `<h2>${d + 1}. ${D.titre}</h2>` + D.html();
  $('points').innerHTML = DIAPOS.map((_, i) => `<i class="${i === d ? 'on' : ''}"></i>`).join('');
  $('prec').disabled = d === 0; $('suiv').hidden = d === DIAPOS.length - 1;
  const vj = $('vaJouer'); if(vj) vj.onclick = () => onglet('jeu');
  raconte(D.etapes); }
$('prec').onclick = () => montreDiapo(d - 1); $('suiv').onclick = () => montreDiapo(d + 1); $('rejoue').onclick = () => montreDiapo(d);

/* ---------- le jeu ---------- */
let P = null;   // { N, liste, k, err, sacs, n0 }
const ouvert = id => id === 1 || ((sv.niv[id - 1] || {}).e || 0) > 0;
function menu(){ P = null; tais();
  $('jeu').innerHTML = `<p class="sous" style="margin-top:6px">Chaque bonne réponse charge un sac de 100 dattes sur Mia, le chameau 🐪. ${sv.lecon ? '' : '<b>Conseil : regarde d\'abord la leçon 📘.</b>'}</p>
    <div class="niveaux">${NIVEAUX.map(N => { const e = (sv.niv[N.id] || {}).e || 0, o = ouvert(N.id);
      return `<button class="niveau${o ? '' : ' ferme'}" data-n="${N.id}" ${o ? '' : 'aria-disabled="true"'}><b>${o ? '' : '🔒 '}${N.id}. ${N.nom}</b>${N.sous} · ${N.n} questions<div class="et">${'★'.repeat(e)}${'☆'.repeat(3 - e)}</div></button>`; }).join('')}</div>`;
  $('jeu').querySelectorAll('.niveau').forEach(b => b.onclick = () => { const n = +b.dataset.n; if(!ouvert(n)){ dis('Gagne d\'abord une étoile au niveau ' + (n - 1) + ' !'); return; } commence(n); });
}
function commence(n){ const N = NIVEAUX.find(x => x.id === n); const liste = serie(n, (Date.now() % 100000) + n);
  P = { N, liste, k:0, err:0, sacs:0, n0:liste.length }; pose(); }

let fautes = 0;
function pose(){
  const q = P.liste[P.k]; fautes = 0; q.errP = false;
  let corps = '';
  if(q.demande === 'nombre'){
    const haut = q.type === 'histoire' ? `<div class="enonce">${q.e} ${q.texte}</div><div class="ligne-rep" style="margin-top:12px"><span>${nb(q.n)} ${q.op === '+' ? '+' : '−'} 100 =</span><span class="rep" id="rep">…</span></div>`
      : q.type === 'suite' ? `<p class="question">Les bonds de ${q.op === '+' ? '+' : '−'} 100 : quel nombre manque ?</p><div class="suite">${q.suite.map(x => x === '?' ? '<span class="q">?</span>' : `<span>${nb(x)}</span>`).join('<i>→</i>')}</div><div class="ligne-rep"><span>? =</span><span class="rep" id="rep">…</span></div>`
      : q.type === 'avant' ? `<p class="question">Quel est le nombre de départ ?</p>${fiche('?', q.op, q.r)}<div class="ligne-rep"><span>? =</span><span class="rep" id="rep">…</span></div>`
      : `<p class="question">Calcule :</p>${fiche(q.n, q.op, '?', { pas:q.pas })}<div class="ligne-rep"><span class="rep" id="rep">…</span></div>`;
    corps = haut + `<div class="pave" id="pave">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => `<button>${n}</button>`).join('')}<button data-x="1" aria-label="Effacer">⌫</button><button class="ok" id="ok">✔</button></div>`;
  } else if(q.demande === 'signe'){
    corps = `<p class="question">J'ai ajouté 100, ou j'ai enlevé 100 ?</p>${fiche(q.n, q.op, q.r, { signe:'?' })}<div class="choix"><button class="gros" data-s="+">➕ J'ai ajouté 100</button><button class="gros rouge" data-s="-">➖ J'ai enlevé 100</button></div>`;
  } else {
    corps = `<p class="question">${q.texte}<br><small style="color:#46566e">Touche le chiffre qui change.</small></p><div class="chiffres">${q.chiffres.map((c, i) => `<button data-i="${i}">${c}</button>`).join('')}</div>`;
  }
  $('jeu').innerHTML = `<div class="partie"><div><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><b style="color:#1f6b44">Niveau ${P.N.id} · question ${P.k + 1} / ${P.liste.length}${q.retour ? ' · 🔁 on la revoit' : ''}</b><span><button class="pill" id="relis" aria-label="Relire">🔊</button> <button class="pill" id="quitte">✕ Arrêter</button></span></div>
      <div class="prog"><i style="width:${P.k / P.liste.length * 100}%"></i></div><div id="zone" class="attente">${corps}</div><div id="apres"></div></div>
    <div class="chameau"><div class="sacs" id="sacs">${sac().repeat(P.sacs)}</div><div class="mia">🐪</div><div class="cpt">Mia porte ${P.sacs * 100} dattes</div></div></div>`;
  $('quitte').onclick = () => menu(); $('relis').onclick = () => dis(q.dit);
  dis(q.dit);
  setTimeout(() => { const z = $('zone'); if(z) z.classList.remove('attente'); }, P.N.id === 1 ? 1500 : 1200);   // le temps de lire avant de répondre
  if(q.demande === 'nombre'){ let rep = ''; const maj = () => { $('rep').textContent = rep ? nb(+rep) : '…'; };
    $('pave').querySelectorAll('button').forEach(b => b.onclick = () => { if(b.id === 'ok') return; if(b.dataset.x) rep = rep.slice(0, -1); else if(rep.length < 5) rep += b.textContent; maj(); });
    $('ok').onclick = () => { if(!rep) return; const r = rep; rep = ''; if(juste(q, r)) return bien(); maj(); mal(r, [$('ok')]); };
  } else if(q.demande === 'signe'){ const bs = [...$('zone').querySelectorAll('[data-s]')];
    bs.forEach(b => b.onclick = () => { if(juste(q, b.dataset.s)) return bien(); b.classList.add('faux'); mal(b.dataset.s, bs); });
  } else { const bs = [...$('zone').querySelectorAll('[data-i]')];
    bs.forEach(b => b.onclick = () => { if(juste(q, +b.dataset.i)) return bien(); b.classList.add('faux'); mal(+b.dataset.i, bs); }); }
}
/* l'anti-hasard : 1re erreur = une aide et on réessaie ; 2e = on montre et on explique, et la question revient à la fin */
async function mal(rep, boutons){ const q = P.liste[P.k]; tais(); son(false); fautes++; q.errP = true;
  boutons.forEach(b => b.disabled = true);
  if(fautes === 1){ const t = q.demande === 'nombre' ? aide(q, rep) : aide(q, rep); $('apres').innerHTML = `<div class="aide">🤔 ${t}</div>`; await dis(t); await pause(400); boutons.forEach(b => b.disabled = false); return; }
  const e = explique(q);
  $('apres').innerHTML = `<div class="expl">💡 La bonne réponse : <b>${q.demande === 'signe' ? (q.bon === '+' ? 'j\'ai ajouté 100' : 'j\'ai enlevé 100') : q.demande === 'chiffre' ? 'le chiffre des centaines, le ' + q.chiffres[q.bon] : nb(q.bon)}</b><br>${e}</div>
    ${q.n < 1000 && q.r < 1000 && q.pas === 100 ? plaques(q.n, q.op === '+' ? { ajout:true } : { retire:true }) : ''}${q.n < 10000 ? fiche(q.n, q.op, q.r, { arc:true, lit:true, pas:q.pas }) : ''}
    <div class="actions"><button class="gros or" id="compris">J'ai compris →</button></div>`;
  await dis('La bonne réponse. ' + e + ' On la reverra à la fin.');
  $('compris').onclick = () => { tais(); P.liste.push({ ...q, retour:true }); suivante(); };
}
async function bien(){ const q = P.liste[P.k]; tais(); son(true);
  if(q.errP && !q.retour) P.err++;
  $('zone').querySelectorAll('button').forEach(b => b.disabled = true);
  if(!q.errP){ P.sacs++; sv.sacs = (sv.sacs || 0) + 1; }
  $('apres').innerHTML = `<div class="bravo">${q.errP ? '👍' : '⭐ Bravo !'} ${q.rep}</div>${q.demande !== 'signe' && q.type !== 'suite' && q.type !== 'avant' && q.pas === 100 ? fiche(q.n, q.op, q.r, { arc:true, lit:true }) : ''}`;
  if(!q.errP){ const dep = ($('rep') || $('apres')).getBoundingClientRect(), arr = $('sacs').getBoundingClientRect();
    const c = document.createElement('div'); c.className = 'voler'; c.innerHTML = sac(); c.style.left = dep.left + 'px'; c.style.top = dep.top + 'px'; document.body.appendChild(c);
    requestAnimationFrame(() => { c.style.transform = `translate(${arr.left + arr.width / 2 - dep.left - 21}px, ${arr.bottom - dep.top - 34}px)`; });
    setTimeout(() => { c.remove(); if($('sacs')) $('sacs').insertAdjacentHTML('beforeend', sac()); }, 900); }
  await dis((q.errP ? '' : 'Bravo ! ') + q.rep); await pause(600); suivante(); }
function suivante(){ P.k++; if(P.k < P.liste.length) pose(); else fin(); }
function fin(){
  const N = P.N, st = etoiles(P.err, P.n0), av = (sv.niv[N.id] || {}).e || 0, gain = Math.max(0, st - av);
  sv.niv[N.id] = { e:Math.max(av, st), d:Date.now() }; sv.tickets = (sv.tickets || 0) + gain; sauve();
  $('jeu').innerHTML = `<div class="fin"><h2 style="font-family:'Baloo 2';color:#1f6b44;margin:6px 0">Bravo ${joueur} ! Niveau ${N.id} réussi !</h2><div class="et">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</div>
    <p style="font-size:19px">Mia porte ${P.sacs} sac${P.sacs > 1 ? 's' : ''} de 100 dattes : <b>${nb(P.sacs * 100)} dattes</b> ! ${gain ? '🎟️ +' + gain + ' ticket' + (gain > 1 ? 's' : '') + ' pour Serpent Légendes.' : ''}</p>
    <div style="font-size:64px">🐪</div><div class="sacs" style="display:flex;flex-wrap:wrap;gap:3px;justify-content:center">${sac().repeat(P.sacs)}</div>
    <div class="actions">${N.id < NIVEAUX.length ? `<button class="gros or" id="suivant">➡️ Niveau ${N.id + 1}</button>` : ''}<button class="gros" id="rejouer">🔁 Rejouer</button><button class="gros blanc" id="niveaux">🐪 Les niveaux</button></div></div>`;
  dis(`Bravo ! Tu as réussi le niveau ${N.id}, avec ${st} étoile${st > 1 ? 's' : ''} ! Mia porte ${P.sacs * 100} dattes.` + (st < 3 ? ' Rejoue pour avoir trois étoiles.' : ''));
  if($('suivant')) $('suivant').onclick = () => commence(N.id + 1);
  $('rejouer').onclick = () => commence(N.id); $('niveaux').onclick = menu; P = null;
}

/* ---------- les onglets ---------- */
function onglet(n){ $('o-lecon').classList.toggle('on', n === 'lecon'); $('o-jeu').classList.toggle('on', n === 'jeu'); $('z-lecon').hidden = n !== 'lecon'; $('z-jeu').hidden = n !== 'jeu'; tais();
  if(n === 'jeu') menu(); else montreDiapo(d); }
$('o-lecon').onclick = () => onglet('lecon'); $('o-jeu').onclick = () => onglet('jeu');
if(sv.lecon) onglet('jeu'); else montreDiapo(0);
window.__mia = { get sv(){ return sv; }, get P(){ return P; }, commence, menu, onglet, montreDiapo };
