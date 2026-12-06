/* Khayl — le bénévolat (06/12, demandé par Essil) : on aide au centre et on est payé.
   Ramasser les crottins (à la fourche, dans la brouette, qu'on vide au fumier quand elle est pleine),
   refaire le sable de la carrière (vider la brouette de sable neuf, puis passer la herse partout),
   nourrir les chevaux (lire le tableau des rations : foin, granulés, eau).
   Le pansage complet passe par l'écurie et le zoom (jeu.js). Photos ComfyUI : img/o_*.webp, img/bg_sable_*.webp.
   travail(id, { IMG, chevaux, hsrc, sfx, toast, dit, onFin, onClose }) */

let el = null;
function cree(){ el = document.createElement('div'); el.className = 'benv';
  el.innerHTML = `<div class="zt"><b id="bT"></b><span id="bC"></span><div class="zbar"><i id="bP"></i></div><button class="pill" id="bX" aria-label="Arrêter">✖</button></div><div id="bZone"></div>`;
  document.body.appendChild(el); }
const IM = {}; const img = s => { if(!IM[s]){ const i = new Image(); i.src = s; IM[s] = i; } return IM[s]; };
const pret = i => i && i.complete && i.naturalWidth > 0;
const R = (a, b) => a + Math.random() * (b - a);

export function travail(id, o){
  if(!el) cree(); el.classList.add('on'); const zone = el.querySelector('#bZone'); zone.innerHTML = ''; const bar = el.querySelector('#bP'); bar.style.width = '0%';
  el.querySelector('#bT').textContent = { crottins:'🧺 Ramasser les crottins', sable:'🏜️ Refaire le sable de la carrière', nourrir:'🌾 Nourrir les chevaux' }[id];
  const C = t => { el.querySelector('#bC').textContent = t; };
  let stop = null; const fin = () => { stop && stop(); el.classList.remove('on'); o.onFin && o.onFin(); };
  el.querySelector('#bX').onclick = () => { stop && stop(); el.classList.remove('on'); o.onClose && o.onClose(); };
  const api = id === 'crottins' ? crottins(zone, o, C, bar, fin) : id === 'sable' ? sable(zone, o, C, bar, fin) : nourrir(zone, o, C, bar, fin);
  stop = api.stop; return window.__benev = api;
}

function toile(zone){ const cv = document.createElement('canvas'); zone.appendChild(cv); const ctx = cv.getContext('2d'); const S = { W:1, H:1, DPR:1 };
  const t = () => { const r = cv.getBoundingClientRect(); S.DPR = Math.min(2, devicePixelRatio || 1); S.W = r.width; S.H = r.height; cv.width = Math.round(S.W * S.DPR); cv.height = Math.round(S.H * S.DPR); }; t(); addEventListener('resize', t);
  return { cv, ctx, S, off(){ removeEventListener('resize', t); } }; }
