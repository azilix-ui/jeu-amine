"""Ma Houma (04/12, suite) : tous les lieux en vrai (Dar Yasmine, café, souk, plage) et Kairouan.
python3 docs/houma/build_lieux2.py <dossier output/hou2>
  bg_*, dar_*, carte_kairouan : décors → houma/lieux/<nom>.webp 1280×720 ;
  ob_* : objets détourés (fond vert, bleu pour les plantes vertes) → houma/lieux/ ; quelques noms changés pour ne pas écraser ceux du 1er lot ;
  dims.js : complété (HOUMA_LIEUX). Graines 9501 et suivantes."""
import sys, os, glob, json, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from detoure import cut
from PIL import Image
import numpy as np
SRC = sys.argv[1]; R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); OUT = os.path.join(R, 'jeux', 'houma', 'lieux')
BLEU = {'ob_jasmin', 'ob_jasmin_f', 'ob_citronnier', 'ob_citronnier_c', 'ob_etalG', 'ob_palmier'}
NOM = {'ob_fontaine':'ob_fontaineP', 'ob_banquette':'ob_banquette2', 'ob_comptoir':'ob_comptoirC'}
def dernier(n):
    l = sorted(glob.glob(os.path.join(SRC, n + '_0*.png'))); return l[-1] if l else None
def despill(im, bleu):
    a = np.asarray(im).astype(np.int16).copy(); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    if bleu: a[..., 2] = np.minimum(b, np.maximum(r, g) + 12)
    else: a[..., 1] = np.minimum(g, np.maximum(r, b) + 8)
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')
djs = os.path.join(OUT, 'dims.js'); txt = open(djs).read()
dims = json.loads(re.search(r'HOUMA_LIEUX = (\{.*?\});', txt).group(1)); noel = re.search(r'HOUMA_NOEL_DIMS = (\{.*?\});', txt).group(1)
for f in sorted(glob.glob(os.path.join(SRC, '*_0*.png'))):
    n = os.path.basename(f).rsplit('_', 2)[0]
    if n.startswith('ob_'): continue
    im = Image.open(f).convert('RGB'); w, h = im.size; nh = int(w * 720 / 1280)
    im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh)).resize((1280, 720), Image.LANCZOS); im.save(os.path.join(OUT, n + '.webp'), quality=80); print(n)
for n in sorted({os.path.basename(f).rsplit('_', 2)[0] for f in glob.glob(os.path.join(SRC, 'ob_*_0*.png'))}):
    m = NOM.get(n, n); im = despill(cut(dernier(n), 'blue' if n in BLEU else 'green'), n in BLEU)
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
    if im.height > 500: im = im.resize((round(im.width * 500 / im.height), 500), Image.LANCZOS)
    if im.width > 900: im = im.resize((900, round(im.height * 900 / im.width)), Image.LANCZOS)
    im.save(os.path.join(OUT, m + '.webp'), quality=86, method=6); dims[m] = list(im.size); print(m, im.size)
open(djs, 'w').write('// fabriqué par docs/houma/build_lieux.py et build_lieux2.py\nwindow.HOUMA_LIEUX = ' + json.dumps(dims) + ';\nwindow.HOUMA_NOEL_DIMS = ' + noel + ';\n')
