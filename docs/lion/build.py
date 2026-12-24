"""Le lion du Jasmin (24/12, demande d'Amine) : la monture et ses 80 cavaliers → jeux/jasmin2/lion/. python3 docs/lion/build.py <dossier output/lion de ComfyUI>
a1_* : la course (Wan 2.2, 33 images, départ l_court graine 9510) ; l_debout_00002 : à l'arrêt (graine 9501) ; w_<héros>[_<tenue>] : le héros assis (retouche FLUX.2 klein de houma_*.png, graines 9800 à 9879 ; plage sur fond magenta).
lion.webp : 13 cases côte à côte (0-11 la course, 12 debout) ; lion.js : la taille des cases et l'endroit où l'on s'assoit (le haut du tapis) dans chaque case ; <héros>[-<tenue>].webp : le cavalier, recadré, et son point d'assise."""
import sys, os, glob, json, numpy as np, cv2
from PIL import Image, ImageFilter, ImageChops, ImageStat
from scipy import ndimage as nd
S = sys.argv[1]; O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'jeux', 'jasmin2', 'lion'); os.makedirs(O, exist_ok=True)
def detoure(f, magenta=False):
    a = np.asarray(Image.open(f).convert('RGB')).astype(np.float32); b = np.concatenate([a[:10].reshape(-1, 3), a[:, :10].reshape(-1, 3), a[:, -10:].reshape(-1, 3)]); fd = np.median(b, 0)
    ex = (lambda q: np.minimum(q[..., 0], q[..., 2]) - q[..., 1]) if magenta else (lambda q: q[..., 1] - np.maximum(q[..., 0], q[..., 2]))
    al = 1 - np.clip((ex(a) / ex(fd[None])[0] - .14) / .42, 0, 1)
    if magenta: k = a[..., 1] + 18; a[..., 0] = np.where((a[..., 2] > k) & (al < .98), np.minimum(a[..., 0], k + 30), a[..., 0]); a[..., 2] = np.where(al < .98, np.minimum(a[..., 2], k), a[..., 2])
    else: a[..., 1] = np.minimum(a[..., 1], np.maximum(a[..., 0], a[..., 2]) + 3)
    m = al > .35; lab, n = nd.label(m)
    if n > 1: t = nd.sum(m, lab, range(1, n + 1)); g = nd.binary_dilation(np.isin(lab, [i + 1 for i, v in enumerate(t) if v == t.max()]), iterations=2); al = al * g
    A = Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)); im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); im.putalpha(A); return im
def etale(im):   # la couleur continue sous le transparent : pas de liseré quand on réduit
    a = np.asarray(im).astype(np.float32); al = a[..., 3:] / 255; c = a[..., :3] * al; k = al.copy(); out = a[..., :3].copy(); ok0 = al[..., 0] > .7
    for r in (5, 9, 17): cb = cv2.blur(c, (r, r)); kb = cv2.blur(k, (r, r)); ok = ~ok0 & (kb > .02); out[ok] = (cb / np.maximum(kb, 1e-4)[..., None])[ok]; ok0 |= ok
    return Image.fromarray(np.concatenate([np.clip(out, 0, 255), a[..., 3:]], -1).astype(np.uint8))
boite = lambda im: im.getchannel('A').point(lambda v: 255 if v > 90 else 0).getbbox()
# ---------- le lion ----------
F = sorted(glob.glob(os.path.join(S, 'a1_*.png'))); P = [Image.open(f).convert('RGB').resize((104, 60)) for f in F]
_, i0, j0 = min((sum(ImageStat.Stat(ImageChops.difference(P[i], P[j])).mean), i, j) for i in range(0, 14) for j in range(i + 13, min(33, i + 20)))
L = [detoure(F[i0 + round(k * (j0 - i0) / 12)]) for k in range(12)]; d = detoure(os.path.join(S, 'l_debout_00002_.png')); B = [boite(x) for x in L]; H = max(b[3] - b[1] for b in B); bd = boite(d); kd = H * 1.03 / (bd[3] - bd[1])
d = d.resize((round(d.width * kd), round(d.height * kd)), Image.LANCZOS); L.append(d)
def tapis(im):   # le tapis : bleu et rouge au milieu du dos ; on s'assoit en haut, au milieu
    a = np.asarray(im).astype(int); r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]; m = nd.binary_opening((al > 200) & (((r > g + 70) & (g < 70)) | ((b > r + 20) & (b > g + 5))), iterations=2); lab, n = nd.label(nd.binary_dilation(m, iterations=6)); t = nd.sum(m, lab, range(1, n + 1)); y, x = np.where((lab == int(np.argmax(t)) + 1) & m); cx = (np.percentile(x, 3) + np.percentile(x, 97)) / 2; col = np.where(al[:, int(cx)] > 150)[0][0]; return cx, col
