/* Noum : la leçon racontée et le jeu (voir noum.html et regles.js). */
import { NIVEAUX, TOUTES, serie, infBon, coupeBonne, verbeBon, sujetBon, aide, explique, etoiles, lis } from './regles.js';
const $ = id => document.getElementById(id);
const pause = ms => new Promise(r => setTimeout(r, ms));

/* ---------- la sauvegarde (clé « salma-noum ») ---------- */
const CLE = 'salma-noum';
let joueur = (window.Famille && Famille.player && Famille.player()) || 'Salma';
let sv = { t:0, niv:{}, tickets:0, lecon:false, etoilesNuit:0 };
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
const pourLire = t => t.replace(/«|»/g, '').replace(/→/g, ', ').replace(/ \+ /g, ', plus, ').replace(/…/g, '...');
function dis(t){ if(!voixOn || !t) return Promise.resolve(); return new Promise(res => { try{ const u = new SpeechSynthesisUtterance(pourLire(t)); u.lang = 'fr-FR'; u.rate = .95;
  let f = false; const fin = () => { if(!f){ f = true; res(); } }; u.onend = fin; u.onerror = fin; setTimeout(fin, 2500 + t.length * 95); speechSynthesis.speak(u); }catch(e){ res(); } }); }
$('voix').onclick = () => { voixOn = !voixOn; $('voix').textContent = voixOn ? '🔊 Voix' : '🔇 Voix'; $('voix').setAttribute('aria-pressed', String(voixOn)); if(!voixOn) tais(); };
function toast(t){ const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2400); }
let ac = null; function son(ok){ try{ ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const t = ac.currentTime, g = ac.createGain(); g.connect(ac.destination);
  (ok ? [660, 880, 1320] : [300, 220]).forEach((f, i) => { const o = ac.createOscillator(); o.type = ok ? 'triangle' : 'sine'; o.frequency.value = f; o.connect(g); o.start(t + i * .09); o.stop(t + i * .09 + .14); });
  g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .5); }catch(e){} }

/* ---------- les dessins ---------- */
// une phrase en mots ; marques : { gs:true, v:true, gv:true } pour colorer les groupes ; bouton:true pour pouvoir toucher les mots
function phrase(P, opt = {}){
  return `<div class="phrase">${P.mots.map((m, i) => { const cl = ['mot'];
    if(opt.gs && i >= P.gs[0] && i <= P.gs[1]) cl.push('gs'); else if(opt.v && i === P.v) cl.push('v'); else if(opt.gv && i > P.v) cl.push('gv'); else if(opt.gs && i < P.gs[0]) cl.push('cc');
    if(opt.choisis && opt.choisis.includes(i)) cl.push('choisi');
    return opt.bouton ? `<button class="${cl.join(' ')}" data-m="${i}">${m}</button>` : `<span class="${cl.join(' ')}">${m}</span>`; }).join('')}</div>`; }
function groupes(P){ return `<div class="groupes"><span><b style="background:#dbeafe">GS</b> ${P.sujet}</span><span><b style="background:#fde2e4">V</b> ${P.forme}</span><span><b style="background:#e6f4ea">GV</b> ${P.forme} ${P.reste.replace(/\.$/, '')}</span></div>`; }

