/* Ma Houma (11/12, demande du papa) : Sousse · Port El Kantaoui, le 3e village, et ses surprises pour les enfants.
   Les lieux, les objets et les maisons sont déclarés dans ma-houma.html (PLACES sk*, MAPS, VILLES, maisons « o » et « v ») ;
   ici, ce qui se passe quand on touche :
   - le bateau pirate part en promenade et revient avec un coffre au trésor (2 dinars, une fois par jour) ;
   - les dauphins sautent dans la mer de la plage (on les touche : un cœur) ; la longue-vue montre la mer et un dauphin ;
   - le glacier vend des glaces (2 DT, payées avec les pièces), à donner à un personnage ;
   - les 3 coquillages de la plage (une récompense quand on les a tous, chaque jour) ;
   - le canon du ribat lance des confettis ; le petit train fait le tour de la place ; le chameau grogne ;
   - la nuit, un feu d'artifice au-dessus de la marina ;
   - la boutique de souvenirs (6 objets pour la maison, catalogue › Trésors).
   Bruitages ElevenLabs (houma/son.php : dauphin1, pirate1, ptrain1, canon1, tresor1, glacier1, lunette1, feux1).
   Chargé après houma/farceurs.js : il entoure go(), tapFixed(), tapItem() et goHome(). */
