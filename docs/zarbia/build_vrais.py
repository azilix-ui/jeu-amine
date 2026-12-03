"""Zarbia (03/12) : les « tapis en vrai » (motifs 12 à 19), photos ComfyUI vues de dessus (__t2i, 'zarb/r_<nom>').
python3 docs/zarbia/build_vrais.py <dossier output/zarb>
Carré central, 352 px. Dans le jeu, la photo est recopiée en miroir 2 × 2 (raccord sans couture) et garde ses vraies couleurs."""
import sys, os, glob
from PIL import Image
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'jeux', 'zarbia', 'img')
ORDRE = ['kairouan', 'mergoum', 'berbere', 'alloucha', 'bleu', 'jasmin', 'nuit', 'gafsa']
for i, k in enumerate(ORDRE):
    f = sorted(glob.glob(os.path.join(SRC, f'r_{k}_*.png')))[-1]; im = Image.open(f).convert('RGB'); s = min(im.size)
    im = im.crop(((im.width - s) // 2, (im.height - s) // 2, (im.width + s) // 2, (im.height + s) // 2)).resize((352, 352), Image.LANCZOS)
    im.save(os.path.join(OUT, f'zarbia{12 + i}.webp'), quality=84, method=6); print(12 + i, k)
