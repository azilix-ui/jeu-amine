/* Les Écuries — faire le box (20/12, demandé par Essil : « changer le foin du box, refaire la litière et enlever le crottin »).
   Trois gestes sur la photo du box (img/box-litiere.webp, ComfyUI) :
   1. le crottin : toucher chaque crottin, la fourche l'envoie dans la brouette ;
   2. la litière : frotter partout pour étaler la paille neuve (la vieille paille sale disparaît) ;
   3. le foin : faire glisser le filet de foin jusqu'au crochet.
   Images du crottin, de la fourche, de la brouette et du filet à foin : celles de Khayl (essil/khayl/img/o_*.webp).
   faireBox({ IMG, KIMG, nom, sfx, toast, onFin, onClose }) — l'interface (.benv, .zt, .zbar) est celle du bénévolat de Khayl. */
let el = null;
const IM = {}; const img = s => { if(!IM[s]){ const i = new Image(); i.src = s; IM[s] = i; } return IM[s]; };
const pret = i => i && i.complete && i.naturalWidth > 0;
const R = (a, b) => a + Math.random() * (b - a);

export function faireBox(o){
  if(!el){ el = document.createElement('div'); el.className = 'benv';
    el.innerHTML = `<div class="zt"><b id="xT"></b><span id="xC"></span><div class="zbar"><i id="xP"></i></div><button class="pill" id="xX" aria-label="Arrêter">✖</button></div><div id="xZone" style="flex:1;min-height:0;display:flex"></div>`;
    document.body.appendChild(el); }
  el.classList.add('on'); const zone = el.querySelector('#xZone'); zone.innerHTML = ''; const bar = el.querySelector('#xP');
  const C = t => { el.querySelector('#xC').textContent = t; };
  const cv = document.createElement('canvas'); cv.style.cssText = 'flex:1;width:100%;min-height:0;touch-action:none;display:block'; zone.appendChild(cv); const ctx = cv.getContext('2d');
  let W = 1, H = 1, DPR = 1, raf = 0, step = 0, fini = false;
  const fond = img(o.IMG + 'box-litiere.webp'), cr = img(o.KIMG + 'o_crottin.webp'), fo = img(o.KIMG + 'o_fourche.webp'), br = img(o.KIMG + 'o_brouette.webp'), ff = img(o.KIMG + 'o_filet_foin.webp');
  // la saleté : une toile à part, qu'on efface en frottant
  const sale = document.createElement('canvas'); sale.width = 160; sale.height = 110; const sg = sale.getContext('2d');
  sg.fillStyle = 'rgba(96,70,40,.5)'; sg.fillRect(0, 0, 160, 110); for(let i = 0; i < 260; i++){ sg.fillStyle = ['rgba(70,50,28,.45)', 'rgba(120,96,58,.35)', 'rgba(60,44,30,.4)'][i % 3]; sg.beginPath(); sg.ellipse(R(0, 160), R(0, 110), R(2, 8), R(1, 5), R(0, 3), 0, 7); sg.fill(); }
  const G = 16, GH = 11, grille = new Uint8Array(G * GH);
  const tas = []; for(let i = 0; i < 9; i++) tas.push({ x:R(.12, .78), y:R(.3, .9), r:R(.85, 1.15), pris:false, vol:0 });
  let filet = { x:.8, y:.58, tient:false }, crochet = { x:.5, y:.16 }, fourche = null;
  function taille(){ const r = cv.getBoundingClientRect(); DPR = Math.min(2, devicePixelRatio || 1); W = Math.max(2, r.width); H = Math.max(2, r.height); cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); }
  taille(); addEventListener('resize', taille);
  const titres = ['1 · Enlève le crottin', '2 · Refais la litière', '3 · Change le foin'];
  const consignes = ['Touche chaque crottin : la fourche le jette dans la brouette 🧺', 'Frotte partout avec le doigt pour étaler la paille neuve, bien épaisse', 'Fais glisser le filet de foin jusqu\'au crochet du mur'];
  function etape(n){ step = n; el.querySelector('#xT').textContent = '🧹 Le box de ' + o.nom + ' · ' + titres[n]; C(consignes[n]); progres(); }
  function progres(){ const p = step === 0 ? tas.filter(t => t.pris).length / tas.length : step === 1 ? grille.reduce((a, b) => a + b, 0) / grille.length : filet.ok ? 1 : 0; bar.style.width = Math.round((step + Math.min(1, p)) / 3 * 100) + '%'; return p; }
  function dessin(t){
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = '#c9a86a'; ctx.fillRect(0, 0, W, H);
    if(pret(fond)){ const k = Math.max(W / fond.naturalWidth, H / fond.naturalHeight); ctx.drawImage(fond, (W - fond.naturalWidth * k) / 2, (H - fond.naturalHeight * k) / 2, fond.naturalWidth * k, fond.naturalHeight * k); }
    if(step <= 1) ctx.drawImage(sale, 0, 0, W, H);
    if(step === 2 || filet.ok){ const [cx, cy] = [crochet.x * W, crochet.y * H]; ctx.fillStyle = '#5b4a36'; ctx.fillRect(cx - W * .08, cy - 10, W * .16, 14); ctx.strokeStyle = '#d4d8de'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy + 12, 10, 0, Math.PI); ctx.stroke();
      if(!filet.ok){ ctx.strokeStyle = 'rgba(255,210,63,' + (.5 + .4 * Math.sin(t / 200)) + ')'; ctx.lineWidth = 4; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.arc(cx, cy + 60, Math.min(W, H) * .1, 0, 7); ctx.stroke(); ctx.setLineDash([]); } }
    const s = Math.min(W, H);
    if(step === 0){ tas.forEach(c => { if(c.pris && c.vol >= 1) return; let x = c.x * W, y = c.y * H; if(c.pris){ c.vol = Math.min(1, c.vol + .04); const bx = W * .86, by = H * .78; x += (bx - x) * c.vol; y += (by - y) * c.vol - Math.sin(c.vol * Math.PI) * H * .25; }
      const w = s * .11 * c.r; if(pret(cr)) ctx.drawImage(cr, x - w / 2, y - w * .4, w, w * cr.naturalHeight / cr.naturalWidth); else { ctx.fillStyle = '#5a3d22'; ctx.beginPath(); ctx.arc(x, y, w / 3, 0, 7); ctx.fill(); } }); }
    if(step === 0 && pret(br)){ const w = s * .3; ctx.drawImage(br, W * .86 - w / 2, H * .78 - w * .45, w, w * br.naturalHeight / br.naturalWidth); }
    if(fourche && pret(fo)){ const w = s * .32, a = Math.min(1, (t - fourche.t) / 350); ctx.save(); ctx.translate(fourche.x, fourche.y); ctx.rotate(-.6 + a * .9); ctx.drawImage(fo, -w * .15, -w * .95, w * .3, w); ctx.restore(); if(a >= 1) fourche = null; }
    if(step === 2 || filet.ok){ const w = s * .26, x = (filet.ok ? crochet.x : filet.x) * W, y = (filet.ok ? crochet.y + .02 : filet.y) * H; if(pret(ff)) ctx.drawImage(ff, x - w / 2, y, w, w * ff.naturalHeight / ff.naturalWidth); else { ctx.fillStyle = '#d9c26a'; ctx.fillRect(x - w / 2, y, w, w); } }
  }
  function boucle(t){ dessin(t); raf = requestAnimationFrame(boucle); }
  raf = requestAnimationFrame(boucle);
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  let bas = false;
  function frotte(x, y){ const sx = x * 160, sy = y * 110; sg.save(); sg.globalCompositeOperation = 'destination-out'; sg.beginPath(); sg.arc(sx, sy, 12, 0, 7); sg.fill(); sg.restore();
    for(let gy = 0; gy < GH; gy++) for(let gx = 0; gx < G; gx++){ const cx = (gx + .5) / G, cy = (gy + .5) / GH; if(Math.hypot((cx - x) * 1.45, cy - y) < .085) grille[gy * G + gx] = 1; }
    if(Math.random() < .12) o.sfx('brosse'); if(progres() >= .93){ sg.clearRect(0, 0, 160, 110); o.sfx('ok'); o.toast('Une litière toute neuve, bien épaisse : il pourra se coucher 🛏️'); etape(2); } }
  cv.onpointerdown = e => { if(fini) return; e.preventDefault(); try{ cv.setPointerCapture(e.pointerId); }catch(_){} bas = true; const [x, y] = pos(e);
    if(step === 0){ const s = Math.min(W, H); const c = tas.find(q => !q.pris && Math.hypot((q.x - x) * W, (q.y - y) * H) < s * .09); if(!c){ o.sfx('tap'); return; }
      c.pris = true; fourche = { x:c.x * W, y:c.y * H, t:performance.now() }; o.sfx('ok'); if(progres() >= 1){ setTimeout(() => { o.toast('Plus un seul crottin : la brouette part au fumier 🧺'); etape(1); }, 650); } return; }
    if(step === 1){ frotte(x, y); return; }
    if(step === 2 && Math.hypot((filet.x - x) * W, (filet.y + .1 - y) * H) < Math.min(W, H) * .25){ filet.tient = true; o.sfx('tap'); } };
  cv.onpointermove = e => { if(!bas) return; const [x, y] = pos(e); if(step === 1) frotte(x, y); else if(step === 2 && filet.tient){ filet.x = x; filet.y = y - .08; } };
  cv.onpointerup = cv.onpointercancel = () => { bas = false; if(step === 2 && filet.tient){ filet.tient = false;
    if(Math.hypot((filet.x - crochet.x) * W, (filet.y - crochet.y - .05) * H) < Math.min(W, H) * .16){ filet.ok = true; progres(); fini = true; o.sfx('bravo'); C(`Le box de ${o.nom} est tout propre : crottin enlevé, litière neuve, foin frais ✨`); setTimeout(() => { ferme(); o.onFin && o.onFin(); }, 1500); }
    else o.toast('Encore un peu plus haut : jusqu\'au crochet du mur'); } };
  function ferme(){ cancelAnimationFrame(raf); removeEventListener('resize', taille); el.classList.remove('on'); }
  el.querySelector('#xX').onclick = () => { ferme(); o.onClose && o.onClose(); };
  etape(0);
  return window.__box = { etat:() => ({ step, tas:tas.filter(t => !t.pris).map(t => [t.x, t.y]), sol:progres() }), finir(){ tas.forEach(t => t.pris = true); grille.fill(1); filet.ok = true; fini = true; ferme(); o.onFin && o.onFin(); } };
}
