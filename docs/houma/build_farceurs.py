"""Ma Houma (04/12) : « les farceurs du quartier », animaux qui traversent l'écran pendant la navigation.
python3 docs/houma/build_farceurs.py <dossier output>   (il contient hou3/ et hou3a/)
  hou3/s_<nom>_00001_.png : image fixe FLUX.2 klein, fond vert, de profil vers la droite (graines 9601-9607) ;
  hou3a/anim_<nom>_000NN_.png : 33 images Wan 2.2 (__anim, graines 9631-9636) → bande de 12 cases (bande_comfy.py) ;
  louage : image fixe détourée (le code la fait rouler) ; bg_kmakroud : le nouveau fond de la pâtisserie de Kairouan.
→ jeux/houma/farceurs/<nom>-anim.webp, louage.webp, dims.js (HOUMA_FARCEURS = { nom: [largeur d'une case, hauteur] })."""
import sys, os, subprocess, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from detoure import cut
from PIL import Image
SRC = sys.argv[1]; R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); OUT = os.path.join(R, 'jeux', 'houma', 'farceurs')
NOMS = ['chameau', 'chevre', 'chat', 'mouette', 'ane', 'poussins']
env = dict(os.environ, SORTIE=OUT)
subprocess.run([sys.executable, os.path.join(R, 'docs', 'jasmin2-corps', 'bande_comfy.py'), os.path.join(SRC, 'hou3a')] + [n + ':220' for n in NOMS], env=env, check=True)
dims = {}
for n in NOMS:
    im = Image.open(os.path.join(OUT, n + '-anim.webp')); dims[n] = [im.width // 12, im.height]
im = cut(os.path.join(SRC, 'hou3', 's_louage_00001_.png'), 'green'); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox())
im.thumbnail((640, 400)); im.save(os.path.join(OUT, 'louage.webp'), quality=86, method=6); dims['louage'] = list(im.size)
open(os.path.join(OUT, 'dims.js'), 'w').write('// fabriqué par docs/houma/build_farceurs.py\nwindow.HOUMA_FARCEURS = ' + json.dumps(dims) + ';\n'); print(dims)
f = os.path.join(SRC, 'hou3', 'bg_kmakroud_00001_.png')
if os.path.exists(f):
    b = Image.open(f).convert('RGB'); w, h = b.size; nh = int(w * 720 / 1280)
    b.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh)).resize((1280, 720), Image.LANCZOS).save(os.path.join(R, 'jeux', 'houma', 'lieux', 'bg_kmakroud.webp'), quality=80); print('bg_kmakroud')
