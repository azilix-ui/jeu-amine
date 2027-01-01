"""Les jeux de la cour (01/01/2027) : Chams (1, 2, 3, soleil) et Ghommidha (le cache-cache). Images ComfyUI en local (FLUX.2 klein, Wan 2.2), gratuit, préfixe « cour/ ».
- jeux/cour/p-<perso>.webp : 8 poses (4 × 2) : gel1 gel2 gel3 oups / joie cache compte cherche ; jeux/cour/m-<perso>.webp : la marche sur la pointe des pieds, 12 images (6 × 2).
- jeux/chams/img/g-<gardien>.webp : 4 poses (face, dos, feinte, bravo) ; bg-<monde>.webp ; soleil.webp ; mur.webp
- jeux/cour/planches.js : window.COUR, les mesures d'une case (les pieds en px, py ; H = la hauteur debout).
Usage : python3 docs/cour/build.py <dossier des images> [noms…]"""
import sys, os
import numpy as np
from PIL import Image, ImageChops, ImageStat
from scipy import ndimage
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.path.insert(0, os.path.join(R, 'docs', 'houma')); from detoure import cut
src = sys.argv[1]; SEULS = set(sys.argv[2:]); veut = lambda n: not SEULS or n in SEULS
def propre(im):
    a = np.array(im).astype(int); lab, n = ndimage.label(a[..., 3] > 60)
    if n > 1: k = 1 + np.argmax(ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))); a[..., 3] = np.where(ndimage.binary_dilation(lab == k, iterations=2), a[..., 3], 0)
    a[..., 1] = np.minimum(a[..., 1], np.maximum(a[..., 0], a[..., 2]) + 8); return Image.fromarray(a.astype('uint8'))
bb = lambda im: im.getchannel('A').point(lambda v: 255 if v > 70 else 0).getbbox()
def lis(n, mv=110):
    f = f'{src}/{n}_00001_.png'; im = propre(cut(f, 'green', mv)); return repare(im, f) if n.endswith('amine') or n == 'g_bravo_zohra' else im
def repare(im, f):   # un habit un peu vert (le dessin du t-shirt d'Amine, la robe turquoise) : on remet ce qui n'a pas la teinte du fond
    a = np.array(im); o = np.array(Image.open(f).convert('RGB').resize(im.size)).astype(float); fond = np.median(np.concatenate([o[:20].reshape(-1, 3), o[:, :20].reshape(-1, 3)]), 0); g = np.maximum(o[..., 1], 1)
    d = np.maximum(abs(o[..., 0] / g - fond[0] / fond[1]), abs(o[..., 2] / g - fond[2] / fond[1])) > .27; trous = ndimage.binary_fill_holes(ndimage.binary_closing(a[..., 3] > 90, iterations=6)) & (a[..., 3] < 200) & d
    zo = 'zohra' in f
    if zo: lab, n = ndimage.label(ndimage.binary_opening(d, iterations=2)); trous = (lab == 1 + np.argmax(ndimage.sum(np.ones_like(lab), lab, range(1, n + 1)))); trous = ndimage.binary_erosion(ndimage.binary_fill_holes(trous), iterations=3) & (a[..., 3] < 200)
    else: trous = ndimage.binary_dilation(ndimage.binary_opening(trous, iterations=1), iterations=2) & (a[..., 3] < 200)
    a[trous, :3] = o[trous]; a[trous, 3] = 255; return Image.fromarray(a)
CW, CH, PX, PY, HAUT = 360, 400, 180, 384, 300
POSES = [('gel1', .86), ('gel2', 1.2), ('gel3', .8), ('oups', 1), ('joie', 1.1), ('cache', .68), ('compte', 1), ('cherche', .98)]
MW, MH, MX, MY = 320, 330, 160, 318
def pose(o, im, x, y, cw, haut, px, py, centre='pieds'):
    b = bb(im); s = haut / (b[3] - b[1]); s = min(s, (cw - 8) / (b[2] - b[0])); i = im.crop(b); i = i.resize((round(i.width * s), round(i.height * s)), Image.LANCZOS)
    if centre == 'pieds': a = np.array(i)[..., 3] > 90; xs = np.nonzero(a[int(i.height * .9):])[1]; m = (xs.min() + xs.max()) / 2; m = m * .4 + i.width / 2 * .6
    else: m = i.width / 2
    dx = max(4, min(cw - 4 - i.width, round(px - m))); o.paste(i, (x + dx, y + py - i.height))
