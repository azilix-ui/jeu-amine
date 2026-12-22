"""Karhba (22/12) : les décors en pixel art (ComfyUI FLUX.2 klein, graines 7101 corniche, 7102 sahara, 7103 djerba, 7104 l'affiche du menu ; préfixe karhba/).
python3 docs/karhba/build_images.py <dossier karhba> → jeux/karhba/img/fond_<circuit>.webp (652 × 180, le ciel et le paysage du fond) et menu.webp"""
import sys, os
from PIL import Image
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'jeux', 'karhba', 'img')
for n in ['corniche', 'sahara', 'djerba']:
    Image.open(os.path.join(SRC, f'fond_{n}_00001_.png')).convert('RGB').resize((652, 180), Image.LANCZOS).save(os.path.join(OUT, f'fond_{n}.webp'), quality=88, method=6)
Image.open(os.path.join(SRC, 'menu_00001_.png')).convert('RGB').resize((1216, 832), Image.LANCZOS).save(os.path.join(OUT, 'menu.webp'), quality=82, method=6)
print('ok')
