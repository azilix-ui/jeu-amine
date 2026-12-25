"""Le cheval 3D des Écuries et de Khayl (25/12, demande du papa : « la monte plus réaliste ») → essil/ecuries/3d/cheval.bin et cheval.webp.
Photo FLUX.2 klein d'une jument grise de trois quarts (cavl/mare4b, graine 12644), modèle Pixal3D / TRELLIS.2 (graphe « cev3d » de ComfyUI, graine 56, 60 000 triangles), puis :
  node modele.mjs 3d_mare4_00001.glb <dossier> 14000 ; python3 docs/ecuries/cheval3d.py <dossier>
Ici : on redresse, on met à l'échelle (garrot vers 1,60 m), on pose 23 os et leurs poids, et on refait la texture : R = détail du poil, V = crins, B = sabots.
Les couleurs de la robe, les taches et les balzanes sont peintes par le jeu (modeles.js), donc un seul modèle sert pour tous les chevaux."""
import sys, os, numpy as np
from scipy import ndimage as nd
from PIL import Image
from outils3d import *
SORTIE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'essil', 'ecuries', '3d'); P, N, UV, I, T = lit(sys.argv[1])
A = .72; R = np.array([[np.cos(A), 0, np.sin(A)], [0, 1, 0], [-np.sin(A), 0, np.cos(A)]]); P, N = P @ R.T, N @ R.T   # l'axe de symétrie : x = sa gauche, z = devant
x, y, z = P.T; c = np.interp(z, [-.7, -.3, .12, .2, .3, .4, .5], [-.0055, -.0055, -.018, 0, .035, .062, .09]); haut = doux(-.02, .1, y); P[:, 0] -= np.where(z > .12, -.018 + (c + .018) * haut, c) + np.interp(y, [-.42, -.25, -.08], [.0095, .0065, 0]) * ((z < -.25) & (z > -.47))   # la tête tournée revient dans l'axe
P[:, 2] -= np.interp(y, [-.38, -.25, -.1, 0], [.036, .024, .01, 0]) * ((z < -.25) & (z > -.47) & (P[:, 0] < 0) & ((z > -.445) | (P[:, 0] < -.02)))   # le postérieur droit, un peu plus avancé, rejoint le gauche
# le même travail sur les pixels de la texture
n = 1024; M, ok = carte(P, UV, I, n); X, Y, Z = M[..., 0], M[..., 1], M[..., 2]; t = np.asarray(T.resize((n, n), Image.LANCZOS)).astype(np.float32); lum = t @ np.array([.3, .59, .11], np.float32); sat = (t[..., 0] + t[..., 1]) / 2 - t[..., 2]
bordq = lambda y: np.interp(y, [-.4, -.32, -.25, -.2, -.16, -.12, -.08, -.02, .03, .06, .08, .1, .13, .16, .19, .22, .3], [-.5, -.503, -.489, -.48, -.479, -.464, -.448, -.438, -.445, -.453, -.46, -.465, -.465, -.456, -.443, -.416, -.40])   # la limite entre la queue et la fesse
queue = (Z < bordq(Y)) & (Y < .235); ligne = np.interp(Z, [.03, .1, .2, .3, .36, .42], [.235, .225, .235, .25, .28, .30]); crin = (Z > .03) & (Z < .43) & (Y > ligne) & (sat > 20) & ((Z < .37) | (Y > .29)); crin = nd.binary_closing(nd.binary_opening(crin, iterations=1), iterations=3) & ok; crin = (voisins(crin.astype(np.float32), ok, M, .008, 1.4) > .42) & ok & ~((Y > .33) & (abs(X) > .022))
G = nd.gaussian_filter((queue | crin).astype(np.float32) * ok, 1.2) / nd.gaussian_filter(ok.astype(np.float32), 1.2).clip(.02); sabot = doux(-.392, -.402, Y); sous = (Y < .06) & (Y > -.03) & (Z < -.25) & (Z > -.44) & (lum < 95)
med = np.median(lum[ok & (G < .1) & (Y > -.05)]); D = lum / med; flou = np.where(ok, voisins(D.clip(.3, 1.8), ok, M, .028, 1.3), 1)
fl2 = np.where(Z > .4, 1, flou.clip(.5, 1.6)); D = D / fl2 ** .85   # on retire les grandes ombres, on garde le poil et les muscles
q = G > .5; D[q] = lum[q] / np.median(lum[q & queue]) if (q & queue).any() else D[q]; D[q & ~queue] = (lum / np.median(lum[q & ~queue]))[q & ~queue]; D[sous] = .85; D[sabot > .5] = (lum / np.median(lum[(sabot > .5) & ok]))[sabot > .5]
img = np.stack([np.clip(D * .72, 0, 1), G, sabot], -1); img = (bouche(img, ok) * 255).astype(np.uint8); Image.fromarray(img).save(os.path.join(SORTIE, 'cheval.webp'), quality=88, method=6)
# ce qui pend sous le ventre : on l'aplatit
x, y, z = P.T; s = (y < .05) & (y > -.03) & (z < -.27) & (z > -.44) & (abs(x) < .034); P[s, 1] = .05 + (P[s, 1] - .05) * .12
# ---------- le squelette (dans les unités du modèle : z, y) ----------
OS = [('corps', None, -.1, .1, 0), ('cou1', 0, .15, .13, 0), ('cou2', 1, .25, .225, 0), ('tete', 2, .36, .30, 0), ('q1', 0, -.45, .2, 0), ('q2', 4, -.525, .03, 0), ('q3', 5, -.57, -.13, 0)]
for s in (1, -1): b = len(OS); OS += [('epaule', 0, .14, .15, s * .06), ('coude', b, .13, -.03, s * .053), ('genou', b + 1, .124, -.215, s * .042), ('boulet', b + 2, .128, -.36, s * .04)]
for s in (1, -1): b = len(OS); OS += [('hanche', 0, -.335, .12, s * .06), ('grasset', b, -.315, -.025, s * .068), ('jarret', b + 1, -.43, -.165, s * .053), ('boulet', b + 2, -.436, -.357, s * .048)]
W = np.zeros((len(P), len(OS))); x, y, z = P.T; g = doux(-.022, .022, x); q = np.where(y < .09, (z < bordq(y)) * 1., doux(-.004, .02, bordq(y) - z)) * (y < .24)
cou = doux(.12, .24, z + (y - .1) * .35) * doux(-.02, .12, y) * (z > .08); d2 = doux(.2, .3, z + (y - .22) * .3); d3 = doux(.325, .385, z - (y - .3) * .25 + np.maximum(0, .26 - y) * .1)   # l'encolure, puis la tête
av = doux(.13, -.05, y) * doux(.0, .08, z) * doux(.29, .21, z) * doux(.012, .045, abs(x) + np.maximum(0, -.02 - y) * 2) * (1 - cou); ar = doux(.15, -.0, y) * doux(-.2, -.29, z + np.minimum(0, y) * .0) * doux(.008, .04, abs(x) + np.maximum(0, .0 - y) * 2) * (z < -.1)
W[:, 1] = cou * (1 - d2); W[:, 2] = cou * d2 * (1 - d3); W[:, 3] = cou * d2 * d3; B = 7
for k, (m, l) in enumerate(((av, (.02, -.075, -.19, -.24, -.355, -.38)), (ar, (.035, -.07, -.14, -.19, -.35, -.378)))):
    b1, b2, b3 = doux(l[0], l[1], y), doux(l[2], l[3], y), doux(l[4], l[5], y); m = np.where(y < -.085, 1. * ((z > -.05) if k == 0 else (z < -.05)), m)
    for i, c in enumerate((g, 1 - g)):
        for j, w in enumerate(((1 - b1), b1 * (1 - b2), b2 * (1 - b3), b3)): W[:, B + 8 * k + 4 * i + j] = m * c * w
