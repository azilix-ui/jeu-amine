"""Khayl (04/12) : les images ComfyUI du centre équestre.
python3 docs/khayl/build_images.py <dossier ComfyUI output/khayl>
  ch_<id> : les 55 nouveaux chevaux de profil sur fond vert (graines 9701-9755) → essil/khayl/img/h-<id>.webp + repères de pansage (ancres.js, ANCRES_K),
            même méthode que docs/ecuries/build_photos.py ;
  bg_* et titre : décors 1600 × 900 (bg_carte, bg_ecurie1..5, bg_sellerie, bg_boutique, bg_paddock, bg_carriere, bg_pre4, bg_affiche ; graines 9801-9813) ;
  m_<moniteur> : portraits 512 × 512 (graines 9814-9817) ;
  o_<objet> : objets détourés (fond vert, graines 9818 et suivantes ; refaits : 9861-9866, 9871-9872 pour les cloches et les guêtres)."""
import sys, os, glob, json, re
import numpy as np
from PIL import Image
from scipy import ndimage as nd
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, '..', '..')
sys.path.insert(0, os.path.join(H, '..', 'houma')); from detoure import cut
src = open(os.path.join(H, '..', 'ecuries', 'build_photos.py')).read()
exec(src[src.index('def reperes'):src.index('ancres = {}')])   # les repères de pansage, comme pour les Écuries
SRC = sys.argv[1]; OUT = os.path.join(R, 'essil', 'khayl', 'img')
def dernier(n):
    fs = sorted(glob.glob(os.path.join(SRC, n + '_0*_.png'))); return fs[-1] if fs else None
ancres = {}
for f in sorted(glob.glob(os.path.join(SRC, 'ch_*_00001_.png'))):
    id = re.match(r'ch_(.+)_00001_', os.path.basename(f)).group(1); f = dernier('ch_' + id)
    im = cut(f); al = np.array(im.getchannel('A')) > 90
    px = np.array(im).astype(np.int16); px[..., 1] = np.minimum(px[..., 1], np.maximum(px[..., 0], px[..., 2]) + 4); im = Image.fromarray(px.astype(np.uint8), 'RGBA')
    lab, n = nd.label(al)
    if n > 1:
        t = nd.sum(al, lab, range(1, n + 1)); garde = lab == (t.argmax() + 1); a = np.array(im.getchannel('A')); a[~nd.binary_dilation(garde, iterations=3)] = 0; im.putalpha(Image.fromarray(a)); al = garde
    box = Image.fromarray((al * 255).astype('uint8')).getbbox(); m = 6
    box = (max(0, box[0] - m), max(0, box[1] - m), min(im.width, box[2] + m), min(im.height, box[3] + m)); im = im.crop(box); al = al[box[1]:box[3], box[0]:box[2]]
    k = 640 / im.height; im = im.resize((round(im.width * k), 640), Image.LANCZOS); im.save(os.path.join(OUT, f'h-{id}.webp'), 'WEBP', quality=80, method=6)
    ancres[id] = { 'w':im.width, 'h':im.height, 'a':reperes(al) }
open(os.path.join(R, 'essil', 'khayl', 'ancres.js'), 'w').write('// fabriqué par docs/khayl/build_images.py : repères de pansage des 55 nouveaux chevaux\nexport const ANCRES_K = ' + json.dumps(ancres) + ';\n')
print(len(ancres), 'chevaux')
for f in glob.glob(os.path.join(SRC, 'bg_*_00001_.png')) + glob.glob(os.path.join(SRC, 'titre_00001_.png')):
    n = os.path.basename(f).rsplit('_', 2)[0]; Image.open(dernier(n)).convert('RGB').resize((1600, 914), Image.LANCZOS).save(os.path.join(OUT, n + '.webp'), quality=78, method=6)
for f in glob.glob(os.path.join(SRC, 'm_*_00001_.png')):
    n = os.path.basename(f).rsplit('_', 2)[0]; Image.open(dernier(n)).convert('RGB').resize((512, 512), Image.LANCZOS).save(os.path.join(OUT, n + '.webp'), quality=80)
for f in glob.glob(os.path.join(SRC, 'o_*_00001_.png')):
    n = os.path.basename(f).rsplit('_', 2)[0]; im = cut(dernier(n), 'green'); a = np.array(im).astype(np.int16); a[..., 1] = np.minimum(a[..., 1], np.maximum(a[..., 0], a[..., 2]) + 10); im = Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 30 else 0).getbbox()); im.thumbnail((300, 300)); im.save(os.path.join(OUT, n + '.webp'), quality=84, method=6)
print('ok')
