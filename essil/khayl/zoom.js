/* Khayl — le pansage « en vrai » (06/12, demandé par Essil) : on touche une tache avec la bonne brosse et on zoome dessus.
   Sous le pied : la vraie photo du dessous d'un sabot (ComfyUI, img/z_sole.webp), des cailloux à faire glisser dehors,
   de la boue à gratter du talon vers la pince, sans appuyer sur la fourchette. Ailleurs : la photo du cheval en très grand,
   et chaque brosse a son geste : l'étrille en petits cercles, le bouchon et la brosse douce dans le sens du poil, l'éponge tout doucement,
   le peigne de haut en bas, la graisse sur toute la corne.
   zoomPansage({ src, A, kind, ancre, tool, img, sfx, toast, onDone, onClose }) */

const ZONE = { epaule:'l\'épaule', flanc:'le flanc', croupe:'la croupe', cuisse:'la cuisse', dos:'le dos', canon:'le canon', jarret:'le jarret', encolure:'l\'encolure', chanfrein:'le chanfrein',
  oeil:'l\'œil', naseau:'les naseaux', criniere1:'la crinière', criniere2:'la crinière', queue:'la queue', sabot0:'le pied arrière', sabot1:'le pied arrière', sabot2:'le pied avant', sabot3:'le pied avant' };
export const CONSIGNE = {
  pied:'Le cure-pied : fais glisser les cailloux hors du pied, puis gratte la terre du talon vers la pince ⬆. Pas sur la fourchette (le triangle noir) : elle est sensible !',
  corne:'La graisse à pieds : passe le pinceau sur toute la corne, elle doit briller.',
  boue:'L\'étrille : de petits cercles 🔄 pour décoller la boue séchée.',
  poussiere:'Le bouchon : de grands coups dans le sens du poil, vers la queue ⬅.',
  terne:'La brosse douce : dans le sens du poil ⬅, pour faire briller la robe.',
  yeux:'L\'éponge humide : tout doucement, sans frotter fort.',
  noeud:'Le peigne : de haut en bas ⬇, mèche par mèche.',
  sueur:'Le couteau de chaleur : dans le sens du poil ⬅, pour enlever la sueur.'
};
// le dessous du pied (z_sole.webp, 900 × 900) : la sole dans l'ellipse, la fourchette en triangle
const SOLE = { cx:.5, cy:.53, rx:.25, ry:.34, frog:[[.5, .36], [.3, .74], [.5, .9], [.7, .74]] };

let el = null;
function cree(){
  el = document.createElement('div'); el.className = 'zoomv';
  el.innerHTML = `<div class="zt"><b id="zT"></b><span id="zC"></span><div class="zbar"><i id="zP"></i></div><button class="pill" id="zX" aria-label="Fermer">✖</button></div><canvas id="zCan"></canvas><div id="zOk">✨ Tout propre !</div>`;
  document.body.appendChild(el);
}
const IM = {}; const img = s => { if(!IM[s]){ const i = new Image(); i.src = s; IM[s] = i; } return IM[s]; };
const pret = i => i.complete && i.naturalWidth > 0;

