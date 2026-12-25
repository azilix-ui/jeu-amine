/* La monture du Jasmin (24/12, demandé par Amine : « être sur le dos d'un lion » ; 25/12 : 8 chevaux, d'après les Écuries d'Essil). Commun aux Jasmin 2, 3 et 4 (télé).
   Rien ne change dans les règles : même taille, mêmes sauts, mêmes ennemis ; c'est un choix, comme une tenue (save.monture).
   Images : jasmin2/lion/ (docs/lion/build.py : le lion et les cavaliers) et jasmin2/cheval/ (docs/cheval/build.py : les chevaux, montés par les mêmes cavaliers). La page donne : save, persist, sfx, tone, noise, audio, player, choose, heroId, tenue, renderMonture après un changement. */
(() => {
  const DOS = 'jasmin2/', IM = {}, pret = s => { let i = IM[s]; if(!i){ i = IM[s] = new Image(); i.onload = () => { i.ok = true; }; i.src = DOS + s + '.webp?v=3'; } return i.ok ? i : null; };
  const MONTURES = [['pied', 'À pied'], ['lion', 'Le lion'], ['jasmin', 'Jasmin'], ['sirocco', 'Sirocco'], ['tonnerre', 'Tonnerre'], ['soleil', 'Soleil'], ['domino', 'Domino'], ['noisette', 'Noisette'], ['biscuit', 'Biscuit'], ['tornade', 'Tornade']];
  // l'animal choisi : sa planche, le creux où l'on s'assoit, sa hauteur (62 px pour le lion ; un cheval a la tête plus haute et le dos plus bas : à 88 %, le héros a la tête au même endroit que sur le lion), et l'avance du cavalier
  const bete = id => id === 'lion' ? (window.LION && { id, src:'lion/lion', L:window.LION, H:62, dx:4, haut:0, bas:10 }) : (window.CHEVAUX && window.CHEVAUX[id] && { id, src:'cheval/' + id, L:window.CHEVAUX[id], H:62 * .88, dx:-1.5, haut:window.CHEVAUX[id].s[0], bas:window.CHEVAUX[id].s[1] });
  const M = window.MONTURE = {
    liste:MONTURES, HANCHE:.6,   // la hanche : à 60 % de la hauteur, de la tête au pied
    sur(save){ M.id = save && save.monture !== 'pied' && bete(save.monture) ? save.monture : ''; return !!M.id; },
    id:'',
    boutons(save){ const c = M.sur(save) ? M.id : 'pied'; return MONTURES.map(([id, n]) => `<button class="${c === id ? 'on' : ''}" data-mo="${id}">${id === 'pied' ? '<span>👟</span>' : `<i class="tmont" style="background-image:url(${DOS + (id === 'lion' ? 'lion/icone' : 'cheval/' + id + '-ic')}.webp?v=3)" aria-hidden="true"></i>`}${n}<small>${c === id ? 'je joue avec' : 'gratuit'}</small></button>`).join(''); },
    charge(cle){ const b = bete(M.id || 'lion'); if(b) pret(b.src); pret('lion/' + cle); },
    /** dessine l'animal et son cavalier, tournés vers la droite, les pattes à y = 0 ; rend la hauteur totale, ou 0 si les images ne sont pas encore là */
    dessine(cx, cle, k, h, t, run, air, ph){ const b = bete(M.id), L = b && b.L, li = b && pret(b.src), ca = pret('lion/' + cle), v = window.LION && window.LION.v[cle]; if(!li || !ca || !v) return 0;
      const hl = b.H * (.55 + .45 * k), s = hl / 230, hc = 76 * k * .78, sc = hc / 230;   // la hauteur de l'animal et celle du cavalier assis (76 px = un héros debout de taille 1)
      let f = 12; if(h.dead) f = 0; else if(h.swim) f = Math.floor(t * 12) % 12; else if(air) f = h.vy < 40 ? b.haut : b.bas; else if(run > .12) f = Math.floor((((ph / (Math.PI * 2)) % 1) + 1) % 1 * 12);
      const a = L.a[f], resp = f === 12 ? Math.sin(t * 2.2) * .5 : 0, xs = -6, ys = -(L.ch - a[1]) * s - resp;   // le point où l'on s'assoit
      cx.save(); if(air && !h.dead && !h.swim) cx.rotate(Math.max(-.2, Math.min(.2, h.vy / 2600))); cx.imageSmoothingQuality = 'high';
      cx.drawImage(li, f * L.cw, 0, L.cw, L.ch, xs - a[0] * s, -L.ch * s + 1, L.cw * s, L.ch * s);
      cx.translate(xs + b.dx, ys); cx.rotate(f < 12 ? .2 + Math.sin((f / 12) * Math.PI * 2) * .04 : .07);   // à califourchon : une jambe devant nous, l'autre cachée ; penché vers la crinière au galop
      cx.drawImage(ca, -v[1] * sc, -hc * M.HANCHE, v[0] * sc, 244 * sc);
      cx.restore(); return -ys + hc * M.HANCHE; },
    /** l'animal debout, tout seul (pendant la danse de la victoire) */
    seul(cx, k, x, t){ const b = bete(M.id), L = b && b.L, li = b && pret(b.src); if(!L || !li) return; const s = b.H * (.55 + .45 * k) / 230, r = Math.abs(Math.sin(t * 6)) * 5; cx.drawImage(li, 12 * L.cw, 0, L.cw, L.ch, x - L.cw * s / 2, -L.ch * s + 1 - r, L.cw * s, L.ch * s); },
    /** son cri quand on le choisit : le lion rugit, le cheval hennit */
    crie(tone, noise){ if(M.id !== 'lion'){ for(let i = 0; i < 9; i++) tone(1150 - i * 85 + (i % 2) * 130, .1, { type:'sawtooth', v:.05 * (1 - i / 14), slide:.86, at:i * .065 }); noise(.5, { v:.035, lp:2600, at:.08 }); noise(.22, { v:.06, lp:700, at:.66 }); return; }
      tone(150, .5, { type:'sawtooth', v:.09, slide:.55 }); tone(96, .7, { type:'sawtooth', v:.1, slide:.6, at:.06 }); noise(.65, { v:.1, lp:520, at:.03 }); }
  };
  const st = document.createElement('style'); st.textContent = `.tmont{display:block;width:52px;height:38px;margin:0 auto;background:center/contain no-repeat}`; document.head.append(st);
})();
