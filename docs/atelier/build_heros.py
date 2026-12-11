"""Atelier du Jasmin (11/12) : « Nos héros », personnages inventés pour Amine (préfixe « h- »).
Demande du papa : Mario et Huggy Wuggy (personnages protégés : refusés) → deux personnages à nous :
le petit héros des nuages (chéchia, cape, babouches, au-dessus de Sidi Bou Saïd) et Doudou, le gros monstre en peluche à pois (une dent, petites cornes).
python3 docs/atelier/build_heros.py <dossier des png ComfyUI (output/heros)>
  - trait : __t2i("Children's coloring book page: …", graines 7301-7308 ; le héros : 2e prompt « Black and white … no red », 7311-7313, gardé 7312 ('t2_heros'))
    → dessins retenus : t2_heros_00002, t_monstre_00002, t_amis_00002, t_cache_00002 (copiés dans input/heros_t_<id>.png) ;
  - modèle : __edit(['heros_t_<id>.png'], "The exact same drawing … colored …", 7321-7324, 'heros/col_<id>').
Même seuillage (150) et même effacement des cadres que build_noel.py."""
import sys, os, glob
SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'jeux', 'atelier')
import numpy as np
from PIL import Image
def dernier(m):
    l = sorted(glob.glob(os.path.join(SRC, m))); return l[-1] if l else None
def cadre(noir, lignes=True):
    h, w = noir.shape; m = np.zeros_like(noir)
    for y in [] if not lignes else list(range(int(h * .25))) + list(range(int(h * .75), h)):
        if noir[y].mean() > .55: m[max(0, y - 3):y + 4] = True
    for x in list(range(int(w * .25))) + list(range(int(w * .75), w)):
        if noir[:, x].mean() > .55: m[:, max(0, x - 3):x + 4] = True
    return m
TRAIT = {'heros':'t2_heros_00002_.png', 'monstre':'t_monstre_00002_.png', 'amis':'t_amis_00002_.png', 'cache':'t_cache_00002_.png'}
for k, f in TRAIT.items():
    t = os.path.join(SRC, f); c = dernier(f'col_{k}_*.png')
    g = np.asarray(Image.open(t).convert('L').resize((1024, 768), Image.LANCZOS)); noir = g < 150; m = cadre(noir, k != 'amis');   # « amis » : la rambarde passe pour un cadre, on ne retire que les bords verticaux
    noir[m] = False
    Image.fromarray(np.where(noir, 0, 255).astype(np.uint8)).convert('RGB').save(os.path.join(OUT, f'h-{k}.webp'), quality=90)
    if c:
        im = np.asarray(Image.open(c).convert('RGB').resize((1024, 768), Image.LANCZOS)).copy(); im[m] = 255
        Image.fromarray(im).resize((800, 600), Image.LANCZOS).save(os.path.join(OUT, f'm-h-{k}.webp'), quality=86)
    print(k, 'modèle' if c else 'SANS modèle')
