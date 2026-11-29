/* 3arka en ligne (29/11, demande du papa) : le duel entre deux enfants, chacun sur sa tablette ou son ordinateur, sur invitation.
   Le salon (qui est sur 3arka en ce moment, inviter, créer ou rejoindre avec un code) est celui de l'Arène (api/3arka.php = copie de arene.php).
   Pendant le combat, la tablette qui a créé la partie (« l'hôte », combattant de gauche) fait tourner le combat (regles.js) :
   ses commandes + celles qu'elle reçoit de l'autre, une par tick (60 par seconde), dans l'ordre. Toutes les ~90 ms elle envoie
   l'état du combat (sans l'historique des directions) et les événements (coups, sons, annonces) ; l'autre tablette (combattant de droite)
   affiche l'état reçu (glissé entre les deux derniers états, avec un petit retard : c'est fluide) et envoie ses commandes tick par tick
   (aucun appui court ni « ▼ puis avant » n'est perdu). Si l'autre ne répond plus pendant 15 s, le combat s'arrête. */
const API = new URL('../../api/3arka.php', import.meta.url).href;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
function delai(){ try{ return AbortSignal.timeout(5000); }catch(e){ const c = new AbortController(); setTimeout(() => c.abort(), 5000); return c.signal; } }
async function post(data){ const f = new FormData(); for(const k in data) f.append(k, typeof data[k] === 'object' ? JSON.stringify(data[k]) : data[k]);
  const r = await fetch(API, { method:'POST', body:f, credentials:'same-origin', signal:delai() }); const j = await r.json().catch(() => ({ error:'Le serveur ne répond pas.' })); if(!r.ok) throw new Error(j.error || 'Erreur'); return j; }
async function get(q){ const r = await fetch(API + '?' + new URLSearchParams(q), { credentials:'same-origin', cache:'no-store', signal:delai() }); const j = await r.json().catch(() => ({})); if(!r.ok) throw new Error(j.error || 'Erreur'); return j; }
function clientId(){ let c = null; try{ c = localStorage.getItem('3arka-client'); }catch(e){} if(!c || !/^[a-z0-9]{8,20}$/.test(c)){ c = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); try{ localStorage.setItem('3arka-client', c); }catch(e){} } return c; }
// l'état envoyé : tout sauf l'historique des directions (qui ne sert qu'à l'hôte) et les événements (envoyés à part)
const compact = e => JSON.parse(JSON.stringify(e, (k, v) => (k === 'hist' || k === 'ev') ? undefined : (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 10) / 10 : v)));

export class Reseau {
  constructor(o){ this.o = o; this.client = clientId(); this.code = null; this.room = null; this.host = null; this.online = []; this.status = 'menu'; this.since = 0; this.enJeu = false; this.partie = 0;
    this.hello(); setInterval(() => this.hello(), 4000); }
  hote(){ return this.host === this.client; }

