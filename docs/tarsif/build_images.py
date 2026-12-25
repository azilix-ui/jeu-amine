"""Tarsif : les images ComfyUI -> jeux/tarsif/img/
   python3 docs/tarsif/build_images.py <dossier contenant dezz/*.png>   (graines 9101-9122 et 9200-9274, 9301-9306 pour les poses « B », préfixe dezz/, le premier nom du jeu)
   Personnages (fond vert) : détourés, tous à la même échelle pour un même héros, pieds en bas ; caisses et rond : détourés ; fonds et menus : webp 1600 px."""
import sys, os, glob
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageChops, ImageFilter
ICI = os.path.dirname(os.path.abspath(__file__)); RACINE = os.path.dirname(os.path.dirname(ICI))
sys.path.insert(0, os.path.join(RACINE, 'docs', 'houma')); from detoure import cut
SRC = os.path.join(sys.argv[1], 'dezz'); DST = os.path.join(RACINE, 'jeux', 'tarsif', 'img')
HEROS = ['amine', 'salma', 'essil', 'anis', 'imen', 'nour', 'yasmine', 'fares']; POSES = ['face', 'marche', 'pousse', 'dos', 'joie']
CHOIX = {'caisse_olive': 1}   # l'essai gardé, quand ce n'est pas le dernier
def dernier(n): l = sorted(glob.glob(os.path.join(SRC, n + '_0*.png'))); return l[CHOIX.get(n, 0) - 1]
def boite(im): return im.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox()
def reflet(im):   # les habits blancs prennent le vert du fond : on ramène le vert au niveau des deux autres couleurs
    r, g, b, a = im.split(); return Image.merge('RGBA', (r, ImageChops.darker(g, ImageChops.lighter(r, b)), b, a))
def coupe_bleu(f):   # poses « B » : fond bleu vif (rouge presque nul), jambes blanches dans l'ombre bleutée : detoure.py les mangeait
    x = np.asarray(Image.open(f).convert('RGB')).astype('float32'); r, b = x[..., 0], x[..., 2]; fond = np.percentile((b - r)[:, :12], 5); alpha = np.clip((fond - 28 - (b - r)) / 45, 0, 1)
    gris = x.mean(-1, keepdims=True) * np.array([1.0, .99, 1.0], 'float32'); k = np.clip((b - r - 8) / 30, 0, 1)[..., None]; x = x * (1 - k) + np.clip(gris * 1.06, 0, 255) * k
    im = Image.fromarray(np.dstack([x, alpha * 255]).astype('uint8'), 'RGBA'); im.putalpha(im.getchannel('A').filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.6))); return im
def heros(h):
    ims = {}
    for p in POSES:
        lB = glob.glob(os.path.join(SRC, f'{h}_{p}B_0*.png')); im = coupe_bleu(sorted(lB)[-1]) if lB else reflet(cut(dernier(h + '_' + p), 'green')); ims[p] = im.crop(boite(im))
    for p, im in ims.items():
        H = {'pousse': 300, 'joie': 340}.get(p, 320); im = im.resize((round(im.width * H / im.height), H), Image.LANCZOS); im.save(os.path.join(DST, f'{h}_{p}.webp'), quality=86)
    return h
def objet(n):
    im = cut(dernier(n), 'green'); im = im.crop(boite(im))
    if n == 'caisse_orange': y = round(im.height * .52); im.paste(reflet(im.crop((0, y, im.width, im.height))), (0, y))   # le bois clair du devant (pas les feuilles)
    if n == 'caisse_olive':   # le bois miel du devant a pris le vert du fond : on le ramène au ton du bois du haut
        y = round(im.height * .6); r, g, b, al = im.crop((0, y, im.width, im.height)).split(); im.paste(Image.merge('RGBA', (r, ImageChops.darker(g, r.point(lambda v: v * .76)), b, al)), (0, y))
    im.thumbnail((300, 300), Image.LANCZOS); im.save(os.path.join(DST, n + '.webp'), quality=86); return n, im.size
def fond(n):
    im = Image.open(dernier(n)).convert('RGB'); im.thumbnail((1600, 1600), Image.LANCZOS); im.save(os.path.join(DST, n + '.webp'), quality=78); return n
if __name__ == '__main__':
    os.makedirs(DST, exist_ok=True)
    with ProcessPoolExecutor() as ex:
        r = [ex.submit(heros, h) for h in HEROS] + [ex.submit(objet, n) for n in ['caisse_orange', 'caisse_datte', 'caisse_grenade', 'caisse_poisson', 'caisse_olive', 'rond']] + [ex.submit(fond, n) for n in ['fond_nabeul', 'fond_douz', 'fond_testour', 'fond_mahdia', 'fond_sfax', 'menu', 'menu_p']]
        for f in r: print('ok', f.result())
