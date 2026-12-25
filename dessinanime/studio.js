/* Le studio « Nos voix en derja » (23/12) : enregistrer chaque réplique des Aventuriers du Jasmin et l'entendre aussitôt dans le film. */
import { EPISODES } from './repliques.js?v=3';
import { Lecteur, contexte, nettoie, sonVoix } from './lecteur.js?v=1';
const $ = id => document.getElementById(id), API = '/api/cinema_voix.php', FAMILLE = ['Anis', 'Imen', 'Essil', 'Salma', 'Amine'];
const lit = (k, d) => { try{ return localStorage.getItem(k) || d; }catch(e){ return d; } }, note = (k, v) => { try{ localStorage.setItem(k, v); }catch(e){} };
let voix = { tn:{}, fr:{}, ar:{} }, Q = new URLSearchParams(location.search), ep = EPISODES[Math.max(0, Math.min(EPISODES.length - 1, +(Q.get('ep') || lit('jasmin-studio-ep', 1)) - 1))], langue = Q.get('film') ? 'fr' : 'tn', qui = lit('jasmin-studio-qui', 'Anis'), prise = null;
const ETAT = { charge:'Je prépare les voix…', pret:'', erreur:'Les sons ne répondent pas. Vérifie Internet et recharge la page.' };
const lecteur = new Lecteur($('film'), k => { $('etat').textContent = ETAT[k] || ''; });
const LANG = [['tn', '🎙️ Nos voix'], ['ar', 'العربية'], ['fr', 'Français']];
const fait = e => e.lignes.filter(l => voix.tn[l.id]).length;

async function relit(){ const r = await fetch(API + '?liste=1', { credentials:'same-origin', cache:'no-store' }); if(!r.ok) throw new Error('Le serveur ne répond pas.'); const j = await r.json(); for(const k of ['tn', 'fr', 'ar']) voix[k] = Object.assign({}, j.voix[k]); }
function tetes(){
  $('eps').innerHTML = EPISODES.map(e => `<button data-ep="${e.n}" aria-pressed="${e === ep}">Épisode ${e.n}<small>${fait(e)} / ${e.lignes.length} ${fait(e) === e.lignes.length ? '✅' : '🎙️'}</small></button>`).join('');
  $('qui').innerHTML = FAMILLE.map(n => `<button data-qui="${n}" aria-pressed="${n === qui}">${n}</button>`).join('');
  const dispo = l => l === 'tn' || ep.lignes.some(x => voix[l][x.id]);
  if(!dispo(langue)) langue = 'tn';
  $('langues').innerHTML = ep.film ? LANG.filter(([k]) => dispo(k)).map(([k, n]) => `<button data-langue="${k}" aria-pressed="${k === langue}"${k === 'ar' ? ' lang="ar"' : ''}>${n}</button>`).join('') : '';
  $('titre').textContent = `Épisode ${ep.n} · ${ep.titre}`; $('essai').hidden = !ep.essai; $('essai').textContent = ep.essai || '';
  $('vide').hidden = !!ep.film; $('vide').textContent = '🎬 Le film de cet épisode n’est pas encore fait.';
}
const dansFilm = l => ep.film && l.f > 0;
const moment = l => { const s = ep.lignes.filter(x => x.scene === l.scene); return [Math.max(0, s[0].t - 1.5), s[s.length - 1].f + 1.5]; };
function boutons(l){ const v = voix.tn[l.id];
  return `<button class="rouge" data-rec>${v ? '↺ Refaire' : '🎙️ Enregistrer'}</button>${v ? `<button data-ecoute>▶ Écouter</button><button data-enleve aria-label="Enlever cet enregistrement">🗑️</button>` : ''}${dansFilm(l) ? '<button data-scene>🎬 Dans le film</button>' : ''}`; }
