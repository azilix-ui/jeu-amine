/* Les Écuries d'Essil — le monde en 3D : l'écurie (depuis le 15/11, seulement pour voir le cheval harnaché) et les concours
   (CSO, cross, dressage ; et depuis le 15/11 : course contre d'autres chevaux, hunter noté sur le style, western barrel racing).
   createWorld(THREE, canvas, api) ; api = { sfx(nom), toast(msg), hud(obj), finish(resultat), pick(i), spot(evt), sparkle() } */
import { makeHorse } from './cheval.js';
import { charge, FAMILLE } from './modeles.js';
import { nomCavalier } from './cheval3d.js';
import { COAT, CHEVAUX } from './data.js';

export function createWorld(THREE, canvas, api){
  const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, powerPreference:'high-performance' });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .1, 600);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8f8266, 1.5)); const sun = new THREE.DirectionalLight(0xfff2d8, 1.7); sun.position.set(30, 60, 20); scene.add(sun);
  let mode = 'off', group = null, raf = 0, last = 0, W = 1, H = 1;
  const L = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color:c }, o || {}));
  const box = (p, w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); p.add(m); return m; };
  const cyl = (p, r1, r2, h, mat, x, y, z, seg = 10) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat); m.position.set(x, y, z); p.add(m); return m; };
  function label(txt, o = {}){ const c = document.createElement('canvas'); c.width = o.w || 256; c.height = o.h || 96; const g = c.getContext('2d');
    if(o.bg){ g.fillStyle = o.bg; g.beginPath(); g.roundRect(4, 4, c.width - 8, c.height - 8, 18); g.fill(); }
    g.font = `800 ${o.fs || 54}px "Baloo 2", Nunito, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = o.fg || '#fff'; if(o.stroke){ g.lineWidth = 8; g.strokeStyle = o.stroke; g.strokeText(txt, c.width / 2, c.height / 2 + 3); } g.fillText(txt, c.width / 2, c.height / 2 + 3, c.width - 20);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  function sprite(tex, w, h, x, y, z, parent, depth = true){ const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:tex, transparent:true, depthTest:depth })); s.scale.set(w, h, 1); s.position.set(x, y, z); (parent || group).add(s); return s; }
  function resize(){ const r = canvas.getBoundingClientRect(); W = Math.max(2, r.width); H = Math.max(2, r.height); renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
  addEventListener('resize', () => { if(mode !== 'off') resize(); });
  function clear(){ if(group){ scene.remove(group); group.traverse(o => { if(o.skeleton) o.skeleton.dispose(); if(o.geometry) o.geometry.dispose(); if(o.material){ if(o.material.map) o.material.map.dispose(); o.material.dispose(); } }); } group = new THREE.Group(); scene.add(group); }
  function stop(){ mode = 'off'; cancelAnimationFrame(raf); clear(); }
  function loop(t){ raf = requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; if(mode === 'stable') stableTick(dt); else if(mode === 'ride') rideTick(dt); renderer.render(scene, cam); }
  function start(m){ mode = m; resize(); cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop); }
  const v = new THREE.Vector3();
  /* 25/12 : les modèles 3D (le cheval et le cavalier qui joue, puis le reste de la famille sans attendre ; tous = on les attend, pour une course ou une balade à plusieurs). Sans réseau ou après 12 s, on garde l'ancien cheval : la partie démarre toujours. */
  const modeles = (nom, tous) => { const p = charge(THREE, ['cheval', nomCavalier(nom) || 'essil', ...(tous ? FAMILLE : [])]); p.then(() => charge(THREE, FAMILLE)).catch(() => {}); return Promise.race([p, new Promise(ok => setTimeout(ok, 12000))]).catch(() => {}); };
  const toScreen = o => { o.getWorldPosition(v).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, v.z]; };

  /* =====================================================================
     L'ÉCURIE
     ===================================================================== */
  const SW = 3.5; let ST = null;
  const blob = (draw) => { const c = document.createElement('canvas'); c.width = c.height = 64; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const TEX = {};
  function spotTex(kind){
    if(TEX[kind]) return TEX[kind];
    const R = (a, b) => a + Math.random() * (b - a);
    return TEX[kind] = blob(g => {
      const blobs = (col, n, r) => { g.fillStyle = col; for(let i = 0; i < n; i++){ g.beginPath(); g.ellipse(32 + R(-14, 14), 32 + R(-12, 12), R(r * .6, r), R(r * .5, r), R(0, 3), 0, 7); g.fill(); } };
      if(kind === 'boue'){ blobs('#4a3120', 7, 13); blobs('#6b4a30', 4, 7); }
      else if(kind === 'poussiere'){ blobs('rgba(214,196,160,.75)', 8, 12); blobs('rgba(240,230,205,.8)', 6, 5); }
      else if(kind === 'terne'){ g.strokeStyle = 'rgba(120,120,120,.85)'; g.lineWidth = 3; for(let i = 0; i < 9; i++){ g.beginPath(); g.moveTo(R(10, 54), R(10, 54)); g.lineTo(R(10, 54), R(10, 54)); g.stroke(); } blobs('rgba(150,150,150,.35)', 4, 14); }
      else if(kind === 'yeux'){ blobs('#d8c76a', 3, 8); blobs('#f1e7a8', 2, 4); }
      else if(kind === 'noeud'){ g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); for(let a = 0; a < 16; a += .4) g.lineTo(32 + Math.cos(a) * (4 + a), 32 + Math.sin(a * 1.3) * (3 + a)); g.stroke(); g.strokeStyle = '#7a5a3a'; g.lineWidth = 2.5; g.stroke(); }
      else if(kind === 'pied'){ blobs('#3a2a1e', 6, 11); g.fillStyle = '#8a8a8a'; g.beginPath(); g.arc(26, 30, 4, 0, 7); g.fill(); g.beginPath(); g.arc(40, 38, 3, 0, 7); g.fill(); }
      else if(kind === 'corne'){ g.fillStyle = 'rgba(190,180,165,.9)'; g.beginPath(); g.ellipse(32, 34, 18, 12, 0, 0, 7); g.fill(); g.strokeStyle = '#7d7468'; g.lineWidth = 2; for(let i = 0; i < 4; i++){ g.beginPath(); g.moveTo(20 + i * 8, 26); g.lineTo(18 + i * 8, 42); g.stroke(); } }
      else if(kind === 'etoile'){ g.fillStyle = '#fff6b0'; g.beginPath(); for(let i = 0; i < 8; i++){ const a = i * Math.PI / 4, r = i % 2 ? 7 : 28; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.fill(); }
      else if(kind === 'coeur'){ g.font = '48px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('💛', 32, 36); }
    });
  }
  const NEED = { pied:'curepied', corne:'graisse', boue:'etrille', poussiere:'bouchon', terne:'brossedouce', yeux:'eponge', noeud:'peigne' };
  function spawnSpots(h, level){
    const S = [], add = (kind, a, size = .34) => { const o = h.anchors[a]; if(!o) return; const sp = sprite(spotTex(kind), size, size, 0, 0, 0, o, false); sp.renderOrder = 5; S.push({ kind, need:NEED[kind], a, o, sp, hp:1, size }); };
    if(level <= 0) return S;
    [0, 1, 2, 3].forEach(i => add('pied', 'sabot' + i, .26));
    ['epaule', 'croupe', 'flanc', 'cuisse', 'dos'].slice(0, Math.max(2, Math.ceil(level * 5))).forEach(a => add('boue', a, .42));
    if(level > .35){ add('poussiere', 'canon', .26); add('poussiere', 'jarret', .26); }
    add('terne', 'encolure', .4); add('terne', 'chanfrein', .24); add('yeux', 'oeil', .16); add('yeux', 'naseau', .16);
    add('noeud', 'criniere1', .28); add('noeud', 'criniere2', .28); add('noeud', 'queue', .32);
    return S;
  }
  // list : [{ def, eq, dirt (0..1) }]
  function openStable(list, o = {}){
    clear(); scene.background = new THREE.Color('#e9d9b5'); scene.fog = null;
    const n = list.length, x0 = -SW / 2, x1 = (n - 1) * SW + SW / 2, wood = L('#9a6a3c'), dark = L('#6e4a28'), straw = L('#e2c56f');
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 + 30, 30), L('#cdb98e')); fl.rotation.x = -Math.PI / 2; fl.position.set((x0 + x1) / 2, 0, 4); group.add(fl);
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 3.6), straw); bed.rotation.x = -Math.PI / 2; bed.position.set((x0 + x1) / 2, .02, -.9); group.add(bed);
    box(group, x1 - x0 + 30, 5, .3, L('#b98a55'), (x0 + x1) / 2, 2.5, -2.9);
    for(let k = 0; k < (x1 - x0 + 30) / .9; k++) box(group, .04, 5, .05, dark, x0 - 15 + k * .9, 2.5, -2.73);
    box(group, x1 - x0 + 30, .35, 1.2, dark, (x0 + x1) / 2, 3.6, -2.3);
    const horses = [];
    for(let i = 0; i <= n; i++){ const x = x0 + i * SW; box(group, .14, 1.7, 3.4, wood, x, .85, -1.1); box(group, .2, 3.6, .2, dark, x, 1.8, .6); box(group, .1, .1, 3.4, dark, x, 1.72, -1.1); }
    list.forEach((it, i) => {
      const x = i * SW, h = makeHorse(THREE, it.def, COAT[it.def.robe]); h.root.position.set(x, 0, -.75); h.root.rotation.y = -Math.PI / 2; group.add(h.root);
      h.setEquip(it.eq, { tack:false }); h.item = it; h.spots = []; horses.push(h);
      sprite(label(it.def.n, { bg:'#5a3a1e', fg:'#ffe9a8', fs:50 }), 1.2, .45, x, 2.72, .72);
      box(group, .9, .7, .5, L('#7a5530'), x + 1.15, .35, -2.3); box(group, .8, .14, .4, straw, x + 1.15, .72, -2.3);                        // mangeoire
      cyl(group, .22, .18, .34, L('#3f6fb5'), x - 1.2, .17, -2.2);                                                                           // seau
      box(group, .9, .9, .06, L('#bfe4ff'), x, 2.6, -2.72); box(group, 1, .08, .1, dark, x, 2.6, -2.7); box(group, .08, 1, .1, dark, x, 2.6, -2.7);   // fenêtre
    });
    ST = { list, horses, sel:-1, camX:o.at != null ? o.at * SW : 0, tx:o.at != null ? o.at * SW : 0, zoom:0, tool:null, eat:0, harn:false, fx:[], x0:0, x1:(n - 1) * SW };
    start('stable'); stableCam(1);
    if(o.select != null) select(o.select);
  }
  function fitDist(width, height){ const vf = cam.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * cam.aspect); return Math.max(width / 2 / Math.tan(hf / 2), height / 2 / Math.tan(vf / 2)); }
  function stableCam(k){
    const s = ST; if(!s) return; const sel = s.sel >= 0 ? s.horses[s.sel] : null, t = sel ? sel.def.t : 1;
    const d = sel ? fitDist(3.5 * t, 3.5 * t) + 1.1 : fitDist(Math.min(cam.aspect < 1 ? 1.25 : 2.2, s.list.length) * SW + .4, 4.2) + 1, y = sel ? 1.2 * t : 1.7, ly = sel ? .72 * t : 1.15;
    s.camX += (s.tx - s.camX) * k; s.d = (s.d || d) + (d - (s.d || d)) * k; s.y = (s.y || y) + (y - (s.y || y)) * k; s.ly = (s.ly || ly) + (ly - (s.ly || ly)) * k;
    cam.position.set(s.camX, s.y, -.75 + s.d); cam.lookAt(s.camX, s.ly, -.75);
  }
  function select(i){ const s = ST; if(!s) return; s.sel = i; if(i >= 0){ s.tx = i * SW; const h = s.horses[i]; if(!h.spots.length && h.item.dirt > .02) h.spots = spawnSpots(h, h.item.dirt); } }
  function harness(on){ const s = ST; if(!s || s.sel < 0) return; s.harn = on; const h = s.horses[s.sel]; h.setEquip(h.item.eq, { tack:on }); h.spots.forEach(p => p.sp.visible = !on); }
  function refreshEquip(){ const s = ST; if(!s || s.sel < 0) return; const h = s.horses[s.sel]; h.setEquip(h.item.eq, { tack:s.harn }); }
  function fx(kind, o, n = 5){ const s = ST; for(let i = 0; i < n; i++){ o.getWorldPosition(v); const sp = sprite(spotTex(kind), .16, .16, v.x + (Math.random() - .5) * .3, v.y + (Math.random() - .5) * .3, v.z + .3, group, false); sp.renderOrder = 9; s.fx.push({ sp, t:0, vy:.5 + Math.random() * .6, vx:(Math.random() - .5) * .5 }); } }
  function stableTick(dt){
    const s = ST; stableCam(Math.min(1, dt * 6));
    s.horses.forEach((h, i) => h.update(dt, { gait:0, eat:i === s.sel && s.eat > 0 }));
    if(s.eat > 0) s.eat -= dt;
    for(let i = s.fx.length - 1; i >= 0; i--){ const f = s.fx[i]; f.t += dt; f.sp.position.y += f.vy * dt; f.sp.position.x += f.vx * dt; f.sp.material.opacity = Math.max(0, 1 - f.t / .9); f.sp.scale.setScalar(.16 + f.t * .12); if(f.t > .9){ group.remove(f.sp); f.sp.material.dispose(); s.fx.splice(i, 1); } }
  }
  // gestes : en vue d'ensemble on glisse pour se promener et on touche un cheval ; en soin, on frotte
  const PT = { down:false, x:0, y:0, moved:0, hint:0, pet:0 };
  canvas.addEventListener('pointerdown', e => { if(mode !== 'stable') return; e.preventDefault(); try{ canvas.setPointerCapture(e.pointerId); }catch(_){} PT.down = true; PT.x = e.clientX; PT.y = e.clientY; PT.moved = 0; });
  canvas.addEventListener('pointermove', e => {
    if(mode !== 'stable' || !PT.down) return; const s = ST, dx = e.clientX - PT.x, dy = e.clientY - PT.y, mv = Math.hypot(dx, dy); PT.x = e.clientX; PT.y = e.clientY; PT.moved += mv;
    if(s.sel < 0){ s.tx = Math.max(s.x0, Math.min(s.x1, s.tx - dx * (s.d || 10) / W * 1.1)); return; }
    if(!s.tool || s.harn) return; const h = s.horses[s.sel], r = canvas.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, reach = Math.max(34, W * .05);
    let hit = false, wrong = null;
    h.spots.forEach(p => { if(p.hp <= 0) return; const [sx, sy] = toScreen(p.o); if(Math.hypot(sx - px, sy - py) > reach) return;
      if(p.need !== s.tool){ wrong = wrong || p; return; } hit = true; p.hp -= mv / (W * .42); p.sp.material.opacity = .25 + .75 * Math.max(0, p.hp); if(Math.random() < .25) fx(p.kind === 'boue' || p.kind === 'pied' ? 'poussiere' : 'etoile', p.o, 1);
      if(p.hp <= 0){ const next = p.kind === 'boue' ? 'poussiere' : p.kind === 'pied' ? 'corne' : null; fx('etoile', p.o, 6);
        if(next){ p.kind = next; p.need = NEED[next]; p.hp = 1; p.sp.material.map = spotTex(next); p.sp.material.opacity = 1; p.sp.material.needsUpdate = true; } else { p.o.remove(p.sp); p.sp.material.dispose(); }
        api.spot({ done:p, left:h.spots.filter(q => q.hp > 0).length, horse:h.item }); } });
    if(hit) api.sfx('brosse');
    else if(wrong && performance.now() - PT.hint > 2200){ PT.hint = performance.now(); api.spot({ wrong:wrong.kind, need:wrong.need, tool:s.tool }); }
    else if(!wrong && !h.spots.some(q => q.hp > 0)){ const [sx, sy] = toScreen(h.anchors.flanc); if(Math.hypot(sx - px, sy - py) < W * .22){ PT.pet += mv; if(PT.pet > W * .9){ PT.pet = 0; fx('coeur', h.anchors.dos, 1); api.spot({ pet:true, horse:h.item }); } if(Math.random() < .12) fx('etoile', h.anchors.flanc, 1); api.sfx('brosse'); } }
  });
  const up = e => { if(mode !== 'stable' || !PT.down) return; PT.down = false; const s = ST; if(s.sel >= 0 || PT.moved > 14) return;
    const r = canvas.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top; let best = -1, bd = 1e9; s.horses.forEach((h, i) => { const [sx, sy] = toScreen(h.anchors.flanc), d = Math.hypot(sx - px, (sy - py) * .7); if(d < bd){ bd = d; best = i; } });
    if(best >= 0 && bd < W * .2) api.pick(best); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', () => { PT.down = false; });
  function feed(){ const s = ST; if(!s || s.sel < 0) return; s.eat = 2.2; }
  const spotsLeft = () => { const s = ST; if(!s || s.sel < 0) return {}; const c = {}; s.horses[s.sel].spots.forEach(p => { if(p.hp > 0) c[p.need] = (c[p.need] || 0) + 1; }); return c; };

  /* =====================================================================
     LES CONCOURS
     ===================================================================== */
  let R = null;
  const fwd = a => [Math.sin(a), Math.cos(a)];
  function tree(x, z, s = 1){ cyl(group, .25 * s, .35 * s, 2.2 * s, L('#7a5a3a'), x, 1.1 * s, z, 6); const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.9 * s, 0), L(['#3f8f4a', '#4fa055', '#357f45'][Math.floor(Math.random() * 3)])); c.position.set(x, 3.4 * s, z); c.rotation.y = Math.random() * 3; group.add(c); }
  function fence(x0, z0, x1, z1, col = '#ffffff', h = 1.1){ const len = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), m = L(col); [h, h * .55].forEach(y => { const r = box(group, .08, .1, len, m, (x0 + x1) / 2, y, (z0 + z1) / 2); r.rotation.y = a; }); const n = Math.ceil(len / 4); for(let i = 0; i <= n; i++) box(group, .12, h + .1, .12, m, x0 + (x1 - x0) * i / n, (h + .1) / 2, z0 + (z1 - z0) * i / n); }
  function stripeTex(c1, c2){ return blob(g => { for(let i = 0; i < 8; i++){ g.fillStyle = i % 2 ? c1 : c2; g.fillRect(0, i * 8, 64, 8); } }); }
  const POLE = [['#e8333a', '#ffffff'], ['#1f6fd8', '#ffffff'], ['#2f9e44', '#ffffff'], ['#ffc928', '#1f3c88'], ['#8a4fd8', '#ffffff'], ['#ff7a1a', '#ffffff']];
  /* Les obstacles décorés (21/11, demandé par Essil) : chaque obstacle de CSO a son thème, comme dans les vrais concours.
     Les décorations restent sous la barre du haut et sur les côtés : elles ne changent rien au saut. */
  const DECO_TEX = {};
  function decoTex(k){ if(DECO_TEX[k]) return DECO_TEX[k]; const t = blob(g => {
      if(k === 'brique'){ g.fillStyle = '#e9e1d2'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#b5482e'; for(let r = 0; r < 8; r++) for(let c = -1; c < 4; c++) g.fillRect(c * 20 + (r % 2 ? 10 : 0) + 1, r * 8 + 1, 18, 6); }
      else if(k === 'zellige'){ g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, 64, 64); const C = ['#1f6fd8', '#2f9e44', '#e0a21b', '#c8412f']; for(let y = 0; y < 4; y++) for(let x = 0; x < 4; x++){ g.fillStyle = C[(x + y) % 4]; g.save(); g.translate(x * 16 + 8, y * 16 + 8); g.rotate(Math.PI / 4); g.fillRect(-5, -5, 10, 10); g.restore(); } g.strokeStyle = '#1c2340'; g.lineWidth = 1; for(let i = 0; i <= 64; i += 16){ g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); } }
      else if(k === 'planche'){ g.fillStyle = '#1f3c88'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ffd23f'; for(let x = 6; x < 64; x += 16){ g.beginPath(); for(let j = 0; j < 10; j++){ const a = j * Math.PI / 5 - Math.PI / 2, r = j % 2 ? 2.5 : 6; g.lineTo(x + Math.cos(a) * r, 32 + Math.sin(a) * r * 3); } g.fill(); } g.fillStyle = '#d7263d'; g.fillRect(0, 0, 64, 6); g.fillRect(0, 58, 64, 6); }
      else if(k === 'haie'){ g.fillStyle = '#2f6b33'; g.fillRect(0, 0, 64, 64); for(let i = 0; i < 160; i++){ g.fillStyle = ['#3f8f4a', '#4fa055', '#2a5f2d', '#5cb25f'][i % 4]; g.beginPath(); g.arc(Math.random() * 64, Math.random() * 64, 2 + Math.random() * 3, 0, 7); g.fill(); } }
      else if(k === 'kilim'){ g.fillStyle = '#b5482e'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#1c1c1c'; for(let x = 0; x < 64; x += 16){ g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 8, 16); g.lineTo(x + 16, 32); g.lineTo(x + 8, 48); g.fill(); } g.fillStyle = '#f2b632'; for(let x = 0; x < 64; x += 16){ g.beginPath(); g.moveTo(x + 4, 32); g.lineTo(x + 8, 24); g.lineTo(x + 12, 32); g.lineTo(x + 8, 40); g.fill(); } g.fillStyle = '#f7f3ea'; g.fillRect(0, 4, 64, 4); g.fillRect(0, 56, 64, 4); } });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; return DECO_TEX[k] = t; }
  function fleurs(g, x, z, w, cols){ box(g, w, .32, .45, L('#7a5230'), x, .16, z); const n = Math.max(3, Math.round(w / .22));
    for(let k = 0; k < n; k++){ const f = new THREE.Mesh(new THREE.IcosahedronGeometry(.12 + Math.random() * .05, 0), L(k % 3 === 2 ? '#3f8f4a' : cols[k % cols.length])); f.position.set(x - w / 2 + .1 + k * (w - .2) / (n - 1), .38 + Math.random() * .08, z + (Math.random() - .5) * .2); g.add(f); } }
  function jarre(g, x, z, col){ const c = cyl(g, .2, .14, .5, L(col), x, .25, z, 10); const v = new THREE.Mesh(new THREE.SphereGeometry(.26, 12, 8), L(col)); v.scale.y = .9; v.position.set(x, .38, z); g.add(v); cyl(g, .1, .14, .14, L(col), x, .66, z, 10); const f = new THREE.Mesh(new THREE.IcosahedronGeometry(.22, 0), L('#d7263d')); f.position.set(x, .82, z); g.add(f); return c; }
  function palmier(g, x, z){ cyl(g, .22, .18, .4, L('#c96a3a'), x, .2, z, 10); cyl(g, .05, .07, 1.3, L('#8a6a40'), x, 1.05, z, 6); for(let k = 0; k < 6; k++){ const f = new THREE.Mesh(new THREE.ConeGeometry(.08, .9, 4), L('#3f8f4a')); f.position.set(x + Math.cos(k) * .32, 1.62, z + Math.sin(k) * .32); f.rotation.set(Math.sin(k) * 1.2, 0, -Math.cos(k) * 1.2); g.add(f); } }
  function aile(g, s, w, h, dz, texK){ const m = new THREE.MeshLambertMaterial({ map:decoTex(texK) }); const p = box(g, .1, h + .5, .9, m, s * (w / 2 + .6), (h + .5) / 2, dz); p.rotation.y = Math.PI / 2; box(g, .14, .1, 1, L('#f4f4f4'), s * (w / 2 + .6), h + .55, dz).rotation.y = Math.PI / 2; }
  function decore(g, o, i, planes){
    const w = o.w, h = o.h, th = i % 6, dz = planes[planes.length - 1], z0 = planes[0];
    if(th === 0){ fleurs(g, 0, z0 - .35, w * .9, ['#e8333a', '#ffd23f', '#ff7ad1']); [1, -1].forEach(s => aile(g, s, w, h, z0, 'zellige')); }
    else if(th === 1){ const m = box(g, w * .96, Math.min(h * .45, .55), .3, new THREE.MeshLambertMaterial({ map:decoTex('brique') }), 0, Math.min(h * .45, .55) / 2, z0); m.material.map.repeat.set(3, 1); [1, -1].forEach(s => jarre(g, s * (w / 2 + .9), z0, '#c96a3a')); }
    else if(th === 2){ const m = box(g, w * .96, .34, .06, new THREE.MeshLambertMaterial({ map:decoTex('planche') }), 0, Math.min(h * .35, .45), z0 - .08); m.material.map.repeat.set(2, 1); [1, -1].forEach(s => palmier(g, s * (w / 2 + 1), z0)); }
    else if(th === 3){ box(g, w * .9, Math.min(h * .4, .5), .55, new THREE.MeshLambertMaterial({ map:decoTex('haie') }), 0, Math.min(h * .4, .5) / 2, (z0 + dz) / 2); fleurs(g, 0, dz + .45, w * .8, ['#ffffff', '#ffd23f']); [1, -1].forEach(s => aile(g, s, w, h, z0, 'kilim')); }
    else if(th === 4){ [1, -1].forEach(s => { jarre(g, s * (w / 2 + .85), z0 - .3, '#1f6fd8'); jarre(g, s * (w / 2 + .85), z0 + .4, '#f7f3ea'); }); fleurs(g, 0, z0 - .35, w * .7, ['#8a4fd8', '#ff7ad1', '#ffffff']); }
    else { const m = box(g, w * .96, .3, .06, new THREE.MeshLambertMaterial({ map:decoTex('kilim') }), 0, Math.min(h * .3, .4), z0 - .08); m.material.map.repeat.set(3, 1); [1, -1].forEach(s => { aile(g, s, w, h, z0, 'brique'); fleurs(g, s * (w / 2 + .9), z0 - .5, .9, ['#e8333a', '#ffffff']); }); }
  }
  // un obstacle : { x, z, a (sens du passage), w, h, type }
  function buildObstacle(o, i){
    const g = new THREE.Group(); g.position.set(o.x, 0, o.z); g.rotation.y = o.a; group.add(g); o.g = g; o.bars = [];
    if(o.type === 'tonneau'){ const t = cyl(g, .45, .42, .95, new THREE.MeshLambertMaterial({ map:stripeTex('#1f6fd8', '#ffffff') }), 0, .475, 0, 14); o.bar = t; o.num = sprite(label(String(i + 1), { bg:'#7a3b12', fs:64, w:96, h:96 }), .8, .8, 0, 1.9, 0, g); return; }
    if(o.type === 'balise'){ [1, -1].forEach(s => { cyl(g, .06, .06, 1.6, L('#ffffff'), s * o.w / 2, .8, 0, 6); const f = new THREE.Mesh(new THREE.ConeGeometry(.18, .4, 4), L(s > 0 ? '#ffffff' : '#e8333a')); f.position.set(s * o.w / 2, 1.75, 0); g.add(f); }); return; }
    const w = o.w, flag = (x, col) => { const f = new THREE.Mesh(new THREE.ConeGeometry(.16, .4, 4), L(col)); f.position.set(x, Math.max(1.9, o.h + .95), 0); g.add(f); };
    // vu par le cavalier qui arrive : le fanion rouge est à sa droite (côté -X local), le blanc à sa gauche
    if(o.type === 'vertical' || o.type === 'oxer'){
      const cols = o.rustique ? [['#7a5a32', '#d9c79e'], ['#3f6b35', '#e8e0c8'], ['#8a6a40', '#f2eadb']][i % 3] : POLE[i % POLE.length], tex = stripeTex(cols[0], cols[1]); tex.wrapT = THREE.RepeatWrapping;
      const planes = o.type === 'oxer' ? [-.45, .45] : [0];
      planes.forEach(dz => { [1, -1].forEach(s => { box(g, .16, o.h + .7, .16, L('#f4f4f4'), s * (w / 2 + .1), (o.h + .7) / 2, dz); box(g, .5, .08, .5, L(cols[0]), s * (w / 2 + .1), .04, dz); });
        const n = Math.max(1, Math.round(o.h / .32)); for(let k = 0; k < n; k++){ const y = o.h - k * (o.h / n); const b = cyl(g, .05, .05, w, new THREE.MeshLambertMaterial({ map:tex }), 0, y, dz, 8); b.rotation.z = Math.PI / 2; if(k === 0) o.bars.push(b); } });
      if(!o.rustique) decore(g, o, i, planes);
    } else if(o.type === 'tronc'){ const b = cyl(g, o.h / 2, o.h / 2, w, L('#7a5230'), 0, o.h / 2, 0, 10); b.rotation.z = Math.PI / 2; [1, -1].forEach(s => cyl(g, o.h / 2 + .01, o.h / 2 + .01, .06, L('#d9b98a'), s * w / 2, o.h / 2, 0, 10).rotation.z = Math.PI / 2); }
    else if(o.type === 'haie'){ box(g, w, o.h * .5, .5, L('#7a5230'), 0, o.h * .25, 0); box(g, w, o.h * .55, .7, L('#3f8f4a'), 0, o.h * .75, 0); }
    else if(o.type === 'stere'){ for(let r = 0; r < 3; r++) for(let k = 0; k < Math.floor(w / .34) - r; k++) { const b = cyl(g, o.h / 6, o.h / 6, .9, L(k % 2 ? '#8a5f38' : '#a07040'), -w / 2 + .2 + r * .17 + k * .34, o.h / 6 + r * o.h / 3.4, 0, 7); b.rotation.x = Math.PI / 2; } }
    else if(o.type === 'table'){ box(g, w, o.h, 1.4, L('#8a5f38'), 0, o.h / 2, .5); box(g, w + .1, .1, 1.5, L('#b98a55'), 0, o.h + .04, .5); }
    else if(o.type === 'sol'){ [-.9, 0, .9].forEach(dz => { const b = cyl(g, .06, .06, w, new THREE.MeshLambertMaterial({ map:stripeTex('#e8333a', '#ffffff') }), 0, .07, dz, 8); b.rotation.z = Math.PI / 2; }); }
    else if(o.type === 'gue'){ const p = new THREE.Mesh(new THREE.PlaneGeometry(w + 6, 12), new THREE.MeshLambertMaterial({ color:'#5fb6e8', transparent:true, opacity:.85 })); p.rotation.x = -Math.PI / 2; p.position.set(0, .03, 3); g.add(p); [1, -1].forEach(s => box(g, .12, 1.9, .12, L('#f4f4f4'), s * w / 2, .95, 0)); }
    else if(o.type === 'fin'){ [1, -1].forEach(s => box(g, .14, 3, .14, L('#f4f4f4'), s * w / 2, 1.5, 0)); const b = box(g, w, .5, .06, new THREE.MeshLambertMaterial({ map:label('ARRIVÉE', { bg:'#1f3c88', fs:60, w:512, h:96 }) }), 0, 2.9, 0); }
    if(o.rustique){ [1, -1].forEach(s => { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.55, 0), L('#3f7f3a')); b.position.set(s * (w / 2 + .6), .45, 0); g.add(b); }); }
    if(o.type !== 'fin'){ flag(-(w / 2 + .1), '#e8333a'); flag(w / 2 + .1, '#ffffff'); o.num = sprite(label(o.lab || String(i + 1), { bg:o.lab && o.lab[0] === 'D' ? '#1f9a6b' : '#1c2340', fs:o.lab && o.lab.length > 1 ? 54 : 64, w:96, h:96 }), .9, .9, 0, Math.max(2.6, o.h + 1.7), 0, g); }
  }
  /* 10/12 : les décors « en vrai » autour des concours (photos ComfyUI, essil/khayl/img/pano_*.webp) : un grand cylindre
     tout autour de la piste, l'horizon à hauteur des yeux ; l'herbe et le sable de la carrière ont une vraie texture. */
  const DECOR = new URL('../khayl/img/', import.meta.url).href, TX = {};
  function tex(nom, rep){ const k = nom + rep; if(!TX[k]){ const t = new THREE.TextureLoader().load(DECOR + nom + '.webp'); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4; TX[k] = t; } return TX[k]; }
  const LT = (nom, rep, teinte) => new THREE.MeshLambertMaterial({ color:teinte || '#ffffff', map:tex(nom, rep) });
  function pano(nom, R = 200){ const t = tex(nom, 1); t.repeat.set(-3, 1);   // -3 : vu de l'intérieur, l'image n'est pas à l'envers
    t.wrapT = THREE.ClampToEdgeWrapping;
    const haut = 2 * Math.PI * R / 3 / 1.825; if(scene.fog){ scene.fog.near = R * .7; scene.fog.far = R * 1.8; } const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, haut, 64, 1, true), new THREE.MeshBasicMaterial({ map:t, side:THREE.BackSide, fog:false }));
    m.position.y = 3; m.rotation.y = Math.random() * 6.28; m.userData.garde = true; m.userData.pano = true; group.add(m); return m; }
  function grass(size, col = '#7fbf5f'){ const p = new THREE.Mesh(new THREE.PlaneGeometry(size, size), col === '#c9b27a' ? L(col) : LT('t_herbe', size / 6, '#e8f5dc')); p.rotation.x = -Math.PI / 2; group.add(p); }
  function rect(w, d, col, y = .02, x = 0, z = 0){ const sable = col === '#e3cf9f' || col === '#d9b47a'; const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), sable ? LT('t_sable', 1, col === '#d9b47a' ? '#f0d2a0' : '#ffffff') : L(col)); if(sable){ p.material.map = p.material.map.clone(); p.material.map.repeat.set(w / 8, d / 8); p.material.map.needsUpdate = true; } p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); group.add(p); return p; }

  const CSO = [[-10, -14, 1.5708, 'vertical'], [12, -14, 1.5708, 'oxer'], [25, 0, 0, 'vertical'], [10, 14, -1.5708, 'vertical'], [-10, 8, -2.2, 'oxer'], [-22, -7, 3.1416, 'vertical'], [-9, -3, .35, 'vertical'], [0, 11, 1.0, 'oxer'], [15, 6, 2.4, 'vertical'], [25, -11, 3.1416, 'oxer'], [1, -20, -1.5708, 'oxer'], [-21, 17, 1.5708, 'vertical'], [21, 19, 1.5708, 'oxer']];   // 10/12 : 3 de plus pour les cours plus longs de Khayl
  function courseCSO(ep){
    scene.background = new THREE.Color('#aee0ff'); scene.fog = new THREE.Fog('#aee0ff', 90, 220); grass(500); rect(90, 64, '#e3cf9f'); pano('pano_club');   // 20/12 (Essil) : une plus grande carrière, 90 × 64 m
    fence(-45, -32, 45, -32); fence(45, -32, 45, 32); fence(45, 32, -45, 32); fence(-45, 32, -45, -32);
    for(let i = 0; i < 40; i++){ const a = i / 40 * 6.283, r = 62 + Math.random() * 30; tree(Math.cos(a) * r * 1.2, Math.sin(a) * r, .9 + Math.random() * .8); }
    for(let i = 0; i < 3; i++) for(let k = 0; k < 12; k++) box(group, 1.6, .5, 1, L(['#d7263d', '#1f3c88', '#ffc928'][(i + k) % 3]), -18 + k * 3.2, .5 + i * .7, 35 + i * 1.2);   // la tribune
    const n = Math.min(ep.nb, CSO.length), h0 = ep.h0 || ep.h, haut = i => n > 1 ? h0 + (ep.h - h0) * i / (n - 1) : ep.h;   // 06/12 : de plus en plus haut
    const obs = CSO.slice(0, n).map(([x, z, a, type], i) => ({ x, z, a, type, w:3.6, h:+(haut(i) * (type === 'oxer' ? .95 : 1)).toFixed(2), lab:String(i + 1) }));
    // 06/12 (Khayl) : la détente avant le parcours : des barres au sol, un petit croisillon, un petit vertical
    if(ep.detente){ obs.unshift({ x:-29, z:-12, a:0, type:'sol', w:3.2, h:.12, lab:'D1' }, { x:-29, z:-3, a:0, type:'vertical', w:3.2, h:+(h0 * .7).toFixed(2), lab:'D2', det:true }, { x:-29, z:6, a:0, type:'vertical', w:3.2, h:+h0.toFixed(2), lab:'D3', det:true });
      return { obs, start:[-29, -21, 0], bounds:[-44, 44, -31, 31], opt:n * 6.2 + 34, kind:'cso' }; }
    return { obs, start:[-29, -19, 1.5708], bounds:[-44, 44, -31, 31], opt:n * 6.2 + 12, kind:'cso' };
  }
  function courseCross(ep){
    scene.background = new THREE.Color('#b9e3ff'); scene.fog = new THREE.Fog('#b9e3ff', 110, 300); grass(900, '#86c463'); pano('pano_campagne', 280);
    // 06/12 (Khayl, demande d'Essil : « le cross ne pas faire la même chose ») : 4 tracés et 4 suites d'obstacles
    const V = [[82, 60, 16, 3, 12, 2, 1, ['tronc', 'haie', 'stere'], .5], [95, 55, 10, 2, 18, 3, -1, ['haie', 'table', 'tronc', 'stere'], .33], [75, 70, 20, 4, 8, 2, 1, ['stere', 'tronc', 'table', 'haie'], .66], [100, 50, 14, 3, 14, 1, -1, ['table', 'stere', 'haie', 'tronc'], .4]][(ep.var || 0) % 4];
    const P = t => [Math.cos(t) * (V[0] + V[2] * Math.sin(V[3] * t)), V[6] * Math.sin(t) * (V[1] + V[4] * Math.cos(V[5] * t))], types = V[7];
    const obs = []; const n = ep.nb, gue = Math.floor(n * V[8]), gue2 = n >= 12 ? Math.floor(n * .85) : -1;
    for(let i = 0; i < n; i++){ const t = -1.9 + (i + 1) / (n + 1.2) * 6.0, [x, z] = P(t), [x2, z2] = P(t + .02), a = Math.atan2(x2 - x, z2 - z), type = i === gue || i === gue2 ? 'gue' : types[i % types.length]; obs.push({ x, z, a, type, w:type === 'gue' ? 7 : 4.6, h:type === 'gue' ? 0 : ep.h * (type === 'tronc' ? .9 : type === 'table' ? .95 : 1) }); }
    for(let k = 0; k < 220; k++){ const t = -1.9 + k / 220 * 6.1, [x, z] = P(t); if(k % 2 === 0){ const d = new THREE.Mesh(new THREE.CircleGeometry(1.5, 8), L('#9fd07a')); d.rotation.x = -Math.PI / 2; d.position.set(x, .015, z); group.add(d); } }
    for(let i = 0; i < 150; i++){ const x = (Math.random() - .5) * 320, z = (Math.random() - .5) * 260; let ok = true; for(let k = 0; k < 60; k++){ const [px, pz] = P(-1.9 + k / 60 * 6.1); if(Math.hypot(px - x, pz - z) < 11){ ok = false; break; } } if(ok) tree(x, z, .9 + Math.random() * 1.2); }
    const [sx, sz] = P(-1.9), [sx2, sz2] = P(-1.88);
    return { obs, start:[sx, sz, Math.atan2(sx2 - sx, sz2 - sz)], bounds:[-170, 170, -140, 140], opt:(ep.id === 'cross3' ? 78 : ep.id === 'cross2' ? 88 : 100), kind:'cross' };
  }
  // la balade (04/12, Khayl) : le chemin du cross sans obstacle, des balises à suivre et un gué ; on prend son temps
  function courseBalade(ep){
    const c = courseCross({ id:'balade', nb:ep.nb || 8, h:0 }); c.obs = c.obs.map(o => o.type === 'gue' ? o : Object.assign(o, { type:'balise', w:7, h:0 })); c.obs[c.obs.length - 1].type = 'fin'; c.kind = 'balade'; c.opt = 999; return c; }
  // 20/12 (Essil) : la balade à la plage. Le sable, la mer à droite, des palmiers ; des balises le long de l'eau, on prend son temps
  const plageX = z => 8 + 7 * Math.sin(z / 34) + 4 * Math.sin(z / 13);
  function coursePlage(ep){
    scene.background = new THREE.Color('#9fd8ff'); scene.fog = new THREE.Fog('#9fd8ff', 120, 320); pano('pano_plage', 260);
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), LT('t_sable', 60, '#f6e2b8')); sol.rotation.x = -Math.PI / 2; group.add(sol);
    const mer = new THREE.Mesh(new THREE.PlaneGeometry(400, 700), new THREE.MeshLambertMaterial({ color:'#2f9fd0', transparent:true, opacity:.92 })); mer.rotation.x = -Math.PI / 2; mer.position.set(232, .05, 0); group.add(mer);
    for(let z = -330; z < 330; z += 3){ const w = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.2), L('#ffffff')); w.rotation.x = -Math.PI / 2; w.position.set(31 + Math.sin(z * .3) * .8, .06, z); group.add(w); w.userData.vague = z; }
    const mouille = new THREE.Mesh(new THREE.PlaneGeometry(10, 700), L('#d9be8c')); mouille.rotation.x = -Math.PI / 2; mouille.position.set(26, .03, 0); group.add(mouille);
    const tronc = L('#8a6a40'), feuille = L('#3f8f4a');
    for(let i = 0; i < 70; i++){ const z = -300 + i * 9 + Math.random() * 5, x = -16 - Math.random() * 40, hh = 6 + Math.random() * 4, pg = new THREE.Group(); pg.position.set(x, 0, z); pg.rotation.set((Math.random() - .5) * .25, Math.random() * 6, (Math.random() - .5) * .25); group.add(pg);
      cyl(pg, .22, .34, hh, tronc, 0, hh / 2, 0, 7); for(let k = 0; k < 7; k++){ const f = new THREE.Mesh(new THREE.ConeGeometry(.35, 3.6, 4), feuille); f.position.set(Math.cos(k * .9) * 1.4, hh + .2, Math.sin(k * .9) * 1.4); f.rotation.set(Math.sin(k * .9) * 1.2, 0, -Math.cos(k * .9) * 1.2); pg.add(f); } }
    const obs = [], n = ep.nb || 9;
    for(let i = 0; i < n; i++){ const z = -110 + (i + 1) * 230 / (n + 1), x = plageX(z), x2 = plageX(z + .5); obs.push({ x, z, a:Math.atan2(x2 - x, .5), type:i === n - 1 ? 'fin' : 'balise', w:8, h:0 }); }
    for(let k = 0; k < 150; k++){ const z = -120 + k * 1.7, d = new THREE.Mesh(new THREE.CircleGeometry(.5, 6), L('#c9a877')); d.rotation.x = -Math.PI / 2; d.position.set(plageX(z) + (k % 2 ? .6 : -.6), .04, z); group.add(d); }   // les traces de sabots
    return { obs, start:[plageX(-120), -120, 0], bounds:[-40, 28, -140, 140], opt:999, kind:'balade', plage:true };
  }
  /* 22/12 (Essil : « pour les promenades, pas toujours au même endroit, une nature vraiment différente, pas de balise, on se balade librement, et super joli ») :
     la balade libre, sans balise ni chrono, dans un des paysages de Tunisie : forêt d'Aïn Draham, montagnes de Kroumirie, dunes de Douz, oasis de Tozeur,
     champs de fleurs du Cap Bon, plage. Un grand terrain, un panorama photo (ComfyUI, essil/ecuries/img/pano_*.webp), des arbres, des fleurs, de l'eau. */
  const ECIMG = new URL('img/', import.meta.url).href;
  function panoE(nom, R0){ const t = new THREE.TextureLoader().load(ECIMG + nom + '.webp'); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(-3, 1); t.wrapT = THREE.ClampToEdgeWrapping;
    const haut = 2 * Math.PI * R0 / 3 / 2.9; const m = new THREE.Mesh(new THREE.CylinderGeometry(R0, R0, haut, 64, 1, true), new THREE.MeshBasicMaterial({ map:t, side:THREE.BackSide, fog:false })); m.position.y = haut * .28; m.userData.garde = true; m.userData.pano = true; group.add(m); }
  function palmierG(x, z, s = 1){ const pg = new THREE.Group(); pg.position.set(x, 0, z); pg.rotation.set((Math.random() - .5) * .25, Math.random() * 6, (Math.random() - .5) * .25); pg.scale.setScalar(s); group.add(pg); const hh = 6 + Math.random() * 3;
    cyl(pg, .22, .34, hh, L('#8a6a40'), 0, hh / 2, 0, 7); for(let k = 0; k < 7; k++){ const f = new THREE.Mesh(new THREE.ConeGeometry(.35, 3.6, 4), L('#3f8f4a')); f.position.set(Math.cos(k * .9) * 1.4, hh + .2, Math.sin(k * .9) * 1.4); f.rotation.set(Math.sin(k * .9) * 1.2, 0, -Math.cos(k * .9) * 1.2); pg.add(f); } }
  function semis(n, col, taille, rmin, rmax, y = .1){ const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(taille, 0), L(col), n), o = new THREE.Object3D();
    for(let i = 0; i < n; i++){ const a = Math.random() * 6.283, r = rmin + Math.sqrt(Math.random()) * (rmax - rmin); o.position.set(Math.cos(a) * r, y, Math.sin(a) * r); o.scale.setScalar(.6 + Math.random() * .8); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } group.add(im); }
  function colline(x, z, r, h, col){ const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 10, 0, 6.283, 0, Math.PI / 2), L(col)); m.scale.y = h / r; m.position.set(x, -.2, z); group.add(m); }
  function courseLibre(ep){ const env = ep.env || 'foret', SOL = { foret:['t_herbe', '#cfe6bd'], montagne:['t_herbe', '#d8ecc6'], desert:['t_sable', '#f6dcaa'], oasis:['t_sable', '#f3dfb4'], fleurs:['t_herbe', '#e6f5d0'], plage:['t_sable', '#f6e2b8'] }[env] || ['t_herbe', '#ffffff'];
    const ciel = { foret:'#b9dcf2', montagne:'#a9d4f5', desert:'#8ec9f5', oasis:'#9fd2f5', fleurs:'#b5dcf7', plage:'#9fd8ff' }[env];
    scene.background = new THREE.Color(ciel); scene.fog = new THREE.Fog(ciel, env === 'foret' ? 50 : 110, env === 'foret' ? 190 : 330);
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), LT(SOL[0], 60, SOL[1])); sol.rotation.x = -Math.PI / 2; group.add(sol);
    panoE('pano_' + env, 300);
    const rnd = (a, b) => a + Math.random() * (b - a), loin = (x, z) => Math.hypot(x, z) > 9;
    if(env === 'foret'){ for(let i = 0; i < 520; i++){ const x = rnd(-170, 170), z = rnd(-170, 170); if(loin(x, z) && Math.abs(x - 10 * Math.sin(z / 20)) > 6) tree(x, z, .9 + Math.random() * 1.6); }
      semis(900, '#5c8f3c', .35, 6, 160); semis(300, '#7a5230', .25, 8, 160, .05);
      for(let k = 0; k < 220; k++){ const z = -170 + k * 1.6, d = new THREE.Mesh(new THREE.CircleGeometry(2.4, 8), L('#9b8462')); d.rotation.x = -Math.PI / 2; d.position.set(10 * Math.sin(z / 20), .02, z); group.add(d); } }   // le chemin de la forêt
    else if(env === 'montagne'){ for(let i = 0; i < 26; i++){ const a = i / 26 * 6.283, r = rnd(120, 200); colline(Math.cos(a) * r, Math.sin(a) * r, rnd(40, 75), rnd(25, 60), ['#6f9a4a', '#7fa35a', '#8a8a7a'][i % 3]); }
      for(let i = 0; i < 12; i++){ const a = Math.random() * 6.283, r = rnd(40, 100); colline(Math.cos(a) * r, Math.sin(a) * r, rnd(12, 25), rnd(6, 14), '#7fae56'); }
      for(let i = 0; i < 160; i++){ const x = rnd(-150, 150), z = rnd(-150, 150); if(loin(x, z)) tree(x, z, .8 + Math.random()); } semis(240, '#9a948a', .8, 10, 150, .2); semis(700, '#f2e7b0', .14, 4, 120); }
    else if(env === 'desert'){ for(let i = 0; i < 40; i++){ const a = Math.random() * 6.283, r = rnd(30, 200); colline(Math.cos(a) * r, Math.sin(a) * r, rnd(14, 40), rnd(4, 14), ['#e9c98d', '#e2bd7c', '#f0d39c'][i % 3]); }
      for(let i = 0; i < 8; i++) palmierG(rnd(-60, 60), rnd(40, 90)); semis(120, '#b99a6a', .4, 10, 150, .15); }
    else if(env === 'oasis'){ const lac = new THREE.Mesh(new THREE.CircleGeometry(38, 40), new THREE.MeshLambertMaterial({ color:'#2f8fc0', transparent:true, opacity:.92 })); lac.rotation.x = -Math.PI / 2; lac.position.set(0, .05, 60); group.add(lac);
      const bord = new THREE.Mesh(new THREE.RingGeometry(38, 44, 40), L('#8fb062')); bord.rotation.x = -Math.PI / 2; bord.position.set(0, .04, 60); group.add(bord);
      for(let i = 0; i < 70; i++){ const a = Math.random() * 6.283, r = rnd(44, 75); palmierG(Math.cos(a) * r, 60 + Math.sin(a) * r, .8 + Math.random() * .5); }
      for(let i = 0; i < 18; i++){ const a = Math.random() * 6.283, r = rnd(130, 210); colline(Math.cos(a) * r, Math.sin(a) * r, rnd(20, 45), rnd(5, 15), '#e7c88e'); } }
    else if(env === 'fleurs'){ semis(2600, '#d7263d', .22, 6, 170, .35); semis(1400, '#ffd23f', .18, 6, 170, .3); semis(700, '#ffffff', .16, 6, 170, .28); semis(500, '#8a4fd8', .16, 6, 170, .3);
      for(let i = 0; i < 90; i++){ const x = rnd(-160, 160), z = rnd(-160, 160); if(loin(x, z) && Math.hypot(x, z) > 20){ const g = new THREE.Group(); g.position.set(x, 0, z); group.add(g); cyl(g, .25, .35, 2, L('#7a6a50'), 0, 1, 0, 6); const c = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 0), L('#8fa978')); c.position.y = 3; c.scale.y = .75; g.add(c); } }
      for(let i = 0; i < 10; i++){ const a = i / 10 * 6.283; colline(Math.cos(a) * 190, Math.sin(a) * 190, 70, 30, '#8fbf6a'); } }
    else { const mer = new THREE.Mesh(new THREE.PlaneGeometry(400, 700), new THREE.MeshLambertMaterial({ color:'#2f9fd0', transparent:true, opacity:.92 })); mer.rotation.x = -Math.PI / 2; mer.position.set(232, .05, 0); group.add(mer);
      for(let z = -330; z < 330; z += 3){ const w = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.2), L('#ffffff')); w.rotation.x = -Math.PI / 2; w.position.set(31 + Math.sin(z * .3) * .8, .06, z); group.add(w); }
      for(let i = 0; i < 70; i++) palmierG(-16 - Math.random() * 40, -300 + i * 9); semis(200, '#d6c3a0', .2, 5, 150, .05); }
    return { obs:[], start:[ep.dx || 0, 0, 0], bounds:[-160, env === 'plage' ? 30 : 160, -160, 160], opt:999, kind:'libre', env };
  }
  // la course : une piste ovale ; des balises à passer dans l'ordre ; des adversaires qui galopent
  const OV = { a:55, b:32, lw:12, nb:8 };
  const ovP = (t, d = 0) => [(OV.a + d) * Math.cos(t), (OV.b + d) * Math.sin(t)];
  function courseCourse(ep){
    scene.background = new THREE.Color('#aee0ff'); scene.fog = new THREE.Fog('#aee0ff', 120, 300); grass(600, '#8cc66a'); pano('pano_plage', 240);
    for(let k = 0; k < 160; k++){ const t = k / 160 * 6.2832, [x, z] = ovP(t); const d = new THREE.Mesh(new THREE.CircleGeometry(7.2, 10), L('#c9a877')); d.rotation.x = -Math.PI / 2; d.position.set(x, .015, z); group.add(d); }
    const lice = (d, col) => { const m = L(col); for(let k = 0; k < 120; k++){ const t0 = k / 120 * 6.2832, t1 = (k + 1) / 120 * 6.2832, [x0, z0] = ovP(t0, d), [x1, z1] = ovP(t1, d), len = Math.hypot(x1 - x0, z1 - z0), r = box(group, .1, .08, len, m, (x0 + x1) / 2, 1.0, (z0 + z1) / 2); r.rotation.y = Math.atan2(x1 - x0, z1 - z0); if(k % 3 === 0) box(group, .1, 1.05, .1, m, x0, .5, z0); } };
    lice(-OV.lw / 2, '#ffffff'); lice(OV.lw / 2, '#ffffff');
    for(let i = 0; i < 3; i++) for(let k = 0; k < 16; k++) box(group, 1.6, .5, 1, L(['#d7263d', '#1f3c88', '#ffc928'][(i + k) % 3]), -25 + k * 3.2, .5 + i * .7, -OV.b - 12 - i * 1.2);   // la tribune
    for(let i = 0; i < 40; i++){ const a = i / 40 * 6.283, r = 1.6 + Math.random() * .5; tree(Math.cos(a) * OV.a * r, Math.sin(a) * OV.b * r * 1.4, .9 + Math.random() * .8); }
    const t0 = -Math.PI / 2, obs = [];
    for(let lap = 0; lap < ep.tours; lap++) for(let k = 1; k <= OV.nb; k++){ const t = t0 + k / OV.nb * 6.2832, [x, z] = ovP(t), [x2, z2] = ovP(t + .01); const last = lap === ep.tours - 1 && k === OV.nb; obs.push({ x, z, a:Math.atan2(x2 - x, z2 - z), type:last ? 'fin' : 'balise', w:OV.lw + 1, h:0, t:t + lap * 6.2832 }); }
    // les adversaires
    const pris = new Set(), rivals = [];
    for(let i = 0; i < ep.rivaux; i++){ let d; do d = CHEVAUX[Math.floor(Math.random() * CHEVAUX.length)]; while(pris.has(d.id) && pris.size < CHEVAUX.length - 1); pris.add(d.id);
      const h = makeHorse(THREE, d, COAT[d.robe]); h.setEquip({ filet:'havane', selle:'havane', tapis:['rouge', 'marine', 'vert', 'jaune', 'violet', 'rose', 'turquoise'][i % 7] }, { rider:true, cavalier:FAMILLE.filter(n => n !== nomCavalier(joueur))[(i + 2) % 7] }); group.add(h.root);
      rivals.push({ h, d, lane:[-3.5, 3.5, -1.5, 1.5, -4.5, 4.5][i % 6], t:t0 - .02 * (1 + i % 3), v:0, vb:(7.2 + (Math.random() - .5) * .9 + (i % 3) * .15) * ep.niv, fini:false, prog:0 }); }
    const [sx, sz] = ovP(t0, 0), [sx2, sz2] = ovP(t0 + .01, 0);
    return { obs, rivals, t0, start:[sx, sz, Math.atan2(sx2 - sx, sz2 - sz)], bounds:[-OV.a - 30, OV.a + 30, -OV.b - 30, OV.b + 30], opt:999, kind:'course', tours:ep.tours };
  }
  // le hunter : un parcours de CSO aux obstacles naturels ; le jury note le style (galop régulier, bonnes distances)
  function courseHunter(ep){
    const c = courseCSO(ep); c.obs.forEach(o => { o.rustique = true; }); c.kind = 'hunter'; c.opt = ep.nb * 7 + 14; return c; }
  // le western : le barrel racing, trois tonneaux en trèfle
  function courseWestern(ep){
    scene.background = new THREE.Color('#ffe2b0'); scene.fog = new THREE.Fog('#ffe2b0', 90, 220); grass(400, '#c9b27a'); rect(40, 52, '#d9b47a'); pano('pano_campagne', 180);
    const brun = '#7a4a22'; fence(-20, -26, 20, -26, brun); fence(20, -26, 20, 26, brun); fence(20, 26, -20, 26, brun); fence(-20, 26, -20, -26, brun);
    for(let i = 0; i < 26; i++){ const a = i / 26 * 6.283, r = 36 + Math.random() * 24; const c = cyl(group, .5, .7, 3 + Math.random() * 3, L('#5f8f3a'), Math.cos(a) * r, 1.8, Math.sin(a) * r * 1.2, 7); }
    for(let i = 0; i < 2; i++) for(let k = 0; k < 10; k++) box(group, 1.6, .5, 1, L(['#b3541e', '#e8c07a'][(i + k) % 2]), -15 + k * 3.2, .5 + i * .7, -30 - i * 1.2);
    const obs = [{ x:-8, z:4, a:0, type:'tonneau', w:1, h:0 }, { x:8, z:4, a:0, type:'tonneau', w:1, h:0 }, { x:0, z:19, a:0, type:'tonneau', w:1, h:0 }, { x:0, z:-14, a:Math.PI, type:'fin', w:8, h:0 }];
    return { obs, start:[0, -21, 0], bounds:[-19, 19, -25, 25], opt:999, kind:'western', tmax:ep.tmax };
  }
  // dressage : carrière de 20 × 40. Quand on entre en A et qu'on regarde C, K-E-H sont à gauche (+X), F-B-M à droite.
  const LET = { A:[0, -20], K:[10, -14], E:[10, 0], H:[10, 14], C:[0, 20], M:[-10, 14], B:[-10, 0], F:[-10, -14], X:[0, 0] };
  function courseDressage(ep){
    scene.background = new THREE.Color('#aee0ff'); scene.fog = new THREE.Fog('#aee0ff', 80, 200); grass(400); rect(20, 40, '#e3cf9f'); pano('pano_club', 180);
    fence(-10, -20, -10, 20, '#ffffff', .4); fence(10, -20, 10, 20, '#ffffff', .4); fence(-10, 20, 10, 20, '#ffffff', .4); fence(-10, -20, -1.5, -20, '#ffffff', .4); fence(1.5, -20, 10, -20, '#ffffff', .4);
    Object.entries(LET).forEach(([k, [x, z]]) => { if(k === 'X') return; const ox = x === 0 ? 0 : Math.sign(x) * 1.2, oz = x === 0 ? Math.sign(z) * 1.2 : 0; box(group, .7, .8, .7, L('#ffffff'), x + ox, .4, z + oz); sprite(label(k, { fg:'#1c2340', fs:80, w:96, h:96 }), .9, .9, x + ox, 1.3, z + oz); });
    box(group, 3, 2.4, 2.4, L('#b4235a'), 0, 1.2, 25); box(group, 3.4, .2, 2.8, L('#ffffff'), 0, 2.5, 25);                                   // la cabane du juge
    for(let i = 0; i < 30; i++){ const a = i / 30 * 6.283, r = 40 + Math.random() * 26; tree(Math.cos(a) * r, Math.sin(a) * r * 1.2, .9 + Math.random() * .7); }
    const T = 9, ZT = 19;   // la piste, à 1 m de la lice
    const line = (...pts) => pts, circ = (cx, cz, r, a0, turns, dir) => { const p = []; for(let i = 0; i <= 48 * turns; i++){ const a = a0 + dir * i / 48 * 6.2832; p.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return p; };
    const halt = (txt) => ({ txt, halt:[0, 0] });
    let M;
    if(ep.moves) M = ep.moves.map(m => Object.assign({}, m));   // 06/12 : les leçons de Khayl (essil/khayl/regles.js)
    else if(ep.id === 'dres1') M = [
      { txt:'Entre en A au trot, tout droit sur la ligne du milieu', g:2, p:line([0, -23], [0, -1]) }, halt('Arrêt en X : immobile 3 secondes, c\'est le salut'),
      { txt:'Pars au pas jusqu\'à C, puis piste à main gauche', g:1, p:line([0, 0], [0, ZT], [T, ZT], [T, 14]) },
      { txt:'De H à E au trot', g:2, p:line([T, 14], [T, 0]) },
      { txt:'En E, un grand cercle de 20 m au trot', g:2, p:circ(0, 0, T, 0, 1, -1) },
      { txt:'Continue au trot : K, A, F', g:2, p:line([T, 0], [T, -ZT], [-T, -ZT], [-T, -14]) },
      { txt:'De F à M au pas', g:1, p:line([-T, -14], [-T, 14]) },
      { txt:'Au trot : C, H, puis doubler en E vers X', g:2, p:line([-T, 14], [-T, ZT], [T, ZT], [T, 0], [1, 0]) }, halt('Arrêt en X et salut : bravo !') ];
    else if(ep.id === 'dres2') M = [
      { txt:'Entre en A au trot, ligne du milieu', g:2, p:line([0, -23], [0, -1]) }, halt('Arrêt en X, salut'),
      { txt:'Au trot jusqu\'à C, piste à main gauche jusqu\'à E', g:2, p:line([0, 0], [0, ZT], [T, ZT], [T, 0]) },
      { txt:'En E, cercle de 20 m au trot', g:2, p:circ(0, 0, T, 0, 1, -1) },
      { txt:'Au trot : K, A, F', g:2, p:line([T, 0], [T, -ZT], [-T, -ZT], [-T, -14]) },
      { txt:'Diagonale F, X, H au trot (on change de main)', g:2, p:line([-T, -14], [T, 14]) },
      { txt:'De H à M par C, au pas', g:1, p:line([T, 14], [T, ZT], [-T, ZT], [-T, 14]) },
      { txt:'De M à F au galop !', g:3, p:line([-T, 14], [-T, -14]) },
      { txt:'Trot en F, puis A et ligne du milieu', g:2, p:line([-T, -14], [-T, -ZT], [0, -ZT], [0, -1]) }, halt('Arrêt en X et salut') ];
    else M = [
      { txt:'Entre en A au galop, ligne du milieu', g:3, p:line([0, -23], [0, -2]) }, halt('Arrêt en X, salut'),
      { txt:'Au trot vers C, piste à main gauche jusqu\'à H', g:2, p:line([0, 0], [0, ZT], [T, ZT], [T, 14]) },
      { txt:'Serpentine de 3 boucles, de H à F, au trot', g:2, p:serp() },
      { txt:'De F à A, puis K : au pas', g:1, p:line([-T, -14], [-T, -ZT], [T, -ZT], [T, -14]) },
      { txt:'De K à E au galop', g:3, p:line([T, -14], [T, 0]) },
      { txt:'En E, cercle de 15 m au galop', g:3, p:circ(1.5, 0, 7.5, 0, 1, -1) },
      { txt:'Transition : trot de E à H', g:2, p:line([T, 0], [T, 14]) },
      { txt:'Diagonale H, X, F au galop', g:3, p:line([T, 14], [-T, -14]) },
      { txt:'Trot : A et ligne du milieu', g:2, p:line([-T, -14], [-T, -ZT], [0, -ZT], [0, -1]) }, halt('Arrêt en X, salut final') ];
    function serp(){ const p = []; for(let i = 0; i <= 90; i++){ const k = i / 90; p.push([T * Math.cos(k * Math.PI * 3), 14 - k * 28]); } return p; }
    // on découpe chaque figure en petits points (tous les 0,5 m)
    M.forEach(m => { if(!m.p) return; const d = []; for(let i = 0; i < m.p.length - 1; i++){ const [x0, z0] = m.p[i], [x1, z1] = m.p[i + 1], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .5)); for(let k = 0; k < n; k++) d.push([x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]); } d.push(m.p[m.p.length - 1]); m.d = d; });
    return { obs:[], moves:M, start:[0, -30, 0], bounds:[-30, 30, -36, 30], kind:'dressage' };
  }
  const DOT = { geo:null };
  function showPath(m){
    if(R.path){ group.remove(R.path); R.path.geometry.dispose(); R.path.material.dispose(); R.path = null; }
    if(!m || !m.d) { if(m && m.halt){ const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 2, 24), new THREE.MeshBasicMaterial({ color:'#ffc928' })); ring.rotation.x = -Math.PI / 2; ring.position.set(m.halt[0], .05, m.halt[1]); group.add(ring); R.path = ring; } return; }
    const pts = m.d.filter((_, i) => i % 2 === 0), im = new THREE.InstancedMesh(new THREE.CircleGeometry(.16, 8), new THREE.MeshBasicMaterial({ color:['', '#58b6e8', '#ffc928', '#ff6fa8'][m.g] }), pts.length), o = new THREE.Object3D();
    pts.forEach(([x, z], i) => { o.position.set(x, .05, z); o.rotation.x = -Math.PI / 2; o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); group.add(im); R.path = im;
  }

  // it : { def, eq } ; ep : l'épreuve
  let joueur = null;   // qui monte : son personnage est en selle
  function openRide(it, ep, o = {}){
    clear(); joueur = o.cavalier; const c = ep.k === 'cso' ? courseCSO(ep) : ep.k === 'cross' ? courseCross(ep) : ep.k === 'course' ? courseCourse(ep) : ep.k === 'hunter' ? courseHunter(ep) : ep.k === 'western' ? courseWestern(ep) : ep.k === 'balade' ? courseBalade(ep) : ep.k === 'plage' ? coursePlage(ep) : ep.k === 'libre' ? courseLibre(ep) : courseDressage(ep);
    c.obs.forEach(buildObstacle);
    const h = makeHorse(THREE, it.def, COAT[it.def.robe]); h.setEquip(it.eq, { rider:true, jacket:o.jacket, cru:!it.eq.selle, cavalier:joueur }); group.add(h.root); h.root.rotation.order = 'YXZ';
    if(o.prof) prof(o.prof, c.kind);
    const s = it.def.s, form = o.form == null ? 1 : o.form;   // forme : 0.8 à 1.05 selon les soins
    R = { c, ep, h, it, x:c.start[0], z:c.start[1], a:c.start[2], v:0, gait:0, y:0, vy:0, airT:0, airLen:1, steer:0, next:0, pen:0, refus:0, bars:0, t:0, go:false, count:3.4, done:false, stam:100, msgT:0,
      vmax:[0, 1.7, 3.7, (6.0 + .5 * s[0]) * form], jumpH:(.78 + .17 * s[1]) * (.9 + .1 * form), endu:s[3], tol:.35 + .09 * s[2], mi:0, idx:0, dev:0, devN:0, gOK:0, gN:0, notes:[], haltT:0, falls:[], path:null, camP:new THREE.Vector3(), camL:new THREE.Vector3(), first:true, style:100, sec:0, touches:0, tour:1, tourne:0, prevAng:null, etr:'avec', assis:false, mode:null, cabre:0, cabreOK:false, o, eqBase:it.eq };
    if(o.compagnons) compagnons(o.compagnons, c);
    if(o.meteo) meteo(o.meteo);
    if(c.kind === 'dressage') showPath(c.moves[0]);
    if(c.obs && c.obs.length){ const hmax = Math.max(...c.obs.map(b => b.h || 0)); if(hmax > 0) R.jumpH = Math.max(R.jumpH, hmax * 1.12 + .12); }   // 10/12 : chaque cheval peut franchir la plus haute barre (en sautant au bon moment)
    h.root.position.set(R.x, 0, R.z); h.root.rotation.y = R.a; start('ride'); rideCam(1); hud();
  }
  /* 20/12 (Essil : « des cours avec Salma et Amine à côté pour de vrai ») : les compagnons de cours, à cheval, leur prénom au-dessus.
     Dans une carrière, ils tournent sur la piste au trot (et parfois au pas) ; en balade, ils suivent la cavalière. */
  function compagnons(L, c){ const boucle = c.kind === 'dressage' ? [9.5, 19.5] : c.kind === 'cso' || c.kind === 'hunter' ? [40, 27] : null;
    R.comp = L.map((x, i) => { const h = makeHorse(THREE, x.def, COAT[x.def.robe]); h.setEquip(x.eq || { filet:'havane', selle:'havane', tapis:i ? 'violet' : 'vert' }, { rider:true, jacket:x.jacket, cavalier:x.n }); group.add(h.root);
      sprite(label(x.n, { bg:x.col || '#1f3c88', fs:52, w:256, h:80 }), 1.6, .5, 0, 3.1 * (x.def.t || 1), 0, h.root);
      return { h, boucle, t:i * .5, v:0, i, lag:(i + 1) * 22, cote:i ? 2.8 : -2.8, pas:0 }; }); }
  function bougeCompagnons(dt){ const P = (b, t) => { const per = 2 * (b[0] + b[1]); let d = ((t % 1) + 1) % 1 * per; if(d < 2 * b[0]) return [b[0] - d, -b[1]]; d -= 2 * b[0]; if(d < 2 * b[1]) return [-b[0], -b[1] + d]; d -= 2 * b[1]; if(d < 2 * b[0]) return [-b[0] + d, b[1]]; d -= 2 * b[0]; return [b[0], b[1] - d]; };
    (R.hist = R.hist || []).unshift([R.x, R.z, R.a]); if(R.hist.length > 400) R.hist.pop();
    R.comp.forEach(k => { let x, z, a, v;
      if(k.boucle){ k.pas += dt; const cible = !R.go ? 0 : (Math.floor((k.pas + k.i * 9) / 14) % 3 === 2 ? 1.6 : 3.2); k.v += Math.max(-2 * dt, Math.min(2 * dt, cible - k.v)); const per = 2 * (k.boucle[0] + k.boucle[1]); k.t += k.v / per * dt;
        [x, z] = P(k.boucle, k.t); const [x2, z2] = P(k.boucle, k.t + .002); a = Math.atan2(x2 - x, z2 - z); v = k.v; }
      else { const H = R.hist[Math.min(R.hist.length - 1, k.lag)], H2 = R.hist[Math.min(R.hist.length - 1, k.lag + 6)]; const [fx, fz] = fwd(H[2]); x = H[0] + fz * k.cote; z = H[1] - fx * k.cote; a = H[2]; v = Math.hypot(H[0] - H2[0], H[1] - H2[1]) / (6 * Math.max(dt, .008)); }
      k.h.root.position.set(x, 0, z); k.h.root.rotation.y = a; k.h.update(dt, { gait:v < .2 ? 0 : v < 2.6 ? 1 : v < 5 ? 2 : 3, speedK:v < 2.6 ? v / 1.7 : v < 5 ? v / 3.7 : v / 7 }); }); }
  /* 22/12 (Essil : « on est en hiver : des fois il neige, il pleut, il y a du brouillard, c'est nuageux ») : la météo du jour.
     Le ciel et le brouillard changent, la photo du paysage s'assombrit, la pluie et la neige tombent autour de la cavalière, la neige blanchit le sol. */
  function meteo(k){ const ciel = { nuages:'#c3d3e0', gris:'#aab4be', pluie:'#8e99a4', brouillard:'#d5dbe0', neige:'#dfe6ee', vent:'#bcd6ea' }[k]; if(!ciel) return;
    scene.background = new THREE.Color(ciel); const f = scene.fog || (scene.fog = new THREE.Fog(ciel, 60, 220)); f.color = new THREE.Color(ciel);
    if(k === 'brouillard'){ f.near = 8; f.far = 75; } else if(k === 'pluie' || k === 'neige'){ f.near = Math.min(f.near, 40); f.far = Math.min(f.far, 160); } else if(k === 'gris'){ f.far = Math.min(f.far, 200); }
    const teinte = { nuages:'#d9e0e6', gris:'#a9b0b6', pluie:'#8f979e', brouillard:'#e8ebee', neige:'#e8edf2', vent:'#eef3f6' }[k];
    group.traverse(o => { if(o.userData && o.userData.pano && o.material){ o.material.color = new THREE.Color(teinte); if(k === 'brouillard'){ o.material.transparent = true; o.material.opacity = .25; } } });
    if(k === 'neige'){ const p = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshBasicMaterial({ color:'#eef3f8', transparent:true, opacity:.78, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-4 })); p.rotation.x = -Math.PI / 2; p.position.y = .06; p.renderOrder = 2; group.add(p); }
    if(k === 'pluie' || k === 'neige'){ const n = k === 'pluie' ? 1800 : 1400, pos = new Float32Array(n * 3); for(let i = 0; i < n; i++){ pos[i * 3] = (Math.random() - .5) * 60; pos[i * 3 + 1] = Math.random() * 22; pos[i * 3 + 2] = (Math.random() - .5) * 60; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const pts = new THREE.Points(g, new THREE.PointsMaterial({ color:k === 'pluie' ? '#c9d6e3' : '#ffffff', size:k === 'pluie' ? .08 : .24, transparent:true, opacity:k === 'pluie' ? .7 : .95, depthWrite:false }));
      pts.frustumCulled = false; group.add(pts); R.met = { pts, k, v:k === 'pluie' ? 16 : 1.6 }; } }
  function meteoPas(dt){ const M = R.met, a = M.pts.geometry.attributes.position, t = R.t || 0; M.pts.position.set(R.x, 0, R.z);
    for(let i = 0; i < a.count; i++){ let y = a.getY(i) - M.v * dt; if(y < 0) y += 22; a.setY(i, y); if(M.k === 'neige') a.setX(i, a.getX(i) + Math.sin(t * .8 + i) * .01); } a.needsUpdate = true; }
  // 22/12 : les autres cavaliers en ligne (journée portes ouvertes, concours entre nous) : leurs chevaux en 3D, à leur place
  function bougeAutres(dt){ const L = api.autres() || [], vus = new Set(); R.fant = R.fant || {};
    L.forEach(a => { if(!a.def || a.x == null) return; vus.add(a.id); let f = R.fant[a.id];
      if(!f){ const h = makeHorse(THREE, a.def, COAT[a.def.robe]); h.setEquip(a.eq || { filet:'havane', selle:'havane', tapis:'rose' }, { rider:true, jacket:a.col || '#2f9e44', cavalier:a.n }); group.add(h.root); sprite(label(a.n || '?', { bg:a.col || '#1f6b44', fs:52, w:256, h:80 }), 1.6, .5, 0, 3.1 * (a.def.t || 1), 0, h.root); f = R.fant[a.id] = { h, x:a.x, z:a.z, a:a.a || 0, v:0 }; }
      const px = f.x, pz = f.z; f.x += (a.x - f.x) * Math.min(1, dt * 4); f.z += (a.z - f.z) * Math.min(1, dt * 4); let d = (a.a || 0) - f.a; while(d > Math.PI) d -= 6.283; while(d < -Math.PI) d += 6.283; f.a += d * Math.min(1, dt * 5);
      f.v = f.v * .8 + Math.hypot(f.x - px, f.z - pz) / Math.max(dt, .008) * .2; f.h.root.position.set(f.x, 0, f.z); f.h.root.rotation.y = f.a;
      f.h.update(dt, { gait:f.v < .2 ? 0 : f.v < 2.6 ? 1 : f.v < 5 ? 2 : 3, speedK:f.v < 2.6 ? f.v / 1.7 : f.v < 5 ? f.v / 3.7 : f.v / 7 }); });
    Object.keys(R.fant).forEach(k => { if(!vus.has(k)){ group.remove(R.fant[k].h.root); delete R.fant[k]; } }); }
  // 06/12 (Khayl) : le moniteur est là, debout au bord de la piste (photo ComfyUI détourée), il regarde toujours la cavalière
  function prof(src, kind){ const pos = kind === 'dressage' ? [11.6, -2] : kind === 'cso' ? [-31.5, -23] : null; if(!pos) return;
    new THREE.TextureLoader().load(src, t => { if(!R) return; t.colorSpace = THREE.SRGBColorSpace; const k = t.image.width / t.image.height, s = new THREE.Sprite(new THREE.SpriteMaterial({ map:t, transparent:true })); s.center.set(.5, 0); s.scale.set(1.8 * k, 1.8, 1); s.position.set(pos[0], 0, pos[1]); group.add(s); R.profS = s; }); }
  function rideCam(k){ const [fx, fz] = fwd(R.a), t = R.h.def.t, tall = cam.aspect < .8, back = (tall ? 9.5 : 7) * (.7 + .3 * t), hi = (tall ? 4.6 : 3.3) * (.7 + .3 * t);
    // 25/12 : la caméra glisse un peu sur le côté pendant le saut, la pesade et à la fin, pour bien voir le cheval et son cavalier ; sinon elle reste derrière, pour viser droit
    const but = R.done ? 1.15 : R.y > .15 && R.airT < R.airLen * .6 ? .62 : R.cabre > .3 ? .95 : 0; R.camA = (R.camA || 0) + (but - (R.camA || 0)) * Math.min(1, k * (but ? 1.1 : .8)); const ca = Math.cos(R.camA), sa = Math.sin(R.camA), bx = fx * ca + fz * sa, bz = fz * ca - fx * sa, pres = 1 - .22 * Math.min(1, R.camA), dev = 5 * (1 - Math.min(1, R.camA * 1.1));
    v.set(R.x - bx * back * pres, hi * pres + R.y * .5, R.z - bz * back * pres); R.camP.lerp(v, R.first ? 1 : k); v.set(R.x + fx * dev, 1.2 + R.y * .6, R.z + fz * dev); R.camL.lerp(v, R.first ? 1 : k); R.first = false; cam.position.copy(R.camP); cam.lookAt(R.camL); }
  function msg(m, kind){ api.hud({ msg:m, kind }); }
  function hud(){ const c = R.c, o = { time:R.t, pen:R.pen, gait:R.gait, stam:R.stam, kind:c.kind, count:R.go ? 0 : Math.ceil(R.count - .4) };
    if(c.kind === 'dressage'){ const m = c.moves[R.mi]; o.move = m ? m.txt : ''; o.want = m && m.g; o.mi = R.mi; o.mn = c.moves.length; o.notes = R.notes; o.m = m; o.etr = R.etr; o.assis = R.assis; o.mode = R.mode; o.req = m ? manque(m) : []; o.live = m && m.d ? R.liveC : null; }
    else { o.next = R.next; o.nb = c.obs.length; o.opt = c.opt; o.lab = c.obs[R.next] && c.obs[R.next].lab; o.hNext = c.obs[R.next] && c.obs[R.next].h; o.det = c.obs.filter(b => b.lab && b.lab[0] === 'D').length;
      if(c.kind === 'course'){ o.place = place(); o.nb2 = c.rivals.length + 1; o.tour = Math.floor(R.next / OV.nb) + 1; o.tours = c.tours; }
      if(c.kind === 'hunter') o.score = Math.max(0, R.style);
      o.appel = appel();
      if(c.kind === 'western') o.pen = R.touches * 5; const t = c.obs[R.next]; if(t){ const dx = t.x - R.x, dz = t.z - R.z; o.dist = Math.hypot(dx, dz); let d = Math.atan2(dx, dz) - R.a; while(d > Math.PI) d -= 6.2832; while(d < -Math.PI) d += 6.2832; o.dir = d; } }
    o.map = { x:R.x, z:R.z, a:R.a, obs:c.obs.map((b, i) => [b.x, b.z, b.a, i < R.next ? 1 : i === R.next ? 2 : 0, b.w]), b:c.bounds, letters:c.kind === 'dressage' ? LET : null, path:c.kind === 'dressage' && c.moves[R.mi] ? c.moves[R.mi].d : null, halt:c.kind === 'dressage' && c.moves[R.mi] ? c.moves[R.mi].halt : null };
    api.hud(o); }
  // 10/12 (Khayl : « le bouton ne devient jamais vert ») : le bon moment pour sauter. 2 = maintenant (vert), 1 = bientôt (orange), 0 = rien
  // Le meilleur appel : le cheval arrive à la barre au plus haut de son saut (la moitié du vol), à ± 1,4 m.
  function appel(){ const c = R.c, o = c.obs[R.next]; if(!o || !R.go || R.done || R.y > 0 || o.type === 'gue' || o.type === 'sol' || !['cso', 'cross', 'hunter'].includes(c.kind)) return 0;
    const [nx, nz] = fwd(o.a), d = -((R.x - o.x) * nx + (R.z - o.z) * nz), lat = Math.abs((R.x - o.x) * nz - (R.z - o.z) * nx), [fx, fz] = fwd(R.a);
    if(d <= 0 || lat > o.w / 2 + .5 || fx * nx + fz * nz < .5 || R.v < 2.2) return 0;
    const ideal = Math.max(1.2, R.v * Math.sqrt(2 * R.jumpH / 9.8));
    return Math.abs(d - ideal) <= 1.4 ? 2 : d < ideal + 7 ? 1 : 0; }
  function setGait(g){ if(!R || R.done || R.cap) return; g = Math.max(0, Math.min(3, g)); if(g === 3 && R.stam < 8){ msg('Ton cheval est fatigué : laisse-le souffler au trot', 'warn'); g = 2; } if(g !== R.gait){ R.gait = g; api.sfx('tap'); } }
  function jump(){ if(!R || R.done || !R.go || R.y > 0) return; if(R.cap){ tiens(); return; } if(R.c.kind === 'dressage'){ msg('Pas de saut en dressage 🙂', 'warn'); return; } if(R.v < 2.2){ msg('Il faut de l\'élan : au trot ou au galop !', 'warn'); return; }
    R.vy = Math.sqrt(2 * 9.8 * R.jumpH); R.y = .001; R.airT = 0; R.airLen = 2 * R.vy / 9.8; api.sfx('saut');
    if(R.c.kind === 'hunter'){ const o = R.c.obs[R.next]; if(o){ const [nx, nz] = fwd(o.a), d = -((R.x - o.x) * nx + (R.z - o.z) * nz); if(d > 0 && d < 9){ const e = Math.abs(d - 3); if(e > .9){ R.style -= Math.min(8, e * 3); msg(d > 3 ? 'Un peu loin : rapproche-toi avant de sauter' : 'Un peu près de la barre', 'warn'); } } } } }
  function refuse(o, why){ const [fx, fz] = fwd(o.a), side = ((R.x - o.x) * fx + (R.z - o.z) * fz) < 0 ? -1 : 1; R.x = o.x + fx * 3.6 * side; R.z = o.z + fz * 3.6 * side; R.v = 0; R.gait = 1; R.y = 0; R.vy = 0; api.sfx('refus');
    if(why === 'ordre'){ msg('Ce n\'est pas le bon obstacle : cherche le n° ' + (R.next + 1), 'warn'); return; }
    if(why === 'envers'){ msg('À l\'envers ! Le fanion rouge doit être à ta droite', 'warn'); return; }
    if(o.det){ msg('Refus à la détente : reprends de l\'élan, au galop, bien droit', 'warn'); return; }
    R.refus++; const k = R.c.kind; R.pen += k === 'cross' ? 20 : 4; if(k === 'hunter') R.style -= 15; msg(k === 'hunter' ? 'Refus : − 15 au style' : k === 'cross' ? 'Refus : 20 points' : 'Refus : 4 points', 'bad');
    if(R.refus >= 3) end(true); }
  /* 25/12 (Essil : « les poulains peuvent refuser, contourner l'obstacle ou un peu ruer, et nous faire un peu tomber ») :
     o.caprice = betises(niveau) de progres.js ; sans elle (chevaux dressés, duels, Khayl), rien ne change.
     R.cap = la bêtise en cours. refus : il pile devant la barre et recule ; derobe : il file à côté, on le retient avec la flèche opposée ;
     ruade : on se tient en touchant ✊ ; chute : la cavalière glisse dans le sable, puis remonte en selle. */
  const bilan = () => R.bet || (R.bet = { refus:0, contourne:0, ruades:0, tenus:0, chutes:0, pts:0, n:0 });
  function commence(k, x){ R.cap = Object.assign({ k, t:0 }, x); bilan().n++; api.hud({ cap:R.cap }); }
  function finCap(repos){ R.cap = null; R.capT = repos; api.hud({ cap:null }); }
  function faute(txt){ const K = R.o.caprice, k = R.c.kind, pts = k === 'cross' ? 20 : 4, B = bilan(); if(!K.doux){ R.pen += pts; B.pts += pts; if(k === 'hunter') R.style -= 15; }   // en cours, ses bêtises ne coûtent rien : il est à l'école
   
    msg(K.doux ? txt : txt + ' : ' + (k === 'hunter' ? '− 15 au style' : pts + ' points'), 'bad'); api.sfx('refus'); if(!K.doux){ R.refus++; if(R.refus >= 3) end(true); } }
  const ecart = (x, z) => { let d = Math.atan2(x - R.x, z - R.z) - R.a; while(d > Math.PI) d -= 6.2832; while(d < -Math.PI) d += 6.2832; return d; };
  function capPas(dt){ const K = R.o.caprice, c = R.c, C = R.cap, B = bilan(); if(C){ C.t += dt; return C.k === 'refus' ? pasRefus(C, dt) : C.k === 'derobe' ? pasDerobe(C, dt) : C.k === 'ruade' ? pasRuade(C, dt) : pasChute(C, dt); }
    R.capT = (R.capT == null ? 7 : R.capT) - dt; if(R.y > 0) return; const o = c.obs[R.next]; let pres = false, encore = B.n < K.max;
    if(o && ['cso', 'cross', 'hunter'].includes(c.kind) && o.type !== 'gue' && o.type !== 'sol'){
      const [nx, nz] = fwd(o.a), d = -((R.x - o.x) * nx + (R.z - o.z) * nz), lat = (R.x - o.x) * nz - (R.z - o.z) * nx, [fx, fz] = fwd(R.a), droit = fx * nx + fz * nz;
      if(d > 16 || d < 0) o.dec = null; pres = d > -3 && d < 18 && Math.abs(lat) < 7;
      if(d > 0 && droit > .6 && Math.abs(lat) < o.w / 2 + .6 && R.v > 2.2){
        // bien abordé (de l'élan, droit, au milieu), il a moins peur ; après une bêtise au même obstacle aussi
        if(o.dec == null && d < Math.max(8, R.v * 1.9)){ const bien = R.v > 3 && Math.abs(lat) < 1 && droit > .93, p = encore ? K.refus * (bien ? .65 : 1) * Math.pow(.4, o.deja || 0) : 0; o.dec = Math.random() < p ? (Math.random() < .5 ? 'derobe' : 'refus') : 'ok'; }
        if(o.dec === 'derobe'){ o.dec = 'fait'; o.deja = (o.deja || 0) + 1; const cote = Math.abs(lat) > .4 ? Math.sign(lat) : Math.random() < .5 ? 1 : -1, L = cote * (o.w / 2 + 2.4), ax = o.x + L * nz, az = o.z - L * nx, sens = Math.sign(ecart(ax, az)) || 1;
          commence('derobe', { o, ax, az, sens, tenu:0 }); msg('Il veut passer à côté ! Tiens ' + (sens > 0 ? '▶' : '◀'), 'warn'); api.sfx('hennit'); return; }
        if(o.dec === 'refus' && d < R.v * R.v / 34 + 1.9){ o.dec = 'fait'; o.deja = (o.deja || 0) + 1; commence('refus', { o }); B.refus++; faute('Refus ! Il a eu peur de la barre'); return; } } }
    if(!pres && encore && R.capT <= 0 && R.v > 1.2 && R.gait >= (K.pas ? 1 : 2) && Math.random() < K.ruade * dt * (R.gait === 1 ? .7 : 1)){ commence('ruade', { touches:0, faut:K.touches }); B.ruades++; msg('Il rue ! Tiens bon !', 'warn'); api.sfx('hennit'); } }
  function pasRefus(C, dt){ const o = C.o, [nx, nz] = fwd(o.a), d = -((R.x - o.x) * nx + (R.z - o.z) * nz); R.gait = 0;
    if(d < 1.2){ R.x -= nx * (1.2 - d); R.z -= nz * (1.2 - d); R.v = 0; }
    if(R.v < .1 && C.t > .7){ const [fx, fz] = fwd(R.a); R.v = 0; C.recule = true; R.x -= fx * 1.7 * dt; R.z -= fz * 1.7 * dt; if(d > 5 || C.t > 3.6){ o.dec = null; finCap(6); msg('Rassure-le, puis reprends de l\'élan, bien droit', 'warn'); } } }
  function pasDerobe(C, dt){ const o = C.o, [nx, nz] = fwd(o.a), d = -((R.x - o.x) * nx + (R.z - o.z) * nz); if(Math.sign(R.steer) === -C.sens) C.tenu += dt;
    if(C.tenu > .4){ bilan().tenus++; const e = ecart(o.x - nx * 2, o.z - nz * 2); R.remet = { t:.7, e }; o.dec = 'ok'; finCap(8); msg('Bien tenu ! Il y va, saute !', 'good'); api.sfx('ok'); return; }
    R.a += Math.max(-2.6 * dt, Math.min(2.6 * dt, ecart(C.ax, C.az)));
    if(d < .1 || C.t > 3.4){ bilan().contourne++; o.dec = null; finCap(6); faute('Il a contourné l\'obstacle ! Refais un tour'); } }
  function pasRuade(C, dt){ R.a += Math.sin(C.t * 7) * .5 * dt; if(C.t < 1.9) return; const K = R.o.caprice, B = bilan();
    if(C.touches >= C.faut){ B.tenus++; finCap(9); msg('Bien tenu ! Il se calme', 'good'); api.sfx('ok'); return; }
    if(B.chutes < K.chutesMax && Math.random() < K.chute){ B.chutes++; tombe(); return; } finCap(9); msg('Ouf, tu as failli glisser !', 'warn'); }
  function tombe(){ const f = R.h.clonerCavalier && R.h.clonerCavalier() || R.h.rider.clone(true), cote = Math.random() < .5 ? 1 : -1; f.position.set(R.x, 0, R.z); f.rotation.set(0, R.a, 0); f.scale.setScalar(R.h.def.t || 1); f.visible = true; group.add(f); R.h.rider.visible = false;
    R.cap = { k:'chute', t:0, f, cote, x:R.x, z:R.z, a:R.a, pous:[] }; api.sfx('pose'); msg('Oups ! Tu as glissé ' + (['cso', 'dressage', 'plage', 'hunter'].includes(R.c.kind) ? 'dans le sable' : 'par terre') + '. Rien de cassé !', 'warn'); api.hud({ cap:{ k:'chute' } }); }
  function pasChute(C, dt){ const tk = R.h.def.t || 1, f = Math.min(1, C.t / .8), [fx, fz] = fwd(C.a), s = C.cote * 1.45 * f; R.gait = 0;
    C.f.position.set(C.x + fz * s + fx * .9 * f, (-1.5 * f * f + .32 * Math.sin(Math.PI * f)) * tk, C.z - fx * s + fz * .9 * f); C.f.rotation.set(0, C.a + C.cote * -.9 * f, C.cote * -.55 * Math.sin(Math.PI * f));
    if(C.f.userData.assieds) C.f.userData.assieds(Math.min(1, C.t / .9)); else if(f > .55 && !C.assise){ C.assise = true; C.f.traverse(m => { if(m.name === 'cuisse'){ m.rotation.x = -1.5; m.position.y = 1.63; m.position.z = .2; } else if(m.name === 'botte'){ m.rotation.x = -1.45; m.position.y = 1.61; m.position.z = .58; } else if(m.name === 'pied'){ m.rotation.x = -1.4; m.position.y = 1.68; m.position.z = .82; } }); }
    if(f >= 1 && !C.sol){ C.sol = true; api.sfx('pose'); for(let i = 0; i < 9; i++){ const p = new THREE.Mesh(new THREE.SphereGeometry(.12, 6, 5), new THREE.MeshBasicMaterial({ color:'#ead9b4', transparent:true, opacity:.8 })); p.position.copy(C.f.position); p.position.y = .1; p.userData.v = [(Math.random() - .5) * 2.4, .6 + Math.random(), (Math.random() - .5) * 2.4]; group.add(p); C.pous.push(p); } }
    C.pous.forEach(p => { const v = p.userData.v; p.position.x += v[0] * dt; p.position.y += v[1] * dt; p.position.z += v[2] * dt; p.scale.multiplyScalar(1 + dt * 1.4); p.material.opacity = Math.max(0, p.material.opacity - dt * .9); });
    if(C.t > 1.5 && !C.pret){ C.pret = true; api.hud({ cap:{ k:'chute', pret:true } }); } }
  function remonte(){ const C = R && R.cap; if(!C || C.k !== 'chute' || !C.pret) return; group.remove(C.f); C.pous.forEach(p => { group.remove(p); p.geometry.dispose(); p.material.dispose(); }); R.h.rider.visible = true; finCap(14); api.sfx('ok'); msg('En selle ! On y retourne doucement', 'good'); }
  function tiens(){ const C = R && R.cap; if(!C) return; if(C.k === 'chute') return remonte(); if(C.k !== 'ruade') return; C.touches++; api.sfx('tap'); api.hud({ cap:C }); }
  function end(elim){ if(R.done) return; R.done = true; R.gait = Math.min(R.gait, 1); const c = R.c; let res = { kind:c.kind, time:R.t, elim:!!elim, bet:R.bet || null }; if(R.o.caprice) api.hud({ cap:null });
    if(c.kind === 'course'){ res.place = elim ? c.rivals.length + 1 : 1 + c.rivals.filter(v => v.fini).length; res.nb = c.rivals.length + 1; res.rank = Math.min(3, res.place - 1); }
    else if(c.kind === 'hunter'){ const over = Math.max(0, R.t - c.opt); res.pct = elim ? 0 : Math.max(0, Math.min(100, R.style - over / 2)); res.bars = R.bars; res.refus = R.refus; res.regul = R.sec < 4 ? 'oui 👍' : 'à travailler'; res.rank = elim ? 3 : res.pct >= 70 ? 0 : res.pct >= 60 ? 1 : res.pct >= 50 ? 2 : 3; }
    else if(c.kind === 'western'){ res.touches = R.touches; res.total = R.t + R.touches * 5; const m = c.tmax; res.rank = elim ? 3 : res.total <= m[0] ? 0 : res.total <= m[1] ? 1 : res.total <= m[2] ? 2 : 3; }
    else if(c.kind === 'dressage'){ const tot = R.notes.reduce((a, b) => a + b, 0), pct = R.notes.length ? tot / (R.notes.length * 10) * 100 : 0; res.notes = R.notes; res.why = R.why || []; res.figs = c.moves.map(x => x.txt); res.pct = pct; res.rank = elim ? 3 : pct >= 70 ? 0 : pct >= 60 ? 1 : pct >= 50 ? 2 : 3; }
    else { const over = Math.max(0, R.t - c.opt), tp = c.kind === 'cso' ? Math.ceil(over / 4) : Math.round(over * .4 * 10) / 10; res.timePen = tp; res.jumpPen = R.pen; res.pen = R.pen + tp; res.bars = R.bars; res.refus = R.refus; res.opt = c.opt;
      res.rank = elim ? 3 : res.pen === 0 ? 0 : res.pen <= 4 ? 1 : res.pen <= (c.kind === 'cso' ? 8 : 20) ? 2 : 3; }
    api.sfx(res.rank < 3 ? 'bravo' : 'fin'); setTimeout(() => api.finish(res), 1400); }
  function rideTick(dt){
    const c = R.c, h = R.h;
    if(!R.go){ R.count -= dt; if(R.count <= .4){ R.go = true; api.sfx('cloche'); if(c.kind !== 'dressage' && c.kind !== 'libre') R.gait = 2; } h.update(dt, { gait:0 }); if(R.comp) bougeCompagnons(dt); rideCam(1); hud(); return; }
    if(!R.done) R.t += dt;
    if(R.o.caprice && !R.done) capPas(dt); if(R.remet){ const k = Math.min(dt, R.remet.t); R.a += R.remet.e * k / .7; R.remet.t -= dt; if(R.remet.t <= 0) R.remet = null; } const cp = R.cap && R.cap.k;
    // l'allure et la vitesse
    const target = cp ? (cp === 'derobe' ? Math.min(5, R.vmax[R.gait]) : cp === 'ruade' ? 2.3 : 0) : R.cabre > 0 ? 0 : R.gait === 2 && R.mode ? (R.mode === 'ras' ? 2.5 : 4.9) : R.vmax[R.gait], acc = R.v < target ? 3.6 : cp === 'refus' ? 18 : 6; R.v += Math.max(-acc * dt, Math.min(acc * dt, target - R.v));
    if(R.gait === 3 && !R.done){ R.stam -= dt * (7.5 - R.endu) * (c.kind === 'cross' ? 1 : c.kind === 'course' ? .35 : .55); if(R.stam <= 0){ R.stam = 0; R.gait = 2; msg('Ton cheval est fatigué : il repasse au trot', 'warn'); } } else R.stam = Math.min(100, R.stam + dt * (R.gait === 2 ? 5 : 11));
    const mv = c.kind === 'dressage' && !R.done ? c.moves[R.mi] : null, lat = mv && mv.lat && R.v > .2;
    const turn = (R.v < .3 ? 1.3 : 1.9 - R.v * .07) * (R.y > 0 ? .25 : 1);
    if(lat){ let d = mv.cap - R.a; while(d > Math.PI) d -= 6.2832; while(d < -Math.PI) d += 6.2832; R.a += d * Math.min(1, dt * 2.5); }   // en cession, le cheval reste presque droit…
    else if(R.cabre <= 0 && !cp && !R.remet) R.a += R.steer * turn * dt;
    const [fx, fz] = fwd(R.a), px = R.x, pz = R.z; R.x += fx * R.v * dt; R.z += fz * R.v * dt;
    if(lat){ R.x += Math.cos(R.a) * R.steer * 1.35 * dt; R.z -= Math.sin(R.a) * R.steer * 1.35 * dt; }   // … et glisse de côté avec la jambe
    if(c.kind === 'course'){ const t = Math.atan2(R.z / OV.b, R.x / OV.a), [cx, cz] = ovP(t), dx = R.x - cx, dz = R.z - cz, d = Math.hypot(dx, dz), lim = OV.lw / 2 - .6; if(d > lim){ R.x = cx + dx / d * lim; R.z = cz + dz / d * lim; R.v = Math.min(R.v, 3); } }
    const b = c.bounds; if(R.x < b[0] || R.x > b[1] || R.z < b[2] || R.z > b[3]){ R.x = Math.max(b[0], Math.min(b[1], R.x)); R.z = Math.max(b[2], Math.min(b[3], R.z)); if(c.kind === 'cso') R.v = Math.min(R.v, 2); }
    // le saut
    let air = null; if(R.y > 0){ R.airT += dt; R.vy -= 9.8 * dt; R.y += R.vy * dt; air = R.airT / R.airLen; if(R.y <= 0){ R.y = 0; R.vy = 0; api.sfx('pose'); } }
    // les obstacles
    for(let i = 0; i < c.obs.length && !R.done; i++){ const o = c.obs[i], [nx, nz] = fwd(o.a), d0 = (px - o.x) * nx + (pz - o.z) * nz, d1 = (R.x - o.x) * nx + (R.z - o.z) * nz; if((d0 < 0) === (d1 < 0)) continue;
      const lat = (R.x - o.x) * nz - (R.z - o.z) * nx; if(Math.abs(lat) > o.w / 2 + .55) continue; const forward = d0 < 0, isNext = i === R.next;
      if(o.type === 'tonneau' || cp === 'derobe') continue;
      if(o.type === 'balise' || o.type === 'fin'){ if(isNext && forward && Math.abs(lat) < o.w / 2){ R.next++; if(R.next >= c.obs.length) end(false); else if(c.kind === 'course' && R.next % OV.nb === 0){ msg(R.next / OV.nb === c.tours - 1 ? 'Dernier tour !' : 'Tour ' + (R.next / OV.nb + 1), 'good'); api.sfx('cloche'); } } continue; }
      if(o.type === 'gue'){ if(isNext && forward && Math.abs(lat) < o.w / 2){ R.next++; api.sfx('plouf'); msg('Splash ! Le gué est passé', 'good'); } continue; }
      if(o.type === 'sol'){ if(isNext && forward && Math.abs(lat) < o.w / 2 + .3){ R.next++; api.sfx('ok'); msg('Les barres au sol : bien rythmé ! Maintenant le croisillon', 'good'); if(o.num) o.num.material.opacity = .35; } continue; }
      if(Math.abs(lat) > o.w / 2){ refuse(o, isNext ? 'chandelier' : 'ordre'); break; }
      const need = o.h * (o.type === 'oxer' ? 1.08 : 1);
      if(R.y < need * .5){ refuse(o, isNext ? (forward ? 'refus' : 'envers') : 'ordre'); break; }
      if(!isNext){ continue; } if(!forward){ refuse(o, 'envers'); break; }
      if(R.y < need - .04 && o.det){ msg('La barre tombe… ce n\'est que la détente : on s\'applique pour la suite', 'warn'); api.sfx('barre'); o.bars.forEach(bm => R.falls.push({ m:bm, vy:0 })); }
      else if(R.y < need - .04){ if(o.bars.length){ R.bars++; R.pen += 4; if(c.kind === 'hunter') R.style -= 10; msg('Une barre tombe : 4 points', 'bad'); api.sfx('barre'); o.bars.forEach(bm => R.falls.push({ m:bm, vy:0 })); } else msg('Ouf, ça touche !', 'warn'); }
      else { msg(o.det ? (o.lab === 'D3' ? 'Détente finie : place au parcours ! Le n° 1' : 'Bonne détente : ' + Math.round(o.h * 100) + ' cm') : ['Sans faute', 'Joli saut', 'Bravo'][Math.floor(Math.random() * 3)] + ' : ' + Math.round(o.h * 100) + ' cm !', 'good'); api.sfx('ok'); }
      if(o.num) o.num.material.opacity = .35; R.next++; if(R.next >= c.obs.length) end(false);
    }
    // le western : faire le tour du tonneau (presque un tour complet), sans le toucher
    if(c.kind === 'western' && !R.done){
      c.obs.forEach((o, i) => { if(o.type !== 'tonneau' || o.touche) return; if(Math.hypot(R.x - o.x, R.z - o.z) < 1.15){ o.touche = true; R.touches++; o.bar.rotation.z = 1.3; o.bar.position.y = .45; o.bar.position.x = .5; msg('Tonneau touché : + 5 secondes', 'bad'); api.sfx('barre'); } });
      const o = c.obs[R.next];
      if(o && o.type === 'tonneau'){ const d = Math.hypot(R.x - o.x, R.z - o.z);
        if(d < 8){ const ang = Math.atan2(R.x - o.x, R.z - o.z); if(R.prevAng != null){ let da = ang - R.prevAng; while(da > Math.PI) da -= 6.2832; while(da < -Math.PI) da += 6.2832; R.tourne += da; } R.prevAng = ang;
          if(Math.abs(R.tourne) >= 5.5){ R.next++; R.tourne = 0; R.prevAng = null; if(o.num) o.num.material.opacity = .35; msg(R.next < 3 ? `Tonneau ${R.next} : au suivant !` : 'Les 3 tonneaux ! Fonce à l\'arrivée !', 'good'); api.sfx('ok'); } }
        else { R.prevAng = null; R.tourne = 0; } } }
    // le hunter : le galop doit rester régulier entre les obstacles
    if(c.kind === 'hunter' && !R.done && R.next > 0 && R.y <= 0){ if(R.gait < 3){ R.style -= 2 * dt; R.sec += dt; if(!R.galW){ R.galW = 1; msg('Garde le galop : le jury regarde la régularité', 'warn'); } } else R.galW = 0; }
    if(R.comp) bougeCompagnons(dt);
    if(R.met) meteoPas(dt);
    if(api.autres) bougeAutres(dt);
    // la course : les adversaires galopent sur la piste
    if(c.rivals) c.rivals.forEach((v, i) => { const fin = c.t0 + c.tours * 6.2832;
      if(!v.fini){ const k = (v.t - c.t0) / (fin - c.t0), sprint = k > .8 ? 1.06 : 1, cible = R.go ? v.vb * sprint * (1 + .04 * Math.sin(R.t * .5 + i * 2)) : 0; v.v += Math.max(-4 * dt, Math.min(3.2 * dt, cible - v.v)); }
      else v.v = Math.max(1.6, v.v - 2 * dt);
      const sp = Math.hypot((OV.a + v.lane) * Math.sin(v.t), (OV.b + v.lane) * Math.cos(v.t)); v.t += v.v / sp * dt; if(!v.fini && v.t >= fin){ v.fini = true; }
      v.prog = (v.t - c.t0) / (6.2832 / OV.nb);
      const [x, z] = ovP(v.t, v.lane), [x2, z2] = ovP(v.t + .01, v.lane); v.h.root.position.set(x, 0, z); v.h.root.rotation.y = Math.atan2(x2 - x, z2 - z); v.h.update(dt, { gait:v.v < .2 ? 0 : v.v < 2.6 ? 1 : v.v < 5 ? 2 : 3, speedK:v.v / 7 }); });
    R.falls.forEach(f => { if(f.m.position.y > .06){ f.vy -= 9.8 * dt; f.m.position.y = Math.max(.06, f.m.position.y + f.vy * dt); f.m.position.z += dt * 1.2; } });
    // le dressage : on suit la figure dessinée au sol, à la bonne allure
    if(c.kind === 'dressage' && !R.done && !cp){ const m = c.moves[R.mi];
      if(m && m.halt && m.act){ const dist = Math.hypot(R.x - m.halt[0], R.z - m.halt[1]); R.haltD = Math.min(R.haltD == null ? 99 : R.haltD, dist);
        const ici = R.v < .15 && dist < 3.5, fait = m.act === 'cabre' ? R.cabreOK && R.cabre <= 0 : R.etr === m.act;
        if(ici){ R.haltT += dt; if(R.haltT >= 1 && fait) note(Math.max(5, 10 - Math.max(0, dist - .5) * 2), dist < 1.5 ? 'pile au bon endroit' : 'à ' + dist.toFixed(1).replace('.', ',') + ' m de la lettre'); } else { if(R.haltD < 3 && dist > 8) note(3, 'pas arrêtée : on est repartie trop tôt'); }
        api.hud({ halt:Math.min(1, R.haltT) }); }
      else if(m && m.halt){ const dist = Math.hypot(R.x - m.halt[0], R.z - m.halt[1]); R.haltD = Math.min(R.haltD == null ? 99 : R.haltD, dist);
        if(R.v < .15 && dist < 3){ R.haltT += dt; if(R.haltT >= 3) note(Math.max(4, 10 - Math.max(0, dist - .5) * 2.4), dist < 1.2 ? 'arrêt immobile, pile au bon endroit' : 'arrêt immobile, à ' + dist.toFixed(1).replace('.', ',') + ' m du rond'); } else { R.haltT = 0; if(R.haltD < 3 && dist > 7) note(3, 'pas d\'arrêt de 3 secondes'); }
        api.hud({ halt:R.haltT / 3 }); }
      else if(m){ let best = 1e9, bi = R.idx; for(let k = R.idx; k < Math.min(m.d.length, R.idx + 14); k++){ const dd = Math.hypot(R.x - m.d[k][0], R.z - m.d[k][1]); if(dd < best){ best = dd; bi = k; } } R.idx = bi;
        if(R.v > .3){ R.dev += Math.min(best, 4) * dt; R.devN += dt; R.gN += dt; if(R.gait === m.g && !manque(m).length) R.gOK += dt; }
        if(R.idx >= m.d.length - 3 || (best > 13 && R.devN > 4)){ const avg = R.devN ? R.dev / R.devN : 4, gf = R.gN ? R.gOK / R.gN : 0; if(best > 13) note(3, 'on a quitté la figure'); else { const why = (avg <= R.tol + .3 ? 'bien sur la ligne' : avg <= R.tol + 1.2 ? 'un peu à côté de la ligne' : 'trop loin de la ligne') + ', ' + (gf >= .9 ? 'bonne allure' : gf >= .6 ? 'pas toujours ' + ['', 'au pas', 'au trot', 'au galop'][m.g] : 'pas ' + ['', 'au pas', 'au trot', 'au galop'][m.g]); note(10 - Math.max(0, avg - R.tol) * 3.4 - (1 - gf) * 5, why); } }
        R.liveC = best <= R.tol + .3 ? 0 : best <= R.tol + 1.2 ? 1 : 2; }
    }
    let ck = 0; if(R.cabre > 0){ R.cabre -= dt; ck = Math.sin(Math.PI * Math.min(1, Math.max(0, 1 - R.cabre / 2.4))); if(R.cabre <= 0) api.sfx('ok'); }
    const tk = h.def.t || 1; h.root.position.set(R.x - fx * .55 * ck * tk, R.y + (h.clonerCavalier ? .45 : .62) * ck * tk, R.z - fz * .55 * ck * tk); h.root.rotation.y = R.a; h.root.rotation.x = -.78 * ck;
    const rk = cp === 'ruade' ? Math.abs(Math.sin(R.cap.t * 4.9)) * Math.min(1, (2.05 - R.cap.t) * 3) : 0; if(rk){ h.root.rotation.x += .36 * rk; h.root.position.y += .75 * tk * Math.sin(.36 * rk); }   // la croupe se lève, les pieds de devant restent au sol
    h.update(dt, { rue:rk, cabre:ck, gait:cp === 'refus' && R.cap.recule ? 1 : R.v < .2 ? 0 : R.v < 2.6 ? 1 : R.v < 5 ? 2 : 3, air:ck > .12 ? .5 * ck : air, speedK:cp === 'refus' && R.cap.recule ? .7 : R.v < 2.6 ? R.v / 1.7 : R.v < 5 ? R.v / 3.7 : R.v / 7, assis:R.assis });
    const st = R.v < .2 ? 0 : R.v < 2.6 ? 1 : R.v < 5 ? 2 : 3; R.beat = (R.beat || 0) + dt * [0, 3, 5.2, 6.8][st]; if(st && R.y <= 0 && R.beat >= 1){ R.beat = 0; api.sfx('sabot' + st); }
    rideCam(Math.min(1, dt * 4.5)); hud();
  }
  // la place pendant la course : les balises passées + la part du chemin vers la suivante
  function place(){ const c = R.c, o = c.obs[R.next]; if(!o) return 1 + c.rivals.filter(v => v.fini).length; const D = 6.2832 / OV.nb, tp = Math.atan2(R.z / OV.b, R.x / OV.a); let f = ((tp - (o.t - D)) % 6.2832 + 6.2832) % 6.2832; f = f > D * 1.5 ? 0 : Math.min(1, f / D); const me = R.next + f; return 1 + c.rivals.filter(v => v.prog > me).length; }
  // ce qui manque pour réussir la figure : les étriers, le trot assis, le rassembler…, la jambe en cession
  function manque(m){ const L = [];
    if(m.etr && R.etr !== m.etr) L.push({ sans:'Enlève tes étriers', avec:'Reprends tes étriers', etriv:'Pieds dans les étrivières' }[m.etr]);
    if(m.g === 2 && m.assis === true && !R.assis) L.push('Trot assis'); if(m.g === 2 && m.assis === false && R.assis) L.push('Trot enlevé');
    if(m.mode !== undefined && (R.mode || null) !== m.mode) L.push(m.mode === 'ras' ? 'Rassemble' : m.mode === 'all' ? 'Allonge' : 'Trot de travail (ni rassemblé ni allongé)');
    if(m.lat && R.v > .2 && Math.sign(R.steer) !== m.lat) L.push(m.lat > 0 ? 'Garde ◀ appuyé (jambe droite)' : 'Garde ▶ appuyé (jambe gauche)');
    return L; }
  function setEtr(v){ if(!R || R.done) return; R.etr = v; R.h.setEquip(R.eqBase, { rider:true, jacket:R.o.jacket, cru:!R.eqBase.selle, etriers:v, cavalier:joueur }); api.sfx('tap'); }
  function cabrer(){ if(!R || R.done || R.cabre > 0) return false; if(R.v > .3){ msg('Arrête-toi d\'abord : la pesade se demande à l\'arrêt', 'warn'); return false; }
    R.cabre = 2.4; api.sfx('cabre'); const m = R.c.moves && R.c.moves[R.mi]; if(m && m.act === 'cabre' && Math.hypot(R.x - m.halt[0], R.z - m.halt[1]) < 3.5) R.cabreOK = true; return true; }
  function note(n, why){ n = Math.round(Math.max(0, Math.min(10, n)) * 2) / 2; R.notes.push(n); (R.why = R.why || []).push(why || ''); msg('Note : ' + String(n).replace('.', ',') + ' / 10' + (why ? ' · ' + why : ''), n >= 7 ? 'good' : n >= 5 ? 'warn' : 'bad'); api.sfx(n >= 7 ? 'ok' : 'tap');
    R.mi++; R.idx = 0; R.dev = R.devN = R.gOK = R.gN = 0; R.haltT = 0; R.haltD = null; R.cabreOK = false; const m = R.c.moves[R.mi]; showPath(m); if(!m) end(false); }

  function termine(){ if(R && !R.done) end(false); }
  return { __cam:cam, modeles, termine, tiens, remonte, openStable, select, harness, refreshEquip, feed, spotsLeft, setTool:t => { if(ST) ST.tool = t; }, stable:() => ST, openRide, setGait, gaitBy:d => R && setGait(R.gait + d), jump, steer:s => { if(R) R.steer = s; }, ride:() => R, stop, resize, mode:() => mode,
    setEtr, setAssis:b => { if(R){ R.assis = !!b; api.sfx('tap'); } }, setMode:m => { if(R){ R.mode = m || null; api.sfx('tap'); } }, cabrer };
}
