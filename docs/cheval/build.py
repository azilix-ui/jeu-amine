"""Les 8 chevaux du Jasmin (25/12, demande du papa, d'après les chevaux des Écuries d'Essil) → jeux/jasmin2/cheval/. python3 docs/cheval/build.py <dossier output/cheval de ComfyUI>
h_<cheval> : debout (retouche FLUX.2 klein de la proposition e_<cheval>, graines 10700…) ; a_<cheval>_* : le galop (Wan 2.2, 33 images, graines 10800 à 10807, départ g_<cheval>, graines 10750…).
<cheval>.webp : 13 cases (0-11 le galop, 12 debout), comme lion.webp ; chevaux.js : taille des cases et creux de la selle (là où l'on s'assoit) ; <cheval>-ic.webp : l'icône du menu. Les cavaliers sont ceux du lion (jasmin2/lion/)."""
import sys, os, glob, json, numpy as np, cv2
from PIL import Image, ImageChops, ImageStat
ICI = os.path.dirname(os.path.abspath(__file__)); L = open(os.path.join(ICI, '..', 'lion', 'build.py')).read(); S = sys.argv[1]
from PIL import ImageFilter; from scipy import ndimage as nd
O = os.path.join(ICI, '..', '..', 'jeux', 'jasmin2', 'cheval'); os.makedirs(O, exist_ok=True); exec(L[L.index('def etale'):L.index('# ---------- le lion')])
# debout : le numéro de l'essai, le petit détail sombre du ventre à effacer (x, y, demi-axes), et le rapport d'échelle avec les images du galop (mesuré sur le tapis de selle)
D = dict(jasmin=(1, 287, 315, 20, 12, 1.143), sirocco=(1, 282, 327, 18, 14, 1.163), tonnerre=(2, 297, 334, 14, 12, 1.124), soleil=(2, 295, 325, 18, 13, 1.124), domino=(1, 286, 322, 14, 10, 1.176), noisette=(2, 300, 320, 16, 13, 1.124), biscuit=(2, 285, 316, 12, 11, 1.136), tornade=(2, 275, 321, 14, 11, 1.156))
def detoure(a):   # la part de vert, comparée à celle du fond (les coins du haut) : le flou des jambes et les reflets s'en vont sans trouer un cheval blanc, et un reflet vert sur une robe noire reste (il est bien plus sombre que le fond) ; on garde la plus grande tache
    a = a.astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]; m = np.maximum(r, b); v, e = (g - m) / (g + 8), g - m; w = a.shape[1] // 8
    gf = np.median(g[:40, :w]); vf, ef = [np.median(np.concatenate([z[:40, :w].ravel(), z[:40, -w:].ravel()])) for z in (v, e)]; pas = lambda z, p, q: np.clip((z - p) / (q - p), 0, 1)
    al = 1 - np.maximum(pas(e / ef, .2, .62), pas(v / vf, .4, .8) * pas(e, 8, 20)) * pas(g / gf, .36, .6); k = al > .5; lab, n = nd.label(k); t = nd.sum(k, lab, range(1, n + 1)); k = lab == int(np.argmax(t)) + 1; al *= nd.binary_dilation(k, iterations=2); al = np.maximum(al, nd.binary_erosion(nd.binary_closing(k, iterations=2), iterations=3))   # le tapis turquoise ne devient pas transparent
    a[..., 1] = np.minimum(g, m); A = Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)); im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); im.putalpha(A); return im
def creux(im, x0, dx):   # le creux de la selle : entre le troussequin et le pommeau, le point le plus bas du dessus
    al = np.asarray(im)[..., 3] > 140; h = np.array([np.where(al[:, x])[0][0] if al[:, x].any() else 9999 for x in range(int(x0 - dx), int(x0 + dx))], float); h = nd.uniform_filter1d(h, 5); x = int(np.argmax(np.where(h < 9000, h, 0) - .02 * np.abs(np.arange(len(h)) - dx))); return x0 - dx + x, h[x]
SAUT = dict(sirocco=[2, 7], domino=[10, 3], noisette=[0, 7], biscuit=[0, 8], tornade=[0, 4])   # les images prises en l'air (montée, descente) : par défaut les pattes ramassées, puis le plus grand écart ; à imposer ici au besoin
def mors(c):   # l'anneau du mors, là où s'attachent les rênes : 24 px derrière le bout du nez
    al = nd.binary_opening(np.asarray(c)[..., 3] > 150, iterations=3); h = al.shape[0]; x = int(np.where(al[:int(h * .55)].any(0))[0].max()); y = np.where(al[:int(h * .6), x - 4:x + 1].any(1))[0].mean(); return [x - 24, round(float(y)) - 2]
