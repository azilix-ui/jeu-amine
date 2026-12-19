/* =====================================================================
   LA CUISINE EN KIT (19/12, demande des enfants) : on monte sa cuisine pièce par pièce, comme un vrai kit,
   puis on l'installe dans la pièce (un seul meuble « kit », qu'on peut déplacer, agrandir et remodifier).
   5 étapes : 1. les caissons (et la colonne du frigo) · 2. les façades (portes, tiroirs, four, lave-vaisselle, évier, plaque, étagère)
   · 3. le plan de travail · 4. les meubles du haut (et la hotte) · 5. la finition (couleur, poignées, crédence).
   Tout est dessiné ici (canvas), en centimètres : un module = 60 cm, la cuisine fait 245 cm de haut.
   La description est gardée dans le meuble : S.deco[uid].kit = { bas:[8], haut:[8], plan, coul, poig, cred }.
   window.KIT = { image(desc), taille(desc), plan(desc), ouvre(desc, fini) } ; utilisé par ma-houma.html (decoDef, catalogue, tapDeco).
   ===================================================================== */
(function(){
const N = 8, MOD = 60, HT = 245;   // 8 places de 60 cm, hauteur totale dessinée
const PLINTHE = 10, PLAN = 88, EP = 4, DESSUS = 7, CRED = 150, HAUT_B = 150, HAUT_H = 70, FRIGO = 205;
const COUL = { blanc:['#f4f2ec', 'Blanc'], bleu:['#2f6fae', 'Bleu Sidi Bou Saïd'], sauge:['#8fae8b', 'Vert sauge'], bois:['#b07a46', 'Bois'], jaune:['#efc44f', 'Jaune soleil'], rose:['#e7a6b8', 'Rose'], noir:['#34363b', 'Noir'] };
const PLANS = { bois:['Bois de chêne', '#c08a52'], marbre:['Marbre blanc', '#eeeeea'], granit:['Granit noir', '#2b2b2e'], beton:['Béton', '#a7a7a2'] };
const POIG = { barre:'Barres en inox', bouton:'Boutons ronds', or:'Boutons dorés', aucune:'Sans poignée' };
const CREDS = { zellige:'Zellige bleu', metro:'Carreaux blancs', bois:'Lambris bois', aucune:'Sans crédence' };
const FACADES = [['portes', '🚪', 'Deux portes'], ['tiroirs', '🗄️', 'Trois tiroirs'], ['four', '🔥', 'Le four'], ['lv', '🍽️', 'Le lave-vaisselle'], ['evier', '🚰', 'L’évier'], ['plaque', '🍳', 'La plaque de cuisson'], ['ouvert', '🫙', 'Une étagère ouverte']];
const HAUTS = [['portes', '🚪', 'Deux portes'], ['vitre', '🪟', 'Portes vitrées'], ['etagere', '🫙', 'Étagère ouverte'], ['hotte', '💨', 'La hotte']];
const neuf = () => ({ bas:Array(N).fill(null), haut:Array(N).fill(null), plan:null, coul:'blanc', poig:'barre', cred:'zellige' });
const copie = d => JSON.parse(JSON.stringify(d || neuf()));

/* ---------- le dessin (x en cm depuis la gauche, y en cm depuis le sol) ---------- */
function rr(x, a, b, w, h, r){ x.beginPath(); if(x.roundRect) x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); }
function teinte(hex, f){ const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255;
  const m = v => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)))); return `rgb(${m(r)},${m(g)},${m(b)})`; }
