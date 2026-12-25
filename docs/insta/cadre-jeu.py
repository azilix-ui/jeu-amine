"""Le cadre des Reels dans l'univers du jeu (25/12, demande du papa : plus de photos de la famille). 1080 x 1920, la vidéo du jeu entière au milieu.
   python3 docs/insta/cadre-jeu.py <image du haut> <image du bas> <sortie.png> "titre 1" "titre 2" "appel" [largeur hauteur]
Images : ComfyUI, FLUX.2 klein 1280 x 704, avec les montures du jeu en référence ; les originaux sont dans docs/insta/decors/."""
import sys, cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
haut, bas, sortie, t1, t2, appel = sys.argv[1:7]; l, h = (int(x) for x in (sys.argv[7:9] or (1280, 892)))
W, H = 1080, 1920; VH = round(W * h / l / 2) * 2; top = (H - VH) // 2; bot = top + VH; P = '/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf'
def bande(f, hh, ancre):   # recadre sans déformer ; ancre 1 = on garde le bas
    im = Image.open(f).convert('RGB'); k = max(W / im.width, hh / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); x = (im.width - W) // 2; y = round((im.height - hh) * ancre); return im.crop((x, y, x + W, y + hh))
def ciel(im):   # les petites fleurs derrière le titre s'en vont (l'une se lisait comme un accent sur « La ») ; la lune reste
    a = np.asarray(im).copy(); z = a[:330]; e = np.abs(z.astype(int) - cv2.medianBlur(z, 151).astype(int)).max(2); m = cv2.dilate((e > 22).astype(np.uint8), np.ones((9, 9))); n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    for i in range(1, n):
        if st[i, 4] > 9000 or st[i, 1] + st[i, 3] > 322: m[lab == i] = 0
    a[:330] = cv2.inpaint(z, m, 7, cv2.INPAINT_TELEA); return Image.fromarray(a)
c = Image.new('RGB', (W, H)); c.paste(ciel(bande(haut, top, 1)), (0, 0)); c.paste(bande(bas, H - bot, 1), (0, bot))
def voile(y0, y1, a0, a1):
    v = Image.new('L', (1, y1 - y0)); [v.putpixel((0, i), int(a0 + (a1 - a0) * i / (y1 - y0))) for i in range(y1 - y0)]; c.paste((12, 18, 52), (0, y0, W, y1), v.resize((W, y1 - y0)))
voile(0, 330, 150, 0); voile(H - 230, H, 0, 185)
def centre(txt, y, taille, fill):
    global c
    f = ImageFont.truetype(P, taille)
    while f.getlength(txt) > W - 90: taille -= 2; f = ImageFont.truetype(P, taille)
    x = (W - f.getlength(txt)) / 2; o = Image.new('L', (W, H)); ImageDraw.Draw(o).text((x, y + 5), txt, font=f, fill=230, stroke_width=5, stroke_fill=230); c.paste((8, 12, 40), (0, 0), o.filter(ImageFilter.GaussianBlur(7))); ImageDraw.Draw(c).text((x, y), txt, font=f, fill=fill, stroke_width=3, stroke_fill=(14, 22, 62))
centre(t1, 70, 78, 'white'); centre(t2, 168, 92, (255, 214, 102)); centre(appel, H - 138, 60, 'white')
d = ImageDraw.Draw(c)
for y in (top - 8, bot): d.rectangle((0, y, W, y + 7), fill=(255, 214, 102))   # un filet doré autour du jeu
c.save(sortie); print(f'{sortie} : VH={VH} HAUT={top}')
