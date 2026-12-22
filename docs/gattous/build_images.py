"""Gattous : les chats « en vrai » (ComfyUI, FLUX.2 klein ; préfixe gattous/). python3 docs/gattous/build_images.py <dossier gattous> <dossier films>
c_<chat>  : le chat entier sur fond vert (graines 8001 à 8082) → img/c_<chat>.webp, détouré
t_<chat>  : son portrait de face sur fond de couleur, d'après l'image précédente (8301 à 8382 ; Felfel refait : 8391) → img/t_<chat>.webp
toit      : la médina au crépuscule avec trois terrasses (8203) → img/toit.webp
films     : <nom>.mp4 de Higgsfield → vid/<nom>.mp4 (960 px, sans son) et vid/<nom>.webp (la première image). Images de départ : docs/gattous/images/"""
import sys, os, glob, json, subprocess
import numpy as np, cv2
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
def detoure(path, garde=0.0):
    """Le fond vert laisse un reflet sur le poil clair : on compare le « vert » de chaque pixel à celui du fond de la même image (le bord),
    on n'enlève que ce qui est relié au bord, et on retire le reflet. garde : la part du haut où une feuille verte foncée est gardée."""
    v = np.array(Image.open(path).convert('RGB')).astype('float32'); H, W, _ = v.shape; m = np.maximum(v[..., 0], v[..., 2]); s = (v[..., 1] - m) / np.maximum(v[..., 1], 1)
    bord = np.concatenate([s[:12].ravel(), s[-12:].ravel(), s[:, :12].ravel(), s[:, -12:].ravel()]); k = s / max(.2, float(np.percentile(bord, 30))); k *= np.clip((v[..., 1] - 62) / 45, 0, 1)   # un poil noir n'est pas du fond
    if garde: h = int(H * garde); k[:h][v[:h, :, 1] < 172] = 0
    fond = (k > .55).astype('uint8'); n, lab, st, _ = cv2.connectedComponentsWithStats(fond, connectivity=4); ok = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) | {i for i in range(1, n) if st[i][4] > H * W * .0035}; ok.discard(0)
    dehors = np.isin(lab, list(ok)); pres = cv2.dilate(dehors.astype('uint8'), np.ones((7, 7), np.uint8)) > 0
    a = np.where(pres, np.clip((.72 - k) / .37, 0, 1), 1.0); a[dehors & (k > .72)] = 0; a = cv2.GaussianBlur(cv2.erode(a.astype('float32'), np.ones((3, 3), np.uint8)), (0, 0), .7)
    lab2 = cv2.connectedComponentsWithStats((a > .5).astype('uint8'))   # on garde le chat, pas les poussières
    a *= cv2.dilate((lab2[1] == 1 + int(np.argmax(lab2[2][1:, 4]))).astype('uint8'), np.ones((9, 9), np.uint8))
    r, g, b = v[..., 0], v[..., 1], v[..., 2]; lim = (r + b) / 2 + np.maximum(0, r - b) * .25; g2 = np.minimum(g, lim)
    if garde: h = int(H * garde); q = (k[:h] == 0) & (g[:h] > m[:h] * 1.12); g2[:h][q] = g[:h][q]
    return Image.fromarray(np.dstack([r, g2, b, a * 255]).clip(0, 255).astype('uint8'), 'RGBA')
SRC = sys.argv[1]; J = os.path.join(R, 'jeux', 'gattous'); OUT = os.path.join(J, 'img'); VID = os.path.join(J, 'vid'); os.makedirs(OUT, exist_ok=True); os.makedirs(VID, exist_ok=True)
CORPS = dict(louz=1, zitoun=2, mechmech=1, sokkar=2, felfel=1, kammoun=2, harissa=1, naanaa=1, fella=2); TETE = dict(louz=2, zitoun=2, mechmech=1, sokkar=1, felfelb=1, kammoun=2, harissa=1, naanaa=1, fella=2); taille = {}
for n, k in CORPS.items():
    im = detoure(os.path.join(SRC, f'c_{n}_0000{k}_.png'), .4 if n == 'naanaa' else 0); a = im.getchannel('A')
    im = im.crop(a.point(lambda v: 255 if v > 60 else 0).getbbox()); k = 460 / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    im.save(os.path.join(OUT, f'c_{n}.webp'), quality=84, method=6); taille[n] = round(im.width / im.height, 3)
for n, k in TETE.items(): Image.open(os.path.join(SRC, f't_{n}_0000{k}_.png')).convert('RGB').resize((224, 224), Image.LANCZOS).save(os.path.join(OUT, f't_{n[:6] if n == "felfelb" else n}.webp'), quality=84, method=6)
Image.open(os.path.join(SRC, 'toit_00003_.png')).convert('RGB').save(os.path.join(OUT, 'toit.webp'), quality=82, method=6)
if len(sys.argv) > 2:
    for p in glob.glob(os.path.join(sys.argv[2], '*.mp4')):
        n = os.path.basename(p)[:-4]; o = os.path.join(VID, n)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', p, '-an', '-vf', 'scale=960:-2', '-c:v', 'libx264', '-crf', '27', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', o + '.mp4'], check=True)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', p, '-frames:v', '1', '-vf', 'scale=960:-2', '/tmp/_p.png'], check=True); Image.open('/tmp/_p.png').convert('RGB').save(o + '.webp', quality=80)
print(json.dumps(taille)); print(sum(os.path.getsize(f) for d in (OUT, VID) for f in glob.glob(d + '/*')) // 1024, 'Ko')
