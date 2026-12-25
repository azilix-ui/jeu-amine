/* Les Écuries et Khayl — le cheval et son cavalier en vrai modèle 3D articulé (25/12). Même contrat que l'ancien makeHorse de cheval.js, qui reste le secours.
   Le cheval regarde vers +Z, sa gauche est vers +X. Les jambes suivent le sol : chaque pied a sa trajectoire (appui, puis soutien) et les articulations se plient toutes seules (2 os).
   Le cavalier : bassin dans la selle, genoux au contact, pieds dans les étriers, mains qui accompagnent la bouche ; trot enlevé ou assis, équilibre au galop, suspension au saut. */
import { HEX } from './data.js';
import { pret, corps, matCheval, matCavalier, FAMILLE } from './modeles.js';
export const TAILLE = { essil:1.52, salma:1.38, amine:1.3, anis:1.78, imen:1.66, nour:1.4, yasmine:1.5, fares:1.42 };
const VESTE = { essil:'#1f3c88', salma:'#2f9e44', amine:'#ff8c1a', anis:'#0f766e', imen:'#b4235a', nour:'#7a4fc0', yasmine:'#d9822b', fares:'#2b6cb0' };
const { sin, cos, PI, min, max, abs, hypot, atan2, acos } = Math, TAU = PI * 2, borne = (x, a, b) => min(b, max(a, x)), doux = (a, b, x) => { const t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mel = (a, b, k) => a + (b - a) * k;
const hash = s => { let h = 7; for(const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export const nomCavalier = n => { const x = String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return FAMILLE.includes(x) ? x : x === 'papa' ? 'anis' : x === 'maman' ? 'imen' : null; };

/* ---------- le cavalier ---------- */
export function faitCavalier(THREE, id, veste, H){
  const m = pret(id); if(!m) return null; const mat = matCavalier(THREE, m, veste || VESTE[id] || '#1f3c88'), c = corps(THREE, m, mat, new THREE.Sphere(new THREE.Vector3(0, .7, 0), 1.4)), { os, R } = c, V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(); c.g.scale.setScalar(H);
  const P = os.map(V), G = os.map(Q), par = m.t.os.map(o => o[1]), X = new THREE.Vector3(1, 0, 0), a = V(), b = V(), d = V(), n = V(), p = V(), q = Q(), D = (i, j) => R[j].clone().sub(R[i]).normalize(), L = (i, j) => R[i].distanceTo(R[j]);
  const membres = [5, 8, 11, 14].map(i => ({ i, u:D(i, i + 1), v:D(i + 1, i + 2), l1:L(i, i + 1), l2:L(i + 1, i + 2) }));
  const place = i => { P[i].copy(R[i]).sub(R[par[i]]).applyQuaternion(G[par[i]]).add(P[par[i]]); };
  // un membre à deux os qui va jusqu'à « but », le coude ou le genou du côté de « pole »
  function membre(k, but, pole, fin){ const { i, u, v, l1, l2 } = membres[k]; place(i); d.copy(but).sub(P[i]); let dist = d.length(); n.copy(d).divideScalar(dist || 1); const s = borne(dist / (l1 + l2) / .995, 1, 1.12), A = l1 * s, B = l2 * s; dist = borne(dist, abs(A - B) + .01, (A + B) * .999);
    p.copy(pole).addScaledVector(n, -pole.dot(n)).normalize(); const ca = borne((A * A + dist * dist - B * B) / (2 * A * dist), -1, 1); a.copy(n).multiplyScalar(ca).addScaledVector(p, Math.sqrt(1 - ca * ca)); P[i + 1].copy(P[i]).addScaledVector(a, A); G[i].setFromUnitVectors(u, a);
    P[i + 2].copy(P[i]).addScaledVector(n, dist); b.copy(P[i + 2]).sub(P[i + 1]).normalize(); G[i + 1].setFromUnitVectors(v, b); if(fin) G[i + 2].copy(fin); else G[i + 2].copy(G[i + 1]); }
  /* o (en mètres, dans le repère du dos) : bassin [x,y,z], incl (buste), dos (rond), tete, roulis, mains et pieds [[x,y,z],[x,y,z]], coudes, genoux (pôles), talon (angle), ouvre */
  const m3 = V(), pole = V(), fq = Q(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
  function pose(o){ const ro = o.roulis || 0; P[0].set(o.bassin[0] / H, o.bassin[1] / H, o.bassin[2] / H); const T = [o.incl * .45, o.incl * .8, o.incl + (o.dos || 0), o.incl * .55, o.tete || 0]; for(let i = 0; i < 5; i++){ eu.set(T[i], o.tourne && i > 2 ? o.tourne : 0, ro * (1 - i * .25)); G[i].setFromEuler(eu); if(i) place(i); }
    for(let k = 0; k < 2; k++){ const s = k ? -1 : 1; m3.set(...o.mains[k]).divideScalar(H); pole.set(s * .35, -1, -.55); membre(k, m3, pole); m3.set(...o.pieds[k]).divideScalar(H); pole.set(...o.genoux[k]); eu.set(o.talon || 0, s * (o.ouvre == null ? .28 : o.ouvre), 0); fq.setFromEuler(eu); membre(2 + k, m3, pole, fq); }
    for(let i = 0; i < os.length; i++){ const j = par[i]; if(j == null){ os[i].position.copy(P[i]); os[i].quaternion.copy(G[i]); } else { q.copy(G[j]).invert(); os[i].position.copy(P[i]).sub(P[j]).applyQuaternion(q); os[i].quaternion.copy(q).multiply(G[i]); } } }
  return { ...c, id, H, mat, pose, P, l1:membres[2].l1 * H, l2:membres[2].l2 * H, lb:(membres[0].l1 + membres[0].l2) * H, hanche:R[11].clone().multiplyScalar(H), assise:(R[0].y - R[11].y + .062) * H, main:P }; }

/* ---------- le cheval ---------- */
// par allure : cadence (foulées par seconde), part d'appui, demi-longueur d'appui, hauteur des pieds devant et derrière, décalage de chaque jambe (avant gauche, avant droite, arrière gauche, arrière droite)
const AL = [null, { f:1, d:.62, a:.5, h:[.13, .1], off:[.75, .25, 0, .5] }, { f:1.4, d:.42, a:.5, h:[.24, .17], off:[0, .5, .5, 0] }, { f:1.9, d:.3, a:.52, h:[.34, .26], off:[.52, .73, .8, 0] }];
export function makeHorse3d(THREE, def, coat){
  const M = pret('cheval'), graine = hash(def.id || def.n || 'x'), mat = matCheval(THREE, M, def, coat, graine), C = corps(THREE, M, mat, new THREE.Sphere(new THREE.Vector3(0, 1.1, 0), 2.6)), { os, R } = C, T = M.t;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.add(C.g); const L = (color, map) => new THREE.MeshLambertMaterial({ color, map:map || null }), Ph = (color, sh = 40, sp = '#555') => new THREE.MeshPhongMaterial({ color, shininess:sh, specular:sp });
  const add = (parent, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; }, v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3();
  // le profil du dos : distance de la peau à l'axe du tronc, à la hauteur z et à l'angle a (0 = le dessus, vers la gauche du cheval)
  const lire = (t, u, a) => { a = ((a + PI) % TAU + TAU) % TAU / TAU * 48; u = borne(u, 0, t.length - 1.001); const i = u | 0, j = min(47, a | 0), f = u - i, g = a - j; return mel(mel(t[i][j], t[i][j + 1], g), mel(t[i + 1][j], t[i + 1][j + 1], g), f); };
  const dos = (z, a, e = 0) => { const r = lire(T.dos.r, (z - T.dos.z[0]) / (T.dos.z[1] - T.dos.z[0]) * 27, a) + e; return [sin(a) * r, T.dos.y + cos(a) * r, z]; };
  const [ta, tb] = [T.tete.a, T.tete.b], tl = hypot(tb[1] - ta[1], tb[2] - ta[2]), tu = [(tb[1] - ta[1]) / tl, (tb[2] - ta[2]) / tl];
  const tet = (s, a, e = 0) => { const r = lire(T.tete.r, (s - T.tete.s[0]) / (T.tete.s[1] - T.tete.s[0]) * 19, a) + e, c = cos(a) * r; return [sin(a) * r, ta[1] + (tb[1] - ta[1]) * s + tu[1] * c, ta[2] + (tb[2] - ta[2]) * s - tu[0] * c]; };
  // une nappe posée sur la peau : f(u, v) -> [x, y, z], u et v de 0 à 1
  function nappe(parent, m, f, nu = 16, nv = 24, dx = [0, 0, 0]){ const p = [], uv = [], ix = []; for(let i = 0; i <= nu; i++) for(let j = 0; j <= nv; j++){ const c = f(i / nu, j / nv); p.push(c[0] - dx[0], c[1] - dx[1], c[2] - dx[2]); uv.push(i / nu, j / nv); if(i < nu && j < nv){ const a = i * (nv + 1) + j; ix.push(a, a + nv + 1, a + 1, a + 1, a + nv + 1, a + nv + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); m.side = THREE.DoubleSide; const o = new THREE.Mesh(g, m); parent.add(o); return o; }
  const tube = (parent, m, pts, r = .006, dx = [0, 0, 0], ferme = false) => { const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(c => new THREE.Vector3(c[0] - dx[0], c[1] - dx[1], c[2] - dx[2])), ferme), pts.length * 3, r, 5, ferme), m); parent.add(o); return o; };
  const suite = (n, f) => Array.from({ length:n + 1 }, (_, i) => f(i / n));
  // une lanière plate posée sur la tête, entre deux points [s, angle]
  const laniere = (parent, m, f, w, n = 16, dx = DT) => nappe(parent, m, (u, v) => f(u, (v - .5) * w), n, 1, dx), DT = [R[3].x, R[3].y, R[3].z];

  // les repères du pansage, accrochés aux os
  const A = {}, mark = (i, nom, p) => { const o = new THREE.Object3D(); o.position.set(p[0] - R[i].x, p[1] - R[i].y, p[2] - R[i].z); os[i].add(o); A[nom] = o; };
  mark(0, 'epaule', dos(.42, 1.45)); mark(0, 'flanc', dos(.02, 1.5)); mark(0, 'dos', dos(-.1, .65)); mark(0, 'croupe', dos(-.55, .85)); mark(0, 'ventre', dos(-.12, 2.1)); mark(0, 'cuisse', dos(-.68, 1.6));
  mark(1, 'criniere2', [.1, 1.68, .55]); mark(2, 'criniere1', [.09, 1.86, .82]); mark(1, 'encolure', [.15, 1.45, .72]); mark(3, 'oeil', tet(.28, 1.25)); mark(3, 'naseau', tet(.95, .9)); mark(3, 'chanfrein', tet(.6, .8)); mark(3, 'bouche', tet(1.02, 0)); mark(5, 'queue', [.06, .95, -1.17]);
  [10, 14, 18, 22].forEach((i, k) => mark(i, 'sabot' + k, [R[i].x + .05 * (k % 2 ? -1 : 1), .05, R[i].z + .05])); mark(9, 'canon', [.15, .34, .44]); mark(17, 'jarret', [.18, .6, -.9]);

  // les yeux, brillants, posés dans l'orbite
  [[.088, 1.697, 1.137], [-.1, 1.7, 1.21]].forEach(p => { const y = add(os[3], new THREE.SphereGeometry(.021, 14, 10), Ph('#1a0f0a', 120, '#fff'), p[0] - R[3].x, p[1] - R[3].y, p[2] - R[3].z); y.scale.set(.75, .9, 1.15); });
  // les fanons des chevaux de trait et des poneys
  const FAN = ['Frison', 'Percheron', 'Shetland', 'Irish Cob', 'Shire', 'Clydesdale'].includes(def.race); if(FAN) [10, 14, 18, 22].forEach(i => { const f = add(os[i], new THREE.CylinderGeometry(.052, .098, .17, 12, 1, true), L((def.bal || 0) >= 4 || def.race === 'Shetland' ? '#efe9dc' : coat.l), 0, -.045, -.012); f.material.side = THREE.DoubleSide; });
  if(['Frison', 'Shetland', 'Pure race espagnole', 'Irish Cob'].includes(def.race)) os[4].scale.set(1.3, 1.1, 1.25);
  const sh = add(root, new THREE.CircleGeometry(.75, 24), new THREE.MeshBasicMaterial({ color:0, transparent:true, opacity:.24, depthWrite:false }), 0, .012, -.05); sh.rotation.x = -PI / 2; sh.scale.set(.62, 1.6, 1);

  // ---------- la sellerie ----------
  const TX = {}; const bruit = (k, f) => { if(TX[k]) return TX[k]; const c = document.createElement('canvas'); c.width = c.height = 64; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); t.colorSpace = THREE.SRGBColorSpace; return TX[k] = t; };
  const paillete = () => bruit('p', g => { g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 64, 64); for(let i = 0; i < 260; i++){ g.fillStyle = ['#fff', '#fff6c2', '#c9c9c9', '#f0f0ff'][i % 4]; g.fillRect(Math.random() * 64, Math.random() * 64, 1.6, 1.6); } }), laine = () => bruit('d', g => { g.fillStyle = '#eee'; g.fillRect(0, 0, 64, 64); for(let i = 0; i < 200; i++){ g.fillStyle = i % 2 ? 'rgba(255,255,255,.5)' : 'rgba(200,200,200,.5)'; g.beginPath(); g.arc(Math.random() * 64, Math.random() * 64, 1 + Math.random() * 2.2, 0, 7); g.fill(); } }), matelas = () => bruit('m', g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 2; for(let i = -64; i < 128; i += 16){ g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.moveTo(i + 64, 0); g.lineTo(i, 64); g.stroke(); } });
  const sombre = (h, k) => '#' + new THREE.Color(h).multiplyScalar(k).getHexString(), fini = (h, f, t) => f === 'p' ? new THREE.MeshPhongMaterial({ color:h, map:paillete(), shininess:90, specular:'#fff', emissive:sombre(h, .12) }) : f === 'd' ? L(h, laine()) : L(h, t || null);
  const tack = new THREE.Group(), headTack = new THREE.Group(), rider = new THREE.Group(), jambe = [9, 13, 17, 21].map(i => { const g = new THREE.Group(); os[i].add(g); return g; }), pied = [10, 14].map(i => { const g = new THREE.Group(); os[i].add(g); return g; }); body.add(tack, rider); os[3].add(headTack); rider.visible = false;
  const vide = g => { while(g.children.length){ const o = g.children[0]; g.remove(o); o.traverse(n => { if(n.isSkinnedMesh){ n.skeleton.dispose(); n.material.dispose(); return; } if(n.geometry) n.geometry.dispose(); if(n.material) n.material.dispose(); }); } };
  let rv = null, cav = null, mors = [], eqo = {}, SEL = null, cleCav = '';
  // la selle : hauteur du siège le long de z ; le creux est vers z = -0,06
  const siege = z => dos(z, 0)[1] + .05 + doux(.04, .2, z) * .045 + doux(-.15, -.3, z) * .07;

  // la place du cavalier : genoux et pieds posés contre les flancs, à la bonne longueur de jambe
  function assois(o){ const c = cav, cru = !!o.cru, z0 = cru ? .02 : -.06, y0 = (cru ? dos(z0, 0)[1] : siege(z0)) + c.assise, hx = c.hanche.x, hy = y0 - (c.R[0].y - c.R[11].y) * c.H, long = o.etriers === 'sans' || o.etriers === 'etriv' || cru, K = [], F = [], Po = [];
    const cherche = (ox, oy, oz, z, e, l, a0) => { let b = null, bd = 9; for(let a = a0; a < 2.3; a += .03){ const p = dos(z, a, e), d = abs(hypot(p[0] - ox, p[1] - oy, p[2] - oz) - l); if(d < bd){ bd = d; b = p; b.a = a; } } return b; };
    const k = cherche(hx, hy, z0, z0 + (long ? .15 : .2), .05 * c.H * .75 + .02, c.l1 * 1.04, .5), f = cherche(k[0], k[1], k[2], z0 + (long ? -.0 : .02), .05 * c.H + .02, c.l2 * (long ? 1.02 : .985), k.a + .1);
    for(const s of [1, -1]){ K.push([s * k[0], k[1], k[2]]); F.push([s * f[0], f[1], f[2]]); const mx = (hx + f[0]) / 2, my = (hy + f[1]) / 2, mz = (z0 + f[2]) / 2; Po.push([s * (k[0] - mx), k[1] - my, k[2] - mz]); }
    return { y0, z0, K, F, Po, long }; }

  function setEquip(eq = {}, o = {}){
    vide(tack); vide(headTack); jambe.forEach(vide); pied.forEach(vide); rv = null; mors = []; eqo = o; rider.visible = !!o.rider;
    const col = k => eq[k] ? HEX[String(eq[k]).split('~')[0]] || '#555' : null, fin = k => eq[k] ? String(eq[k]).split('~')[1] || '' : '', harn = o.tack !== false, F = (k, t) => fini(col(k), fin(k), t);
    // le cavalier d'abord : la longueur des étriers dépend de lui
    if(o.rider){ const id = nomCavalier(o.cavalier) && pret(nomCavalier(o.cavalier)) ? nomCavalier(o.cavalier) : FAMILLE.filter(pret)[graine % max(1, FAMILLE.filter(pret).length)], cle = id + (o.jacket || '');
      if(cle !== cleCav || !cav){ vide(rider); cav = id ? faitCavalier(THREE, id, o.jacket, borne(TAILLE[id] / (def.t || 1), 1.36, 1.86)) : null; cleCav = cle; if(cav) rider.add(cav.g); }
      if(cav) SEL = assois(o); }
    if(!cav) SEL = null;
    if(harn && col('tapis')){ const forme = (e, r = 0) => (u, v) => { const k = u * 2 - 1, a = k * (1.2 - r), c = abs(k), w = 1 - doux(.8, 1, c) * .1, z = mel(-.36 + r * .2, .27 - r * .2 + c * .07, (v - .5) * w + .5); return dos(z, a, e); };
      nappe(tack, F('tapis', matelas()), forme(.016), 28, 14); const li = L('#f4f1ea'), B = forme(.017), bord = [...suite(14, t => B(0, t)), ...suite(28, t => B(t, 1)).slice(1), ...suite(14, t => B(1, 1 - t)).slice(1), ...suite(28, t => B(1 - t, 0)).slice(1, -1)]; tube(tack, li, bord, .008, [0, 0, 0], true); }
    if(harn && col('amortisseur')){ nappe(tack, F('amortisseur'), (u, v) => { const k = u * 2 - 1, c = abs(k), z = mel(-.33, .27, (v - .5) * (1 - doux(.7, 1, c) * .22) + .5); return dos(z, k * .56, .028 - doux(.85, 1, c) * .008); }, 20, 12); if(fin('amortisseur') === 'd') [.27, -.33].forEach(z => tube(tack, L('#f7f2e6', laine()), suite(12, t => dos(z, (t * 2 - 1) * .5, .024)), .017)); }
    if(harn && col('selle')){ const cu = Ph(col('selle'), 46, '#4a4038'), cu2 = Ph(sombre(col('selle'), .72), 40, '#3a322c'), ac = Ph('#c9ced6', 90, '#fff'), sg = L('#33251c');
      // le quartier (avec son avancée devant le genou), le siège creusé, le pommeau et le troussequin
      [1, -1].forEach(s => { nappe(tack, cu, (u, v) => { const a = mel(.22, 1.42, u), av = .16 + .13 * sin(PI * min(1, u * 1.05)) - doux(.82, 1, u) * .12, ar = -.2 + .1 * u + doux(.82, 1, u) * .07; return dos(mel(ar, av, v), s * a, .04 + .008 * sin(PI * v)); }, 18, 12);
        nappe(tack, cu2, (u, v) => { const a = mel(.62, 1.08, u); return dos(mel(.2, .25, v) + .035 * sin(PI * u), s * a, .048 + .022 * sin(PI * v) * sin(PI * u)); }, 8, 6);   // le taquet du genou
        nappe(tack, cu2, (u, v) => { const a = mel(.2, .62, u); return dos(mel(-.17, .13, v), s * a, .05 + .006 * sin(PI * v)); }, 6, 6); });   // le petit quartier
      const larg = z => .085 + .075 * doux(.1, -.2, z) - .03 * doux(-.25, -.33, z) - .02 * doux(.14, .24, z);
      nappe(tack, cu, (u, v) => { const z = mel(-.32, .24, v), k = u * 2 - 1, w = larg(z), bout = min(1, min(v, 1 - v) * 9); return [k * w, siege(z) - .055 * abs(k) ** 2.4 - (1 - bout) ** 2 * .05, z]; }, 14, 22);
      nappe(tack, sg, (u, v) => dos(mel(.1, .19, v), mel(1.3, TAU - 1.3, u), .018), 30, 2);   // la sangle
      const f = SEL && !SEL.long ? SEL.F : SEL && o.etriers === 'etriv' ? SEL.F : [1, -1].map(s => { const p = dos(-.02, s * 1.75, .06); return p; });
      [1, -1].forEach((s, i) => { if(o.etriers === 'sans'){ tube(tack, sg, [dos(.06, s * .3, .055), dos(.2, s * .1, .075), dos(.27, -s * .5, .05)], .009); const e = add(tack, new THREE.TorusGeometry(.05, .008, 6, 16), ac, ...dos(.27, -s * .62, .05)); e.rotation.y = -s * .9; return; }   // les étriers croisés devant la selle
        const [fx, fy, fz] = f[i], hy = o.etriers === 'etriv' ? fy - .03 : fy - .075 * (cav ? cav.H : 1.5) + .118, haut = dos(.05, s * .5, .058), mil = dos(.06, s * 1.05, .062), w = .014; nappe(tack, sg, (u, v) => { const k = u * 2, p = k < 1 ? haut.map((c, j) => mel(c, mil[j], k)) : mil.map((c, j) => mel(c, [fx, hy, fz + .03][j], k - 1)); return [p[0] + s * .002, p[1], p[2] + (v - .5) * 2 * w]; }, 12, 1);
        if(o.etriers !== 'etriv'){ const g = new THREE.Group(); g.position.set(fx, fy - .075 * (cav ? cav.H : 1.5) - .012, fz + .03 * (cav ? cav.H : 1.5) + .025); g.rotation.y = s * .28; tack.add(g); const r = .062; tube(g, ac, suite(12, t => { const a = PI * t; return [cos(a) * r, .012 + sin(a) * .115, 0]; }), .0065); add(g, new THREE.BoxGeometry(r * 2 + .01, .012, .045), ac); } }); }
    [0, 1, 2, 3].forEach(k => { const dv = k < 2; if(harn && col('guetres')){ const m = F('guetres'); const g = add(jambe[k], new THREE.CylinderGeometry(dv ? .053 : .056, dv ? .049 : .052, dv ? .22 : .26, 14, 1, true), m, 0, dv ? -.19 : -.25, dv ? -.004 : -.0); m.side = THREE.DoubleSide; [.07, 0, -.07].forEach(y => { const b = add(g, new THREE.TorusGeometry(dv ? .052 : .055, .0045, 4, 18), L(sombre(col('guetres'), .6)), 0, y, 0); b.rotation.x = PI / 2; }); }
      if(dv && harn && col('cloches')){ const m = F('cloches'); add(pied[k], new THREE.CylinderGeometry(.052, .088, .1, 16, 1, true), m, 0, -.065, .03).rotation.x = -.12; m.side = THREE.DoubleSide; } });
    // la tête : le bonnet est peint sur les oreilles et le front ; le nœud ; le filet ou le licol au plus juste
    const u = mat.userData.u; u.uBonK.value = col('bonnet') ? 1 : 0; if(col('bonnet')) u.uBon.value.set(col('bonnet'));
    if(eq.noeud){ const mn = fini(HEX[String(eq.noeud).split('~')[0]] || eq.noeud, String(eq.noeud).split('~')[1] || ''), c = [0, 1.83, .9]; [1, -1].forEach(s => { const n = add(headTack, new THREE.ConeGeometry(.055, .12, 6), mn, s * .05, c[1] - DT[1], c[2] - DT[2]); n.rotation.z = s * PI / 2; n.scale.z = .5; }); add(headTack, new THREE.SphereGeometry(.022, 8, 6), mn, 0, c[1] - DT[1], c[2] - DT[2]); }
    const filet = harn && o.filet !== false && col('filet');
    const tour = (m, s, w, e = .008) => laniere(headTack, m, (t, k) => tet(s + k / tl, t * TAU - PI, e), w, 36), montant = (m, s0, a0, s1, a1, w, e = .009) => [1, -1].forEach(c => laniere(headTack, m, (t, k) => tet(mel(s0, s1, t), c * (mel(a0, a1, t) + k * 8), e), w, 14));
    const tetiere = (m, w) => { const h = [1, -1].map(c => tet(.0, c * 1.85, .01)); laniere(headTack, m, (t, k) => { const a = t * PI, x = -cos(a) * -h[0][0]; return [x, mel(h[0][1], 1.835, sin(a) ** .8), mel(h[0][2], .945, sin(a)) + k]; }, w, 20); };
    if(filet){ const m = Ph(col('filet'), 40, '#443a33'), ac = Ph('#d7dce4', 90, '#fff'); tour(m, .58, .026); montant(m, .0, 1.85, .84, 1.78, .02); tetiere(m, .026); laniere(headTack, m, (t, k) => tet(.1 + k / tl, (t * 2 - 1) * 1.8, .01), .022, 18); laniere(headTack, m, (t, k) => { const a = mel(1.85, TAU - 1.85, t), p = tet(.02, a, .012 + .012 * sin(PI * t)); p[1] += k; return p; }, .015, 20);
      [1, -1].forEach(s => { const p = tet(.86, s * 1.8, .014), r = add(headTack, new THREE.TorusGeometry(.036, .0065, 6, 18), ac, p[0] - DT[0], p[1] - DT[1], p[2] - DT[2]); r.rotation.y = PI / 2 - s * .15; mors.push(r); });
      const g = new THREE.BufferGeometry(), n = 11; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 2 * 2 * 3), 3)); const ix = []; for(let c = 0; c < 2; c++) for(let i = 0; i < n - 1; i++){ const a = c * n * 2 + i * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } g.setIndex(ix); rv = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color:sombre(col('filet'), .8), side:THREE.DoubleSide })); rv.frustumCulled = false; rv.userData.n = n; tack.add(rv); }
    else if(col('licol') && o.licol !== false){ const m = F('licol'); tour(m, .55, .032, .01); montant(m, .0, 1.85, .55, 1.7, .03, .01); tetiere(m, .032); laniere(headTack, m, (t, k) => { const a = mel(1.85, TAU - 1.85, t); return tet(.04 + k / tl, a, .012); }, .028, 20); const p = tet(.55, PI, .03); add(headTack, new THREE.TorusGeometry(.024, .006, 6, 16), Ph('#d9c58a', 90, '#fff'), p[0] - DT[0], p[1] - DT[1], p[2] - DT[2]); }
    if(cav && o.rider) anime(0, {}); }

  /* ---------- l'animation ---------- */
  let ph = (graine % 10) / 10, idle = Math.random() * 9; const w = [1, 0, 0, 0], E = { air:0, rue:0, cabre:0, eat:0, assis:0, vite:0 }, JB = [7, 11, 15, 19], cible = [0, 0, 0], X = {};
  // la trajectoire d'un pied : z en avant, y au-dessus du sol, q = le sabot qui se plie
  function pas(g, p, dv, c){ const l = AL[g], D = l.d; if(p < D){ const u = p / D, r = doux(.78, 1, u); c[0] = l.a * (1 - 2 * u); c[2] = r * .55; c[1] = r * .055; } else { const u = (p - D) / (1 - D), e = u - sin(TAU * u) / TAU * .75, s = sin(PI * u ** .85); c[0] = l.a * (-1 + 2 * e); c[1] = l.h[dv ? 0 : 1] * s + .055 * (1 - doux(0, .3, u)); c[2] = (dv ? 1.35 : 1) * sin(PI * min(1, u * 1.08) ** .8) + .55 * (1 - doux(0, .25, u)); } }
  const pos = { y:0, tan:0, rou:0 };
  // une jambe : le pied (cible en z et y, dans le repère du corps), l'épaule ou la hanche qui avance, puis deux os
  function plie(k, tz, ty, q, prot){ const b = JB[k], dv = k < 2, s0 = dv ? -prot * .3 : -prot * .26, R0 = R[b], R1 = R[b + 1], R2 = R[b + 2], R3 = R[b + 3], cs = cos(s0), sn = sin(s0), dy = R1.y - R0.y, dz = R1.z - R0.z, ey = R0.y + dy * cs - dz * sn, ez = R0.z + dy * sn + dz * cs;
    const l1 = hypot(R2.y - R1.y, R2.z - R1.z), l2 = hypot(R3.y - R2.y, R3.z - R2.z), r1 = atan2(R2.z - R1.z, R1.y - R2.y), r2 = atan2(R3.z - R2.z, R2.y - R3.y); let d = borne(hypot(ty - ey, tz - ez), .2, (l1 + l2) * .999); const f = atan2(tz - ez, ey - ty), al = acos(borne((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), g1 = f + (dv ? al : -al), ky = ey - cos(g1) * l1, kz = ez + sin(g1) * l1, fy = ey - cos(f) * d, fz = ez + sin(f) * d, g2 = atan2(fz - kz, ky - fy);
    const G1 = -(g1 - r1), G2 = -(g2 - r2); os[b].rotation.x = s0; os[b + 1].rotation.x = G1 - s0; os[b + 2].rotation.x = G2 - G1; os[b + 3].rotation.x = q - G2; }
  function anime(dt, st){
    const g = st.gait || 0, air = st.air, vol = air != null && !st.cabre, k = min(1, dt * 9), sk = st.speedK || 1; idle += dt; for(let i = 0; i < 4; i++) w[i] += ((i === g ? 1 : 0) - w[i]) * (dt ? k : 1);
    const L9 = (n, c, v) => { E[n] += (c - E[n]) * min(1, dt * v); }; L9('air', vol ? 1 : 0, 16); L9('eat', st.eat ? 1 : 0, 3); L9('assis', st.assis ? 1 : 0, 5); L9('vite', g === 3 ? doux(.85, 1.1, sk) : 0, 3); E.rue = st.rue || 0; E.cabre = st.cabre || 0; if(vol) E.a = air; const a = E.a || 0;
    if(g) ph = (ph + dt * AL[g].f * mel(1, sk, .85) / (def.t || 1) ** .8) % 1; const t = ph * TAU, wm = 1 - w[0], sol = 1 - E.air;
    // le corps : il monte et bascule avec l'allure
    pos.y = sol * (w[1] * .012 * cos(t * 2) + w[2] * (.032 * -cos(t * 2 - 1.1) - .012) + w[3] * (.055 * cos(t - 5.3) - .03) + w[0] * sin(idle * 1.4) * .003); pos.tan = sol * (w[1] * .012 * sin(t * 2) + w[3] * .085 * cos(t - 4.1)) + E.air * -.4 * cos(PI * a); pos.rou = sol * (w[1] * .022 * sin(t) + w[2] * .012 * sin(t));
    const ct = cos(pos.tan), sn = sin(pos.tan), py = 1.1; body.rotation.set(pos.tan, 0, pos.rou); body.position.set(0, py - py * ct + pos.y, -py * sn);
    for(let i = 0; i < 4; i++){ const dv = i < 2, f = R[JB[i] + 3]; let z = 0, y = 0, q = 0, pr = 0; for(let j = 1; j < 4; j++) if(w[j] > .01){ pas(j, (ph + AL[j].off[i]) % 1, dv, cible); const r = j === 3 ? mel(.8, 1.08, borne(sk - .3, 0, 1)) : borne(sk, .5, 1.25) ** .5; z += w[j] * cible[0] * r; y += w[j] * cible[1]; q += w[j] * cible[2]; pr += w[j] * cible[0] * r / .5; }
      if(w[0] > .5 && i === 2 + (graine & 1) && !st.eat){ const re = doux(.55, .8, sin(idle * .23)) * w[0]; y += .035 * re; z += .05 * re; q += .5 * re; }   // au repos, un postérieur se délasse
      // du sol au repère du corps
      const wy = f.y + y - body.position.y, wz = f.z + z - body.position.z; let ty = wy * ct + wz * sn, tz = -wy * sn + wz * ct, qq = q - pos.tan;
      if(E.air > .01){ const e = E.air, b = i % 2 ? .06 : 0; let ay, az, aq, ap; if(dv){ const pl = doux(0, .28, a + b * .5) * (1 - doux(.62, .92, a)), rec = doux(.62, .95, a); ay = f.y + .52 * pl + .05 * rec; az = f.z + .16 * pl + .34 * rec; aq = 1.75 * pl - .15 * rec; ap = 1.5 * pl + 1. * rec; } else { const po = 1 - doux(.08, .38, a), pl = doux(.18, .5, a + b * .5) * (1 - doux(.86, 1.05, a)); ay = f.y + .08 * po + .4 * pl; az = f.z - .42 * po - .2 * pl + .18 * doux(.8, 1, a); aq = .7 * po + 1.3 * pl; ap = -1.2 * po - .5 * pl; }
        ty = mel(ty, ay, e); tz = mel(tz, az, e); qq = mel(qq, aq, e); pr = mel(pr, ap, e); }
      if(E.rue > .01){ const e = E.rue; if(dv){ ty = mel(ty, f.y, e); tz = mel(tz, f.z - .12, e); qq *= 1 - e; pr = mel(pr, -.2, e); } else { ty = mel(ty, f.y + .62, e); tz = mel(tz, f.z - .72, e); qq = mel(qq, .9, e); pr = mel(pr, -1.7, e); } }
      if(E.cabre > .01){ const e = E.cabre; if(dv){ ty = mel(ty, f.y + .5 - (i % 2) * .1, e); tz = mel(tz, f.z + .16, e); qq = mel(qq, 1.6, e); pr = mel(pr, 1.4, e); } else { ty = mel(ty, f.y - .08, e); tz = mel(tz, f.z + .34, e); qq = mel(qq, .78, e); pr = mel(pr, 1.2, e); } }
      plie(i, tz, ty, qq, pr); }
    // l'encolure, la tête, les oreilles et la queue
    const mo = eqo.rider ? 1 : 0, bal = sol * (w[1] * .055 * sin(t * 2 + .6) + w[2] * .015 * sin(t * 2) + w[3] * .085 * cos(t - 3.5)), saut = E.air * .34 * sin(PI * a) - E.air * pos.tan * .35, e = E.eat; os[1].rotation.x = bal + saut * .7 + e * .8 + w[3] * .1 + E.vite * .1 + w[0] * sin(idle * .7) * .025 + E.rue * .5 - E.cabre * .1; os[2].rotation.x = bal * .4 + saut * .3 + e * .62 + mo * .05 + E.rue * .2 + E.cabre * .25; os[3].rotation.x = -bal * .9 + mo * (.22 - w[3] * .1 - E.vite * .16) + e * (.12 + sin(idle * 9) * .035) - saut * .5; os[1].rotation.y = w[0] * sin(idle * .31) * .07 * (1 - e); os[3].rotation.y = w[0] * sin(idle * .43 + 1) * .1 * (1 - e);
    os[4].rotation.set(wm * (.1 + w[2] * .14 + w[3] * .3) + E.air * .18 + E.rue * .45, 0, sin(idle * 1.2) * .05 + wm * .05 * sin(t)); os[5].rotation.set(wm * w[3] * .15 + .04 * sin(t * 2) * wm, 0, sin(idle * 1.2 - .7) * .11 * (w[0] + .4) + wm * .08 * sin(t - .8)); os[6].rotation.set(-w[3] * .12 + .06 * sin(t * 2 - .9) * wm, 0, sin(idle * 1.2 - 1.4) * .16 * (w[0] + .4) + wm * .1 * sin(t - 1.6));
    if(rider.visible && cav) monte(t, a); if(rv) renes(); }
  // le cavalier suit le cheval
  function monte(t, a){ const S = SEL, H = cav.H, gal = w[3] * (1 - E.air), tro = w[2] * (1 - E.air), enl = tro * (1 - E.assis) * (S.long ? .15 : 1), lev = .5 - .5 * cos(t), eq = max(E.vite * gal, 0) * (S.long ? .4 : 1), air = E.air * sin(PI * borne(a, 0, 1)) ** .7, su = max(air, eq * .75);
    const y = S.y0 + enl * lev * .075 * H * .7 + su * .085 * H * .7 - (tro * E.assis * .012 * cos(t * 2)) + gal * (1 - eq) * .012 * cos(t - 4), z = S.z0 + enl * lev * .05 - su * .05 + w[1] * .012 * sin(t * 2) + gal * (1 - eq) * .025 * cos(t - 3.6);
    const incl = .02 + enl * (.12 + .06 * lev) + gal * .06 + eq * .5 + air * .72 - pos.tan * .55 * (1 - E.air) - E.rue * .55 + E.cabre * .62, bx = w[1] * .008 * sin(t);
    const av = S.y0 + mel(.1, .06, su) * H, mz = .2 + bal2(t) + su * .16 + E.cabre * .12; X.bassin = [bx, y, z]; X.incl = incl; X.dos = .03 + su * .08; X.tete = -.02 + incl * .22 - pos.tan * .3; X.roulis = -pos.rou * .5; X.tourne = 0; const my = max(av - su * .08 - E.air * .05, dos(min(.45, mz), 0)[1] + .1);
    X.mains = [[.075, my, mz], [-.075, my, mz]]; X.pieds = S.F; X.genoux = S.Po; X.talon = S.long && eqo.etriers !== 'etriv' ? .22 : -.12 - su * .06; X.ouvre = .3; cav.pose(X); }
  const bal2 = t => w[1] * .03 * sin(t * 2 + .6) + w[3] * .045 * cos(t - 3.5) * (1 - E.air);
  function renes(){ const p = rv.geometry.attributes.position, n = rv.userData.n; body.updateWorldMatrix(true, false); os[0].updateWorldMatrix(false, true); C.inv = (C.inv || new THREE.Matrix4()).copy(body.matrixWorld).invert(); const on = rider.visible && cav;
    for(let c = 0; c < 2; c++){ const s = c ? -1 : 1; mors[c].getWorldPosition(v1).applyMatrix4(C.inv); if(on){ const m = cav.P[c ? 10 : 7]; v2.copy(m).multiplyScalar(cav.H); v2.y -= .01; v2.z += .045 * cav.H; } else { const q = dos(.34, s * .3, .04); v2.set(...q); }
      for(let i = 0; i < n; i++){ const u = i / (n - 1), af = (on ? .035 : .12) * 4 * u * (1 - u); v3.copy(v1).lerp(v2, u); v3.y -= af; v3.x += s * .05 * 4 * u * (1 - u); const j = (c * n + i) * 2; p.setXYZ(j, v3.x, v3.y + .0085, v3.z); p.setXYZ(j + 1, v3.x, v3.y - .0085, v3.z); } } p.needsUpdate = true; }
  function update(dt, st = {}){ anime(dt, st); }
  // la chute : un second cavalier, qui finit assis par terre (assieds(1))
  function clonerCavalier(){ if(!cav || !SEL) return null; const c = faitCavalier(THREE, cav.id, eqo.jacket, cav.H), g = new THREE.Group(), S = SEL, H = c.H, W = { ...X }; g.add(c.g); const m2 = (a, b, k) => a.map((q, i) => q.map((v, j) => mel(v, b[i][j], k)));
    g.userData.assieds = k => { const y = mel(S.y0, 1.5 + .1 * H, k); c.pose({ ...W, bassin:[0, y, mel(S.z0, 0, k)], incl:mel(.2, -.12, k), tete:mel(0, .1, k), dos:.1, mains:m2(X.mains, [[.2 * H, y - .05 * H, -.12], [-.2 * H, y - .05 * H, -.12]], k), pieds:m2(S.F, [[.1 * H, 1.5 + .05 * H, .34 * H], [-.13 * H, 1.5 + .05 * H, .3 * H]], k), genoux:m2(S.Po, [[.25, 1, .1], [-.35, 1, .1]], k), talon:mel(0, -.5, k), ouvre:.25 }); }; g.userData.assieds(0); return g; }
  root.scale.setScalar(def.t || 1); anime(0, {}); return { root, body, rider, anchors:A, setEquip, update, def, clonerCavalier, os, mesh:C.mesh, get cavalier(){ return cav; } }; }