function dessine(desc, o = {}){
  const d = desc || neuf(), k = o.k || 2.4, ghost = !!o.atelier;
  const L = bornes(d, ghost), W = (L[1] - L[0] + 1) * MOD + 4;
  const cv = o.canvas || document.createElement('canvas'); cv.width = Math.round(W * k); cv.height = Math.round(HT * k);
  const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height);
  const X = cm => (cm + 2) * k, Y = cm => (HT - cm) * k, S = cm => cm * k;
  const c0 = COUL[d.coul] ? COUL[d.coul][0] : COUL.blanc[0];
  let graine = 7; const hasard = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
  const bois = (a, b, w, h, base, sens = 'v') => {   // un panneau en bois avec ses veines
    const g = x.createLinearGradient(a, b, sens === 'v' ? a + w : a, sens === 'v' ? b : b + h); g.addColorStop(0, teinte(base, .08)); g.addColorStop(.5, base); g.addColorStop(1, teinte(base, -.12));
    x.fillStyle = g; x.fillRect(a, b, w, h); x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.strokeStyle = teinte(base, -.22); x.globalAlpha = .35; x.lineWidth = Math.max(.6, k * .25);
    for(let i = 0; i < 9; i++){ const p = hasard(); x.beginPath(); if(sens === 'v'){ const xx = a + p * w; x.moveTo(xx, b); x.bezierCurveTo(xx + S(2), b + h * .3, xx - S(2), b + h * .7, xx + S(1), b + h); } else { const yy = b + p * h; x.moveTo(a, yy); x.bezierCurveTo(a + w * .3, yy + S(1), a + w * .7, yy - S(1), a + w, yy); } x.stroke(); }
    x.restore(); };
  const peint = (a, b, w, h, col, r = 1.2) => {   // une façade peinte (ou en bois)
    rr(x, a, b, w, h, S(r)); x.save(); x.clip();
    if(d.coul === 'bois') bois(a, b, w, h, COUL.bois[0], 'v');
    else { const g = x.createLinearGradient(a, b, a, b + h); g.addColorStop(0, teinte(col, .1)); g.addColorStop(1, teinte(col, -.08)); x.fillStyle = g; x.fillRect(a, b, w, h); }
    x.restore(); rr(x, a, b, w, h, S(r)); x.lineWidth = Math.max(1, S(.35)); x.strokeStyle = teinte(col, -.3); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.moveTo(a + S(1), b + S(.8)); x.lineTo(a + w - S(1), b + S(.8)); x.stroke(); };
  const poignee = (cx, cy, vert, long = 14) => {
    if(d.poig === 'aucune') return;
    if(d.poig === 'barre'){ const g = x.createLinearGradient(cx - S(1), cy - S(1), cx + S(1), cy + S(1)); g.addColorStop(0, '#f4f6f8'); g.addColorStop(.5, '#9aa1aa'); g.addColorStop(1, '#5d636b');
      x.fillStyle = g; if(vert) rr(x, cx - S(.8), cy - S(long / 2), S(1.6), S(long), S(.8)); else rr(x, cx - S(long / 2), cy - S(.8), S(long), S(1.6), S(.8)); x.fill(); return; }
    const g = x.createRadialGradient(cx - S(.5), cy - S(.5), S(.2), cx, cy, S(1.8)); if(d.poig === 'or'){ g.addColorStop(0, '#fff1b0'); g.addColorStop(.6, '#d4a72c'); g.addColorStop(1, '#8a6410'); } else { g.addColorStop(0, '#ffffff'); g.addColorStop(.6, '#b9bec5'); g.addColorStop(1, '#6c727a'); }
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, S(1.8), 0, Math.PI * 2); x.fill(); };
  const portes = (a, b, w, h, haut) => { const g = S(.4); peint(a, b, w / 2 - g / 2, h, c0); peint(a + w / 2 + g / 2, b, w / 2 - g / 2, h, c0);
    poignee(a + w / 2 - S(4), haut ? b + h - S(10) : b + S(10), true); poignee(a + w / 2 + S(4), haut ? b + h - S(10) : b + S(10), true); };
  const caissonNu = (a, b, w, h) => {   // un caisson sans façade : on voit dedans
    x.fillStyle = '#e8dfcf'; x.fillRect(a, b, w, h); const m = S(1.8), g = x.createLinearGradient(a, b, a, b + h); g.addColorStop(0, '#9c8f79'); g.addColorStop(1, '#c4b7a0');
    x.fillStyle = g; x.fillRect(a + m, b + m, w - 2 * m, h - 2 * m); x.fillStyle = '#e8dfcf'; x.fillRect(a + m, b + h * .5, w - 2 * m, S(1.6));
    x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(a + m, b + h * .5 + S(1.6), w - 2 * m, S(3)); x.strokeStyle = '#b8a98f'; x.lineWidth = 1; x.strokeRect(a, b, w, h); };
  const etagere = (a, b, w, h, pots) => { x.fillStyle = teinte(c0, -.45); x.fillRect(a, b, w, h); x.fillStyle = teinte(c0, -.25); x.fillRect(a + S(1.5), b + S(1.5), w - S(3), h - S(3));
    for(const f of [.5, 1]){ const yy = b + h * f - S(f === 1 ? 1.5 : 0); x.fillStyle = teinte(c0, .05); x.fillRect(a + S(1.5), yy - S(1.4), w - S(3), S(1.4));
      if(pots){ let px = a + S(5); const cols = ['#e3262f', '#ffd21f', '#18a84a', '#1f5fd6', '#ff7a1a', '#f4f2ec']; while(px < a + w - S(10)){ const ph = S(6 + hasard() * 8), pw = S(5 + hasard() * 4); x.fillStyle = cols[Math.floor(hasard() * cols.length)]; rr(x, px, yy - S(1.4) - ph, pw, ph, S(1.2)); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(px + S(1), yy - S(1.4) - ph + S(1), S(1), ph - S(2)); px += pw + S(2 + hasard() * 3); } } } };
  const acier = (a, b, w, h) => { const g = x.createLinearGradient(a, b, a + w, b); g.addColorStop(0, '#d7dade'); g.addColorStop(.45, '#f3f4f6'); g.addColorStop(1, '#aeb3ba'); x.fillStyle = g; rr(x, a, b, w, h, S(1)); x.fill(); x.strokeStyle = '#8d939b'; x.lineWidth = 1; x.stroke(); };

  // l'ombre au sol
  { const g = x.createLinearGradient(0, Y(2), 0, Y(-2)); g.addColorStop(0, 'rgba(0,0,0,.0)'); g.addColorStop(1, 'rgba(0,0,0,.25)'); }
  const occupe = i => d.bas[i] || (d.haut[i] && true);
  // la crédence (derrière, entre le plan et les meubles du haut)
  if(d.cred && d.cred !== 'aucune' && d.plan){
    for(let i = L[0]; i <= L[1]; i++){ if(!d.bas[i] || d.bas[i].f === 'frigo') continue; const a = X((i - L[0]) * MOD), b = Y(CRED), w = S(MOD), h = S(CRED - PLAN - EP);
      x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip();
      if(d.cred === 'zellige'){ const t = S(10); for(let yy = b; yy < b + h; yy += t) for(let xx = a; xx < a + w; xx += t){ x.fillStyle = ((xx - a) / t + (yy - b) / t) % 2 < 1 ? '#1f5fd6' : '#f4f2ec'; x.fillRect(xx, yy, t, t); x.fillStyle = '#ffd21f'; x.beginPath(); x.arc(xx + t / 2, yy + t / 2, t * .16, 0, 7); x.fill(); x.strokeStyle = 'rgba(0,0,0,.15)'; x.strokeRect(xx, yy, t, t); } }
      else if(d.cred === 'metro'){ x.fillStyle = '#f7f7f5'; x.fillRect(a, b, w, h); x.strokeStyle = '#cfd2d4'; x.lineWidth = Math.max(1, S(.3)); const th = S(7.5), tw = S(15); for(let r = 0, yy = b; yy < b + h; yy += th, r++){ x.beginPath(); x.moveTo(a, yy); x.lineTo(a + w, yy); x.stroke(); for(let xx = a - (r % 2) * tw / 2; xx < a + w; xx += tw){ x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx, yy + th); x.stroke(); } } }
      else bois(a, b, w, h, '#c99d6b', 'h');
      x.restore(); }
  }
  // les places vides (dans l'atelier seulement)
  if(ghost) for(let i = L[0]; i <= L[1]; i++){ const a = X((i - L[0]) * MOD);
    x.setLineDash([S(2), S(2)]); x.strokeStyle = 'rgba(20,37,61,.35)'; x.lineWidth = Math.max(1, S(.4));
    if(!d.bas[i]) x.strokeRect(a + S(1), Y(PLAN), S(MOD - 2), S(PLAN - PLINTHE));
    if(!d.haut[i] && !(d.bas[i] && d.bas[i].f === 'frigo')) x.strokeRect(a + S(1), Y(HAUT_B + HAUT_H), S(MOD - 2), S(HAUT_H));
    x.setLineDash([]); }
  // les meubles du bas
  for(let i = L[0]; i <= L[1]; i++){ const m = d.bas[i]; if(!m) continue; const a = X((i - L[0]) * MOD), w = S(MOD);
    if(m.f === 'frigo'){ acier(a + S(.5), Y(FRIGO), w - S(1), S(FRIGO)); x.strokeStyle = '#7d838b'; x.beginPath(); x.moveTo(a + S(1), Y(70)); x.lineTo(a + w - S(1), Y(70)); x.stroke();
      const hg = x.createLinearGradient(a + w - S(7), 0, a + w - S(5), 0); hg.addColorStop(0, '#6f757d'); hg.addColorStop(1, '#e9ebee'); x.fillStyle = hg; rr(x, a + w - S(7), Y(190), S(2), S(70), S(1)); x.fill(); rr(x, a + w - S(7), Y(62), S(2), S(30), S(1)); x.fill();
      x.fillStyle = '#3a3f46'; rr(x, a + S(8), Y(150), S(12), S(18), S(1.5)); x.fill(); x.fillStyle = '#7fd3ff'; x.fillRect(a + S(10), Y(147), S(8), S(2)); continue; }
    // plinthe
    x.fillStyle = '#3d3f44'; x.fillRect(a, Y(PLINTHE), w, S(PLINTHE)); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(a, Y(PLINTHE), w, S(1.2));
    const b = Y(PLAN), h = S(PLAN - PLINTHE);
    if(!m.f) caissonNu(a, b, w, h);
    else if(m.f === 'portes' || m.f === 'evier') portes(a + S(.3), b + S(.3), w - S(.6), h - S(.6), false);
    else if(m.f === 'tiroirs' || m.f === 'plaque'){ const hs = [.28, .34, .38]; let yy = b + S(.3); for(const f of hs){ const hh = (h - S(1.2)) * f; peint(a + S(.3), yy, w - S(.6), hh, c0); poignee(a + w / 2, yy + S(5), false, 18); yy += hh + S(.3); } }
    else if(m.f === 'four'){ peint(a + S(.3), b + S(.3), w - S(.6), S(14), c0); poignee(a + w / 2, b + S(5), false, 18);
      const ob = b + S(15), oh = h - S(15.6); acier(a + S(.6), ob, w - S(1.2), oh); x.fillStyle = '#23272d'; x.fillRect(a + S(.6), ob, w - S(1.2), S(8));
      x.fillStyle = '#5ee08a'; x.font = `700 ${S(4.5)}px monospace`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('12:00', a + w / 2, ob + S(4));
      const g = x.createLinearGradient(0, ob + S(12), 0, ob + oh - S(4)); g.addColorStop(0, '#1b1d21'); g.addColorStop(.5, o.allume ? '#8a3c12' : '#30343b'); g.addColorStop(1, '#121417');
      x.fillStyle = g; rr(x, a + S(5), ob + S(14), w - S(10), oh - S(19), S(3)); x.fill(); x.fillStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.moveTo(a + S(7), ob + S(16)); x.lineTo(a + S(20), ob + S(16)); x.lineTo(a + S(10), ob + oh - S(7)); x.lineTo(a + S(7), ob + oh - S(7)); x.fill();
      const hg = x.createLinearGradient(0, ob + S(9.5), 0, ob + S(12.5)); hg.addColorStop(0, '#f3f4f6'); hg.addColorStop(1, '#757b83'); x.fillStyle = hg; rr(x, a + S(6), ob + S(9.5), w - S(12), S(2.4), S(1.2)); x.fill(); }
    else if(m.f === 'lv'){ peint(a + S(.3), b + S(.3), w - S(.6), h - S(.6), c0); x.fillStyle = '#2a2d33'; x.fillRect(a + S(.3), b + S(.3), w - S(.6), S(6)); ['#5ee08a', '#7fd3ff', '#ffd21f'].forEach((c, j) => { x.fillStyle = c; x.beginPath(); x.arc(a + w - S(8 + j * 5), b + S(3.3), S(1), 0, 7); x.fill(); }); poignee(a + w / 2, b + S(10), false, 30); }
    else if(m.f === 'ouvert') etagere(a + S(.3), b + S(.3), w - S(.6), h - S(.6), true);
  }
  // le plan de travail (le chant devant + le dessus vu un peu d'en haut)
  if(d.plan){
    const P = PLANS[d.plan][1]; let i = L[0];
    while(i <= L[1]){ if(!d.bas[i] || d.bas[i].f === 'frigo'){ i++; continue; } let j = i; while(j + 1 <= L[1] && d.bas[j + 1] && d.bas[j + 1].f !== 'frigo') j++;
      const a = X((i - L[0]) * MOD) - S(1), w = S((j - i + 1) * MOD) + S(2);
      const dessus = (yy, hh) => { if(d.plan === 'bois') bois(a, yy, w, hh, P, 'h'); else { const g = x.createLinearGradient(0, yy, 0, yy + hh); g.addColorStop(0, teinte(P, -.05)); g.addColorStop(1, teinte(P, .08)); x.fillStyle = g; x.fillRect(a, yy, w, hh);
        x.save(); x.beginPath(); x.rect(a, yy, w, hh); x.clip(); if(d.plan === 'marbre'){ x.strokeStyle = 'rgba(120,120,130,.35)'; x.lineWidth = Math.max(.6, S(.25)); for(let v = 0; v < 6; v++){ const xx = a + hasard() * w; x.beginPath(); x.moveTo(xx, yy); x.bezierCurveTo(xx + S(8), yy + hh * .4, xx - S(6), yy + hh * .6, xx + S(12), yy + hh); x.stroke(); } }
        else { for(let v = 0; v < w * hh / (S(1) * S(1)) / 6; v++){ x.fillStyle = d.plan === 'granit' ? (hasard() < .5 ? 'rgba(255,255,255,.25)' : 'rgba(150,150,160,.3)') : 'rgba(0,0,0,.08)'; x.fillRect(a + hasard() * w, yy + hasard() * hh, S(.4), S(.4)); } } x.restore(); } };
      dessus(Y(PLAN + EP + DESSUS), S(DESSUS)); dessus(Y(PLAN + EP), S(EP)); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(a, Y(PLAN + EP), w, S(.5));
      const og = x.createLinearGradient(0, Y(PLAN), 0, Y(PLAN - 6)); og.addColorStop(0, 'rgba(0,0,0,.28)'); og.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = og; x.fillRect(a + S(1), Y(PLAN), w - S(2), S(6));
      i = j + 1; }
    // l'évier et la plaque, posés sur le dessus
    for(let i2 = L[0]; i2 <= L[1]; i2++){ const m = d.bas[i2]; if(!m) continue; const a = X((i2 - L[0]) * MOD);
      if(m.f === 'evier'){ const cx = a + S(30), cy = Y(PLAN + EP + DESSUS / 2); const g = x.createLinearGradient(0, cy - S(3), 0, cy + S(3)); g.addColorStop(0, '#8b9199'); g.addColorStop(1, '#e8eaed');
        x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, S(20), S(2.8), 0, 0, 7); x.fill(); x.strokeStyle = '#d9dce0'; x.lineWidth = S(.8); x.stroke();
        x.strokeStyle = '#c8ccd1'; x.lineWidth = S(2); x.lineCap = 'round'; x.beginPath(); x.moveTo(cx + S(10), cy - S(1)); x.lineTo(cx + S(10), cy - S(26)); x.quadraticCurveTo(cx + S(10), cy - S(34), cx + S(2), cy - S(33)); x.lineTo(cx - S(2), cy - S(28)); x.stroke();
        x.strokeStyle = '#f5f6f7'; x.lineWidth = S(.6); x.beginPath(); x.moveTo(cx + S(9.5), cy - S(3)); x.lineTo(cx + S(9.5), cy - S(25)); x.stroke(); x.lineCap = 'butt'; }
      if(m.f === 'plaque'){ const yy = Y(PLAN + EP + DESSUS - .8), hh = S(DESSUS - 1.6); x.fillStyle = '#16181b'; rr(x, a + S(5), yy, S(50), hh, S(1)); x.fill();
        [[17, 2.6], [43, 2.6], [22, 5], [38, 5]].forEach(([u, v]) => { x.strokeStyle = o.allume ? '#ff5a2a' : '#4b4f56'; x.lineWidth = S(.5); x.beginPath(); x.ellipse(a + S(u), yy + S(v) * hh / S(7), S(6), S(1.1), 0, 0, 7); x.stroke(); });
        x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(a + S(8), yy + S(.5), S(14), S(.6)); }
    }
  }
  // les meubles du haut
  for(let i = L[0]; i <= L[1]; i++){ const m = d.haut[i]; if(!m) continue; const a = X((i - L[0]) * MOD), w = S(MOD);
    if(m.f === 'hotte'){ acier(a + S(4), Y(HAUT_B + 22), w - S(8), S(22)); x.fillStyle = '#2a2d33'; x.fillRect(a + S(5), Y(HAUT_B + 2), w - S(10), S(2));
      acier(a + S(20), Y(HT - 2), S(20), S(HT - 2 - HAUT_B - 22)); if(o.allume){ x.fillStyle = 'rgba(255,240,180,.5)'; x.fillRect(a + S(8), Y(HAUT_B), w - S(16), S(1.2)); } continue; }
    const b = Y(HAUT_B + HAUT_H), h = S(HAUT_H);
    if(m.f === 'etagere') etagere(a + S(.3), b, w - S(.6), h, true);
    else if(m.f === 'vitre'){ const g2 = S(.4); for(const s of [0, 1]){ const aa = a + s * (w / 2 + g2 / 2), ww = w / 2 - g2 / 2; peint(aa, b, ww, h, c0); x.fillStyle = 'rgba(170,205,230,.55)'; rr(x, aa + S(4), b + S(4), ww - S(8), h - S(8), S(1)); x.fill();
        x.fillStyle = '#f4f2ec'; for(const yy of [.4, .82]){ x.fillRect(aa + S(4), b + h * yy, ww - S(8), S(.8)); for(let p = 0; p < 2; p++){ x.beginPath(); x.ellipse(aa + S(9 + p * 9), b + h * yy - S(5), S(3.5), S(5), 0, 0, 7); x.fill(); x.strokeStyle = '#1f5fd6'; x.lineWidth = S(.6); x.stroke(); } }
        x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.moveTo(aa + S(6), b + S(5)); x.lineTo(aa + S(12), b + S(5)); x.lineTo(aa + S(6), b + S(25)); x.fill(); poignee(s ? aa + S(4) : aa + ww - S(4), b + h - S(10), true); } }
    else portes(a + S(.3), b, w - S(.6), h, true);
    x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(a, Y(HAUT_B), w, S(.8));
    if(d.plan){ const g = x.createLinearGradient(0, Y(HAUT_B), 0, Y(HAUT_B - 10)); g.addColorStop(0, 'rgba(255,244,200,.45)'); g.addColorStop(1, 'rgba(255,244,200,0)'); x.fillStyle = g; x.fillRect(a + S(2), Y(HAUT_B), w - S(4), S(10)); }
  }
  return cv;
}
// la partie utile (de la 1re à la dernière place occupée) ; dans l'atelier, toutes les places
function bornes(d, tout){ if(tout) return [0, N - 1]; let a = N, b = -1; for(let i = 0; i < N; i++) if(d.bas[i] || d.haut[i]){ a = Math.min(a, i); b = Math.max(b, i); } return b < 0 ? [0, 0] : [a, b]; }
function haut(d){ let h = PLAN + EP + DESSUS; for(let i = 0; i < N; i++){ if(d.haut[i]) h = d.haut[i].f === 'hotte' ? HT : Math.max(h, HAUT_B + HAUT_H); if(d.bas[i] && d.bas[i].f === 'frigo') h = Math.max(h, FRIGO); } return h; }
const cache = new Map();
function image(desc){ const key = JSON.stringify(desc); if(cache.has(key)) return cache.get(key);
  const cv = dessine(desc, { k:2.2 }), h = haut(desc), coupe = document.createElement('canvas'); coupe.width = cv.width; coupe.height = Math.round(h * 2.2 + 2);
  coupe.getContext('2d').drawImage(cv, 0, cv.height - coupe.height, cv.width, coupe.height, 0, 0, cv.width, coupe.height);
  const url = coupe.toDataURL('image/png'); cache.set(key, url); if(cache.size > 30) cache.delete(cache.keys().next().value); return url; }
