"""Les 8 cavaliers 3D des Écuries et de Khayl (25/12) → essil/ecuries/3d/<prenom>.bin et .webp.
Photos FLUX.2 klein d'après les avatars du Jasmin (cavl/v_<prenom>, tenue de concours, veste grise), modèles Pixal3D / TRELLIS.2 (cavl/3dv_<prenom>), puis pour chacun :
  node modele.mjs 3dv_<prenom>_00001.glb <dossier>/<prenom> 10000 ; python3 docs/ecuries/cavaliers3d.py <dossier>
Ici : on met les pieds à y = 0 et la taille à 1, on pose 17 os et leurs poids ; dans la texture, la veste devient grise et la transparence la marque (128 = pas la veste, 255 = la veste) : le jeu la teint à la couleur voulue."""
import sys, os, numpy as np
from scipy import ndimage as nd
from PIL import Image
from outils3d import *
SORTIE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'essil', 'ecuries', '3d')
# en part de la taille : hanche, genou, bas de la veste, épaule (y, x), coude, poignet, base du cou, tête
MES = dict(essil=(.475, .29, .5, .72, .085, .595, .48, .765, .81), salma=(.45, .285, .5, .7, .09, .58, .47, .75, .79), amine=(.41, .25, .41, .66, .11, .54, .425, .7, .745), anis=(.44, .265, .46, .72, .12, .59, .465, .775, .81),
  imen=(.475, .295, .5, .72, .09, .6, .485, .765, .81), nour=(.43, .26, .43, .7, .11, .575, .45, .75, .79), yasmine=(.47, .3, .5, .71, .09, .59, .475, .76, .8), fares=(.42, .255, .43, .7, .11, .565, .435, .75, .785))
def coupe(P, I, y):
    T = P[I]; E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); a, b = E[:, 0], E[:, 1]; m = (a[:, 1] - y) * (b[:, 1] - y) < 0; a, b = a[m], b[m]; return a + (b - a) * ((y - a[:, 1]) / (b[:, 1] - a[:, 1]))[:, None]
