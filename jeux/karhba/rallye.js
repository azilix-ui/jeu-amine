/* Karhba — le Grand Rallye rigolo : le salon (créer, code, inviter, comme à Zarbia), la course en ligne (api/karhba.php) ou seul contre la machine.
   Chaque tablette conduit sa voiture et envoie sa position 7 fois par seconde ; les autres voitures sont dessinées un peu en avance sur leur dernière position. */
import { SEG } from './regles.js';
import { km } from './parcours.js';
const API = new URL('../../api/karhba.php', import.meta.url).href, $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
export const PEINTURES = ['rouge', 'bleu', 'jaune', 'vert', 'blanc', 'violet'];
function delai(){ try{ return AbortSignal.timeout(5000); }catch(e){ const c = new AbortController(); setTimeout(() => c.abort(), 5000); return c.signal; } }
async function post(d){ const f = new FormData(); for(const k in d) f.append(k, typeof d[k] === 'object' ? JSON.stringify(d[k]) : d[k]); const r = await fetch(API, { method:'POST', body:f, credentials:'same-origin', signal:delai() }); const j = await r.json().catch(() => ({ error:'Le serveur ne répond pas.' })); if(!r.ok) throw new Error(j.error || 'Erreur'); return j; }
async function get(q){ const r = await fetch(API + '?' + new URLSearchParams(q), { credentials:'same-origin', cache:'no-store', signal:delai() }); const j = await r.json().catch(() => ({})); if(!r.ok) throw new Error(j.error || 'Erreur'); return j; }
function clientId(){ let c = null; try{ c = localStorage.getItem('karhba-client'); }catch(e){} if(!c || !/^[a-z0-9]{8,20}$/.test(c)){ c = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); try{ localStorage.setItem('karhba-client', c); }catch(e){} } return c; }

