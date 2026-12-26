/* Les applis à installer (26/12) n'ont ni session ni réseau : ce petit « Famille » remplace /famille.js.
   On choisit son joueur sans code, et les records restent sur l'appareil. Mêmes fonctions que famille.js pour ce dont Zarbia et Karhba 2 ont besoin. */
(function(){
  var JOUEURS = ['Essil', 'Salma', 'Amine', 'Anis', 'Imen', 'Nour', 'Yasmine', 'Farès'];
  function id(n){ return String(n || '').toLowerCase().replace('è', 'e'); }
  function get(k, d){ try{ var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); }catch(e){ return d; } }
  function set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
  function table(g, v){ return 'appli-records:' + g + ':' + v; }
  function choix(o){ return new Promise(function(ok){
    var d = document.createElement('dialog'), cur = get('appli-joueur', null); d.className = 'apDialogue'; d.setAttribute('aria-label', o.title || 'Qui joue ?');
    d.innerHTML = '<h2></h2><div class="apTetes">' + JOUEURS.map(function(n){ return '<button type="button" data-n="' + n + '"' + (n === cur ? ' class="on"' : '') + '><img src="/jeux/avatars/reel/' + id(n) + '.webp" alt="">' + n + '</button>'; }).join('') + '</div>' + (o.cancel === false ? '' : '<button type="button" class="oui" data-non>Annuler</button>');
    d.querySelector('h2').textContent = o.title || 'Qui joue ?'; document.body.appendChild(d); var n = null;
    d.addEventListener('click', function(e){ var b = e.target.closest('button'); if(!b) return; n = b.dataset.n || null; d.close(); });
    d.addEventListener('close', function(){ d.remove(); ok(n); }); d.showModal(); }); }
  window.Famille = {
    player:function(){ return get('appli-joueur', null); },
    choosePlayer:function(o){ return choix(o || {}).then(function(n){ if(n) set('appli-joueur', n); return n; }); },
    head:function(n){ var k = id(n); return ['nour', 'yasmine', 'fares'].indexOf(k) < 0 ? null : { id:k, img:'/jeux/avatars/reel/' + k + '.webp' }; },
    track:function(){}, load:function(){ return Promise.resolve(null); },
    score:function(g, v, s, n){ var t = get(table(g, v), {}); if(!n) return Promise.resolve(null); if(!(t[n] >= s)){ t[n] = s; set(table(g, v), t); }
      return Promise.resolve({ rank:1 + Object.keys(t).filter(function(k){ return t[k] > s; }).length }); },
    highscores:function(g, v, l){ var t = get(table(g, v), {}); return Promise.resolve(Object.keys(t).map(function(k){ return { player:k, score:t[k] }; }).sort(function(a, b){ return b.score - a.score; }).slice(0, l || 10)); }
  };
})();