for p in 'essil salma amine anis imen nour yasmine fares'.split():
    if veut(p):
        o = Image.new('RGBA', (CW * 4, CH * 2))
        for k, (n, h) in enumerate(POSES):
            f = {'cherche_salma': 'cherche2_salma', 'gel3_amine': 'gel3b_amine'}.get(f'{n}_{p}', f'{n}_{p}'); pose(o, lis(f), k % 4 * CW, k // 4 * CH, CW, HAUT * h, PX, PY - (26 if n == 'joie' else 0))
        o.save(f'{R}/jeux/cour/p-{p}.webp', quality=86, method=6); print('p-' + p)
    if veut('m-' + p) and os.path.exists(f'{src}/anim_loup_{p}_00033_.png'):
        fr = lambda k: f'{src}/anim_loup_{p}_{k:05d}_.png'; small = [Image.open(fr(k)).convert('RGB').resize((96, 96)) for k in range(1, 34)]; best = None
        for i in range(2, 22):
            for j in range(i + 9, min(33, i + 26)):
                d = sum(ImageStat.Stat(ImageChops.difference(small[i], small[j])).mean)
                if best is None or d < best[0]: best = (d, i, j)
        _, i, j = best; I = [propre(cut(fr(i + round(k * (j - i) / 12) + 1), 'green', 110)) for k in range(12)]; B = [bb(q) for q in I]
        H = max(b[3] - b[1] for b in B); s = HAUT * .97 / H; bas = max(b[3] for b in B); mx = np.mean([(b[0] + b[2]) / 2 for b in B]); s = min(s, (MW - 6) / max(2 * max(mx - b[0], b[2] - mx) for b in B)); o = Image.new('RGBA', (MW * 6, MH * 2))
        for k, q in enumerate(I): q = q.resize((round(q.width * s), round(q.height * s)), Image.LANCZOS); o.alpha_composite(Image.new('RGBA', (1, 1)), (0, 0)); c = Image.new('RGBA', (MW, MH)); c.paste(q, (round(MX - mx * s), round(MY - bas * s))); o.paste(c, (k % 6 * MW, k // 6 * MH))
        o.save(f'{R}/jeux/cour/m-{p}.webp', quality=86, method=6); print('m-' + p, 'boucle', i, j, round(best[0], 1))
GW, GH = 400, 520
for g in 'zohra mongi asad jmal thaaleb'.split():
    if not veut('g-' + g): continue
    o = Image.new('RGBA', (GW * 4, GH))
    for k, n in enumerate(('face', 'dos', 'feinte', 'bravo')):
        im = lis(f'g_{n}_{g}'); im = im.transpose(Image.FLIP_LEFT_RIGHT) if n == 'dos' and g != 'jmal' else im; pose(o, im, k * GW, 0, GW, 500, 200, 512, '')
    o.save(f'{R}/jeux/chams/img/g-{g}.webp', quality=86, method=6); print('g-' + g)
for m, f in (('sidi', 'bg_sidi1'), ('souk', 'bg_souk0'), ('jem', 'bg_jem1'), ('douz', 'bg_douz0'), ('nuit', 'bg_nuit0')):
    if veut('bg-' + m): Image.open(f'{src}/{f}_00001_.png').convert('RGB').save(f'{R}/jeux/chams/img/bg-{m}.webp', quality=84, method=6); print('bg-' + m)
for n, h in (('soleil', 300), ('mur', 620)):
    if veut(n): i = lis(n); i = i.crop(bb(i)); i.resize((round(i.width * h / i.height), h), Image.LANCZOS).save(f'{R}/jeux/chams/img/{n}.webp', quality=88, method=6); print(n)
open(f'{R}/jeux/cour/planches.js', 'w', encoding='utf-8').write(f'/* fabriqué par docs/cour/build.py */\nwindow.COUR = {{ v:1, cw:{CW}, ch:{CH}, px:{PX}, py:{PY}, H:{HAUT}, mw:{MW}, mh:{MH}, mx:{MX}, my:{MY}, mn:12, gw:{GW}, gh:{GH} }};\n')
