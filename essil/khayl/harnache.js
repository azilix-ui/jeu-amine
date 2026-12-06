/* Khayl — seller, mettre le licol et la couverture « pour de vrai » (06/12, demandé par Essil).
   Le cheval en photo à l'aire de pansage ; en bas, le matériel. On fait glisser chaque objet au bon endroit du cheval,
   dans le bon ordre, puis on fait le geste qui va avec : boucler la têtière, sangler en plusieurs fois, le mors dans la bouche,
   les sangles de la couverture… Pour desseller, on touche le matériel dans l'ordre inverse.
   harnache({ mode, src, A, nom, need, autres, couleur, img, sfx, toast, dit, verifie, onDone, onClose }) */

const LIEU = { licol:'chanfrein', longe:'naseau', filet:'chanfrein', tapis:'dos', amortisseur:'dos', selle:'dos', couverture:'dos', guetres:'canon', cloches:'sabot3' };
const NOM = { licol:'le licol', longe:'la longe', filet:'le filet', tapis:'le tapis', amortisseur:'l\'amortisseur', selle:'la selle', couverture:'la couverture', guetres:'les guêtres', cloches:'les cloches' };
// les gestes après la pose : [où toucher (ancre + décalage), consigne]
const GESTES = {
  licol:[['criniere1', 0, .015, 'Boucle la têtière derrière les oreilles (touche la boucle ✋)']],
  longe:[],
  filet:[['naseau', -.03, .035, 'Le mors dans la bouche : glisse le pouce au coin des lèvres (touche la bouche)'], ['oeil', -.07, .1, 'Boucle la sous-gorge, un poing de large (touche la boucle)'], ['naseau', -.07, .0, 'Et la muserolle, deux doigts de large']],
  tapis:[], amortisseur:[],
  selle:[['flanc', .1, .16, 'Sangle, doucement : un premier trou'], ['flanc', .1, .16, 'Un trou de plus…'], ['flanc', .1, .16, 'Et le dernier : vérifie qu\'on passe la main sous la sangle']],
  couverture:[['epaule', .06, .06, 'Ferme les sangles du poitrail, devant'], ['flanc', 0, .2, 'Croise les sangles sous le ventre']],
  guetres:[['canon', 0, 0, 'Ferme les scratchs, bien à plat']], cloches:[]
};

let el = null;
function cree(){ el = document.createElement('div'); el.className = 'harnv';
  el.innerHTML = `<div class="zt"><b id="hT"></b><span id="hC"></span><button class="pill" id="hX" aria-label="Fermer">✖</button></div><canvas id="hCan"></canvas><div class="htray" id="hTray"></div><img id="hGhost" alt="">`;
  document.body.appendChild(el); }
const IM = {}; const img = s => { if(!IM[s]){ const i = new Image(); i.src = s; IM[s] = i; } return IM[s]; };
const pret = i => i && i.complete && i.naturalWidth > 0;

