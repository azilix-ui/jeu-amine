/* =====================================================================
   GHOMMIDHA غمّيضة (01/01/2027, demande du papa) : le cache-cache de Ma Houma, à plusieurs tablettes ou avec des robots.
   L'un ferme les yeux au « mur » et compte ; les autres choisissent une cachette derrière les vrais meubles des lieux de Ma Houma.
   Le serveur (api/ghommidha.php) est l'arbitre : la tablette du chercheur ne reçoit jamais les cachettes.
   Cachettes : houma/cachettes.json. Images : cour/ (docs/cour/build.py). Chargé après ligne.js : utilise HL, PLACES, FIXED, ITEMS, say, sfx, panel…
   ===================================================================== */
(function(){
const API2 = '../api/ghommidha.php', C = window.COUR || { cw:360, ch:400, px:180, py:384, H:300, mw:320, mh:330, mx:160, my:318, mn:12 };
const POSE = { gel1:0, gel2:1, gel3:2, oups:3, joie:4, cache:5, compte:6, cherche:7 };
const NB = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر', 'عشرون', 'واحد وعشرون', 'اثنان وعشرون', 'ثلاثة وعشرون', 'أربعة وعشرون', 'خمسة وعشرون'];
const VIDE = ['Personne ici !', 'Juste un chat ! 🐈', 'Rien du tout !', 'Une vieille chaussette ! 🧦', 'Un hérisson qui dort ! 🦔', 'Que de la poussière ! 💨'];
const el = id => document.getElementById(id), alea = a => a[Math.floor(Math.random() * a.length)], calme = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
let L = null, G = null, code = '', vue = '', recu = 0, vus = new Set(), poll = 0, envoi = false, invites = new Set(), sceneDe = '', choix = '', enrobe = 0, dernierSpot = {}, tic = 0, dernierNb = 0, cacheMsg = '';
const client = () => String(store.get('houma-client', '') || 'invite' + Date.now().toString(36)).slice(0, 40);
const nomLieu = l => PLACES[l] ? PLACES[l].n : l, icLieu = l => PLACES[l] && PLACES[l].ic || '📍';
const moi = () => G && G.j.find(j => j.id === G.moi);
const tetePerso = p => AV + (CH[p] ? CH[p].img : 'mascotte-nour') + '.webp';
const perso = () => { const k = String(player || '').toLowerCase(); return CH[k] ? k : ''; };
const petit = () => ['Amine', 'Salma'].includes(HL.moi());
async function api(f){ const fd = new FormData(); fd.append('client', client()); fd.append('nom', HL.moi()); Object.entries(f).forEach(([k, v]) => fd.append(k, v));
  const r = await fetch(API2, { method:'POST', body:fd, cache:'no-store' }); let j = null; try{ j = await r.json(); }catch(e){}
  if(!j) throw new Error('Le cache-cache ne répond pas. Réessaie dans un moment.'); if(!r.ok){ const e = new Error(j.error || 'Petit souci…'); e.etat = j.phase ? j : null; e.code = r.status; throw e; } return j; }

document.head.insertAdjacentHTML('beforeend', `<style>
#gh{position:fixed;inset:0;z-index:58;display:none;flex-direction:column;background:radial-gradient(120% 90% at 50% 0,#2b4a86,#0f1d3d);color:#fff;font-weight:800;user-select:none;-webkit-user-select:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
#gh.on{display:flex}:where(#gh) :where(button){font:inherit;color:inherit;border:0;cursor:pointer}
#gh button:focus-visible{outline:4px solid #ffc93c;outline-offset:2px}
.ght{display:flex;align-items:center;gap:10px;padding:8px 10px;min-height:60px}.ght .x{background:#fff;color:#134f86;border-radius:16px;min-height:48px;padding:0 14px;font-size:17px;flex:none}
.ght .m{flex:1;min-width:0;text-align:center;font-size:clamp(17px,2.5vw,25px);line-height:1.15}.ght .m small{display:block;font-size:14px;opacity:.85;font-weight:700}
.ght .c{flex:none;min-width:74px;height:48px;border-radius:16px;background:#ffffff22;display:grid;place-items:center;font-size:23px;font-variant-numeric:tabular-nums}.ght .c.vite{background:#d83a3a;animation:ghp .8s infinite}@keyframes ghp{50%{transform:scale(1.06)}}
.ghj{display:flex;gap:7px;justify-content:center;flex-wrap:wrap;padding:0 8px 6px}.ghj span{display:flex;align-items:center;gap:6px;background:#ffffff1f;border-radius:999px;padding:3px 11px 3px 3px;font-size:14px;border:2px solid transparent}.ghj img{width:34px;height:34px;border-radius:50%;background:#fff;object-fit:cover}
.ghj .chercheur{background:#d83a3acc}.ghj .sauve,.ghj .gagne{background:#2e9e4fcc}.ghj .moi{border-color:#ffc93c}.ghj .court{animation:ghp .5s infinite;background:#ff9800}
.ghv{flex:1;position:relative;overflow:hidden;min-height:0}.ghs{position:absolute;left:0;top:0;width:1280px;height:720px;transform-origin:0 0;overflow:hidden;border-radius:22px;background:#bfe6ff}
.ghs .deco,.ghs .deco *{pointer-events:none}.ghs .e{transition:none}
.ghb{position:absolute;background:none;padding:0;border-radius:20px;display:block}.ghb i{position:absolute;left:50%;top:50%;width:64px;height:64px;margin:-32px;border-radius:50%;background:#fff;display:grid;place-items:center;font-style:normal;font-size:34px;box-shadow:0 5px 0 #0004,0 0 0 4px #ffc93c;opacity:.94}
.ghb.fait i{background:#c3cfdf;box-shadow:0 0 0 3px #8593a8;opacity:.72;width:46px;height:46px;margin:-23px;font-size:24px}.ghb.ici i{box-shadow:0 5px 0 #0004,0 0 0 6px #2e9e4f}
.ghf.gigote{animation:ghg .22s linear 7}@keyframes ghg{25%{transform:translateX(-7px) rotate(-1.5deg)}75%{transform:translateX(7px) rotate(1.5deg)}}
.ghp{position:absolute;pointer-events:none}.ghp .im{position:absolute;inset:0;background-repeat:no-repeat}.ghp .om{position:absolute;left:30%;right:30%;bottom:1%;height:12px;border-radius:50%;background:#0004}
.ghp.marche .im{animation:ghm .75s steps(1) infinite}.ghp.va{transition:left .62s linear}.ghp.saute{animation:ghsa .55s cubic-bezier(.3,1.6,.6,1)}@keyframes ghsa{0%{transform:translateY(60px) scale(.6);opacity:0}60%{transform:translateY(-34px) scale(1.06)}}
.ghn{position:absolute;transform:translate(-50%,-100%);background:#ffc93c;color:#23324a;border-radius:14px;padding:4px 12px;font-size:22px;white-space:nowrap;z-index:9000;pointer-events:none;box-shadow:0 4px 0 #0003}.ghn::after{content:'';position:absolute;left:50%;bottom:-8px;margin-left:-8px;border:8px solid transparent;border-top-color:#ffc93c;border-bottom:0}
.ghn.rouge{background:#d83a3a;color:#fff}.ghn.rouge::after{border-top-color:#d83a3a}.ghmur{position:absolute;left:640px;top:16px;transform:translateX(-50%);background:#fff;color:#134f86;border-radius:16px;padding:6px 18px;font-size:26px;box-shadow:0 5px 0 #0003;z-index:9000}
.ghl{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:8px 8px 4px}.ghl button{position:relative;min-height:62px;min-width:110px;border-radius:18px;padding:4px 14px;background:#ffffff26;font-size:16px;display:flex;align-items:center;gap:8px;border:3px solid transparent}.ghl button span{font-size:29px}.ghl button.ici{background:#fff;color:#134f86;border-color:#ffc93c}
.ghl button.appel{animation:ghg .3s linear 6;background:#ff9800}.ghl b{position:absolute;right:-6px;top:-10px;background:#d83a3a;border-radius:999px;padding:2px 8px;font-size:17px}.ghl .mu{position:absolute;left:8px;top:-9px;background:#134f86;border-radius:9px;padding:1px 7px;font-size:12px;color:#fff}
.gha{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;padding:4px 8px 10px;min-height:68px}.gha button{min-height:58px;border-radius:999px;padding:0 24px;font-size:19px;background:#ffc93c;color:#23324a;box-shadow:0 5px 0 #b88b12}.gha button.mur{background:#2e9e4f;color:#fff;box-shadow:0 5px 0 #1b6b33}.gha button.go{background:#ff9800;box-shadow:0 5px 0 #a86200}.gha button:disabled{filter:grayscale(.8);opacity:.6}.gha button:active{transform:translateY(3px);box-shadow:none}.gha p{margin:0;align-self:center;font-size:17px;text-align:center}
.ghy{position:absolute;inset:0;background:#0b1630;display:grid;place-items:center;text-align:center;z-index:9500}.ghy .nb{font-size:min(30vh,240px);line-height:1}.ghy .ar{font-size:44px;font-family:serif;color:#ffc93c}.ghy .q{position:relative;width:270px;height:300px;margin:auto}
.ghm{flex:1;overflow:auto;display:grid;justify-items:center;align-content:safe center;gap:12px;padding:12px;text-align:center}.ghm h2{margin:0;font-size:clamp(30px,5vw,48px);line-height:1.05}.ghm h2 span{font-family:serif;color:#ffc93c}.ghm p{margin:0;max-width:640px;font-size:18px;font-weight:700;line-height:1.35}
.ghm .go,.ghm .b{min-height:62px;border-radius:999px;padding:0 28px;font-size:21px;background:#ffc93c;color:#23324a;box-shadow:0 6px 0 #b88b12}.ghm .b{background:#fff;color:#134f86;box-shadow:0 6px 0 #8ea3c0}.ghm .r{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}.ghm .r button.k{min-height:58px;border-radius:18px;padding:0 16px;background:#ffffff26;font-size:18px;border:3px solid transparent}.ghm .r button.k.ok{background:#fff;color:#134f86;border-color:#ffc93c}
.ghg{display:flex;gap:12px;flex-wrap:wrap;justify-content:center}.ghg div{width:128px;background:#ffffff1f;border-radius:20px;padding:8px 6px;font-size:16px;line-height:1.2}.ghg div img{width:74px;height:74px;border-radius:50%;background:#fff;object-fit:cover;display:block;margin:0 auto 4px}.ghg div small{display:block;font-weight:700;font-size:13px;opacity:.92}.ghg .or{background:#ffc93c;color:#23324a}.ghg .pt{font-size:24px}
@keyframes ghm{${Array.from({ length:12 }, (_, i) => `${(i / 12 * 100).toFixed(2)}%{background-position:${(i % 6) * 20}% ${i < 6 ? 0 : 100}%}`).join('')}100%{background-position:0 0}}
@media (orientation:portrait) and (min-height:900px){.ghl{gap:12px;padding:12px}.ghl button{min-height:92px;min-width:200px;font-size:20px}.ghl button span{font-size:44px}.gha button{min-height:74px;font-size:22px}.gha p{font-size:21px;max-width:90%}.ghj span{font-size:17px}.ghj img{width:46px;height:46px}.gha{padding-bottom:22px}}
@media (max-height:560px){.ghm>div:first-child[style*=relative]{display:none}#gh.jeu{display:grid;grid-template:auto minmax(0,1fr)/minmax(0,1fr) 236px}.jeu .ght{padding:4px 8px;min-height:52px}.jeu .ght .m{text-align:left;font-size:17px}.jeu .ght .m small{font-size:12px}.jeu .ghj{padding:4px;align-content:center;gap:4px}.jeu .ghj span{padding:1px 5px 1px 1px;font-size:12px}.jeu .ghj span b{display:none}.jeu .ghj img{width:28px;height:28px}.gh2{display:flex;flex-direction:column;justify-content:center;overflow:auto;padding:2px 6px}.jeu .ghl{display:grid;gap:7px;padding:8px 2px 4px}.jeu .ghl button{min-height:48px;font-size:15px;padding:2px 10px}.jeu .ghl button span{font-size:22px}.jeu .gha{padding:4px 0;min-height:0;gap:6px;display:grid}.jeu .gha button{min-height:48px;font-size:15px;padding:0 10px}.jeu .gha p{font-size:13px}.ghy>div{display:flex;align-items:center;gap:26px}.ghy .q{transform:scale(.8)}.ghy .nb{font-size:40vh}}
@media (prefers-reduced-motion:reduce){.ghf.gigote,.ghp.saute,.ght .c.vite,.ghj .court{animation:none}.ghf.gigote{outline:6px solid #ffc93c;border-radius:20px}}
</style>`);
document.body.insertAdjacentHTML('beforeend', '<div id="gh" role="dialog" aria-label="Ghommidha, le cache-cache"></div>');

/* ---------- les personnages ---------- */
function pose1(boite, liste){   // on garde les mêmes éléments d'un dessin à l'autre : les animations ne repartent pas de zéro
  const vieux = new Map([...boite.children].map(c => [c.dataset.k, c])); liste.forEach(([k, h]) => { let c = vieux.get(k); if(c && c.dataset.h === h){ vieux.delete(k); return; } const t = document.createElement('div'); t.innerHTML = h; const n = t.firstElementChild;
    if(c && c.className === n.className){ c.style.cssText = n.style.cssText; if(c.innerHTML !== n.innerHTML && !c.classList.contains('marche')) c.innerHTML = n.innerHTML; else if(c.classList.contains('marche')) c.lastElementChild.style.transform = n.lastElementChild.style.transform; c.dataset.h = h; vieux.delete(k); }
    else { if(c){ c.replaceWith(n); vieux.delete(k); } else boite.appendChild(n); n.dataset.k = k; n.dataset.h = h; } });
  vieux.forEach(c => c.remove()); }
function figure(p, pose, o = {}){   // une image de personnage ; x, y = les pieds
  const h = HK * CH[p].k * (o.k || 1), marche = pose === 'loup', cw = marche ? C.mw : C.cw, ch = marche ? C.mh : C.ch, px = marche ? C.mx : C.px, py = marche ? C.my : C.py, s = h / C.H, i = POSE[pose] || 0;
  return `<div class="ghp ${marche ? 'marche' : ''} ${o.cl || ''}" ${o.id ? `data-p="${o.id}"` : ''} style="left:${(o.x - px * s).toFixed(1)}px;top:${(o.y - py * s).toFixed(1)}px;width:${(cw * s).toFixed(1)}px;height:${(ch * s).toFixed(1)}px;z-index:${o.z || 4000}"><i class="om"></i><div class="im" style="background-image:url(cour/${marche ? 'm' : 'p'}-${p}.webp?v=${C.v || 1});background-size:${marche ? '600% 200%' : '400% 200%'};${marche ? '' : `background-position:${(i % 4) * 33.333}% ${i < 4 ? 0 : 100}%;`}${o.g ? 'transform:scaleX(-1)' : ''}"></div></div>`;
}
/* ---------- la scène : le vrai lieu de Ma Houma, avec ses cachettes ---------- */
function fixes(l){ return (PLACES[l].fixed || []).map(f => ({ id:f[0], T:FIXED[f[1]], type:f[1], x:f[2], y:f[3] })).filter(f => f.T); }
const fixeDe = (l, s) => fixes(l).find(f => f.id === s) || { x:640, y:690, T:{ w:150, h:150 } };
function decor(l){
  const P = PLACES[l], dedans = it => fixes(l).some(f => f.T.inside && it[2] >= f.x + f.T.inside[0] && it[2] <= f.x + f.T.inside[1] && it[3] <= f.y && it[3] >= f.y - f.T.h);
  return `<div class="deco">${P.bg()}</div>` + fixes(l).map(f => { const R = (P.reel || {})[f.type] || (window.REELG || {})[f.type], c = L.lieux[l][f.id]; let h = '';
    try{ h = (R ? (R.draw ? R.draw('') : '') : f.T.draw('')) || ''; if(f.T.front) h += `<div style="position:absolute;inset:0">${R ? (R.front ? R.front('') : '') : f.T.front('')}</div>`; }catch(e){}
    return `<div class="e f deco ghf" ${c ? `data-f="${f.id}"` : ''} style="left:${f.x - f.T.w / 2}px;top:${f.y - f.T.h}px;width:${f.T.w}px;height:${f.T.h}px;z-index:100">${h}</div>`; }).join('')
    + (P.items || []).filter(it => !dedans(it)).map(([id, type, x, y]) => { const T = ITEMS[type]; if(!T) return ''; const sp = T.spr, w = T.z, h = sp ? T.z * sp[3] / sp[2] : T.z; let d = '';
      try{ d = sp ? `<div class="spr${sp[1] > 1 ? ' an' : ''}" style="background-image:url(jasmin2/${sp[0]}.webp);--n:${sp[1]}"></div>` : T.s ? T.s('') : `<span class="em" style="font-size:${T.z * .92}px">${T.e}</span>`; }catch(e){}
      return `<div class="e i deco" style="left:${x - w / 2}px;top:${y - h}px;width:${w}px;height:${h}px;z-index:300">${d}</div>`; }).join('');
}
function pointDe(l, s){ const f = fixeDe(l, s), h = f.T.h, w = f.T.w; return { x:f.x, y:f.y, w, h, haut:f.y - h, cx:f.x, cy:f.y - Math.min(h * .55, 130) }; }
function scene(){   // on redessine le décor quand on change de lieu ; les personnages et les ronds à chaque nouvelle
  const v = el('ghs'); if(!v || !vue) return;
  if(sceneDe !== vue){ v.innerHTML = decor(vue) + '<div id="ghR"></div><div id="ghP"></div><div id="ghN"></div>'; sceneDe = vue; dernierSpot = {}; }
  const m = moi(), ch = m.st === 'chercheur', cherche = G.phase === 'cherche', lieuMoi = m.lieu || '';
  // les ronds à toucher
  const peut = (G.phase === 'compte' && m.st === 'cache') || (cherche && (ch ? lieuMoi === vue : m.st === 'cache' && choix && !m.geste));
  const ronds = !peut ? '' : Object.keys(L.lieux[vue]).map(s => { const p = pointDe(vue, s), ici = m.lieu === vue && m.spot === s, w = Math.max(76, p.w), h = Math.max(76, p.h), fait = ch && fouilles.has(G.tour + vue + s);
    return `<button class="ghb${ici ? ' ici' : ''}${fait ? ' fait' : ''}" data-s="${s}" style="left:${p.x - w / 2}px;top:${p.y - h}px;width:${w}px;height:${h}px;z-index:${6000 - Math.round(w / 4)}" aria-label="${ch ? 'Chercher' : 'Se cacher'} ${esc(L.lieux[vue][s])}"><i>${ch ? (fait ? '✔️' : '🔍') : ici ? '✅' : '🙈'}</i></button>`; }).join('');
  if(el('ghR').dataset.h !== ronds){ el('ghR').innerHTML = ronds; el('ghR').dataset.h = ronds; }
  // les personnages
  const h = [], n = [];
  if(G.base === vue) n.push(['mur', '<div class="ghmur">🧱 Le mur</div>']);
  if(m.st === 'cache' && m.lieu === vue && m.spot){ const p = pointDe(vue, m.spot); const x = p.x + Math.min(p.w * .36, 95); h.push(['moi', figure(m.perso, 'cache', { x, y:p.y, z:90 })]); n.push(['moi', `<div class="ghn" style="left:${p.x}px;top:${Math.max(70, p.haut - 14)}px">🙈 Toi</div>`]); }
  if(m.geste && m.st === 'cache'){ const f = 1 - Math.max(0, m.geste.reste - (Date.now() - recu)) / (m.geste.k === 'mur' ? 4500 : 2600), x = 120 + 1040 * f; n.push(['cours', `<div class="ghn" style="left:${Math.max(220, Math.min(1060, x)).toFixed(0)}px;top:330px;font-size:34px">🏃 Tu cours ${m.geste.k === 'mur' ? 'vers le mur' : 'te cacher'}…</div>`]); h.push(['cours', figure(m.perso, 'loup', { x, y:696 })]); }
  G.j.filter(j => j.st === 'chercheur' && j.lieu === vue && (cherche || G.phase === 'bilan')).forEach((j, i) => { const c = j.spot ? pointDe(vue, j.spot).x + (i % 2 ? 80 : -80) : 640 + (i - 1) * 130, a = dernierSpot[j.id], k = j.lieu + j.spot, bouge = a && a.k !== k; if(!a || bouge) dernierSpot[j.id] = { k, x:c, de:a ? a.x : 640, t:Date.now() };
    const d = dernierSpot[j.id], f = Math.min(1, (Date.now() - d.t) / 600), x = d.de + (d.x - d.de) * f, va = f < 1 && Math.abs(d.x - d.de) > 20;
    h.push([j.id, figure(j.perso, va ? 'loup' : 'cherche', { x, y:704, z:4500 + i, g:va && d.x < d.de, id:j.id })]); n.push([j.id, `<div class="ghn rouge" style="left:${x}px;top:${704 - HK * CH[j.perso].k - 18}px">🔍 ${j.id === G.moi ? 'Toi' : esc(j.nom)}</div>`]); });
  if(G.phase === 'cherche' || G.phase === 'bilan') G.j.filter(j => j.st === 'sauve' && G.base === vue).forEach((j, i) => { h.push(['s' + j.id, figure(j.perso, 'joie', { x:200 + i * 150, y:680, z:4400 })]); n.push(['s' + j.id, `<div class="ghn" style="left:${200 + i * 150}px;top:${680 - HK * CH[j.perso].k * 1.15}px">🎉 ${esc(j.nom)}</div>`]); });
  pops = pops.filter(p => Date.now() < p.fin); pops.filter(p => p.l === vue).forEach(p => { if(p.h) h.push([p.k, p.h]); n.push([p.k, p.n]); });
  pose1(el('ghP'), h); pose1(el('ghN'), n);
  (G.gigote || []).forEach(s => { if(vue !== lieuMoi) return; const f = v.querySelector(`[data-f="${s}"]`); if(f && !f.classList.contains('gigote')){ f.classList.add('gigote'); hihi(); setTimeout(() => f.classList.remove('gigote'), 1700); } });
}
let pops = [], nPop = 0; const fouilles = new Set();
function pop(l, s, p, pose, texte, ms = 2600, rouge){ const q = s ? pointDe(l, s) : { x:640, y:690, haut:400 }; pops.push({ l, k:'pop' + (++nPop), fin:Date.now() + ms, h:p ? figure(p, pose, { x:q.x, y:q.y, z:5200, cl:'saute' }) : '', n:`<div class="ghn${rouge ? ' rouge' : ''}" style="left:${Math.max(150, Math.min(1130, q.x))}px;top:${p ? Math.max(60, q.y - HK * CH[p].k * 1.1) : Math.max(70, q.haut - 12)}px;font-size:28px">${esc(texte)}</div>`, t:texte }); }
function ajuste(){ const v = el('ghv'), s = el('ghs'); if(!v || !s) return; const k = Math.min(v.clientWidth / 1280, v.clientHeight / 720); s.style.transform = `translate(${(v.clientWidth - 1280 * k) / 2}px,${(v.clientHeight - 720 * k) / 2}px) scale(${k})`; }
addEventListener('resize', ajuste);

/* ---------- les sons ---------- */
const hihi = () => { [0, .09, .18, .3, .39].forEach((t, i) => tone(720 + (i % 2) * 190, .07, 'triangle', .09, t, 980)); };
const coucouSon = () => { tone(660, .22, 'sine', .14); tone(520, .34, 'sine', .14, .26); };
const pasSon = () => [0, .16, .32, .48].forEach(t => noise && setTimeout(() => noise(.05, .05, 700), t * 1000));

/* ---------- l'écran du jeu ---------- */
const min = ms => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const reste = () => Math.max(0, G.reste - (Date.now() - recu));
function ossature(){ if(el('ghv')) return; sceneDe = ''; el('gh').classList.add('jeu');
  el('gh').innerHTML = `<div class="ght"><button class="x" data-a="quitte">✕ Quitter</button><div class="m" id="ghT" aria-live="polite"></div><div class="c" id="ghC"></div></div><div class="ghj" id="ghJ"></div><div class="ghv" id="ghv"><div class="ghs" id="ghs"></div></div><div class="gh2"><div class="ghl" id="ghL"></div><div class="gha" id="ghA"></div></div>`; ajuste(); setTimeout(ajuste, 60); }
function jeu(){
  ossature(); const m = moi(), ch = m.st === 'chercheur', compte = G.phase === 'compte', cherche = G.phase === 'cherche', C1 = G.j.find(j => j.st === 'chercheur' && !j.aide);
  if(!vue || !G.lieux.includes(vue)) vue = m.lieu || G.lieux[1] || G.base;
  if((ch && !compte) || (cherche && !choix)) vue = m.lieu || vue;
  let t = '', s = '';
  if(compte) t = ch ? 'Tu comptes au mur, les yeux fermés !' : m.spot ? `Tu es ${esc(L.lieux[m.lieu][m.spot])} 🤫` : 'Cache-toi ! Touche un meuble 🙈', s = ch ? 'Les autres se cachent' : `${esc(C1 ? C1.nom : '')} compte au mur · ${esc(nomLieu(vue))}`;
  else if(cherche && ch) t = m.aide ? 'Tu aides à chercher ! 🔍' : 'Cherche les amis ! 🔍', s = `${esc(nomLieu(vue))} · encore ${G.j.filter(j => j.st === 'cache').length} à trouver`;
  else if(cherche && m.st === 'cache') t = m.geste ? '🏃 Tu cours !' : choix ? 'Choisis ta nouvelle cachette' : G.j.some(j => j.st === 'chercheur' && j.lieu === m.lieu) ? '🤫 Chut ! On te cherche ici…' : 'Bien caché… ne bouge plus !', s = esc(nomLieu(vue)) + (m.spot && !choix ? ' · ' + esc(L.lieux[m.lieu][m.spot]) : '');
  else if(cherche && m.st === 'sauve') t = '🎉 Tu as touché le mur : sauvé !', s = 'Regarde la suite, touche les lieux';
  el('ghT').innerHTML = t + `<small>${s} · manche ${G.tour} / ${G.tours}</small>`;
  el('ghJ').innerHTML = G.j.map(j => `<span class="${j.st}${j.id === G.moi ? ' moi' : ''}${j.mur ? ' court' : ''}"><img src="${tetePerso(j.perso)}" alt=""><b>${esc(j.nom)}${j.bot ? ' 🤖' : ''}</b> ${compte ? (j.st === 'chercheur' ? '👀' : j.pret || j.spot ? '✅' : '…') : { chercheur:'🔍', cache:j.mur ? '🏃' : '🙈', sauve:'🏠', gagne:'🏆' }[j.st] || ''}</span>`).join('');
  const la = l => G.j.filter(j => j.st === 'chercheur' && j.lieu === l).length;
  el('ghL').innerHTML = compte && ch ? '' : G.lieux.map(l => `<button data-l="${l}" class="${l === vue ? 'ici' : ''}${appels[l] > Date.now() ? ' appel' : ''}"><span>${icLieu(l)}</span>${esc(nomLieu(l).replace(/^L[ea] /, '').replace(/^\S/, c => c.toUpperCase()))}${l === G.base ? '<i class="mu">🧱 le mur</i>' : ''}${cherche && !ch && la(l) ? '<b>🔍</b>' : appels[l] > Date.now() ? '<b>📣</b>' : ''}</button>`).join('');
  let a = '';
  if(cherche && m.st === 'cache' && !m.geste){ const danger = la(m.lieu), base = la(G.base), dl = Math.max(0, m.libre - (Date.now() - recu)), dc = Math.max(0, m.coucou - (Date.now() - recu)), dm = Math.max(0, G.mur - (Date.now() - recu));
    a = choix ? `<button data-a="reste">🙈 Finalement je reste</button>` : `<button class="mur" data-a="mur" ${dm || danger ? 'disabled' : ''}>🧱 Courir au mur${dm ? ' (' + Math.ceil(dm / 1000) + ')' : danger ? ' 👀' : base ? ' ⚠️' : ' !'}</button><button data-a="coucou" ${dc ? 'disabled' : ''}>📣 Coucou ! +1</button><button class="go" data-a="change" ${dl || danger ? 'disabled' : ''}>🏃 Changer de cachette</button>`; }
  else if(cherche && ch) a = `<p>${petit() ? 'Touche 🔍 pour regarder derrière. Ça gigote ? Il y a quelqu’un !' : 'Touche 🔍 pour fouiller, et les lieux pour te déplacer. Écoute les rires !'}</p>`;
  else if(compte && !ch) a = `<p>${m.spot ? 'Tu peux encore changer de cachette, ou regarder les autres lieux.' : 'Les lieux sont en bas : va où tu veux !'}</p>`;
  if(el('ghA').dataset.h !== a){ el('ghA').innerHTML = a; el('ghA').dataset.h = a; }
  scene(); yeux(compte && ch, m); horloge(); ajuste();
}
function yeux(on, m){ let y = el('ghY'); if(!on){ if(y) y.remove(); return; } if(!y){ el('ghv').insertAdjacentHTML('beforeend', `<div class="ghy" id="ghY"><div><div class="q" id="ghQ">${figure(m.perso, 'compte', { x:135, y:290, k:.88 / CH[m.perso].k })}</div><div><div class="nb" id="ghNb"></div><div class="ar" id="ghAr" lang="ar"></div></div></div></div>`); } }
function horloge(){ if(!G || !el('ghC')) return; const r = reste(); el('ghC').textContent = ['compte', 'cherche'].includes(G.phase) ? min(r) : ''; el('ghC').classList.toggle('vite', r < 15000 && G.phase === 'cherche');
  if(G.phase === 'compte'){ const n = Math.min(25, Math.floor((G.duree - r) / 1000) + 1); if(n !== dernierNb){ dernierNb = n; if(el('ghNb')){ el('ghNb').textContent = n; el('ghAr').textContent = NB[n] || ''; } tone(n > 20 ? 880 : 520, .06, 'square', .035); } } }

/* ---------- les nouvelles du serveur ---------- */
const appels = {};
function nouvelles(){
  const m = moi(), moiNom = m.nom;
  G.ev.forEach(e => { if(vus.has(code + e.i)) return; vus.add(code + e.i); if(e.t > 6000) return;
    if(e.k === 'compte'){ fouilles.clear(); choix = ''; pops = []; vue = ''; dernierNb = 0; const c = e.qui === moiNom; say(c ? 'C’est toi qui cherches ! Ferme les yeux, je compte.' : `${e.qui} compte ! Vite, cache-toi : touche un meuble.`); }
    else if(e.k === 'cherche'){ sfx.star(); vue = ''; say(m.st === 'chercheur' ? 'J’arrive ! Cherche les amis.' : 'Chut ! Ça commence.'); }
    else if(e.k === 'trouve' || e.k === 'vu'){ const p = (G.j.find(j => j.nom === e.qui) || {}).perso || 'nour', c = e.qui === moiNom;
      pop(e.lieu, e.k === 'trouve' ? e.a : '', p, 'oups', e.k === 'vu' ? `👀 Vu ! ${e.qui}` : `Trouvé ! ${e.qui}`, 2800, true); sfx.star();
      say(c ? (e.k === 'vu' ? 'On t’a vu courir ! Maintenant, tu aides à chercher.' : 'Trouvé ! Maintenant, tu aides à chercher.') : `${e.qui} est ${/^(Essil|Salma|Imen|Yasmine)/.test(e.qui) ? 'trouvée' : 'trouvé'} !`); if(c) choix = ''; compteStat(e.k === 'trouve' && e.lieu, c); }
    else if(e.k === 'mur'){ pasSon(); if(e.qui !== moiNom){ const c = m.st === 'chercheur'; say(c ? `Attention ! ${e.qui} court vers le mur !` : `${e.qui} court vers le mur !`); toastGh(`🏃 ${e.qui} court vers le mur !`); if(c) appels[G.base] = Date.now() + 4500; } }
    else if(e.k === 'sauve'){ sfx.star(); tone(784, .15, 'sine', .1, .1); tone(1046, .25, 'sine', .1, .25); const c = e.qui === moiNom; say(c ? 'Bravo ! Tu as touché le mur, tu es sauvé !' : `${e.qui} a touché le mur !`); toastGh(`🧱 ${e.qui} a touché le mur : sauvé !`); if(c){ stat('sauves'); } }
    else if(e.k === 'coucou'){ coucouSon(); if(e.lieu && m.st === 'chercheur'){ appels[e.lieu] = Date.now() + 4000; toastGh(`📣 Coucou ! Ça vient d’ici : ${nomLieu(e.lieu)}`); } else if(e.qui !== moiNom) toastGh('📣 Quelqu’un a fait coucou !'); }
    else if(e.k === 'fouille' && e.qui !== moiNom && m.st === 'cache' && e.lieu === m.lieu) noise(.15, .05, 500);
    else if(e.k === 'parti') toastGh(`${e.qui} est parti : un robot joue à sa place 🤖`);
    else if(e.k === 'bilan'){ choix = ''; const c = moi(); if(c.st === 'gagne') stat('gagnes'); if(e.a === 'tous') say('Tout le monde est trouvé !'); }
    else if(e.k === 'fin'){ sfx.star(); stat('parties'); try{ found('ghommidha'); }catch(x){} }
  });
}
let derniereFouille = '';
function compteStat(lieu, cestMoi){ if(!cestMoi && derniereFouille && Date.now() - derniereFouille < 2500){ stat('trouves'); derniereFouille = 0; } }
function stat(k){ if(!S || (HL.visite)) return; S.gh = S.gh && typeof S.gh === 'object' ? S.gh : {}; S.gh[k] = (S.gh[k] || 0) + 1; save(); }
let tt = 0; function toastGh(t){ const v = el('ghv'); if(!v) return; let b = el('ghTo'); if(!b){ v.insertAdjacentHTML('beforeend', '<div id="ghTo" style="position:absolute;left:50%;top:10px;transform:translateX(-50%);background:#fff;color:#23324a;border-radius:999px;padding:10px 22px;font-size:clamp(16px,2.4vw,22px);z-index:9600;box-shadow:0 5px 0 #0003,0 0 0 3px #ffc93c;max-width:94%;text-align:center"></div>'); b = el('ghTo'); } b.textContent = t; b.hidden = false; clearTimeout(tt); tt = setTimeout(() => { b.hidden = true; }, 3200); }

function recoit(r){ if(!r || !r.phase) return; const avant = G && G.phase; G = r; code = r.code; recu = Date.now(); nouvelles(); affiche(avant !== r.phase); }
function affiche(){ if(!G) return;
  if(G.phase === 'salon') salon(); else if(G.phase === 'compte' || G.phase === 'cherche') jeu(); else bilan(); }
let enc = false, rates = 0;
async function tour(force){ if(!code || (enc && !force) || document.hidden) return; enc = true;
  try{ const r = await api({ action:'etat', code }); if(!envoi) recoit(r); rates = 0; }catch(e){ if(e.code === 404 || e.code === 403){ code = ''; G = null; menu('La partie est finie.'); } else if(++rates === 4) toastGh('📶 La connexion est lente…'); } enc = false; }
async function fais(f){ if(envoi) return null; envoi = true; let r = null; try{ r = await api(Object.assign({ code }, f)); envoi = false; recoit(r); }catch(e){ envoi = false; if(e.etat) recoit(e.etat); if(el('ghv')) toastGh(e.message); else msg(e.message); } return r; }
function marche(){ clearInterval(poll); clearInterval(tic); let n = 0; poll = setInterval(() => { n++; if(G && !['compte', 'cherche'].includes(G.phase) && n % 2) return; tour(); }, 850); tic = setInterval(() => { if(!G || !el('gh').classList.contains('on')) return; horloge(); if(['compte', 'cherche'].includes(G.phase)) scene(); }, 120); }
document.addEventListener('visibilitychange', () => { if(!document.hidden) tour(true); });

/* ---------- les gestes ---------- */
el('gh').addEventListener('click', async e => {
  const b = e.target.closest('button'); if(!b) return; const d = b.dataset, m = moi();
  if(d.a) return action(d.a, d); if(!G) return;
  if(d.l){ sfx.tap(); if(G.phase === 'cherche' && m.st === 'chercheur'){ if(d.l === m.lieu) return; pasSon(); vue = d.l; await fais({ action:'va', lieu:d.l }); } else { if(G.phase === 'cherche' && m.st === 'cache' && !choix && d.l !== m.lieu) choix = 'regarde'; else if(choix === 'regarde' && d.l === m.lieu) choix = ''; vue = d.l; jeu(); } return; }
  if(d.s){
    if(m.st === 'chercheur'){ if(envoi || Date.now() - recu < m.libre) return; const l = vue; noise(.12, .06, 600); derniereFouille = Date.now(); fouilles.add(G.tour + l + d.s); const r = await fais({ action:'cherche', spot:d.s }); if(r && r.trouve && !r.trouve.nom){ derniereFouille = 0; const t = alea(VIDE); pop(l, d.s, '', '', t, 1500); sfx.tap(); if(petit()) say(t.replace(/[^\p{L}\p{P}\s]/gu, '')); } }
    else { sfx.hop(); const l = vue; const r = await fais({ action:'cache', lieu:l, spot:d.s }); if(r && G.phase === 'cherche'){ choix = ''; pasSon(); } else if(r && petit()) say('Bien caché ' + L.lieux[l][d.s] + ' !'); choix = G.phase === 'cherche' ? '' : choix; affiche(); } }
});
addEventListener('keydown', e => { if(el('gh').classList.contains('on') && e.key === 'Escape') action('quitte', {}); });
let demande = 0;
async function action(a, d){
  if(a === 'quitte'){ if(G && ['compte', 'cherche', 'bilan'].includes(G.phase) && Date.now() - demande > 3500){ demande = Date.now(); toastGh('Tu veux partir ? Touche encore ✕ Quitter'); return; } sfx.close(); return ferme(); }
  if(a === 'mur' || a === 'coucou'){ if(a === 'mur') pasSon(); return void await fais({ action:a }); }
  if(a === 'change'){ choix = 'oui'; sfx.tap(); say('Où veux-tu te cacher ?'); return jeu(); }
  if(a === 'reste'){ choix = ''; return jeu(); }
  sfx.tap();
  if(a === 'cree') return cree({ robots:2 }); if(a === 'seul') return seul(d.r); if(a === 'aide') return aideGh(); if(a === 'menu') return menu();
  if(a === 'rejoins') return rejoins(d.c); if(a === 'q') return void await fais({ action:'regle', quartier:d.q, robots:G.robots }); if(a === 'r') return void await fais({ action:'regle', quartier:G.quartier, robots:Math.max(0, Math.min(5, G.robots + +d.r)) });
  if(a === 'lance') return void await fais({ action:G.phase === 'fin' ? 'relance' : 'lance' }); if(a === 'previens') return previens(d.n, d);
}
async function ouvre(){ if(!player){ choose(); return false; } if(HL.visite) HL.rentre(); if(!L) try{ L = await fetch('houma/cachettes.json?v=1').then(r => r.json()); }catch(e){ toast('Le cache-cache n’est pas arrivé. Réessaie !'); return false; } closePanel(); el('gh').classList.add('on'); ambiance(null); return true; }
async function ferme(){ clearInterval(poll); clearInterval(tic); el('gh').classList.remove('on'); el('gh').innerHTML = ''; const c = code; code = ''; G = null; vue = ''; hush(); if(place) ambiance(place); if(c) try{ await api({ action:'quitte', code:c }); }catch(e){} }
addEventListener('pagehide', () => { if(code){ const f = new FormData(); f.append('client', client()); f.append('nom', HL.moi()); f.append('action', 'quitte'); f.append('code', code); try{ navigator.sendBeacon(API2, f); }catch(e){} } });

/* ---------- l'accueil, le salon, le bilan ---------- */
const msg = t => { const p = el('ghMsg'); if(p) p.textContent = t; };
const titre = '<h2>Ghommidha <span lang="ar">غمّيضة</span></h2>';
const haut = '<div class="ght"><button class="x" data-a="quitte">✕ Quitter</button><div class="m"></div><div class="c" style="visibility:hidden"></div></div>';
let menuT = 0;
async function menu(texte){ if(!await ouvre()) return; G = null; code = ''; clearInterval(poll); clearInterval(tic); const p = perso() || 'nour';
  el('gh').classList.remove('jeu'); el('gh').innerHTML = `${haut}<div class="ghm"><div style="position:relative;width:250px;height:230px">${figure(p, 'cache', { x:125, y:222, k:1.05 / CH[p].k })}</div>${titre}<p>Le cache-cache de Ma Houma : cache-toi derrière les vrais meubles, ou cherche tes amis !</p><p id="ghMsg" style="color:#ffc93c" aria-live="polite">${esc(texte || '')}</p><div class="r" id="ghO"></div>
    <div class="r"><button class="go" data-a="cree">👫 Jouer avec les autres tablettes</button></div><div class="r"><button class="b" data-a="seul" data-r="cache">🙈 Seul : je me cache</button><button class="b" data-a="seul" data-r="cherche">🔍 Seul : je cherche</button></div><div class="r"><button class="k" data-a="aide">❔ Comment jouer</button></div></div>`;
  say('Ghommidha, le cache-cache ! Joue avec les autres, ou tout seul avec les robots.');
  const cherche = async () => { if(!el('ghO')) return clearInterval(menuT); try{ const r = await api({ action:'ouvertes' }); if(el('ghO')) el('ghO').innerHTML = (r.parties || []).map(p => `<button class="go" style="background:#2e9e4f;color:#fff;box-shadow:0 6px 0 #1b6b33" data-a="rejoins" data-c="${esc(p.code)}">🚪 Rejoindre ${esc(p.hote)} (${p.n})</button>`).join(''); }catch(e){} };
  clearInterval(menuT); cherche(); menuT = setInterval(cherche, 3000); }
async function entre(f){ if(!await ouvre()) return; clearInterval(menuT); vus.clear(); try{ const r = await api(Object.assign({ perso:perso() }, f)); recoit(r); marche(); return r; }catch(e){ if(!el('ghMsg')) menu(e.message); else msg(e.message); } }
const cree = o => entre(Object.assign({ action:'cree', quartier:'houma' }, o)), rejoins = c => entre({ action:'rejoins', code:c });
async function seul(role){ const r = await cree({ robots:petit() ? 2 : 3, role, quartier:alea(Object.keys(L ? L.quartiers : { houma:1 })) }); if(r) await fais({ action:'lance' }); }
let presents = [], presT = 0;
function salon(){
  const H = G.hote, hum = G.j.filter(j => !j.bot), Q = L.quartiers;
  if(Date.now() - presT > 5000){ presT = Date.now(); HL.api({ action:'presents' }).then(r => { presents = (r.en_ligne || []).filter(p => p.nom !== HL.moi()); if(G && G.phase === 'salon') salon(); }).catch(() => {}); }
  const autres = presents.filter(p => !G.j.some(j => j.nom === p.nom));
  const h = `${haut}<div class="ghm">${titre}<p>${H ? 'Attends tes amis, puis lance la partie.' : 'En attente du départ…'}</p><div class="ghg">${G.j.map(j => `<div><img src="${tetePerso(j.perso)}" alt="">${esc(j.nom)}<small>${j.bot ? '🤖 robot' : j.id === G.moi ? 'toi' : 'est là !'}</small></div>`).join('')}</div>
    ${H ? `<p><b>Où se cache-t-on ?</b></p><div class="r">${Object.entries(Q).map(([k, q]) => `<button class="k${k === G.quartier ? ' ok' : ''}" data-a="q" data-q="${k}">${q.e} ${esc(q.n)}</button>`).join('')}</div>
    <div class="r" style="align-items:center"><button class="k" data-a="r" data-r="-1" aria-label="Un robot de moins">➖</button><span style="font-size:20px">🤖 ${G.j.length - hum.length} robot${G.j.length - hum.length > 1 ? 's' : ''}</span><button class="k" data-a="r" data-r="1" aria-label="Un robot de plus">➕</button></div>` : `<p>${Q[G.quartier].e} ${esc(Q[G.quartier].n)}</p>`}
    ${autres.length ? `<p><b>Sur le site en ce moment :</b></p><div class="r">${autres.map(p => `<button class="k" data-a="previens" data-n="${esc(p.nom)}">${prevenus.has(p.nom) ? '✅ ' + esc(p.nom) + ' est prévenu' : '📣 Inviter ' + esc(p.nom)}</button>`).join('')}</div>` : ''}
    <p id="ghMsg" style="color:#ffc93c" aria-live="polite">${esc(cacheMsg)}</p>${H ? `<button class="go" data-a="lance">▶ C’est parti !</button>` : ''}</div>`;
  if(el('gh').dataset.h !== h || !el('ghMsg')){ const y = (el('gh').querySelector('.ghm') || {}).scrollTop || 0; el('gh').classList.remove('jeu'); el('gh').innerHTML = h; el('gh').dataset.h = h; el('gh').querySelector('.ghm').scrollTop = y; } }
const prevenus = new Set();
async function previens(n){ prevenus.add(n); try{ await HL.api({ action:'ecrit', de:HL.moi(), a:n, texte:'🙈 Viens jouer à cache-cache ! Ouvre Ma Houma, puis touche « Jouer » (ou le bouton 🙈).' }); }catch(e){ prevenus.delete(n); msg(e.message); } if(G) salon(); }
function bilan(){
  const fin = G.phase === 'fin', J = G.j.slice().sort((a, b) => fin ? b.pts - a.pts : b.gain - a.gain), max = J[0][fin ? 'pts' : 'gain'];
  const quoi = j => fin ? '' : j.st === 'chercheur' && !j.aide ? '🔍 cherchait' : j.st === 'sauve' ? '🧱 a touché le mur' : j.st === 'gagne' ? `🏆 jamais trouvé${/^(Essil|Salma|Imen|Yasmine)/.test(j.nom) ? 'e' : ''} : ${esc((L.lieux[j.lieu] || {})[j.spot] || nomLieu(j.lieu))}` : '👀 trouvé' + (/^(Essil|Salma|Imen|Yasmine)/.test(j.nom) ? 'e' : '');
  const g = J.filter(j => j.pts === max && fin).map(j => j.nom), h = `${haut}<div class="ghm">${fin ? `<div style="position:relative;width:260px;height:250px">${figure(J[0].perso, 'joie', { x:130, y:240, k:.82 / CH[J[0].perso].k })}</div>` : ''}<h2>${fin ? (g.length > 1 ? '🤝 ' + g.map(esc).join(' et ') + ' à égalité !' : `🏆 ${esc(g[0])} gagne !`) : 'La manche est finie !'}</h2>
    <div class="ghg">${J.map(j => `<div class="${j[fin ? 'pts' : 'gain'] === max && max ? 'or' : ''}"><img src="${tetePerso(j.perso)}" alt=""><b>${esc(j.nom)}${j.bot ? ' 🤖' : ''}</b><div class="pt" style="all:unset;display:block;font-size:24px">${fin ? j.pts + ' pts' : '+' + j.gain}</div><small>${quoi(j)}</small></div>`).join('')}</div>
    ${fin ? `<p id="ghMsg">${G.hote ? '' : 'Celui qui a créé la partie peut la relancer.'}</p><div class="r">${G.hote ? '<button class="go" data-a="lance">🔁 On rejoue !</button>' : ''}<button class="b" data-a="quitte">✔ C’est fini</button></div>` : `<p>${G.tour < G.tours ? 'La manche suivante arrive…' : 'Les résultats arrivent…'}</p>`}</div>`;
  if(el('gh').dataset.h !== h || el('ghv')){ el('gh').classList.remove('jeu'); el('gh').innerHTML = h; el('gh').dataset.h = h; if(fin) say(g.length > 1 ? 'Égalité ! Bravo à tous.' : `${g[0]} gagne ! Bravo à tous.`); } sceneDe = ''; }
function aideGh(){ el('gh').classList.remove('jeu'); el('gh').innerHTML = `${haut}<div class="ghm">${titre}<div style="text-align:left;display:grid;gap:10px;font-size:18px;max-width:640px;line-height:1.35"><div>👀 L’un de vous ferme les yeux au <b>mur</b> et compte jusqu’à 25.</div><div>🙈 Les autres choisissent un <b>lieu</b>, puis touchent un <b>meuble</b> pour se cacher derrière.</div><div>🔍 Le chercheur va d’un lieu à l’autre et fouille. Quand ça <b>gigote</b>, il y a quelqu’un !</div><div>🧱 Bien caché ? Attends que la voie soit libre et <b>cours toucher le mur</b> : 3 points. Si le chercheur t’y attend, tu es attrapé.</div><div>📣 <b>Coucou !</b> donne 1 point, mais le chercheur entend d’où ça vient.</div><div>🤝 Trouvé ? Tu aides à chercher. Chacun cherche à son tour.</div></div><button class="go" data-a="menu">J’ai compris !</button></div>`; clearInterval(menuT);
  say('L’un ferme les yeux et compte. Les autres se cachent derrière un meuble. Si ça gigote, il y a quelqu’un ! Quand la voie est libre, cours toucher le mur.'); }

/* ---------- les invitations (elles arrivent avec « salut », toutes les 3 s) et le bouton ---------- */
function maj(P){ (P || []).forEach(p => { if(invites.has(p.code) || p.hote === HL.moi()) return; invites.add(p.code); if(code || (G && G.phase)) return; sfx.star(); HL.note(p.hote, `🙈 ${p.hote} joue à cache-cache dans la houma. Tu viens ?`, '🙈 Jouer !', () => rejoins(p.code), 30000); say(`${p.hote} joue à cache-cache. Tu viens ?`); }); }
const barre = el('bA4') || el('bAmis'); if(barre){ barre.insertAdjacentHTML('beforebegin', '<button class="tb" id="bGh" aria-label="Ghommidha : jouer à cache-cache">🙈</button>'); el('bGh').onclick = () => { sfx.tap(); menu(); }; }
DISC.push(['ghommidha', '🙈', 'Une partie de cache-cache']); stars && S && stars();
window.HLG = { maj, menu, seul, rejoins, cree, get G(){ return G; }, get code(){ return code; }, fais };
if(/[?&]ghommidha/.test(location.search)){ const t = setInterval(() => { if(player && S){ clearInterval(t); menu(); } }, 400); }
})();