export class Rallye {
  /** o : { joueur(), tete(nom), ecran(id), menu(), lance(options), dit(fr, ar), choisit(), demo } */
  constructor(o){ this.o = o; this.client = clientId(); this.code = null; this.room = null; this.host = null; this.online = []; this.status = 'menu'; this.duree = 180; this.manche = 0;
    if(window.APPLI) return;   // 26/12 : l'appli installée joue sans serveur (pas de salon, le rallye se fait contre la machine)
    this.hello(); setInterval(() => this.hello(), 4000);
    addEventListener('pagehide', () => { if(this.code && this.status === 'salon') try{ const f = new FormData(); f.append('action', 'quitte'); f.append('code', this.code); f.append('client', this.client); navigator.sendBeacon(API, f); }catch(e){} }); }
  async hello(){ if(window.APPLI) return; const nom = this.o.joueur(); if(!nom || document.hidden) return;
    try{ const r = await post({ action:'hello', client:this.client, name:nom, tete:this.o.tete(nom), status:this.status, code:this.code || '' }); this.online = r.online || []; (r.invites || []).forEach(i => this.invitation(i)); if(this.status === 'salon') this.rend(); }catch(e){} }
  invitation(i){ if(this.status === 'joue' || this.code === i.code) return; const d = $('invit'); d.innerHTML = `${i.tete ? `<img src="${esc(i.tete)}" alt="">` : '🏎️'}<b>${esc(i.name)} t'invite au Grand Rallye !</b><button class="pill go" id="invOk">Rejoindre</button><button class="pill" id="invNo" aria-label="Non merci">✕</button>`; d.hidden = false;
    this.o.dit(`${i.name} t'invite au grand rallye !`, 'دَعْوَةٌ إِلَى الرَّالِي الكَبِير!'); $('invOk').onclick = () => { d.hidden = true; this.rejoindre(i.code); }; $('invNo').onclick = () => { d.hidden = true; }; clearTimeout(this.invT); this.invT = setTimeout(() => { d.hidden = true; }, 30000); }
  async ouvre(){ if(!this.o.joueur()){ await this.o.choisit(); if(!this.o.joueur()) return; } this.status = 'salon'; this.o.ecran('salon'); this.dernier = ''; this.rend(); this.hello(); }
  erreur(e){ $('salonErr').textContent = e.message || 'Le serveur ne répond pas.'; $('salonErr').hidden = false; clearTimeout(this.errT); this.errT = setTimeout(() => { $('salonErr').hidden = true; }, 5000); }
  quitteSalon(){ if(this.code) post({ action:'quitte', code:this.code, client:this.client }).catch(() => {}); this.code = null; this.room = null; this.status = 'menu'; clearInterval(this.poll); this.o.menu(); }
  prend(r){ if(r.now) this.decal = r.now - Date.now(); this.room = r.state; this.host = r.host; }
  moi(){ const nom = this.o.joueur(); return { client:this.client, name:nom, tete:this.o.tete(nom) }; }
  async cree(){ try{ const r = await post(Object.assign({ action:'create', duree:this.duree }, this.moi())); this.code = r.code; this.manche = 0; this.prend(r); this.attend(); this.rend(); this.hello(); }catch(e){ this.erreur(e); } }
  async rejoindre(code){ if(!this.o.joueur()){ await this.o.choisit(); if(!this.o.joueur()) return; } this.status = 'salon'; this.o.ecran('salon'); try{ const r = await post(Object.assign({ action:'join', code }, this.moi())); this.code = code; this.manche = r.state.manche || 0; this.prend(r); this.attend(); this.rend(); this.hello(); }catch(e){ this.rend(); this.erreur(e); } }
  attend(){ clearInterval(this.poll); this.poll = setInterval(async () => { if(!this.code || this.status !== 'salon') return; try{ this.prend(await get({ action:'room', code:this.code })); if(!this.room.joueurs.some(j => j.client === this.client)){ this.code = null; this.room = null; clearInterval(this.poll); } else if(this.room.etat === 'jeu' && this.room.manche > this.manche) return this.commence(); this.rend(); }catch(e){} }, 1000); }
  gens(L, f){ return `<div class="gens">${L.map(f).join('')}</div>`; }
  rend(){ const s = this.room, tete = t => t ? `<img src="${esc(t)}" alt="">` : '🙂'; let h;
    const durees = d => `<div class="opts">${[180, 300].map(n => `<button class="opt ${d === n ? 'on' : ''}" data-duree="${n}">⏱️ ${n / 60} minutes</button>`).join('')}</div>`;
    if(window.APPLI) h = `<h2>Combien de temps ?</h2>${durees(this.duree)}<div class="opts"><button class="pill go gros px" data-act="seul">GO !</button></div>`;
    else if(!s){ const L = this.online.filter(g => g.status !== 'joue'); h = `<h2>1. Combien de temps ?</h2>${durees(this.duree)}
      <h2>2. Avec qui ?</h2><div class="opts"><button class="pill go" data-act="cree">🌍 Créer un rallye en ligne</button><button class="pill or" data-act="seul">🤖 Seul contre la machine</button></div>
      <h2>Rejoindre avec un code</h2><div class="opts"><input id="sCode" maxlength="4" placeholder="ABCD" autocomplete="off" autocapitalize="characters" aria-label="Le code du rallye"><button class="pill" data-act="code">Rejoindre</button></div>
      <h2>Sur Karhba en ce moment</h2>${L.length ? this.gens(L, g => `<span class="g">${tete(g.tete)}<b>${esc(g.name)}<small>${g.code ? 'dans le rallye ' + esc(g.code) : 'au menu'}</small></b></span>`) : '<p>Personne d\'autre pour l\'instant. Demande à ton frère ou à ta sœur d\'ouvrir Karhba sur sa tablette !</p>'}`; }
    else { const hote = this.host === this.client, L = this.online.filter(g => g.status !== 'joue' && !s.joueurs.some(j => j.client === g.client)), h0 = (s.joueurs.find(j => j.client === this.host) || {}).nom || 'le créateur';
      h = `<p class="code">Code du rallye : <b>${esc(this.code)}</b></p><h2>Les pilotes (${s.joueurs.length} / 6)</h2>${this.gens(s.joueurs, (j, i) => `<span class="g" style="border-color:var(--${PEINTURES[i]})">${tete(j.tete)}<b>${esc(j.nom)}<small>voiture ${({ rouge:'rouge', bleu:'bleue', jaune:'jaune', vert:'verte', blanc:'blanche', violet:'violette' })[PEINTURES[i]]}</small></b></span>`)}
      ${L.length ? `<h2>Inviter</h2>${this.gens(L, g => `<button class="g" data-inv="${esc(g.client)}">${tete(g.tete)}<b>${esc(g.name)}<small>${(this.invites || {})[g.client] ? '✔ invité' : '✉️ inviter'}</small></b></button>`)}` : ''}
      ${hote ? `<h2>Durée</h2>${durees(s.duree)}<button class="pill go gros px" data-act="go" ${s.joueurs.length < 2 ? 'disabled' : ''}>GO !</button>${s.joueurs.length < 2 ? '<p>Il faut au moins deux pilotes : invite quelqu\'un ou donne le code.</p>' : ''}` : `<p>⏱️ ${s.duree / 60} minutes. C'est ${esc(h0)} qui lance le rallye…</p>`}`; }
    if(h === this.dernier) return; const v = $('sCode') && $('sCode').value, foc = document.activeElement && document.activeElement.id === 'sCode'; this.dernier = h; $('salonCorps').innerHTML = h; if(v && $('sCode')){ $('sCode').value = v; if(foc) $('sCode').focus(); } }
  async clic(e){ const b = e.target.closest('button'); if(!b || b.disabled) return; const a = b.dataset.act;
    try{ if(b.dataset.duree){ const d = +b.dataset.duree; if(this.room) this.prend(await post({ action:'update', code:this.code, client:this.client, duree:d })); else this.duree = d; this.rend(); }
      else if(b.dataset.inv){ await post(Object.assign({ action:'invite', to:b.dataset.inv, code:this.code }, this.moi())); (this.invites = this.invites || {})[b.dataset.inv] = 1; this.rend(); }
      else if(a === 'cree') await this.cree(); else if(a === 'code'){ const c = $('sCode').value.trim().toUpperCase(); if(c.length === 4) await this.rejoindre(c); }
      else if(a === 'seul'){ this.status = 'joue'; this.o.lance({ duree:this.duree, seed:(Math.random() * 1e9) | 0 }); }
      else if(a === 'go'){ b.disabled = true; this.prend(await post({ action:'update', code:this.code, client:this.client, etat:'jeu' })); this.commence(); } }catch(err){ this.dernier = ''; this.rend(); this.erreur(err); } }
  /* ---------- la course en ligne ---------- */
  commence(){ const s = this.room; if(this.status === 'joue') return; this.status = 'joue'; this.manche = s.manche; this.since = 0; this.sort = []; this.finis = {}; this.vu = {}; this.okT = performance.now();
    const autres = s.joueurs.map((j, i) => ({ n:j.nom, tete:j.tete, client:j.client, coul:PEINTURES[i], place:i, net:true })).filter(a => a.client !== this.client), place = s.joueurs.findIndex(j => j.client === this.client);
    this.C = this.o.lance({ duree:s.duree, seed:s.seed, autres, place, coul:PEINTURES[place], t0:s.t0 - (this.decal || 0) }); this.boucle(this.C); }
  async boucle(C){ const now = () => performance.now(), t00 = now();
    while(this.C === C && this.status === 'joue'){ const t = now(), M = C.moi, X = M.fx, e = this.sort; this.sort = [];
      const p = [Math.round(M.d), +M.x.toFixed(2), Math.round(M.v), (X.geant > 0 ? 1 : 0) + (X.fusee > 0 ? 2 : 0) + (X.escargot > 0 ? 4 : 0) + (X.bulle ? 8 : 0) + (M.air > 0 ? 16 : 0) + (X.envers > 0 ? 32 : 0)];
      try{ const r = await post({ action:'sync', code:this.code, client:this.client, since:this.since, msgs:{ g:this.manche, p, e } }); this.okT = now(); if(this.since) r.msgs.forEach(m => this.recoit(C, m)); this.since = r.id || 1; }catch(err){ this.sort = e.concat(this.sort); }
      if(now() - this.okT < 2500) C.rivaux.forEach(r => { if(!r.parti && now() - Math.max(t00 + 9000, this.vu[r.client] || 0) > 15000) this.part(C, r, 'ne répond plus'); }); else if(now() - this.okT > 4000 && !this.lent){ this.lent = 1; this.o.message('📶 …'); setTimeout(() => { this.lent = 0; }, 6000); }
      const w = 140 - (now() - t); await new Promise(z => setTimeout(z, Math.max(20, w))); } }
  recoit(C, m){ const r = C.rivaux.find(r => r.client === m.c); if(!r || m.m.g !== this.manche) return; const t = performance.now(); this.vu[m.c] = t; if(m.m.p && Array.isArray(m.m.p)){ const [d, x, v, f] = m.m.p; r.cible = { d, x, v, t }; if(!r.vu){ r.vu = 1; r.d = d; r.x = x; } r.fl = f; }
    (m.m.e || []).forEach(e => { if(e.k === 'part') this.part(C, r, 'est parti'); else if(e.k === 'fini'){ r.fini = C.t; r.final = e.d; } else this.o.effet(C, r, e); }); }
  /** entre deux nouvelles : on prolonge la vitesse, et on rattrape l'écart en douceur */
  avance(C, dt){ const t = performance.now(); C.rivaux.forEach(r => { if(!r.net || !r.cible) return; if(r.parti || r.final){ if(r.final) r.d = Math.max(r.d, r.final); return; } const but = r.cible.d + r.cible.v * Math.min(.8, (t - r.cible.t) / 1000 + .07); r.v = r.cible.v; r.d += r.v * dt; r.d += (but - r.d) * Math.min(1, dt * 5); r.x += (r.cible.x - r.x) * Math.min(1, dt * 9); }); }
  part(C, r, q){ if(r.parti) return; r.parti = true; this.o.message(`${r.n} ${q}`); }
  envoie(e){ if(this.C) this.sort.push(e); }
  async partir(){ const C = this.C; if(C){ const d = { action:'sync', code:this.code, client:this.client, since:this.since || 1, msgs:{ g:this.manche, e:[{ k:'part' }] } }; this.C = null; post(d).catch(() => {}); post({ action:'quitte', code:this.code, client:this.client }).catch(() => {}); } this.code = null; this.room = null; this.status = 'menu'; clearInterval(this.poll); }
  /** la fin : on attend le résultat de chacun (6 secondes au plus) */
  async fin(C){ this.envoie({ k:'fini', d:Math.round(C.moi.d) }); const t = performance.now(); while(performance.now() - t < 6000 && C.rivaux.some(r => !r.parti && !r.final)) await new Promise(z => setTimeout(z, 200)); await new Promise(z => setTimeout(z, 400)); this.C = null; }
  async revanche(){ if(!this.code){ this.status = 'salon'; this.o.ecran('salon'); this.dernier = ''; return this.rend(); } this.status = 'salon'; this.o.ecran('salon'); if(this.host === this.client) try{ this.prend(await post({ action:'update', code:this.code, client:this.client, etat:'attente' })); }catch(e){} this.dernier = ''; this.attend(); this.rend(); }
  resultats(C, nom){ const M = C.moi; return [{ n:nom, moi:true, km:km(C, M.d), coul:C.coul || 'rouge' }, ...C.rivaux.map(r => ({ n:r.n, tete:r.tete, coul:r.coul, parti:r.parti, km:Math.max(0, (r.final || r.d) - r.dep) / 180000 }))].sort((a, b) => (!!a.parti - !!b.parti) || b.km - a.km); }
}