(() => {
  const P = () => window.__houmaPlus || {};
  const jour = () => new Date().toISOString().slice(0, 10);
  const SK = () => { S.sk = S.sk || {}; return S.sk; };
  const el = id => { const e = ents.get(id); return e && e.el; };
  const fige = () => !!(window.HL && HL.visite);
  const css = document.createElement('style');
  css.textContent = `.sk-navigue{animation:skNav 7s ease-in-out}@keyframes skNav{40%{translate:620px 0;opacity:0}60%{translate:-620px 0;opacity:0}0%,100%{translate:0 0;opacity:1}}
  .sk-train{animation:skTrain 6s ease-in-out}@keyframes skTrain{40%{translate:-900px 0}41%{translate:-900px 0;opacity:0}59%{translate:900px 0;opacity:0}60%{translate:900px 0;opacity:1}100%{translate:0 0}}
  .sk-boum{animation:skBoum .5s ease-out}@keyframes skBoum{30%{translate:-14px 0;scale:1.06}}
  .skDauph{position:absolute;z-index:6500;width:230px;cursor:pointer;filter:drop-shadow(0 6px 5px #0004);animation:skSaut 2.6s ease-in-out forwards}
  @keyframes skSaut{0%{translate:0 90px;rotate:-25deg;opacity:0}12%{opacity:1}50%{translate:260px -110px;rotate:0deg}88%{opacity:1}100%{translate:520px 90px;rotate:30deg;opacity:0}}
  .skVue{position:fixed;inset:0;z-index:9000;background:#000d;display:grid;place-items:center;cursor:pointer}
  .skVue .rond{width:min(78vw,78vh);aspect-ratio:1;border-radius:50%;overflow:hidden;position:relative;border:14px solid #2d2d32;box-shadow:0 0 0 6px #6a6a72,0 0 60px #000 inset;background-size:340% auto;background-position:50% 48%}
  .skVue .rond img{position:absolute;width:36%;left:-40%;top:40%;animation:skVueD 3.4s ease-in-out .5s forwards}
  @keyframes skVueD{50%{left:32%;top:12%;rotate:0deg}100%{left:110%;top:46%;rotate:30deg}}
  .skVue p{position:absolute;bottom:4vh;color:#fff;font:800 22px system-ui,sans-serif;text-align:center;width:100%}`;
  document.head.appendChild(css);
  if(window.Sons) Sons.charger('houma', ['dauphin1', 'pirate1', 'ptrain1', 'canon1', 'tresor1', 'glacier1', 'lunette1', 'feux1'], n => 'houma/son.php?n=' + n);

  // ce qui n'apparaît qu'au bon moment : le coffre du bateau pirate, les glaces achetées
  const CACHES = ['skm-coffre', 'skg-c1', 'skg-c2', 'skg-c3'];
  const cache = id => { const it = S.items[id]; if(!it) return; it.p = ''; it.h = ''; drawItem(id); };
  function range(){ if(!S || !S.items) return; const k = SK(); k.ok = k.ok || {};
    CACHES.forEach(id => { if(S.items[id] && !k.ok[id] && (S.items[id].p || S.items[id].h)) { S.items[id].p = ''; S.items[id].h = ''; } });
    if(k.coqJ !== jour()){ k.coqJ = jour(); k.coq = []; ['skp-coq1', 'skp-coq2', 'skp-coq3'].forEach(id => { if(S.items[id] && !S.items[id].h) goHome(id); }); } }
  // une glace mangée ou un coffre ramassé ne revient pas tout seul à sa place
  const _goHome = goHome;
  goHome = function(id){ if(CACHES.includes(id) && !(SK().ok || {})[id]) { cache(id); return; } return _goHome(id); };

  // ---------- les dauphins ----------
  let dauphT = null;
  function dauphin(){ if(place !== 'skplage' || document.hidden || calm()) return; const d = document.createElement('img'); d.className = 'skDauph'; d.src = 'houma/lieux/ob_dauphin.webp?v=1'; d.alt = 'un dauphin';
    d.style.left = (150 + Math.random() * 380) + 'px'; d.style.top = (330 + Math.random() * 50) + 'px'; stage.appendChild(d); bruit('dauphin', .7);
    d.addEventListener('pointerdown', e => { e.stopPropagation(); fx(parseFloat(d.style.left) + 200, parseFloat(d.style.top), '💙'); sfx.star(); found('dauphin'); say('Coucou le dauphin !'); });
    setTimeout(() => d.remove(), 2700); }
  function dauphins(){ clearTimeout(dauphT); if(place !== 'skplage') return; dauphT = setTimeout(() => { dauphin(); dauphins(); }, 7000 + Math.random() * 8000); }

  // ---------- la longue-vue ----------
  function longueVue(){ bruit('lunette', .8) || sfx.tap(); const v = document.createElement('div'); v.className = 'skVue';
    const fond = place === 'skribat' ? 'bg_skplage' : 'bg_skmarina';
    v.innerHTML = `<div class="rond" style="background-image:url(houma/lieux/${fond}.webp?v=2)"><img src="houma/lieux/ob_dauphin.webp?v=1" alt=""></div><p>🔭 Regarde bien la mer… Un dauphin ! (touche pour fermer)</p>`;
    document.body.appendChild(v); setTimeout(() => bruit('dauphin', .6), 1600); say('Regarde bien la mer… Un dauphin !'); found('lunette');
    v.onclick = () => v.remove(); setTimeout(() => v.remove(), 9000); }

  // ---------- le bateau pirate ----------
  function pirate(f){ const e = el(f.id); if(!e || e.classList.contains('sk-navigue')) return; bruit('pirate', .8) || sfx.water(); say('Hissez les voiles ! Le bateau pirate part en promenade !');
    e.classList.add('sk-navigue'); found('pirate');
    setTimeout(() => { e.classList.remove('sk-navigue'); if(place !== 'skmarina') return; const k = SK(); k.ok = k.ok || {}; k.ok['skm-coffre'] = 1; _goHome('skm-coffre'); pulse('skm-coffre', 'pop');
      bruit('tresor', .8) || sfx.star(); say('Le capitaine a rapporté un coffre au trésor ! Touche-le !'); toast('🏴‍☠️ Le bateau pirate revient avec un coffre au trésor ! Touche-le.', 4000); save(); }, 7100); }
  function coffre(id){ const k = SK(), it = S.items[id]; fx(it.x, it.y - 80, '✨'); bruit('tresor', .8) || sfx.star();
    if(k.or !== jour() && !fige()){ k.or = jour(); S.argent = (S.argent || 0) + 2000; fx(it.x + 30, it.y - 120, '🪙'); toast('Bravo ! Il y avait 2 dinars dans le coffre 🪙 Le bateau pirate en rapporte un chaque jour.', 4200); say('Bravo ! 2 dinars !'); }
    else toast('Le coffre est vide pour aujourd’hui. Reviens demain, le bateau pirate en rapportera un autre !', 3600);
    k.ok[id] = 0; setTimeout(() => { cache(id); save(); }, 900); save(); }

  // ---------- le glacier ----------
  const PARFUMS = ['fraise', 'chocolat', 'vanille', 'pistache', 'citron'];
  function glacier(){ if(fige()) return; const H = P(); if(!H.payer){ toast('Le glacier est fermé 🍦'); return; }
    const libre = ['skg-c1', 'skg-c2', 'skg-c3'].find(id => !(SK().ok || {})[id]); if(!libre){ toast('Mange d’abord tes glaces : donne-les à un personnage 🍦'); return; }
    const p = PARFUMS[Math.floor(Math.random() * PARFUMS.length)];
    H.payer({ n:'une glace', img:'houma/lieux/ob_cornet.webp?v=1', t:'🍦 Au glacier' }, H.prixV(2), () => { const k = SK(); k.ok = k.ok || {}; k.ok[libre] = 1; _goHome(libre); pulse(libre, 'pop'); bruit('glacier', .8);
      toast(`Voilà ta glace (fraise, vanille et chocolat) ! Donne-la à un personnage pour qu’il la mange 🍦`, 4200); say('Voilà ta glace !'); found('glace'); save(); }); }

  // ---------- les coquillages ----------
  function coquillage(id){ const k = SK(), it = S.items[id]; if(k.coq.includes(id)) return; k.coq.push(id); fx(it.x, it.y - 50, '🐚'); sfx.star(); it.p = ''; drawItem(id);
    const n = k.coq.length; toast(n < 3 ? `🐚 Un coquillage ! Encore ${3 - n} à trouver sur la plage.` : '🐚🐚🐚 Les 3 coquillages ! Le marchand te donne 1 dinar 🪙', 3600); say(n < 3 ? `Un coquillage ! Encore ${3 - n}.` : 'Les trois coquillages ! Bravo !');
    if(n === 3){ if(!fige()) S.argent = (S.argent || 0) + 1000; found('coquillages'); } save(); }

  // ---------- les touchers ----------
  const _tap = tapFixed;
  tapFixed = function(f){
    const t = f && f.type;
    if(t === 'pirate'){ pirate(f); return; }
    if(t === 'lunette'){ pulse(f.id, 'hop'); longueVue(); return; }
    if(t === 'glaces'){ pulse(f.id, 'hop'); glacier(); return; }
    if(t === 'poteries'){ pulse(f.id, 'hop'); if(fige()) return; if(P().boutique) P().boutique(true); return; }
    if(t === 'canon'){ const e = el(f.id); if(e){ e.classList.remove('sk-boum'); void e.offsetWidth; e.classList.add('sk-boum'); } bruit('canon', .8) || sfx.drop();
      ['🎉', '🎊', '✨', '🎈', '🎉'].forEach((c, i) => setTimeout(() => fx(f.x + 60 + i * 26, f.y - 120 - i * 18, c), i * 120)); found('canon'); say('Boum ! Des confettis !'); return; }
    if(t === 'petittrain'){ const e = el(f.id); if(e && !e.classList.contains('sk-train')){ e.classList.add('sk-train'); setTimeout(() => e.classList.remove('sk-train'), 6100); }
      bruit('ptrain', .8) || sfx.hop(); found('petittrain'); say('Tchou tchou ! Le petit train fait le tour de Port El Kantaoui !'); return; }
    if(t === 'chameau'){ pulse(f.id, 'hop'); bruit('chameau', .8); fx(f.x, f.y - f.T.h, '🐪'); found('chameau'); toast('Pose un personnage sur le dos du chameau pour une balade 🐪', 3200); return; }
    return _tap(f); };
  const _tapItem = tapItem;
  tapItem = function(id){ const t = typeOf(id);
    if(t === 'coquillage' && HOME[id] && HOME[id].p === 'skplage' && !fige()){ coquillage(id); return; }
    if(t === 'coffreT'){ coffre(id); return; }
    return _tapItem(id); };

  // ---------- en arrivant dans un lieu ----------
  const _go = go;
  go = function(pid){ range(); _go(pid); clearTimeout(dauphT);
    if(pid === 'skplage') setTimeout(() => { dauphin(); dauphins(); }, 2500);
    if(pid === 'skmarina' && P().phase && P().phase() === 'nuit' && !calm()){
      setTimeout(() => { bruit('feux', .7); for(let i = 0; i < 9; i++) setTimeout(() => fx(200 + Math.random() * 880, 80 + Math.random() * 200, ['🎆', '🎇', '✨'][i % 3]), i * 260); found('feux'); say('Un feu d’artifice au-dessus de la marina !'); }, 1200); } };
  window.__sousse = { dauphin, longueVue, pirate:() => tapFixed(allFixed().find(f => f.type === 'pirate')), coquillage, glacier, range };
})();