const cover = (ctx, im, W, H) => { if(!pret(im)) return; const k = Math.max(W / im.naturalWidth, H / im.naturalHeight); ctx.drawImage(im, (W - im.naturalWidth * k) / 2, (H - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k); };

/* ---------- les crottins ---------- */
function crottins(zone, o, C, bar, fin){
  const { cv, ctx, S, off } = toile(zone), fond = img(o.IMG + 'bg_paddock.webp'), cr = img(o.IMG + 'o_crottin.webp'), br = img(o.IMG + 'o_brouette.webp'), fo = img(o.IMG + 'o_fourche.webp');
  const N = 14, CAP = 5; let tas = [], dans = 0, vides = 0, pris = null, ptr = null, raf = 0, faits = 0, finiT = false;
  const place = () => { tas = []; for(let i = 0; i < N; i++){ let x, y, k = 0; do { x = R(.06, .7); y = R(.42, .9); k++; } while(k < 40 && tas.some(t => Math.hypot(t.x - x, (t.y - y) * 1.6) < .09)); tas.push({ x, y, s:R(.8, 1.15), r:R(-.4, .4), ok:false }); } };
  place(); C(`Pique un crottin avec la fourche et glisse-le dans la brouette. Elle est pleine à ${CAP} : vide-la au fumier (touche-la) !`);
  const BR = () => { const w = Math.min(S.W * .28, 300); return { x:S.W - w - 16, y:S.H * .62, w, h:w * (pret(br) ? br.naturalHeight / br.naturalWidth : .7) }; };
  const pos = t => [t.x * S.W, t.y * S.H], taille = t => Math.max(46, Math.min(S.W, S.H) * .085) * t.s;
  function dessine(){ ctx.setTransform(S.DPR, 0, 0, S.DPR, 0, 0); cover(ctx, fond, S.W, S.H); ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(0, 0, S.W, S.H);
    tas.forEach(t => { if(t.ok || t === pris) return; const [x, y] = pos(t), z = taille(t); if(pret(cr)){ ctx.save(); ctx.translate(x, y); ctx.rotate(t.r); ctx.drawImage(cr, -z / 2, -z / 2, z, z * .8); ctx.restore(); } });
    const b = BR(); if(pret(br)) ctx.drawImage(br, b.x, b.y, b.w, b.h);
    ctx.font = '800 22px "Baloo 2", Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000a'; ctx.lineWidth = 5; const txt = dans >= CAP ? 'Pleine ! Touche-moi 🚮' : `${dans} / ${CAP}`; ctx.strokeText(txt, b.x + b.w / 2, b.y - 8); ctx.fillText(txt, b.x + b.w / 2, b.y - 8);
    for(let i = 0; i < Math.min(dans, CAP); i++) if(pret(cr)) ctx.drawImage(cr, b.x + b.w * (.18 + i * .1), b.y + b.h * .08 - (i % 2) * 6, b.w * .16, b.w * .13);
    if(ptr && pret(fo)){ const z = Math.max(90, S.H * .16); ctx.save(); ctx.translate(ptr[0], ptr[1]); ctx.rotate(-.5); ctx.drawImage(fo, -z * .15, -z * .85, z, z); ctx.restore();
      if(pris && pret(cr)){ const q = taille(pris); ctx.drawImage(cr, ptr[0] - q / 2, ptr[1] - q * .7, q, q * .8); } } }
  function boucle(){ raf = requestAnimationFrame(boucle); dessine(); }
  const xy = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.onpointerdown = e => { e.preventDefault(); try{ cv.setPointerCapture(e.pointerId); }catch(_){} const [x, y] = xy(e); ptr = [x, y]; const b = BR();
    if(x > b.x && x < b.x + b.w && y > b.y - 30 && y < b.y + b.h){ if(dans >= CAP || (dans && faits === N)){ dans = 0; vides++; o.sfx('ok'); o.toast('Brouette vidée au fumier 💪', 1800); avance(); } return; }
    if(dans >= CAP){ o.sfx('ko'); o.toast('La brouette est pleine : touche-la pour la vider au fumier', 2400); return; }
    pris = tas.filter(t => !t.ok).find(t => { const [tx, ty] = pos(t); return Math.hypot(tx - x, ty - y) < taille(t) * .75; }) || null; if(pris) o.sfx('tap'); };
  cv.onpointermove = e => { if(ptr) ptr = xy(e); };
  cv.onpointerup = e => { const [x, y] = xy(e), b = BR();
    if(pris){ if(x > b.x - 20 && x < b.x + b.w + 20 && y > b.y - 40 && y < b.y + b.h){ pris.ok = true; dans++; faits++; o.sfx('brosse'); avance(); } else o.toast('Dans la brouette ! (en bas à droite)', 1500); }
    pris = null; ptr = null; };
  function avance(){ bar.style.width = Math.round((faits / N) * 90 + (faits === N && dans === 0 ? 10 : 0)) + '%';
    if(faits === N && dans === 0 && !finiT){ finiT = true; o.toast('Le paddock est tout propre ! Merci 🐴', 2600); setTimeout(fin, 1300); }
    else if(faits === N && dans){ C('Plus un crottin ! Vide la brouette au fumier (touche-la) et c\'est fini.'); } }
  raf = requestAnimationFrame(boucle);
  return { stop(){ cancelAnimationFrame(raf); off(); }, test(){ tas.forEach(t => t.ok = true); faits = N; dans = 0; avance(); } };
}

/* ---------- le sable de la carrière ---------- */
function sable(zone, o, C, bar, fin){
  const { cv, ctx, S, off } = toile(zone), lisse = img(o.IMG + 'bg_sable_lisse.webp'), creuse = img(o.IMG + 'bg_sable_creuse.webp'), he = img(o.IMG + 'o_herse.webp'), br = img(o.IMG + 'o_brouette.webp');
  let L = null, lctx = null, init = 0, raf = 0, ptr = null, last = null, phase = 1, finiT = false;
  const tas = [[.22, .3], [.72, .28], [.3, .72], [.78, .7]].map(([x, y]) => ({ x, y, ok:false }));
  C('D\'abord le sable neuf : vide la brouette aux 4 endroits marqués (touche les cercles).');
  const mini = document.createElement('canvas'); mini.width = mini.height = 40; const mctx = mini.getContext('2d', { willReadFrequently:true });
  function prepare(){ L = document.createElement('canvas'); L.width = cv.width; L.height = cv.height; lctx = L.getContext('2d'); lctx.setTransform(S.DPR, 0, 0, S.DPR, 0, 0); tuile(lctx, creuse); init = compte(); }
  function tuile(g, im){ if(!pret(im)) { g.fillStyle = '#b89c70'; g.fillRect(0, 0, S.W, S.H); return; } const t = Math.max(260, Math.min(S.W, S.H) * .5); for(let x = 0; x < S.W; x += t) for(let y = 0; y < S.H; y += t) g.drawImage(im, x, y, t + 1, t + 1); }
  function compte(){ mctx.clearRect(0, 0, 40, 40); mctx.drawImage(L, 0, 0, 40, 40); const d = mctx.getImageData(0, 0, 40, 40).data; let n = 0; for(let i = 3; i < d.length; i += 4) if(d[i] > 60) n++; return n; }
  function dessine(t){ ctx.setTransform(S.DPR, 0, 0, S.DPR, 0, 0); tuile(ctx, lisse); if(L) ctx.drawImage(L, 0, 0, S.W, S.H);
    tas.forEach(p => { const x = p.x * S.W, y = p.y * S.H, r = Math.min(S.W, S.H) * .09; if(p.ok){ const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.4); g.addColorStop(0, '#efe0bd'); g.addColorStop(1, 'rgba(239,224,189,0)'); if(phase === 1){ ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.4, 0, 7); ctx.fill(); } }
      else { ctx.strokeStyle = '#ffc928'; ctx.lineWidth = 5; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.arc(x, y, r + 4 * Math.sin(t * 5), 0, 7); ctx.stroke(); ctx.setLineDash([]); if(pret(br)) ctx.drawImage(br, x - r * .8, y - r * .5, r * 1.6, r * 1.1); } });
    if(ptr && phase === 2 && pret(he)){ const z = Math.max(110, Math.min(S.W, S.H) * .22); ctx.save(); ctx.translate(ptr[0], ptr[1]); ctx.rotate(.4); ctx.drawImage(he, -z * .1, -z * .9, z, z); ctx.restore(); } }
  function boucle(t){ raf = requestAnimationFrame(boucle); dessine(t / 1000); }
  const xy = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.onpointerdown = e => { e.preventDefault(); try{ cv.setPointerCapture(e.pointerId); }catch(_){} const [x, y] = xy(e);
    if(phase === 1){ const p = tas.find(p => !p.ok && Math.hypot(p.x * S.W - x, p.y * S.H - y) < Math.min(S.W, S.H) * .13); if(p){ p.ok = true; o.sfx('ok'); const n = tas.filter(q => q.ok).length; bar.style.width = n * 6 + '%';
        if(n === tas.length){ phase = 2; C('Maintenant la herse : passe-la partout, en grandes lignes, jusqu\'à ce que tout le sable soit lisse.'); o.dit('Maintenant, passe la herse partout.'); } } return; }
    ptr = [x, y]; last = [x, y]; };
  cv.onpointermove = e => { if(!last || phase !== 2) return; const [x, y] = xy(e); ptr = [x, y]; const r = Math.min(S.W, S.H) * .075, n = Math.max(1, Math.ceil(Math.hypot(x - last[0], y - last[1]) / (r * .35)));
    lctx.save(); lctx.globalCompositeOperation = 'destination-out'; for(let i = 1; i <= n; i++){ const px = last[0] + (x - last[0]) * i / n, py = last[1] + (y - last[1]) * i / n; lctx.globalAlpha = .45; lctx.beginPath(); lctx.ellipse(px, py, r * 1.3, r * .7, Math.atan2(y - last[1], x - last[0]) + Math.PI / 2, 0, 7); lctx.fill(); } lctx.restore(); last = [x, y]; o.sfx('brosse'); };
  cv.onpointerup = cv.onpointercancel = () => { last = null; ptr = null; };
  const tick = setInterval(() => { if(phase !== 2 || !L || finiT) return; const f = compte() / (init || 1); bar.style.width = Math.round(24 + 76 * Math.min(1, (1 - f) / .92)) + '%';
    if(f < .08){ finiT = true; o.toast('La carrière est comme neuve ! ✨', 2400); setTimeout(fin, 1200); } }, 250);
  const go = () => { prepare(); raf = requestAnimationFrame(boucle); }; if(pret(creuse)) go(); else creuse.onload = go;
  return { stop(){ cancelAnimationFrame(raf); clearInterval(tick); off(); }, test(){ tas.forEach(p => p.ok = true); phase = 2; if(lctx){ lctx.save(); lctx.setTransform(1, 0, 0, 1, 0, 0); lctx.clearRect(0, 0, L.width, L.height); lctx.restore(); } } };
}

