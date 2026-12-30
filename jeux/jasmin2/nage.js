/* La nage du Jasmin (30/12, demande du papa : « un monde 100 % dans l'eau de la mer, avec requin, méduse…, le héros nage avec de vrais mouvements et saute dans l'eau »).
   Commun aux Jasmin 2, 3 et 4 (télé). Deux choses :
   1. dans TOUS les mondes où l'on plonge, le héros à pied nage pour de vrai (la brasse, planches jasmin2/nage/<héros>.webp : docs/nage/build.py) ;
   2. dans les 9 bassins des mondes 10 Tabarka, 14 Kairouan, 18 Tamerza, 20 Kerkennah, 31 El Haouaria et 34 Korbous (30/12 au soir, demande du papa : « la même chose dans les autres mondes »),
      et dans tout le monde 36, l'île de la Galite (lv.tout), la surface est à lv.mer, on va dans les quatre directions (A monte, B ou ▼ plonge), on bondit hors de l'eau,
      et les ennemis nagent aussi : requins, méduses, murènes, poulpes ; la tortue, elle, est une amie.
   La page donne ses outils (T, tileAt, solidAt, sfx, burst, addText, ctx, hash, rr…) : ce fichier ne s'en sert qu'une fois le jeu lancé. */
window.NAGE = (() => {
  'use strict';
  const MER = 36, SURF = 144, BAIN = 224;   // la surface des bassins des autres mondes ; et celle du monde 36 (en pixels) : quatre cases et demie de ciel, sept et demie d'eau
  const IM = {}, planche = id => { const P = (window.NAGEURS || {})[id]; if(!P) return null; let i = IM[id]; if(!i){ i = IM[id] = new Image(); i.onload = () => { i.ok = true; }; i.src = `jasmin2/nage/${id}.webp?v=${window.NAGEURS.v}`; } return i.ok ? { im:i, P } : null; };
  const dansMer = (g, x) => !!(g.lv.mer && g.lv.sea.some(([a, b]) => x >= a * T && x < b * T));
  const surface = g => g.lv.mer;

  /* ---------- nager (le monde 36) ---------- */
  // sous l'eau on est couché : plus large et moins haut (seulement s'il y a la place) ; et l'eau, l'air du bond et le plongeon se dessinent avec la planche du nageur
  function taille(g, h, dt){
    const veut = g.lv.tout || h.swim; if(!!h.couche !== !!veut){ const [w, y] = veut ? [18, 32] : [10, 40]; if(!boxHitsSolid(h.x - w, h.y - y, h.x + w, h.y - .5)) h.couche = veut; } HW = h.couche ? 18 : 10; HH = h.couche ? 32 : 40;
    if(h.swim) h.eau = true; else if(h.ground || !dansMer(g, h.x)) h.eau = false; else if(h.vy > 60 && h.y < g.lv.mer + 30) h.eau = true;
    if(!g.lv.tout && g.nageur !== h.swim){ g.nageur = h.swim; document.body.classList.toggle('mer', h.swim); if(h.swim && !g.dit){ g.dit = true; addText('▲ monte   ▼ plonge', h.x, h.y - 70, '#e8f8ff', 24); } } }
  function vitesse(g, h, dir, dt){   // de gauche à droite : l'eau freine doucement, on glisse entre deux brasses
    const V = h.tea > 0 ? 330 : h.runT > 1 ? 235 : 190, c = courant(g, h); h.vx += (dir * V + c.vx - h.vx) * Math.min(1, dt * (dir ? 5 : 2.6)); }
  function brasse(g, h, monte, plonge, coup, dt){   // de haut en bas : A monte, B (ou ▼) plonge ; sans rien toucher, on descend tout doucement
    const c = courant(g, h), v = (monte ? -215 : plonge ? 235 : 20) + c.vy; h.vy += (v - h.vy) * Math.min(1, dt * (c.vy ? 7 : 5));
    if(coup){ h.vy = Math.min(h.vy, -235); h.ground = false; h.nph = 0; sfx.swim(); for(let q = 0; q < 4; q++) bulle(g, h.x - h.face * 20, h.y - 16, 2 + Math.random() * 3); } }
  // on sort de l'eau : un bond de dauphin si on monte vraiment, sinon on reste à flotter
  function bond(g, h, monte){ if(monte || h.vy < -260){ h.vy = Math.min(-525, h.vy); h.held = true; h.exitSwim = .3; gerbe(g, h.x, 9); sfx.swim(); } else h.vy = Math.max(h.vy, -90); }
  function plouf(g, h){ gerbe(g, h.x, Math.min(16, 5 + Math.abs(h.vy) / 45)); if(h.vy > 200) sfx.swim(); h.vy *= .62; }
  function gerbe(g, x, n){ const y = surface(g); for(let q = 0; q < n; q++) g.parts.push({ x:x + (Math.random() - .5) * 26, y, vx:(Math.random() - .5) * 230, vy:-90 - Math.random() * 230, life:.75, c:q % 3 ? '#e8f8ff' : '#9fdcf4', r:3 + Math.random() * 3, grav:true }); }
  function courant(g, h){ const r = { vx:0, vy:0 }, y = h.y - 16; (g.lv.courants || []).forEach(c => { if(h.x > c.x0 && h.x < c.x1 && y > c.y0 && y < c.y1){ r.vx += c.vx; r.vy += c.vy; } }); return r; }
  // le corps suit le mouvement : la cadence de la brasse, et l'inclinaison (le nez vers où l'on va)
  function corps(g, h, dt){
    taille(g, h, dt);
    if(g.lv.mer && h.swim && h.vy >= 0 && !h.ground && boxHitsSolid(h.x - HW + 2, h.y, h.x + HW - 2, h.y + 1.5)) h.ground = true;   // posé sur le fond : la porte et la jarre magique s'ouvrent
    const v = Math.hypot(h.vx, h.vy); if(h.swim) h.nph = ((h.nph || 0) + dt * (5.5 + Math.min(1, v / 210) * 10)) % 16;
    const vise = h.swim ? Math.atan2(h.vy - 20, Math.abs(h.vx) + 95) : Math.atan2(h.vy, Math.abs(h.vx) + 130); h.ang = (h.ang || 0) + (Math.max(-1.15, Math.min(1.15, vise)) - (h.ang || 0)) * Math.min(1, dt * 9);
    if(h.swim && Math.random() < dt * 1.6) bulle(g, h.x + h.face * 26, h.y - 24, 1.5 + Math.random() * 2.5); }
  function bulle(g, x, y, r){ const B = g.bulles = g.bulles || []; if(B.length < 70) B.push({ x, y, r, p:Math.random() * 6 }); }
  function bulles(g, dt){ if(!g.bulles) return; const s = surface(g); g.bulles.forEach(b => { b.y -= (34 + b.r * 9) * dt; b.p += dt * 4; b.x += Math.sin(b.p) * 9 * dt; }); g.bulles = g.bulles.filter(b => b.y > s + 3);
    if(g.lv.mer) (g.lv.courants || []).forEach(c => { if(c.vy < 0 && Math.random() < dt * 16) bulle(g, c.x0 + Math.random() * (c.x1 - c.x0), c.y1, 2 + Math.random() * 4); }); }

  /** Le héros qui nage (tourné vers la droite, ses pieds seraient à y = 0) ; rend faux si sa planche n'est pas prête : la page dessine alors comme avant. */
  function dessine(cx, id, k, h, enMer){
    const p = planche(id); if(!p) return false; const { im, P } = p, f = h.swim ? Math.floor(h.nph || 0) % P.n : P.g, s = 76 * k * 1.24 / P.l;
    cx.save(); cx.translate(0, enMer ? -16 : -20); if(!h.dead) cx.rotate(h.ang || 0); cx.imageSmoothingQuality = 'high'; cx.drawImage(im, f * P.cw, 0, P.cw, P.ch, -P.x * s, -P.y * s, P.cw * s, P.ch * s); cx.restore(); return true; }

  /* ---------- ceux qui vivent là ---------- */
  function requin(e, g, h, dt){
    const vu = h.swim && !h.dead && Math.abs(h.x - e.x) < 270 && Math.abs(h.y - 14 - e.y) < 125, cote = Math.sign(h.x - e.x) || 1; e.tm = (e.tm || 0) - dt;
    if(e.st === 'vise'){ e.dir = cote; if(e.tm <= 0){ e.st = 'fonce'; e.tm = 1.05; sfx.boss(); } }
    else if(e.st === 'fonce'){ e.x += e.dir * (e.grand ? 235 : 265) * dt; e.y += Math.max(-75, Math.min(75, (h.y - 2 - e.y) * 2)) * dt; if(e.tm <= 0){ e.st = 'repos'; e.tm = 1.9; } }
    else { const r = e.st === 'repos'; if(r && e.tm <= 0) e.st = 'rode'; e.x += e.dir * (r ? 42 : 78) * dt; e.y += (e.by - e.y) * Math.min(1, dt * .9); if(e.x < e.bx - e.va * T) e.dir = 1; if(e.x > e.bx + e.va * T) e.dir = -1; if(!r && vu && cote === e.dir){ e.st = 'vise'; e.tm = e.grand ? .75 : .6; } }
    const nez = e.x + e.dir * (e.w / 2 + 4); if(solidAt(Math.floor(nez / T), Math.floor((e.y - e.h / 2) / T))){ e.x -= e.dir * 5; e.dir *= -1; if(e.st === 'fonce' || e.st === 'vise'){ e.st = 'repos'; e.tm = 1.6; } }
    e.y = Math.max(g.lv.mer + e.h + 12, Math.min(ROWS * T - 6, e.y)); if(solidAt(Math.floor(e.x / T), Math.floor(e.y / T))) e.y = Math.floor(e.y / T) * T - 1;
    e.fonce = e.st === 'vise' || e.st === 'fonce'; }
  // la murène : elle se cache dans son trou, montre le bout du nez, puis jaillit
  const sortie = c => c < 1.7 ? 0 : c < 2.4 ? 13 : c < 2.6 ? 13 + (c - 2.4) * 250 : c < 3.4 ? 63 : Math.max(0, 63 - (c - 3.4) * 160);
  function murene(e){ e.ext = sortie((e.t2 + (e.ph || 0)) % 3.9); e.dedans = e.ext < 20; e.dir = e.sens; e.x = e.bx + e.sens * e.ext / 2; e.w = Math.max(6, e.ext - 8); }
  function bouge(e, g, h, dt){
    if(e.nage === 'meduse'){ e.x = e.bx + Math.sin(e.t2 * .7) * 9; e.y = e.by + Math.sin(e.t2 * (e.v || 1.15) + (e.ph || 0)) * e.amp; e.dir = 1; }
    else if(e.nage === 'requin') requin(e, g, h, dt);
    else if(e.nage === 'murene') murene(e);
    else if(e.nage === 'tortue'){ e.x = e.bx + Math.sin(e.t2 * .55) * 110; e.y = e.by + Math.sin(e.t2 * 1.3) * 16; e.dir = Math.cos(e.t2 * .55) > 0 ? 1 : -1; e.pause = Math.max(0, (e.pause || 0) - dt); }
    else { e.x = e.bx + Math.sin(e.t2 * 1.2) * 70; e.y = e.by + Math.sin(e.t2 * 2.6) * 18; e.dir = Math.cos(e.t2 * 1.2) > 0 ? 1 : -1; } }   // poulpe, poisson, carpe
  /** On se touche : rend vrai si c'est réglé ici. La tortue pousse ; la méduse et la murène piquent toujours ; un requin ou un poisson, on peut lui plonger sur le dos. */
  function touche(e, g, h){
    if(e.nage === 'tortue'){ if(!e.pause){ e.pause = 9; h.tea = Math.max(h.tea, 5); sfx.power(); addText('🐢 La tortue te pousse : vite !', h.x, h.y - 60, '#b8ffcf', 22); for(let q = 0; q < 14; q++) bulle(g, h.x + (Math.random() - .5) * 50, h.y - Math.random() * 30, 2 + Math.random() * 4); } return true; }
    if(e.nage === 'murene' && e.dedans) return true;
    if(e.nage === 'meduse' || e.nage === 'murene'){ hurt(); return true; }
    return false; }

  /* ---------- dessiner ---------- */
  const B2 = { requin:{ f:'requin-anim', h:50 }, meduse:{ f:'meduse-anim', h:58 }, murene:{ f:'murene-anim', h:30 }, tortue:{ f:'tortue-anim', h:44 }, silure:{ f:'silure-anim', h:54 }, carpe:{ f:'carpe-anim', h:36 }, poulpe:{ f:'poulpe-anim', h:39 }, poisson:{ f:'poisson-anim', h:31 } };
  let charge = false; function images(){ if(charge) return; charge = true; for(const k in B2){ const b = B2[k], im = new Image(); im.onload = () => { b.im = im; b.cw = im.naturalWidth / 12; b.ch = im.naturalHeight; }; im.src = `jasmin2/${b.f}.webp?v=1`; } }
  function objet(e, g, t, ctx){   // le repère est déjà au bas de l'animal
    if(e.t === 'deco' && e.kind === 'barque'){ barque(ctx, t); return true; }
    const b = e.nage && B2[e.peau || e.nage]; if(!b) return false; if(!b.im) return true;
    const gr = e.grand ? 1.75 : 1, H = b.h * gr, w = H * b.cw / b.ch, f = Math.floor(t * (e.nage === 'requin' ? (e.st === 'fonce' ? 22 : 12) : e.nage === 'murene' ? 14 : 9) + e.bx * .03) % 12; ctx.imageSmoothingQuality = 'high';
    if(e.fonce && e.alive) alerte(ctx, 0, -H - 4 + Math.sin(t * 20) * 2);
    if(e.nage === 'murene'){ const s = e.sens; ctx.translate(e.bx - e.x, 0); ctx.scale(s, 1); ctx.fillStyle = '#1c1220'; ctx.beginPath(); ctx.ellipse(-2, -13, 9, 17, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.rect(0, -60, 120, 90); ctx.clip(); if(e.ext > 1) ctx.drawImage(b.im, f * b.cw, 0, b.cw, b.ch, e.ext - w, -H + 2, w, H); return true; }
    ctx.scale(e.dir, 1); if(e.nage === 'requin' && e.st === 'fonce') ctx.rotate(Math.sin(t * 30) * .03); ctx.drawImage(b.im, f * b.cw, 0, b.cw, b.ch, -w / 2, -H + (e.nage === 'meduse' ? 14 : 6 * gr), w, H); return true; }
  function alerte(ctx, x, y){ ctx.fillStyle = '#c4222a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.font = '800 22px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.strokeText('!', x, y); ctx.fillText('!', x, y); }
  function barque(ctx, t){ ctx.save(); ctx.translate(0, Math.sin(t * 1.6) * 2); ctx.rotate(Math.sin(t * 1.1) * .03);   // une barque de pêcheur, bleue et blanche ; le repère est à la surface
    ctx.fillStyle = '#f6f0e2'; ctx.beginPath(); ctx.moveTo(-66, -26); ctx.quadraticCurveTo(-50, 10, -24, 12); ctx.lineTo(28, 12); ctx.quadraticCurveTo(54, 10, 70, -28); ctx.quadraticCurveTo(0, -12, -66, -26); ctx.fill();
    ctx.fillStyle = '#1f6fc4'; ctx.beginPath(); ctx.moveTo(-66, -26); ctx.quadraticCurveTo(0, -12, 70, -28); ctx.lineTo(66, -18); ctx.quadraticCurveTo(0, -2, -61, -16); ctx.fill(); ctx.fillStyle = '#c4322f'; ctx.fillRect(-46, -4, 96, 3); ctx.fillStyle = '#7a4a22'; ctx.fillRect(-2, -66, 4, 50); ctx.fillStyle = '#ffc93c'; ctx.beginPath(); ctx.moveTo(2, -66); ctx.lineTo(24, -59); ctx.lineTo(2, -52); ctx.fill(); ctx.restore(); }
  function filet(cx, cy, x, y, ctx){   // un filet de pêche : des mailles et des bouchons
    ctx.fillStyle = 'rgba(20,60,80,.28)'; ctx.fillRect(x, y, T, T); ctx.strokeStyle = '#f2e6c4'; ctx.lineWidth = 1.6; ctx.beginPath(); for(let q = 0; q <= T; q += 8){ ctx.moveTo(x + q, y); ctx.lineTo(x, y + q); ctx.moveTo(x + T, y + q); ctx.lineTo(x + q, y + T); ctx.moveTo(x + q, y); ctx.lineTo(x + T, y + T - q); ctx.moveTo(x, y + q); ctx.lineTo(x + T - q, y + T); } ctx.stroke();
    if(tileAt(cx, cy + 1) !== 'n'){ ctx.fillStyle = '#8a8f98'; for(let q = 5; q < T; q += 11){ ctx.beginPath(); ctx.arc(x + q, y + T, 4, 0, 7); ctx.fill(); } } if(tileAt(cx, cy - 1) !== 'n'){ ctx.fillStyle = '#e8803a'; for(let q = 5; q < T; q += 11){ ctx.beginPath(); ctx.arc(x + q, y + 2, 5, 0, 7); ctx.fill(); } } }
  // la matière : le sable du fond, et des rochers ronds
  function face(cx, cy, x, y, ctx){
    if(cy > 11){ ctx.fillStyle = cy === 12 ? '#e2c98f' : cy === 13 ? '#d2b67c' : '#c0a26a'; ctx.fillRect(x, y, T + .5, T + .5); ctx.fillStyle = 'rgba(140,104,56,.4)'; for(let q = 0; q < 4; q++) ctx.fillRect(x + hash(cx * 7 + cy * 31 + q) * 28, y + 7 + hash(cx * 13 + cy * 5 + q * 3) * 22, 2.4, 2);
      if(hash(cx * 17 + cy * 41) > .9){ ctx.fillStyle = '#fbeee0'; ctx.beginPath(); ctx.arc(x + 16, y + 21, 5.5, Math.PI, 0); ctx.fill(); ctx.strokeStyle = '#d08a78'; ctx.lineWidth = 1; ctx.beginPath(); for(const a of [-3, 0, 3]){ ctx.moveTo(x + 16, y + 21); ctx.lineTo(x + 16 + a, y + 16.5); } ctx.stroke(); } return; }
    const r = hash(cx * 9 + cy * 23); ctx.fillStyle = r > .5 ? '#86737c' : '#7b6972'; ctx.fillRect(x, y, T + .5, T + .5); ctx.fillStyle = '#9c8a90'; ctx.beginPath(); ctx.ellipse(x + 11 + hash(cx * 3 + cy * 7) * 9, y + 10 + hash(cx * 5 + cy) * 9, 10 + hash(cx + cy * 19) * 7, 8 + hash(cx * 21 + cy) * 4, r * 2 - 1, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,240,230,.20)'; ctx.beginPath(); ctx.ellipse(x + 11, y + 9, 7, 4, -.4, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(50,30,50,.30)'; ctx.beginPath(); ctx.ellipse(x + 20, y + 29, 12, 3.5, 0, 0, 7); ctx.fill();
    if(r > .9){ ctx.fillStyle = '#e2545e'; for(const [a, b, c] of [[22, 20, 4], [26, 15, 3], [18, 25, 3]]){ ctx.beginPath(); ctx.arc(x + a, y + b, c, 0, 7); ctx.fill(); } } else if(r < .04){ ctx.fillStyle = '#e8c04a'; ctx.beginPath(); for(let q = 0; q < 10; q++){ const a = q * Math.PI / 5 - 1.57, l = q % 2 ? 3 : 7; ctx.lineTo(x + 16 + Math.cos(a) * l, y + 17 + Math.sin(a) * l); } ctx.fill(); } }
  function herbes(g, t, ctx){   // la posidonie qui ondule sur le sable, le corail rouge, et les colonnes de bulles
    const c0 = Math.max(0, Math.floor(g.camX / T) - 1), c1 = Math.min(g.lv.W, Math.ceil((g.camX + VW) / T) + 1); ctx.lineCap = 'round';
    for(let cx = c0; cx < c1; cx++) for(let cy = 5; cy < ROWS; cy++){ if(g.lv.G[cy][cx] !== '#' || g.lv.G[cy - 1][cx] !== ' ' || !dansMer(g, cx * T) || cy * T < g.lv.mer + 20) continue; const r = hash(cx * 11 + cy * 3), x = cx * T, y = cy * T; if(r < .38) continue;
      if(r > .9 && DOUCE.has(g.lv.n)) continue; if(r > .9){ ctx.strokeStyle = '#d8323c'; ctx.lineWidth = 4; ctx.beginPath(); for(const [a, l] of [[-.6, 17], [-.15, 24], [.3, 20], [.75, 15]]){ ctx.moveTo(x + 16, y); ctx.lineTo(x + 16 + Math.sin(a) * l, y - Math.cos(a) * l); } ctx.stroke(); ctx.fillStyle = '#f0626a'; for(const [a, l] of [[-.6, 17], [-.15, 24], [.3, 20], [.75, 15]]){ ctx.beginPath(); ctx.arc(x + 16 + Math.sin(a) * l, y - Math.cos(a) * l, 3, 0, 7); ctx.fill(); } continue; }
      for(let q = 0; q < 5; q++){ const h = 13 + hash(cx * 5 + q * 17) * 19, s = Math.sin(t * 1.3 + cx * .5 + q) * 5; ctx.strokeStyle = DOUCE.has(g.lv.n) ? (q % 2 ? '#7fb24a' : '#5a9440') : q % 2 ? '#2f8f5a' : '#1f6f4c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 4 + q * 6, y + 1); ctx.quadraticCurveTo(x + 4 + q * 6, y - h * .6, x + 4 + q * 6 + s, y - h); ctx.stroke(); } }
    (g.lv.courants || []).forEach(c => { if(c.x1 < g.camX || c.x0 > g.camX + VW) return; ctx.strokeStyle = 'rgba(255,255,255,.38)'; ctx.lineWidth = 2.5;
      if(c.vy){ ctx.fillStyle = 'rgba(214,244,255,.16)'; ctx.fillRect(c.x0, c.y0, c.x1 - c.x0, c.y1 - c.y0); return; }
      for(let q = 0; q < 12; q++){ const L = c.x1 - c.x0, u = (((t * c.vx * 1.5 + q * 97) % L) + L) % L, y = c.y0 + 8 + (q * 37) % (c.y1 - c.y0 - 12); ctx.globalAlpha = .75 * Math.sin(u / L * Math.PI); ctx.beginPath(); ctx.moveTo(c.x0 + u, y); ctx.quadraticCurveTo(c.x0 + u + 16, y - 5, c.x0 + u + 32, y); ctx.stroke(); } ctx.globalAlpha = 1; }); }
  // le fond d'un bassin, derrière les rochers : on voit sous l'eau (la mer = le bas du fond du monde 36 ; un bassin de pierre ; une vasque du canyon)
  const FD = {}; function fondIm(n){ const k = n === 14 ? 'bassin' : n === 18 ? 'canyon' : 'mer'; if(!FD[k]){ const im = FD[k] = new Image(); im.onload = () => { im.ok = true; }; im.src = k === 'mer' ? 'jasmin/monde36.webp' : `jasmin2/nage/fond-${k}.webp?v=${window.NAGEURS.v}`; } return FD[k]; }
  function fond(g, ctx){ const m = g.lv.mer, im = fondIm(g.lv.n), H = ROWS * T - m; if(g.lv.tout) return;
    g.lv.sea.forEach(([a, b]) => { const x0 = a * T, x1 = b * T; if(x1 < g.camX || x0 > g.camX + VW) return; ctx.save(); ctx.beginPath(); ctx.rect(x0, m, x1 - x0, H); ctx.clip(); ctx.fillStyle = DOUCE.has(g.lv.n) ? '#4fae9c' : '#46b4cc'; ctx.fillRect(x0, m, x1 - x0, H);
      if(im.ok){ const sy = im.naturalHeight > 600 ? 203 : 0, sh = im.naturalHeight - sy, w = im.naturalWidth * H / sh, d = (g.camX - x0) * .35; for(let q = Math.floor((x0 - x0 - d) / w) - 1; q * w + d < x1 - x0; q++){ const x = x0 + q * w + d; if(x + w < x0) continue; ctx.save(); if(q & 1){ ctx.translate(x + w, 0); ctx.scale(-1, 1); } else ctx.translate(x, 0); ctx.drawImage(im, 0, sy, im.naturalWidth, sh, 0, m, w + 1, H); ctx.restore(); } }
      ctx.restore(); }); }
  function eau(g, t, ctx){   // l'eau, par-dessus tout ce qui y nage
    const SURF = g.lv.mer, BAS = (g.lv.tout ? 12 : 14) * T;
    g.lv.sea.forEach(([a, b]) => { const x0 = Math.max(a * T, g.camX - 8), x1 = Math.min(b * T, g.camX + VW + 8); if(x1 <= x0) return;
      const gr = ctx.createLinearGradient(0, SURF, 0, ROWS * T); gr.addColorStop(0, 'rgba(90,205,235,.12)'); gr.addColorStop(1, 'rgba(10,60,140,.30)'); ctx.fillStyle = gr; ctx.fillRect(x0, SURF, x1 - x0, ROWS * T - SURF);
      ctx.save(); ctx.beginPath(); ctx.rect(x0, SURF, x1 - x0, BAS - SURF); ctx.clip(); for(let q = Math.floor(x0 / 210) - 1; q * 210 < x1 + 200; q++){ const w = 34 + hash(q * 7) * 40; ctx.globalAlpha = .07 + .05 * Math.sin(t * .8 + q * 2); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(q * 210, SURF); ctx.lineTo(q * 210 + w, SURF); ctx.lineTo(q * 210 + w - 90, ROWS * T); ctx.lineTo(q * 210 - 150, ROWS * T); ctx.fill(); } ctx.restore(); ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.moveTo(x0, SURF + 9); for(let x = x0; x <= x1; x += 10) ctx.lineTo(x, SURF + Math.sin(t * 2.4 + x * .035) * 3.5 + Math.sin(t * 1.5 - x * .021) * 2); ctx.lineTo(x1, SURF + 9); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill(); });
    bullesDessin(g, ctx); }
  function bullesDessin(g, ctx){ if(!g.bulles) return; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.fillStyle = 'rgba(220,245,255,.35)'; ctx.lineWidth = 1.2; g.bulles.forEach(b => { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); ctx.stroke(); }); }

  /* ---------- les outils pour bâtir sous l'eau : sol = la case du fond, s = la case de la surface ---------- */
  const DOUCE = new Set([14, 18]);   // Kairouan, Tamerza : de l'eau douce (carpes, silure, ni corail ni méduse)
  const outils = ({ set, ent, coins }, courants, sol, s) => ({
    roc:(cx, haut, l = 1) => { for(let i = cx; i < cx + l; i++) for(let y = haut; y < sol; y++) set(i, y, '#'); },      // un rocher posé sur le fond
    ile:(cx, l, haut, bas) => { for(let i = cx; i < cx + l; i++) for(let y = haut; y <= bas; y++) set(i, y, '#'); },     // un rocher suspendu : on passe dessous, ou par-dessus d'un bond
    filets:(cx, l, bas) => { for(let i = cx; i < cx + l; i++) for(let y = s; y <= bas; y++) set(i, y, 'n'); ent('deco', cx + (l - 1) / 2, 0, { kind:'barque', y:s * T + (s === 4 ? 18 : 2) }); },   // une barque et son filet : on passe dessous
    oursins:(cx, l, y = sol - 1) => { for(let i = cx; i < cx + l; i++) set(i, y, '^'); },
    meduse:(cx, cy, amp, ph = 0, v = 1.15) => ent('bird', cx, cy, { nage:'meduse', amp, ph, v, w:30, h:34 }),
    requin:(cx, cy, va, grand) => ent('bird', cx, cy, { nage:'requin', charge:true, va, grand:!!grand, w:grand ? 92 : 56, h:grand ? 44 : 26 }),
    silure:(cx, cy, va) => ent('bird', cx, cy, { nage:'requin', peau:'silure', charge:true, va, w:58, h:28 }),
    murene:(cx, cy, sens, ph = 0) => ent('bird', cx, cy, { nage:'murene', sens, ph, w:10, h:20, y:cy * T + 29, x:cx * T + (sens > 0 ? T : 0) }),
    tortue:(cx, cy) => ent('bird', cx, cy, { nage:'tortue', w:50, h:30 }), poulpe:(cx, cy) => ent('bird', cx, cy, { nage:'poulpe', w:30, h:26 }), poisson:(cx, cy) => ent('bird', cx, cy, { nage:'poisson', w:30, h:22 }), carpe:(cx, cy) => ent('bird', cx, cy, { nage:'carpe', w:34, h:22 }),
    flot:(cx, l, y0, y1, vx, vy) => courants.push({ x0:cx * T, x1:(cx + l) * T, y0:y0 * T, y1:y1 * T, vx, vy }),
    geyser:(cx, l = 2) => courants.push({ x0:cx * T, x1:(cx + l) * T, y0:(s === 4 ? 4.5 : s) * T, y1:sol * T, vx:0, vy:-250 }), coins });
  /* Les bassins des autres mondes : [largeur, ce qu'il y a dedans (o = outils, a = la première case, gem = pose le jasmin)]. Surface : case 7 ; fond : case 14 ; berges : case 6 (on les atteint d'un bond). */
  const BASSINS = {
    10:[[44, (o, a, gem) => { o.roc(a + 6, 10); o.meduse(a + 10, 10, 58); o.roc(a + 14, 9); o.poisson(a + 18, 9); gem(a + 17, 13); o.roc(a + 21, 11, 2); o.geyser(a + 25); o.requin(a + 34, 10, 5); o.roc(a + 40, 11); o.coins(a + 2, 9, 3, false); o.coins(a + 8, 12, 3, true); o.coins(a + 24, 6, 5, true); o.coins(a + 31, 12, 5, false); }],   // Tabarka : le jardin de corail
        [48, (o, a) => { o.poulpe(a + 5, 9); o.ile(a + 10, 7, 5, 9); o.murene(a + 16, 9, 1); o.meduse(a + 21, 10, 58, 1); o.meduse(a + 26, 10, 58, 3.4); o.roc(a + 30, 10); o.requin(a + 38, 10, 5); o.poisson(a + 44, 9); o.coins(a + 2, 12, 3, false); o.coins(a + 11, 12, 5, false); o.coins(a + 11, 4, 5, false); o.coins(a + 22, 8, 3, false); o.coins(a + 34, 12, 4, false); }]],
    14:[[42, (o, a, gem) => { o.carpe(a + 5, 9); o.roc(a + 9, 11, 2); o.carpe(a + 14, 11); o.geyser(a + 16); o.roc(a + 20, 5, 2); gem(a + 23, 13); o.murene(a + 21, 10, 1, 1); o.tortue(a + 29, 9); o.carpe(a + 36, 11); o.roc(a + 38, 11); o.coins(a + 2, 12, 4, false); o.coins(a + 17, 5, 7, true); o.coins(a + 27, 12, 6, false); }],   // Kairouan : le grand bassin des Aghlabides et son pilier au milieu
        [44, (o, a) => { o.roc(a + 6, 10); o.carpe(a + 10, 9); o.ile(a + 14, 5, 5, 9); o.murene(a + 14, 9, -1, 2); o.silure(a + 27, 10, 6); o.roc(a + 35, 10); o.carpe(a + 40, 9); o.coins(a + 2, 9, 3, false); o.coins(a + 14, 12, 5, false); o.coins(a + 22, 8, 4, true); o.coins(a + 29, 12, 4, false); }]],
    18:[[42, (o, a, gem) => { o.flot(a + 2, 3, 7, 12, 0, 130); o.carpe(a + 8, 9); o.roc(a + 11, 10, 2); o.flot(a + 14, 7, 8, 14, -85, 0); o.carpe(a + 18, 11); gem(a + 16, 13); o.roc(a + 22, 9); o.silure(a + 30, 10, 5); o.geyser(a + 36); o.coins(a + 6, 12, 4, false); o.coins(a + 15, 9, 4, false); o.coins(a + 26, 12, 5, false); o.coins(a + 34, 6, 5, true); }]],   // Tamerza : la vasque sous la cascade
    20:[[46, (o, a, gem) => { o.poulpe(a + 4, 11); o.filets(a + 9, 2, 10); o.meduse(a + 15, 10, 58); o.poulpe(a + 19, 9); gem(a + 21, 13); o.filets(a + 24, 3, 10); o.requin(a + 34, 10, 5); o.poisson(a + 41, 9); o.coins(a + 5, 9, 3, false); o.coins(a + 11, 12, 3, false); o.coins(a + 17, 11, 3, true); o.coins(a + 29, 9, 5, true); o.coins(a + 38, 12, 4, false); }]],   // Kerkennah : les barques et leurs filets
    31:[[46, (o, a, gem) => { o.roc(a + 6, 10); o.poulpe(a + 9, 9); o.ile(a + 13, 8, 4, 9); o.oursins(a + 15, 2, 13); o.murene(a + 20, 9, 1); o.roc(a + 25, 11, 2); o.murene(a + 25, 12, -1, 2); gem(a + 23, 13); o.meduse(a + 30, 10, 60); o.requin(a + 37, 10, 5); o.roc(a + 43, 11); o.coins(a + 2, 12, 3, false); o.coins(a + 13, 11, 2, false); o.coins(a + 18, 11, 2, false); o.coins(a + 33, 8, 5, true); }],   // El Haouaria : la grotte marine
        [44, (o, a) => { o.meduse(a + 5, 10, 60); o.meduse(a + 10, 10, 60, 2); o.meduse(a + 15, 10, 60, 4); o.ile(a + 19, 6, 5, 8); o.oursins(a + 21, 2, 13); o.murene(a + 24, 8, 1, 1); o.requin(a + 33, 10, 7); o.coins(a + 7, 8, 2, false); o.coins(a + 12, 12, 2, false); o.coins(a + 19, 11, 6, false); o.coins(a + 29, 12, 4, false); }]],
    34:[[48, (o, a, gem) => { o.geyser(a + 5); o.poulpe(a + 9, 11); o.roc(a + 12, 9); o.geyser(a + 15); o.meduse(a + 20, 10, 60); gem(a + 23, 13); o.oursins(a + 25, 2, 13); o.roc(a + 28, 10, 2); o.murene(a + 29, 10, 1); o.requin(a + 38, 10, 5); o.geyser(a + 44); o.coins(a + 4, 6, 4, true); o.coins(a + 14, 6, 4, true); o.coins(a + 24, 9, 4, true); o.coins(a + 34, 12, 5, false); }]] };   // Korbous : la mer chaude et ses bulles
  /** Un bassin entre deux berges, à la place de l'ancien (vieux = son ancienne longueur, berges comprises ; jasmin = où était son jasmin). Les jasmins gardent leur ancien numéro : rien n'est à refaire. */
  function bain(n, i, vieux, jasmin, k, courants){
    const { M, set, ent, decale } = k, a0 = k.x, d0 = decale(0), [L, f] = BASSINS[n][i]; let sol = 12; while(sol > 1 && k.G[sol - 1][a0 - 1] === '#') sol--;   // la hauteur d'où l'on arrive
    if(sol > 9) M.step(3, 3); M.step(6, 4); const a = k.x; M.sea(L); const o = outils({ set, ent, coins:k.coins }, courants, 14, 7);
    f(o, a, (cx, cy) => ent('gem', cx, cy, { id:(a0 - d0 + jasmin) * T + T / 2 })); M.step(6, 4); M.stairs(6, -1); decale(k.x - a0 - vieux); }

  /* ---------- le niveau : l'île de la Galite ---------- */
  function bati(k, courants){
    const { M, set, ent, coins, sign, warpIn, warpOut } = k, GY = 12, poulpe = { skin:'poulpeA' }, poisson = { skin:'poissonA' };
    const zone = (n, f) => { const a = k.x; M.flat(n); f(a); };
    const { roc, filets, oursins, meduse, requin, murene, flot, geyser } = outils(k, courants, GY, 4);
    const voute = (cx, l, bas) => { for(let i = cx; i < cx + l; i++) for(let y = 0; y <= bas; y++) set(i, y, '#'); };                   // le plafond d'une grotte
    const gem = (cx, cy) => ent('gem', cx, cy), poi = (cx, cy, o) => ent('bird', cx, cy, o);
    zone(16, a => { sign(-13, '▲ monte ▼ plonge'); coins(a + 6, 8, 6, true); set(a + 13, 7, 'i'); });
    zone(27, a => { roc(a + 3, 9); roc(a + 9, 7); roc(a + 15, 10, 2); roc(a + 22, 7); coins(a + 5, 10, 3, false); coins(a + 11, 8, 3, true); coins(a + 18, 9, 3, false); poi(a + 6, 7, poisson); poi(a + 12, 9, poulpe); poi(a + 19, 7, poisson); ent('scorp', a + 12, GY - 1); });   // le jardin de corail
    M.blocks('bpSb', 9);
    zone(25, a => { meduse(a + 3, 8, 78); meduse(a + 8, 8, 84, 2); meduse(a + 13, 8, 80, 4); meduse(a + 18, 8, 84, 1); meduse(a + 22, 8, 78, 3); coins(a + 5, 6, 2, false); coins(a + 10, 10, 2, false); coins(a + 15, 6, 2, false); coins(a + 20, 10, 2, false); });   // les méduses
    zone(22, a => { sign(-20, 'Bondis dehors !'); geyser(a + 7); roc(a + 10, 3, 2); coins(a + 7, 3, 7, true); gem(a + 11, 1); poi(a + 17, 8, poulpe); });   // le premier récif : on saute par-dessus
    M.check(); zone(28, a => { roc(a + 9, 10, 2); requin(a + 18, 8, 7); roc(a + 25, 10); coins(a + 12, 7, 4, true); coins(a + 20, 10, 4, false); });   // le premier requin
    zone(9, () => { warpIn(-4); });
    zone(31, a => { filets(a + 4, 2, 8); oursins(a + 3, 4); meduse(a + 10, 8, 82); filets(a + 15, 2, 7); poi(a + 19, 9, poisson); filets(a + 24, 3, 9); coins(a + 7, 10, 2, false); coins(a + 18, 7, 3, true); poi(a + 28, 7, poisson); });   // les barques et leurs filets
    M.check(); zone(47, a => { voute(a + 5, 38, 5); voute(a + 15, 4, 7); voute(a + 33, 4, 7); roc(a + 9, 10, 4); roc(a + 23, 10, 2); murene(a + 12, 10, 1); murene(a + 33, 7, -1, 1.6); murene(a + 23, 10, -1, 2.6); poi(a + 18, 9, poulpe);
      flot(a + 25, 8, 6, 12, -105, 0); for(let i = a + 27; i < a + 31; i++) for(let y = 3; y < 6; y++) set(i, y, ' '); gem(a + 29, 4); coins(a + 7, 8, 2, false); coins(a + 16, 9, 3, false); coins(a + 26, 9, 4, false); coins(a + 38, 8, 4, true); });   // la grotte des murènes, le courant, et la cheminée au jasmin
    M.check(); zone(36, a => { ent('bird', a + 9, 8, { nage:'tortue', w:50, h:30 }); meduse(a + 18, 7, 74); meduse(a + 24, 9, 74, 2); meduse(a + 30, 7, 74, 4); coins(a + 12, 8, 5, false); coins(a + 20, 10, 3, false); coins(a + 26, 6, 3, false); });   // la tortue
    M.blocks('cpc', 8); zone(18, a => { ent('deco', a + 3, GY - 1, { kind:'column' }); ent('deco', a + 9, GY - 1, { kind:'arch' }); ent('deco', a + 15, GY - 1, { kind:'column' }); poi(a + 4, 8, poulpe); poi(a + 10, 7, poulpe); poi(a + 14, 10, poisson); ent('scorp', a + 8, GY - 1); }); M.secret();   // les ruines englouties
    M.flat(8); warpOut(-5); M.check();
    zone(33, a => { geyser(a + 7); roc(a + 10, 3); meduse(a + 15, 8, 74, 1); geyser(a + 18); roc(a + 21, 3, 2); coins(a + 7, 3, 6, true); coins(a + 18, 3, 7, true); poi(a + 27, 8, poisson); poi(a + 30, 9, poulpe); });   // deux récifs
    { const a = k.x; for(let i = a; i < a + 30; i++) for(let y = 14; y < 15; y++) set(i, y, '#'); k.x = a + 30; requin(a + 8, 8, 6); requin(a + 22, 11, 6); oursins(a + 11, 2, 13); oursins(a + 16, 2, 13); coins(a + 13, 13, 3, false); ent('heart', a + 27, 13); coins(a + 4, 12, 4, false); coins(a + 21, 8, 4, true); }   // la fosse aux deux requins
    M.flat(4); M.check(); zone(34, a => { voute(a + 5, 26, 5); roc(a + 9, 10, 2); voute(a + 14, 3, 8); roc(a + 20, 9, 2); voute(a + 25, 3, 7); murene(a + 10, 10, 1, .8); murene(a + 14, 8, -1, 2.2); murene(a + 25, 7, -1); poi(a + 23, 9, poisson); flot(a + 16, 9, 6, 12, -85, 0); coins(a + 11, 8, 3, false); coins(a + 17, 10, 3, false); coins(a + 22, 8, 2, false); });   // la deuxième grotte
    M.blocks('S', 7); M.check(); zone(38, a => { set(a + 5, 8, 'i'); roc(a + 10, 10, 2); requin(a + 22, 8, 9, true); meduse(a + 31, 8, 80); geyser(a + 15); roc(a + 33, 9); coins(a + 12, 8, 4, true); coins(a + 24, 10, 5, false); });   // le grand requin
    zone(5, a => { ent('deco', a + 2, GY - 1, { kind:'jar' }); }); M.door(); }

  return { MER, SURF, BAIN, BASSINS, bain, fond, dansMer, surface, vitesse, brasse, bond, plouf, corps, bulles, dessine, bouge, touche, objet, filet, face, herbes, eau, bullesDessin, images, bati, planche };
})();
