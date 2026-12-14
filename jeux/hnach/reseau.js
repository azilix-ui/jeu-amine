/* Hnach en ligne (04/12, demande du papa) : le salon (qui est là, inviter, créer ou rejoindre une partie) et la partie entre tablettes.
   Serveur : api/hnach.php (copie de l'Arène : il ne fait que passer les messages).
   - La tablette qui a créé la partie (l'hôte) fait le monde : les machines, les perles, les bonus, les chutes, les renaissances, la fin.
     Toutes les 130 ms elle envoie l'état : les têtes des serpents (et leur masse, leur bonus…), les perles ajoutées et mangées,
     les bonus au sol, les événements (chutes, bonus pris, encerclements, tempête, fin).
   - Chaque autre tablette conduit son serpent elle-même (on le sent tourner tout de suite) et envoie sa position toutes les 130 ms ;
     chez l'hôte, ce serpent va vers cette position (s.cible). Les autres serpents vont vers là où l'hôte les a vus, leur corps suit.
   - Au départ, 2 secondes de « 3, 2, 1 » : le temps que toutes les tablettes soient branchées (aucune perle ne change avant). */
const API = new URL('../../api/hnach.php', import.meta.url).href;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
function delai(){ try{ return AbortSignal.timeout(5000); }catch(e){ const c = new AbortController(); setTimeout(() => c.abort(), 5000); return c.signal; } }
async function post(data){ const f = new FormData(); for(const k in data) f.append(k, typeof data[k] === 'object' ? JSON.stringify(data[k]) : data[k]);
  const r = await fetch(API, { method:'POST', body:f, credentials:'same-origin', signal:delai() }); const j = await r.json().catch(() => ({ error:'Le serveur ne répond pas.' })); if(!r.ok) throw new Error(j.error || 'Erreur'); return j; }
async function get(q){ const r = await fetch(API + '?' + new URLSearchParams(q), { credentials:'same-origin', cache:'no-store', signal:delai() }); const j = await r.json().catch(() => ({})); if(!r.ok) throw new Error(j.error || 'Erreur'); return j; }
function clientId(){ let c = null; try{ c = localStorage.getItem('hnach-client'); }catch(e){} if(!c || !/^[a-z0-9]{8,20}$/.test(c)){ c = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); try{ localStorage.setItem('hnach-client', c); }catch(e){} } return c; }
export const MODES_LIGNE = { rigolo:['🎪 Rigolo', 'Les bonus drôles, on repart si on tombe'], classique:['🌙 Classique', 'Une seule vie, 5 minutes'], equipes:['👫 Équipes', 'Les bleus contre les rouges'], tempete:['🌪️ La tempête', 'Le dernier debout gagne'] };

export class Reseau {
  // o : { joueur(), moiInfo(), montre(id), menu(), message(t), modal(h), SON, partie(cfg) → G, quitter() }
  constructor(o){ this.o = o; this.client = clientId(); this.code = null; this.room = null; this.host = null; this.online = []; this.status = 'menu'; this.since = 0; this.enJeu = false; this.sortants = [];
    this.hello(); setInterval(() => this.hello(), 4000); }
  get hote(){ return this.host === this.client; }