/* ---------- nourrir : le tableau des rations ---------- */
function nourrir(zone, o, C, bar, fin){
  const L = o.chevaux;   // [{ id, n, box, ec, ration:{ granules, foin, eau } }]
  let k = 0, donne = { granules:0, foin:0, eau:0 };
  C('Lis le tableau des rations, puis prépare la ration de chaque cheval : le foin, les granulés (en louches) et l\'eau fraîche.');
  zone.classList.add('nour');
  function rend(){
    if(k >= L.length){ zone.innerHTML = '<p class="hinfo">Tous les chevaux mangent : on n\'entend plus que « crouc crouc » 🐴</p>'; bar.style.width = '100%'; o.sfx('croque'); setTimeout(fin, 1400); return; }
    const h = L[k]; bar.style.width = Math.round(k / L.length * 100) + '%';
    zone.innerHTML = `<div class="ration"><h3>📋 Le tableau des rations</h3><table>${L.map((x, i) => `<tr class="${i === k ? 'on' : i < k ? 'fait' : ''}"><td>${x.n}</td><td>box ${x.box}</td><td>🌾 foin</td><td>🥣 ${x.ration.granules} louche${x.ration.granules > 1 ? 's' : ''}</td><td>💧 eau</td></tr>`).join('')}</table></div>
      <div class="mange"><img class="hph" src="${o.hsrc(h.id)}" alt=""><div><b>${h.n}</b> attend au box ${h.box}…</div>
      <div class="feeds"><button class="hobj${donne.foin ? ' ok' : ''}" data-f="foin"><img src="${o.IMG}o_filet_foin.webp" alt=""><b>Le filet à foin</b><small>${donne.foin ? '✓ accroché' : 'à volonté'}</small></button>
      <button class="hobj${donne.granules ? ' ok' : ''}" data-f="granules"><img src="${o.IMG}o_seau_granules.webp" alt=""><b>Granulés</b><small>${donne.granules} louche${donne.granules > 1 ? 's' : ''}</small></button>
      <button class="hobj${donne.eau ? ' ok' : ''}" data-f="eau"><img src="${o.IMG}o_seau_eau.webp" alt=""><b>L'eau fraîche</b><small>${donne.eau ? '✓ le seau est plein' : 'remplir le seau'}</small></button></div>
      <div class="row c"><button class="pill" id="nMoins">− une louche</button><button class="pill go" id="nDonne">Donner à ${h.n} 🥕</button></div></div>`;
    zone.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { const f = b.dataset.f; if(f === 'granules'){ donne.granules++; o.sfx('croque'); } else { donne[f] = 1; o.sfx('ok'); } rend(); });
    zone.querySelector('#nMoins').onclick = () => { donne.granules = Math.max(0, donne.granules - 1); o.sfx('tap'); rend(); };
    zone.querySelector('#nDonne').onclick = () => { const r = h.ration;
      if(!donne.foin || !donne.eau){ o.sfx('ko'); o.toast(!donne.foin ? 'Et le foin ? Un cheval mange du foin presque toute la journée' : 'N\'oublie pas l\'eau : un cheval boit 30 à 50 litres par jour !', 3200); return; }
      if(donne.granules !== r.granules){ o.sfx('ko'); o.toast(donne.granules > r.granules ? `Trop de granulés : ${h.n} n'en a besoin que de ${r.granules} (regarde le tableau)` : `Pas assez : le tableau dit ${r.granules} louche${r.granules > 1 ? 's' : ''} pour ${h.n}`, 3400); return; }
      o.sfx('croque'); o.toast(`${h.n} plonge le nez dans sa mangeoire 💛`, 1800); k++; donne = { granules:0, foin:0, eau:0 }; rend(); };
  }
  rend();
  return { stop(){ zone.classList.remove('nour'); }, test(){ k = L.length; rend(); } };
}
