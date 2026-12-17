# 18/12 : la photo de la terrasse du toit de Dar El Kbira (ComfyUI FLUX.2 klein, 1536×640, graine 7520, sortie mai12/g-toit_00001_.png) → jeux/houma/reel/g-toit.webp
import sys
from PIL import Image
src = sys.argv[1] if len(sys.argv) > 1 else '/tmp/mai12/g-toit_00001_.png'
im = Image.open(src).convert('RGB'); w, h = im.size; k = 1280 / w
im.resize((1280, round(h * k)), Image.LANCZOS).save('jeux/houma/reel/g-toit.webp', quality=80)
