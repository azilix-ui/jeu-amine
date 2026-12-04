"""Ma Houma (04/12) : l'école en vrai, la boulangerie, le hammam, le port, la fête foraine, et les décorations de Noël du catalogue.
python3 docs/houma/build_lieux.py <dossier output/hou>
  bg_*  : décors (FLUX.2 klein 1344×768) → houma/lieux/bg_*.webp 1280×720 (recadrés au centre) ;
  ob_*  : objets sur fond vert (bleu pour le tableau et le sapin) détourés → houma/lieux/ob_*.webp (500 px de haut au plus) ;
  Noël  : ob_sapin, ob_cadeau, ob_cadeau2 + les décorations des espaces (espaces/img/noel) → maison/<id>.webp (catalogue « 🎄 Noël ») ;
  dims  : houma/lieux/dims.js (HOUMA_LIEUX = tailles des objets, HOUMA_NOEL_DIMS = tailles des décorations).
Graines 9401-9427 (9440 : la barque de profil)."""
import sys, os, glob, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from detoure import cut
from PIL import Image
SRC = sys.argv[1]; R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = os.path.join(R, 'jeux', 'houma', 'lieux'); MAI = os.path.join(R, 'jeux', 'maison')
BLEU = {'ob_tableau', 'ob_sapin'}
def dernier(n):
    l = sorted(glob.glob(os.path.join(SRC, n + '_0*.png'))); return l[-1] if l else None
import numpy as np
def despill(im, bleu):   # retire le reflet du fond (vert ou bleu) sur les objets clairs : la couleur du fond ne dépasse plus les deux autres
    a = np.asarray(im).astype(np.int16).copy(); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    if bleu: a[..., 2] = np.minimum(b, np.maximum(r, g) + 12)
    else: a[..., 1] = np.minimum(g, np.maximum(r, b) + 8)
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')
dims, noel = {}, {}
for f in sorted(glob.glob(os.path.join(SRC, 'bg_*_0*.png'))):
    n = os.path.basename(f).rsplit('_', 2)[0]; im = Image.open(f).convert('RGB'); w, h = im.size; nh = int(w * 720 / 1280)
    im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh)).resize((1280, 720), Image.LANCZOS); im.save(os.path.join(OUT, n + '.webp'), quality=82); print(n)
noms = sorted({os.path.basename(f).rsplit('_', 2)[0] for f in glob.glob(os.path.join(SRC, 'ob_*_0*.png'))})
for n in noms:
    src = dernier(n); m = n
    if n == 'ob_barque' and dernier('ob_barque2'): src = dernier('ob_barque2')
    if n == 'ob_barque2': continue
    im = despill(cut(src, 'blue' if n in BLEU else 'green'), n in BLEU); bb = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox(); im = im.crop(bb)
    if im.height > 500: im = im.resize((round(im.width * 500 / im.height), 500), Image.LANCZOS)
    im.save(os.path.join(OUT, m + '.webp'), quality=86, method=6); dims[m] = list(im.size); print(m, im.size)
for src, dst in [('ob_sapin', 'sapin_noel'), ('ob_cadeau', 'cadeau_r'), ('ob_cadeau2', 'cadeau_b')]:
    im = Image.open(os.path.join(OUT, src + '.webp')); im.save(os.path.join(MAI, dst + '.webp'), quality=86); noel[dst] = list(im.size)
for src, dst in [('bonhomme', 'bonhomme_neige'), ('couronne', 'couronne_noel'), ('guirlande', 'guirlande_noel')]:
    im = Image.open(os.path.join(R, 'espaces', 'img', 'noel', src + '.webp')); im.save(os.path.join(MAI, dst + '.webp'), quality=86); noel[dst] = list(im.size)
open(os.path.join(OUT, 'dims.js'), 'w').write('// fabriqué par docs/houma/build_lieux.py\nwindow.HOUMA_LIEUX = ' + json.dumps(dims) + ';\nwindow.HOUMA_NOEL_DIMS = ' + json.dumps(noel) + ';\n')
