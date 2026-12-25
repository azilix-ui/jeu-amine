/* Les Écuries et Khayl — les modèles 3D du cheval et des 8 cavaliers de la famille (25/12, demande du papa : « la monte plus réaliste et le personnage aussi »).
   Fichiers fabriqués par docs/ecuries/cheval3d.py et cavaliers3d.py (photos et 3D ComfyUI) : 3d/<nom>.bin (formes, os, poids) et 3d/<nom>.webp (détails).
   charge(THREE, ['cheval', 'essil']) les télécharge une fois ; pret(nom) dit s'ils sont là ; les couleurs de la robe et de la veste sont peintes ici. */
const DIR = new URL('./3d/', import.meta.url).href, V = '?v=1', M = new Map(), ATT = new Map();
export const FAMILLE = ['essil', 'salma', 'amine', 'anis', 'imen', 'nour', 'yasmine', 'fares'];
export const pret = n => M.get(n);
export function charge(THREE, noms){ return Promise.all(noms.map(n => { if(!ATT.has(n)){ const p = lit(THREE, n); p.catch(() => ATT.delete(n)); ATT.set(n, p); } return ATT.get(n); })); }
async function lit(THREE, n){
  const [b, tex] = await Promise.all([fetch(DIR + n + '.bin' + V).then(r => { if(!r.ok) throw new Error(n + ' ' + r.status); return r.arrayBuffer(); }), new THREE.TextureLoader().loadAsync(DIR + n + '.webp' + V)]);
  const j = new DataView(b).getUint32(0, true), t = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, j))), N = t.n; let o = 4 + j;
  const q = new Uint16Array(b, o, N * 4); o += N * 8; const pos = new Float32Array(N * 3); for(let i = 0; i < N; i++) for(let k = 0; k < 3; k++) pos[i * 3 + k] = t.min[k] + q[i * 4 + k] / 65535 * (t.max[k] - t.min[k]);
  const g = new THREE.BufferGeometry(), A = (nom, T, k, norm, oct) => { g.setAttribute(nom, new THREE.BufferAttribute(new T(b, o, N * k), k, norm)); o += N * oct; };
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const nq = new Int8Array(b, o, N * 4), nor = new Float32Array(N * 3); o += N * 4; for(let i = 0; i < N; i++) for(let k = 0; k < 3; k++) nor[i * 3 + k] = nq[i * 4 + k] / 127; g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  A('uv', Uint16Array, 2, true, 4); A('skinIndex', Uint8Array, 4, false, 4); A('skinWeight', Uint8Array, 4, true, 4); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o, t.t), 1));
  tex.flipY = false; tex.anisotropy = 4; tex.premultiplyAlpha = false; if(n !== 'cheval') tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true;
  const m = { nom:n, t, geo:g, tex }; M.set(n, m); return m; }

// un corps articulé : le maillage, ses os au repos (sans rotation) ; R[i] = la place de l'os au repos
export function corps(THREE, m, mat, boule){
  const os = m.t.os.map(() => new THREE.Bone()), R = m.t.os.map(o => new THREE.Vector3(o[2], o[3], o[4])); os.forEach((b, i) => { const p = m.t.os[i][1]; b.name = m.t.os[i][0]; b.position.copy(R[i]); if(p != null){ b.position.sub(R[p]); os[p].add(b); } });
  const g = new THREE.Group(), mesh = new THREE.SkinnedMesh(m.geo, mat); mesh.bind(new THREE.Skeleton(os, R.map(p => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z))), new THREE.Matrix4());
  mesh.boundingSphere = boule; g.add(mesh, os[0]); return { g, mesh, os, R }; }

const BRUIT = `float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec2 pts(vec3 x){ vec3 i = floor(x), f = fract(x); float d = 9., s = 0.; for(int a = -1; a < 2; a++) for(int b = -1; b < 2; b++) for(int c = -1; c < 2; c++){ vec3 g = vec3(float(a), float(b), float(c)); vec3 o = vec3(h3(i + g), h3(i + g + 7.3), h3(i + g + 13.7)); float e = length(g + o - f); if(e < d){ d = e; s = o.x; } } return vec2(d, s); }`;

