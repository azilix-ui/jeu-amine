// la partie glTF de voiture.py (copiée dans le dossier où @gltf-transform est installé)
import { NodeIO } from '@gltf-transform/core'; import { KHRONOS_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify, textureCompress, quantize, prune, dedup, normals } from '@gltf-transform/functions'; import { MeshoptSimplifier } from 'meshoptimizer'; import sharp from 'sharp'; import fs from 'fs';
const [,, quoi, src, out, mat] = process.argv, io = new NodeIO().registerExtensions(KHRONOS_EXTENSIONS), doc = await io.read(src), prims = doc.getRoot().listMeshes().flatMap(m => m.listPrimitives());
if(quoi === 'lire') fs.writeFileSync(out, Buffer.concat(prims.map(p => Buffer.from(new Float32Array(p.getAttribute('POSITION').getArray()).buffer))));
else { const { m, s, t } = JSON.parse(fs.readFileSync(mat)), f = (v, k, d) => m.map((r, i) => (r[0] * v[0] + r[1] * v[1] + r[2] * v[2]) * k + d[i]); await MeshoptSimplifier.ready;
  for(const p of prims){ for(const [n, k, d] of [['POSITION', s, t], ['NORMAL', 1, [0, 0, 0]]]){ const a = p.getAttribute(n); if(!a) continue; const v = []; for(let i = 0; i < a.getCount(); i++) a.setElement(i, f(a.getElement(i, v), k, d)); } const T = p.getAttribute('TANGENT'); if(T) p.setAttribute('TANGENT', null); const mt = p.getMaterial(); mt.setDoubleSided(false); mt.setOcclusionTexture(null); }
  const nb = prims.reduce((a, p) => a + p.getIndices().getCount() / 3, 0);
  await doc.transform(weld(), simplify({ simplifier:MeshoptSimplifier, ratio:Math.min(1, 24000 / nb), error:.004 }), prune(), dedup(), textureCompress({ encoder:sharp, targetFormat:'webp', resize:[1024, 1024], quality:86 }), quantize({ quantizePosition:14 }));
  await io.write(out, doc); console.log(prims.map(p => p.getIndices().getCount() / 3).join(), 'triangles'); }