  /* ---------- le salon ---------- */
  async hello(){
    const nom = this.o.joueur(); if(!nom || document.hidden) return;
    try{ const r = await post({ action:'hello', client:this.client, name:nom, tete:this.o.tete(this.o.heros()), status:this.status, code:this.code || '' });
      this.online = r.online || []; (r.invites || []).forEach(i => this.invitation(i));
      if(this.status === 'salon' && !this.enJeu){ if(this.room) this.rendSalle(); else this.rendSalon(); } }catch(e){}
  }
  invitation(i){ if(this.enJeu || this.code === i.code) return; const d = $('invit');
    d.innerHTML = `${i.tete ? `<img src="${esc(i.tete)}" alt="">` : '🥊'}<b>${esc(i.name)} te défie à 3arka !</b><button class="petit or" id="invOk">⚔️ J'accepte</button><button class="petit" id="invNo" aria-label="Non merci">✕</button>`;
    d.classList.add('on'); this.o.son('cloche'); this.o.dit(`${i.name} te défie !`, `${i.name} يتحداك!`);
    $('invOk').onclick = () => { d.classList.remove('on'); this.o.choisitHeros(() => this.rejoindre(i.code)); }; $('invNo').onclick = () => d.classList.remove('on'); clearTimeout(this.invT); this.invT = setTimeout(() => d.classList.remove('on'), 30000); }
  ouvre(){ this.status = 'salon'; this.o.montre('eLigne'); $('ligneRetour').onclick = () => this.quitteSalon(); if(this.room) this.rendSalle(); else this.rendSalon(); this.hello(); }
  quitteSalon(){ this.status = 'menu'; this.code = null; this.room = null; clearInterval(this.poll); this.o.menu(); }
  rendSalon(){
    const gens = this.online.filter(g => g.status !== 'joue');
    $('ligneCorps').innerHTML = `<p class="sous">Chacun sur sa tablette ou son ordinateur. Crée un duel et invite ton frère ou ta sœur, ou rejoins-le avec son code.</p>
      <button class="gros or" id="lCree">⚔️ Créer un duel</button>
      <div class="regl" style="justify-content:center;gap:10px;margin-top:12px"><b>Code :</b><input id="lCode" maxlength="4" placeholder="ABCD" autocomplete="off" style="font:800 26px inherit;text-transform:uppercase;width:130px;padding:6px 10px;border-radius:12px;border:2px solid #ffb81c;letter-spacing:4px;background:#0006;color:#fff"><button class="petit" id="lJoin">Rejoindre</button></div>
      <h3>Sur 3arka en ce moment</h3>${gens.length ? `<div class="gens">${gens.map(g => `<div class="gen">${g.tete ? `<img src="${esc(g.tete)}" alt="">` : '🙂'}<span>${esc(g.name)}<small>${g.status === 'salon' && g.code ? 'duel ' + g.code : 'au menu'}</small></span></div>`).join('')}</div>` : '<p class="sous">Personne d\'autre pour l\'instant. Demande à ton frère ou ta sœur d\'ouvrir 3arka sur sa tablette !</p>'}`;
    $('lCree').onclick = () => this.cree(); $('lJoin').onclick = () => { const c = $('lCode').value.trim().toUpperCase(); if(c.length === 4) this.rejoindre(c); };
  }
  moi(){ const nom = this.o.joueur(), h = this.o.heros(); return { client:this.client, nom, tete:this.o.tete(h), heros:h }; }
  async cree(){
    try{ const st = { etat:'attente', partie:0, arene:this.o.areneAuHasard(), graine:(Math.random() * 1e9) | 0, joueurs:[this.moi()] };
      const r = await post({ action:'create', client:this.client, state:st }); this.code = r.code; this.room = st; this.host = this.client; this.partie = 0; this.status = 'salon'; this.attend(); this.rendSalle(); this.hello(); }catch(e){ this.o.message(e.message); }
  }
  async rejoindre(code){
    try{ const m = this.moi(); const r = await post({ action:'join', code, client:this.client, name:m.nom, tete:m.tete, heros:m.heros });
      this.code = code; this.room = r.state; this.host = r.host; this.partie = r.state.partie || 0; this.status = 'salon'; this.o.montre('eLigne'); $('ligneRetour').onclick = () => this.quitteSalon(); this.attend(); this.rendSalle(); this.hello();
      if(r.state.etat === 'jeu') this.commence(); }
    catch(e){ this.o.message(e.message); this.ouvre(); }
  }
  attend(){ clearInterval(this.poll); this.poll = setInterval(async () => { if(!this.code || this.enJeu) return; try{ const r = await get({ action:'room', code:this.code }); this.room = r.state; this.host = r.host;
      if(r.state.etat === 'jeu' && (r.state.partie || 0) > this.partie) this.commence(); else this.rendSalle(); }catch(e){} }, 1200); }
  rendSalle(){
    const s = this.room, hote = this.hote(); if(!s || this.enJeu) return;
    const libres = this.online.filter(g => g.status !== 'joue' && !s.joueurs.some(j => j.client === g.client));
    const P = this.o.PERSOS;
    $('ligneCorps').innerHTML = `<p class="sous" style="margin:0">Code du duel :</p><div class="code">${this.code}</div>
      <div class="gens">${s.joueurs.map(j => `<div class="gen">${j.tete ? `<img src="${esc(j.tete)}" alt="">` : '🙂'}<span>${esc(j.nom)}<small>${P[j.heros] && P[j.heros].nom.toLowerCase() !== String(j.nom).toLowerCase() ? esc(P[j.heros].nom) + ' · ' : ''}${j.client === this.host ? 'a créé le duel' : 'prêt !'}</small></span></div>`).join('')}${s.joueurs.length < 2 ? '<div class="gen vide">⏳<span>En attente<small>de l\'adversaire…</small></span></div>' : ''}</div>
      ${s.joueurs.length < 2 && libres.length ? `<h3>Inviter</h3><div class="gens">${libres.map(g => `<button class="gen" data-inv="${g.client}">${g.tete ? `<img src="${esc(g.tete)}" alt="">` : '🙂'}<span>${esc(g.name)}<small>✉️ inviter</small></span></button>`).join('')}</div>` : ''}
      ${s.joueurs.length < 2 && !libres.length ? '<p class="sous">Donne le code à ton adversaire : il touche « 🌐 Duel en ligne » puis écrit le code. Ou demande-lui d\'ouvrir 3arka : son nom apparaîtra ici pour l\'inviter.</p>' : ''}
      ${hote ? (s.joueurs.length === 2 ? '<button class="gros or" id="lGo">▶ Commencer le combat</button>' : '') : `<p class="sous" style="font-weight:800">C'est ${esc((s.joueurs.find(j => j.client === this.host) || {}).nom || 'le créateur')} qui lance le combat…</p>`}`;
    $('ligneCorps').onclick = async e => { const b = e.target.closest('button'); if(!b) return;
      if(b.dataset.inv){ const m = this.moi(); try{ await post({ action:'invite', client:this.client, name:m.nom, tete:m.tete, to:b.dataset.inv, code:this.code }); b.querySelector('small').textContent = '✔ invité'; }catch(err){ this.o.message(err.message); } return; }
      if(b.id === 'lGo' && hote){ s.etat = 'jeu'; s.partie = (s.partie || 0) + 1; s.graine = (Math.random() * 1e9) | 0; s.arene = this.o.areneAuHasard();
        try{ await post({ action:'update', code:this.code, client:this.client, state:s }); this.commence(); }catch(err){ this.o.message(err.message); } } };
  }

