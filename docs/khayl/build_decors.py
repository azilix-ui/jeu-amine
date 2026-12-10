"""10/12 : les décors ComfyUI de Khayl (panoramas autour des concours, herbe, sable) et de Hnach à Noël.
Usage : python3 docs/khayl/build_decors.py <dossier des sorties ComfyUI dézippées (hnach/, khayl3/)>
Rend les textures raccordables (fondu avec la copie décalée d'une demi-image) et les panoramas bouclables (fondu des bords)."""
import sys, os
import numpy as np
from PIL import Image
SRC = sys.argv[1]; R = os.path.dirname(os.path.abspath(__file__)) + '/../../'

def raccord(im):  # texture qui se répète sans couture
    a = np.asarray(im.convert('RGB')).astype(np.float32); h, w, _ = a.shape
    b = np.roll(np.roll(a, h // 2, 0), w // 2, 1)
    y = np.abs(np.linspace(-1, 1, h))[:, None]; x = np.abs(np.linspace(-1, 1, w))[None, :]
    m = np.clip((np.maximum(x, y) - .55) / .4, 0, 1)[..., None]   # bords de l'original = centre de la copie
    return Image.fromarray((a * (1 - m) + b * m).astype(np.uint8))

def boucle(im, f=.12):  # panorama dont le bord droit rejoint le bord gauche
    a = np.asarray(im.convert('RGB')).astype(np.float32); h, w, _ = a.shape; n = int(w * f)
    t = np.linspace(0, 1, n)[None, :, None]
    fin = a[:, w - n:] * (1 - t) + a[:, :n] * t
    return Image.fromarray(np.concatenate([a[:, n:w - n], fin], 1).astype(np.uint8))

def sauve(im, dest, taille=None, q=82):
    if taille: im = im.resize(taille, Image.LANCZOS)
    os.makedirs(os.path.dirname(dest), exist_ok=True); im.save(dest, 'WEBP', quality=q, method=6); print(dest, os.path.getsize(dest) // 1024, 'Ko')

K = R + 'essil/khayl/img/'
for n in ['club', 'campagne', 'plage']:
    sauve(boucle(Image.open(f'{SRC}/khayl3/pano_{n}_00001_.png')), K + f'pano_{n}.webp', (1168, 640))
sauve(raccord(Image.open(f'{SRC}/khayl3/t_herbe_00001_.png')), K + 't_herbe.webp', (512, 512))
sauve(raccord(Image.open(f'{SRC}/khayl3/t_sable_00001_.png')), K + 't_sable.webp', (512, 512))
H = R + 'jeux/hnach/img/'
sauve(raccord(Image.open(f'{SRC}/hnach/sol_noel_00001_.png')), H + 'sol_noel.webp', (1024, 1024))
sauve(Image.open(f'{SRC}/hnach/menu_noel_00001_.png').convert('RGB'), H + 'menu_noel.webp', None, 78)
sauve(Image.open(f'{SRC}/hnach/menu_noel_p_00001_.png').convert('RGB'), H + 'menu_noel_p.webp', None, 78)