export function harnache(o){
  if(!el) cree(); el.classList.add('on');
  const cv = el.querySelector('#hCan'), ctx = cv.getContext('2d'), tray = el.querySelector('#hTray'), ghost = el.querySelector('#hGhost');
  const cheval = img(o.src), fond = img(o.fond), sel = img(o.img('selle')), tap = img(o.img('tapis')), amo = img(o.img('amortisseur'));
  let W = 1, H = 1, DPR = 1, P = null, raf = 0, geste = null, fini = false;
  const pose = o.mode === 'desseller' ? [...o.need] : (o.deja || []).slice();   // ce qui est sur le cheval
  const titre = { licol:`Mettre le licol à ${o.nom}`, seller:`Seller ${o.nom}`, couverture:`La couverture de ${o.nom}`, desseller:`Desseller ${o.nom}` }[o.mode];
  el.querySelector('#hT').textContent = titre;
  const C = el.querySelector('#hC'); const consigne = t => { C.textContent = t; };
  function taille(){ const r = cv.getBoundingClientRect(); DPR = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    const A = o.A, k = Math.min((H * .92) / A.h, (W * .94) / A.w), w = A.w * k, h = A.h * k; P = { x:(W - w) / 2, y:H - h - H * .03, w, h }; }
  const pt = (a, dx = 0, dy = 0) => { const q = o.A.a[a] || [.5, .5]; return [P.x + (q[0] + dx) * P.w, P.y + (q[1] + dy) * P.h]; };
  // dessin du matériel posé, sur la photo
  function trait(pts, col, w){ ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); }
  function tete(col, filet){ const s = P.h * .012 + 2, nb = pt('chanfrein', .015, .055), nb2 = pt('naseau', -.045, .03), nez = pt('naseau', -.01, -.02), ore = pt('criniere1', .02, .01), oeil = pt('oeil', -.045, .02), gorge = pt('oeil', -.07, .1);
    trait([ore, oeil, [ (nb[0] + nb2[0]) / 2, (nb[1] + nb2[1]) / 2 + s ]], col, s);   // montant
    ctx.strokeStyle = col; ctx.lineWidth = s; ctx.beginPath(); ctx.ellipse((nb[0] + nez[0]) / 2 + P.w * .005, (nb[1] + nb2[1]) / 2, P.w * .038, P.h * .028, -.5, 0, 7); ctx.stroke();   // muserolle
    trait([ore, pt('oeil', .01, -.03)], col, s * .9);   // frontal
    if(filet || o.mode !== 'licol') trait([ore, gorge, pt('naseau', -.06, .045)], col, s * .8);   // sous-gorge
    if(filet){ const m = pt('naseau', -.03, .035); ctx.strokeStyle = '#d4d8de'; ctx.lineWidth = s * .8; ctx.beginPath(); ctx.arc(m[0], m[1], P.h * .016, 0, 7); ctx.stroke();
      const g = pt('criniere2', -.05, .14); ctx.strokeStyle = col; ctx.lineWidth = s * .7; ctx.beginPath(); ctx.moveTo(m[0], m[1]); ctx.quadraticCurveTo((m[0] + g[0]) / 2, Math.max(m[1], g[1]) + P.h * .12, g[0], g[1]); ctx.stroke(); }   // les rênes
    else { const a = pt('naseau', -.05, .06); ctx.fillStyle = '#d9c58a'; ctx.beginPath(); ctx.arc(a[0], a[1], P.h * .013, 0, 7); ctx.fill(); } }
  function dessus(id){
    const d = pt('dos'), wv = P.w;
    if(id === 'tapis' && pret(tap)){ const w = wv * .3, h = w * tap.naturalHeight / tap.naturalWidth; ctx.drawImage(tap, d[0] - w * .5, d[1] - h * .08, w, h); }
    if(id === 'amortisseur' && pret(amo)){ const w = wv * .2, h = w * amo.naturalHeight / amo.naturalWidth * .5; ctx.drawImage(amo, d[0] - w * .45, d[1] - h * .55, w, h); }
    if(id === 'selle' && pret(sel)){ const w = wv * .27, h = w * sel.naturalHeight / sel.naturalWidth; ctx.save(); ctx.translate(d[0] + w * .02, d[1] - h * .3); ctx.scale(-1, 1); ctx.drawImage(sel, -w / 2, 0, w, h); ctx.restore(); }
    if(id === 'couverture'){ const col = o.couleur || '#1f3c88';
      // le contour de la couverture, du garrot à la croupe, puis le long du ventre : une courbe lisse passant par ces points
      const Q = [pt('criniere2', -.02, .07), pt('dos', 0, -.035), pt('croupe', .01, -.03), pt('croupe', -.07, .06), pt('cuisse', .03, .09), pt('flanc', 0, .12), pt('epaule', .02, .1), pt('epaule', .07, -.02), pt('encolure', .0, .05)];
      const lisse = () => { ctx.beginPath(); const n = Q.length; for(let i = 0; i < n; i++){ const p0 = Q[(i - 1 + n) % n], p1 = Q[i], p2 = Q[(i + 1) % n], p3 = Q[(i + 2) % n]; if(i === 0) ctx.moveTo(p1[0], p1[1]);
        ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]); } ctx.closePath(); };
      ctx.save(); lisse(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4; const gr = ctx.createLinearGradient(0, pt('dos')[1] - P.h * .05, 0, pt('flanc', 0, .12)[1]); gr.addColorStop(0, col); gr.addColorStop(1, '#14275c'); ctx.fillStyle = gr; ctx.fill(); ctx.restore();
      ctx.save(); lisse(); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1.5; const pas = P.w * .028; for(let x = -P.h; x < P.w + P.h; x += pas){ ctx.beginPath(); ctx.moveTo(P.x + x, P.y); ctx.lineTo(P.x + x + P.h, P.y + P.h); ctx.stroke(); ctx.beginPath(); ctx.moveTo(P.x + x + P.h, P.y); ctx.lineTo(P.x + x, P.y + P.h); ctx.stroke(); } ctx.restore();
      lisse(); ctx.strokeStyle = '#d7263d'; ctx.lineWidth = Math.max(3, P.h * .008); ctx.stroke();   // le biais rouge
      if(!geste || geste.id !== 'couverture' || geste.i > 0){ const a = pt('epaule', .07, .02); ctx.fillStyle = '#c9ced6'; ctx.fillRect(a[0] - 6, a[1] - 3, 12, 6); }
      if(!geste || geste.id !== 'couverture'){ const f = pt('flanc', 0, .12); ctx.strokeStyle = '#14275c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(f[0] - P.w * .05, f[1]); ctx.lineTo(f[0] + P.w * .03, f[1] + P.h * .05); ctx.moveTo(f[0] + P.w * .05, f[1]); ctx.lineTo(f[0] - P.w * .03, f[1] + P.h * .05); ctx.stroke(); } }
    if(id === 'guetres'){ const c = pt('canon'); ctx.fillStyle = '#1c1a1d'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(c[0] - P.w * .022, c[1] - P.h * .07, P.w * .044, P.h * .13, 8) : ctx.rect(c[0] - P.w * .022, c[1] - P.h * .07, P.w * .044, P.h * .13); ctx.fill(); }
    if(id === 'cloches'){ [pt('sabot3'), pt('sabot2')].forEach(c => { ctx.fillStyle = '#1f3c88'; ctx.beginPath(); ctx.moveTo(c[0] - P.w * .028, c[1]); ctx.quadraticCurveTo(c[0], c[1] - P.h * .1, c[0] + P.w * .028, c[1]); ctx.closePath(); ctx.fill(); }); }
    if(id === 'licol') tete(o.couleur || '#1f6fd8', false);
    if(id === 'filet') tete('#6b4423', true);
    if(id === 'longe'){ const a = pt('naseau', -.05, .06); ctx.strokeStyle = '#d7263d'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.bezierCurveTo(a[0] + P.w * .02, a[1] + P.h * .35, a[0] + P.w * .1, a[1] + P.h * .3, W, a[1] + P.h * .2); ctx.stroke(); }
  }
  const ORD = ['tapis', 'amortisseur', 'couverture', 'selle', 'guetres', 'cloches', 'licol', 'filet', 'longe'];
  function dessine(t){
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if(pret(fond)){ const k = Math.max(W / fond.naturalWidth, H / fond.naturalHeight); ctx.drawImage(fond, (W - fond.naturalWidth * k) / 2, (H - fond.naturalHeight * k) / 2, fond.naturalWidth * k, fond.naturalHeight * k); } else { ctx.fillStyle = '#d9c39a'; ctx.fillRect(0, 0, W, H); }
    if(pret(cheval)){ ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(P.x + P.w / 2, P.y + P.h * .98, P.w * .42, P.h * .035, 0, 0, 7); ctx.fill(); ctx.drawImage(cheval, P.x, P.y, P.w, P.h); }
    ORD.filter(x => pose.includes(x)).forEach(dessus);
    if(geste){ const [a, dx, dy] = geste.g, [x, y] = pt(a, dx, dy), r = 26 + 6 * Math.sin(t * 6); ctx.strokeStyle = '#ffc928'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.font = '30px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✋', x, y); }
    if(o.mode === 'desseller' && !fini){ const id = pose[pose.length - 1]; if(id){ const [x, y] = cible(id); ctx.strokeStyle = 'rgba(255,201,40,.9)'; ctx.setLineDash([8, 6]); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 44 + 4 * Math.sin(t * 5), 0, 7); ctx.stroke(); ctx.setLineDash([]); } }
  }
  const cible = id => id === 'cloches' ? pt('sabot3', 0, -.04) : id === 'longe' ? pt('naseau', -.05, .06) : id === 'guetres' ? pt('canon') : pt(LIEU[id], ['licol', 'filet'].includes(id) ? .0 : 0, ['tapis', 'amortisseur', 'selle', 'couverture'].includes(id) ? .06 : 0);
  function boucle(t){ raf = requestAnimationFrame(boucle); dessine(t / 1000); }
  // le plateau du matériel
  function plateau(){
    if(o.mode === 'desseller'){ tray.innerHTML = `<p class="hinfo">Touche le matériel sur ${o.nom}, du dernier posé au premier : ${[...pose].reverse().map(x => NOM[x]).join(', ')}.</p>`; return; }
    tray.innerHTML = o.offre.map((it, k) => `<button class="hobj${pose.includes(it.id) && it.mien ? ' ok' : ''}" data-k="${k}"><img src="${o.img(it.id)}" alt=""><b>${it.n}</b><small>${it.mien ? 'de ' + o.nom : 'de ' + it.de}</small></button>`).join('');
    tray.querySelectorAll('[data-k]').forEach(b => b.onpointerdown = e => prend(e, o.offre[+b.dataset.k], b)); }
  let tenu = null;
  function prend(e, it, b){ if(geste || fini) return; e.preventDefault(); if(it.mien && pose.includes(it.id)){ o.toast('C\'est déjà sur ' + o.nom + ' ✓'); return; }
    tenu = { it, b }; ghost.src = o.img(it.id); ghost.style.display = 'block'; bouge(e); o.sfx('tap'); }
  function bouge(e){ if(!tenu) return; ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px'; }
  function lache(e){ if(!tenu) return; const { it, b } = tenu; tenu = null; ghost.style.display = 'none'; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if(y > r.height || x < 0 || y < 0){ return; }
    if(!it.mien){ o.sfx('ko'); b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 400); o.toast(`C'est ${NOM[it.id]} de ${it.de} : chaque cheval a le sien, à sa taille !`, 3000); return; }
    const raison = o.verifie(pose, it.id); if(raison){ o.sfx('ko'); o.toast(raison, 3000); o.dit(raison); return; }
    const [cx, cy] = cible(it.id); if(Math.hypot(cx - x, cy - y) > Math.max(70, P.h * .16)){ o.sfx('ko'); o.toast(`Pas là : ${NOM[it.id]} se met ${{ chanfrein:'sur la tête', naseau:'à l\'anneau sous le menton', dos:'sur le dos, juste derrière le garrot', canon:'sur les jambes avant', sabot3:'autour des sabots avant' }[LIEU[it.id]]}`, 3000); return; }
    pose.push(it.id); o.sfx(it.id === 'selle' ? 'seller' : 'ok'); o.toast(o.desc(it.id), 2600); plateau(); suite(it.id, 0); }
  // les gestes après la pose
  function suite(id, i){ const L = GESTES[id] || []; if(i >= L.length){ geste = null; consigne(prochain()); verifieFin(); return; }
    geste = { id, i, g:L[i] }; consigne(L[i][3]); o.dit(L[i][3]); }
  function prochain(){ const reste = o.need.filter(x => !pose.includes(x)); return reste.length ? `Fais glisser ${NOM[reste[0]]} sur ${o.nom}` : ''; }
  function verifieFin(){ if(o.mode !== 'desseller' && o.need.every(x => pose.includes(x)) && !geste){ fini = true; setTimeout(() => { ferme(); o.onDone && o.onDone(); }, 900); } }
  const tape = e => { if(fini) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if(geste){ const [a, dx, dy] = geste.g, [gx, gy] = pt(a, dx, dy); if(Math.hypot(gx - x, gy - y) < 60){ o.sfx(geste.id === 'selle' ? 'tap' : 'ok'); suite(geste.id, geste.i + 1); } else o.toast('Touche la main jaune ✋', 1600); return; }
    if(o.mode === 'desseller'){ const id = pose[pose.length - 1], [cx, cy] = cible(id); if(Math.hypot(cx - x, cy - y) < Math.max(70, P.h * .16)){ pose.pop(); o.sfx(id === 'selle' ? 'seller' : 'ok'); plateau();
        if(!pose.length){ fini = true; consigne('Tout est rangé à la sellerie, chaque chose sur le porte-selle de ' + o.nom); setTimeout(() => { ferme(); o.onDone && o.onDone(); }, 1000); } else consigne(`Maintenant ${NOM[pose[pose.length - 1]]}`); }
      else o.toast(`D'abord ${NOM[id]} (le cercle jaune)`, 2000); } };
  cv.onpointerdown = tape; addEventListener('pointermove', bouge); addEventListener('pointerup', lache); addEventListener('pointercancel', lache);
  function ferme(){ cancelAnimationFrame(raf); el.classList.remove('on'); removeEventListener('pointermove', bouge); removeEventListener('pointerup', lache); removeEventListener('pointercancel', lache); removeEventListener('resize', taille); if(ro) ro.disconnect(); }
  el.querySelector('#hX').onclick = () => { ferme(); o.onClose && o.onClose(); };
  addEventListener('resize', taille); plateau(); taille(); const ro = window.ResizeObserver ? new ResizeObserver(() => taille()) : null; if(ro) ro.observe(cv); consigne(o.mode === 'desseller' ? `Commence par ${NOM[pose[pose.length - 1]]}` : prochain()); raf = requestAnimationFrame(boucle);
  const ecran = ([x, y]) => { const r = cv.getBoundingClientRect(); return [r.left + x, r.top + y]; };
  return window.__harn = { pose, ferme, cibleEcran:id => ecran(cible(id)), gesteEcran:() => geste ? ecran(pt(geste.g[0], geste.g[1], geste.g[2])) : null, get fini(){ return fini; }, // pour les tests : poser un objet et faire ses gestes d'un coup
    test(id){ if(o.mode === 'desseller'){ pose.pop(); if(!pose.length){ fini = true; ferme(); o.onDone && o.onDone(); } return; } if(!o.verifie(pose, id)){ pose.push(id); geste = null; verifieFin(); } } };
}
