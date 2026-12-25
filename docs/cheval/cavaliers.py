"""Les 80 cavaliers des chevaux (25/12, remarque du papa : « le héros a son bras tendu sans tenir le cheval ») → jeux/jasmin2/cheval/c/ et cavaliers.js. python3 docs/cheval/cavaliers.py <dossier output/lion de ComfyUI>
rD_<héros>[_<tenue>] : retouche FLUX.2 klein du cavalier du lion (« lower the arms, both closed fists on his lap », graines 11100 à 11402) : les coudes pliés, les poings fermés devant la selle. On l'efface du lion vert comme dans docs/lion/build.py.
cavaliers.js : largeur, milieu du dos, et le poing (x, y), d'où partent les rênes que monture.js dessine jusqu'au mors."""
import sys, os, glob, json, numpy as np, cv2
from PIL import Image, ImageFilter
from scipy import ndimage as nd
ICI = os.path.dirname(os.path.abspath(__file__)); S = sys.argv[1]; O = os.path.join(ICI, '..', '..', 'jeux', 'jasmin2', 'cheval', 'c'); os.makedirs(O, exist_ok=True)
L = open(os.path.join(ICI, '..', 'lion', 'build.py')).read(); exec(L[L.index('def etale'):L.index('# ---------- le lion')]); exec(L[L.index('def cavalier'):L.index('V = {}; REFAITS')])
POINGS = json.load(open(os.path.join(ICI, 'poings.json'))) if os.path.exists(os.path.join(ICI, 'poings.json')) else {}   # corrigés à l'œil : {nom: [x, y]} ; les essais choisis quand le premier n'allait pas, dans "essais"
E = POINGS.pop('essais', {}); V = {}
def poing(im):   # la plus grande tache de peau entre la ceinture et le genou, sur l'avant
    a = np.asarray(im).astype(int); r, g, b, al = [a[..., k] for k in range(4)]; h, w = al.shape; m = (al > 200) & (r > g + 22) & (g > b + 8) & (r > 95); z = np.zeros_like(m); z[int(h * .4):int(h * .66), int(w * .2):] = 1; m = nd.binary_opening(m & z, iterations=2); lab, n = nd.label(m)
    if not n: return None
    t = nd.sum(m, lab, range(1, n + 1)); y, x = np.where(lab == int(np.argmax(t)) + 1); return [int(np.percentile(x, 75)), int(np.median(y))]
VIDE = ('anis', 'anis_tablier', 'imen_jebba', 'salma_fete', 'nour_foot')
def ajoure(im, f, magenta):   # le vide entre le bras plié et le corps : on y voit le lion vert, il faut le rendre transparent
    a = np.asarray(Image.open(f).convert('RGB')).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]; mx = a.max(-1) + 8; e = np.minimum(r, b) - g if magenta else g - np.maximum(r, b); v = e / mx
    m = nd.binary_opening((v > (.24 if magenta else .3)) & (e > (30 if magenta else 26)), iterations=2); x0, y0, x1, y1 = boite(im); m[:int(y0 + .3 * (y1 - y0))] = 0; m[int(y0 + .62 * (y1 - y0)):] = 0; m = cv2.GaussianBlur(nd.binary_dilation(m, iterations=2).astype(np.float32), (0, 0), 1); q = np.asarray(im).copy(); q[..., 3] = (q[..., 3] * (1 - m)).astype(np.uint8); return Image.fromarray(q)
def cheville(im):   # une botte séparée de la jambe (la cheville a pris le vert du lion) : on refait le morceau qui manque, de la couleur d'à côté
    a = np.asarray(im).copy(); m = a[..., 3] > 120; lab, n = nd.label(m); t = nd.sum(m, lab, range(1, n + 1)); g = [i + 1 for i in np.argsort(-t)[:2]]
    if n < 2 or t[g[1] - 1] < t.max() * .012: return im
    h, b = [np.where(lab == i) for i in g]
    if b[0].min() < h[0].max() - 12: return im
    y0, y1 = h[0].max() - 5, b[0].min() + 5; X = lambda z, y: (z[1][abs(z[0] - y) < 4].min(), z[1][abs(z[0] - y) < 4].max()); (p, q), (u, v) = X(h, y0), X(b, y1); trou = np.zeros(m.shape, np.uint8)
    for y in range(y0, y1 + 1): r = (y - y0) / max(1, y1 - y0); trou[y, int(p + (u - p) * r):int(q + (v - q) * r) + 1] = 255
    trou[m] = 0; a[..., :3] = np.where(trou[..., None] > 0, cv2.inpaint(a[..., :3].copy(), cv2.dilate(trou, np.ones((5, 5))), 5, cv2.INPAINT_TELEA), a[..., :3]); a[..., 3] = np.maximum(a[..., 3], cv2.GaussianBlur(trou, (3, 3), 0)); print('cheville refaite'); return Image.fromarray(a)
for f in sorted(glob.glob(os.path.join(S, 'rD_*_00001_.png'))):
    n = os.path.basename(f)[3:-11]
    if n in E: f = os.path.join(S, E[n] + '.png')
    im = cavalier(f, 'plage' in n); im = etale(ajoure(im, f, 'plage' in n) if n in VIDE else im); im = cheville(im.crop(boite(im))); k = 230 / im.height; im = im.resize((round(im.width * k), 230), Image.LANCZOS)
    a = np.asarray(im.getchannel('A')) > 120; x = float(np.average(np.arange(im.width), weights=a[8:46].sum(0))) - 6; p = POINGS.get(n) or poing(im)
    P = 14; T2 = Image.new('RGBA', (im.width + 2 * P, 230 + P), (0, 0, 0, 0)); o = np.zeros((230 + P, im.width + 2 * P), np.uint8); o[4:234, P - 5:P - 5 + im.width] = np.asarray(im.getchannel('A')); o = np.asarray(Image.fromarray(o).filter(ImageFilter.GaussianBlur(5))).astype(np.float32) * .5
    y = np.arange(230 + P); o *= (np.clip((y - 128) / 18, 0, 1) * np.clip((222 - y) / 22, 0, 1))[:, None]; om = Image.new('RGBA', T2.size, (52, 22, 6, 0)); om.putalpha(Image.fromarray(o.astype(np.uint8))); om.alpha_composite(im, (P, 0))
    om.save(os.path.join(O, n.replace('_', '-') + '.webp'), quality=88, method=6, exact=True); V[n.replace('_', '-')] = [om.width, round(x) + P, *([p[0] + P, p[1]] if p else [0, 0])]
    if not p: print('poing à placer :', n)
open(os.path.join(O, '..', 'cavaliers.js'), 'w').write("/* fait par docs/cheval/cavaliers.py : les cavaliers des chevaux (largeur, milieu du dos, le poing x, y ; 230 px de la tête au pied, 244 avec l'ombre) */\nwindow.CAVALIERS = " + json.dumps(V, separators=(',', ':')) + ';\n')
print(len(V), 'cavaliers,', sum(os.path.getsize(f) for f in glob.glob(O + '/*')) // 1024, 'Ko')
