/* Le Jasmin : les mondes extra, ceux où l'on se bat (31/12, demande du papa : « un monde fantaisiste avec des dragons, un monde dans un bateau pirate, le héros se défend à coups de pied et de poing ;
   s'il se fait toucher sans avoir donné un coup, il meurt »). Commun aux Jasmin 2, 3 et 4 (télé) : 37 le Royaume des Dragons, 38 le Bateau des Pirates (lv.combat).
   - B (👊) = coup de poing, le bouton 🦵 (C au clavier, rond à la manette) = coup de pied, plus long et deux fois plus fort ; en l'air, le coup de pied devient un coup de pied sauté.
   - Pendant le coup, ce qui est devant est frappé et ne peut pas nous toucher. Toucher un ennemi sans frapper (ou par derrière) : une vie en moins, tout de suite. Un ennemi sonné ne fait plus rien.
   - Les projectiles se frappent aussi : le tonneau casse, le boulet repart d'où il vient, la boule de feu s'éteint. Les flammes, elles, ne se frappent pas : on attend.
   - Images : jasmin2/combat/ (docs/combat/build.py) ; les coups d'Essil, Salma, Amine, papa et maman, et ceux du capitaine, viennent de 3arka.
   La page donne ses outils (T, GY, solidAt, sfx, burst, addText, die, hurt, rr, hash…). Test : node docs/combat/test-combat.mjs */
