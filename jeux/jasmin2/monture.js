/* La monture du Jasmin (24/12, demandé par Amine : « être sur le dos d'un lion »). Commun aux Jasmin 2, 3 et 4 (télé).
   Rien ne change dans les règles : même taille, mêmes sauts, mêmes ennemis ; c'est un choix, comme une tenue (save.monture).
   Images : jasmin2/lion/ (docs/lion/build.py). La page donne : save, persist, sfx, tone, noise, audio, player, choose, heroId, tenue, renderMonture après un changement. */
(() => {
  const DOS = 'jasmin2/lion/', IM = {}, pret = s => { let i = IM[s]; if(!i){ i = IM[s] = new Image(); i.onload = () => { i.ok = true; }; i.src = DOS + s + '.webp?v=2'; } return i.ok ? i : null; };
  const MONTURES = [['pied', '👟', 'À pied'], ['lion', '🦁', 'Sur un lion']];
  const M = window.MONTURE = {
    liste:MONTURES, HANCHE:.6,   // la hanche : à 60 % de la hauteur, de la tête au pied
    sur(save){ return save && save.monture === 'lion'; },
    boutons(save){ const c = M.sur(save) ? 'lion' : 'pied'; return MONTURES.map(([id, ic, n]) => `<button class="${c === id ? 'on' : ''}" data-mo="${id}">${id === 'lion' ? `<i class="tlion" aria-hidden="true"></i>` : `<span>${ic}</span>`}${n}<small>${c === id ? 'je joue avec' : 'gratuit'}</small></button>`).join(''); },
    charge(cle){ pret('lion'); pret(cle); },
    /** dessine le lion et son cavalier, tournés vers la droite, les pattes à y = 0 ; rend la hauteur totale, ou 0 si les images ne sont pas encore là */
    dessine(cx, cle, k, h, t, run, air, ph){ const L = window.LION, li = pret('lion'), ca = pret(cle), v = L && L.v[cle]; if(!li || !ca || !v) return 0;
      const hl = 62 * (.55 + .45 * k), s = hl / 230, hc = 76 * k * .78, sc = hc / 230;   // la hauteur du lion et celle du cavalier assis (76 px = un héros debout de taille 1)
      let f = 12; if(h.dead) f = 0; else if(h.swim) f = Math.floor(t * 12) % 12; else if(air) f = h.vy < 40 ? 0 : 10; else if(run > .12) f = Math.floor((((ph / (Math.PI * 2)) % 1) + 1) % 1 * 12);
      const a = L.a[f], resp = f === 12 ? Math.sin(t * 2.2) * .5 : 0, xs = -6, ys = -(L.ch - a[1]) * s - resp;   // le point où l'on s'assoit
      cx.save(); if(air && !h.dead && !h.swim) cx.rotate(Math.max(-.2, Math.min(.2, h.vy / 2600))); cx.imageSmoothingQuality = 'high';
      cx.drawImage(li, f * L.cw, 0, L.cw, L.ch, xs - a[0] * s, -L.ch * s + 1, L.cw * s, L.ch * s);
      cx.translate(xs + 4, ys); cx.rotate(f < 12 ? .2 + Math.sin((f / 12) * Math.PI * 2) * .04 : .07);   // à califourchon : une jambe devant nous, l'autre cachée ; penché vers la crinière au galop
      cx.drawImage(ca, -v[1] * sc, -hc * M.HANCHE, v[0] * sc, 244 * sc);
      cx.restore(); return -ys + hc * M.HANCHE; },
    /** le lion debout, tout seul (pendant la danse de la victoire) */
    seul(cx, k, x, t){ const L = window.LION, li = pret('lion'); if(!L || !li) return; const s = 62 * (.55 + .45 * k) / 230, r = Math.abs(Math.sin(t * 6)) * 5; cx.drawImage(li, 12 * L.cw, 0, L.cw, L.ch, x - L.cw * s / 2, -L.ch * s + 1 - r, L.cw * s, L.ch * s); },
    rugit(tone, noise){ tone(150, .5, { type:'sawtooth', v:.09, slide:.55 }); tone(96, .7, { type:'sawtooth', v:.1, slide:.6, at:.06 }); noise(.65, { v:.1, lp:520, at:.03 }); }
  };
  const st = document.createElement('style'); st.textContent = `.tlion{display:block;width:44px;height:30px;background:url(${DOS}icone.webp) center/contain no-repeat}`; document.head.append(st);
})();
