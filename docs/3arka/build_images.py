"""Images de 3arka (ComfyUI, FLUX.2 klein 4B, nuit du 28 au 29/11) : python3 docs/3arka/build_images.py <dossier contenant arka/>
- base_<id> : chaque combattant en pied (héros = portraits 3D de la famille, méchants inventés), fond vert ;
- p_<id>_<pose> : la même personne dans 10 poses (__edit avec base_<id> en référence, graines 7500+), tournée vers la droite ;
- arene_<lieu> : les 10 arènes (1536×704) ; logo_00003 : le titre 3ARKA.
→ jeux/3arka/img/<id>-<pose>.webp (440 px de haut), <id>-face.webp (portrait carré 256), arene-<lieu>.webp (1600), logo.webp.
CHOIX : quand une pose a été refaite, le numéro de la version gardée (sinon la plus récente)."""
import sys, os, glob
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'houma'))
from detoure import cut
from PIL import Image
src = os.path.join(sys.argv[1], 'arka'); out = os.path.join(os.path.dirname(__file__), '..', '..', 'jeux', '3arka', 'img')
os.makedirs(out, exist_ok=True)
IDS = ['anis', 'imen', 'essil', 'salma', 'amine', 'voleur', 'masques', 'pirate', 'centurion', 'golem', 'scorpions', 'sables', 'ombre', 'crabe', 'fer']
POSES = ['garde', 'poing', 'pied', 'lance', 'touche', 'ko', 'victoire', 'saut', 'bloc', 'bas']
ARENES = ['sidibou', 'medina', 'goulette', 'carthage', 'eljem', 'tozeur', 'douz', 'matmata', 'djerba', 'ksar']
CHOIX = {'masques_ko': 2, 'pirate_ko': 2}   # 1re version : deux Masques / le pirate resté debout
FOND = {}           # ex. {'scorpions': 'blue'} si un costume vert part avec le fond
def fichier(n):
    if n in CHOIX: return os.path.join(src, 'p_%s_%05d_.png' % (n, CHOIX[n]))
    l = sorted(glob.glob(os.path.join(src, glob.escape('p_' + n) + '_0*_.png'))); return l[-1] if l else None
def rogne(im, m=4):
    bb = im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox(); return im.crop((max(0, bb[0]-m), max(0, bb[1]-m), min(im.width, bb[2]+m), min(im.height, bb[3]+m)))
for i in IDS:
    for p in POSES:
        f = fichier('%s_%s' % (i, p))
        if not f: print('manque', i, p); continue
        im = rogne(cut(f, FOND.get(i, 'green')))
        if p == 'ko' and im.height > im.width * 1.1: im = im.rotate(90, expand=True)   # couché mais vu de dessus (debout sur l'image) : on le tourne, tête à gauche
        if p == 'ko': w = 560; im = im.resize((w, max(1, round(im.height * w / im.width))), Image.LANCZOS)
        else: h = 440; im = im.resize((max(1, round(im.width * h / im.height)), h), Image.LANCZOS)
        im.save(os.path.join(out, '%s-%s.webp' % (i, p)), quality=84)
    b = os.path.join(src, 'base_%s_00001_.png' % i)
    if os.path.exists(b):   # le portrait : un carré autour de la tête, en haut de la silhouette
        im = rogne(cut(b, FOND.get(i, 'green')), 0); a = im.getchannel('A')
        s = round(min(im.width, im.height * .34)); haut = a.crop((0, 0, im.width, s)).getbbox() or (0, 0, im.width, s)
        cx = (haut[0] + haut[2]) // 2; x0 = max(0, min(im.width - s, cx - s // 2))
        t = im.crop((x0, 0, x0 + s, s)).resize((256, 256), Image.LANCZOS); t.save(os.path.join(out, '%s-face.webp' % i), quality=86)
    else: print('manque base', i)
for a in ARENES:
    f = os.path.join(src, 'arene_%s_00001_.png' % a)
    if os.path.exists(f): im = Image.open(f).convert('RGB'); im = im.resize((1600, round(im.height * 1600 / im.width)), Image.LANCZOS); im.save(os.path.join(out, 'arene-%s.webp' % a), quality=74)
    else: print('manque arene', a)
lg = os.path.join(src, 'logo_00003_.png')
if os.path.exists(lg):
    im = Image.open(lg).convert('RGB'); im.thumbnail((900, 900)); im.save(os.path.join(out, 'logo.webp'), quality=84)   # le graffiti sur son mur blanc (gardé tel quel)
print('ok')