/* ---------- la leçon (d'après les fiches C57 et G5 de la classe de Salma) ---------- */
const EX = lis("[Le petit garçon] {lit|lire|lira|lu} un roman d'aventures.");
const DIAPOS = [
  { titre:'Le mot qui dort', html:() => `<div style="text-align:center;font-size:72px">😴</div>
      <p class="fleche etape" data-e="0">L'<b>infinitif</b> d'un verbe, c'est le mot que l'on retrouve dans le <b>dictionnaire</b> : <span class="pyj">dessiner</span></p>
      <p class="fleche etape" data-e="1">C'est le <b>mot qui dort</b> : il est en <b>pyjama</b> ! Il ne sait pas encore <b>qui</b> va l'habiller (la personne) ni <b>quand</b> (le temps).</p>`,
    etapes:[{ dit:'L\'infinitif d\'un verbe, c\'est le mot que l\'on retrouve dans le dictionnaire. Par exemple : dessiner.' },
      { dit:'C\'est le mot qui dort : il est en pyjama ! Il ne sait pas encore qui va l\'habiller, la personne, ni quand, le temps.' }] },
  { titre:'Le verbe s\'habille', html:() => `<p class="fleche etape" data-e="0">Quand on conjugue le verbe, il <b>s'habille</b> : il sait <b>qui</b> fait l'action et <b>quand</b>.</p>
      <div class="etape" data-e="1" style="display:grid;gap:10px;justify-items:center;margin:12px 0"><span class="pyj">dessiner</span>
      <span>je <span class="hab">dessine</span> <span class="badge">qui : je</span><span class="badge">quand : maintenant</span></span>
      <span>nous <span class="hab">dessinerons</span> <span class="badge">qui : nous</span><span class="badge">quand : demain</span></span>
      <span>tu <span class="hab">dessinais</span> <span class="badge">qui : tu</span><span class="badge">quand : avant</span></span></div>`,
    etapes:[{ dit:'Quand on conjugue le verbe, il s\'habille : il sait qui fait l\'action, et quand.' },
      { dit:'Je dessine : c\'est moi, maintenant. Nous dessinerons : c\'est nous, demain. Tu dessinais : c\'est toi, avant.' }] },
  { titre:'Déshabiller le verbe', html:() => `<p class="fleche etape" data-e="0">Pour trouver l'infinitif d'un verbe, il faut le <b>déshabiller</b> : enlever la personne et le temps.</p>
      <div class="regle etape" data-e="1">Je <span class="hab">dessine</span> sur mon cahier.<br>➜ Il faut <span class="pyj">dessiner</span> sur mon cahier.</div>
      <p class="fleche etape" data-e="2">Tu peux utiliser : <b>« Il faut… »</b>, <b>« C'est amusant de… »</b>, <b>« On doit… »</b> ou <b>« Je peux… »</b></p>`,
    etapes:[{ dit:'Pour trouver l\'infinitif d\'un verbe, il faut le déshabiller : enlever la personne et le temps.' },
      { dit:'Je dessine sur mon cahier. Il faut dessiner sur mon cahier. L\'infinitif, c\'est dessiner.' },
      { dit:'Tu peux dire : il faut, c\'est amusant de, on doit, ou je peux.' }] },
  { titre:'Radical et terminaison', html:() => `<p class="fleche etape" data-e="0">Un verbe, c'est un <b>radical</b> et une <b>terminaison</b>.</p>
      <div class="etape" data-e="1" style="display:grid;gap:8px;justify-items:center;font:800 34px 'Baloo 2'">
      <span><span style="background:#dbe4ff;border-radius:8px;padding:0 6px">dessin</span><span style="background:#d7263d;color:#fff;border-radius:8px;padding:0 6px">er</span></span>
      <span>je <span style="background:#dbe4ff;border-radius:8px;padding:0 6px">dessin</span><span style="background:#d7263d;color:#fff;border-radius:8px;padding:0 6px">e</span></span>
      <span>nous <span style="background:#dbe4ff;border-radius:8px;padding:0 6px">dessin</span><span style="background:#d7263d;color:#fff;border-radius:8px;padding:0 6px">ons</span></span></div>
      <p class="fleche etape" data-e="2">Le <b style="color:#2f3b8f">radical</b> ne bouge pas. C'est la <b>terminaison</b> qui change selon la personne et le temps.</p>`,
    etapes:[{ dit:'Un verbe, c\'est un radical et une terminaison.' }, { dit:'Dessiner : dessin, e r. Je dessine : dessin, e. Nous dessinons : dessin, o n s.' },
      { dit:'Le radical ne bouge pas. C\'est la terminaison qui change, selon la personne et le temps.' }] },
  { titre:'Trouver le verbe conjugué', html:() => `<p class="fleche etape" data-e="0">Le <b>verbe conjugué</b>, c'est le <b>seul mot qui change</b> si on change le temps de la phrase.</p>
      <div id="ph5">${phrase(EX)}</div><div class="regle etape" data-e="1">Demain, le petit garçon <b style="color:#d7263d">lira</b> un roman d'aventures.</div>
      <p class="fleche etape" data-e="2">Seul « lit » a changé : le verbe conjugué est donc <b>« lit »</b>. Son infinitif : <span class="pyj">lire</span></p>`,
    etapes:[{ dit:'Le verbe conjugué, c\'est le seul mot qui change si on change le temps de la phrase. Le petit garçon lit un roman d\'aventures.' },
      { dit:'Demain, le petit garçon lira un roman d\'aventures.' },
      { dit:'Seul lit a changé : le verbe conjugué est donc lit. Son infinitif, c\'est lire.', avant:() => { $('ph5').innerHTML = phrase(EX, { v:true }); } }] },
  { titre:'Trouver le groupe sujet', html:() => `<div id="ph6">${phrase(EX, { v:true })}</div>
      <p class="fleche etape" data-e="0">Je pose la question : <b>« Qui est-ce qui + verbe ? »</b> ➜ Qui est-ce qui lit ?</p>
      <p class="fleche etape" data-e="1">Je réponds avec <b>« C'est … qui »</b> : C'est <b>le petit garçon</b> qui lit.</p>
      <p class="fleche etape" data-e="2">Les mots entre « C'est » et « qui » forment le <b>groupe sujet</b> : « le petit garçon ».</p>`,
    etapes:[{ dit:'Je pose la question : qui est-ce qui, et le verbe. Qui est-ce qui lit ?' },
      { dit:'Je réponds avec : c\'est, qui. C\'est le petit garçon qui lit.' },
      { dit:'Les mots entre c\'est et qui forment le groupe sujet : le petit garçon.', avant:() => { $('ph6').innerHTML = phrase(EX, { v:true, gs:true }); } }] },
  { titre:'GS, V et GV : ce qu\'il faut retenir', html:() => `${phrase(EX, { v:true, gs:true, gv:true })}${groupes(EX)}
      <div class="regle etape" data-e="0">1. Je cherche le <b>verbe conjugué</b> (je change le temps).<br>2. Je pose la question <b>« Qui est-ce qui + verbe ? »</b><br>3. Je réponds <b>« C'est … qui »</b> : c'est le <b>groupe sujet</b>.<br>4. Tous les autres mots forment le <b>groupe verbal</b>.</div>
      <div class="regle etape" data-e="1">L'<b>infinitif</b>, c'est le verbe en pyjama 😴 : « Il faut <span class="pyj">lire</span> ».</div>
      <div class="actions"><button class="gros or" id="vaJouer">🌙 Je joue avec Noum !</button></div>`,
    etapes:[{ dit:'Ce qu\'il faut retenir. Un : je cherche le verbe conjugué, en changeant le temps. Deux : je pose la question, qui est-ce qui, et le verbe. Trois : je réponds, c\'est, qui : c\'est le groupe sujet. Quatre : tous les autres mots forment le groupe verbal.' },
      { dit:'Et l\'infinitif, c\'est le verbe en pyjama : il faut lire. Maintenant, à toi de jouer avec Noum !', apres:() => { if(!sv.lecon){ sv.lecon = true; sv.tickets = (sv.tickets || 0) + 1; sauve(); toast('🎟️ Un ticket pour avoir suivi la leçon !'); } } }] },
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
let P = null;   // { N, liste, k, err, nuit, n0 }
const ouvert = id => id === 1 || ((sv.niv[id - 1] || {}).e || 0) > 0;
function menu(){ P = null; tais();
  $('jeu').innerHTML = `<p class="sous" style="margin-top:6px">Chaque bonne réponse du premier coup allume une étoile dans la nuit de Noum 🌙. ${sv.lecon ? '' : '<b>Conseil : regarde d\'abord la leçon 📘.</b>'}</p>
    <div class="niveaux">${NIVEAUX.map(N => { const e = (sv.niv[N.id] || {}).e || 0, o = ouvert(N.id);
      return `<button class="niveau${o ? '' : ' ferme'}" data-n="${N.id}" ${o ? '' : 'aria-disabled="true"'}><b>${o ? '' : '🔒 '}${N.id}. ${N.nom}</b>${N.sous} · ${N.n} questions<div class="et">${'★'.repeat(e)}${'☆'.repeat(3 - e)}</div></button>`; }).join('')}</div>`;
  $('jeu').querySelectorAll('.niveau').forEach(b => b.onclick = () => { const n = +b.dataset.n; if(!ouvert(n)){ dis('Gagne d\'abord une étoile au niveau ' + (n - 1) + ' !'); return; } commence(n); });
}
function commence(n){ const N = NIVEAUX.find(x => x.id === n), liste = serie(n, (Date.now() % 100000) + n); P = { N, liste, k:0, err:0, nuit:0, n0:liste.length }; pose(); }

let fautes = 0, etape = '';
function cadreJeu(corps){ const q = P.liste[P.k];
  $('jeu').innerHTML = `<div class="partie"><div><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><b style="color:#2f3b8f">Niveau ${P.N.id} · question ${P.k + 1} / ${P.liste.length}${q.retour ? ' · 🔁 on la revoit' : ''}</b><span><button class="pill" id="relis" aria-label="Relire">🔊</button> <button class="pill" id="quitte">✕ Arrêter</button></span></div>
      <div class="prog"><i style="width:${P.k / P.liste.length * 100}%"></i></div><div id="zone" class="attente">${corps}</div><div id="apres"></div></div>
    <div class="nuit"><div class="lune">🌙</div><div class="ciel" id="ciel">${'⭐'.repeat(P.nuit)}</div><div class="cpt">${P.nuit} étoile${P.nuit > 1 ? 's' : ''}</div></div></div>`;
  $('quitte').onclick = () => menu(); $('relis').onclick = () => dis(q.dit);
  setTimeout(() => { const z = $('zone'); if(z) z.classList.remove('attente'); }, 1200); }   // le temps de lire avant de répondre

function pose(){ const q = P.liste[P.k]; fautes = 0; q.errP = false; etape = q.type === 'tout' ? 'verbe' : q.type; montre(); dis(q.dit); }
function montre(){ const q = P.liste[P.k], Q = q.P;
  if(etape === 'infinitif'){
    cadreJeu(`<p class="question">Déshabille le verbe : quel est son infinitif ?</p>${phrase(Q, q.type === 'tout' ? { v:true, gs:true } : {})}
      <div class="cad">➜ ${(q.avant || 'Il faut ')}<span class="trou">?</span> ${Q.reste}</div>
      <div class="choix">${q.choix.map(c => `<button class="gros blanc" data-c="${c}" style="border:3px solid #6f7fd0">${c}</button>`).join('')}</div>`);
    const bs = [...$('zone').querySelectorAll('[data-c]')];
    bs.forEach(b => b.onclick = () => { if(infBon(q, b.dataset.c)) return bien(); b.classList.add('faux'); mal(b.dataset.c, bs); });
  } else if(etape === 'coupe'){
    cadreJeu(`<p class="question">Touche la <b style="color:#d7263d">première lettre de la terminaison</b>.<br><small style="color:#46566e">(l'infinitif : « ${q.inf} »)</small></p>
      <div class="cad">${q.pron ? q.pron + (q.pron.endsWith('\'') ? '' : ' ') : ''}</div><div class="lettres">${q.lettres.map((l, i) => `<button data-i="${i}">${l}</button>`).join('')}</div>`);
    const bs = [...$('zone').querySelectorAll('[data-i]')];
    bs.forEach(b => b.onclick = () => { const i = +b.dataset.i; bs.forEach((x, k) => x.className = k >= i ? 'term' : 'rad');
      if(coupeBonne(q, i)) return bien(); setTimeout(() => bs.forEach(x => x.className = ''), 700); mal(i, bs); });
  } else if(etape === 'verbe'){
    cadreJeu(`<p class="question">Touche le <b style="color:#d7263d">verbe conjugué</b> : le mot qui changerait si on changeait le temps.</p>${phrase(Q, { bouton:true })}`);
    const bs = [...$('zone').querySelectorAll('[data-m]')];
    bs.forEach(b => b.onclick = () => { const i = +b.dataset.m; if(verbeBon(q, i)) return bien(); b.classList.add('faux'); mal(i, bs); });
  } else if(etape === 'sujet'){
    let choisis = [];
    const html = () => `<p class="question">Touche <b style="color:#2563eb">tous les mots du groupe sujet</b>, puis vérifie.<br><small style="color:#46566e">${Q.question}</small></p>${phrase(Q, { bouton:true, v:true, choisis })}
        <div class="actions"><button class="gros" id="verif" ${choisis.length ? '' : 'disabled'}>✔ Vérifier</button></div>`;
    const rend = () => { $('zone').innerHTML = html();
      $('zone').querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const i = +b.dataset.m; choisis = choisis.includes(i) ? choisis.filter(x => x !== i) : [...choisis, i]; rend(); });
      $('verif').onclick = () => { if(sujetBon(q, choisis)) return bien(); const r = choisis; choisis = []; rend(); mal(r, [...$('zone').querySelectorAll('button')]); }; };
    cadreJeu(''); rend();
  }
}
/* l'anti-hasard : 1re erreur = une aide et on réessaie ; 2e = on montre et on explique, et la question revient à la fin */
async function mal(rep, boutons){ const q = P.liste[P.k]; tais(); son(false); fautes++; q.errP = true;
  boutons.forEach(b => b.disabled = true);
  if(fautes === 1){ const t = aide(q, rep, etape); $('apres').innerHTML = `<div class="aide">🤔 ${t}</div>`; await dis(t); await pause(400); boutons.forEach(b => b.disabled = false); return; }
  const e = explique(q, etape), Q = q.P;
  const vis = etape === 'coupe' ? '' : etape === 'infinitif' ? `<div class="cad">➜ ${q.avant || 'Il faut '}<span class="pyj">${Q.inf}</span> ${Q.reste}</div>` : phrase(Q, { v:true, gs:etape === 'sujet' });
  $('apres').innerHTML = `<div class="expl">💡 ${e}</div>${vis}<div class="actions"><button class="gros or" id="compris">J'ai compris →</button></div>`;
  await dis(e + ' On la reverra à la fin.');
  $('compris').onclick = () => { tais(); P.liste.push({ ...q, retour:true }); suivante(); };
}
async function bien(){ const q = P.liste[P.k]; tais(); son(true);
  if(q.type === 'tout' && etape !== 'infinitif'){   // le grand défi continue : verbe → sujet → infinitif
    const fait = etape; etape = etape === 'verbe' ? 'sujet' : 'infinitif'; fautes = 0;
    await dis(fait === 'verbe' ? 'Oui, c\'est le verbe ! Maintenant, le groupe sujet.' : 'Oui, c\'est le groupe sujet ! Et l\'infinitif du verbe ?');
    montre(); return; }
  if(q.errP && !q.retour) P.err++;
  $('zone').querySelectorAll('button').forEach(b => b.disabled = true);
  if(!q.errP){ P.nuit++; sv.etoilesNuit = (sv.etoilesNuit || 0) + 1; const c = $('ciel'); if(c) c.insertAdjacentHTML('beforeend', '<span class="apparait">⭐</span>'); }
  const Q = q.P;
  $('apres').innerHTML = `<div class="bravo">${q.errP ? '👍' : '⭐ Bravo !'} ${q.rep}</div>${Q && (q.type === 'sujet' || q.type === 'tout') ? phrase(Q, { v:true, gs:true, gv:q.type === 'tout' }) + (q.type === 'tout' ? groupes(Q) : '') : ''}`;
  await dis((q.errP ? '' : 'Bravo ! ') + q.rep.replace(/ · /g, '. ').replace(/GS/, 'Groupe sujet').replace(/ V :/, ' Verbe :').replace(/GV/, 'Groupe verbal'));
  await pause(700); suivante(); }
