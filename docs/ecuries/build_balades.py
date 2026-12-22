"""Les Écuries (22/12) : les panoramas des balades libres (ComfyUI FLUX.2 klein 1856 × 640, graines 9981-9985 : forêt, montagne, désert, oasis, fleurs)
et le camion pour transporter les chevaux (graine 9990, fond vert). La plage reprend le panorama de Khayl.
python3 docs/ecuries/build_balades.py <dossier ecu_pano> → essil/ecuries/img/pano_*.webp, van.webp"""
import sys, os
import numpy as np
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(H, '..', '..', 'essil', 'ecuries', 'img'); SRC = sys.argv[1]
sys.path.insert(0, os.path.join(H, '..', 'houma')); from detoure import cut
def boucle(im, f=.12):   # le bord droit rejoint le bord gauche (même méthode que docs/khayl/build_decors.py)
    a = np.asarray(im.convert('RGB')).astype(np.float32); h, w, _ = a.shape; n = int(w * f); t = np.linspace(0, 1, n)[None, :, None]
    return Image.fromarray(np.concatenate([a[:, n:w - n], a[:, w - n:] * (1 - t) + a[:, :n] * t], 1).astype(np.uint8))
for n in ['foret', 'montagne', 'desert', 'oasis', 'fleurs']:
    boucle(Image.open(os.path.join(SRC, f'pano_{n}_00001_.png'))).resize((1568, 640), Image.LANCZOS).save(os.path.join(OUT, f'pano_{n}.webp'), quality=80, method=6)
im = cut(os.path.join(SRC, 'van_00001_.png'), 'green'); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 30 else 0).getbbox()); im.thumbnail((700, 700)); im.save(os.path.join(OUT, 'van.webp'), quality=82)
print('ok')
