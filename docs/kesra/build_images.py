"""Images de Kesra (les fractions d'Essil) : ComfyUI FLUX.2 klein, préfixe kesra/, graines 7501-7502 (__edit avec toile_169 + houma_essil) et 7510-7515 (__t2i 1344x768).
Usage : python3 build_images.py <dossier des png> → essil/kesra/img/*.webp"""
import sys, glob, os
from PIL import Image
OUT = os.path.join(os.path.dirname(__file__), '../../essil/kesra/img'); os.makedirs(OUT, exist_ok=True)
for f in sorted(glob.glob(os.path.join(sys.argv[1], '*_00001_.png'))):
    n = os.path.basename(f).split('_')[0]; im = Image.open(f).convert('RGB'); im.thumbnail((1280, 1280), Image.LANCZOS)
    im.save(os.path.join(OUT, n + '.webp'), quality=80, method=6); print(n, im.size)
