"""Hnach : les images ComfyUI -> jeux/hnach/img/
   python3 docs/hnach/build_images.py <dossier contenant hnach/*.png>
   Décors : webp ; objets (b_ bonus, a_ accessoires) : détourés (fond vert ou bleu), recadrés, 256 px."""
import sys, os, glob
from PIL import Image
ICI = os.path.dirname(os.path.abspath(__file__)); RACINE = os.path.dirname(os.path.dirname(ICI))
sys.path.insert(0, os.path.join(RACINE, 'docs', 'houma')); from detoure import cut
exec(open(os.path.join(ICI, 'prompts.py'), encoding='utf-8').read())
src = sys.argv[1]; dst = os.path.join(RACINE, 'jeux', 'hnach', 'img'); os.makedirs(dst, exist_ok=True)
for id_, w, h, p, fond in P:
    l = sorted(glob.glob(os.path.join(src, 'hnach', id_ + '_0*.png')))
    if not l: print('manque', id_); continue
    f = l[-1]
    if fond is None:
        im = Image.open(f).convert('RGB')
        if id_.startswith('sol'):   # raccord sans couture : l'image et ses miroirs, 2 × 2
            im = im.resize((640, 640), Image.LANCZOS); t = Image.new('RGB', (1280, 1280)); t.paste(im, (0, 0)); m = im.transpose(Image.FLIP_LEFT_RIGHT); t.paste(m, (640, 0))
            t.paste(im.transpose(Image.FLIP_TOP_BOTTOM), (0, 640)); t.paste(m.transpose(Image.FLIP_TOP_BOTTOM), (640, 640)); im = t
        im.save(os.path.join(dst, id_ + '.webp'), quality=82)
    else:
        im = cut(f, 'blue' if fond == 'b' else 'green')
        bb = im.getbbox(); im = im.crop(bb); im.thumbnail((256, 256), Image.LANCZOS)
        im.save(os.path.join(dst, id_ + '.webp'), quality=88)
    print('ok', id_)