/* la robe : corps, crins, bas des jambes, sabots, balzanes, liste, et les motifs (pie, tacheté, pommelé) dessinés dans le volume du cheval */
export function matCheval(THREE, m, def, coat, graine){
  const C = h => new THREE.Color(h), u = { uB:{ value:C(coat.b) }, uM:{ value:C(def.race === 'Fjord' ? '#efe6cf' : coat.m) }, uL:{ value:C(coat.l) }, uC2:{ value:C(coat.c2 || '#fff') }, uP:{ value:{ pie:1, taches:2, pomme:3 }[coat.p] || 0 }, uS:{ value:(graine % 97) * .37 }, uBal:{ value:def.bal || 0 }, uListe:{ value:def.liste ? 1 : 0 }, uBon:{ value:C('#fff') }, uBonK:{ value:0 } };
  const mat = new THREE.MeshPhongMaterial({ map:m.tex, shininess:16, specular:'#2b2623' }); mat.userData.u = u; mat.customProgramCacheKey = () => 'robe1';
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; uniform vec3 uB, uM, uL, uC2, uBon; uniform float uP, uS, uBal, uListe, uBonK;\n' + BRUIT).replace('#include <map_fragment>', `
      vec3 tx = texture2D(map, vMapUv).rgb; vec3 q = vP + vec3(uS, uS * .7, uS * 1.3); float n1 = n3(q * 9.), jb = smoothstep(.78, .42, vP.y + (n1 - .5) * .12), ax = dot(vP - vec3(0., 1.7218, 1.0769), vec3(0., -.7742, .6335)) / .3438, fr = dot(vP - vec3(0., 1.7218, 1.0769), vec3(0., .6335, .7742)); float tete = smoothstep(.93, 1.02, vP.z);
      vec3 co = uB * (.93 + .14 * n3(q * 3.)); float blanc = 0.;
      if(uP > .5 && uP < 1.5){ float t = n3(q * vec3(2.6, 1.7, 1.9)) * .7 + n3(q * 5.) * .3; co = mix(co, uC2, smoothstep(.49, .515, t) * (1. - jb)); }
      else if(uP > 1.5 && uP < 2.5){ vec2 t = pts(q * 9.); co = mix(co, uC2, smoothstep(.2 + t.y * .2, .15 + t.y * .2, t.x) * (1. - jb * .7)); }
      else if(uP > 2.5){ vec2 t = pts(q * 11.); float ou = smoothstep(1.75, 1.2, vP.y) * smoothstep(.6, .95, vP.y) * (1. - tete * .8); co = mix(co, co * 1.45 + .05, smoothstep(.5, .15, t.x) * ou * .75); co *= 1. - .22 * smoothstep(.3, .6, t.x) * ou; }
      co = mix(co, uL, jb); co = mix(co, co * .52, tete * smoothstep(.78, 1.12, ax) * step(uP, .5) * .8);
      float av = step(0., vP.z), hb = uBal > 3.5 ? 1. : uBal > 1.5 ? 1. - av : 0.; blanc = max(blanc, hb * smoothstep(.02, -.02, vP.y - .4 - (n1 - .5) * .14));
      if(uListe > .5) blanc = max(blanc, tete * smoothstep(.034, .022, abs(vP.x) + (n1 - .5) * .012) * smoothstep(.02, .05, fr) * smoothstep(.08, .16, ax) * smoothstep(1.02, .95, ax));
      co = mix(co, vec3(.86, .82, .74), blanc); co = mix(co, uM, smoothstep(.35, .65, tx.g)); co = mix(co, vec3(.05, .04, .035), smoothstep(.3, .7, tx.b));
      if(uBonK > .5){ float b = tete * smoothstep(.31, .29, ax + abs(vP.x) * 1.6) * step(-.02, fr + step(ax, -.12)); co = mix(co, uBon * (.85 + .3 * n1), b); }
      float de = clamp(tx.r / .72, .12, 1.5); diffuseColor.rgb = co * pow(de, 1.5);`); };
  return mat; }

// le cavalier : la veste prend la couleur voulue (là où l'image est marquée)
export function matCavalier(THREE, m, veste){
  const u = { uV:{ value:new THREE.Color(veste) } }, mat = new THREE.MeshPhongMaterial({ map:m.tex, shininess:22, specular:'#26262a' }); mat.userData.u = u; mat.customProgramCacheKey = () => 'cavalier1';
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uV;').replace('#include <map_fragment>', `vec4 tx = texture2D(map, vMapUv); float ve = clamp((tx.a - .5) * 2., 0., 1.); diffuseColor.rgb = mix(tx.rgb + .006, (uV * .92 + .012) * tx.rgb * 3.3, ve);`); };
  return mat; }