def fait(id, d):
    P, N, UV, I, T = lit(f'{d}/{id}'); hh, kn, bas, sy, sx, el, wr, nk, hd = MES[id]; P[:, 1] -= P[:, 1].min(); P /= P[:, 1].max(); P[:, 2] -= np.median(P[:, 2]); P[:, 0] -= np.median(coupe(P, I, kn)[:, 0]) * 0
    # la limite entre le bras et le corps : le vide le plus large de chaque tranche, puis une droite
    lim, bas_ = {}, {}
    for s in (1, -1):
        L = []
        for y in np.arange(wr - .02, sy - .06, .01):
            q = np.sort(coupe(P, I, y)[:, 0] * s); q = q[q > .04]; g = np.diff(q); k = g.argmax()
            if g[k] > .014 and q[k] < .13: L.append((y, (q[k] + q[k + 1]) / 2))
        L = np.array(L); lim[s] = np.polyfit(L[:, 0], L[:, 1], 1)
        main = []   # sous le poignet, les doigts se courbent : on suit le vide tranche par tranche
        for y in np.arange(wr - .13, wr + .01, .008):
            q = np.sort(coupe(P, I, y)[:, 0] * s); q = q[q > .05]; g = np.diff(q)
            if len(g) and g.max() > .012: k = g.argmax(); main.append((y, (q[k] + q[k + 1]) / 2))
        bas_[s] = np.array(main)
    ligne = lambda y, s: np.where(y > sy - .07, np.maximum(np.polyval(lim[s], np.minimum(y, sy - .02)), sx - .03), np.where(y < wr - .14, 9, np.where(y < wr, np.interp(y, *bas_[s].T), np.polyval(lim[s], y))))
    def centre(y, s, bras):
        q = coupe(P, I, y); q = q[q[:, 0] * s > (ligne(q[:, 1], s) if bras else 0)]; q = q if bras else q[q[:, 0] * s < ligne(q[:, 1], s)]; return [(q[:, 0].min() + q[:, 0].max()) / 2, y, (q[:, 2].min() + q[:, 2].max()) / 2]
    tz = np.median(coupe(P, I, (hh + sy) / 2)[:, 2]); OS = [['bassin', None, 0, hh + .03, tz], ['dos', 0, 0, hh + (sy - hh) * .36, tz], ['torse', 1, 0, hh + (sy - hh) * .68, tz], ['cou', 2, 0, nk, tz - .01], ['tete', 3, 0, hd, tz]]
    for s in (1, -1): b = len(OS); e, w = centre(el, s, True), centre(wr, s, True); OS += [['bras', 2, s * sx, sy - .015, (tz + e[2]) / 2], ['avant', b, *e], ['main', b + 1, *w]]
    for s in (1, -1): b = len(OS); k, a = centre(kn, s, False), centre(.075, s, False); OS += [['cuisse', 0, s * .055 * (1 + (sx > .1) * .1), hh, tz], ['jambe', b, *k], ['pied', b + 1, *a]]
    x, y, z = P.T; W = np.zeros((len(P), 17)); bras = np.zeros(len(P))
    for i, s in enumerate((1, -1)):
        l = ligne(y, s); e = np.interp(y, [sy - .09, sy], [.004, .035]); a = doux(-1, 1, (x * s - l) / e) * (y < nk) * (x * s > .02); b = 5 + 3 * i; S, E, H = (np.array(OS[b + k][2:]) for k in range(3)); bras += a
        u = (E - S) / np.linalg.norm(E - S); v = (H - E) / np.linalg.norm(H - E); c, m = doux(-.028, .028, (P - E) @ u), doux(-.012, .012, (P - H) @ v); W[:, b] = a * (1 - c); W[:, b + 1] = a * c * (1 - m); W[:, b + 2] = a * c * m
    r = 1 - bras; g = doux(-.008, .008, x); j = r * doux(hh + .045, hh - .055, y + .25 * (np.abs(x) - .05).clip(-.05, .05)); 
    for i, c in enumerate((g, 1 - g)): k, a = doux(kn + .03, kn - .03, y), doux(.09, .06, y); b = 11 + 3 * i; W[:, b] = j * c * (1 - k); W[:, b + 1] = j * c * k * (1 - a); W[:, b + 2] = j * c * k * a
    t = r - j; c1, c2, c3, c4 = doux(OS[1][3] - .04, OS[1][3] + .04, y), doux(OS[2][3] - .04, OS[2][3] + .04, y), doux(nk - .015, nk + .01, y), doux(hd - .015, hd + .015, y)
    W[:, 0] = t * (1 - c1); W[:, 1] = t * c1 * (1 - c2); W[:, 2] = t * c1 * c2 * (1 - c3); W[:, 3] = t * c1 * c2 * c3 * (1 - c4); W[:, 4] = t * c1 * c2 * c3 * c4; W = W.clip(0); W /= W.sum(1, keepdims=True)
    # la texture : trouver la veste (couleur moyenne du dos) et la rendre grise
    n = 1024; M, ok = carte(P, UV, I, n); X, Y, Z = M[..., 0], M[..., 1], M[..., 2]; im = np.asarray(T.resize((n, n), Image.LANCZOS)).astype(np.float32); lum = im @ np.array([.3, .59, .11], np.float32); ch = im / (im.sum(-1, keepdims=True) + 6)
    dos = ok & (Y > hh + .1) & (Y < sy - .05) & (abs(X) < .06) & (Z < tz); jam = ok & (Y > kn + .05) & (Y < hh - .06) & (abs(X) < .09); cj, cp, lj = np.median(ch[dos], 0), np.median(ch[jam], 0), np.median(lum[dos])
    dj, dp = np.abs(ch - cj).sum(-1), np.abs(ch - cp).sum(-1); v = ok & (Y > bas - .06) & (Y < hd - .01) & (lum > lj * .3) & (lum < min(lj * 1.9, 205)) & (dj < dp) & (dj < .11); v = nd.binary_opening(v, iterations=2); v = nd.binary_closing(v, iterations=5) & ok & (lum < 205); pr = voisins(v.astype(np.float32), ok, M, .008, 1.); v |= ok & (pr > .45) & (lum > 45) & (lum < 200) & (dj < .3); v &= pr > .15; gros, nb = nd.label(v); t_ = nd.sum(v, gros, range(1, nb + 1)); v = np.isin(gros, 1 + np.where(t_ > 60)[0])
    d = np.where(v, lum / np.median(lum[v]) * 150, 0)[..., None]; im = np.where(v[..., None], np.repeat(d, 3, -1), im * 1.12); im = bouche(im.clip(0, 255), ok); m = nd.gaussian_filter(bouche(v.astype(np.float32), ok), .8); a = 128 + m * 127
    Image.fromarray(np.concatenate([im, a[..., None]], -1).astype(np.uint8), 'RGBA').save(os.path.join(SORTIE, id + '.webp'), quality=82, method=6)
    o = ecrit(os.path.join(SORTIE, id + '.bin'), dict(os=[[q[0], q[1]] + [round(float(c), 4) for c in q[2:]] for q in OS]), P, N, UV, I, W); print(id, o // 1024, 'Ko', os.path.getsize(os.path.join(SORTIE, id + '.webp')) // 1024, 'Ko', 'veste %.2f' % (v.sum() / ok.sum()), 'coude', np.round(OS[6][2:], 3), 'poignet', np.round(OS[7][2:], 3), 'genou', np.round(OS[12][2:], 3), flush=True)
    if os.environ.get('VUE'): Image.fromarray((np.where(v[..., None], [255, 60, 60], im)).astype(np.uint8)).resize((400, 400)).save(f'/tmp/w/j_{id}.jpg')
if __name__ == '__main__':
    for id in sys.argv[2:] or MES: fait(id, sys.argv[1])
