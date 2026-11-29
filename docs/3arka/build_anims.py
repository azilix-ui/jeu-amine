"""Les mouvements de 3arka (Wan 2.2, 29/11) : python3 docs/3arka/build_anims.py <dossier contenant arkav/>
Chaque vidéo = 33 images PNG (arkav/<id>_<anim>_000NN_.png, 480 × 832, fond vert), faite à partir de la pose « garde »
(input/arka_g_<id>.png) avec __arkaQ(id, anim, graine) (docs/comfy, prompts __ARKA : idle, poing, pied, lance, victoire).
On garde une image sur 3 (11 images), on détoure le vert, on recadre toutes les images d'une animation sur le même rectangle
(le personnage ne tremble pas), à la même échelle que les poses (la 1re image mesure 440 px de haut comme <id>-garde.webp).
→ jeux/3arka/anim/<id>-<anim>.webp (les images côte à côte) + jeux/3arka/anim/anims.js
   window.ARKA_ANIM['<id>-<anim>'] = [nombre, largeur, hauteur, x des pieds, image du coup tendu] (le bas de l'image = le sol).
SANS : les animations ratées (on garde alors l'image fixe de la pose)."""
import sys, os, glob, json
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'houma'))
from detoure import cut
from PIL import Image, ImageChops
src = os.path.join(sys.argv[1], 'arkav'); out = os.path.join(os.path.dirname(__file__), '..', '..', 'jeux', '3arka', 'anim')
os.makedirs(out, exist_ok=True)
IDS = ['anis', 'imen', 'essil', 'salma', 'amine', 'voleur', 'masques', 'pirate', 'centurion', 'golem', 'scorpions', 'sables', 'ombre', 'crabe', 'fer']
ANIMS = ['idle', 'poing', 'pied', 'lance', 'victoire']
VERT = {'scorpions'}   # habit vraiment vert : on ne retire pas le reflet vert
SEULS = set(os.environ.get('SEULS', '').split(',')) - {''}   # SEULS=golem,fer : ne refaire que ceux-là
SANS = set(sys.argv[2].split(',')) if len(sys.argv) > 2 and sys.argv[2] else set()
PAS = 3; HAUT = 440
table = {}
anc = os.path.join(out, 'anims.js')
if os.path.exists(anc):   # on garde ce qui a déjà été fabriqué (on peut relancer pour quelques personnages)
    t = open(anc).read(); table = json.loads(t[t.index('{'):t.rindex('}') + 1])
for i in IDS:
    for a in ANIMS:
        k = '%s-%s' % (i, a)
        fs = sorted(glob.glob(os.path.join(src, '%s_%s_0*_.png' % (i, a))))
        if k in SANS: table.pop(k, None); fs = []
        if len(fs) < 20 or (SEULS and i not in SEULS): continue
        fs = fs[::PAS]
        ims = [cut(f, 'green', 110) for f in fs]   # 110 : le fond vert est clair, un reflet vert sur un habit noir reste
        if i not in VERT:   # le reflet vert du fond sur le corps (Wan) : le vert ne dépasse plus le rouge et le bleu
            def sansvert(im):
                r, g, b, a = im.split(); return Image.merge('RGBA', (r, ImageChops.darker(g, ImageChops.add(ImageChops.lighter(r, b), Image.new('L', im.size, 8))), b, a))
            ims = [sansvert(im) for im in ims]
        boites = [im.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox() for im in ims]
        boites = [b for b in boites if b]
        if not boites: continue
        x0 = min(b[0] for b in boites); y0 = min(b[1] for b in boites); x1 = max(b[2] for b in boites); y1 = max(b[3] for b in boites)
        b0 = boites[0]; ech = HAUT / max(1, b0[3] - b0[1])
        pied = ((b0[0] + b0[2]) / 2 - x0) * ech   # le milieu du corps sur la 1re image = l'endroit où se tient le combattant
        w = max(1, round((x1 - x0) * ech)); h = max(1, round((y1 - y0) * ech))
        planche = Image.new('RGBA', (w * len(ims), h), (0, 0, 0, 0))
        for n, im in enumerate(ims):
            planche.paste(im.crop((x0, y0, x1, y1)).resize((w, h), Image.LANCZOS), (n * w, 0))
        planche.save(os.path.join(out, k + '.webp'), quality=80, method=6)
        larg = [(b[2] - b[0]) if b else 0 for b in [im.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox() for im in ims]]
        pic = larg.index(max(larg)) if a in ('poing', 'pied', 'lance') else -1   # l'image où le coup est le plus long
        table[k] = [len(ims), w, h, round(pied), pic]
        print(k, len(ims), w, h)
open(anc, 'w').write('// fabriqué par docs/3arka/build_anims.py : [images, largeur, hauteur, x des pieds, image du coup tendu]\nwindow.ARKA_ANIM = ' + json.dumps(table, separators=(',', ':')) + ';\n')
print(len(table), 'animations')