J = {}
for k, (v, x, y, p, q, ec) in D.items():
    F = sorted(glob.glob(os.path.join(S, f'a_{k}_*.png')))
    if len(F) < 33: print(k, 'pas encore'); continue
    P = [Image.open(f).convert('RGB').resize((104, 60)) for f in F]; _, i0, j0 = min((sum(ImageStat.Stat(ImageChops.difference(P[i], P[j])).mean), i, j) for i in range(1, 16) for j in range(i + 11, min(33, i + 23)))
    G = [detoure(np.asarray(Image.open(F[i0 + round(n * (j0 - i0) / 12)]).convert('RGB'))) for n in range(12)]
    h = cv2.cvtColor(cv2.imread(os.path.join(S, f'h_{k}_0000{v}_.png')), cv2.COLOR_BGR2RGB); m = np.zeros(h.shape[:2], np.uint8); cv2.ellipse(m, (x, y), (p + 2, q + 2), 0, 0, 360, 255, -1); h = detoure(cv2.inpaint(h, m, 6, cv2.INPAINT_TELEA)); h = h.resize((round(h.width / ec), round(h.height / ec)), Image.LANCZOS); G.append(h)
    B = [boite(z) for z in G]; H = B[12][3] - B[12][1]; ech = 230 / H; sol = float(np.percentile([b[3] for b in B[:12]], 80))
    A = [creux(z, (B[12][0] + .485 * (B[12][2] - B[12][0])) if n == 12 else 445, 26) for n, z in enumerate(G)]
    xm = np.mean([a[0] for a in A[:12]]); ys = np.array([a[1] for a in A[:12]]); ys = (ys + np.roll(ys, 1) + np.roll(ys, -1)) / 3; A = [(xm, yy) for yy in ys] + [A[12]]
    ga = max(a[0] - b[0] for a, b in zip(A, B)); dr = max(b[2] - a[0] for a, b in zip(A, B)); ht = max((b[3] if n == 12 else sol) - b[1] for n, b in enumerate(B)); cw, ch = int((ga + dr) * ech) + 6, int(ht * ech) + 6; out = Image.new('RGBA', (cw * 13, ch)); pts = []
    for n, z in enumerate(G):
        y1 = B[n][3] if n == 12 else sol; xx = A[n][0]; c = z.crop((round(xx - ga - 2), round(y1 - ch / ech), round(xx - ga - 2 + cw / ech), round(y1))).resize((cw, ch), Image.LANCZOS); out.paste(c, (n * cw, 0)); pts.append([round((ga + 2) * ech), round(ch - (y1 - A[n][1]) * ech)])
    etale(out).save(os.path.join(O, k + '.webp'), quality=87, method=6, exact=True); ic = h.crop(B[12]); ic.thumbnail((132, 96), Image.LANCZOS); ic.save(os.path.join(O, k + '-ic.webp'), quality=88); pl = [int(np.ptp(np.where((np.asarray(z)[int(sol) - 60:int(sol), :, 3] > 140).any(0))[0])) for z in G[:12]]; vol = [b[3] for b in B[:12]]; S2 = SAUT.get(k) or [int(np.argmin(vol)), int(np.argmax(pl))]
    J[k] = {'cw': cw, 'ch': ch, 'a': pts, 's': S2, 'm': [mors(out.crop((n * cw, 0, n * cw + cw, ch))) for n in range(13)]}; print(k, out.size, 'boucle', i0, j0, 'saut', S2, vol)
open(os.path.join(O, 'chevaux.js'), 'w').write('/* fait par docs/cheval/build.py : les planches des chevaux (cw × ch, 13 cases, a = le creux de la selle, s = les images du saut : montée, descente ; m = le mors, au bout des rênes) ; un cheval debout fait 230 px de haut */\nwindow.CHEVAUX = ' + json.dumps(J, separators=(',', ':')) + ';\n')
print(len(J), 'chevaux,', sum(os.path.getsize(f) for f in glob.glob(O + '/*')) // 1024, 'Ko')
