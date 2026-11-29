"""Le cadre des Reels de la famille (29/11) : 1080 x 1920, la vidéo du jeu (en largeur) entière au milieu.
En haut : un titre sur le dégradé bleu nuit -> sarcelle du site + les avatars ronds de la famille ;
en bas : l'affiche de la famille à Sidi Bou Saïd (accueil du site) + un appel.
   python3 docs/insta/cadre.py --titre1 "J'ai créé le jeu" --titre2 "de ma fille avec l'IA" --appel "Abonne-toi pour la suite !" \
           --largeur 1280 --hauteur 892 --sortie cadre-reel.png
(--largeur / --hauteur : la taille AFFICHÉE de la vidéo, rotation comprise ; la vidéo occupe 1080 x hauteur*1080/largeur au milieu.)
Puis, avec ffmpeg :
   ffmpeg -loop 1 -framerate 30 -i cadre-reel.png -i video.mp4 -filter_complex \
     "[1:v]scale=1080:<VH>:flags=lanczos,setsar=1[v];[0:v][v]overlay=0:<HAUT>:shortest=1,format=yuv420p[o]" \
     -map "[o]" -map 1:a -c:v libx264 -preset veryfast -crf 19 -r 30 -c:a copy -movflags +faststart reel.mp4
(le script affiche VH et HAUT)."""
import argparse, os
from PIL import Image, ImageDraw, ImageFont
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
p = argparse.ArgumentParser()
p.add_argument('--titre1', default="J'ai créé le jeu"); p.add_argument('--titre2', default="de ma fille avec l'IA")
p.add_argument('--appel', default='Abonne-toi pour la suite !')
p.add_argument('--largeur', type=int, default=1280); p.add_argument('--hauteur', type=int, default=892)
p.add_argument('--police', default='/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf')
p.add_argument('--police2', default='/usr/share/fonts/truetype/google-fonts/Poppins-Medium.ttf')
p.add_argument('--sortie', default='cadre-reel.png')
a = p.parse_args()
W, H = 1080, 1920; VH = round(W * a.hauteur / a.largeur / 2) * 2; top = (H - VH) // 2; bot = top + VH
c = Image.new('RGB', (W, H), 'black'); d = ImageDraw.Draw(c)
fb = lambda s: ImageFont.truetype(a.police, s); fm = lambda s: ImageFont.truetype(a.police2, s)
for y in range(top):   # dégradé bleu nuit (#1f3c88) -> sarcelle (#0f766e)
    t = y / max(1, top); d.line((0, y, W, y), fill=tuple(int(x + (z - x) * t) for x, z in zip((31, 60, 136), (15, 118, 110))))
def centre(txt, y, f, fill='white'):
    w = d.textlength(txt, font=f); d.text(((W - w) / 2 + 3, y + 3), txt, font=f, fill='black'); d.text(((W - w) / 2, y), txt, font=f, fill=fill)
k = top / 584   # tout se règle sur la hauteur de la bande (584 px pour une vidéo 1280 x 892)
centre(a.titre1, int(60 * k), fb(int(76 * k))); centre(a.titre2, int(150 * k), fb(int(76 * k)), fill=(255, 214, 102))
gens = [('Anis', 'jeux/avatars/anis.webp'), ('Imen', 'jeux/avatars/imen.webp'), ('Essil', 'jeux/avatars/qui/essil.webp'),
        ('Salma', 'jeux/avatars/qui/salma.webp'), ('Amine', 'jeux/avatars/qui/amine.webp')]
D = int(170 * k); gap = (W - 5 * D) // 6; y0 = int(275 * k)
for i, (n, f) in enumerate(gens):
    im = Image.open(os.path.join(R, f)).convert('RGB').resize((D, D), Image.LANCZOS)
    m = Image.new('L', (D, D), 0); ImageDraw.Draw(m).ellipse((0, 0, D - 1, D - 1), fill=255)
    x = gap + i * (D + gap); d.ellipse((x - 6, y0 - 6, x + D + 6, y0 + D + 6), fill='white'); c.paste(im, (x, y0), m)
    f2 = fm(int(34 * k)); w = d.textlength(n, font=f2); d.text((x + (D - w) / 2, y0 + D + 12), n, font=f2, fill='white')
af = Image.open(os.path.join(R, 'jeux/avatars/qui/affiche-famille.webp')).convert('RGB')
h = int(af.width * (H - bot) / W); y1 = min(360, af.height - h)
c.paste(af.crop((0, y1, af.width, y1 + h)).resize((W, H - bot), Image.LANCZOS), (0, bot))
v = Image.new('RGBA', (W, 220), (0, 0, 0, 0)); dv = ImageDraw.Draw(v)
for y in range(220): dv.line((0, y, W, y), fill=(0, 0, 0, int(170 * y / 220)))
c.paste(v, (0, H - 220), v); d = ImageDraw.Draw(c); centre(a.appel, H - 130, fb(58))
c.save(a.sortie); print(f'{a.sortie} : VH={VH} HAUT={top}')
