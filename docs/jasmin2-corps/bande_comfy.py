"""Jasmin 2 : créatures animées avec ComfyUI en local (Wan 2.2 image vers vidéo, gratuit) à partir de leur image fixe.
Prend les 33 images « anim_<nom>_000NN_.png » (fond vert 832 x 480), cherche la boucle la plus propre (deux images presque identiques
à 10-24 images d'écart), en tire 12 images, les détoure, les recadre ensemble et écrit une bande de 12 cases : jeux/jasmin2/<nom>-anim.webp.
Affiche le rapport « hauteur de case / hauteur de la créature » pour régler la taille dans BETE.
Usage (SORTIE=<dossier> pour écrire ailleurs que jeux/jasmin2) : python3 docs/jasmin2-corps/bande_comfy.py <dossier> <nom>:<hauteur de case>[:<fond green|blue>[:<début>[:<fin>]]] ..."""
import sys, os
from PIL import Image, ImageChops, ImageStat
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'houma')); from detoure import cut
src = sys.argv[1]
for arg in sys.argv[2:]:
    name, ch, *opt = arg.split(':'); ch = int(ch); bg = opt[0] if opt else 'green'; i0 = int(opt[1]) if len(opt) > 1 else 2; fin = int(opt[2]) if len(opt) > 2 else 33   # options : fond, première et dernière image possibles de la boucle
    files = [f'{src}/anim_{name}_{k:05d}_.png' for k in range(1, 34)]
    small = [Image.open(f).convert('RGB').resize((208, 120)) for f in files]
    best = None
    for i in range(i0, 21):
        for j in range(i + 10, min(fin, i + 25)):
            d = sum(ImageStat.Stat(ImageChops.difference(small[i], small[j])).mean)
            if best is None or d < best[0]: best = (d, i, j)
    _, i, j = best; idx = [i + round(k * (j - i) / 12) for k in range(12)]
    fr = [cut(files[k], bg) for k in idx]
    boxes = [f.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox() for f in fr]
    box = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    k = ch / (box[3] - box[1]); cw = round((box[2] - box[0]) * k)
    out = Image.new('RGBA', (cw * 12, ch))
    for n, f in enumerate(fr): out.paste(f.crop(box).resize((cw, ch), Image.LANCZOS), (n * cw, 0))
    out.save(os.path.join(os.environ.get('SORTIE', 'jeux/jasmin2'), f'{name}-anim.webp'), quality=86, method=6)
    hs = sorted(b[3] - b[1] for b in boxes)
    print(name, 'boucle', i, j, 'écart', round(best[0], 1), 'case', cw, ch, 'rapport', round((box[3] - box[1]) / hs[len(hs) // 2], 2))
