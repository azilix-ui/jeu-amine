"""La panthère noire du Jasmin (25/12, demande d'Amine) → jeux/jasmin2/panthere/. python3 -I docs/panthere/build.py <dossier output/panthere de ComfyUI>
q_00006 : debout (FLUX.2 klein, graine 11025) ; g_00006 : le départ du galop (retouche de q_00006, graine 11045) ; a6_* : le galop (Wan 2.2, 33 images, graine 11061).
panthere.webp : 13 cases (0-11 le galop, 12 debout) ; panthere.js : cw, ch, a = là où l'on s'assoit (le haut du tapis), s = les images du saut, m = le collier, où s'attachent les rênes. Les cavaliers sont ceux des chevaux (poings fermés)."""
import sys, os, glob, json, numpy as np, cv2
from PIL import Image, ImageFilter, ImageChops, ImageStat
from scipy import ndimage as nd
ICI = os.path.dirname(os.path.abspath(__file__)); S = sys.argv[1]; O = os.path.join(ICI, '..', '..', 'jeux', 'jasmin2', 'panthere'); os.makedirs(O, exist_ok=True)
L = open(os.path.join(ICI, '..', 'lion', 'build.py')).read(); exec(L[L.index('def etale'):L.index('# ---------- le lion')])
C = open(os.path.join(ICI, '..', 'cheval', 'build.py')).read(); exec(C[C.index('def detoure'):C.index('def creux')])
def ouvre(f):   # le liseré d'ombre sous les pattes s'en va ; le collier et les yeux, un peu verdis par le fond, redeviennent dorés
    a = np.asarray(detoure(np.asarray(Image.open(f).convert('RGB')))).copy(); al = a[..., 3]; k = al > 90; bas = np.where(k.any(1))[0].max(); net = nd.binary_dilation(nd.binary_opening(k, iterations=5), iterations=2); z = np.zeros_like(k); z[bas - 60:] = True; al[z & ~net] = 0
    r, g, b = [a[..., i].astype(np.float32) for i in range(3)]; j = (r > 90) & (b < g * .72) & (g > r * .8); a[..., 1] = np.where(j, r * .8, g); return Image.fromarray(a)
F = sorted(glob.glob(os.path.join(S, 'a6_*.png'))); P = [Image.open(f).convert('RGB').resize((104, 60)) for f in F]
_, i0, j0 = min((sum(ImageStat.Stat(ImageChops.difference(P[i], P[j])).mean), i, j) for i in range(1, 16) for j in range(i + 14, min(33, i + 23)))
G = [ouvre(F[i0 + round(n * (j0 - i0) / 12)]) for n in range(12)]; G.append(ouvre(os.path.join(S, 'q_00006_.png')))
def masque(im, k):
    a = np.asarray(im).astype(int); r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    m = (al > 200) & ((r > g + 60) & (r > b + 60) & (r > 110) if k == 'tapis' else (r > 120) & (g > r * .6) & (b < g * .72)); lab, n = nd.label(nd.binary_dilation(m, iterations=5 if k == 'tapis' else 2)); t = nd.sum(m, lab, range(1, n + 1)); return (lab == int(np.argmax(t)) + 1) & m
def assise(im): y, x = np.where(masque(im, 'tapis')); x0, x1 = np.percentile(x, 2), np.percentile(x, 98); c = x0 + .6 * (x1 - x0); al = np.asarray(im)[..., 3]; return c, np.where(al[:, int(c)] > 150)[0][0], x1 - x0
def collier(im):   # sur le flanc, au tiers du collier
    m = masque(im, 'collier'); y, x = np.where(m); yy = np.percentile(y, 38); return x[np.abs(y - yy) < 4].mean(), yy
B = [boite(z) for z in G]; A = [assise(z) for z in G]; H = B[12][3] - B[12][1]
taille = lambda b: b[2] - b[0]; ec = A[12][2] / np.median([a[2] for a in A[:12]])   # même longueur de tapis debout et en course
print('boucle', i0, j0, 'échelle debout/course', round(ec, 3)); G[12] = G[12].resize((round(G[12].width / ec), round(G[12].height / ec)), Image.LANCZOS); B[12] = boite(G[12]); A[12] = assise(G[12]); M = [collier(z) for z in G]; M[:12] = np.stack([np.median(np.stack([np.roll(np.array(M[:12]), d, 0) for d in (-1, 0, 1)]), 0)])[0].tolist()   # une image où le collier est à moitié caché ne fait pas sauter les rênes

ech = 230 / (B[12][3] - B[12][1]); sol = float(np.percentile([b[3] for b in B[:12]], 80)); xm = np.mean([a[0] for a in A[:12]]); ys = np.array([a[1] for a in A[:12]], float); ys = (ys * 2 + np.roll(ys, 1) + np.roll(ys, -1)) / 4; A = [(xm, y) for y in ys] + [A[12][:2]]
ga = max(a[0] - b[0] for a, b in zip(A, B)); dr = max(b[2] - a[0] for a, b in zip(A, B)); ht = max((b[3] if n == 12 else sol) - b[1] for n, b in enumerate(B)); cw, ch = int((ga + dr) * ech) + 6, int(ht * ech) + 6
out = Image.new('RGBA', (cw * 13, ch)); pts = []; mm = []
for n, z in enumerate(G):
    y1 = B[n][3] if n == 12 else sol; x0 = A[n][0] - ga - 2; y0 = y1 - ch / ech; q = z.crop((round(x0), round(y0), round(x0 + cw / ech), round(y1))).resize((cw, ch), Image.LANCZOS); out.paste(q, (n * cw, 0)); pts.append([round((ga + 2) * ech), round((A[n][1] - y0) * ech)]); mm.append([round((M[n][0] - x0) * ech), round((M[n][1] - y0) * ech)])
etale(out).save(os.path.join(O, 'panthere.webp'), quality=88, method=6, exact=True); ic = G[12].crop(B[12]); ic.thumbnail((132, 96), Image.LANCZOS); ic.save(os.path.join(O, 'icone.webp'), quality=88)
vol = [b[3] for b in B[:12]]; large = [taille(b) for b in B[:12]]; s = [5, 7]   # montée : bien étirée ; descente : les pattes de devant se posent
J = {'cw': cw, 'ch': ch, 'a': pts, 's': s, 'm': mm}; open(os.path.join(O, 'panthere.js'), 'w').write('/* fait par docs/panthere/build.py : la planche de la panthère noire (voir chevaux.js) */\nwindow.PANTHERE = ' + json.dumps(J, separators=(',', ':')) + ';\n')
print(J, 'bas', vol, 'larges', large, [os.path.getsize(f) // 1024 for f in glob.glob(O + '/*')])
