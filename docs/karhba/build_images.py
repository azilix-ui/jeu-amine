"""Karhba : les images ComfyUI (FLUX.2 klein), en « 16 bits » détaillé. python3 docs/karhba/build_images.py <dossier karhba2>
f_<monde>  : 25 panoramas 1536 × 448 (graines 7200 à 7224, dans l'ordre des mondes) → img/f_<monde>.webp (le bas, un sol vide, est coupé)
s_<dessin> : les voitures vues de dos (graine 7300) et les objets du bord de la route (7310…, maison : 7401 à 7403, sans rien sur le toit) → img/s_<dessin>.webp, détourés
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
print(len(glob.glob(OUT + '/*.webp')), 'images,', sum(os.path.getsize(f) for f in glob.glob(OUT + '/*.webp')) // 1024, 'Ko')