  /* ---------- le combat ---------- */
  commence(){
    if(this.enJeu) return; const s = this.room; if(!s || s.joueurs.length < 2) return;
    this.enJeu = true; this.status = 'joue'; clearInterval(this.poll); this.partie = s.partie || 0;
    this.since = 0; this.cmds = []; this.recues = []; this.derniere = 0; this.evs = []; this.etats = []; this.vuT = performance.now(); this.okT = performance.now(); this.lent = false; this.fini = false;
    const [a, b] = s.joueurs; this.moiI = a.client === this.client ? 0 : 1; this.autre = s.joueurs[1 - this.moiI];
    this.o.demarreLigne({ hote:this.hote(), a:a.heros, b:b.heros, noms:[a.nom, b.nom], graine:s.graine, arene:s.arene, net:this });
    this.boucle();
  }
  // l'hôte : la commande suivante de l'autre joueur (une par tick ; si on prend du retard, on en fusionne deux)
  commandeAutre(){ if(!this.recues.length) return this.derniere; let m = this.recues.shift(); if(this.recues.length > 12) m |= this.recues.shift(); this.derniere = m; return m; }
  // l'invité : sa commande de ce tick, à envoyer
  ajouteCommande(m){ this.cmds.push(m); if(this.cmds.length > 600) this.cmds.splice(0, this.cmds.length - 600); }
  ajouteEvenements(ev){ if(ev && ev.length) for(const x of ev) this.evs.push(x); }
  async boucle(){
    while(this.enJeu){
      const t0 = performance.now(); let msg;
      if(this.hote()){ const e = this.o.etat(); msg = e ? { s:compact(e), ev:this.evs.splice(0) } : {}; }
      else msg = { c:this.cmds.splice(0) };
      if(this.quitte){ msg.part = 1; }
      try{ const r = await post({ action:'sync', code:this.code, client:this.client, since:this.since, msgs:msg });
        this.okT = performance.now(); if(this.lent){ this.lent = false; this.o.message('📶 Connexion revenue !', 1500); }
        if(this.since === 0) this.since = r.id; else { this.since = r.id; r.msgs.forEach(m => { this.vuT = performance.now(); this.recoit(m.m); }); } }
      catch(err){ if(!this.hote() && msg.c) this.cmds = msg.c.concat(this.cmds); if(this.hote() && msg.ev) this.evs = msg.ev.concat(this.evs); }
      if(this.quitte){ this.enJeu = false; this.quitte = false; this.code = null; this.room = null; break; }
      const okIci = performance.now() - this.okT < 2500;
      if(!okIci && !this.lent && performance.now() - this.okT > 4000){ this.lent = true; this.o.message('📶 Connexion difficile… on réessaie', 3000); }
      if(okIci && performance.now() - this.vuT > 15000 && !this.fini){ this.o.message(`📶 ${this.autre.nom} ne répond plus : le duel s'arrête.`, 4000); this.arrete(); break; }
      const reste = 90 - (performance.now() - t0); if(reste > 0) await new Promise(r => setTimeout(r, reste));
    }
  }
  recoit(m){
    if(m.part){ if(!this.fini) this.o.message(`👋 ${this.autre.nom} a quitté le duel.`, 3500); this.arrete(); return; }
    if(this.hote()){ if(m.c) for(const x of m.c) this.recues.push(x | 0); }
    else if(m.s){ this.etats.push({ e:m.s, t:performance.now() }); if(this.etats.length > 3) this.etats.shift(); this.o.recoitEvenements(m.ev || []); }
  }
  // l'invité : l'état à dessiner, glissé entre les deux derniers états reçus (un état de retard : le mouvement reste fluide)
  vue(now){
    const L = this.etats; if(!L.length) return null; if(L.length === 1) return L[0].e;
    const A = L[L.length - 2], Bt = L[L.length - 1], dt = Math.max(30, Bt.t - A.t), al = Math.max(0, Math.min(1, (now - Bt.t) / dt));
    const a = A.e, b = Bt.e, n = Bt.e.tick - a.tick, lerp = (x, y) => x + (y - x) * al;
    const v = Object.assign({}, b, { tick:Math.round(lerp(a.tick, b.tick)), f:b.f.map((fb, i) => { const fa = a.f[i]; const same = fa.st === fb.st && fa.coup === fb.coup && fb.t >= fa.t;
      return Object.assign({}, fb, { x:lerp(fa.x, fb.x), y:lerp(fa.y, fb.y), t:same ? Math.round(lerp(fa.t, fb.t)) : fb.t, st:al < .5 && !same ? fa.st : fb.st, coup:al < .5 && !same ? fa.coup : fb.coup }); }),
      proj:b.proj.map(p => Object.assign({}, p, { x:p.x - p.vx * (1 - al) * n })) });
    return v;
  }
  // fin du combat (vu par l'hôte ou reçu) : on revient au salon du même duel, l'hôte peut relancer (« Revanche »)
  finCombat(){ this.fini = true; setTimeout(() => { this.enJeu = false; this.status = 'salon'; this.since = 0;
    if(this.hote() && this.room){ this.room.etat = 'attente'; post({ action:'update', code:this.code, client:this.client, state:this.room }).catch(() => {}); }
    this.attend(); }, 1500); }
  arrete(){ this.fini = true; this.enJeu = false; this.status = 'menu'; this.code = null; this.room = null; clearInterval(this.poll); this.o.quitteLigne(); }
  // le joueur quitte : on prévient l'autre (un dernier envoi), puis on sort
  quitter(){ this.status = 'menu'; clearInterval(this.poll); if(this.enJeu && !this.fini){ this.quitte = true; return; } this.enJeu = false; this.code = null; this.room = null; }
}