  /* ---------- le salon ---------- */
  async hello(){
    const nom = this.o.joueur(); if(!nom || document.hidden) return;
    try{ const m = this.o.moiInfo(); const r = await post({ action:'hello', client:this.client, name:nom, tete:m.tete, status:this.status, code:this.code || '' });
      this.online = r.online || []; (r.invites || []).forEach(i => this.invitation(i));
      if(this.status === 'salon' && !this.enJeu){ if(this.room) this.rendSalle(); else this.rendSalon(); } }catch(e){}
  }
  invitation(i){ if(this.enJeu || this.code === i.code) return; const d = $('invit');
    d.innerHTML = `<div class="carte" style="display:flex;gap:10px;align-items:center;margin:0;flex-wrap:wrap">${i.tete ? `<img src="${esc(i.tete)}" alt="" style="width:48px;height:48px;border-radius:50%;object-fit:cover">` : '🐍'}<b style="flex:1">${esc(i.name)} t'invite à jouer à Hnach !</b><button class="pill go" id="invOk">🐍 Rejoindre</button><button class="pill" id="invNo">✕</button></div>`;
    d.classList.add('on'); this.o.SON.bonus(); $('invOk').onclick = () => { d.classList.remove('on'); this.ouvreSalon(); this.rejoindre(i.code); }; $('invNo').onclick = () => d.classList.remove('on'); setTimeout(() => d.classList.remove('on'), 30000); }
  ouvreSalon(){ this.status = 'salon'; this.o.montre('salon'); $('salonRetour').onclick = () => this.quitteSalon(); if(this.room) this.rendSalle(); else this.rendSalon(); this.hello(); }
  quitteSalon(){ this.status = 'menu'; this.code = null; this.room = null; clearInterval(this.poll); this.o.menu(); }
  rendSalon(){
    const gens = this.online.filter(g => g.status !== 'joue');
    $('salonCorps').innerHTML = `<h2>Créer une partie</h2><p style="margin:0 0 10px">Tu crées la partie, puis tu invites ta famille (ou tu leur donnes le code). Chacun joue sur sa tablette.</p>
      <button class="grand" id="sCree">🐍 Créer une partie</button>
      <h2 style="margin-top:20px">Rejoindre avec un code</h2><div style="display:flex;gap:10px;flex-wrap:wrap"><input id="sCode" maxlength="4" placeholder="ABCD" autocomplete="off" style="font:800 28px 'Baloo 2';text-transform:uppercase;width:150px;padding:6px 12px;border-radius:14px;border:3px solid #5b6cff;letter-spacing:4px;background:#0b1230;color:#fff"><button class="pill go" id="sJoin">Rejoindre</button></div>
      <h2 style="margin-top:20px">Sur Hnach en ce moment</h2>${gens.length ? `<div class="gens">${gens.map(g => `<button disabled>${g.tete ? `<img src="${esc(g.tete)}" alt="">` : '🙂'}<span>${esc(g.name)}<small>${g.status === 'salon' && g.code ? 'dans la partie ' + g.code : 'au menu'}</small></span></button>`).join('')}</div>` : '<p class="none">Personne d\'autre pour l\'instant. Demande à ton frère ou ta sœur d\'ouvrir Hnach sur sa tablette !</p>'}`;
    $('sCree').onclick = () => this.cree(); $('sJoin').onclick = () => { const c = $('sCode').value.trim().toUpperCase(); if(c.length === 4) this.rejoindre(c); };
  }
  async cree(){
    try{ const st = { etat:'attente', mode:'rigolo', bots:8, duree:240, graine:(Math.random() * 1e9) | 0, joueurs:[this.o.moiInfo()] };
      const r = await post({ action:'create', client:this.client, state:st }); this.code = r.code; this.room = st; this.host = this.client; this.status = 'salon'; this.attend(); this.rendSalle(); this.hello(); }catch(e){ this.o.message(e.message); }
  }
  async rejoindre(code){
    try{ const m = this.o.moiInfo(); const r = await post({ action:'join', code, client:this.client, name:m.nom, tete:m.tete, skin:m.skin });
      // le serveur garde le skin ; le visage (portrait « en vrai ») est rangé à part
      this.code = code; this.room = r.state; this.host = r.host; this.status = 'salon'; this.o.montre('salon'); $('salonRetour').onclick = () => this.quitteSalon();
      const j = this.room.joueurs.find(x => x.client === this.client); if(j && m.visage && !j.visage){ j.visage = m.visage; }
      this.attend(); this.rendSalle(); this.hello(); }
    catch(e){ this.o.message(e.message); }
  }
  attend(){ clearInterval(this.poll); this.poll = setInterval(async () => { if(!this.code || this.enJeu) return; try{ const r = await get({ action:'room', code:this.code }); this.room = r.state; this.host = r.host; if(r.state.etat === 'jeu') this.commence(); else this.rendSalle(); }catch(e){} }, 1500); }
  rendSalle(){
    const s = this.room, hote = this.hote; if(!s || this.enJeu) return;
    const libres = this.online.filter(g => g.status !== 'joue' && !s.joueurs.some(j => j.client === g.client));
    const on = (v, k) => s[k] === v ? ' on' : '';
    $('salonCorps').innerHTML = `<p style="margin:0">Code de la partie :</p><div class="code">${this.code}</div>
      <h2>Les joueurs (${s.joueurs.length} / 6)</h2><div class="gens">${s.joueurs.map(j => `<button disabled>${j.tete ? `<img src="${esc(j.tete)}" alt="">` : '🙂'}<span>${esc(j.nom)}<small>${j.client === this.host ? 'a créé la partie' : 'prêt'}</small></span></button>`).join('')}</div>
      ${libres.length ? `<h2 style="margin-top:16px">Inviter</h2><div class="gens">${libres.map(g => `<button data-inv="${g.client}">${g.tete ? `<img src="${esc(g.tete)}" alt="">` : '🙂'}<span>${esc(g.name)}<small>✉️ inviter</small></span></button>`).join('')}</div>` : ''}
      <h2 style="margin-top:16px">La partie : ${MODES_LIGNE[s.mode][0]}</h2>
      ${hote ? `<div class="modes" style="margin-top:8px">${Object.entries(MODES_LIGNE).map(([k, m]) => `<button class="mode${on(k, 'mode')}" data-sm="${k}"><b>${m[0]}</b><span>${m[1]}</span></button>`).join('')}</div>
        <p class="lab">Serpents de la machine</p><div class="choix">${[0, 6, 12].map(n => `<button class="pill${on(n, 'bots')}" data-sb="${n}">${n ? n : 'Aucun'}</button>`).join('')}</div>
        ${s.mode !== 'tempete' ? `<p class="lab">Durée</p><div class="choix">${[180, 240, 300].map(n => `<button class="pill${on(n, 'duree')}" data-sd="${n}">${n / 60} min</button>`).join('')}</div>` : ''}
        <button class="grand" id="sGo">▶ Commencer</button>` : `<p style="font-weight:800">${MODES_LIGNE[s.mode][1]}.<br>En attente : c'est ${esc((s.joueurs.find(j => j.client === this.host) || {}).nom || 'le créateur')} qui lance la partie…</p>`}`;
    $('salonCorps').onclick = async e => { const b = e.target.closest('button'); if(!b) return;
      if(b.dataset.inv){ const m = this.o.moiInfo(); try{ await post({ action:'invite', client:this.client, name:m.nom, tete:m.tete, to:b.dataset.inv, code:this.code }); b.querySelector('small').textContent = '✔ invité'; }catch(err){ this.o.message(err.message); } return; }
      if(!hote) return;
      if(b.dataset.sm) s.mode = b.dataset.sm; else if(b.dataset.sb) s.bots = +b.dataset.sb; else if(b.dataset.sd) s.duree = +b.dataset.sd; else if(b.id === 'sGo'){ s.etat = 'jeu'; s.graine = (Math.random() * 1e9) | 0; }
      else return;
      this.o.SON.tap();
      try{ await post({ action:'update', code:this.code, client:this.client, state:s }); }catch(err){ this.o.message(err.message); }
      if(s.etat === 'jeu') this.commence(); else this.rendSalle(); };
  }

