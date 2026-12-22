"""Karhba : les images ComfyUI (FLUX.2 klein), en « 16 bits » détaillé. python3 docs/karhba/build_images.py <dossier karhba2>
f_<monde>  : 25 panoramas 1536 × 448 (graines 7200 à 7224, dans l'ordre des mondes) → img/f_<monde>.webp (le bas, un sol vide, est coupé)
s_<dessin> : les voitures vues de dos (graine 7300) et les objets du bord de la route (7310…, maison : 7401 à 7403, sans rien sur le toit) → img/s_<dessin>.webp, détourés
Le 23/12, dossier karhba3 (second argument) : c_<monde> : l'horizon seul, ciel vert à enlever (graines 7500 à 7505), pour les couchers et levers de soleil ; les objets du rallye (7526…) ; rallyeb : la bannière (7541 à 7543).
L'affiche du menu (menu.webp) : graine 7104, préfixe karhba/ (22/12)."""
import sys, os, glob
from PIL import Image, ImageDraw
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.path.insert(0, os.path.join(R, 'docs', 'houma'))
from detoure import cut
SRC = sys.argv[1]; OUT = os.path.join(R, 'jeux', 'karhba', 'img')
BLEU = {'vert', 'palmier', 'olivier', 'cactus', 'oranger', 'sapin', 'pin'}; AUTO = {'moi', 'bleu', 'jaune', 'vert', 'blanc', 'violet'}
MAISON = os.environ.get('MAISON', '1')
for p in sorted(glob.glob(os.path.join(SRC, 'f_*_00001_.png'))):
    n = os.path.basename(p)[2:-11]; n = 'sahara' if n == 'douz' else n
    im = Image.open(p).convert('RGB'); w, h = im.size
    im.crop((0, 0, w, int(h * .84))).save(os.path.join(OUT, f'f_{n}.webp'), quality=84, method=6)
for p in sorted(glob.glob(os.path.join(SRC, 's_*_00001_.png'))):
    n = os.path.basename(p)[2:-11]
    if n == 'maison': continue
    if n == 'maisonb': n = 'maison'; p = os.path.join(SRC, f's_maisonb_0000{MAISON}_.png')
    im = cut(p, 'blue' if n in BLEU else 'green'); box = im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox(); im = im.crop(box)
    if n in AUTO:   # les vitres laissaient voir le fond : une vitre sombre derrière
        a = im.getchannel('A').point(lambda v: 255 if v > 128 else 0); pad = Image.new('L', (im.width + 2, im.height + 2)); pad.paste(a, (1, 1)); ImageDraw.floodfill(pad, (0, 0), 128)
        trou = pad.crop((1, 1, im.width + 1, im.height + 1)).point(lambda v: 255 if v == 0 else 0); fond = Image.new('RGBA', im.size, (38, 48, 74, 0)); fond.putalpha(trou.resize(im.size)); im = Image.alpha_composite(fond, im)
    k = 300 / max(im.size); im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS); im.save(os.path.join(OUT, f's_{n}.webp'), quality=88, method=6)
if len(sys.argv) > 2:
    S2 = sys.argv[2]
    for p in sorted(glob.glob(os.path.join(S2, 'c_*_00001_.png'))):
        n = os.path.basename(p)[2:-11]; im = Image.open(p).convert('RGB'); w, h = im.size; im = im.crop((0, 0, w, int(h * .84))); w, h = im.size
        # le ciel : tout ce qui est vert vif et relié au haut de l'image (les arbres, vert foncé, restent)
        q = im.load(); m = Image.new('L', (w, h), 0); d = m.load()
        for x in range(w):
            for y in range(h):
                r, g, b = q[x, y]
                if g > 150 and g > r * 1.45 and g > b * 1.45: d[x, y] = 255
        for x in range(0, w, 4):
            if m.getpixel((x, 0)) == 255: ImageDraw.floodfill(m, (x, 0), 128)
        a = m.point(lambda v: 0 if v == 128 else 255); r, g, b = im.split(); from PIL import ImageChops, ImageFilter
        a = a.filter(ImageFilter.MinFilter(3)); g = ImageChops.darker(g, ImageChops.add(ImageChops.lighter(r, b), Image.new('L', (w, h), 24))) if n in ('corniche', 'monastir', 'medina', 'tunis') else g
        if n in ('corniche', 'monastir'):   # il restait une bande de ciel jaune et orange au-dessus de la mer
            q = im.load(); d = a.load(); xs = range(int(w * (.55 if n == 'corniche' else .05)), int(w * (.98 if n == 'corniche' else .38)), 7)
            for y in range(h):
                m3 = [sorted(q[x, y][c] for x in xs)[len(xs) // 2] for c in range(3)]
                if m3[2] < 125 and m3[0] + m3[1] > 250 or m3[1] > 200:
                    for x in range(w):
                        if sum(abs(q[x, y][c] - m3[c]) for c in range(3)) < 60: d[x, y] = 0
        Image.merge('RGBA', (r, g, b, a)).save(os.path.join(OUT, f'c_{n}.webp'), quality=84, method=6)
    for p in sorted(glob.glob(os.path.join(S2, 's_*_00001_.png'))):
        n = os.path.basename(p)[2:-11]
        if n in ('tremplin', 'fusee'): continue   # le tremplin est dessiné dans le code, la fusée n'est pas utilisée
        im = cut(p, 'blue' if n == 'pasteque' else 'green'); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()); k = 260 / max(im.size)
        im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).save(os.path.join(OUT, f's_{n}.webp'), quality=88, method=6)
    Image.open(os.path.join(S2, os.environ.get('BANNIERE', 'rallyeb_00001_.png'))).convert('RGB').resize((1200, 400), Image.LANCZOS).save(os.path.join(OUT, 'rallye.webp'), quality=84, method=6)
print(len(glob.glob(OUT + '/*.webp')), 'images,', sum(os.path.getsize(f) for f in glob.glob(OUT + '/*.webp')) // 1024, 'Ko')
