"""Le Jasmin : la nage (30/12). Images faites avec ComfyUI en local, gratuit.
1. les nageurs : le héros en combinaison de plongée (FLUX.2 klein, à partir des cases « profil » et « face » de corps-<héros>.webp), puis Wan 2.2 (33 images, brasse) sur fond vert ;
   on cherche un tour complet de brasse, on en tire 16 images, détourées et recadrées ensemble : jeux/jasmin2/nage/<héros>.webp + planches.js
   (n images, g = l'image où il glisse, le plus allongé ; x, y = le milieu du corps ; l = sa longueur allongé, en pixels de la case) ;
2. le fond du monde 36 : le ciel et la côte (30 % du haut), le fond de la mer (le reste) : jeux/jasmin/monde36.webp.
Usage : python3 docs/nage/build.py <dossier des images> [nageurs] [fond] [bassins]     (les bêtes : docs/jasmin2-corps/bande_comfy.py <dossier> requin:130 meduse:150 murenev:80 tortue:120, puis murenev-anim → murene-anim ; carpe:110 silure:140:green:4:18)"""
import sys, os, json
import numpy as np
from PIL import Image, ImageChops, ImageStat
from scipy import ndimage
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.path.insert(0, os.path.join(R, 'docs', 'houma')); from detoure import cut
src, quoi = sys.argv[1], sys.argv[2:] or ['nageurs', 'fond']; HAUT, N = 150, 16
SRC = dict(amine='nageamineb', **{n: 'nage' + n for n in 'salma essil anis imen nour yasmine fares'.split()})
def propre(im):   # garde la plus grande tache : les petites bulles et les éclats s'en vont
    a = np.array(im); lab, n = ndimage.label(a[..., 3] > 40)
    if n > 1: k = 1 + np.argmax(ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))); a[..., 3] = np.where(ndimage.binary_dilation(lab == k, iterations=2), a[..., 3], 0)
    return Image.fromarray(a)
if 'nageurs' in quoi:
    meta = {'v': 1}
    for h, nom in SRC.items():
        files = [f'{src}/anim_{nom}_{k:05d}_.png' for k in range(1, 34)]
        if not os.path.exists(files[-1]): print('manque', h); continue
        small = [Image.open(f).convert('RGB').resize((208, 120)) for f in files]; best = None
        for i in range(0, 9):
            for j in range(i + 22, 33):
                d = sum(ImageStat.Stat(ImageChops.difference(small[i], small[j])).mean) + (j - i < 25) * .4
                if best is None or d < best[0]: best = (d, i, j)
        _, i, j = best; fr = [propre(cut(files[i + round(k * (j - i) / N)], 'green')) for k in range(N)]
        bb = [f.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox() for f in fr]; box = (min(b[0] for b in bb) - 4, min(b[1] for b in bb) - 4, max(b[2] for b in bb) + 4, max(b[3] for b in bb) + 4)
        s = HAUT / (box[3] - box[1]); cw = round((box[2] - box[0]) * s); out = Image.new('RGBA', (cw * N, HAUT))
        for k, f in enumerate(fr): out.paste(f.crop(box).resize((cw, HAUT), Image.LANCZOS), (k * cw, 0))
        out.save(f'{R}/jeux/jasmin2/nage/{h}.webp', quality=88, method=6)
        L = [b[2] - b[0] for b in bb]; g = int(np.argmax(L)); a = np.array(out.crop((g * cw, 0, (g + 1) * cw, HAUT)))[..., 3] > 60; ys, xs = np.nonzero(a)
        meta[h] = dict(n=N, cw=cw, ch=HAUT, g=g, x=round(float((xs.min() + xs.max()) / 2)), y=round(float(np.median(ys))), l=round(L[g] * s)); print(h, 'brasse', i, j, 'écart', round(best[0], 1), meta[h])
    open(f'{R}/jeux/jasmin2/nage/planches.js', 'w', encoding='utf-8').write('/* fabriqué par docs/nage/build.py */\nwindow.NAGEURS = ' + json.dumps(meta) + ';\n')
if 'fond' in quoi:
    W, H, Y = 1568, 672, 203   # la surface à 30 % : la même hauteur que NAGE.SURF dans le jeu
    c = Image.open(f'{src}/ciel1_00001_.png').convert('RGB'); m = Image.open(f'{src}/fond1_00001_.png').convert('RGB'); m = Image.blend(m, Image.new('RGB', m.size, (72, 178, 204)), .4)   # un voile d'eau : le héros et les ennemis se détachent du fond
    im = Image.new('RGB', (W, H)); hz = round(c.height * .70); im.paste(c.crop((0, hz - round(Y * c.width / W), c.width, hz)).resize((W, Y), Image.LANCZOS), (0, 0))
    im.paste(m.crop((0, m.height - (H - Y), W, m.height)), (0, Y)); im.save(f'{R}/jeux/jasmin/monde36.webp', quality=84, method=6); print('fond', im.size)
if 'bassins' in quoi:   # 30/12 au soir : le fond des bassins de Kairouan et de Tamerza, avec le même voile d'eau (bassin2 et canyon3 : __edit à partir de fond1)
    for nom, f, c in (('bassin', 'bassin2', (96, 184, 150)), ('canyon', 'canyon3', (78, 176, 172))):
        im = Image.open(f'{src}/{f}_00001_.png').convert('RGB'); Image.blend(im, Image.new('RGB', im.size, c), .42).resize((1254, 538), Image.LANCZOS).save(f'{R}/jeux/jasmin2/nage/fond-{nom}.webp', quality=82, method=6); print(nom)