window.COMBAT = (() => {
  'use strict';
  const IM = {}, P = () => window.COMBATTANTS || {}, im = n => { const p = P()[n]; if(!p) return null; let i = IM[n]; if(!i){ i = IM[n] = new Image(); i.onload = () => { i.ok = true; }; i.src = `jasmin2/combat/${n}.webp?v=${P().v}`; } return i.ok ? i : null; };
  const images = id => { im('h-' + id); for(const n in P()) if(n !== 'v' && !n.startsWith('h-')) im(n); };
  /* ---------- les coups du héros ---------- */
  const COUPS = { poing:{ d:.32, a:.06, b:.24, loin:50, f:1 }, pied:{ d:.46, a:.13, b:.36, loin:64, f:2 }, vole:{ d:.5, a:.03, b:.46, loin:58, f:2 } };
  const actif = h => { const c = h.coup, C = c && COUPS[c.k]; return !!c && c.t >= C.a && c.t <= C.b; };
  function frappe(g, h, k){ if(h.dead || g.done) return; if(k === 'pied' && !h.ground) k = 'vole'; if(h.coup && h.coup.t < COUPS[h.coup.k].d * .7){ h.suite = k; return; }
    h.coup = { k, t:0, vus:[] }; h.suite = null; sfx[k === 'poing' ? 'poing' : 'pied'](); if(k === 'vole'){ h.vx = h.face * Math.max(Math.abs(h.vx), 250); h.vy = Math.min(h.vy, 60); } }
  function coups(g, h, poing, pied, dt){
    if(pied) frappe(g, h, 'pied'); else if(poing) frappe(g, h, 'poing'); const c = h.coup; if(!c) return;
    c.t += dt; const C = COUPS[c.k]; if(h.ground && c.k !== 'vole') h.vx *= Math.max(0, 1 - 3.2 * dt);
    if(c.k === 'vole' && h.ground && c.t > .12) c.t = Math.max(c.t, C.b + .01);
    if(actif(h)) g.ents.forEach((e, i) => { if(!e.alive || (e.t !== 'mech' && e.t !== 'proj') || c.vus.includes(e.no) || (e.inv || 0) > 0) return;
      const dx = (e.x - h.x) * h.face, dy = (e.y - e.h / 2) - (h.y - 28); if(dx < -10 || dx > C.loin + e.w / 2 || Math.abs(dy) > e.h / 2 + 34) return; c.vus.push(e.no); if(e.t === 'proj') renvoie(e, g, h); else blesse(e, g, h, C.f, h.face); });
    if(c.t >= C.d){ h.coup = null; if(h.suite) frappe(g, h, h.suite); } }
  const CRIS = ['PAF !', 'BIM !', 'BOUM !', 'POW !'];
  function eclat(g, x, y){ (g.eclats = g.eclats || []).push({ x, y, t:0, a:Math.random() * 6 }); }
  function blesse(e, g, h, f, dir){
    const boss = GENRE[e.genre].boss; if(boss && e.st === 'attend') return; e.pv -= f * (boss && e.st === 'sonne' ? 2 : 1); e.flash = .16; e.inv = boss ? .28 : .12; sfx.stomp(); g.shake = Math.max(g.shake, boss ? 5 : 3);
    const x = e.x - dir * e.w * .3, y = e.y - e.h * .6; eclat(g, x, y); addText(CRIS[Math.floor(Math.random() * 4)], x, y - 26, '#ffe066', 24); burst(x, y, '#fff3b0', 7, 190);
    if(e.pv <= 0){ ko(e, g, dir); return; } if(boss){ e.x += dir * 5; return; } e.st = 'sonne'; e.tm = .55; e.vx = dir * 190; e.vy = -120; }
  function ko(e, g, dir){ const G = GENRE[e.genre]; e.alive = false; e.dying = 1; e.vy = -380; e.kx = dir * 260; g.kills++; g.score += 100 * G.pv; g.dinars += G.pv; sfx.coin(); addText('💫 +' + 100 * G.pv, e.x, e.y - e.h - 18, '#ffffff', 22); burst(e.x, e.y - e.h / 2, '#ffffff', 14, 260); if(G.boss) gagne(e, g); }
  function renvoie(e, g, h){ sfx.bump(); eclat(g, e.x, e.y - e.h / 2);
    if(e.genre === 'boulet'){ e.vx = h.face * 430; e.vy = 0; e.ami = true; e.vie = 2.2; addText('Renvoyé !', e.x, e.y - 34, '#b8ffcf', 22); return; }
    e.alive = false; burst(e.x, e.y - e.h / 2, e.genre === 'tonneau' ? '#a8703a' : '#ff9a3a', 14, 240); if(e.genre === 'tonneau') sfx.brick(); g.score += 50; }
  /* ---------- les ennemis : H = hauteur de l'image dessinée, w et h = la place qu'ils prennent ---------- */
  const GENRE = {
    dragonneau:{ H:50, w:46, h:36, pv:1, sp:56, pas:marche }, volant:{ H:74, w:46, h:30, pv:1, pas:vole, dy:14 }, souffleur:{ H:86, w:48, h:70, pv:2, pas:souffle },
    mousse:{ H:80, w:30, h:66, pv:2, sp:52, pas:sabreur }, gros:{ H:108, w:50, h:80, pv:3, pas:lanceur }, perroquet:{ H:56, w:38, h:28, pv:1, pas:vole, dy:10 }, canon:{ H:44, w:60, h:40, pv:3, pas:tireur },
    roi:{ H:150, w:150, h:96, pv:16, boss:'Le Roi des Dragons', pas:dragon }, capitaine:{ H:96, w:44, h:84, pv:14, boss:'Le Capitaine Barbe-Sel', pas:capitaine },
    tonneau:{ w:30, h:30 }, boulet:{ w:22, h:22 }, feu:{ w:22, h:22 } };
  let no = 1;
  function nait(o){ const G = GENRE[o.genre]; Object.assign(o, { w:G.w, h:G.h, pv:G.pv, pv0:G.pv, bx:o.x, by:o.y, dir:-1, st:G.boss ? 'attend' : 'va', tm:o.ph || 0, no:no++, inv:0, flash:0, vx:0, vy:0 }); return o; }
  function tire(g, genre, x, y, vx, vy = 0, vie = 5){ const G = GENRE[genre]; g.ents.push({ t:'proj', genre, x, y, vx, vy, w:G.w, h:G.h, vie, alive:true, no:no++, rot:0 }); }
  const sol = (e, dt) => { e.vy += 1500 * dt; e.y += e.vy * dt; if(e.vy >= 0 && solidAt(Math.floor(e.x / T), Math.floor((e.y + .1) / T))){ e.y = Math.floor((e.y + .1) / T) * T; e.vy = 0; return true; } return false; };
  const libre = (e, d) => { const cx = Math.floor((e.x + d * (e.w / 2 + 4)) / T); return !solidAt(cx, Math.floor((e.y - 10) / T)) && solidAt(cx, Math.floor((e.y + 6) / T)); };   // ni mur, ni trou
  const dxh = (e, h) => h.x - e.x, vers = (e, h) => h.x < e.x ? -1 : 1;
  function patrouille(e, v, dt){ if(!libre(e, e.dir)) e.dir *= -1; e.x += e.dir * v * dt; }
  function marche(e, g, h, dt){ sol(e, dt); const vu = Math.abs(h.y - e.y) < 70 && dxh(e, h) * e.dir > 0 && Math.abs(dxh(e, h)) < 220; if(vu && e.st === 'va'){ e.st = 'vise'; e.tm = .4; } if(e.st === 'vise'){ if(e.tm <= 0){ e.st = 'fonce'; e.tm = 1.1; } return; } if(e.st === 'fonce' && (e.tm <= 0 || !libre(e, e.dir))){ e.st = 'repos'; e.tm = 1.2; } if(e.st === 'repos' && e.tm <= 0) e.st = 'va'; patrouille(e, e.st === 'fonce' ? 175 : GENRE[e.genre].sp, dt); }
  function vole(e, g, h, dt){ e.t2 = (e.t2 || 0) + dt;   // il plane, vise, plonge, puis remonte
    if(e.st === 'va'){ e.x = e.bx + Math.sin(e.t2 * 1.1) * 60; e.y = e.by + Math.sin(e.t2 * 2.4) * 12; e.dir = vers(e, h); if(e.tm <= 0 && Math.abs(dxh(e, h)) < 230 && h.y > e.y - 20 && h.y - e.y < 260){ e.st = 'vise'; e.tm = .55; } }
    else if(e.st === 'vise'){ e.dir = vers(e, h); e.y -= 26 * dt; if(e.tm <= 0){ const d = Math.hypot(dxh(e, h), h.y - 20 - e.y) || 1; e.st = 'pique'; e.tm = Math.min(1, d / 250 + .15); e.vx = dxh(e, h) / d * 265; e.vy = (h.y - 14 - e.y) / d * 265; } }
    else if(e.st === 'pique'){ e.x += e.vx * dt; e.y += e.vy * dt; if(e.tm <= 0 || solidAt(Math.floor(e.x / T), Math.floor(e.y / T))){ e.st = 'remonte'; e.tm = 2; } }
    else { const a = Math.min(1, dt * 1.7), tx = e.bx + Math.sin(e.t2 * 1.1) * 60; e.x += (tx - e.x) * a; e.y += (e.by - e.y) * a; if(Math.abs(e.y - e.by) < 8 && Math.abs(tx - e.x) < 14 && e.tm <= 0){ e.st = 'va'; e.tm = .9; } } }
  const FLAMME = { souffleur:120, roi:240 };
  function dansFlamme(e, h){ const L = FLAMME[e.genre], x0 = e.x + e.dir * e.w * .35, d = (h.x - x0) * e.dir, haut = e.genre === 'roi' ? 52 : 62; return d > -8 && d < L * Math.min(1, e.feu * 5) + 6 && h.y > e.y - haut && h.y - HH < e.y - (e.genre === 'roi' ? 0 : 6); }
  function souffle(e, g, h, dt){ sol(e, dt);   // il gonfle le ventre (« ! »), puis souffle
    if(e.st === 'va'){ e.dir = vers(e, h); if(e.tm <= 0 && Math.abs(dxh(e, h)) < 260 && Math.abs(h.y - e.y) < 130){ e.st = 'gonfle'; e.tm = .8; } }
    else if(e.st === 'gonfle'){ if(e.tm <= 0){ e.st = 'feu'; e.tm = .85; e.feu = 0; sfx.fire(); } }
    else if(e.st === 'feu'){ e.feu += dt; if(dansFlamme(e, h)) hurt(); if(e.tm <= 0){ e.st = 'va'; e.tm = 1.7; } } else if(e.tm <= 0){ e.st = 'va'; e.tm = .5; } }
  function sabreur(e, g, h, dt){ sol(e, dt); const d = Math.abs(dxh(e, h)), pres = Math.abs(h.y - e.y) < 60;
    if(e.st === 'va'){ if(pres && d < 240){ const v = vers(e, h); if(d > 16) e.dir = v; if(d < 74){ e.st = 'leve'; e.tm = .5; } else if(libre(e, e.dir)) e.x += e.dir * 78 * dt; } else patrouille(e, GENRE.mousse.sp, dt); }
    else if(e.st === 'leve'){ if(e.tm <= 0){ e.st = 'coupe'; e.tm = .26; sfx.poing(); } }
    else if(e.st === 'coupe'){ if((h.x - e.x) * e.dir > -6 && (h.x - e.x) * e.dir < 58 && pres) attaque(e, g, h); if(e.st === 'coupe' && e.tm <= 0){ e.st = 'repos'; e.tm = .8; } } else if(e.tm <= 0) e.st = 'va'; }
  function lanceur(e, g, h, dt){ sol(e, dt); const d = Math.abs(dxh(e, h));
    if(e.st === 'va'){ e.dir = vers(e, h); if(e.tm <= 0 && d < 400 && Math.abs(h.y - e.y) < 180){ e.st = 'leve'; e.tm = .6; } }
    else if(e.st === 'leve'){ if(e.tm <= 0){ e.st = 'lance'; e.tm = .5; tire(g, 'tonneau', e.x + e.dir * 34, e.y - 44, e.dir * 185, -130); sfx.jump(); } } else if(e.tm <= 0){ e.st = 'va'; e.tm = 1.5; } }
  function tireur(e, g, h, dt){ sol(e, dt); if(e.st === 'sonne' && e.tm <= 0) e.st = 'va'; if(e.st === 'va' && e.tm <= 0 && (h.x - e.x) * e.dir > 0 && Math.abs(dxh(e, h)) < 480){ e.st = 'leve'; e.tm = .7; } if(e.st === 'leve' && e.tm <= 0){ e.st = 'va'; e.tm = 2.3; tire(g, 'boulet', e.x + e.dir * 38, e.y - 21, e.dir * 235, 0, 3); sfx.thud(); burst(e.x + e.dir * 40, e.y - 32, '#cfd4da', 8, 120); } }
  /* ---------- les deux grands combats ---------- */
  function dansArene(e, g){ const a = g.arene; if(!a) return; const m = e.w / 2 + 6; if(e.x < a.x0 + m){ e.x = a.x0 + m; return -1; } if(e.x > a.x1 - m){ e.x = a.x1 - m; return 1; } return 0; }
  function dragon(e, g, h, dt){ sol(e, dt); const rage = e.pv <= e.pv0 / 2;
    if(e.st === 'attend') return; if(e.st === 'intro'){ if(e.tm <= 0){ e.st = 'va'; e.tm = 1.2; } }
    else if(e.st === 'va'){ if(Math.abs(dxh(e, h)) > 30) e.dir = vers(e, h); if(Math.abs(dxh(e, h)) > 110) e.x += e.dir * (rage ? 74 : 56) * dt; if(e.tm <= 0){ e.tour = (e.tour || 0) + 1; e.dir = vers(e, h); const q = e.tour % 3; e.st = q === 1 ? 'gonfle' : q === 2 ? 'gratte' : 'boules'; e.tm = q === 0 ? .6 : rage ? .75 : .95; } }
    else if(e.st === 'gonfle'){ if(e.tm <= 0){ e.st = 'feu'; e.tm = 1; e.feu = 0; sfx.boss(); sfx.fire(); } }
    else if(e.st === 'feu'){ e.feu += dt; if(dansFlamme(e, h)) hurt(); if(e.tm <= 0){ e.st = 'va'; e.tm = 1.6; } }
    else if(e.st === 'gratte'){ if(e.tm <= 0){ e.st = 'fonce'; e.tm = 3; sfx.boss(); } }
    else if(e.st === 'fonce'){ e.x += e.dir * (rage ? 330 : 270) * dt; if(dansArene(e, g) || e.tm <= 0){ e.st = 'sonne'; e.tm = 2; g.shake = 10; sfx.thud(); addText('💫 Il est sonné : vas-y !', e.x, e.y - 150, '#b8ffcf', 24); } }
    else if(e.st === 'boules'){ if(e.tm <= 0){ for(let q = 0; q < (rage ? 4 : 3); q++) tire(g, 'feu', e.x + e.dir * 60, e.y - 84, e.dir * (110 + q * 85), -250 - q * 25); sfx.fire(); e.st = 'va'; e.tm = 1.7; } }
    else if(e.st === 'sonne' && e.tm <= 0){ e.st = 'va'; e.tm = 1; } dansArene(e, g); }
  function capitaine(e, g, h, dt){ sol(e, dt); const rage = e.pv <= e.pv0 / 2, d = Math.abs(dxh(e, h));
    if(e.st === 'attend') return; if(e.st === 'intro'){ if(e.tm <= 0){ e.st = 'va'; e.tm = 1; } }
    else if(e.st === 'va'){ e.dir = vers(e, h); if(d > 62) e.x += e.dir * (rage ? 122 : 92) * dt; if(rage && !e.appel){ e.appel = true; addText('À moi, mes perroquets !', e.x, e.y - 118, '#ffd0c0', 24); for(const q of [-150, 150]) g.ents.push(nait({ t:'mech', genre:'perroquet', x:e.x + q, y:5 * T, alive:true, ph:.8 })); }
      if(d < 84 && Math.abs(h.y - e.y) < 70 && e.tm <= .7){ e.tour = (e.tour || 0) + 1; e.st = e.tour % 2 ? 'armeP' : 'armeK'; e.tm = rage ? .34 : .46; } else if(e.tm <= 0 && d > 150){ e.st = 'leve'; e.tm = .55; } }
    else if(e.st === 'armeP' || e.st === 'armeK'){ if(e.tm <= 0){ e.st = e.st === 'armeP' ? 'poing' : 'pied'; e.tm = .26; sfx.poing(); } }
    else if(e.st === 'poing' || e.st === 'pied'){ const x = (h.x - e.x) * e.dir; if(x > -8 && x < (e.st === 'pied' ? 76 : 66) && Math.abs(h.y - e.y) < 66) attaque(e, g, h); if((e.st === 'poing' || e.st === 'pied') && e.tm <= 0){ e.st = 'repos'; e.tm = rage ? .75 : 1.05; } }
    else if(e.st === 'leve'){ if(e.tm <= 0){ tire(g, 'boulet', e.x + e.dir * 40, e.y - 40, e.dir * 250, 0, 3); sfx.thud(); e.st = 'repos'; e.tm = .9; } }
    else if(e.tm <= 0){ e.st = 'va'; e.tm = 1.4; } dansArene(e, g); }
  // il nous donne un coup : si on frappe en même temps, face à lui, c'est lui qui recule
  function attaque(e, g, h){ if(h.coup && (e.x - h.x) * h.face > -10 && h.coup.t <= COUPS[h.coup.k].b + .06){ if(!e.pare || g.t - e.pare > .4){ e.pare = g.t; sfx.bump(); eclat(g, (e.x + h.x) / 2, h.y - 34); addText('Paré !', h.x, h.y - 78, '#b8ffcf', 24); } e.st = 'sonne'; e.tm = GENRE[e.genre].boss ? .7 : .55; return; } hurt(); }
  function gagne(b, g){ const a = g.arene; g.bossAlive = false; g.bossOn = false; g.shake = 14; g.score += 2000; sfx.win(); burst(b.x, b.y - 50, '#ffe066', 44, 420); addText('Bravo ! ' + GENRE[b.genre].boss + ' est vaincu !', a ? (a.x0 + a.x1) / 2 : b.x, 5 * T, '#ffe066', 30);
    g.ents.forEach(e => { if(e.t === 'proj' || (e.t === 'mech' && e.alive && e.x > (a ? a.x0 : 0))){ e.alive = false; if(e.t === 'mech'){ e.dying = 1; e.vy = -300; } } }); if(a) for(let y = 0; y < GY; y++) g.lv.G[y][a.c1] = ' ';
    g.ents.push({ t:'gem', x:b.x, y:b.y - 40, alive:true, id:a ? a.id : 0 }); g.hero.inv = Math.max(g.hero.inv, 1); }
  /** Un pas de temps pour un ennemi, un projectile ou l'entrée de l'arène. */
  function pas(e, g, h, dt){
    if(e.t === 'arene'){ if(!g.bossOn && !g.arene && !g.inRoom && h.x > e.x + 3 * T && h.x < e.x + e.l * T - T){ const c0 = Math.floor(e.x / T), b = g.ents.find(o => o.t === 'mech' && GENRE[o.genre].boss); g.arene = { x0:(c0 + 1) * T, x1:(c0 + e.l - 1) * T, c1:c0 + e.l - 1, id:c0 * T + 16 }; for(let y = 0; y < GY; y++) g.lv.G[y][c0] = 'B'; g.bossOn = g.bossAlive = true; b.st = 'intro'; b.tm = 1.4; sfx.boss(); addText(GENRE[b.genre].boss + ' !', h.x + 130, h.y - 130, '#ffc93c', 32); g.check = { x:(c0 + 4) * T, y:GY * T }; banque(); persist(); } return; }
    if(e.t === 'proj'){ e.vie -= dt; e.rot += e.vx * dt * .06; if(e.genre !== 'boulet') e.vy += (e.genre === 'feu' ? 620 : 1300) * dt; e.x += e.vx * dt; e.y += e.vy * dt; const cx = Math.floor(e.x / T), mur = solidAt(Math.floor((e.x + Math.sign(e.vx) * e.w / 2) / T), Math.floor((e.y - 10) / T));
      if(e.genre === 'tonneau' && e.vy > 0 && solidAt(cx, Math.floor(e.y / T))){ e.y = Math.floor(e.y / T) * T; e.vy = e.vy > 260 ? -e.vy * .3 : 0; } else if(e.genre === 'feu' && solidAt(cx, Math.floor(e.y / T))) e.vie = 0;
      if(mur || e.vie <= 0 || e.y > ROWS * T + 60){ e.alive = false; burst(e.x, e.y - 10, e.genre === 'feu' ? '#ff9a3a' : e.genre === 'tonneau' ? '#a8703a' : '#6a7078', 9, 170); if(e.genre === 'tonneau') sfx.brick(); return; }
      if(e.ami){ g.ents.forEach(o => { if(o.t === 'mech' && o.alive && o.inv <= 0 && Math.abs(o.x - e.x) < o.w / 2 + 12 && e.y > o.y - o.h - 6 && e.y - e.h < o.y + 4 && e.alive){ e.alive = false; blesse(o, g, h, 3, Math.sign(e.vx)); } }); return; }
      if(Math.abs(e.x - h.x) < e.w / 2 + HW - 3 && h.y > e.y - e.h + 4 && h.y - HH < e.y - 4){ if(h.coup && (e.x - h.x) * h.face > -8) renvoie(e, g, h); else { e.alive = false; hurt(); } } return; }
    const G = GENRE[e.genre]; e.tm -= dt; e.inv = Math.max(0, e.inv - dt); e.flash = Math.max(0, e.flash - dt);
    if(e.st === 'sonne' && !G.boss){ e.x += (solidAt(Math.floor((e.x + Math.sign(e.vx) * e.w / 2) / T), Math.floor((e.y - 12) / T)) ? 0 : e.vx) * dt; e.vx *= Math.max(0, 1 - 5 * dt); if(G.pas !== vole) sol(e, dt); if(e.tm <= 0){ e.st = G.pas === vole ? 'remonte' : 'va'; e.tm = .3; } if(e.y > ROWS * T + 60) e.alive = false; return; }
    G.pas(e, g, h, dt); if(e.y > ROWS * T + 60){ e.alive = false; return; }
    // on se touche : sans frapper, c'est perdu ; en retombant sur sa tête, on rebondit
    if(e.st === 'sonne' || e.st === 'attend' || e.st === 'intro' || e.genre === 'canon') return; const m = 6;
    if(h.x + HW > e.x - e.w / 2 + m && h.x - HW < e.x + e.w / 2 - m && h.y > e.y - e.h + 4 && h.y - HH < e.y - 4){
      if(h.vy > 0 && h.y - h.vy * dt <= e.y - e.h + 16){ h.vy = -430; h.held = false; sfx.bump(); return; }
      if(h.coup && (e.x - h.x) * h.face > -12){ if(!h.coup.vus.includes(e.no) && e.inv <= 0 && actif(h)){ h.coup.vus.push(e.no); blesse(e, g, h, COUPS[h.coup.k].f, h.face); } return; } hurt(); } }
  // on renaît : les ennemis tout près s'en vont, plus rien ne vole, le grand méchant retourne à sa place (il garde ses blessures)
  function renait(g, h){ h.coup = null; g.ents.forEach(e => { if(e.t === 'proj') e.alive = false; if(e.t !== 'mech' || !e.alive) return; if(GENRE[e.genre].boss){ if(g.bossOn){ e.x = e.bx; e.y = e.by; e.st = 'intro'; e.tm = 1.4; } return; } if(e.genre !== 'canon' && Math.abs(e.x - h.x) < 280 && Math.abs(e.y - h.y) < 200){ e.alive = false; } else if(e.genre === 'canon') e.tm = 3.5; }); }

  /* ---------- dessiner ---------- */
  // les planches : [images par ligne, largeur, hauteur, x des pieds, y des pieds, hauteur du personnage debout]
  function heros(cx, h, t, id, k, gagneT){
    const p = P()['h-' + id], i = im('h-' + id); if(!p || !i) return false; const [, cw, ch, px, py, H] = p, s = 76 * k / H, run = Math.abs(h.vx) / PH.maxRun, c = h.coup; let l = 0, f = 0;   // lignes : 0 garde, 1 poing, 2 pied, 3 course ; la dernière case des lignes 0 et 1 : saut, coup de pied sauté
    if(gagneT !== undefined){ const q = Math.floor(gagneT * 2.4) % 2; l = 0; f = q ? 11 : 0; if(q) cx.translate(0, -Math.abs(Math.sin(gagneT * 7.5)) * 18); }
    else if(h.dead){ l = 0; f = 11; } else if(c){ const u = Math.min(.999, c.t / COUPS[c.k].d); if(c.k === 'vole'){ l = 1; f = 11; } else { l = c.k === 'poing' ? 1 : 2; f = [1, 2, 3, 4, 4, 4, 5, 6, 7, 8][Math.floor(u * 10)]; if(c.k === 'poing') f = [1, 2, 3, 3, 4, 4, 5, 6, 7, 8][Math.floor(u * 10)]; } }
    else if(!h.ground){ l = 0; f = 11; } else if(run > .12){ l = 3; f = Math.floor((((h.phase / (Math.PI * 2)) % 1) + 1) % 1 * 12); } else { const q = Math.floor(t * 9) % 20; l = 0; f = q < 11 ? q : 20 - q; }
    cx.imageSmoothingQuality = 'high'; cx.drawImage(i, f * cw, l * ch, cw, ch, -px * s, -py * s + 1, cw * s, ch * s);
    if(c && actif(h)){ const u = (c.t - COUPS[c.k].a) / (COUPS[c.k].b - COUPS[c.k].a); cx.globalAlpha = .5 * (1 - u); cx.strokeStyle = '#ffffff'; cx.lineWidth = 5; cx.lineCap = 'round'; cx.beginPath(); if(c.k === 'poing'){ cx.moveTo(4, -50 * k); cx.lineTo(16 + 26 * u, -50 * k); } else cx.arc(6, -30 * k, 40 * k, -.2 - u * .9, .7 - u * .9); cx.stroke(); cx.globalAlpha = 1; }
    return true; }
  function image(e, t){   // quelle planche, quelle image
    const L = n => Math.floor(t * n + e.bx * .03), un = (d, n = 11) => Math.max(0, Math.min(n - 1, Math.floor(d * n)));
    switch(e.genre){
      case 'dragonneau': return ['dragonneau', L(e.st === 'fonce' ? 26 : 13) % 12]; case 'volant': return ['volant', L(e.st === 'pique' ? 22 : 14) % 12]; case 'perroquet': return ['perroquet', L(20) % 12];
      case 'souffleur': return ['souffleur', e.st === 'gonfle' ? un((.8 - e.tm) / .8, 6) : e.st === 'feu' ? 7 + L(12) % 3 : 0];
      case 'mousse': return e.st === 'leve' ? ['moussecoup', 2 + un((.5 - e.tm) / .5, 6)] : e.st === 'coupe' ? ['moussecoup', [9, 10, 1, 0][un((.26 - e.tm) / .26, 4)]] : ['mousse', e.st === 'va' ? L(13) % 12 : 0];
      case 'gros': return e.st === 'leve' ? ['groslance', un((.6 - e.tm) / .6, 4)] : e.st === 'lance' ? ['groslance', 4 + un((.5 - e.tm) / .5, 6)] : ['gros', L(6) % 12];
      case 'roi': return e.st === 'gonfle' || e.st === 'boules' ? ['roiatt', un(1 - e.tm / .95, 6)] : e.st === 'feu' ? ['roiatt', 8 + L(10) % 3] : ['roi', e.st === 'fonce' ? L(26) % 12 : e.st === 'va' ? L(11) % 12 : e.st === 'gratte' ? L(22) % 12 : 0];
      case 'capitaine': return e.st === 'armeP' ? ['cap-poing', 1] : e.st === 'poing' ? ['cap-poing', 3 + un((.26 - e.tm) / .26, 5)] : e.st === 'armeK' ? ['cap-pied', 2] : e.st === 'pied' ? ['cap-pied', 3 + un((.26 - e.tm) / .26, 3)] : e.st === 'leve' ? ['cap-lance', un((.55 - e.tm) / .55, 5)] : ['cap-idle', L(10) % 11];
      case 'canon': return ['canon', 0]; } return null; }
  function objet(e, g, t, ctx){
    if(e.t === 'arene') return; ctx.imageSmoothingQuality = 'high';
    if(e.t === 'proj'){ ctx.translate(0, -e.h / 2);
      if(e.genre === 'feu'){ for(const [r, c] of [[15, 'rgba(255,120,30,.45)'], [10, '#ff8a2a'], [5.5, '#ffe680']]){ ctx.fillStyle = c; ctx.beginPath(); ctx.arc(Math.sin(t * 30) * 1.5, 0, r, 0, 7); ctx.fill(); } return; }
      ctx.rotate(e.rot); if(e.genre === 'boulet'){ ctx.fillStyle = '#23282f'; ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.fill(); ctx.fillStyle = e.ami ? '#b8ffcf' : '#8a94a0'; ctx.beginPath(); ctx.arc(-3.5, -4, 3, 0, 7); ctx.fill(); return; }
      ctx.fillStyle = '#8a5226'; ctx.beginPath(); ctx.arc(0, 0, 16, 0, 7); ctx.fill(); ctx.strokeStyle = '#4a2a12'; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = '#b87840'; ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.fill(); ctx.lineWidth = 1.6; ctx.beginPath(); for(const q of [-6, 0, 6]){ ctx.moveTo(q, -10); ctx.lineTo(q, 10); } ctx.stroke(); return; }
    const G = GENRE[e.genre], a = image(e, t), p = a && P()[a[0]], i = a && im(a[0]); if(e.alive && ['vise', 'gonfle', 'leve', 'armeP', 'armeK', 'gratte', 'boules'].includes(e.st)) alerte(ctx, 0, -G.H * (e.genre === 'roi' ? .98 : 1.02) - 2 + Math.sin(t * 22) * 2);
    if(!p || !i) return; const [n, cw, ch, px, py, H] = p, s = G.H / H, dir = e.genre === 'canon' ? -e.dir : e.dir; ctx.save(); ctx.scale(dir, 1); if(e.st === 'pique') ctx.rotate(.25); if(e.st === 'gonfle' && e.genre === 'souffleur'){ const q = 1 + .1 * (1 - e.tm / .8); ctx.scale(q, q); }
    if(e.flash > 0) ctx.filter = 'brightness(1.9)'; ctx.drawImage(i, Math.min(n - 1, a[1]) * cw, 0, cw, ch, -px * s, -py * s + (G.dy || 1), cw * s, ch * s); ctx.filter = 'none'; ctx.restore();
    if(e.alive && e.st === 'sonne') for(let q = 0; q < 3; q++){ ctx.font = '15px serif'; ctx.textAlign = 'center'; ctx.fillText('⭐', Math.cos(t * 6 + q * 2.1) * G.w * .4, -G.H * .95 + Math.sin(t * 6 + q * 2.1) * 6); }
    if(e.alive && !G.boss && e.pv < e.pv0){ ctx.fillStyle = '#0b1e46aa'; ctx.fillRect(-18, -G.H - 14, 36, 6); ctx.fillStyle = '#7dff9a'; ctx.fillRect(-17, -G.H - 13, 34 * e.pv / e.pv0, 4); }
    if(e.st === 'feu' && e.alive) flamme(e, t, ctx); }
  function flamme(e, t, ctx){ const L = FLAMME[e.genre] * Math.min(1, e.feu * 5), roi = e.genre === 'roi', x0 = e.dir * e.w * .38, y0 = roi ? -58 : -44; for(let q = 0; q < (roi ? 30 : 18); q++){ const u = ((q / 18) + t * 2.6) % 1, r = (roi ? 7 : 5) + u * (roi ? 17 : 13); ctx.globalAlpha = .85 * (1 - u * .6); ctx.fillStyle = ['#ffe680', '#ff9a2a', '#ff5a1a'][q % 3]; ctx.beginPath(); ctx.arc(x0 + e.dir * u * L, y0 + u * (roi ? 36 : 16) + Math.sin(q * 7 + t * 20) * (3 + u * 9), r, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
  function alerte(ctx, x, y){ ctx.fillStyle = '#c4222a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.font = '800 24px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.strokeText('!', x, y); ctx.fillText('!', x, y); }
  function eclats(g, dt, ctx){ if(!g.eclats) return; g.eclats.forEach(s => { s.t += dt; const u = s.t / .22; if(u >= 1) return; ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a); ctx.globalAlpha = 1 - u; ctx.fillStyle = '#fff7c0'; ctx.strokeStyle = '#ff9a2a'; ctx.lineWidth = 3; ctx.beginPath(); for(let q = 0; q < 16; q++){ const a = q * Math.PI / 8, r = (q % 2 ? 9 : 26) * (.6 + u); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }); g.eclats = g.eclats.filter(s => s.t < .22); }
  function hud(g, ctx, top, CW){ const b = g.bossOn && g.ents.find(e => e.t === 'mech' && e.alive && GENRE[e.genre].boss); if(!b) return; const s = Math.min(1.2, Math.max(.8, CH / 600)), g0 = 400 * s + 20, aCote = CW - 120 - g0 > 300, w = Math.min(420, aCote ? CW - 120 - g0 : CW - 60), x = aCote ? g0 + 8 : (CW - w) / 2, y = aCote ? top + 6 : (top + 70) * s + 10;   // à côté du compteur, ou dessous si l'écran est étroit
    ctx.fillStyle = '#0b1e46cc'; rr(ctx, x - 8, y - 4, w + 16, 40, 12); ctx.fill(); ctx.fillStyle = '#5a2a1a'; rr(ctx, x, y + 18, w, 12, 6); ctx.fill(); ctx.fillStyle = '#ff6a4a'; rr(ctx, x, y + 18, w * Math.max(0, b.pv) / b.pv0, 12, 6); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '800 15px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(GENRE[b.genre].boss + ' — poing 👊 et pied 🦵 !', x + w / 2, y + 13); }
  /* la matière du sol : la roche violette et ses cristaux ; les planches du bateau */
  function face(cx, cy, x, y, n, ctx){ const r = hash(cx * 9 + cy * 23);
    if(n === 37){ ctx.fillStyle = r > .5 ? '#5b4576' : '#523d6c'; ctx.fillRect(x, y, T + .5, T + .5); ctx.fillStyle = 'rgba(255,220,255,.10)'; ctx.beginPath(); ctx.ellipse(x + 8 + r * 14, y + 12 + hash(cx + cy * 5) * 10, 10, 6, r * 3, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(30,14,48,.45)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y + 20 + r * 8); ctx.lineTo(x + 14, y + 25); ctx.lineTo(x + T, y + 18 + r * 9); ctx.stroke();
      if(r > .87) for(const [q, h2, c] of [[9, 13, '#7af0ff'], [16, 19, '#b8f7ff'], [23, 11, '#5ad4f4']]){ ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x + q - 4, y + 28); ctx.lineTo(x + q, y + 28 - h2); ctx.lineTo(x + q + 4, y + 28); ctx.fill(); } return; }
    ctx.fillStyle = cy % 2 ? '#9a6636' : '#a8723e'; ctx.fillRect(x, y, T + .5, T + .5); ctx.fillStyle = 'rgba(60,30,10,.55)'; ctx.fillRect(x, y + 15, T, 2); ctx.fillRect(x, y + 30.5, T, 1.5); if((cx + cy * 2) % 4 === 0) ctx.fillRect(x + 6, y, 2, 15); if((cx + cy * 3) % 5 === 2) ctx.fillRect(x + 22, y + 17, 2, 14); ctx.fillStyle = 'rgba(255,225,170,.16)'; ctx.fillRect(x, y + 1, T, 3); ctx.fillStyle = '#4a2a12'; if(r > .6) ctx.fillRect(x + 3, y + 6, 3, 3); }

  /* ---------- les deux niveaux ---------- */
  const mondes = [
    { name:'Le Royaume des Dragons', sub:'Extra : poing, pied… et feu !', img:'jasmin/monde37.webp', sky:['#5a3a9a', '#ffb07a'], ground:'#5b4576', ground2:'#3e2c56', edge:'#241636', top:'#8fe07a', plat:'#8a6ac8', haz:'#ff6a2a', mid:'#5b4576', mid2:'#3e2c56', music:{ bpm:140, root:50 } },
    { name:'Le Bateau des Pirates', sub:'Extra : à l\'abordage !', img:'jasmin/monde38.webp', sky:['#58b4ec', '#fde6b8'], ground:'#a8723e', ground2:'#7a4e26', edge:'#4a2a12', top:'#d8a45e', plat:'#7a4a22', haz:'#1f8fb8', mid:'#a8723e', mid2:'#7a4e26', music:{ bpm:138, root:55 } }];
  const recits = [
    "Monde extra ! Un jasmin doré s'est envolé très haut, jusqu'au royaume des dragons. Ici, il faut se battre : 👊 le poing est rapide, 🦵 le pied est plus fort. Frappe avant qu'on te touche, et ne reste pas devant les flammes !",
    "Monde extra ! Le capitaine Barbe-Sel et son équipage ont volé trois jasmins dorés. Monte sur leur bateau ! Frappe les pirates avant qu'ils te touchent, casse leurs tonneaux, et renvoie-leur les boulets de canon."];
  function arene(k, boss, L, plats){ const { M, ground, set, ent } = k, GY = 12, a = k.x; ground(a, L); for(let y = 0; y < GY - 4; y++) set(a, y, 'B'); for(let y = 0; y < GY; y++) set(a + L - 1, y, 'B'); plats.forEach(([dx, y, w]) => { for(let q = 0; q < w; q++) set(a + dx + q, y, '='); }); ent('arene', a, GY - 1, { l:L, x:a * 32 + 16 }); ent('mech', a + L - 7, GY - 1, { genre:boss }); k.x = a + L; M.door(); }
  const bati = {
    37(k){ const { M, e, gem, sign, hid, warpIn, warpOut } = k, GY = 12, m = (genre, dx, cy = GY - 1, ph) => e('mech', dx, cy, { genre, ph });   // des îles de roche au-dessus de la lave
      sign(3, 'Frappe-les !'); M.flat(6); M.flat(10, { coins:4 }); hid(-6); m('dragonneau', -3); M.flat(10); m('dragonneau', -3);
      M.blocks('bpSb', 9); M.gap(3, true); M.flat(11, { coins:4 }); m('volant', -5, 7); m('dragonneau', -2); M.gap(3, true); M.flat(12); m('souffleur', -4);
      M.step(2, 7, { coins:4 }); m('dragonneau', -2, GY - 3); M.step(4, 8); m('volant', -3, 4); m('souffleur', -2, GY - 5); M.gap(4, true); M.step(4, 7, { coins:4 }); m('dragonneau', -2, GY - 5); M.stairs(4, -1); M.check(); M.flat(10, { coins:4 }); warpIn(-4);
      M.plats([[1, GY - 3, 3], [6, GY - 5, 3], [11, GY - 7, 4], [17, GY - 5, 3]], 21, true); gem(-8.5, GY - 10); m('volant', -14, 5, .6); m('volant', -5, 4, 1.2); M.flat(14); m('souffleur', -7); m('dragonneau', -2);
      M.mover(11, GY - 3, 6, 'x', true); m('volant', -6, 5); M.flat(12, { coins:5 }); m('dragonneau', -6); m('dragonneau', -2); M.blocks('cpc', 8); M.secret(); M.check(); M.flat(10, { coins:4 }); warpOut(-6); m('souffleur', -1);
      M.fragile(6); M.step(2, 8); m('dragonneau', -2, GY - 3); M.step(4, 9, { coins:4 }); m('souffleur', -5, GY - 5); m('volant', -2, 4); M.stairs(4, -1); M.flat(9); m('dragonneau', -3); m('volant', -1, 6, .5); M.blocks('cSc', 8); M.check(); M.flat(6, { coins:4 }); hid(-3);
      arene(k, 'roi', 28, [[7, GY - 3, 4], [17, GY - 3, 4]]); },
    38(k){ const { M, e, gem, sign, hid, warpIn, warpOut, ent } = k, GY = 12, m = (genre, dx, cy = GY - 1, ph) => e('mech', dx, cy, { genre, ph });   // le pont, les mâts, la cale, la dunette
      sign(3, 'À l\'abordage !'); M.flat(6); M.flat(10, { coins:4 }); hid(-6); m('mousse', -3); M.flat(11); m('mousse', -3);
      M.blocks('bpSb', 9); m('perroquet', -3, 6); M.gap(3, true); M.flat(13, { coins:4 }); m('gros', -3); M.gap(3, true); M.flat(12); m('mousse', -6); m('mousse', -2); m('perroquet', -4, 5);
      M.step(3, 7, { coins:4 }); m('mousse', -2, GY - 4); M.step(5, 8); m('gros', -2, GY - 6); M.gap(4, true); M.step(5, 7, { coins:4 }); m('perroquet', -4, 3); m('mousse', -2, GY - 6); M.stairs(5, -1); M.check(); M.flat(10, { coins:4 }); warpIn(-4);
      M.plats([[1, GY - 3, 3], [6, GY - 5, 3], [11, GY - 7, 4], [17, GY - 5, 3]], 21, true); gem(-8.5, GY - 10); m('perroquet', -14, 5, .6); m('perroquet', -5, 4, 1.2); M.flat(18, { coins:5 }); m('mousse', -10); m('canon', -3);
      M.mover(11, GY - 3, 6, 'x', true); m('perroquet', -6, 5); M.flat(13, { coins:5 }); m('mousse', -6); m('gros', -2); M.blocks('cpc', 8); M.secret(); M.check(); M.flat(16, { coins:4 }); warpOut(-12); m('mousse', -6); m('canon', -2);
      M.gap(4, true); M.step(2, 8); m('mousse', -2, GY - 3); M.step(4, 10, { coins:4 }); m('gros', -3, GY - 5); m('perroquet', -6, 4); M.stairs(4, -1); M.flat(10); m('mousse', -5); m('mousse', -2); M.blocks('cSc', 8); M.check(); M.flat(6, { coins:4 }); hid(-3);
      arene(k, 'capitaine', 28, [[6, GY - 3, 4], [18, GY - 3, 4]]); } };
  return { COUPS, GENRE, mondes, recits, bati, frappe, coups, nait, pas, renait, heros, objet, eclats, hud, face, images, boss:e => !!(GENRE[e.genre] || {}).boss };
})();