function carte(l){ const v = voix.tn[l.id];
  return `<article class="l${v ? ' ok' : ''}" data-id="${l.id}"><div class="h"><img src="/jeux/avatars/${l.qui.toLowerCase()}.webp" alt=""><div><b>${l.qui}</b><small>${v ? `✅ enregistré${v.de ? ' par ' + v.de.replace(/[<&]/g, '') : ''}` : 'à enregistrer'}</small></div></div>
    <p class="tn" lang="ar-TN">${l.tn}</p><p class="fr">${l.fr}</p><div class="a">${boutons(l)}</div><p class="err" role="alert" hidden></p></article>`; }
function liste(){ let h = '', sc = 0; for(const l of ep.lignes){ if(l.scene !== sc){ sc = l.scene; h += `<h3><span>Scène ${sc} · ${l.titre}</span></h3>`; } h += carte(l); } $('liste').innerHTML = h; }
function redessine(l){ const a = document.querySelector(`[data-id="${l.id}"]`); if(a) a.outerHTML = carte(l); }
function film(){ if(ep.film) return lecteur.charge(ep, langue, voix); lecteur.v.pause(); }
function erreur(id, m){ const p = document.querySelector(`[data-id="${id}"] .err`); if(p){ p.textContent = m; p.hidden = !m; } }

document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if(!b) return; const d = b.dataset;
  if(d.ep){ if(prise) return; ep = EPISODES[d.ep - 1]; note('jasmin-studio-ep', d.ep); tetes(); liste(); film(); return; }
  if(d.qui){ qui = d.qui; note('jasmin-studio-qui', qui); tetes(); return; }
  if(d.langue){ langue = d.langue; tetes(); film(); return; }
  const a = b.closest('[data-id]'); if(!a) return; const l = ep.lignes.find(x => x.id === a.dataset.id);
  if('scene' in d){ if(langue !== 'tn'){ langue = 'tn'; tetes(); film(); } $('film').scrollIntoView({ block:'center', behavior:'smooth' }); lecteur.joue(...moment(l)); return; }
  if('ecoute' in d){ contexte(); try{ joueSeul(await sonVoix('tn', l.id, voix.tn[l.id].ts)); }catch(x){ erreur(l.id, 'Le son n’arrive pas.'); } return; }
  if('enleve' in d){ if(!confirm('Enlever cet enregistrement ?')) return; try{ await envoie({ action:'enleve', id:l.id }); await relit(); redessine(l); tetes(); film(); }catch(x){ erreur(l.id, x.message); } return; }
  if('rec' in d && !prise) enregistre(l, a);
});
let seul = null;
function joueSeul(buf){ try{ seul && seul.stop(); }catch(e){} lecteur.v.pause(); const c = contexte(); seul = c.createBufferSource(); seul.buffer = buf; seul.connect(c.destination); seul.start(); }
async function envoie(d){ let f = d; if(!(d instanceof FormData)){ f = new FormData(); for(const k in d) f.append(k, d[k]); }
  const r = await fetch(API, { method:'POST', body:f, credentials:'same-origin' }).catch(() => { throw new Error('Pas d’Internet : l’enregistrement n’est pas parti. Réessaie.'); }); const j = await r.json().catch(() => ({})); if(!r.ok) throw new Error(j.error || 'Le serveur ne répond pas.'); return j; }
const attend = ms => new Promise(r => setTimeout(r, ms));

