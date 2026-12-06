# Maknine : les images ComfyUI (préfixe mak/, graines 7101-7161) → jeux/maknine/img/
# python3 docs/maknine/build_images.py <dossier contenant mak/>
import sys, os, glob
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'houma'))
from detoure import cut
from PIL import Image
import numpy as np
SRC = os.path.join(sys.argv[1], 'mak'); OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'jeux', 'maknine', 'img'); os.makedirs(OUT, exist_ok=True)
def dernier(n):
    l = sorted(glob.glob(os.path.join(SRC, n + '_0*.png'))); return l[-1] if l else None
def bord_despill(im):   # retire le reflet vert seulement sur le bord (les plumes vert-jaune du chardonneret restent)
    a = np.asarray(im).astype(np.int16).copy(); al = a[..., 3]
    from PIL import ImageFilter
    m = np.asarray(Image.fromarray(al.astype(np.uint8)).filter(ImageFilter.MinFilter(9))) < 250
    g = a[..., 1]; lim = np.maximum(a[..., 0], a[..., 2]) + 10
    a[..., 1] = np.where(m & (al > 0), np.minimum(g, lim), g)
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')
def detoure(n, taille, nom=None):
    im = bord_despill(cut(dernier(n), 'green')); im = im.crop(im.getbbox()); im.thumbnail((taille, taille), Image.LANCZOS)
    im.save(os.path.join(OUT, (nom or n) + '.webp'), quality=88); print(nom or n, im.size)
for n in ['gold_perche', 'gold_vol1', 'gold_vol2', 'pig_perche', 'pig_vol1']: detoure(n, 260)
for n in ['kite_rouge', 'kite_bleu', 'kite_orange']: detoure(n, 260)
detoure('pince', 160); detoure('fronde', 360)
for n in ['t_roseau', 't_terre', 't_pierre']:
    im = Image.open(dernier(n)).convert('RGB').resize((256, 256), Image.LANCZOS); im.save(os.path.join(OUT, n + '.webp'), quality=84); print(n)
for n in ['fond_atelier', 'fond_souk', 'fond_terrasses', 'menu']:
    im = Image.open(dernier(n)).convert('RGB'); w, h = im.size; im = im.resize((1600, round(h * 1600 / w)), Image.LANCZOS); im.save(os.path.join(OUT, n + '.webp'), quality=80); print(n, im.size)