  /* ---------- la partie ---------- */
  commence(){
    if(this.enJeu) return; this.enJeu = true; this.status = 'joue'; clearInterval(this.poll);
    const s = this.room; if(!s.joueurs.some(j => j.client === this.client)){ this.enJeu = false; this.o.message('Tu n\'es pas dans cette partie.'); return; }
    this.G = this.o.partie({ net:this, mode:s.mode, graine:s.graine, bots:s.bots, duree:s.mode === 'tempete' ? 0 : s.duree, joueurs:s.joueurs, moi:this.client, hote:this.hote });
    this.since = 0; this.sortants = []; this.connues = new Set(this.G.W.perles.keys()); this.depart = performance.now() + (this.hote ? 3200 : 0);
    this.ordre = s.joueurs.map(j => j.client); this.partis = new Set(); this.vuT = {}; const t0 = performance.now(); this.ordre.forEach(c => this.vuT[c] = t0); this.okT = t0; this.lent = false;
    this.boucle();
  }
  pret(){ return performance.now() >= this.depart; }
  async boucle(){
    while(this.enJeu){
      const t0 = performance.now(), G = this.G; let msg;
      if(this.hote) msg = this.pret() ? this.etat() : null;
      else { const m = G.moi; msg = m.vivant ? { p:[r1(m.x), r1(m.y), r2(m.a), m.veutBoost ? 1 : 0, m.n || 0, r1(m.masse)] } : {}; if(this.demande){ msg.rq = 1; this.demande = false; }
        const L = this.loc; if(L && (L.mg.length || L.bo.length || L.mort || L.bc || L.tb.length)){ msg.l = L; this.loc = null; } }
      if(this.sortants.length){ msg = msg || {}; msg.x = this.sortants; this.sortants = []; }
      try{ const r = await post({ action:'sync', code:this.code, client:this.client, since:this.since, msgs:msg || {} });
        this.okT = performance.now(); if(this.lent){ this.lent = false; this.o.message('📶 Connexion revenue !', 1500); }
        if(this.since === 0) this.since = r.id; else { this.since = r.id; const now = performance.now(); r.msgs.forEach(m => { this.vuT[m.c] = now; this.recoit(m.c, m.m); }); } }
      catch(err){ if(msg && msg.x) this.sortants = msg.x.concat(this.sortants); if(msg && msg.l) this.local(msg.l); if(this.hote && msg && msg.e) this.rattrape(msg); }
      const okIci = performance.now() - (this.okT || 0) < 2500;
      if(this.enJeu && !okIci && !this.lent && performance.now() - (this.okT || 0) > 4000){ this.lent = true; this.o.message('📶 Connexion difficile… on réessaie', 3000); }
      if(this.enJeu && okIci) for(const c of this.ordre){ if(c !== this.client && !this.partis.has(c) && performance.now() - (this.vuT[c] || 0) > 15000) this.parti(c, true); }
      const reste = 130 - (performance.now() - t0); if(reste > 0) await new Promise(r => setTimeout(r, reste));
    }
  }
  // un envoi raté : les perles qu'on croyait envoyées sont remises à envoyer
  rattrape(msg){ for(const p of msg.pa || []) this.connues.delete(p[0]); for(const id of msg.pr || []) this.connues.add(id); this.evAttente = (msg.e || []).concat(this.evAttente || []); }
  // l'hôte : l'état du monde
  etat(){
    const W = this.G.W, pa = [], pr = [];
    for(const p of W.perles.values()) if(!this.connues.has(p.id)){ this.connues.add(p.id); pa.push([p.id, Math.round(p.x), Math.round(p.y), p.v, p.c, p.s]); }
    for(const id of this.connues) if(!W.perles.has(id)){ this.connues.delete(id); pr.push(id); }
    const e = (this.evAttente || []).concat(this.ev || []); this.ev = []; this.evAttente = [];
    // toutes les 4 s, de quoi vérifier les perles (nombre et somme des numéros) ; une tablette qui n'a pas les mêmes demande la liste entière
    const ctl = (this.ctlT = (this.ctlT || 0) + 1) % 30 === 0 ? this.somme(W) : 0, tout = this.toutDemande ? [...W.perles.values()].map(p => [p.id, Math.round(p.x), Math.round(p.y), p.v, p.c, p.s]) : 0; this.toutDemande = false;
    return { ctl, tout, s:W.serpents.map(s => [s.id, r1(s.x), r1(s.y), r2(s.a), r1(s.masse), s.boost ? 1 : 0, s.vivant ? 1 : 0, s.effet || 0, s.effet ? r1(s.effetFin - W.t) : 0, s.n || 0, s.kills, Math.round(s.meilleur)]),
      pa, pr, b:W.bonus.map(b => [b.id, b.k, Math.round(b.x), Math.round(b.y)]), e, t:r2(W.t), R:Math.round(W.R), sc:W.score,
      es:W.escargot && W.t < W.escargot.fin ? [W.escargot.par.id, W.escargot.eq, r1(W.escargot.fin - W.t)] : 0, fx:W.feux && W.t < W.feux.fin ? [W.feux.par.id, r1(W.feux.fin - W.t)] : 0 };
  }
  somme(W){ let n = 0; for(const id of W.perles.keys()) n = (n + id) % 1000000007; return [W.perles.size, n]; }
  // l'hôte : les événements du monde à montrer chez les autres
  capture(evs){
    if(!this.hote) return; this.ev = this.ev || [];
    for(const e of evs){
      if(e.k === 'tombe') this.ev.push({ k:'to', id:e.s.id, par:e.par ? e.par.id : null, pq:e.pourquoi });
      else if(e.k === 'mange' && !e.s.bot) this.ev.push({ k:'mg', id:e.s.id, v:e.v });
      else if(e.k === 'bonus') this.ev.push({ k:'bo', id:e.s.id, b:e.b });
      else if(e.k === 'bouclier') this.ev.push({ k:'bc', id:e.s.id });
      else if(e.k === 'encercle') this.ev.push({ k:'en', id:e.s.id, n:e.n, pts:e.boucle.filter((v, i) => i % 4 < 2).map(Math.round) });
      else if(e.k === 'avert') this.ev.push({ k:'av' });
      else if(e.k === 'fin') this.ev.push({ k:'fin', g:e.gagnant == null ? null : typeof e.gagnant === 'object' ? e.gagnant.id : e.gagnant });
    }
    if(this.ev.length > 300) this.ev = this.ev.filter(x => x.k !== 'mg').slice(-200);
  }
  serpent(id){ return this.G.W.serpents.find(s => s.id === id); }
  // 10/12 : l'invité garde ce que son serpent a fait (perles, bonus, chute), envoyé avec sa position ; rien n'est perdu si l'envoi rate
  local(r){ const L = this.loc || (this.loc = { mg:[], bo:[], mort:null, bc:0, tb:[], n:0 });
    L.mg.push(...r.mg); L.bo.push(...r.bo); if(r.mort){ L.mort = r.mort; L.n = r.n ?? (this.G.moi.n || 0); } if(r.bc) L.bc = 1; if(r.tb != null) L.tb.push(...[].concat(r.tb)); }
  recoit(c, m){
    if(!m) return; const G = this.G, W = G.W, now = performance.now();
    for(const x of m.x || []) if(x.k === 'part') this.parti(x.client);
    if(this.hote){   // la position d'un serpent conduit par une autre tablette
      if(m.rq) this.toutDemande = true;
      const s = W.serpents.find(q => q.client === c && !q.bot);
      if(m.p && s && s.vivant && (m.p[4] || 0) === (s.n || 0)){ s.rep = { x:m.p[0], y:m.p[1], a:m.p[2], b:m.p[3], t:now }; if(m.p[5] > 0){ s.masse = m.p[5]; if(s.masse > (s.meilleur || 0)) s.meilleur = s.masse; } }   // 14/12 : le record de taille du serpent d'un invité (la fin de partie le classait au plus bas)
      // 10/12 : ce que la tablette de l'invité a décidé pour son serpent
      const L = m.l; if(L && s){
        for(const id of L.mg || []){ const p = W.perles.get(id); if(p) this.o.retirePerle(W, p); }
        for(const id of L.bo || []){ const i = W.bonus.findIndex(b => b.id === id); if(i >= 0){ const b = W.bonus.splice(i, 1)[0]; const ms = s.masse; this.o.prendBonus(W, s, b.k); if(b.k === 'pasteque') s.masse = ms; } }
        if(L.bc){ s.effet = null; }
        for(const id of L.tb || []){ const b = this.serpent(id); if(b && b.vivant && b.bot) this.o.tombe(W, b, s, 'tete'); }
        if(L.mort && s.vivant && (L.n || 0) === (s.n || 0)){ s.cible = null; s.rep = null; this.o.tombe(W, s, L.mort.par != null ? this.serpent(L.mort.par) : null, L.mort.pq); }
      }
      return;
    }
    if(c !== this.host || !m.s) return;
    this.recuT = now; this.o.pret && this.o.pret();
    if(m.tout){ for(const p of [...W.perles.values()]) this.o.retirePerle(W, p); for(const p of m.tout) this.o.posePerle(W, p[0], p[1], p[2], p[3], p[4], p[5]); this.demande = false; }
    for(const p of m.pa || []) this.o.posePerle(W, p[0], p[1], p[2], p[3], p[4], p[5]);
    for(const id of m.pr || []){ const p = W.perles.get(id); if(p) this.o.retirePerle(W, p); }
    if(m.ctl && !m.tout){ const [n, sm] = this.somme(W); if(n !== m.ctl[0] || sm !== m.ctl[1]) this.demande = true; }
    W.bonus = (m.b || []).map(([id, k, x, y]) => ({ id, k, x, y, ne:W.t }));
    W.t = m.t; W.R = m.R; W.score = m.sc || W.score;
    W.escargot = m.es ? { par:this.serpent(m.es[0]) || {}, eq:m.es[1], fin:W.t + m.es[2] } : null; W.feux = m.fx ? { par:this.serpent(m.fx[0]) || {}, fin:W.t + m.fx[1] } : null;
    for(const [id, x, y, a, masse, b, viv, eff, effR, n, kills, best] of m.s){ const s = this.serpent(id); if(!s) continue;
      s.kills = kills;
      // 10/12 : mon serpent, c'est ma tablette qui le conduit (masse, bonus, chute) ; l'hôte ne le fait renaître que s'il a changé de vie
      if(s === G.moi){ if(viv && (n || 0) !== (s.n || 0)){ s.n = n; s.masse = masse; s.effet = null; this.o.teleporte(s, x, y, a); this.o.renaitMoi(); } continue; }
      s.masse = masse; s.meilleur = Math.max(s.meilleur || 0, best, masse); s.effet = eff || null; s.effetFin = W.t + effR;
      const renait = viv && (!s.vivant || (n || 0) !== (s.n || 0));
      s.boost = !!b; s.veutBoost = !!b; s.n = n;
      if(renait) this.o.teleporte(s, x, y, a); else if(!viv) s.vivant = false;
      if(viv) s.net = { x, y, a, t:now }; }
    for(const e of m.e || []){ const s = e.id != null ? this.serpent(e.id) : null;
      if(s && s === G.moi && (e.k !== 'to' || !s.vivant)) continue;   // 10/12 : déjà montré par ma tablette (sauf une chute que l'hôte a vue : l'encerclement)
      if(e.k === 'to' && s){ s.vivant = false; if(s === G.moi) s.mortT = W.t; W.events.push({ k:'tombe', s, par:e.par != null ? this.serpent(e.par) : null, pourquoi:e.pq }); }
      else if(e.k === 'mg' && s) W.events.push({ k:'mange', s, v:e.v });
      else if(e.k === 'bo' && s) W.events.push({ k:'bonus', s, b:e.b });
      else if(e.k === 'bc' && s) W.events.push({ k:'bouclier', s });
      else if(e.k === 'en' && s) W.events.push({ k:'encercle', s, n:e.n, boucle:e.pts });
      else if(e.k === 'av') W.events.push({ k:'avert' });
      else if(e.k === 'fin'){ W.fini = true; W.gagnant = W.mode === 'equipes' ? e.g : (e.g == null ? null : this.serpent(e.g)); W.events.push({ k:'fin', gagnant:W.gagnant }); } }
  }
  // avant chaque pas : les serpents conduits ailleurs vont vers là où ils ont été vus, un peu en avance (latence)
  avant(){
    const now = performance.now(), W = this.G.W;
    for(const s of W.serpents){ if(!s.vivant || s === this.G.moi) continue;
      const r = this.hote ? s.rep : s.net; if(this.hote && (s.bot || !s.client)) { s.cible = null; continue; }
      if(!r){ s.cible = null; continue; }
      const v = s.effet === 'harissa' ? 340 : (this.hote ? r.b : s.boost) ? 260 : 160, age = Math.min(.4, (now - r.t) / 1000);
      s.cible = { x:r.x + Math.cos(r.a) * v * age, y:r.y + Math.sin(r.a) * v * age, a:r.a, boost:this.hote ? r.b : s.boost }; }
  }
  // l'hôte : un serpent d'une autre tablette renaît (sa tablette le verra au prochain état et le replacera)
  renait(s){ s.n = (s.n || 0) + 1; s.rep = null; s.cible = null; }
  // ⏸ en ligne : pas de pause (les autres jouent), mais on peut quitter
  demandeQuitter(){ this.o.modal(`<div style="font-size:50px">🚪</div><h2>Quitter la partie ?</h2><p>${this.hote ? 'Tu as créé la partie : elle s\'arrêtera pour tout le monde.' : 'Les autres continuent : la machine prendra ta place.'}</p><div class="rang"><button class="pill go" id="mReste">▶ Je reste</button><button class="pill" id="mPart">🚪 Quitter</button></div>`);
    $('mReste').onclick = () => $('modal').classList.remove('on'); $('mPart').onclick = () => this.partir(); }
  partir(){ const code = this.code; post({ action:'sync', code, client:this.client, since:this.since || 1, msgs:{ x:[{ k:'part', client:this.client }] } }).catch(() => {}); this.quitte(); this.code = null; this.room = null; $('modal').classList.remove('on'); this.o.quitter(); }
  // quelqu'un est parti : sa place est jouée par la machine (chez l'hôte) ; si c'est l'hôte, la partie s'arrête
  parti(c, silence){
    if(!this.enJeu || this.partis.has(c) || c === this.client) return; this.partis.add(c);
    const j = (this.room.joueurs.find(x => x.client === c) || {});
    if(c === this.host){ this.o.message(`${j.nom || 'Le créateur'} ${silence ? 'ne répond plus' : 'a quitté la partie'} : elle s'arrête.`, 4000); setTimeout(() => this.finPartie(true), 1500); return; }
    const q = this.G.W.serpents.find(s => s.client === c && !s.bot);
    if(q){ q.nom = (j.nom || q.nom) + ' 🤖'; q.bot = true; q.distant = false; q.niveau = 'normal'; q.ia = null; q.cible = null; q.rep = null; q.net = null; }
    this.o.message(`${j.nom || 'Un joueur'} ${silence ? 'ne répond plus' : 'a quitté la partie'} : la machine prend sa place 🤖`, 3500);
  }
  finPartie(sansHote){ if(!this.G || this.G.fini) return; const W = this.G.W; W.fini = true; W.gagnant = null; this.o.fin(sansHote ? 'La partie s\'est arrêtée.' : null); }
  // après la fin : revenir au salon (la même partie, le créateur relance)
  retourSalon(){ this.quitte(); this.o.quitter(true); this.room.etat = 'attente'; this.ouvreSalon(); if(this.hote) post({ action:'update', code:this.code, client:this.client, state:this.room }).catch(() => {}); this.attend(); }
  quitte(){ this.enJeu = false; this.status = this.code ? 'salon' : 'menu'; }
}
