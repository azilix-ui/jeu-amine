"""Birkar (26/12) : images et films ComfyUI du cours.
Usage : python3 -I docs/birkar/build_images.py <dossier contenant birkar/ et birkarv/>
- birkar/<source>_00001_.png  → essil/birkar/img/<nom>.webp (1280 px)
- birkarv/<source>_00001_.mp4 → essil/birkar/img/<nom>.mp4 (réencodé léger, sans son)
Les scènes retenues : s0b, s1c, s2, s3b, s4, s5b, s6b (dessin animé) et m1 à m6 (les lieux du voyage)."""
import sys, os, subprocess
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'essil', 'birkar', 'img'); os.makedirs(D, exist_ok=True)
CHOIX = {'s0': 's0b', 's1': 's1c', 's2': 's2', 's3': 's3b', 's4': 's4', 's5': 's5b', 's6': 's6b', **{f'm{i}': f'm{i}' for i in range(1, 7)}}
# le film ComfyUI dure 5 s, la scène plus longtemps : ralenti (elle marche, elle plie), ou aller-retour (sans saut) pour les autres
RALENTI = {'s3': 2.05, 's5': 1.85}
def filtre(nom):
    if nom in RALENTI: return f'scale=832:-2,setpts={RALENTI[nom]}*PTS,minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc'
    return 'scale=832:-2,split[a][b];[b]reverse[r];[a][r]concat'
for nom, source in CHOIX.items():
    p = os.path.join(sys.argv[1], 'birkar', source + '_00001_.png')
    if os.path.exists(p):
        im = Image.open(p).convert('RGB'); im.thumbnail((1280, 1280)); im.save(os.path.join(D, nom + '.webp'), quality=80, method=6)
    p = os.path.join(sys.argv[1], 'birkarv', source + '_00001_.mp4')
    if os.path.exists(p):
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', p, '-an', '-vf', filtre(nom), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', os.path.join(D, nom + '.mp4')], check=True)
print(sorted(os.listdir(D)))
