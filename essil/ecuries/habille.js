/* Les Écuries — ce qu'on dessine SUR la photo du cheval (22/12, demandé par Essil) :
   la coiffure (crinière : pompons de concours, natte continue, natte espagnole ; queue : natte, chignon),
   le nœud papillon (couleur au choix, pailleté ou non), la couverture (au pré, au box), le bonnet.
   dessine(ctx, P, A, o) : P = {x, y, w, h} (le cheval à l'écran), A = ses repères ({a:{criniere1, …}}),
   o = { crin (couleur des crins), coif:{criniere, queue}, noeud:'#hex', noeudP (paillettes), couv:'#hex', couvFin, bonnet:'#hex' }.
   Rien n'est dessiné si un repère manque. */
export const COIFFURES = { criniere:[['libre', 'Libre'], ['pompons', 'Pompons de concours'], ['natte', 'Natte continue'], ['espagnole', 'Natte espagnole']], queue:[['libre', 'Libre'], ['natte', 'Natte'], ['chignon', 'Chignon (cross)']] };

export function dessine(ctx, P, A, o = {}){
  if(!A || !A.a || !A.a.criniere1) return;
  const pt = (k, dx = 0, dy = 0) => { const q = A.a[k]; return q ? [P.x + (q[0] + dx) * P.w, P.y + (q[1] + dy) * P.h] : null; };
  const crin = o.crin || '#3a2a1e', fonce = assombrit(crin, .7), c1 = pt('criniere1', 0, -.012), c2 = pt('criniere2', 0, -.012), dos = pt('dos');
  // la ligne du dessus de l'encolure : de la nuque au garrot
  const nuque = [c1[0] + (c1[0] - c2[0]) * .45, c1[1] + (c1[1] - c2[1]) * .45], garrot = dos ? [c2[0] + (dos[0] - c2[0]) * .45, c2[1] + (dos[1] - c2[1]) * .12] : [c2[0] - (c1[0] - c2[0]) * .4, c2[1] + (c2[1] - c1[1]) * .4];
  const crete = u => { const L = [nuque, c1, c2, garrot]; const f = u * 3, i = Math.min(2, Math.floor(f)), r = f - i; return [L[i][0] + (L[i + 1][0] - L[i][0]) * r, L[i][1] + (L[i + 1][1] - L[i][1]) * r]; };
  const r0 = P.h * .022, coif = o.coif || {};
  // la couverture (sous la crinière)
  if(o.couv) couverture(ctx, P, pt, o.couv, o.couvFin);
  if(coif.criniere === 'pompons'){ for(let i = 0; i < 9; i++){ const [x, y] = crete(.12 + i * .1); boule(ctx, x, y + r0 * .5, r0 * 1.25, crin, fonce); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(x - r0 * 1.2, y + r0 * .45, r0 * 2.4, r0 * .3); } }
  else if(coif.criniere === 'natte'){ tresse(ctx, Array.from({ length:30 }, (_, i) => { const [x, y] = crete(.06 + i * .03); return [x, y + r0 * .2]; }), r0 * .75, crin, fonce); }
  else if(coif.criniere === 'espagnole'){ tresse(ctx, Array.from({ length:30 }, (_, i) => { const [x, y] = crete(.06 + i * .03); return [x - P.w * .01, y + P.h * (.035 + .02 * Math.sin(i / 4))]; }), r0 * .7, crin, fonce);
    for(let i = 0; i < 6; i++){ const [x, y] = crete(.15 + i * .14); fleur(ctx, x - P.w * .01, y + P.h * .045, r0 * .9); } }
  // la queue
  const q = pt('queue');
  if(q && coif.queue === 'natte') tresse(ctx, Array.from({ length:22 }, (_, i) => [q[0] - P.w * .004 * i / 22, q[1] + P.h * (.01 + i * .012)]), r0 * .8, crin, fonce);
  else if(q && coif.queue === 'chignon'){ boule(ctx, q[0] - P.w * .005, q[1] + P.h * .06, r0 * 2.2, crin, fonce); ruban(ctx, q[0] - P.w * .005, q[1] + P.h * .035, r0 * 1.4, o.noeud || '#d7263d'); }
  // le nœud papillon : sur la nuque (et sur la queue pour les concours)
  if(o.noeud){ const [x, y] = crete(.06); papillon(ctx, x, y - r0 * .3, r0 * 2.1, o.noeud, o.noeudP); if(q && coif.queue !== 'chignon') papillon(ctx, q[0] - P.w * .004, q[1] + P.h * .015, r0 * 1.7, o.noeud, o.noeudP); }
  // le bonnet (anti-mouches) : sur les oreilles
  if(o.bonnet){ const [x, y] = nuque; ctx.save(); ctx.fillStyle = o.bonnet; ctx.strokeStyle = assombrit(o.bonnet, .7); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x + P.w * .02, y - P.h * .01, P.w * .035, P.h * .03, -.4, 0, 7); ctx.fill(); ctx.stroke();
    [0, 1].forEach(k => { ctx.beginPath(); ctx.moveTo(x + P.w * (.005 + k * .02), y - P.h * .02); ctx.lineTo(x + P.w * (.0 + k * .022), y - P.h * .085); ctx.lineTo(x + P.w * (.025 + k * .02), y - P.h * .025); ctx.closePath(); ctx.fill(); ctx.stroke(); });
    ctx.restore(); }
}
function assombrit(hex, k){ const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; return `rgb(${r * k | 0},${g * k | 0},${b * k | 0})`; }
function boule(ctx, x, y, r, c, f){ const g = ctx.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r); g.addColorStop(0, c); g.addColorStop(1, f); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, r * .6, -2.4, -1); ctx.stroke(); }
function tresse(ctx, L, r, c, f){ L.forEach(([x, y], i) => { ctx.save(); ctx.translate(x, y); ctx.rotate(i % 2 ? .6 : -.6); const g = ctx.createLinearGradient(-r, 0, r, 0); g.addColorStop(0, f); g.addColorStop(.5, c); g.addColorStop(1, f); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, r, r * .55, 0, 0, 7); ctx.fill(); ctx.restore(); }); }
function fleur(ctx, x, y, r){ ctx.fillStyle = '#ffffff'; for(let k = 0; k < 5; k++){ const a = k * 1.2566; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55, r * .45, 0, 7); ctx.fill(); } ctx.fillStyle = '#ffc928'; ctx.beginPath(); ctx.arc(x, y, r * .3, 0, 7); ctx.fill(); }
function ruban(ctx, x, y, r, c){ ctx.fillStyle = c; ctx.fillRect(x - r, y - r * .3, r * 2, r * .6); }
function papillon(ctx, x, y, r, c, paillettes){ ctx.save(); ctx.translate(x, y); ctx.fillStyle = c; ctx.strokeStyle = assombrit(c.length === 7 ? c : '#d7263d', .65); ctx.lineWidth = 1.5;
  [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * r * .9, -r * .9, s * r * 1.1, -r * .15); ctx.quadraticCurveTo(s * r * 1.15, r * .55, 0, 0); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * r * .15, r * .1); ctx.lineTo(s * r * .45, r * 1.1); ctx.lineTo(s * r * .2, r * .95); ctx.closePath(); ctx.fill(); });
  ctx.beginPath(); ctx.arc(0, 0, r * .25, 0, 7); ctx.fill(); ctx.stroke();
  if(paillettes){ for(let i = 0; i < 14; i++){ const a = i * 2.4, d = r * (.2 + (i % 5) * .18); ctx.fillStyle = i % 2 ? '#fff' : '#fff6b0'; ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d * .6 - r * .1, 1.6, 0, 7); ctx.fill(); } }
  ctx.restore(); }
