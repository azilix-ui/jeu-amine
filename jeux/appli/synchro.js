/* Les applis à installer (30/12, question du papa : « quand l'enfant a joué hors ligne puis se connecte, peut-il synchroniser son évolution dans le site de la famille ? »).
   L'appli marche toujours sans session ni réseau. Mais dès qu'il y a du réseau ET que l'enfant est entré avec son code secret (une fois, pour 30 jours),
   sa progression et ses records sont réunis avec ceux du site : le meilleur des deux, rien n'est perdu (jeux/jasmin2/fusion.js).
   Même porte et mêmes règles que le site : api/qui.php (le code) et api/famille.php (un enfant n'écrit que pour lui ; la remise à zéro d'un parent est respectée).
   Se charge après famille-locale.js et remplace track, load, score et highscores. Test : node docs/appli/test-synchro.mjs */
(function(){
  'use strict';
  var F = window.Famille, API = '/api/famille.php', FAMILLE = ['Essil', 'Salma', 'Amine', 'Anis', 'Imen'], CARTES = ['🐱', '🌙', '⭐', '🚀', '🍉', '🐴', '⚽', '🌸', '🐢'];
  var suivis = {}, etat = '', moi = null, enCours = null, scoreLocal = F.score, tableLocale = F.highscores;
  function get(k, d){ try{ var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); }catch(e){ return d; } }
  function set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
  function sync(c, p){ return 'famille-sync:' + c + ':' + p; }
  function photo(keys){ var d = {}; keys.forEach(function(k){ var v = get(k, null); if(v !== null) d[k] = v; }); return JSON.stringify(d); }
  function base(c, p, k){ var b = get(sync(c, p), ''); try{ return b ? JSON.parse(b)[k] || null : null; }catch(e){ return null; } }
  function lit(url){ return fetch(url, { cache:'no-store', credentials:'same-origin' }).then(function(r){ if(r.status === 401) throw 'porte'; if(!r.ok) throw 'reseau'; return r.json(); }, function(){ throw 'reseau'; }); }
  function envoie(f, url){ var fd = new FormData(); Object.keys(f).forEach(function(k){ fd.append(k, f[k]); });
    return fetch(url || API, { method:'POST', body:fd, credentials:'same-origin' }).then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ j.http = r.status; return j; }); }, function(){ throw 'reseau'; }); }

  // qui est cet appareil pour le site ? rend 'ok', 'reseau', 'porte' (appareil inconnu) ou 'session' (il faut son code)
  function verifie(p){
    if(navigator.onLine === false) return Promise.resolve('reseau');
    return lit('/api/qui.php?action=moi').then(function(j){ moi = j; if(!j.actif) return 'ok'; return j.nom === p && !(j.ctrl && !j.ctrl.ecrit) ? 'ok' : 'session'; }).catch(function(e){ return e === 'porte' ? 'porte' : 'reseau'; }); }

  function unCours(c, p, s){
    var ack = +get('famille-rst:' + c + ':' + p, 0) || 0, q = '&course=' + encodeURIComponent(c) + '&player=' + encodeURIComponent(p);
    return lit(API + '?action=resets' + q).then(function(r){
      if(r && r.ts > ack){   // un parent a remis ce jeu à zéro (page Progression) : on l'applique, comme sur le site
        s.keys.forEach(function(k){ var d = r.data || {}; if(d[k] === undefined || d[k] === null) localStorage.removeItem(k); else set(k, d[k]); });
        localStorage.removeItem(sync(c, p)); set('famille-rst:' + c + ':' + p, r.ts); location.reload(); throw 'reseau'; }
      return lit(API + '?action=load' + q);
    }).then(function(j){ var d = j && j.data;
      if(d){ if(s.fusion) s.fusion(d); else { s.keys.forEach(function(k){ if(d[k]) set(k, FUSION.pour(c)(get(k, null), d[k], base(c, p, k))); }); set(sync(c, p), JSON.stringify(d)); } }
      var data = photo(s.keys); if(data === '{}' || (d && data === JSON.stringify(d))) return;
      return envoie({ action:'progress', player:p, course:c, data:data, rst:String(+get('famille-rst:' + c + ':' + p, 0) || 0) }).then(function(r){ if(r.explorateur) throw 'session'; if(r.http === 401) throw 'porte'; if(!r.ok) throw 'reseau'; set(sync(c, p), data); }); }); }

  // les records gardés sur l'appareil et pas encore envoyés
  function records(p){ var cle = 'appli-synchro-records:' + p, dit = get(cle, {}), L = [];
    for(var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i), m = /^appli-records:([^:]+):(.+)$/.exec(k || ''); if(m){ var v = (get(k, {}) || {})[p], id = m[1] + ':' + m[2]; if(v > (dit[id] || 0)) L.push([m[1], m[2], v, id]); } }
    return L.reduce(function(s, x){ return s.then(function(){ return envoie({ action:'score', player:p, game:x[0], variant:x[1], score:String(x[2]) }).then(function(r){ if(r.http === 429 || r.http >= 500) throw 'reseau'; if(r.explorateur) throw 'session'; dit[x[3]] = x[2]; set(cle, dit); }); }); }, Promise.resolve()); }

  function synchro(){
    var p = F.player(); if(enCours) return enCours; if(!p || FAMILLE.indexOf(p) < 0){ etat = ''; dessine(); return Promise.resolve(); }
    return enCours = verifie(p).then(function(e){ if(e !== 'ok') throw e;
      return Object.keys(suivis).filter(function(c){ return suivis[c].player === p; }).reduce(function(s, c){ return s.then(function(){ return unCours(c, p, suivis[c]); }); }, Promise.resolve()).then(function(){ return records(p); });
    }).then(function(){ etat = 'ok'; set('appli-synchro-date:' + p, Date.now()); }, function(e){ etat = typeof e === 'string' ? e : 'reseau'; }).then(function(){ enCours = null; dessine(); }); }
  function bouge(){ var p = F.player(); return Object.keys(suivis).some(function(c){ var s = suivis[c]; return s.player === p && photo(s.keys) !== get(sync(c, p), ''); }); }

  F.track = function(c, p, keys, fusion){ suivis[c] = { player:p, keys:keys, fusion:fusion }; dessine(); clearTimeout(F._t); F._t = setTimeout(synchro, 1200); };
  // au moment où l'enfant est choisi : ce que garde le site, déjà réuni avec ce qui est ici (sauf si la page le fait elle-même : fusion)
  F.load = function(c, p){ if(!p || FAMILLE.indexOf(p) < 0) return Promise.resolve(null);
    return Promise.race([new Promise(function(ok){ setTimeout(ok, 6000, null); }), verifie(p).then(function(e){ if(e !== 'ok') return null;
      return lit(API + '?action=load&course=' + encodeURIComponent(c) + '&player=' + encodeURIComponent(p)).then(function(j){ var d = j && j.data; if(!d || (suivis[c] && suivis[c].fusion)) return d || null;
        var r = {}, ks = Object.keys(d); ks.forEach(function(k){ r[k] = FUSION.pour(c)(get(k, null), d[k], base(c, p, k)); if(r[k] && typeof r[k] === 'object') r[k].t = (+r[k].t || 0) + 1; });
        set(sync(c, p), JSON.stringify(d)); if(!suivis[c]) suivis[c] = { player:p, keys:ks }; return r; }); }).catch(function(){ return null; })]); };
  F.score = function(g, v, s, n){ return scoreLocal(g, v, s, n).then(function(r){ if(etat === 'ok') setTimeout(synchro, 400); return r; }); };
  F.highscores = function(g, v, l){ if(etat !== 'ok') return tableLocale(g, v, l); return lit(API + '?action=highscores&game=' + encodeURIComponent(g) + '&variant=' + encodeURIComponent(v) + '&limit=' + (l || 10)).then(function(j){ return j.scores && j.scores.length ? j.scores : tableLocale(g, v, l); }).catch(function(){ return tableLocale(g, v, l); }); };
  F.synchro = synchro;

  addEventListener('online', function(){ setTimeout(synchro, 1500); }); addEventListener('offline', function(){ if(etat){ etat = 'reseau'; dessine(); } });
  document.addEventListener('visibilitychange', function(){ if(!document.hidden && F.player()) setTimeout(synchro, 800); });
  setInterval(function(){ if(!document.hidden && etat === 'ok' && bouge()) synchro(); }, 20000);

  /* ---------- la ligne « ☁️ » du menu et le code secret ---------- */
  var bt = null;
  function dessine(){ var o = document.getElementById('offline'); if(!o) return; if(!bt){ bt = document.createElement('button'); bt.type = 'button'; bt.id = 'nuage'; o.after(bt); bt.addEventListener('click', touche); }
    var p = F.player(), d = p && get('appli-synchro-date:' + p, 0), quand = d ? new Date(d).toLocaleString('fr-FR', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' }) : '';
    bt.hidden = !p || FAMILLE.indexOf(p) < 0 || !etat; bt.dataset.e = etat;
    bt.textContent = etat === 'ok' ? '☁️ ' + p + ' : tout est aussi sur le site de la famille ✓' : etat === 'session' ? '☁️ ' + p + ', envoie ta progression au site de la famille' : etat === 'porte' ? '☁️ Site de la famille : ouvre le jeu une fois avec le Wi-Fi de la maison'
      : '☁️ Pas de réseau : ta progression partira plus tard' + (quand ? ' (dernier envoi : ' + quand + ')' : ''); }
  function touche(){ if(etat === 'session'){ code(); return; } bt.textContent = '☁️ Un instant…'; synchro(); }
  function code(){ var p = F.player(), parent = p === 'Anis' || p === 'Imen', type = moi && moi.codes && moi.codes[p], d = document.createElement('dialog'), pris = []; d.className = 'apDialogue apCode';
    d.innerHTML = '<h2></h2><p></p><form><div class="apSaisie"></div><p class="apErreur" role="alert"></p></form><button type="button" class="apNon">Plus tard</button>';
    var q = function(s){ return d.querySelector(s); }, z = q('.apSaisie'); q('h2').textContent = 'C\'est bien toi, ' + p + ' ?';
    q('p').textContent = (parent ? 'Écris ton mot de passe parent.' : type ? 'Ton code secret du site : une seule fois, et ta progression partira toute seule.' : 'Tu n\'as pas encore de code secret. Crée-le sur le site (« Qui es-tu ? »), puis reviens ici.') + (moi && moi.nom && moi.nom !== p ? ' (Sur cet appareil, le site est ouvert au nom de ' + moi.nom + ' : il passera à ton nom.)' : '');
    function essaie(v){ q('.apErreur').textContent = ''; envoie({ action:'entrer', nom:p, code:v }, '/api/qui.php').then(function(r){ if(r.ok){ d.close(); bt.textContent = '☁️ Un instant…'; synchro(); } else { pris = []; cartes(); if(q('input')) q('input').value = ''; q('.apErreur').textContent = r.error || 'Réessaie.'; } }, function(){ q('.apErreur').textContent = 'Pas de réseau. Réessaie un peu plus tard.'; }); }
    function cartes(){ z.querySelectorAll('[data-c]').forEach(function(b){ var i = pris.indexOf(+b.dataset.c); b.classList.toggle('on', i >= 0); }); }
    if(!parent && type === 'cartes'){ z.className = 'apSaisie apCartes'; z.innerHTML = CARTES.map(function(c, i){ return '<button type="button" data-c="' + i + '" aria-label="carte ' + (i + 1) + '">' + c + '</button>'; }).join('');
      z.addEventListener('click', function(e){ var b = e.target.closest('[data-c]'); if(!b || pris.length > 2) return; pris.push(+b.dataset.c); cartes(); if(pris.length === 3) essaie(pris.join('-')); }); }
    else if(parent || type){ z.innerHTML = '<input type="password" ' + (parent ? 'autocomplete="current-password"' : 'inputmode="numeric" maxlength="4" autocomplete="off"') + ' aria-label="' + (parent ? 'Mot de passe parent' : 'Code secret') + '"><button type="submit" class="oui">Valider</button>'; }
    else z.innerHTML = '<a class="oui apLien" href="/">Aller sur le site</a>';
    q('form').addEventListener('submit', function(e){ e.preventDefault(); var i = q('input'); if(i && i.value) essaie(i.value); });
    q('.apNon').addEventListener('click', function(){ d.close(); }); d.addEventListener('close', function(){ d.remove(); }); document.body.append(d); d.showModal(); }
})();