W *= (1 - q)[:, None]; e1, e2 = doux(.07, -.01, y), doux(-.09, -.17, y); W[:, 4] = q * (1 - e1); W[:, 5] = q * e1 * (1 - e2); W[:, 6] = q * e2; W[:, 0] = np.maximum(0, 1 - W[:, 1:].sum(1)); W /= W.sum(1, keepdims=True)
# ---------- la taille du jeu : pieds à y = 0, garrot vers 1,60 m, la selle vers z = 0 ----------
K = 2.42; T0 = np.array([0, .4265, .06]); P = (P + T0) * K; os_ = [[n, p, round(float(X * K), 4), round(float((Y + T0[1]) * K), 4), round(float((Z + T0[2]) * K), 4)] for n, p, Z, Y, X in OS]
# le profil du dos et de la tête : le rayon de la peau autour d'un axe, pour poser selle, tapis, sangle et filet au plus juste
tr = I[(W[I][:, :, [0, 7, 11, 15, 19, 8, 12]].sum(2).min(1) > .6)]; Zs = np.linspace(-.75, .6, 28); An = np.linspace(-np.pi, np.pi, 49); O = np.array([[0, 1.24, zz] for zz in Zs for a in An]); D = np.array([[np.sin(a), np.cos(a), 0] for zz in Zs for a in An]); dos = rayons(P, tr, O, D).reshape(28, 49)
hd = I[W[I][:, :, 3].min(1) > .3]; E = lambda z, y: np.array([0, (y + T0[1]) * K, (z + T0[2]) * K]); a0, a1 = E(.385, .285), E(.475, .175); u = (a1 - a0) / np.linalg.norm(a1 - a0); v = np.array([0, u[2], -u[1]]); Ts = np.linspace(-.25, 1.1, 20); O = np.array([a0 + (a1 - a0) * s for s in Ts for a in An]); D = np.array([v * np.cos(a) + np.array([np.sin(a), 0, 0]) for s in Ts for a in An]); tet = rayons(P, hd, O, D).reshape(20, 49)
def lisse(R, plein=False): R = R.copy(); i = nd.distance_transform_edt(np.isnan(R), return_distances=False, return_indices=True); R = R[tuple(i)]; R = nd.gaussian_filter(nd.maximum_filter(R, (3, 3), mode=('nearest', 'wrap')) if plein else R, (.7, .8), mode=('nearest', 'wrap')); return np.round((R + R[:, ::-1]) / 2, 4).tolist()
tete = dict(os=os_, dos=dict(y=1.24, z=[-.75, .6], r=lisse(dos, True)), tete=dict(a=a0.round(4).tolist(), b=a1.round(4).tolist(), s=[-.25, 1.1], r=lisse(tet)))
o = ecrit(os.path.join(SORTIE, 'cheval.bin'), tete, P, N, UV, I, W); print('cheval', P.min(0).round(2), P.max(0).round(2), o // 1024, 'Ko', os.path.getsize(os.path.join(SORTIE, 'cheval.webp')) // 1024, 'Ko', 'trous', np.isnan(dos).sum(), np.isnan(tet).sum())
