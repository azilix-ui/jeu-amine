# Les Écuries (20/12) : les 3 palefreniers à embaucher et la litière du box (ComfyUI FLUX.2 klein, graines 5101-5103, 5110, préfixe ecu_aide/)
# python3 docs/ecuries/build_images.py <dossier des png>
import sys, os
from PIL import Image
src = sys.argv[1]; out = os.path.join(os.path.dirname(__file__), '../../essil/ecuries/img')
for n in ['rania', 'slim', 'mehdi']:
    im = Image.open(os.path.join(src, n + '_00001_.png')).convert('RGB'); w, h = im.size
    im.crop((0, 0, w, int(h * .82))).resize((448, int(448 * h * .82 / w))).save(os.path.join(out, 'a-' + n + '.webp'), quality=82)
im = Image.open(os.path.join(src, 'litiere_00001_.png')).convert('RGB'); im.resize((1024, 700)).save(os.path.join(out, 'box-litiere.webp'), quality=80)
print('ok')
