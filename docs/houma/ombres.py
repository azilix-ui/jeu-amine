"""Ma Houma (04/12) : retire la bande d'ombre restée sous quelques objets détourés (banquette, réchaud).
Une tache à part (non reliée à l'objet), plate et large, dans le bas de l'image = l'ombre : elle devient transparente, puis on recadre.
python3 docs/houma/ombres.py jeux/houma/lieux/ob_feu.webp jeux/houma/lieux/ob_banquette2.webp:vert
Avec « :vert » (ombre collée aux pieds) : dans le quart du bas, les pixels sombres plutôt verts ou gris (pas le bois brun) deviennent transparents."""
import sys, re, os
import numpy as np
from PIL import Image
from scipy import ndimage
for arg in sys.argv[1:]:
    p, _, mode = arg.partition(':')
    a = np.asarray(Image.open(p).convert('RGBA')).copy(); h, w = a.shape[:2]
    if mode == 'vert':
        q = a.astype(np.int16); m = (q[..., :3].max(2) < 110) & (q[..., 1] >= q[..., 0] - 4); m[:int(h * .75)] = False; a[..., 3][m] = 0
    lab, n = ndimage.label(a[..., 3] > 24)
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        hh, ww = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        if sl[0].start > h * .6 and hh < h * .12 and ww > w * .2: a[..., 3][lab == i] = 0; print(p, 'ombre', ww, hh)
    im = Image.fromarray(a, 'RGBA'); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
    im.save(p, quality=86, method=6); print(p, im.size)
    d = os.path.join(os.path.dirname(p), 'dims.js'); t = open(d).read(); k = os.path.basename(p)[:-5]
    t = re.sub(r'"%s": \[\d+, \d+\]' % k, '"%s": [%d, %d]' % (k, im.width, im.height), t); open(d, 'w').write(t)
