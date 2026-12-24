"""Karhba 2 : les images ComfyUI (FLUX.2 klein, 4 pas, dossier output/karhba4). python3 docs/karhba2/build_images.py <dossier karhba4>
f_<monde> : les 25 décors de Karhba (karhba2/) refaits en photo (graines 8200 à 8224) ; n_<monde> : la même photo la nuit (8760…) pour les 6 couchers de soleil ;
s_<dessin> : les objets du bord de la route en photo, détourés (8300…, plantes 8700…) ; t_<sol> : les textures du sol (8400…), rendues raccordables ici ;
garage (8710), menu (8720). Les voitures 3D : voiture.py. Les vignettes des voitures (g_*) : vignettes.py."""
import sys, os, glob, cv2, numpy as np
from PIL import Image, ImageFilter
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.path.insert(0, os.path.join(R, 'docs', 'houma'))
SRC = sys.argv[1]; OUT = os.path.join(R, 'jeux', 'karhba2', 'img'); os.makedirs(OUT, exist_ok=True)
BLEU = {'palmier', 'olivier', 'cactus', 'oranger', 'sapin', 'pin', 'pasteque', 'buisson', 'touffe', 'roseau'}
PLEIN = {'jarre', 'rocher', 'pierre', 'maison', 'menzel', 'ksar', 'colonne', 'pasteque', 'cone', 'cadeau', 'rempart', 'tonneau'}   # objets pleins : pas de trou au milieu
def detoure(im, bleu, n=''):
    """enlève le fond en le comparant à la vraie couleur des bords de l'image (douceur aux contours, reflet du fond retiré)"""
    a = np.asarray(im.convert('RGB')).astype(np.float32); h, w, _ = a.shape; b = np.concatenate([a[:14].reshape(-1, 3), a[-14:].reshape(-1, 3), a[:, :14].reshape(-1, 3), a[:, -14:].reshape(-1, 3)]); f = np.median(b, 0); c = 2 if bleu else 1; o = [i for i in range(3) if i != c]
    ex = a[..., c] - np.maximum(a[..., o[0]], a[..., o[1]]); ef = f[c] - max(f[o[0]], f[o[1]]); al = 1 - np.clip((ex / ef - .12) / .5, 0, 1); lim = np.maximum(a[..., o[0]], a[..., o[1]]); a[..., c] = np.minimum(a[..., c], lim + 6 if bleu else lim + 2)
    if n in ('jarre', 'rocher', 'ksar', 'rempart', 'tonneau'): a[..., 1] = np.minimum(a[..., 1], .78 * a[..., 0] + .22 * a[..., 2])   # le reflet vert du fond
    if n in PLEIN: q = (al > .5).astype(np.uint8); cv2.floodFill(q, None, (0, 0), 2); al[q == 0] = 1
    A = Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)); im = Image.fromarray(a.astype(np.uint8)); im.putalpha(A); return im
def etale(im):
    """la couleur du bord continue sous le transparent : pas de liseré quand le navigateur réduit l'image"""
    a = np.asarray(im).astype(np.float32); al = a[..., 3:] / 255; c = a[..., :3] * al; k = al.copy(); out = a[..., :3].copy(); fait = al[..., 0] > .6
    for r in (5, 9, 17, 33):
        cb = cv2.blur(c, (r, r)); kb = cv2.blur(k, (r, r)); ok = ~fait & (kb > .02); out[ok] = (cb / np.maximum(kb, 1e-4)[..., None])[ok]; fait |= ok
    return Image.fromarray(np.concatenate([np.clip(out, 0, 255), a[..., 3:]], -1).astype(np.uint8))
def raccorde(im, n=1024):
    """une texture qui se répète sans couture : on mélange l'image avec elle-même décalée d'une moitié"""
    a = np.asarray(im.convert('RGB').resize((n, n), Image.LANCZOS)).astype(np.float32); lo = cv2.resize(cv2.GaussianBlur(cv2.resize(a, (64, 64), interpolation=cv2.INTER_AREA), (0, 0), 7), (n, n), interpolation=cv2.INTER_CUBIC); a = np.clip(a - lo + lo.mean((0, 1)), 0, 255); b = np.roll(a, (n // 2, n // 2), (0, 1)); x = np.abs(np.linspace(-1, 1, n)); m = np.maximum(x[None], x[:, None]); m = np.clip((m - .55) / .35, 0, 1)[..., None]; m = m * m * (3 - 2 * m); return Image.fromarray(np.clip(a * (1 - m) + b * m, 0, 255).astype(np.uint8))
for p in sorted(glob.glob(os.path.join(SRC, '[fnst]_*_00001_.png'))):
    g, n = os.path.basename(p)[0], os.path.basename(p)[2:-11]; im = Image.open(p).convert('RGB')
    if g in 'fn' and os.path.exists(os.path.join(OUT, f'{g}_{n}.webp')) and not os.environ.get('TOUT'): continue
    if g in 'fn': im.save(os.path.join(OUT, f'{g}_{n}.webp'), quality=85, method=6)
    elif g == 't':
        im = raccorde(im); im = Image.blend(im, im.convert('L').convert('RGB'), {'terre': .6, 'herbe': .3, 'sable': .15}.get(n, 0)); im.resize((768, 768), Image.LANCZOS).save(os.path.join(OUT, f't_{n}.webp'), quality=82, method=6)
    else:
        im = detoure(im, n in BLEU, n)
        if n == 'tonneau': q = np.asarray(im).astype(np.float32); g = q[..., :3].mean(-1); q[..., 0], q[..., 1], q[..., 2] = g * 1.32, g * .98, g * .66; im = Image.fromarray(np.clip(q, 0, 255).astype(np.uint8))   # bois brun
        bx = im.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox(); im = im.crop(bx); k = (420 if n in ('palmier', 'maison', 'porte', 'ksar', 'rempart', 'olivier', 'pin', 'sapin', 'menzel', 'bateau') else 300) / max(im.size); im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS); etale(im).save(os.path.join(OUT, f's_{n}.webp'), quality=88, method=6, exact=True)
G = os.environ.get('GARAGE', '1'); M = os.environ.get('MENU', '1')
for q, src in (('garage', f'garage_0000{G}_.png'), ('menu', f'menu_0000{M}_.png')):
    if os.path.exists(os.path.join(SRC, src)): Image.open(os.path.join(SRC, src)).convert('RGB').save(os.path.join(OUT, q + '.webp'), quality=84, method=6)
print(len(glob.glob(OUT + '/*.webp')), 'images,', sum(os.path.getsize(f) for f in glob.glob(OUT + '/*.webp')) // 1024, 'Ko')
