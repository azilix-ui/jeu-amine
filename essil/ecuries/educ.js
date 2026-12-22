/* Les Écuries — les séances d'éducation du poulain (22/12, demandé par Essil), sur la photo du poulain :
   licol : le caresser doucement jusqu'à ce qu'il soit calme (si on va trop vite, il a peur), puis glisser le licol sur sa tête ;
   main  : marcher à côté de lui : garder le curseur dans la zone verte (ni trop vite, ni trop lentement) ;
   pieds : caresser chaque jambe puis lever le pied (les 4 pieds, dans l'ordre montré) ;
   longe : faire tourner le doigt autour de toi en gardant un cercle régulier, 3 tours.
   educ(etape, { src, A, nom, sfx, toast, onFin, onClose }) ; l'interface (.benv, .zt, .zbar) est celle du bénévolat de Khayl. */
let el = null;
const IM = {}; const img = s => { if(!IM[s]){ const i = new Image(); i.src = s; IM[s] = i; } return IM[s]; };
const pret = i => i && i.complete && i.naturalWidth > 0;

export function educ(etape, o){
  if(!el){ el = document.createElement('div'); el.className = 'benv';
    el.innerHTML = `<div class="zt"><b id="eT"></b><span id="eC"></span><div class="zbar"><i id="eP"></i></div><button class="pill" id="eX" aria-label="Arrêter">✖</button></div><div id="eZone" style="flex:1;min-height:0;display:flex;position:relative"></div>`;
    document.body.appendChild(el); }
  el.classList.add('on'); const zone = el.querySelector('#eZone'); zone.innerHTML = ''; const bar = el.querySelector('#eP'); bar.style.width = '0%';
  const C = t => { el.querySelector('#eC').textContent = t; }, prog = v => { bar.style.width = Math.round(Math.max(0, Math.min(1, v)) * 100) + '%'; };
  el.querySelector('#eT').textContent = { licol:'🪢 Le licol', main:'🚶 Marcher en main', pieds:'🦶 Donner les pieds', longe:'🔄 La longe' }[etape] + ' · ' + o.nom;
  const cv = document.createElement('canvas'); cv.style.cssText = 'flex:1;width:100%;min-height:0;touch-action:none;display:block;background:#e9dcc0'; zone.appendChild(cv); const ctx = cv.getContext('2d');
  let W = 1, H = 1, DPR = 1, raf = 0, fini = false, P = null;
  const ch = img(o.src), fond = img(o.fond), lic = img(o.licol);
  function taille(){ const r = cv.getBoundingClientRect(); DPR = Math.min(2, devicePixelRatio || 1); W = Math.max(2, r.width); H = Math.max(2, r.height); cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    const A = o.A, k = Math.min(H * .78 / A.h, W * .8 / A.w); P = { x:(W - A.w * k) / 2, y:H * .95 - A.h * k, w:A.w * k, h:A.h * k }; }
  taille(); addEventListener('resize', taille);
  const pt = (a, dx = 0, dy = 0) => { const q = o.A.a[a] || [.5, .5]; return [P.x + (q[0] + dx) * P.w, P.y + (q[1] + dy) * P.h]; };
  const S = { calme:0, peur:0, lic:null, t0:performance.now(), vit:.5, cible:.5, dans:0, pied:0, prep:0, ang:0, tours:0, last:null, rayon:0, regu:1, coeurs:[] };
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  let bas = false, prev = null, prevT = 0;
  function fin(msg){ if(fini) return; fini = true; prog(1); o.sfx('bravo'); C(msg); setTimeout(() => { ferme(); o.onFin && o.onFin(); }, 1400); }
  function dessin(t){
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H);
    if(pret(fond)){ const k = Math.max(W / fond.naturalWidth, H / fond.naturalHeight); ctx.drawImage(fond, (W - fond.naturalWidth * k) / 2, (H - fond.naturalHeight * k) / 2, fond.naturalWidth * k, fond.naturalHeight * k); }
    if(etape === 'longe'){ const cx = W / 2, cy = H * .55, R = Math.min(W, H) * .3; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.setLineDash([10, 10]); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = '54px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🧍', cx, cy);
      const x = cx + Math.cos(S.ang) * R, y = cy + Math.sin(S.ang) * R * .55; ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y - 20); ctx.stroke();
      if(pret(ch)){ const w = Math.min(W, H) * .32, h = w * ch.naturalHeight / ch.naturalWidth; ctx.save(); ctx.translate(x, y); if(Math.sin(S.ang) < 0) ctx.scale(-1, 1); ctx.drawImage(ch, -w / 2, -h * .8, w, h); ctx.restore(); }
      return; }
    let dx = 0; if(etape === 'main'){ dx = Math.sin(t / 900) * 4; }
    if(pret(ch)){ ctx.save(); if(S.peur > 0){ ctx.translate(Math.sin(t / 30) * 4 * S.peur, 0); } ctx.drawImage(ch, P.x + dx, P.y, P.w, P.h); ctx.restore(); }
    if(etape === 'licol'){ const [hx, hy] = pt('chanfrein');
      if(S.lic){ const w = P.w * .16; if(pret(lic)) ctx.drawImage(lic, S.lic[0] - w / 2, S.lic[1] - w / 2, w, w); }
      else if(S.calme >= 1){ ctx.strokeStyle = 'rgba(255,210,63,' + (.5 + .4 * Math.sin(t / 200)) + ')'; ctx.lineWidth = 4; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.arc(hx, hy, P.h * .1, 0, 7); ctx.stroke(); ctx.setLineDash([]);
        const w = P.w * .16; if(pret(lic)) ctx.drawImage(lic, W - w - 20, H - w - 20, w, w); }
      if(S.fait){ const w = P.w * .14; if(pret(lic)) ctx.drawImage(lic, hx - w / 2, hy - w / 2, w, w); } }
    if(etape === 'pieds'){ const ord = ['sabot2', 'sabot3', 'sabot0', 'sabot1']; if(S.pied < 4){ const [px, py] = pt(ord[S.pied], 0, -.07); ctx.strokeStyle = 'rgba(255,210,63,.9)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(px, py, P.h * .07 * (1 + .1 * Math.sin(t / 150)), 0, 7); ctx.stroke();
      ctx.fillStyle = '#1f9a6b'; ctx.fillRect(px - 40, py - P.h * .12, 80 * Math.min(1, S.prep), 8); } }
    if(etape === 'main'){ const bx = W * .1, by = H * .08, bw = W * .8; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(bx, by, bw, 26); ctx.fillStyle = 'rgba(31,154,107,.6)'; ctx.fillRect(bx + bw * (S.cible - .12), by, bw * .24, 26);
      ctx.fillStyle = '#1c2340'; ctx.fillRect(bx + bw * S.vit - 4, by - 6, 8, 38); ctx.font = '700 15px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('plus lent', bx, by + 46); ctx.textAlign = 'right'; ctx.fillText('plus vite', bx + bw, by + 46); }
    S.coeurs = S.coeurs.filter(c => (c.v -= .02) > 0); S.coeurs.forEach(c => { ctx.globalAlpha = c.v; ctx.font = '30px serif'; ctx.fillText('💛', c.x, c.y - (1 - c.v) * 40); }); ctx.globalAlpha = 1;
  }
  function boucle(t){
    if(etape === 'main' && !fini){ S.cible = .5 + .3 * Math.sin((t - S.t0) / 2300); if(!bas) S.vit = Math.max(0, S.vit - .004); if(Math.abs(S.vit - S.cible) < .12) S.dans += 1 / 60; prog(S.dans / 12); if(S.dans >= 12) fin(`${o.nom} marche bien à côté de toi, à ta hauteur 👏`); }
    if(S.peur > 0) S.peur = Math.max(0, S.peur - .02);
    dessin(t); raf = requestAnimationFrame(boucle); }
  raf = requestAnimationFrame(boucle);
  const consigne = { licol:'Caresse-le doucement sur l\'encolure (pas trop vite !) jusqu\'à ce qu\'il soit calme', main:'Appuie et glisse vers la droite pour avancer : garde le trait noir dans la zone verte', pieds:'Caresse la jambe entourée, puis touche le pied pour le lever', longe:'Fais tourner ton doigt en cercle autour de toi : 3 tours bien réguliers' }[etape];
  C(consigne);
  cv.onpointerdown = e => { if(fini) return; e.preventDefault(); try{ cv.setPointerCapture(e.pointerId); }catch(_){} bas = true; const [x, y] = pos(e); prev = [x, y]; prevT = performance.now();
    if(etape === 'licol' && S.calme >= 1){ const w = P.w * .16; if(Math.hypot(x - (W - w / 2 - 20), y - (H - w / 2 - 20)) < w) S.lic = [x, y]; }
    if(etape === 'main'){ S.vit = Math.max(0, Math.min(1, (x - W * .1) / (W * .8))); } };
  cv.onpointermove = e => { if(!bas || fini) return; const [x, y] = pos(e), now = performance.now(), dt = Math.max(1, now - prevT), v = Math.hypot(x - prev[0], y - prev[1]) / dt; prev = [x, y]; prevT = now;
    if(etape === 'licol'){ if(S.lic){ S.lic = [x, y]; return; } if(x < P.x || x > P.x + P.w || y < P.y || y > P.y + P.h) return;
      if(v > 1.6){ S.peur = 1; S.calme = Math.max(0, S.calme - .05); if(Math.random() < .05){ o.sfx('ko'); o.toast('Doucement… il a eu peur : caresse plus lentement'); } }
      else { S.calme = Math.min(1, S.calme + v * .006); if(Math.random() < .08) S.coeurs.push({ x, y, v:1 }); if(S.calme >= 1 && !S.dit){ S.dit = 1; o.sfx('ok'); C('Il est calme ! Maintenant glisse le licol (en bas à droite) jusqu\'à sa tête'); } }
      prog(S.calme * .7); }
    if(etape === 'main'){ S.vit = Math.max(0, Math.min(1, (x - W * .1) / (W * .8))); }
    if(etape === 'pieds' && S.pied < 4){ const ord = ['sabot2', 'sabot3', 'sabot0', 'sabot1'], [px, py] = pt(ord[S.pied], 0, -.07); if(Math.hypot(x - px, y - py) < P.h * .12){ S.prep = Math.min(1, S.prep + .02); if(Math.random() < .06) S.coeurs.push({ x, y, v:1 }); } }
    if(etape === 'longe'){ const cx = W / 2, cy = H * .55, a = Math.atan2((y - cy) / .55, x - cx), r = Math.hypot(x - cx, (y - cy) / .55);
      if(S.last != null){ let d = a - S.last; if(d > Math.PI) d -= 6.283; if(d < -Math.PI) d += 6.283; if(Math.abs(d) < .5){ S.ang += d; S.tours += Math.abs(d) / 6.283; }
        S.rayon = S.rayon ? S.rayon * .95 + r * .05 : r; const ecart = Math.abs(r - S.rayon) / S.rayon; if(ecart > .35){ S.regu = Math.max(0, S.regu - .02); } }
      S.last = a; prog(S.tours / 3); if(S.tours >= 3) fin(S.regu > .5 ? `Trois beaux tours de longe : ${o.nom} a bien travaillé 👏` : `Trois tours ! Le cercle n'était pas très rond, mais ${o.nom} a compris.`); } };
  cv.onpointerup = cv.onpointercancel = e => { bas = false;
    if(etape === 'licol' && S.lic){ const [hx, hy] = pt('chanfrein'); if(Math.hypot(S.lic[0] - hx, S.lic[1] - hy) < P.h * .14){ S.lic = null; S.fait = true; fin(`Le licol est mis ! ${o.nom} n'a pas eu peur 💛`); } else { S.lic = null; o.toast('Jusqu\'à sa tête, sur le chanfrein'); } }
    if(etape === 'pieds' && S.pied < 4 && e.type === 'pointerup'){ const ord = ['sabot2', 'sabot3', 'sabot0', 'sabot1'], [px, py] = pt(ord[S.pied], 0, -.07), [x, y] = pos(e);
      if(Math.hypot(x - px, y - py) < P.h * .12){ if(S.prep < 1){ o.sfx('ko'); o.toast('Caresse d\'abord sa jambe, qu\'il soit prêt'); } else { S.pied++; S.prep = 0; o.sfx('ok'); prog(S.pied / 4); if(S.pied >= 4) fin(`${o.nom} donne ses quatre pieds ! 🦶`); else C(['', 'Un pied levé ! Au suivant.', 'Bravo. Encore deux pieds', 'Le dernier pied !'][S.pied]); } } } };
  function ferme(){ cancelAnimationFrame(raf); removeEventListener('resize', taille); el.classList.remove('on'); }
  el.querySelector('#eX').onclick = () => { ferme(); o.onClose && o.onClose(); };
  return window.__educ = { S, finir(){ fin('ok'); } };
}
