"""Bibane : les images ComfyUI -> jeux/bibane/img/
   python3 docs/bibane/build_images.py <dossier contenant bibane/*.png>
   Portes (porte_<couleur>, fond vert ; la verte sur fond bleu : porte_vertB) : détourées, recadrées, 360 px de haut.
   Fonds des mondes et menu : webp 1600 px."""
import sys, os, glob
from PIL import Image
ICI = os.path.dirname(os.path.abspath(__file__)); RACINE = os.path.dirname(os.path.dirname(ICI))
sys.path.insert(0, os.path.join(RACINE, 'docs', 'houma')); from detoure import cut
src = os.path.join(sys.argv[1], 'bibane'); dst = os.path.join(RACINE, 'jeux', 'bibane', 'img'); os.makedirs(dst, exist_ok=True)
def dernier(n):
    l = sorted(glob.glob(os.path.join(src, n + '_0*.png'))); return l[-1] if l else None
for c in ['rouge', 'bleu', 'jaune', 'vert', 'violet', 'turquoise']:
    f = dernier('porte_vertB') if c == 'vert' else dernier('porte_' + c)
    if not f: print('manque', c); continue
    im = cut(f, 'blue' if c == 'vert' else 'green'); im = im.crop(im.getbbox())
    im = im.resize((round(im.width * 360 / im.height), 360), Image.LANCZOS); im.save(os.path.join(dst, 'porte_' + c + '.webp'), quality=88); print('ok porte', c, im.size)
for n in ['fond_sidi', 'fond_medina', 'fond_djerba', 'menu', 'menu_p']:
    f = dernier(n)
    if not f: print('manque', n); continue
    im = Image.open(f).convert('RGB'); im.thumbnail((1600, 1600), Image.LANCZOS); im.save(os.path.join(dst, n + '.webp'), quality=80); print('ok', n)