async function enregistre(l, a){
  prise = l.id; lecteur.v.pause(); try{ seul && seul.stop(); }catch(e){} erreur(l.id, ''); contexte();
  const zone = a.querySelector('.a'), fini = () => { prise = null; redessine(l); };
  let flux;
  try{
    if(!navigator.mediaDevices || !window.MediaRecorder) throw new Error('Cette tablette ne sait pas enregistrer ici.');
    try{ flux = await navigator.mediaDevices.getUserMedia({ audio:{ echoCancellation:true, noiseSuppression:true, autoGainControl:true } }); }catch(e){ throw new Error('Le micro n’est pas autorisé : il faut dire « Autoriser » quand la tablette le demande.'); }
    a.classList.add('en');
    for(const n of [3, 2, 1]){ zone.innerHTML = `<span class="dec" role="status">${n}</span>`; await attend(700); }
    const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
    const r = new MediaRecorder(flux, type ? { mimeType:type } : undefined), bouts = [], but = l.f > l.t ? l.f - l.t : 4, t0 = performance.now();
    zone.innerHTML = `<button class="rouge" data-stop>⏹ Fini</button><span class="jauge"><i></i></span><span class="duree"></span>`;
    const i = zone.querySelector('.jauge i'), du = zone.querySelector('.duree');
    const blob = await new Promise((ok, ko) => {
      const tic = setInterval(() => { const s = (performance.now() - t0) / 1000; i.style.width = Math.min(100, s / but * 100) + '%'; i.style.background = s > but * 1.25 ? '#ffc93c' : '#ff8f8f'; du.textContent = `${s.toFixed(0)} s · dans le film : ${but.toFixed(0)} s`; if(s > 11.5 && r.state === 'recording') r.stop(); }, 100);
      r.ondataavailable = ev => { if(ev.data && ev.data.size) bouts.push(ev.data); };
      r.onerror = () => { clearInterval(tic); ko(new Error('Le micro s’est arrêté. Recommence.')); };
      r.onstop = () => { clearInterval(tic); ok(new Blob(bouts, { type:r.mimeType || type || 'audio/webm' })); };
      zone.querySelector('[data-stop]').onclick = () => { if(r.state === 'recording') r.stop(); };
      r.start();
    });
    flux.getTracks().forEach(t => t.stop()); flux = null; zone.innerHTML = '<span role="status">Je prépare ta voix…</span>';
    await choisit(l, zone, blob, but);
  }catch(x){ if(flux) flux.getTracks().forEach(t => t.stop()); fini(); erreur(l.id, x.message || 'Recommence.'); return; }
  fini(); tetes();
}
/* Réécouter, voix d'enfant ou non, garder ou refaire */
async function choisit(l, zone, blob, but){
  let enfant = false, son = await nettoie(blob, false); const petit = l.qui === 'Amine' || l.qui === 'Salma' || l.qui === 'Essil';
  const joue = async () => { const c = contexte(), b = await son.wav.arrayBuffer(); joueSeul(await new Promise((ok, ko) => c.decodeAudioData(b, ok, ko))); };
  await new Promise(fin => {
    const dessine = () => { const long = son.dur - but;
      zone.innerHTML = `<button data-x="joue">▶ Réécouter</button>${petit ? `<button data-x="enfant" aria-pressed="${enfant}">🧒 Voix d’enfant</button>` : ''}<button class="vert" data-x="garde">✅ Garder</button><button data-x="non">✕ Annuler</button><span>${son.dur.toFixed(1)} s${long > 1 && l.f ? ' · un peu long pour le film, essaie plus vite' : ''}</span>`; };
    dessine(); joue();
    zone.onclick = async e => { const b = e.target.closest('[data-x]'); if(!b) return; e.stopPropagation(); const x = b.dataset.x;
      if(x === 'joue') joue();
      if(x === 'enfant'){ enfant = !enfant; son = await nettoie(blob, enfant); dessine(); joue(); }
      if(x === 'non'){ try{ seul.stop(); }catch(_){} fin(); }
      if(x === 'garde'){ b.disabled = true; b.textContent = '⏳'; const f = new FormData(); f.append('action', 'ajoute'); f.append('id', l.id); f.append('de', qui); f.append('dur', son.dur); f.append('audio', son.wav, l.id + '.wav');
        try{ await envoie(f); await relit(); fin(); film(); }catch(y){ erreur(l.id, y.message); b.disabled = false; b.textContent = '✅ Garder'; } }
    };
  });
  zone.onclick = null;
}
window.addEventListener('beforeunload', e => { if(prise) e.preventDefault(); });
window.__studio = { lecteur, get voix(){ return voix; } };
(async () => { tetes(); liste(); try{ await relit(); }catch(e){ $('etat').textContent = ETAT.erreur; } tetes(); liste(); film(); })();
