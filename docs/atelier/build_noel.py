"""Atelier du Jasmin (03/12) : les dessins de Noël (préfixe « n- »), à partir des images ComfyUI (FLUX.2 klein).
python3 docs/atelier/build_noel.py <dossier des png ComfyUI (output/noelc)>
  - trait : __t2i("Children's coloring book page: <sujet>, clean thick black outlines on a pure white background, no shading …", 'noelc/t_<id>', 1024, 768) ;
  - modèle : __edit(['noel_t_<id>.png'], 'The exact same drawing with exactly the same black outlines, now colored like a finished children's coloring book page …', 8101…, 'noelc/col_<id>')
    (bonhomme : 2e essai 'col2_bonhomme', graine 8201, le 1er était marron) ;
  - le traîneau n'est pas gardé (deux grands ronds vides dans le ciel) ; « sidi-neige » devient « n-village ».
Même seuillage (150) et même effacement des cadres que build_images.py."""
import sys, os, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'jeux', 'atelier')
import numpy as np
from PIL import Image
def dernier(m):
    l = sorted(glob.glob(os.path.join(SRC, m))); return l[-1] if l else None
def cadre(noir):
    h, w = noir.shape; m = np.zeros_like(noir)
    for y in list(range(int(h * .25))) + list(range(int(h * .75), h)):
        if noir[y].mean() > .55: m[max(0, y - 3):y + 4] = True
    for x in list(range(int(w * .25))) + list(range(int(w * .75), w)):
        if noir[:, x].mean() > .55: m[:, max(0, x - 3):x + 4] = True
    return m
NOEL = {'sapin':'sapin', 'bonhomme':'bonhomme', 'enfants':'enfants', 'cadeaux':'cadeaux', 'pere-noel':'pere-noel', 'renne':'renne', 'pain-epices':'pain-epices',
        'maison':'maison', 'ours':'ours', 'couronne':'couronne', 'chaussettes':'chaussettes', 'sidi-neige':'village'}
for src, k in NOEL.items():
    t = dernier(f't_{src}_*.png'); c = dernier(f'col2_{src}_*.png') or dernier(f'col_{src}_*.png')
    if not t: print('manque', src); continue
    g = np.asarray(Image.open(t).convert('L').resize((1024, 768), Image.LANCZOS)); noir = g < 150; m = cadre(noir); noir[m] = False
    Image.fromarray(np.where(noir, 0, 255).astype(np.uint8)).convert('RGB').save(os.path.join(OUT, f'n-{k}.webp'), quality=90)
    if c:
        im = np.asarray(Image.open(c).convert('RGB').resize((1024, 768), Image.LANCZOS)).copy(); im[m] = 255
        Image.fromarray(im).resize((800, 600), Image.LANCZOS).save(os.path.join(OUT, f'm-n-{k}.webp'), quality=86)
    print(k, 'modèle' if c else 'SANS modèle')
