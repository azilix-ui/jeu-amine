"""Karhba 2 : les décors de la Coupe des Aventuriers (15 mondes, 24/12). python3 docs/karhba2/decors_coupe.py
Ce sont des photos ComfyUI déjà faites pour les autres jeux du site (le Jasmin 3, Stage 2, Yajour, les Écuries, les Abbassides), recadrées en 1536 x 448.
(source, haut du cadre en part de la hauteur). L'horizon (HZ de rendu.js) se lit sur le résultat."""
import os, random, cv2, numpy as np; from PIL import Image, ImageDraw
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); J = 'jeux/jasmin3/m%d/fond.webp'; S = 'jeux/stage2/m%d/fond.webp'
D = { 'bizerte':(J % 22, .16), 'beja':('essil/ecuries/img/pano_fleurs.webp', .02), 'ichkeul':(S % 19, .02), 'zaghouan':(J % 15, .14), 'testour':(J % 23, .12), 'kerkennah':(J % 20, .0),
  'kelibia':(S % 20, .1), 'tabarka':('jeux/yajour/img/pano-tabarka.webp', .1), 'sbeitla':(J % 25, .08), 'kef':(J % 27, .1), 'ksarghilane':('essil/ecuries/img/pano_oasis.webp', .06), 'selja':(S % 16, .0),
  'ongjmel':('essil/abbassides/img/desert.webp', .0), 'chenini':(S % 7, .0), 'etoiles':('jeux/yajour/img/pano-sahara.webp', .1) }
for n, (f, h) in D.items():
    im = Image.open(os.path.join(R, f)).convert('RGB')
    if n == 'testour':   # la tour est celle de la grande mosquée : la croix inventée par l'image devient un jamour (trois boules dorées)
        a = np.asarray(im).copy(); m = np.zeros(a.shape[:2], np.uint8); m[106:134, 775:801] = 255; im = Image.fromarray(cv2.inpaint(a, m, 5, cv2.INPAINT_TELEA)); d = ImageDraw.Draw(im); d.line((787, 118, 787, 136), fill='#a8783c', width=1); [d.ellipse((787 - r, y - r, 787 + r, y + r), fill='#c8964a') for y, r in ((131, 3), (125, 2), (120, 1))]
    ha = round(im.width * 448 / 1536); y = min(round(im.height * h), im.height - ha); im = im.crop((0, y, im.width, y + ha)).resize((1536, 448), Image.LANCZOS)
    if n == 'etoiles':   # la finale se court la nuit : la même photo, assombrie et bleuie
        r, g, b = im.split(); im = Image.merge('RGB', (r.point(lambda v: int(v * .30)), g.point(lambda v: int(v * .34 + 4)), b.point(lambda v: int(v * .62 + 26))))
    im.save(os.path.join(R, 'jeux', 'karhba2', 'img', f'f_{n}.webp'), quality=85, method=6)
# les touffes de coquelicots de Béja : l'herbe photo du jeu, verdie, avec des fleurs dessinées
random.seed(7); im = Image.open(os.path.join(R, 'jeux', 'karhba2', 'img', 's_touffe.webp')).convert('RGBA'); w, h = im.size; a = np.asarray(im).astype(np.float32); g = a[..., :3].mean(-1); a[..., 0] = g * .72; a[..., 1] = g * .95; a[..., 2] = g * .42; im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((w * 4, h * 4), Image.LANCZOS); d = ImageDraw.Draw(im)
for _ in range(15):
    x = random.uniform(.14, .86) * w * 4; y = (random.uniform(.06, .5) + abs(x / w / 4 - .5) * .35) * h * 4; r = random.uniform(.035, .055) * w * 4; d.line((x, y, w * 2 + (x - w * 2) * .45, h * 3.6), fill=(70, 96, 40, 255), width=4)
    for c, k in (((150, 14, 10), 1.12), ((214, 32, 20), 1), ((236, 64, 38), .62)):
        for q in (-.32, .32): d.ellipse((x + q * r - r * k * .85, y - r * k * .85, x + q * r + r * k * .85, y + r * k * .85), fill=c + (255,))
    d.ellipse((x - r * .26, y - r * .22, x + r * .26, y + r * .22), fill=(38, 16, 24, 255))
im.resize((w, h), Image.LANCZOS).save(os.path.join(R, 'jeux', 'karhba2', 'img', 's_coquelicot.webp'), quality=88, exact=True)
