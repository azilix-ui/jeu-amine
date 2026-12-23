"""Karhba 2 : redresse et allège une voiture sortie de TRELLIS.2 (elle est penchée comme sur la photo).
python3 docs/karhba2/voiture.py <modele.glb> <sortie.glb> <longueur en m> [demi-tour 0/1] [largeur max,hauteur max] ; il faut node et @gltf-transform (dossier donné par GLTF_T, défaut /tmp/gt).
1. le sol = la plus grande face du dessous de l'enveloppe convexe (les 4 roues) ; 2. l'axe = le plan de symétrie ; 3. avant = -z, roues à y = 0, longueur en mètres ;
4. environ 24 000 triangles, textures WebP 1024."""
import sys, os, json, subprocess, tempfile, numpy as np
from scipy.spatial import ConvexHull, cKDTree
src, out, lg = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]), float(sys.argv[3]); tour = len(sys.argv) > 4 and sys.argv[4] == '1'; GT = os.environ.get('GLTF_T', '/tmp/gt'); ICI = os.path.dirname(os.path.abspath(__file__)); tmp = tempfile.mkdtemp()
node = lambda *a: subprocess.run(['node', os.path.join(GT, 'voiture.mjs'), *a], check=True, cwd=GT)
open(os.path.join(GT, 'voiture.mjs'), 'w').write(open(os.path.join(ICI, 'voiture.mjs')).read())
node('lire', src, tmp + '/p.bin'); P = np.fromfile(tmp + '/p.bin', np.float32).reshape(-1, 3).astype(float); rng = np.random.default_rng(1)
def vers(a, b):   # la rotation qui amène a sur b
    a = a / np.linalg.norm(a); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
H = ConvexHull(P); T = P[H.simplices]; aire = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1) / 2; N = H.equations[:, :3]
bas = N[:, 1] < -.6; score = [(aire[(N @ n) > .9985].sum() if b else 0) for n, b in zip(N, bas)]; k = int(np.argmax(score)); G = (N @ N[k]) > .9985; n = (N[G] * aire[G, None]).sum(0); R = vers(n, np.array([0, -1., 0])); Q = P @ R.T
S = Q[rng.choice(len(Q), 7000)]; Sx = S[:, [0, 2]]
def sym(an):   # à quel point la voiture se ressemble dans un miroir vertical d'angle an
    u = np.array([np.cos(an), np.sin(an)]); c = (Sx @ u); m = (np.percentile(c, 1) + np.percentile(c, 99)) / 2; M = S.copy(); M[:, [0, 2]] = Sx - 2 * (c - m)[:, None] * u; return np.minimum(cKDTree(S).query(M[::4])[0], .05).mean(), m
A = min(np.linspace(0, np.pi, 90, endpoint=False), key=lambda a: sym(a)[0]); 
for pas in (.02, .006, .002): A = min(A + np.arange(-4, 5) * pas, key=lambda a: sym(a)[0])
u = np.array([np.cos(A), np.sin(A)]); larg = np.ptp(Q[:, [0, 2]] @ u); lon = np.ptp(Q[:, [0, 2]] @ np.array([-u[1], u[0]]))
if larg > lon: A += np.pi / 2; u = np.array([np.cos(A), np.sin(A)])
# x = largeur, z = longueur ; l'arrière (vu sur la photo, côté +z d'origine) doit rester vers +z
Ry = np.array([[u[0], 0, u[1]], [0, 1, 0], [-u[1], 0, u[0]]])
if (Ry @ R @ np.array([0, 0, 1.]))[2] < 0: Ry = np.diag([-1, 1, -1]) @ Ry
if tour: Ry = np.diag([-1, 1, -1]) @ Ry
M = Ry @ R; Q = P @ M.T; a, b = Q.min(0), Q.max(0); s = lg / (b - a)[2]; t = -np.array([(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2]) * s
lm, hm = (float(x) for x in (sys.argv[5] if len(sys.argv) > 5 else '2.02,9').split(',')); kx = min(1, lm / ((b - a)[0] * s)); ky = min(1, hm / ((b - a)[1] * s)); M = np.diag([kx, ky, 1]) @ M; t = t * [kx, ky, 1]   # vue de trois quarts, la voiture sort un peu trop large
json.dump({'m': M.tolist(), 's': s, 't': t.tolist()}, open(tmp + '/m.json', 'w')); node('ecrire', src, out, tmp + '/m.json'); d = (b - a) * s
print(os.path.basename(out), 'largeur %.2f hauteur %.2f longueur %.2f m, penchée de %.0f°, symétrie %.4f, %d Ko' % (d[0] * kx, d[1] * ky, d[2], np.degrees(np.arccos(-n[1] / np.linalg.norm(n))), sym(A)[0], os.path.getsize(out) // 1024))
