"""Les Écuries (22/12) : les poulains (pou_<id> : 1 an, jeu_<id> : 3 ans) et les 9 chevaux de grand prix (ch_<id>), ComfyUI FLUX.2 klein,
graines 9901-9933 (refaits : 9961 jeu_pf_frison, 9962 pou_pf_arabe, 9963 pou_pf_pre), même méthode que docs/khayl/build_images.py.
python3 docs/ecuries/build_elevage.py <dossier ecu_pou> [<dossier des images refaites>…] → essil/ecuries/img/h-*.webp + essil/ecuries/ancres2.js (ANCRES_2)."""
import sys, os, glob, json, re
import numpy as np
from PIL import Image
from scipy import ndimage as nd
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, '..', '..')
sys.path.insert(0, os.path.join(H, '..', 'houma')); from detoure import cut
src = open(os.path.join(H, 'build_photos.py')).read()
exec(src[src.index('def reperes'):src.index('ancres = {}')])
OUT = os.path.join(R, 'essil', 'ecuries', 'img'); fichiers = {}
for d in sys.argv[1:]:
    for f in glob.glob(os.path.join(d, '*_00001_.png')): fichiers[os.path.basename(f)[:-11]] = f
ancres = {}
for nom, f in sorted(fichiers.items()):
    id = nom[3:] if nom.startswith('ch_') else nom
    im = cut(f); al = np.array(im.getchannel('A')) > 90
    px = np.array(im).astype(np.int16); px[..., 1] = np.minimum(px[..., 1], np.maximum(px[..., 0], px[..., 2]) + 4); im = Image.fromarray(px.astype(np.uint8), 'RGBA')
    lab, n = nd.label(al)
    if n > 1:
        t = nd.sum(al, lab, range(1, n + 1)); garde = lab == (t.argmax() + 1); a = np.array(im.getchannel('A')); a[~nd.binary_dilation(garde, iterations=3)] = 0; im.putalpha(Image.fromarray(a)); al = garde
    box = Image.fromarray((al * 255).astype('uint8')).getbbox(); m = 6
    box = (max(0, box[0] - m), max(0, box[1] - m), min(im.width, box[2] + m), min(im.height, box[3] + m)); im = im.crop(box); al = al[box[1]:box[3], box[0]:box[2]]
    k = 640 / im.height; im = im.resize((round(im.width * k), 640), Image.LANCZOS); im.save(os.path.join(OUT, f'h-{id}.webp'), 'WEBP', quality=80, method=6)
    ancres[id] = { 'w':im.width, 'h':im.height, 'a':reperes(al) }
open(os.path.join(R, 'essil', 'ecuries', 'ancres2.js'), 'w').write('// fabriqué par docs/ecuries/build_elevage.py : repères de pansage des poulains et des chevaux de grand prix (22/12)\nexport const ANCRES_2 = ' + json.dumps(ancres) + ';\n')
print(len(ancres), 'chevaux')
