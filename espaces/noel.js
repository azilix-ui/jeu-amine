/* Noël dans les espaces d'Essil, Salma et Amine (03/12, demande du papa ; maquette Claude Design « Noël dans les espaces des enfants »,
   artifact KXe9nmb7S78zfeFfK52QGw). Chargé par espace.js du 1er décembre au 6 janvier.
   Images : photos ComfyUI détourées (docs/noel/build_images.py) dans espaces/img/noel/.
   - une guirlande d'ampoules qui s'allument tour à tour, et la vraie guirlande de sapin, en haut du monde ;
   - la boule de l'enfant (Essil : le cheval, Salma : le cerf-volant, Amine : la fusée) qui se balance ;
   - le sapin et le bonhomme de neige en bas à droite (cachés sur un écran étroit) ;
   - la neige qui tombe (bouton ❄️ pour l'arrêter, retenu sur la tablette ; rien ne bouge si « réduire les animations ») ;
   - la carte « Plus que N dodos avant Noël », avec la couronne. */
(function(){
  var h = document.querySelector('header.monde'); if(!h) return;
  var IMG = '/espaces/img/noel/', p = location.pathname, qui = /\/essil\//.test(p) ? 'essil' : /\/salma\//.test(p) ? 'salma' : 'amine';
  var calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var css = document.createElement('style');
  css.textContent =
    '.noel-luz{position:absolute;left:0;right:0;top:0;height:64px;display:flex;justify-content:space-around;align-items:flex-start;padding:0 14px;z-index:2;pointer-events:none}' +
    '.noel-luz i{width:13px;height:20px;border-radius:50% 50% 45% 45%;background:var(--c);box-shadow:0 0 12px 4px var(--c);animation:noelLuit 1.6s ease-in-out infinite;animation-delay:var(--d)}' +
    '.noel-luz i::before{content:"";display:block;width:7px;height:5px;margin:-4px auto 0;background:#555;border-radius:2px}' +
    '@keyframes noelLuit{0%,100%{opacity:1;filter:brightness(1.3)}50%{opacity:.4;filter:brightness(.8)}}' +
    '.noel-gui{position:absolute;left:-2%;width:104%;top:-6px;z-index:2;pointer-events:none;filter:drop-shadow(0 4px 6px rgba(0,0,0,.35))}' +
    '.noel-boule{position:absolute;right:22%;top:18px;width:clamp(48px,7vw,78px);z-index:2;transform-origin:50% 0;animation:noelBal 3.2s ease-in-out infinite;pointer-events:none;filter:drop-shadow(0 6px 8px rgba(0,0,0,.35))}' +
    '@keyframes noelBal{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(6deg)}}' +
    '.noel-sapin{position:absolute;right:2%;bottom:-8px;height:min(66%,300px);z-index:1;pointer-events:none;filter:drop-shadow(0 6px 12px rgba(0,0,0,.4))}' +
    '.noel-bon{position:absolute;right:calc(2% + min(66%,300px) * .52);bottom:-6px;height:min(36%,150px);z-index:1;pointer-events:none}' +
    '.noel-neige{position:absolute;inset:0;z-index:1;pointer-events:none}' +
    '.monde .t{z-index:3}' +
    '.noel-btn{position:absolute;right:calc(10px + env(safe-area-inset-right));top:calc(64px + env(safe-area-inset-top));z-index:4;min-width:48px;min-height:48px;border-radius:999px;border:0;background:rgba(0,0,0,.32);color:#fff;font-size:22px;cursor:pointer}' +
    '.noel-btn.off{opacity:.55}' +
    '.noel-carte{display:flex;gap:18px;align-items:center;width:calc(100% - 40px);max-width:1000px;margin:22px auto 0;box-sizing:border-box;padding:16px 22px;border-radius:24px;background:linear-gradient(135deg,#b3243a,#7a1530);color:#fff;box-shadow:0 10px 26px rgba(122,21,48,.3)}' +
    '.noel-carte img{width:92px;height:92px;flex:none}' +
    '.noel-carte b{display:block;font-family:"Baloo 2",system-ui,sans-serif;font-size:clamp(24px,3.4vw,32px);line-height:1.05}' +
    '.noel-carte span{font-size:16px;font-weight:700;opacity:.95}' +
    '@media (max-width:900px){.noel-bon{display:none}}@media (max-width:700px){.noel-sapin{display:none}.noel-boule{right:8%}}' +
    '@media (prefers-reduced-motion:reduce){.noel-luz i,.noel-boule{animation:none}}';
  document.head.appendChild(css);
  var COUL = ['#ffd84a', '#ff5a5a', '#5ad1ff', '#7dff8a', '#ff9de0'], luz = document.createElement('div'); luz.className = 'noel-luz'; luz.setAttribute('aria-hidden', 'true');
  var n = Math.max(10, Math.min(24, Math.round(innerWidth / 55)));
  for(var i = 0; i < n; i++){ var b = document.createElement('i'); b.style.setProperty('--c', COUL[i % 5]); b.style.setProperty('--d', (i % 6) * .27 + 's'); b.style.marginTop = (6 + Math.round(Math.sin(i * .9) * 6 + 6)) + 'px'; luz.appendChild(b); }
  var im = function(src, cl){ var e = document.createElement('img'); e.src = IMG + src; e.className = cl; e.alt = ''; e.setAttribute('aria-hidden', 'true'); e.decoding = 'async'; return e; };
  var neige = document.createElement('canvas'); neige.className = 'noel-neige'; neige.setAttribute('aria-hidden', 'true');
  [neige, im('sapin.webp', 'noel-sapin'), im('bonhomme.webp', 'noel-bon'), luz, im('guirlande.webp', 'noel-gui'), im('orn-' + qui + '.webp', 'noel-boule')].forEach(function(e){ h.appendChild(e); });
  // la neige
  var cle = 'noel-neige', on = !calme; try{ if(localStorage.getItem(cle) === '0') on = false; }catch(e){}
  var btn = document.createElement('button'); btn.className = 'noel-btn'; btn.type = 'button'; btn.textContent = '❄️'; h.appendChild(btn);
  var g = neige.getContext('2d'), fl = [], raf = 0, W = 0, H = 0, vu = true;
  var taille = function(){ var r = h.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; neige.width = W * k; neige.height = H * k; g.setTransform(k, 0, 0, k, 0, 0); };
  var pluie = function(){ fl = []; var m = Math.round(W * H / 9000); for(var i = 0; i < m; i++) fl.push({ x:Math.random() * W, y:Math.random() * H, r:1 + Math.random() * 3, v:20 + Math.random() * 40, o:Math.random() * 6 }); };
  var t0 = 0;
  var tour = function(t){ raf = 0; if(!on || !vu) return; var dt = Math.min(.05, (t - (t0 || t)) / 1000); t0 = t; g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.85)';
    for(var i = 0; i < fl.length; i++){ var f = fl[i]; f.y += f.v * dt; f.o += dt; f.x += Math.sin(f.o) * 12 * dt; if(f.y > H + 4){ f.y = -4; f.x = Math.random() * W; } g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.3); g.fill(); }
    raf = requestAnimationFrame(tour); };
  var lance = function(){ if(on && vu && !raf){ t0 = 0; raf = requestAnimationFrame(tour); } };
  var maj = function(){ btn.classList.toggle('off', !on); btn.setAttribute('aria-label', on ? 'Arrêter la neige' : 'Faire tomber la neige'); if(!on){ g.clearRect(0, 0, W, H); } lance(); };
  btn.onclick = function(){ on = !on; try{ localStorage.setItem(cle, on ? '1' : '0'); }catch(e){} maj(); };
  taille(); pluie(); maj();
  addEventListener('resize', function(){ taille(); pluie(); });
  try{ new IntersectionObserver(function(es){ vu = es[0].isIntersecting; lance(); }).observe(h); }catch(e){}
  // la carte des dodos
  var now = new Date(), y = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear(), noel = new Date(y, 11, 25), j = Math.ceil((noel - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  var c = document.createElement('div'); c.className = 'noel-carte';
  var titre = j > 1 ? 'Plus que ' + j + ' dodos avant Noël' : j === 1 ? 'Plus qu’un dodo avant Noël !' : 'Joyeuses fêtes !';
  var sous = j > 0 ? (qui === 'essil' ? 'Les vacances arrivent : profites-en pour finir tes cours en avance !' : qui === 'salma' ? 'Un nouveau dessin de Noël t’attend dans l’Atelier du Jasmin 🎨' : 'Colorie le sapin et le bonhomme de neige dans l’Atelier ! 🎨') : 'Bonnes vacances, et bonne année qui arrive ✨';
  c.innerHTML = '<img src="' + IMG + 'couronne.webp" alt=""><div><b></b><span></span></div>'; c.querySelector('b').textContent = '🎄 ' + titre; c.querySelector('span').textContent = sous;
  var d = document.getElementById('defi'); if(d && d.parentNode) d.parentNode.insertBefore(c, d); else h.parentNode.insertBefore(c, h.nextSibling);
  window.__noel = { qui:qui, jours:j };
})();
