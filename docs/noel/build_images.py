"""Noël 2026 (03/12) : les décorations des espaces d'Essil, Salma et Amine, détourées des photos ComfyUI (FLUX.2 klein, __fpb).
python3 docs/noel/build_images.py <dossier output/noel>
Fond vert sauf le sapin, la couronne et la guirlande (vertes : fond bleu). Le renne et les cadeaux (papier vert parti avec le fond) ne sont pas gardés."""
import sys, os, glob
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'houma'))
from detoure import cut
SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'espaces', 'img', 'noel')
os.makedirs(OUT, exist_ok=True)
L = {'sapin':('blue', 520), 'couronne':('blue', 360), 'guirlande':('blue', 1400), 'etoile':('green', 220), 'bonhomme':('green', 360),
     'orn_essil':('green', 260), 'orn_salma':('green', 260), 'orn_amine':('green', 260)}
for k, (fond, larg) in L.items():
    f = sorted(glob.glob(os.path.join(SRC, k + '_*.png')))
    if not f: print('manque', k); continue
    im = cut(f[-1], fond); bb = im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox(); im = im.crop(bb)
    h = round(im.height * larg / im.width); im = im.resize((larg, h), 1)
    im.save(os.path.join(OUT, k.replace('_', '-') + '.webp'), quality=88, method=6); print(k, im.size)
