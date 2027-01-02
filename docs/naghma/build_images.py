#!/usr/bin/env python3
"""Naghma (02/01/2027) : les images du piano, faites avec ComfyUI en local (FLUX.2 klein), gratuit, préfixe « nag/ ».
Usage : python3 docs/naghma/build_images.py <dossier des images nag/*.jpg>
- jeux/naghma/img/piano-<perso>.webp : chacun assis au piano (d'après houma_<perso>.png) ; bulbul.webp, bulbul-joie.webp, bulbul-ecoute.webp : le rossignol chef d'orchestre
- salon, medina, sahara, jem (+ -p en portrait) : les décors"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
S, D = sys.argv[1], f'{R}/jeux/naghma/img'; f = lambda n: f'{S}/{n}_00001_.jpg'
def detoure(n, h):   # le fond = ce qui a la même teinte que le bord de l'image (ombres comprises), relié au bord ou en trou franc ; un ventre blanc au reflet vert reste
    o = np.array(Image.open(f(n)).convert('RGB')).astype(float); g = np.maximum(o[..., 1], 1)
    fond = np.median(np.concatenate([o[:20].reshape(-1, 3), o[:, :20].reshape(-1, 3)]), 0); pur = fond[0] < 60 and fond[2] < 60; S1 = .42 if pur else .2 if fond[0] > 60 else .3
    d = np.maximum(abs(o[..., 0] / g - fond[0] / fond[1]), abs(o[..., 2] / g - fond[2] / fond[1])); d = ndimage.gaussian_filter(d, .6)
    d[o[..., 1] < (30 if pur else 48)] = 9                                                     # le noir n'a pas de teinte : on le garde
    lab, k = ndimage.label(d < S1); bords = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    nb = ndimage.sum(np.ones_like(lab), lab, range(1, k + 1)); md = ndimage.median(d, lab, range(1, k + 1)); lum = ndimage.median(o[..., 1], lab, range(1, k + 1))
    bg = np.isin(lab, list(bords) + [i + 1 for i in range(k) if nb[i] > 260 and md[i] < S1 * .5 and lum[i] > fond[1] * .45])
    plein = ndimage.binary_opening(~bg, iterations=1) | (~bg & ndimage.binary_dilation(ndimage.binary_opening(~bg, iterations=2), iterations=3)) | (~bg if pur else False)
    lab, k = ndimage.label(plein); nb = ndimage.sum(np.ones_like(lab), lab, range(1, k + 1)); plein = np.isin(lab, [i + 1 for i in range(k) if nb[i] > .02 * nb.max()])
    al = ndimage.gaussian_filter(ndimage.binary_erosion(plein, iterations=0 if pur else 1).astype(float), .8) * 255
    im = o.copy(); mx = np.maximum(im[..., 0], im[..., 2]); im[..., 1] = np.where(im[..., 1] > mx, mx + (im[..., 1] - mx) * .12, im[..., 1])   # le reflet vert
    i = Image.fromarray(np.dstack([im, al]).clip(0, 255).astype('uint8')); b = i.getchannel('A').point(lambda v: 255 if v > 70 else 0).getbbox(); i = i.crop(b); return i.resize((round(i.width * h / i.height), h), Image.LANCZOS)
if __name__ == '__main__':
    os.makedirs(D, exist_ok=True)
    for p in 'essil salma amine anis imen nour yasmine fares'.split(): detoure('piano_' + p, 620).save(f'{D}/piano-{p}.webp', quality=86, method=6)
    for n, o, h in (('bulbul_ok', 'bulbul', 460), ('bulbul_joie', 'bulbul-joie', 460), ('bulbul_ecoute', 'bulbul-ecoute', 460)): detoure(n, h).save(f'{D}/{o}.webp', quality=88, method=6)
    for n, o in (('salonb', 'salon'), ('salon_p', 'salon-p'), ('medina', 'medina'), ('medina_p', 'medina-p'), ('sahara', 'sahara'), ('sahara_p', 'sahara-p'), ('jem', 'jem'), ('jem_p', 'jem-p')):
        Image.open(f(n)).convert('RGB').save(f'{D}/{o}.webp', quality=82, method=6)
