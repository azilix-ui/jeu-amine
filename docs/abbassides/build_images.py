"""Images du cours « Le monde de l'islam et l'empire abbasside » (Essil) : ComfyUI (FLUX.2 klein, 1344x768, préfixe abb/, graines 7310-7324, 7401-7404).
Prompts : voir le journal du 02/12 (docs/journal.md). Usage : python3 build_images.py <dossier des png> → essil/abbassides/img/*.webp"""
import sys, glob, os
from PIL import Image
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(__file__), '../../essil/abbassides/img'); os.makedirs(OUT, exist_ok=True)
REMPL = {'kairouan2': 'kairouan', 'fin2': 'fin'}   # refaites : le minaret de Kairouan, la fin (fumées d'usine)
for f in sorted(glob.glob(os.path.join(SRC, '*_00001_.png'))):
    n = os.path.basename(f).split('_')[0]
    if n in ('kairouan', 'fin'): continue
    n = REMPL.get(n, n)
    Image.open(f).convert('RGB').resize((1280, 731), Image.LANCZOS).save(os.path.join(OUT, n + '.webp'), quality=80, method=6)
    print(n)
