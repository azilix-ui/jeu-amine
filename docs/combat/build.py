"""Le Jasmin, les mondes extra (31/12) : les planches du combat. Images et vidéos faites avec ComfyUI en local (FLUX.2 klein, Wan 2.2), gratuit, préfixe « fight/ ».
- Les héros en tenue de combat : jeux/jasmin2/combat/h-<héros>.webp, 12 cases sur 4 lignes : garde (11) + saut ; coup de poing (11) + coup de pied sauté ; coup de pied (11) ; course (12).
  Essil, Salma, Amine, Anis, Imen : la garde et les coups viennent de jeux/3arka/anim ; Nour, Yasmine, Farès : anim_poing_*, anim_pied_* ; la course : anim_course_* ; saut_*, vole_* : une image.
- Les ennemis : une ligne. « boucle » : on cherche la boucle la plus propre (12 images) ; « geste » : 11 images du début à la fin. Le capitaine vient de 3arka (pirate).
- planches.js : window.COMBATTANTS[nom] = [images, largeur, hauteur de case, x des pieds, y des pieds, hauteur du personnage debout].
Usage : python3 docs/combat/build.py <dossier des images> [noms…]"""
import sys, os, json
import numpy as np
from PIL import Image, ImageChops, ImageStat
from scipy import ndimage
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.path.insert(0, os.path.join(R, 'docs', 'houma')); from detoure import cut
src = sys.argv[1]; SEULS = set(sys.argv[2:]); OUT = f'{R}/jeux/jasmin2/combat'; ARKA = f'{R}/jeux/3arka/anim'
AR = json.loads((lambda t: t[t.index('{'):t.rindex('}') + 1])(open(f'{ARKA}/anims.js', encoding='utf-8').read()))
try: T = json.loads((lambda t: t[t.index('{'):t.rindex('}') + 1])(open(f'{OUT}/planches.js', encoding='utf-8').read()))
except FileNotFoundError: T = {'v': 1}
def propre(im, vert=True):   # la plus grande tache seulement (le tonneau qui s'envole, l'ombre, les éclats s'en vont) ; plus de reflet vert
    a = np.array(im).astype(int); lab, n = ndimage.label(a[..., 3] > 60)
    if n > 1: k = 1 + np.argmax(ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))); a[..., 3] = np.where(ndimage.binary_dilation(lab == k, iterations=2), a[..., 3], 0)
    if vert: a[..., 1] = np.minimum(a[..., 1], np.maximum(a[..., 0], a[..., 2]) + 8)
    return Image.fromarray(a.astype('uint8'))
bb = lambda im: im.getchannel('A').point(lambda v: 255 if v > 70 else 0).getbbox()
fr = lambda nom, k: f'{src}/anim_{nom}_{k:05d}_.png'
def boucle(nom, n=12, mini=10, maxi=25):
    small = [Image.open(fr(nom, k)).convert('RGB').resize((96, 96)) for k in range(1, 34)]; best = None
    for i in range(3, 22):
        for j in range(i + mini, min(33, i + maxi)):
            d = sum(ImageStat.Stat(ImageChops.difference(small[i], small[j])).mean)
            if best is None or d < best[0]: best = (d, i, j)
    _, i, j = best; print(nom, 'boucle', i, j, round(best[0], 1)); return [propre(cut(fr(nom, i + round(k * (j - i) / n) + 1), 'green', 110)) for k in range(n)]
