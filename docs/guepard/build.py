"""Le guépard du Jasmin (29/12, demande des enfants) → jeux/jasmin2/guepard/. python3 -I docs/guepard/build.py <dossier output/guepard de ComfyUI>
q_00004 : debout (FLUX.2 klein, graine 12404) ; g_00002 : le départ du galop (retouche de q_00004, graine 12442) ; a2_* : le galop (Wan 2.2, 33 images, graine 12461).
Comme docs/panthere/build.py ; seule différence : le collier est de la couleur du poil, on le suit donc image par image (matchTemplate) à partir de sa place à la main, COL."""
import sys, os, glob, json, numpy as np, cv2
from PIL import Image, ImageFilter, ImageChops, ImageStat
from scipy import ndimage as nd
ICI = os.path.dirname(os.path.abspath(__file__)); S = sys.argv[1]; O = os.path.join(ICI, '..', '..', 'jeux', 'jasmin2', 'guepard'); os.makedirs(O, exist_ok=True)
L = open(os.path.join(ICI, '..', 'lion', 'build.py')).read(); exec(L[L.index('def etale'):L.index('# ---------- le lion')])
C = open(os.path.join(ICI, '..', 'cheval', 'build.py')).read(); exec(C[C.index('def detoure'):C.index('def creux')])
def ouvre(f):   # le liseré d'ombre sous les pattes s'en va ; le collier et les yeux, un peu verdis par le fond, redeviennent dorés
    a = np.asarray(detoure(np.asarray(Image.open(f).convert('RGB')))).copy(); al = a[..., 3]; k = al > 90; bas = np.where(k.any(1))[0].max(); net = nd.binary_dilation(nd.binary_opening(k, iterations=5), iterations=2); z = np.zeros_like(k); z[bas - 60:] = True; al[z & ~net] = 0
    r, g, b = [a[..., i].astype(np.float32) for i in range(3)]; j = (b < g * .72) & (g > r * .8); o = (b < g * .72) & (g > r * .9); a[..., 0] = np.where(o, np.minimum(255, g * 1.25), r); a[..., 1] = np.where(o, g * .95, np.where(j, r * .8, g)); return Image.fromarray(a)
F = sorted(glob.glob(os.path.join(S, 'a2_*.png'))); P = [Image.open(f).convert('RGB').resize((104, 60)) for f in F]
_, i0, j0 = min((sum(ImageStat.Stat(ImageChops.difference(P[i], P[j])).mean), i, j) for i in range(1, 16) for j in range(i + 14, min(33, i + 23)))
G = [ouvre(F[i0 + round(n * (j0 - i0) / 12)]) for n in range(12)]; G.append(ouvre(os.path.join(S, 'q_00004_.png')))
def masque(im, k):
    a = np.asarray(im).astype(int); r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    m = (al > 200) & ((r > 90) & (g < r * .42) & (b < r * .45) if k == 'tapis' else (r > 120) & (g > r * .6) & (b < g * .72)); lab, n = nd.label(nd.binary_dilation(m, iterations=5 if k == 'tapis' else 2)); t = nd.sum(m, lab, range(1, n + 1)); return (lab == int(np.argmax(t)) + 1) & m
def assise(im): y, x = np.where(masque(im, 'tapis')); x0, x1 = np.percentile(x, 2), np.percentile(x, 98); c = x0 + .6 * (x1 - x0); al = np.asarray(im)[..., 3]; return c, np.where(al[:, int(c)] > 150)[0][0], x1 - x0
COL = {'course': (585, 165), 'debout': (577, 143)}   # le milieu du collier : dans la 1re image de la boucle, et debout
def colliers(L):   # on suit le collier : la tête monte et descend au galop
    P = []; x, y = COL['course']; g = lambda z: cv2.cvtColor(np.asarray(z.convert('RGB')), cv2.COLOR_RGB2BGR); t0 = None
    for z in L:
        a = g(z)
        if t0 is None: t0 = a[y - 22:y + 22, x - 20:x + 20].copy(); P.append((x, y)); continue
        px, py = P[-1]; f = a[max(0, py - 52):py + 52, px - 50:px + 50]; q = cv2.matchTemplate(f, t0, cv2.TM_CCOEFF_NORMED); _, v, _, m = cv2.minMaxLoc(q); P.append((px - 50 + m[0] + 20, max(0, py - 52) + m[1] + 22)); print('collier', P[-1], round(v, 2))
    return P
B = [boite(z) for z in G]; A = [assise(z) for z in G]; H = B[12][3] - B[12][1]
taille = lambda b: b[2] - b[0]; ec = A[12][2] / np.median([a[2] for a in A[:12]])   # même longueur de tapis debout et en course
print('boucle', i0, j0, 'échelle debout/course', round(ec, 3)); M = colliers(G[:12]) + [tuple(round(c / ec) for c in COL['debout'])]; G[12] = G[12].resize((round(G[12].width / ec), round(G[12].height / ec)), Image.LANCZOS); B[12] = boite(G[12]); A[12] = assise(G[12]); M[:12] = np.stack([np.median(np.stack([np.roll(np.array(M[:12]), d, 0) for d in (-1, 0, 1)]), 0)])[0].tolist()   # une image où le collier est à moitié caché ne fait pas sauter les rênes

ech = 230 / (B[12][3] - B[12][1]); sol = float(np.percentile([b[3] for b in B[:12]], 80)); xm = np.mean([a[0] for a in A[:12]]); ys = np.array([a[1] for a in A[:12]], float); ys = (ys * 2 + np.roll(ys, 1) + np.roll(ys, -1)) / 4; A = [(xm, y) for y in ys] + [A[12][:2]]
ga = max(a[0] - b[0] for a, b in zip(A, B)); dr = max(b[2] - a[0] for a, b in zip(A, B)); ht = max((b[3] if n == 12 else sol) - b[1] for n, b in enumerate(B)); cw, ch = int((ga + dr) * ech) + 6, int(ht * ech) + 6
out = Image.new('RGBA', (cw * 13, ch)); pts = []; mm = []
for n, z in enumerate(G):
    y1 = B[n][3] if n == 12 else sol; x0 = A[n][0] - ga - 2; y0 = y1 - ch / ech; q = z.crop((round(x0), round(y0), round(x0 + cw / ech), round(y1))).resize((cw, ch), Image.LANCZOS); out.paste(q, (n * cw, 0)); pts.append([round((ga + 2) * ech), round((A[n][1] - y0) * ech)]); mm.append([round((M[n][0] - x0) * ech), round((M[n][1] - y0) * ech)])
etale(out).save(os.path.join(O, 'guepard.webp'), quality=88, method=6, exact=True); ic = G[12].crop(B[12]); ic.thumbnail((132, 96), Image.LANCZOS); ic.save(os.path.join(O, 'icone.webp'), quality=88)
vol = [b[3] for b in B[:12]]; large = [taille(b) for b in B[:12]]; s = [6, 8]   # montée : bien étirée ; descente : les pattes de devant se posent
J = {'cw': cw, 'ch': ch, 'a': pts, 's': s, 'm': mm}; open(os.path.join(O, 'guepard.js'), 'w').write('/* fait par docs/guepard/build.py : la planche du guépard (voir chevaux.js) */\nwindow.GUEPARD = ' + json.dumps(J, separators=(',', ':')) + ';\n')
print(J, 'bas', vol, 'larges', large, [os.path.getsize(f) // 1024 for f in glob.glob(O + '/*')])