function couverture(ctx, P, pt, col, fin){
  const Q = [pt('criniere2', -.02, .07), pt('dos', 0, -.035), pt('croupe', .01, -.03), pt('croupe', -.07, .06), pt('cuisse', .03, .09), pt('flanc', 0, .12), pt('epaule', .02, .1), pt('epaule', .07, -.02), pt('encolure', .0, .05)];
  if(Q.some(q => !q)) return;
  const lisse = () => { ctx.beginPath(); const n = Q.length; for(let i = 0; i < n; i++){ const p0 = Q[(i - 1 + n) % n], p1 = Q[i], p2 = Q[(i + 1) % n], p3 = Q[(i + 2) % n]; if(i === 0) ctx.moveTo(p1[0], p1[1]);
    ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]); } ctx.closePath(); };
  ctx.save(); lisse(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3; const top = pt('dos')[1] - P.h * .05, bas = pt('flanc', 0, .12)[1];
  const gr = ctx.createLinearGradient(0, top, 0, bas); gr.addColorStop(0, col); gr.addColorStop(1, assombrit(col, .6)); ctx.fillStyle = gr; ctx.fill(); ctx.restore();
  ctx.save(); lisse(); ctx.clip(); ctx.strokeStyle = fin === 'd' ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.1)'; ctx.lineWidth = fin === 'd' ? 3 : 1.4; const pas = P.w * (fin === 'd' ? .016 : .028);
  for(let x = -P.h; x < P.w + P.h; x += pas){ ctx.beginPath(); ctx.moveTo(P.x + x, P.y); ctx.lineTo(P.x + x + P.h, P.y + P.h); ctx.stroke(); if(fin !== 'd'){ ctx.beginPath(); ctx.moveTo(P.x + x + P.h, P.y); ctx.lineTo(P.x + x, P.y + P.h); ctx.stroke(); } }
  if(fin === 'p') for(let i = 0; i < 160; i++){ ctx.fillStyle = i % 3 ? 'rgba(255,255,255,.9)' : 'rgba(255,240,160,.9)'; ctx.beginPath(); ctx.arc(P.x + ((i * 97) % 100) / 100 * P.w, P.y + ((i * 61) % 100) / 100 * P.h, 1.3, 0, 7); ctx.fill(); }
  ctx.restore(); ctx.save(); lisse(); ctx.strokeStyle = '#f4f1ea'; ctx.lineWidth = Math.max(2, P.h * .008); ctx.stroke(); ctx.restore(); }