geste = lambda nom: [propre(cut(fr(nom, k), 'green', 110)) for k in range(1, 34, 3)]
def pieds(im):   # le milieu des pieds : le bas de l'image
    b = bb(im); a = np.array(im)[..., 3] > 70; h = b[3] - b[1]; ys, xs = np.nonzero(a[b[3] - max(3, h // 8):b[3]]); return (xs.min() + xs.max()) / 2
def ligne(nom, ims, haut, ref=None, centre=False):
    b0 = bb(ref or ims[0]); H = b0[3] - b0[1]; s = haut / H; bs = [bb(i) for i in ims]; x0, y0, x1, y1 = min(b[0] for b in bs) - 3, min(b[1] for b in bs) - 3, max(b[2] for b in bs) + 3, max(b[3] for b in bs) + 3
    cw, ch = round((x1 - x0) * s), round((y1 - y0) * s); o = Image.new('RGBA', (cw * len(ims), ch))
    for k, i in enumerate(ims): o.paste(i.crop((x0, y0, x1, y1)).resize((cw, ch), Image.LANCZOS), (k * cw, 0))
    o.save(f'{OUT}/{nom}.webp', quality=86, method=6); px = (b0[0] + b0[2]) / 2 if centre else pieds(ref or ims[0]); T[nom] = [len(ims), cw, ch, round((px - x0) * s), round((b0[3] - y0) * s), haut]; print(nom, T[nom])
CW, CH, PX, PY, DEB = 232, 256, 78, 248, 200   # la case d'un héros ; DEB : la hauteur de la garde
def heros(h):
    o = Image.new('RGBA', (CW * 12, CH * 4))
    def pose(im, l, c, s, px, bas): im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS); o.paste(im, (round(c * CW + PX - px * s), round(l * CH + PY - bas * s)))
    if f'{h}-poing' in AR:
        for l, a in enumerate(('idle', 'poing', 'pied')):
            n, w, H, px, _ = AR[f'{h}-{a}']; im = Image.open(f'{ARKA}/{h}-{a}.webp').convert('RGBA')
            for c in range(11): pose(im.crop((c * w, 0, (c + 1) * w, H)), l, c, DEB / 440, px, H)
    else:
        for l, a in enumerate(('poing', 'poing', 'pied')):
            I = geste(f'{a}_{h}'); b0 = bb(I[0]); s = DEB / (b0[3] - b0[1]); px = pieds(I[0])
            for c in range(11): pose(I[0] if l == 0 else I[c], l, c, s, px, b0[3])
    I = boucle(f'course_{h}', 12, 8, 22); bs = [bb(i) for i in I]; haut = max(b[3] - b[1] for b in bs); bas = max(b[3] for b in bs); mx = np.mean([(b[0] + b[2]) / 2 for b in bs])
    for c, i in enumerate(I): pose(i, 3, c, DEB * .98 / haut, mx - 4, bas)
    for nom, l, haut2, dec in (('saut', 0, DEB * 1.12, 4), ('vole', 1, DEB * .78, 22)):
        i = propre(cut(f'{src}/{nom}_{h}_00001_.png', 'green', 110)); b = bb(i); pose(i, l, 11, haut2 / (b[3] - b[1]), (b[0] * .55 + b[2] * .45), b[3] + dec)
    o.save(f'{OUT}/h-{h}.webp', quality=86, method=6); T[f'h-{h}'] = [12, CW, CH, PX, PY, round(DEB * 1.03)]; print('h-' + h)
veut = lambda n: not SEULS or n in SEULS
for h in 'essil salma amine anis imen nour yasmine fares'.split():
    if veut('h-' + h):
        if os.path.exists(fr(f'course_{h}', 33)): heros(h)
        else: print('manque', h)
for nom, haut, sorte, ref in (('dragonneau', 116, 'b', 0), ('volant', 150, 'b', 0), ('perroquet', 120, 'b', 0), ('souffleur', 170, 'g', 0), ('roi', 260, 'b', 1), ('roiatt', 260, 'g', 1), ('mousse', 160, 'b', 1), ('moussecoup', 160, 'g', 1), ('gros', 200, 'b', 1), ('groslance', 200, 'g', 1)):
    if veut(nom) and os.path.exists(fr(nom, 33)):
        p1 = propre(cut(fr(nom, 1), 'green', 110)); ligne(nom, boucle(nom) if sorte == 'b' else geste(nom), haut, p1, nom in ('dragonneau', 'volant', 'perroquet', 'roi', 'roiatt'))
if veut('canon') and os.path.exists(f'{src}/canon_00001_.png'): ligne('canon', [propre(cut(f'{src}/canon_00001_.png', 'green'))], 90, None, True)
for a in ('idle', 'poing', 'pied', 'lance'):
    if veut('cap-' + a):
        n, w, H, px, _ = AR['pirate-' + a]; s = 200 / 440; cw, ch = round(w * s), round(H * s); im = Image.open(f'{ARKA}/pirate-{a}.webp').convert('RGBA'); o = Image.new('RGBA', (cw * n, ch))
        for c in range(n): o.paste(im.crop((c * w, 0, (c + 1) * w, H)).resize((cw, ch), Image.LANCZOS), (c * cw, 0))
        o.save(f'{OUT}/cap-{a}.webp', quality=86, method=6); T['cap-' + a] = [n, cw, ch, round(px * s), ch, 200]
for n, f in ((37, 'fond_dragons'), (38, 'fond_pirates')):
    if veut(f) and os.path.exists(f'{src}/{f}_00001_.png'): Image.open(f'{src}/{f}_00001_.png').convert('RGB').save(f'{R}/jeux/jasmin/monde{n}.webp', quality=84, method=6)
open(f'{OUT}/planches.js', 'w', encoding='utf-8').write('/* fabriqué par docs/combat/build.py */\nwindow.COMBATTANTS = ' + json.dumps(T) + ';\n')
