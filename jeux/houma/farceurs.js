/* Ma Houma (04/12) : les farceurs du quartier.
   Pendant qu'on se promène d'un lieu à l'autre, un animal farceur traverse parfois l'écran (une chance sur trois, pas plus d'une fois toutes les 25 s) :
   le chameau à la chéchia, la chèvre et son journal, le chat et sa pelote, la mouette et son sandwich, l'âne têtu, les trois poussins.
   On le touche avant qu'il parte : il saute, et il rejoint l'album des farceurs (découvertes « farceur » et « farceurs »).
   Quand on part à Kairouan (ou qu'on en revient), le louage traverse la carte en klaxonnant.
   Animaux : FLUX.2 klein + Wan 2.2 (ComfyUI), docs/houma/build_farceurs.py → houma/farceurs/ ; bruitages ElevenLabs (houma/son.php).
   Chargé après houma/plus.js : il entoure go() et tapFixed(). */
(() => {
  const D = window.HOUMA_FARCEURS || {};
  const F = {
    chameau:{ n:'le chameau à la chéchia', h:240, v:130, fps:9, son:'chameau1', dit:['Salam ! Je cherche l’oasis… c’est par où ?', 'Tu as vu mon beau chapeau ?', 'Je vais au souk acheter des dattes !'] },
    chevre:{ n:'la chèvre au journal', h:175, v:250, fps:14, son:'chevre1', dit:['Méé ! Le journal du jour, tout chaud !', 'Je ne l’ai pas volé… je l’ai emprunté ! Méé !'] },
    chat:{ n:'le chat et sa pelote', h:150, v:160, fps:12, son:'chat1', dit:['Ma pelote ! Elle roule toute seule !', 'Miaou ! Qui veut jouer ?'] },
    mouette:{ n:'la mouette au sandwich', h:150, v:330, fps:14, son:'mouette1', vol:1, dit:['Ha ha ! Mon sandwich, personne ne l’aura !', 'Merci pour le casse-croûte !'] },
    ane:{ n:'l’âne têtu', h:220, v:115, fps:9, son:'ane1', tetu:1, dit:['Hi-han ! Je ne bouge plus !', 'Bon… d’accord, j’y vais.'] },
    poussins:{ n:'les trois poussins', h:115, v:220, fps:16, son:'poussins1', dit:['Piou piou ! On est en retard à l’école !', 'Attendez-moi ! Piou !'] }
  };
  const NOMS = Object.keys(F).filter(n => D[n]);
  if(window.Sons) Sons.charger('houma', ['chevre1', 'chat1', 'mouette1', 'ane1', 'poussins1', 'klaxon1', 'surprise1'], n => 'houma/son.php?n=' + n);
  DISC.push(['farceur', '🤡', 'Attraper un farceur du quartier'], ['farceurs', '🎪', 'Les 6 farceurs du quartier']);

  const css = document.createElement('style');
  css.textContent = `.farc{position:absolute;z-index:7000;cursor:pointer;touch-action:none;filter:drop-shadow(0 8px 6px #0005)}
  .farc .spr{width:100%;height:100%;background-repeat:no-repeat;animation:farcPas var(--d) steps(12) infinite}
  .farc.stop .spr{animation-play-state:paused}.farc.gauche .spr{transform:scaleX(-1)}
  @keyframes farcPas{to{background-position-x:calc(var(--w) * -12)}}
  .farc.saute{animation:farcSaut .55s ease-out}@keyframes farcSaut{40%{translate:0 -70px}}
  .farc .bul{position:absolute;left:50%;bottom:100%;transform:translate(-50%,-6px);background:#fff;color:#2a1f4f;font:700 19px/1.25 system-ui,sans-serif;padding:8px 14px;border-radius:16px;white-space:nowrap;box-shadow:0 4px 10px #0003;pointer-events:none}
  .farc .bul.bas{bottom:auto;top:100%;transform:translate(-50%,6px)}.farc .bul.bas:after{top:auto;bottom:100%;border-top-color:transparent;border-bottom-color:#fff}
  .farc .bul:after{content:'';position:absolute;left:50%;top:100%;border:9px solid transparent;border-top-color:#fff;transform:translateX(-50%)}
  .louage{position:absolute;z-index:7000;pointer-events:none;animation:louSaut .28s ease-in-out infinite alternate}
  @keyframes louSaut{to{translate:0 -6px;rotate:-1deg}}
  .louage i{position:absolute;bottom:4px;font-style:normal;font-size:34px;opacity:.8;animation:louPouf .7s ease-out forwards}
  @keyframes louPouf{to{opacity:0;translate:-40px -20px;scale:1.6}}`;
  document.head.appendChild(css);

  let dernier = Date.now(), enCours = null, villeAvant = null;
  const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const joue = n => { if(typeof bruit === 'function') bruit(n.replace(/1$/, ''), .8); };

  function lache(){ if(enCours){ cancelAnimationFrame(enCours.raf); enCours.el.remove(); enCours = null; } }

  function farceur(nom, ligne){
    if(!D[nom] || calme()) return; lache();
    const c = F[nom], [cw, ch] = D[nom], h = c.h, w = Math.round(h * cw / ch), versG = Math.random() < .5;
    const y = c.vol ? 170 + Math.random() * 90 : F0 + 12, el = document.createElement('div');
    el.className = 'farc' + (versG ? ' gauche' : ''); el.style.cssText = `width:${w}px;height:${h}px;top:${y - h}px;--w:${w}px;--d:${(12 / c.fps).toFixed(2)}s`;
    el.innerHTML = `<div class="spr" style="background-image:url(houma/farceurs/${nom}-anim.webp?v=1);background-size:${w * 12}px ${h}px"></div>`;
    (document.getElementById('map') || stage).appendChild(el);
    const o = { el, nom, x:versG ? 1280 + w : -w, sens:versG ? -1 : 1, t:performance.now(), arret:c.tetu ? 0 : -1, pris:false };
    enCours = o;
    const parle = (t, ms = 2600) => { const b = document.createElement('div'); b.className = 'bul' + (c.vol ? ' bas' : ''); b.textContent = t; el.appendChild(b); setTimeout(() => b.remove(), ms); if(typeof say === 'function') say(t); };
    el.addEventListener('pointerdown', e => { e.stopPropagation(); if(o.pris) return; o.pris = true;
      el.classList.remove('saute'); void el.offsetWidth; el.classList.add('saute'); joue('surprise1'); joue(c.son);
      if(typeof fx === 'function') fx(o.x, y - h, '⭐');
      S.far = S.far || {}; const nouveau = !S.far[nom]; S.far[nom] = 1; found('farceur');
      const nb = Object.keys(S.far).length; if(nb >= 6) found('farceurs');
      toast(nouveau ? `🤡 Attrapé : ${c.n} ! (${nb}/6 farceurs)` : `🤡 Encore ${c.n} ! (${nb}/6)`, 3000); save(); });
    const pas = now => {
      if(enCours !== o) return;
      if(!o.parle && !c.tetu && o.x > 260 && o.x < 1020){ o.parle = 1; joue(c.son); parle(ligne || c.dit[Math.floor(Math.random() * c.dit.length)]); }
      const dt = Math.min(.05, (now - o.t) / 1000); o.t = now;
      if(o.arret === 0 && (o.sens > 0 ? o.x > 560 : o.x < 720)){ o.arret = now; o.parle = 1; el.classList.add('stop'); joue(c.son); parle(c.dit[0], 2000); }
      if(o.arret > 0 && now - o.arret < 2400){ o.raf = requestAnimationFrame(pas); return; }
      if(o.arret > 0 && o.arret !== -2){ o.arret = -2; el.classList.remove('stop'); parle(c.dit[1], 2000); }
      o.x += o.sens * c.v * (o.pris ? 1.8 : 1) * dt; el.style.left = (o.x - w / 2) + 'px';
      if(o.x < -w - 20 || o.x > 1280 + w + 20){ lache(); return; }
      o.raf = requestAnimationFrame(pas); };
    el.style.left = (o.x - w / 2) + 'px'; o.raf = requestAnimationFrame(pas);
  }

  function louage(){
    if(!D.louage || calme()) return; const [lw, lh] = D.louage, h = 150, w = Math.round(h * lw / lh);
    const el = document.createElement('div'); el.className = 'louage';
    el.style.cssText = `width:${w}px;height:${h}px;top:${560 - h}px;left:${-w}px`; el.innerHTML = `<img src="houma/farceurs/louage.webp?v=1" alt="" style="width:100%;height:100%;transform:scaleX(-1)">`;
    (document.getElementById('map') || stage).appendChild(el); joue('klaxon1');
    let x = -w, t0 = performance.now(), t = t0;
    const pas = now => { const dt = Math.min(.05, (now - t) / 1000); t = now; x += 620 * dt; el.style.left = x + 'px';
      if(Math.random() < .25){ const p = document.createElement('i'); p.textContent = '💨'; p.style.left = '-10px'; el.appendChild(p); setTimeout(() => p.remove(), 700); }
      if(x < 1300 && now - t0 < 6000) requestAnimationFrame(pas); else el.remove(); };
    requestAnimationFrame(pas);
  }

  const _go = go;
  go = function(pid){
    lache(); _go(pid);
    const v = (S && S.ville) || '';
    if(pid === 'map'){ if(villeAvant !== null && villeAvant !== v) setTimeout(louage, 250); villeAvant = v;
      if(Math.random() < .25 && Date.now() - dernier > 25000 && D.mouette){ dernier = Date.now(); setTimeout(() => farceur('mouette'), 1200); } return; }
    if(villeAvant === null) villeAvant = v;
    if(Date.now() - dernier > 25000 && Math.random() < .34 && NOMS.length){ dernier = Date.now();
      const dehors = typeof dehorsLieu === 'function' ? dehorsLieu(pid) : true, choix = NOMS.filter(n => dehors || n === 'chat' || n === 'poussins');
      setTimeout(() => farceur(choix[Math.floor(Math.random() * choix.length)]), 900 + Math.random() * 1500); }
  };

  const _tap = tapFixed;
  tapFixed = function(f){ _tap(f); if(f && f.type === 'noria') setTimeout(() => farceur('chameau', 'C’est moi qui fais tourner la roue !'), 700); };

  window.__farceurs = { farceur, louage, F, get enCours(){ return enCours; } };
})();