export function zoomPansage(o){
  if(!el) cree(); el.classList.add('on'); el.querySelector('#zOk').classList.remove('on');
  const cv = el.querySelector('#zCan'), ctx = cv.getContext('2d'), kind = o.kind, pied = kind === 'pied';
  el.querySelector('#zT').textContent = '🔍 ' + (ZONE[o.ancre] || 'le cheval');
  el.querySelector('#zC').textContent = CONSIGNE[kind] || '';
  const bar = el.querySelector('#zP'); bar.style.width = '0%';
  let W = 1, H = 1, DPR = 1, S = 1, ox = 0, oy = 0, fin = false, raf = 0, D = null, dctx = null, init = 0, frac = 1, last = null, hist = [], hintT = 0, frogN = 0, drag = null, ptr = null;
  const base = pied ? img(o.sole) : img(o.src), outil = img(o.img), fond = img(o.fond || 'ecuries/img/fond-pansage.webp'), stones = [];
  function taille(){ const r = cv.getBoundingClientRect(); DPR = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); S = Math.min(W, H) * .96; ox = (W - S) / 2; oy = (H - S) / 2; }
  taille();
  // la saleté : un calque qu'on efface
  const R = (a, b) => a + Math.random() * (b - a);
  function sale(){
    D = document.createElement('canvas'); D.width = Math.round(W * DPR); D.height = Math.round(H * DPR); dctx = D.getContext('2d'); dctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const g = dctx, cx = ox + S / 2, cy = oy + S / 2, rad = S * .3;
    const disque = (rr = rad) => () => { const a = R(0, 6.28), d = Math.sqrt(Math.random()) * rr; return [cx + Math.cos(a) * d, cy + Math.sin(a) * d * .85]; };
    // une matière qui ressemble à la vraie : beaucoup de petits grains, plus serrés au milieu, qui s'effacent sur les bords
    const nuage = (n, cols, r0, r1, rr, a0 = .55, a1 = .95, cx0 = cx, cy0 = cy) => { for(let i = 0; i < n; i++){ const a = R(0, 6.28), d = Math.abs((Math.random() + Math.random() + Math.random()) / 1.5 - 1) * rr, x = cx0 + Math.cos(a) * d, y = cy0 + Math.sin(a) * d * .85, f = 1 - d / rr;
      g.globalAlpha = R(a0, a1) * Math.min(1, .25 + f * 1.4); g.fillStyle = cols[Math.floor(Math.random() * cols.length)]; g.beginPath(); g.ellipse(x, y, R(r0, r1), R(r0, r1) * R(.5, 1), R(0, 3), 0, 7); g.fill(); } g.globalAlpha = 1; };
    const fissures = (n, col, rr) => { g.strokeStyle = col; g.lineWidth = 1.2; for(let i = 0; i < n; i++){ let x = cx + R(-rr, rr) * .7, y = cy + R(-rr, rr) * .6; g.beginPath(); g.moveTo(x, y); for(let k = 0; k < 5; k++){ x += R(-9, 9); y += R(-9, 9); g.lineTo(x, y); } g.stroke(); } };
    const crin = couleurCrin();
    if(pied){ const e = () => { const a = R(0, 6.28), d = Math.sqrt(Math.random()) * .95; return [ox + S * (SOLE.cx + Math.cos(a) * d * SOLE.rx), oy + S * (SOLE.cy + Math.sin(a) * d * SOLE.ry)]; };
      for(let i = 0; i < 3200; i++){ const [x, y] = e(); g.globalAlpha = R(.7, .98); g.fillStyle = ['#4a3120', '#5b3c26', '#3a2a1e', '#6b4a30', '#2e2117', '#7a5a3a'][i % 6]; g.beginPath(); g.ellipse(x, y, R(S * .005, S * .02), R(S * .004, S * .014), R(0, 3), 0, 7); g.fill(); }
      g.globalAlpha = 1; for(let i = 0; i < 26; i++){ const [x, y] = e(); g.strokeStyle = ['#d8bd6a', '#c9a650', '#e6d08a'][i % 3]; g.lineWidth = R(1.5, 3); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + R(-20, 20), y + R(-20, 20), x + R(-40, 40), y + R(-14, 14)); g.stroke(); }   // des brins de paille
      for(let i = 0; i < 4; i++){ let p; do p = e(); while(dansFrog(p[0], p[1])); stones.push({ x:p[0], y:p[1], r:S * R(.022, .032), c:['#7d7a72', '#8f877a', '#64625c', '#857b6c'][i] }); } }
    else if(kind === 'boue'){ nuage(1400, ['#4a3120', '#5e4129', '#6b4a30', '#3d2a1b', '#7d5e3f'], S * .005, S * .018, rad); fissures(26, 'rgba(40,26,14,.55)', rad); nuage(160, ['#a58a64', '#8f7453'], S * .003, S * .008, rad * .9, .4, .7); }
    else if(kind === 'poussiere') nuage(2200, ['#d6c4a0', '#e8dcc0', '#bfa983', '#cbb48c'], S * .002, S * .007, rad, .35, .75);
    else if(kind === 'terne'){ const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad); gr.addColorStop(0, 'rgba(170,168,160,.55)'); gr.addColorStop(1, 'rgba(170,168,160,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, rad, 0, 7); g.fill();
      nuage(900, ['#b9b5ab', '#a8a49a', '#d0ccc2'], S * .002, S * .006, rad, .3, .6); g.strokeStyle = 'rgba(130,125,115,.6)'; g.lineWidth = 1; for(let i = 0; i < 160; i++){ const [x, y] = disque()(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-8, 8), y + R(4, 10)); g.stroke(); } }
    else if(kind === 'yeux'){ nuage(500, ['#cdb75e', '#b9a04a', '#e2d38e', '#8f7a35'], S * .003, S * .01, S * .13, .55, .95); }
    else if(kind === 'sueur'){ nuage(900, ['rgba(255,255,255,.9)', 'rgba(240,236,226,.9)'], S * .003, S * .012, rad, .3, .7); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.5; for(let i = 0; i < 90; i++){ const [x, y] = disque()(); g.beginPath(); g.arc(x, y, R(2, 6), 0, 7); g.stroke(); } }
    else if(kind === 'noeud'){ g.lineCap = 'round'; for(let i = 0; i < 130; i++){ const [x, y] = disque(rad * .9)(); g.strokeStyle = i % 5 ? crin : '#8a7a5a'; g.globalAlpha = R(.7, 1); g.lineWidth = R(1.5, 3.2); g.beginPath(); const t0 = R(0, 6); for(let a = 0; a < 9; a += .35) g.lineTo(x + Math.cos(a + t0) * (2 + a * 1.9), y + Math.sin((a + t0) * 1.5) * (2 + a * 1.5)); g.stroke(); } g.globalAlpha = 1;
      nuage(140, ['#c9b48a', '#8a7a5a'], S * .002, S * .006, rad * .9, .5, .9); }
    else if(kind === 'corne'){ nuage(1500, ['#ddd3bf', '#cfc4ad', '#e9e1d0', '#bfb39b'], S * .003, S * .012, S * .26, .45, .85); fissures(30, 'rgba(150,140,120,.6)', S * .25); }
    init = compte();
  }
  function couleurCrin(){ try{ if(!pret(base) || pied) return '#3a2a1e'; const c = document.createElement('canvas'); c.width = c.height = 1; const a = o.A.a[o.ancre] || [.5, .5]; c.getContext('2d').drawImage(base, a[0] * base.naturalWidth - 2, a[1] * base.naturalHeight - 2, 4, 4, 0, 0, 1, 1); const d = c.getContext('2d').getImageData(0, 0, 1, 1).data; return d[3] > 100 ? `rgb(${d[0]},${d[1]},${d[2]})` : '#3a2a1e'; }catch(e){ return '#3a2a1e'; } }
  // la fourchette : un triangle sensible au milieu du pied
  function dansFrog(x, y){ const P = SOLE.frog.map(([a, b]) => [ox + a * S, oy + b * S]); let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const [xi, yi] = P[i], [xj, yj] = P[j]; if(((yi > y) !== (yj > y)) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  const mini = document.createElement('canvas'); mini.width = mini.height = 48; const mctx = mini.getContext('2d', { willReadFrequently:true });
  function compte(){ mctx.clearRect(0, 0, 48, 48); mctx.drawImage(D, 0, 0, 48, 48); const d = mctx.getImageData(0, 0, 48, 48).data; let n = 0; for(let i = 3; i < d.length; i += 4) if(d[i] > 40) n++; return n; }
  // dessin
  function dessine(t){
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = '#2b1d10'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(ox, oy, S, S, 26) : ctx.rect(ox, oy, S, S); ctx.clip(); ctx.fillStyle = '#d8c39a'; ctx.fillRect(ox, oy, S, S);
    if(pret(base)){
      if(pied) ctx.drawImage(base, ox, oy, S, S);
      else { const a0 = o.A.a[o.ancre] || [.5, .5], a = [a0[0], a0[1] - (kind === 'corne' ? .01 : 0)], iw = base.naturalWidth, ih = base.naturalHeight, c = ih * ({ corne:.26, yeux:.28, noeud:.4, sueur:.44 }[kind] || .42), k = S / c;
        if(pret(fond)){ const kf = Math.max(S / fond.naturalWidth, S / fond.naturalHeight) * 1.5, fw = fond.naturalWidth * kf, fh = fond.naturalHeight * kf; ctx.filter = 'blur(6px)'; ctx.drawImage(fond, ox - (fw - S) * a[0], oy - (fh - S) * Math.min(1, a[1]), fw, fh); ctx.filter = 'none'; }
        ctx.drawImage(base, ox + S / 2 - a[0] * iw * k, oy + S / 2 - a[1] * ih * k, iw * k, ih * k); } }
    if(D) ctx.drawImage(D, 0, 0, W, H);
    stones.forEach(s => { if(s.out) return; const gr = ctx.createRadialGradient(s.x - s.r * .3, s.y - s.r * .3, s.r * .1, s.x, s.y, s.r); gr.addColorStop(0, '#b3ada1'); gr.addColorStop(.6, s.c); gr.addColorStop(1, '#3d3a34'); ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r, s.r * .8, .4, 0, 7); ctx.fill(); });
    if(fin && kind !== 'pied'){ ctx.globalAlpha = .5 + .3 * Math.sin(t * 6); ctx.fillStyle = '#fff6b0'; for(let i = 0; i < 6; i++){ const a = t * 1.5 + i; ctx.beginPath(); ctx.arc(ox + S / 2 + Math.cos(a) * S * .25, oy + S / 2 + Math.sin(a * 1.3) * S * .2, 5, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
    ctx.restore();
    if(ptr && pret(outil)){ const z = Math.max(70, S * .16); ctx.save(); ctx.translate(ptr[0] + z * .25, ptr[1] - z * .25); ctx.rotate(Math.sin(t * 16) * .1); ctx.beginPath(); ctx.arc(0, 0, z / 2, 0, 7); ctx.save(); ctx.clip(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.drawImage(outil, -z / 2, -z / 2, z, z); ctx.restore(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); }
  }
  function boucle(t){ raf = requestAnimationFrame(boucle); dessine(t / 1000); }
  // le geste juste pour chaque brosse
  const jambe = /canon|jarret/.test(o.ancre);
  function efficace(dx, dy, dist, ms){
    const tool = o.tool;
    if(tool === 'etrille'){ const a = Math.atan2(dy, dx); hist.push([a, dist]); if(hist.length > 10) hist.shift(); let tour = 0, l = 0; for(let i = 1; i < hist.length; i++){ let d = hist[i][0] - hist[i - 1][0]; while(d > Math.PI) d -= 6.28; while(d < -Math.PI) d += 6.28; tour += Math.abs(d); l += hist[i][1]; }
      return l > 20 && tour / l > .007 ? 1 : (indice('En petits cercles avec l\'étrille 🔄'), .15); }
    if(['bouchon', 'brossedouce', 'couteau'].includes(tool)){ const bon = jambe ? dy > Math.abs(dx) * .3 : dx < -Math.abs(dy) * .25; return bon ? 1 : (indice(jambe ? 'Sur les jambes, le poil pousse vers le bas ⬇' : 'Dans le sens du poil : de la tête vers la queue ⬅'), .12); }
    if(tool === 'eponge') return dist / Math.max(8, ms) < 1.1 ? 1 : (indice('Tout doucement près de l\'œil et des naseaux 🤲'), .15);
    if(tool === 'peigne' || tool === 'brossecrins') return dy > Math.abs(dx) * .2 ? (tool === 'brossecrins' ? 1.6 : 1) : (indice('De haut en bas ⬇, mèche par mèche'), .1);
    if(tool === 'curepied') return dy < -Math.abs(dx) * .2 ? 1 : (indice('Du talon vers la pince ⬆ (vers le haut de l\'image)'), .3);
    return 1;
  }
  function indice(m){ const n = performance.now(); if(n - hintT > 2600){ hintT = n; o.toast(m, 2400); } }
  function efface(x0, y0, x1, y1, e){
    const r = S * .075, n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (r * .4))); dctx.save(); dctx.globalCompositeOperation = 'destination-out';
    for(let i = 1; i <= n; i++){ const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; let k = e; if(pied && dansFrog(x, y)){ k *= .35; frogN++; if(frogN > 25){ frogN = 0; o.toast('Attention à la fourchette : elle est sensible ! Gratte plutôt sur les côtés', 3000); } }
      const g = dctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(0,0,0,${Math.min(1, .34 * k)})`); g.addColorStop(1, 'rgba(0,0,0,0)'); dctx.fillStyle = g; dctx.beginPath(); dctx.arc(x, y, r, 0, 7); dctx.fill(); }
    dctx.restore(); }
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const down = e => { if(fin) return; e.preventDefault(); try{ cv.setPointerCapture(e.pointerId); }catch(_){} const [x, y] = pos(e); ptr = [x, y]; last = [x, y, performance.now()]; hist = [];
    drag = stones.find(s => !s.out && Math.hypot(s.x - x, s.y - y) < s.r * 1.8) || null; if(drag) o.sfx('tap'); };
  const move = e => { if(!last || fin) return; const [x, y] = pos(e), t = performance.now(), dx = x - last[0], dy = y - last[1], dist = Math.hypot(dx, dy); ptr = [x, y]; if(dist < 2) return;
    if(drag){ drag.x = x; drag.y = y; last = [x, y, t]; return; }
    const k = efficace(dx, dy, dist, t - last[2]); efface(last[0], last[1], x, y, k); if(k >= 1) o.sfx('brosse'); last = [x, y, t]; };
  const up = () => { if(drag){ const nx = (drag.x - ox) / S - SOLE.cx, ny = (drag.y - oy) / S - SOLE.cy; if((nx / SOLE.rx) ** 2 + (ny / SOLE.ry) ** 2 > 1.15){ drag.out = true; o.sfx('ok'); o.toast(stones.every(s => s.out) ? 'Plus de cailloux ! Maintenant la terre, du talon vers la pince ⬆' : 'Un caillou en moins 👍', 2000); } drag = null; }
    last = null; ptr = null; };
  cv.onpointerdown = down; cv.onpointermove = move; cv.onpointerup = up; cv.onpointercancel = up;
  const tick = setInterval(() => { if(fin || !D) return; frac = init ? compte() / init : 0; const p = Math.max(0, Math.min(1, (1 - frac) / .93)) * (pied ? (stones.filter(s => s.out).length + 4 * 0) / 4 * .35 + .65 : 1);
    bar.style.width = Math.round((pied ? Math.min(1, (1 - frac) / .93) * .65 + stones.filter(s => s.out).length / stones.length * .35 : p) * 100) + '%';
    if(frac < .07 && stones.every(s => s.out)) termine(); }, 220);
  function termine(){ fin = true; clearInterval(tick); bar.style.width = '100%'; el.querySelector('#zOk').classList.add('on'); o.sfx('ok'); setTimeout(() => { ferme(); o.onDone && o.onDone(); }, 1100); }
  function ferme(){ cancelAnimationFrame(raf); clearInterval(tick); el.classList.remove('on'); cv.onpointerdown = cv.onpointermove = cv.onpointerup = cv.onpointercancel = null; removeEventListener('resize', rs); }
  el.querySelector('#zX').onclick = () => { ferme(); o.onClose && o.onClose(); };
  const rs = () => { const old = D; taille(); if(old){ const n = document.createElement('canvas'); n.width = cv.width; n.height = cv.height; n.getContext('2d').drawImage(old, 0, 0, n.width, n.height); D = n; dctx = D.getContext('2d'); dctx.setTransform(DPR, 0, 0, DPR, 0, 0); } };
  addEventListener('resize', rs);
  const go = () => { sale(); raf = requestAnimationFrame(boucle); };
  if(pret(base)) go(); else { base.onload = go; base.onerror = go; }
  // pour les tests : finir d'un coup
  return window.__zoom = { finit(){ if(D){ dctx.save(); dctx.setTransform(1, 0, 0, 1, 0, 0); dctx.clearRect(0, 0, D.width, D.height); dctx.restore(); } stones.forEach(s => s.out = true); }, ferme };
}