function taille(desc){ const L = bornes(desc); return { l:(L[1] - L[0] + 1) * MOD + 4, h:haut(desc) + 1 }; }
// où poser les objets : le dessus du plan de travail (fractions de la largeur, hauteur depuis le haut de l'image)
function plan(desc){ if(!desc.plan) return null; const t = taille(desc); return [.02, .98, 1 - (PLAN + EP + DESSUS * .6) / t.h]; }

/* ---------- l'atelier ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
#kitA{position:fixed;inset:0;z-index:72;background:linear-gradient(#f6efe2,#e9dcc5);display:none;flex-direction:column;padding:max(8px,env(safe-area-inset-top)) 10px max(8px,env(safe-area-inset-bottom));gap:8px;color:#14253d;font-family:inherit}
#kitA.on{display:flex}
#kitA .kh{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
#kitA h2{margin:0;font-size:22px;flex:1;min-width:200px}
#kitA .et{display:flex;gap:6px;flex-wrap:wrap}
#kitA .et button,#kitA .kb button,#kitA .kx{min-height:50px;min-width:50px;border-radius:16px;border:0;background:#fff;box-shadow:0 3px 0 #c9b99c;font-weight:800;font-size:16px;padding:0 12px;color:#14253d;cursor:pointer}
#kitA .et button.on{background:#14253d;color:#fff;box-shadow:0 3px 0 #000}
#kitA .et button.ok::after{content:' ✔';color:#18a84a}
#kitA .msg{font-weight:800;font-size:18px;background:#fff8;border-radius:14px;padding:6px 12px}
#kitA .scene{flex:1;min-height:0;display:flex;align-items:flex-end;justify-content:center;background:linear-gradient(#fbf7ef 0 82%,#d9c4a3 82%);border-radius:20px;box-shadow:inset 0 0 0 3px #e2d3b8;position:relative;overflow:hidden}
#kitA canvas.vue{max-width:100%;max-height:100%;touch-action:none;cursor:pointer}
#kitA .kb{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 8px;scrollbar-width:thin}
#kitA .kb button{display:grid;justify-items:center;gap:2px;min-width:96px;padding:6px 8px;font-size:14px;line-height:1.1;flex:none}
#kitA .kb button i{font-style:normal;font-size:30px;line-height:1}
#kitA .kb button.on{background:#ffd21f;box-shadow:0 3px 0 #b8940f}
#kitA .kb .sw{width:56px;min-width:56px;height:56px;border-radius:50%;border:4px solid #fff;box-shadow:0 0 0 2px #c9b99c}
#kitA .kb .sw.on{box-shadow:0 0 0 4px #14253d}
#kitA .kb h4{margin:0 4px;align-self:center;font-size:15px;flex:none}
#kitA .bas{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
#kitA .go{background:#18a84a!important;color:#fff!important;box-shadow:0 3px 0 #0e6b2e!important}
</style>`);
document.body.insertAdjacentHTML('beforeend', `<div id="kitA" role="dialog" aria-label="L'atelier de la cuisine en kit"><div class="kh"><h2>🧰 L’atelier de la cuisine en kit</h2><div class="et" id="kitEt"></div><button class="kx" id="kitX" aria-label="Fermer sans installer">✕</button></div>
  <div class="msg" id="kitM" aria-live="polite"></div><div class="scene" id="kitS"><canvas class="vue" id="kitC"></canvas></div><div class="kb" id="kitB"></div>
  <div class="bas"><button class="kx" id="kitPrec">◀ Étape d’avant</button><button class="kx" id="kitSuiv">Étape suivante ▶</button><button class="kx go" id="kitOk">✅ Installer dans la pièce</button></div></div>`);
const $ = id => document.getElementById(id);
const dire = t => { try{ if(typeof say === 'function') say(t); }catch(e){} };
const clic = () => { try{ if(window.sfx) sfx.tap(); }catch(e){} };
const ETAPES = [
  { t:'1. Les caissons', x:'Choisis un caisson, puis touche une place en bas pour le poser. La colonne du frigo prend toute la hauteur.' },
  { t:'2. Les façades', x:'Choisis une façade, puis touche un caisson pour la clipser : portes, tiroirs, four, lave-vaisselle, évier ou plaque.' },
  { t:'3. Le plan de travail', x:'Choisis le plan de travail : il se pose sur tous les caissons du bas.' },
  { t:'4. Les meubles du haut', x:'Choisis un meuble, puis touche une place en haut. La hotte va bien au-dessus de la plaque !' },
  { t:'5. La finition', x:'Choisis la couleur des façades, les poignées et la crédence (le mur entre le plan et les meubles du haut).' } ];
let D = null, et = 0, choix = null, fin = null;
function ouvre(desc, cb){ D = copie(desc); fin = cb; et = D.bas.some(Boolean) ? 4 : 0; choix = null; $('kitA').classList.add('on'); montre(); dire('L’atelier de la cuisine en kit ! ' + ETAPES[et].x); }
function ferme(){ $('kitA').classList.remove('on'); D = null; }
function faite(i){ if(i === 0) return D.bas.some(Boolean); if(i === 1) return D.bas.some(m => m && m.f) && D.bas.every(m => !m || m.f); if(i === 2) return !!D.plan || !D.bas.some(m => m && m.f !== 'frigo'); if(i === 3) return D.haut.some(Boolean); return true; }
function montre(){
  $('kitEt').innerHTML = ETAPES.map((E, i) => `<button data-e="${i}" class="${i === et ? 'on' : ''}${faite(i) && i !== et ? ' ok' : ''}">${E.t}</button>`).join('');
  $('kitM').textContent = ETAPES[et].x;
  const b = $('kitB'); let h = '';
  const btn = (k, i, n, on) => `<button data-c="${k}" class="${on ? 'on' : ''}"><i>${i}</i>${n}</button>`;
  if(et === 0) h = btn('caisson', '📦', 'Un caisson (60 cm)', choix === 'caisson') + btn('frigo', '🧊', 'La colonne du frigo', choix === 'frigo') + btn('enleve', '🗑️', 'Enlever', choix === 'enleve');
  if(et === 1) h = FACADES.map(([k, i, n]) => btn(k, i, n, choix === k)).join('') + btn('enleveF', '🪛', 'Déclipser', choix === 'enleveF');
  if(et === 2) h = Object.entries(PLANS).map(([k, [n]]) => btn('plan:' + k, k === 'bois' ? '🪵' : k === 'marbre' ? '🤍' : k === 'granit' ? '🖤' : '🩶', n, D.plan === k)).join('');
  if(et === 3) h = HAUTS.map(([k, i, n]) => btn('h:' + k, i, n, choix === 'h:' + k)).join('') + btn('enleveH', '🗑️', 'Enlever', choix === 'enleveH');
  if(et === 4) h = '<h4>Couleur</h4>' + Object.entries(COUL).map(([k, [c, n]]) => `<button class="sw${D.coul === k ? ' on' : ''}" data-c="coul:${k}" aria-label="${n}" title="${n}" style="background:${k === 'bois' ? 'linear-gradient(90deg,#c89463,#9b6533,#c89463)' : c}"></button>`).join('')
    + '<h4>Poignées</h4>' + Object.entries(POIG).map(([k, n]) => btn('poig:' + k, k === 'barre' ? '➖' : k === 'bouton' ? '⚪' : k === 'or' ? '🟡' : '🚫', n, D.poig === k)).join('')
    + '<h4>Crédence</h4>' + Object.entries(CREDS).map(([k, n]) => btn('cred:' + k, k === 'zellige' ? '🔷' : k === 'metro' ? '⬜' : k === 'bois' ? '🪵' : '🚫', n, D.cred === k)).join('');
  b.innerHTML = h;
  $('kitPrec').style.visibility = et ? 'visible' : 'hidden'; $('kitSuiv').style.display = et < 4 ? '' : 'none';
  dessine(D, { k:2.4, atelier:true, canvas:$('kitC') });
}
$('kitEt').onclick = e => { const b = e.target.closest('[data-e]'); if(!b) return; clic(); et = +b.dataset.e; choix = null; montre(); dire(ETAPES[et].x); };
$('kitPrec').onclick = () => { clic(); et = Math.max(0, et - 1); choix = null; montre(); dire(ETAPES[et].x); };
$('kitSuiv').onclick = () => { clic(); if(!faite(et) && et < 3){ const t = et === 0 ? 'Pose au moins un caisson.' : et === 1 ? 'Il reste des caissons sans façade : clipse une façade sur chacun !' : 'Choisis un plan de travail.'; $('kitM').textContent = '👉 ' + t; dire(t); return; } et = Math.min(4, et + 1); choix = null; montre(); dire(ETAPES[et].x); };
$('kitX').onclick = () => { clic(); ferme(); };
$('kitOk').onclick = () => {
  if(!D.bas.some(Boolean) && !D.haut.some(Boolean)){ dire('Pose d’abord un caisson !'); $('kitM').textContent = '👉 Pose d’abord un caisson !'; et = 0; montre(); return; }
  if(!D.bas.every(m => !m || m.f)){ const t = 'Il reste des caissons sans façade.'; dire(t); $('kitM').textContent = '👉 ' + t; et = 1; montre(); return; }
  if(!D.plan && D.bas.some(m => m && m.f !== 'frigo')){ const t = 'Il manque le plan de travail.'; dire(t); $('kitM').textContent = '👉 ' + t; et = 2; montre(); return; }
  const d = D, cb = fin; ferme(); try{ if(window.sfx) sfx.star(); }catch(e){} if(cb) cb(d);
};
$('kitB').onclick = e => { const b = e.target.closest('[data-c]'); if(!b) return; clic(); const c = b.dataset.c;
  if(c.includes(':') && !c.startsWith('h:')){ const [k, v] = c.split(':'); D[k] = v; if(k === 'plan') dire('Le plan de travail en ' + PLANS[v][0].toLowerCase() + ' est posé !'); montre(); return; }
  choix = choix === c ? null : c; montre(); };
// toucher une place sur le dessin
$('kitC').addEventListener('click', e => {
  const cv = $('kitC'), r = cv.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * (N * MOD + 4) - 2, py = HT - (e.clientY - r.top) / r.height * HT;
  const i = Math.floor(px / MOD); if(i < 0 || i >= N) return;
  const enHaut = py > (PLAN + HAUT_B) / 2 + 20, m = D.bas[i];
  if(et === 0 && !enHaut || et === 0 && choix === 'frigo'){
    if(!choix){ $('kitM').textContent = '👉 Choisis d’abord un caisson en bas de l’écran.'; return; }
    if(choix === 'enleve'){ D.bas[i] = null; if(m && m.f === 'frigo') D.haut[i] = null; }
    else if(choix === 'frigo'){ D.bas[i] = { f:'frigo' }; D.haut[i] = null; dire('La colonne du frigo est posée !'); }
    else D.bas[i] = { f:null };
    clic(); montre(); return; }
  if(et === 1 && !enHaut){
    if(!m){ $('kitM').textContent = '👉 Il faut d’abord un caisson ici (étape 1).'; return; }
    if(m.f === 'frigo'){ $('kitM').textContent = 'Le frigo est déjà complet !'; return; }
    if(!choix){ $('kitM').textContent = '👉 Choisis une façade en bas de l’écran.'; return; }
    m.f = choix === 'enleveF' ? null : choix; if(choix !== 'enleveF') dire((FACADES.find(f => f[0] === choix) || [, , 'Clipsé'])[2] + ' : clipsé !'); clic(); montre(); return; }
  if(et === 3 && enHaut){
    if(m && m.f === 'frigo'){ $('kitM').textContent = 'Au-dessus du frigo, il n’y a pas de place.'; return; }
    if(!choix){ $('kitM').textContent = '👉 Choisis un meuble du haut en bas de l’écran.'; return; }
    D.haut[i] = choix === 'enleveH' ? null : { f:choix.slice(2) }; clic(); montre(); return; }
  if(et === 2 || et === 4) return;
  $('kitM').textContent = et === 3 ? '👉 Touche une place en haut.' : '👉 Touche une place en bas.';
});
window.KIT = { image, taille, plan, ouvre, dessine, neuf, get ouvert(){ return !!D; } };
})();