function suivante(){ P.k++; if(P.k < P.liste.length) pose(); else fin(); }
function fin(){
  const N = P.N, st = etoiles(P.err, P.n0), av = (sv.niv[N.id] || {}).e || 0, gain = Math.max(0, st - av);
  sv.niv[N.id] = { e:Math.max(av, st), d:Date.now() }; sv.tickets = (sv.tickets || 0) + gain; sauve();
  $('jeu').innerHTML = `<div class="fin"><h2 style="font-family:'Baloo 2';color:#2f3b8f;margin:6px 0">Bravo ${joueur} ! Niveau ${N.id} réussi !</h2><div class="et">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</div>
    <p style="font-size:19px">Tu as allumé ${P.nuit} étoile${P.nuit > 1 ? 's' : ''} dans la nuit de Noum 🌙. ${gain ? '🎟️ +' + gain + ' ticket' + (gain > 1 ? 's' : '') + ' pour Serpent Légendes.' : ''}</p>
    <div class="actions">${N.id < NIVEAUX.length ? `<button class="gros or" id="suivant">➡️ Niveau ${N.id + 1}</button>` : ''}<button class="gros" id="rejouer">🔁 Rejouer</button><button class="gros blanc" id="niveaux">🌙 Les niveaux</button></div></div>`;
  dis(`Bravo ! Tu as réussi le niveau ${N.id}, avec ${st} étoile${st > 1 ? 's' : ''} !` + (st < 3 ? ' Rejoue pour avoir trois étoiles.' : ''));
  if($('suivant')) $('suivant').onclick = () => commence(N.id + 1);
  $('rejouer').onclick = () => commence(N.id); $('niveaux').onclick = menu; P = null;
}

/* ---------- les onglets ---------- */
function onglet(n){ $('o-lecon').classList.toggle('on', n === 'lecon'); $('o-jeu').classList.toggle('on', n === 'jeu'); $('z-lecon').hidden = n !== 'lecon'; $('z-jeu').hidden = n !== 'jeu'; tais();
  if(n === 'jeu') menu(); else montreDiapo(d); }
$('o-lecon').onclick = () => onglet('lecon'); $('o-jeu').onclick = () => onglet('jeu');
if(sv.lecon) onglet('jeu'); else montreDiapo(0);
window.__noum = { get sv(){ return sv; }, get P(){ return P; }, get etape(){ return etape; }, commence, menu, onglet, montreDiapo, TOUTES };
