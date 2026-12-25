"""Outils communs de cheval3d.py et cavaliers3d.py : lire les tableaux de modele.mjs, carte de positions dans la texture, écrire le fichier .bin lu par essil/ecuries/modeles.js."""
import json, struct, numpy as np
from PIL import Image
def lit(d):
    f = lambda n, t, k: np.fromfile(f'{d}/{n}.bin', t).reshape(-1, k)
    return f('pos', np.float32, 3).astype(float), f('nor', np.float32, 3).astype(float), f('uv', np.float32, 2).astype(float), f('ind', np.uint32, 3).astype(int), Image.open(f'{d}/tex.img').convert('RGB')
def doux(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)   # smoothstep (a peut être plus grand que b)
def carte(P, UV, I, n):
    """la position 3D de chaque pixel de la texture (n × n), et le masque des pixels utilisés"""
    M = np.zeros((n, n, P.shape[1]), np.float32); ok = np.zeros((n, n), bool); T = UV * n
    for t in I:
        a, b, c = T[t]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1; x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 1
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, n), min(y1, n); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9 or x1 <= x0 or y1 <= y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); v = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; w = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d
        m = (v > -.6 / max(1, x1 - x0)) & (w > -.6 / max(1, y1 - y0)) & (v + w < 1 + .6 / max(1, x1 - x0)); k = (1 - v - w)[..., None] * P[t[0]] + v[..., None] * P[t[1]] + w[..., None] * P[t[2]]
        M[y0:y1, x0:x1][m] = k[m]; ok[y0:y1, x0:x1] |= m
    return M, ok
def bouche(img, ok):   # étale les couleurs hors des morceaux dépliés (pas de coutures)
    from scipy import ndimage as nd
    i = nd.distance_transform_edt(~ok, return_distances=False, return_indices=True); return img[tuple(i)]
def poids(W):   # garde les 4 os les plus forts, en octets dont la somme fait 255
    k = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, k, 1); w /= w.sum(1, keepdims=True); q = np.floor(w * 255).astype(int); q[:, 0] += 255 - q.sum(1); return k.astype(np.uint8), q.astype(np.uint8)
def ecrit(f, tete, P, N, UV, I, W):
    a, b = P.min(0), P.max(0); k, w = poids(W); N = N / np.linalg.norm(N, axis=1, keepdims=True).clip(1e-9); tete = dict(tete, n=len(P), t=len(I) * 3, min=a.round(5).tolist(), max=b.round(5).tolist())
    q = lambda x, t: np.concatenate([x, np.zeros((len(x), 1), t)], 1).astype(t)
    corps = b''.join(z.tobytes() for z in (q(np.round((P - a) / (b - a) * 65535), np.uint16), q(np.round(N * 127), np.int8), np.round(UV.clip(0, 1) * 65535).astype(np.uint16), k, w, I.astype(np.uint16)))
    j = json.dumps(tete, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(f, 'wb').write(struct.pack('<I', len(j)) + j + corps); return len(corps) + len(j)
def rayons(P, I, O, D):
    """distance de la surface la plus lointaine le long de chaque rayon (O + s D)"""
    A, e1, e2 = P[I[:, 0]], P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]; R = np.zeros(len(O))
    for i, (o, d) in enumerate(zip(O, D)):
        h = np.cross(d, e2); a = (e1 * h).sum(1); a = np.where(abs(a) < 1e-12, 1e-12, a); s = o - A; u = (s * h).sum(1) / a; q = np.cross(s, e1); v = (q @ d) / a; t = (e2 * q).sum(1) / a; m = (u >= -1e-4) & (v >= -1e-4) & (u + v <= 1.0001) & (t > 0); R[i] = t[m].max() if m.any() else np.nan
    return R
def voisins(v, ok, M, pas, s=1.):
    """moyenne de v (un nombre par pixel) autour de chaque pixel, mesurée dans l'espace du modèle et pas dans la texture (les morceaux dépliés sont éparpillés)"""
    from scipy import ndimage as nd
    p = M[ok]; q = (p - p.min(0)) / pas + 1; k = tuple(q.round().astype(int).T); t = tuple(int(c) + 3 for c in q.max(0)); a, b = np.zeros(t), np.zeros(t); np.add.at(a, k, v[ok]); np.add.at(b, k, 1); a, b = nd.gaussian_filter(a, s), nd.gaussian_filter(b, s)
    r = np.zeros(ok.shape, np.float32); r[ok] = nd.map_coordinates(a, q.T, order=1) / nd.map_coordinates(b, q.T, order=1).clip(1e-6); return r
