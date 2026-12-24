"""Karhba 2 : les 15 décors de la Coupe des Aventuriers, photos ComfyUI sur mesure (24/12, docs/karhba2/decors_coupe.js). python3 docs/karhba2/decors_coupe.py <dossier karhba5>
Deux essais par monde (graines 9100… et 9200…) : on garde celui de CHOIX. L'horizon de chaque photo est dans HZ (rendu.js)."""
import os, random, sys, numpy as np; from PIL import Image, ImageDraw
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
CHOIX = dict(bizerte=1, beja=1, ichkeul=2, zaghouan=2, testour=2, kerkennah=1, kelibia=2, tabarka=1, sbeitla=2, kef=1, ksarghilane=1, selja=1, ongjmel=2, chenini=2, etoiles=1)
for n, k in CHOIX.items(): Image.open(os.path.join(sys.argv[1], f'f_{n}_{k:05d}_.png')).convert('RGB').save(os.path.join(R, 'jeux', 'karhba2', 'img', f'f_{n}.webp'), quality=85, method=6)
# les touffes de coquelicots de Béja : l'herbe photo du jeu, verdie, avec des fleurs dessinées
random.seed(7); im = Image.open(os.path.join(R, 'jeux', 'karhba2', 'img', 's_touffe.webp')).convert('RGBA'); w, h = im.size; a = np.asarray(im).astype(np.float32); g = a[..., :3].mean(-1); a[..., 0] = g * .72; a[..., 1] = g * .95; a[..., 2] = g * .42; im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((w * 4, h * 4), Image.LANCZOS); d = ImageDraw.Draw(im)
for _ in range(15):
    x = random.uniform(.14, .86) * w * 4; y = (random.uniform(.06, .5) + abs(x / w / 4 - .5) * .35) * h * 4; r = random.uniform(.035, .055) * w * 4; d.line((x, y, w * 2 + (x - w * 2) * .45, h * 3.6), fill=(70, 96, 40, 255), width=4)
    for c, k in (((150, 14, 10), 1.12), ((214, 32, 20), 1), ((236, 64, 38), .62)):
        for q in (-.32, .32): d.ellipse((x + q * r - r * k * .85, y - r * k * .85, x + q * r + r * k * .85, y + r * k * .85), fill=c + (255,))
    d.ellipse((x - r * .26, y - r * .22, x + r * .26, y + r * .22), fill=(38, 16, 24, 255))
im.resize((w, h), Image.LANCZOS).save(os.path.join(R, 'jeux', 'karhba2', 'img', 's_coquelicot.webp'), quality=88, exact=True)
