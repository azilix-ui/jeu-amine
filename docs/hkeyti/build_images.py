"""Hkeyti : les images ComfyUI -> jeux/hkeyti/img/
   python3 docs/hkeyti/build_images.py <dossier contenant hkeyti/*.png>
   Décors (d_*, menu, menu_p) : webp 1600 px ; objets (gemme, coffre, clap, livre, titre_or) : détourés, 320 px ;
   personnages pnj_<id>_debout / _salut : détourés, recadrés, 640 px de haut. Le fond (vert ou bleu) est lu dans le coin."""
import sys, os, glob
from PIL import Image
ICI = os.path.dirname(os.path.abspath(__file__)); RACINE = os.path.dirname(os.path.dirname(ICI))
sys.path.insert(0, os.path.join(RACINE, 'docs', 'houma')); from detoure import cut
src = os.path.join(sys.argv[1], 'hkeyti'); dst = os.path.join(RACINE, 'jeux', 'hkeyti', 'img'); os.makedirs(dst, exist_ok=True)
TROUS = {'gemme', 'pnj_leila_debout', 'pnj_leila_salut', 'pnj_zfatma_debout', 'pnj_zfatma_salut', 'pnj_hamadi_salut'}   # habit ou pierre verte : on rebouche les trous
def rebouche(im):
    from PIL import ImageDraw, ImageChops
    a = im.getchannel('A').point(lambda v: 255 if v > 128 else 0); w, h = a.size; m = Image.new('L', (w + 2, h + 2), 0); m.paste(a, (1, 1))
    ImageDraw.floodfill(m, (0, 0), 128); trous = m.crop((1, 1, w + 1, h + 1)).point(lambda v: 255 if v == 0 else 0)
    im.putalpha(ImageChops.lighter(im.getchannel('A'), trous)); return im
def cut2(f, fond):   # détourage prudent : seulement le vert franc relié au bord (pour les habits clairs ou gris qui prennent un reflet vert)
    from PIL import ImageChops, ImageDraw, ImageFilter
    im = Image.open(f).convert('RGB'); r, g, b = im.split()
    if fond == 'blue': g, b = b, g
    m = ImageChops.multiply(ImageChops.subtract(g, r).point(lambda v: 255 if v > 70 else 0), ImageChops.subtract(g, b).point(lambda v: 255 if v > 70 else 0))
    w, h = m.size
    for x in range(0, w, 8):
        for y in (0, h - 1):
            if m.getpixel((x, y)) == 255: ImageDraw.floodfill(m, (x, y), 128)
    for y in range(0, h, 8):
        for x in (0, w - 1):
            if m.getpixel((x, y)) == 255: ImageDraw.floodfill(m, (x, y), 128)
    a = m.point(lambda v: 255 if v == 0 else 0).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.7))
    import numpy as np, scipy.ndimage as nd   # on ne garde que le plus grand morceau (plus d'ombres ni de taches autour)
    lab, n = nd.label(np.array(a) > 128)
    if n > 1:
        tailles = nd.sum(np.ones_like(lab), lab, range(1, n + 1)); garde = 1 + int(np.argmax(tailles))
        a = Image.fromarray(np.where(lab == garde, np.array(a), 0).astype('uint8'))
    if fond == 'blue': g, b = b, g
    g = ImageChops.darker(g, ImageChops.add(ImageChops.lighter(r, b), Image.new('L', (w, h), 12)))
    return Image.merge('RGBA', (r, g, b, a))
def fond(f):
    im = Image.open(f).convert('RGB'); r, g, b = im.getpixel((4, 4)); return 'blue' if b > g else 'green'
noms = sorted({os.path.basename(f).rsplit('_', 2)[0] for f in glob.glob(os.path.join(src, '*_0*.png'))})
for id_ in noms:
    l = sorted(glob.glob(os.path.join(src, id_ + '_0*.png')))
    if not l: continue
    f = l[-1]
    if id_.startswith('d_') or id_.startswith('menu'):
        im = Image.open(f).convert('RGB'); im.thumbnail((1600, 1600), Image.LANCZOS); im.save(os.path.join(dst, id_ + '.webp'), quality=80)
    else:
        im = cut2(f, fond(f)) if id_ in TROUS else cut(f, fond(f))
        if id_ == 'gemme': im = rebouche(im)
        im = im.crop(im.getbbox())
        if id_.startswith('pnj_'):
            if im.height > 640: im = im.resize((round(im.width * 640 / im.height), 640), Image.LANCZOS)
        else: im.thumbnail((320 if id_ != 'titre_or' else 900, 320 if id_ != 'titre_or' else 400), Image.LANCZOS)
        im.save(os.path.join(dst, id_ + '.webp'), quality=88)
    print('ok', id_)
