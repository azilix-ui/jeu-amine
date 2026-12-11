"""Ma Houma (11/12) : le 3e village, Sousse · Port El Kantaoui (demande du papa).
python3 docs/houma/build_sousse.py <dossier output/sk>
  ComfyUI FLUX.2 klein, préfixe sk/, graines 7401-7421 (7451-7453 : glacier, chameau, petit train refaits).
  bg_sk*, carte_sousse : décors 1280×720 → jeux/houma/lieux/ ; o-terrasse, v-jardin : dehors des maisons → jeux/houma/reel/ (1280×528) ;
  ob_* : objets détourés (fond vert ; bleu pour ob_glaces et ob_poteries) → jeux/houma/lieux/ + dims.js."""
import sys, os, glob, json, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from detoure import cut
from PIL import Image
import numpy as np
SRC = sys.argv[1]; R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); OUT = os.path.join(R, 'jeux', 'houma', 'lieux')
BLEU = {'ob_glaces', 'ob_poteries'}
def dernier(n):
    l = sorted(glob.glob(os.path.join(SRC, n + '_0*.png'))); return l[-1] if l else None
def despill(im, bleu):
    a = np.asarray(im).astype(np.int16).copy(); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    if bleu: a[..., 2] = np.minimum(b, np.maximum(r, g) + 12)
    else: a[..., 1] = np.minimum(g, np.maximum(r, b) + 8)
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')
def recadre(im, W, H):
    w, h = im.size
    if w / h > W / H: nw = int(h * W / H); im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    else: nh = int(w * H / W); im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
    return im.resize((W, H), Image.LANCZOS)
djs = os.path.join(OUT, 'dims.js'); txt = open(djs).read()
dims = json.loads(re.search(r'HOUMA_LIEUX = (\{.*?\});', txt).group(1)); noel = re.search(r'HOUMA_NOEL_DIMS = (\{.*?\});', txt).group(1)
noms = sorted({os.path.basename(f).rsplit('_', 2)[0] for f in glob.glob(os.path.join(SRC, '*_0*.png'))})
for n in noms:
    f = dernier(n)
    if n.startswith('ob_'):
        im = despill(cut(f, 'blue' if n in BLEU else 'green'), n in BLEU)
        im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
        if im.height > 500: im = im.resize((round(im.width * 500 / im.height), 500), Image.LANCZOS)
        if im.width > 900: im = im.resize((900, round(im.height * 900 / im.width)), Image.LANCZOS)
        im.save(os.path.join(OUT, n + '.webp'), quality=86, method=6); dims[n] = list(im.size); print(n, im.size)
    elif n in ('o-terrasse', 'v-jardin'):
        recadre(Image.open(f).convert('RGB'), 1280, 528).save(os.path.join(R, 'jeux', 'houma', 'reel', n + '.webp'), quality=80); print(n)
    else:
        recadre(Image.open(f).convert('RGB'), 1280, 720).save(os.path.join(OUT, n + '.webp'), quality=80); print(n)
open(djs, 'w').write('// fabriqué par docs/houma/build_lieux.py, build_lieux2.py et build_sousse.py\nwindow.HOUMA_LIEUX = ' + json.dumps(dims) + ';\nwindow.HOUMA_NOEL_DIMS = ' + noel + ';\n')
