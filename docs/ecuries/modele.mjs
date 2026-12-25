// Allège un modèle sorti de TRELLIS.2 et le vide en tableaux bruts pour cheval3d.py et cavaliers3d.py.
// node modele.mjs <entree.glb> <dossier de sortie> <triangles> ; @gltf-transform installé à côté (copier ce fichier dans son dossier), comme docs/karhba2/voiture.mjs
import { NodeIO } from '@gltf-transform/core'; import { KHRONOS_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify, prune, dedup } from '@gltf-transform/functions'; import { MeshoptSimplifier } from 'meshoptimizer'; import fs from 'fs';
const [,, src, out, tri] = process.argv, io = new NodeIO().registerExtensions(KHRONOS_EXTENSIONS), doc = await io.read(src); await MeshoptSimplifier.ready; fs.mkdirSync(out, { recursive:true });
const prim = () => doc.getRoot().listMeshes().flatMap(m => m.listPrimitives())[0], n0 = prim().getIndices().getCount() / 3;
await doc.transform(weld(), simplify({ simplifier:MeshoptSimplifier, ratio:Math.min(1, +tri / n0), error:.01 }), prune(), dedup());
const p = prim(), f = (n, a) => fs.writeFileSync(`${out}/${n}.bin`, Buffer.from(a.buffer, a.byteOffset, a.byteLength));
f('pos', new Float32Array(p.getAttribute('POSITION').getArray())); f('nor', new Float32Array(p.getAttribute('NORMAL').getArray())); f('uv', new Float32Array(p.getAttribute('TEXCOORD_0').getArray())); f('ind', new Uint32Array(p.getIndices().getArray()));
fs.writeFileSync(`${out}/tex.img`, p.getMaterial().getBaseColorTexture().getImage()); console.log(src.split('/').pop(), p.getIndices().getCount() / 3, 'triangles', p.getAttribute('POSITION').getCount(), 'sommets');