T = [tapis(x) for x in L]; B = [boite(x) for x in L]; ech = 230 / H; sol = max(b[3] for b in B[:12])
g = max(t[0] - b[0] for t, b in zip(T, B)); dr = max(b[2] - t[0] for t, b in zip(T, B)); ht = max((b[3] if k == 12 else sol) - b[1] for k, b in enumerate(B)); cw, ch = int((g + dr) * ech) + 6, int(ht * ech) + 6
out = Image.new('RGBA', (cw * 13, ch)); assis = []
cxm = np.mean([t[0] for t in T[:12]])
for k, im in enumerate(L):
    x0 = T[k][0] if k == 12 else cxm; y1 = B[k][3] if k == 12 else sol; c = im.crop((round(x0 - g - 2), round(y1 - ch / ech), round(x0 - g - 2 + cw / ech), round(y1))).resize((cw, ch), Image.LANCZOS); out.paste(c, (k * cw, 0)); assis.append([round((T[k][0] - x0 + g + 2) * ech), round(ch - (y1 - T[k][1]) * ech)])
etale(out).save(os.path.join(O, 'lion.webp'), quality=88, method=6, exact=True); print('lion', out.size, 'boucle', i0, j0, assis)
ic = L[12].crop(B[12]); ic.thumbnail((132, 90), Image.LANCZOS); ic.save(os.path.join(O, 'icone.webp'), quality=88)
# ---------- les cavaliers ----------
V = {}   # REFAITS : une petite planche sous les fesses au premier essai ; deuxième série w2_* (graines 9900 à 9931), en position de jockey
REFAITS = dict(essil=1, essil_tablier=1, essil_astro=2, essil_or=1, salma_tablier=1, salma_fete=2, anis=1, anis_tablier=2, imen_jebba=1, imen_tablier=1, imen_foot=1, nour=1, nour_fete=2, nour_or=2, yasmine_tablier=1, fares_jebba=1)
for f in sorted(glob.glob(os.path.join(S, 'w_*_00001_.png'))):
    n = os.path.basename(f)[2:-11]; f = os.path.join(S, f'w2_{n}_0000{REFAITS[n]}_.png') if n in REFAITS else f; im = detoure(f, 'plage' in n); im = im.crop(boite(im)); k = 230 / im.height; im = im.resize((round(im.width * k), 230), Image.LANCZOS)
    a = np.asarray(im.getchannel('A')) > 120; cols = np.where(a[92:125].any(0))[0]; x = float(np.average(np.arange(im.width), weights=a[92:125].sum(0)))   # le milieu du ventre
    etale(im).save(os.path.join(O, n.replace('_', '-') + '.webp'), quality=88, method=6, exact=True); V[n.replace('_', '-')] = [im.width, round(x)]
open(os.path.join(O, 'lion.js'), 'w').write('/* fait par docs/lion/build.py : la planche du lion (cw × ch, 13 cases, a = le point où l\'on s\'assoit) et les cavaliers (largeur, milieu du ventre ; 230 px de haut) */\nwindow.LION = ' + json.dumps({'cw': cw, 'ch': ch, 'a': assis, 'v': V}, separators=(',', ':')) + ';\n')
print(len(V), 'cavaliers,', sum(os.path.getsize(f) for f in glob.glob(O + '/*')) // 1024, 'Ko')
