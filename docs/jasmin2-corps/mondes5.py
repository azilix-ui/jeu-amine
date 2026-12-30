"""Les 8 mondes d'après le palais (29/12) → jeux/jasmin/monde28..35.webp. python3 -I docs/jasmin2-corps/mondes5.py <dossier output/jas32 de ComfyUI>
FLUX.2 klein, 1568 × 672, graines 12280 + (n − 28) × 10 + k (k = 0 ou 1, voir CHOIX). Consigne : le lieu, puis « Hand-painted storybook illustration, detailed painted background art for a 2D platform game… no people, no text, no cross ».
30/12 : 33 Gabès, 34 Korbous, 35 Chenini (dossier output/jas35, graines 12330 + (n − 33) × 10 + k) ; varan et chacal : graines 12512 et 12521, départ de course 12531 et 12532, Wan 12541 et 12542.
Béliers et sangliers : belier_00001, sanglier_00001 (graines 12411 et 12421), départ du galop, puis Wan 2.2 et docs/jasmin2-corps/bande_comfy.py."""
import sys, os
from PIL import Image
CHOIX = {28: 1, 29: 2, 30: 2, 31: 1, 32: 2, 33: 1, 34: 2, 35: 2}   # l'essai retenu (28 n° 2 avait une croix sur le dôme)
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'jeux', 'jasmin')
for n, k in CHOIX.items():
    if os.path.exists(os.path.join(sys.argv[1], f'm{n}_{k:05d}_.png')): Image.open(os.path.join(sys.argv[1], f'm{n}_{k:05d}_.png')).convert('RGB').save(os.path.join(O, f'monde{n}.webp'), quality=86, method=6)
