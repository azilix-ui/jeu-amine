/* Réunir deux progressions d'un même joueur (30/12, question du papa : « quand l'enfant a joué hors ligne puis se connecte, peut-il synchroniser son évolution ? »).
   Commun aux Jasmin 2, 3 et 4, à l'appli /jasmin-2/ et aux autres applis à installer. Sans page ni réseau : testé en Node (docs/appli/test-fusion.mjs).
   ici = ce qui est sur l'appareil ; site = ce que garde le site ; base = ce que cet appareil a envoyé ou reçu la dernière fois (ou rien).
   Rien n'est jamais perdu : le meilleur de chaque monde, tous les jasmins ; pour les dinars et les tickets, on ajoute au site ce qui a été gagné ou dépensé ici depuis la dernière fois. */
(function(g){
  'use strict';
  var o = function(v){ return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }, n = function(v){ return +v || 0; };
  var cles = function(a, b){ return Object.keys(Object.assign({}, a, b)); };
  // un compteur : le site + ce qui a bougé ici ; sans base (première fois), le plus grand des deux
  function compte(i, s, b, k){ return b ? Math.max(0, n(s[k]) + n(i[k]) - n(b[k])) : Math.max(n(i[k]), n(s[k])); }
  function union(a, b){ var r = []; (Array.isArray(a) ? a : []).concat(Array.isArray(b) ? b : []).forEach(function(x){ if(r.indexOf(x) < 0) r.push(x); }); return r; }

  function jasmin(ici, site, base){
    if(!site) return ici; if(!ici) return site;
    var neuf = n(ici.t) >= n(site.t) ? ici : site, r = Object.assign({}, neuf), b = base || null;   // le héros, la tenue, la monture : le dernier choix
    r.unlocked = Math.max(n(ici.unlocked), n(site.unlocked), 1);
    ['tickets', 'games', 'bourse'].forEach(function(k){ if(ici[k] !== undefined || site[k] !== undefined) r[k] = compte(ici, site, b, k); });
    r.answers = { ok:compte(o(ici.answers), o(site.answers), b && o(b.answers), 'ok'), ko:compte(o(ici.answers), o(site.answers), b && o(b.answers), 'ko') };
    r.best = {}; cles(o(ici.best), o(site.best)).forEach(function(k){ var x = o(ici.best)[k], y = o(site.best)[k];
      r.best[k] = !x ? y : !y ? x : Object.assign({}, y, x, { score:Math.max(n(x.score), n(y.score)), stars:Math.max(n(x.stars), n(y.stars)), time:Math.min(x.time || 1e9, y.time || 1e9) }); });
    r.gems = {}; cles(o(ici.gems), o(site.gems)).forEach(function(k){ r.gems[k] = union(o(ici.gems)[k], o(site.gems)[k]); });
    r.t = Math.max(n(ici.t), n(site.t)); return r; }

  function medina(ici, site, base){
    if(!site) return ici; if(!ici) return site;
    var r = Object.assign({}, n(ici.t) >= n(site.t) ? ici : site);
    r.skins = union(ici.skins, site.skins); r.coins = compte(ici, site, base || null, 'coins'); r.t = Math.max(n(ici.t), n(site.t)); return r; }

  // les autres jeux : partout le plus grand nombre, toutes les listes réunies, et pour le reste le dernier choix
  function generique(ici, site){
    if(!site) return ici; if(!ici) return site; var neuf = n(ici.t) >= n(site.t);
    return (function f(a, b, k){
      if(a === undefined || a === null) return b; if(b === undefined || b === null) return a;
      if(typeof a === 'number' && typeof b === 'number') return /^(temps|time|coups)$/.test(k) && a && b ? Math.min(a, b) : Math.max(a, b);   // un temps, un nombre de coups : le plus petit est le meilleur
      if(Array.isArray(a) && Array.isArray(b)) return a.concat(b).every(function(x){ return x === null || typeof x !== 'object'; }) && !a.some(function(x){ return typeof x === 'boolean'; }) ? union(a, b) : (neuf ? a : b);
      if(Array.isArray(a) !== Array.isArray(b)){ if(Array.isArray(a) && !a.length) return b; if(Array.isArray(b) && !b.length) return a; }   // le serveur (PHP) rend [] pour un objet vide
      if(typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)){ var r = {}; cles(a, b).forEach(function(k){ r[k] = f(a[k], b[k], k); }); return r; }
      return neuf ? a : b; })(ici, site); }

  var F = { jasmin:jasmin, medina:medina, generique:generique, pour:function(cours){ return F[cours] && cours !== 'generique' && cours !== 'pour' ? F[cours] : generique; } };
  if(typeof module !== 'undefined' && module.exports) module.exports = F; else g.FUSION = F;
})(typeof window !== 'undefined' ? window : globalThis);
