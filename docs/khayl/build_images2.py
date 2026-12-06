"""Khayl, 06/12 : les images du bénévolat, des moniteurs en pied et du pied de cheval (ComfyUI, FLUX.2 klein, graines 9901-9932).
Les PNG bruts de ComfyUI (output/khayl2/) sont dézippés dans un dossier ; usage : python3 docs/khayl/build_images2.py <dossier khayl2>
  p_<moniteur>.webp : le moniteur debout, détouré (vu au bord de la carrière dans le cours en 3D)
  o_<objet>.webp : crottin, fourche, brouette, herse, seau_granules, filet_foin, seau_eau, mash (bénévolat)
  bg_sable_lisse / bg_sable_creuse : le sable de la carrière vu d'en haut ; z_sole : le dessous du pied (le zoom du cure-pied)"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'houma'))
from detoure import cut
from PIL import Image
src = sys.argv[1]; out = os.path.join(os.path.dirname(__file__), '..', '..', 'essil', 'khayl', 'img')
import glob
f = lambda n: sorted(glob.glob(os.path.join(src, n + '_0000*_.png')))[-1]   # la dernière version (brouette et seau refaits sur fond vert)
def serre(im, marge=6):
    bb = im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox(); im = im.crop((max(0, bb[0] - marge), max(0, bb[1] - marge), bb[2] + marge, bb[3] + marge)); return im
for n, fond in [('sonia', 'green'), ('karim', 'green'), ('leila', 'blue'), ('hedi', 'green')]:
    im = serre(cut(f('mon_' + n), fond)); im.thumbnail((600, 900)); im.save(os.path.join(out, 'p_' + n + '.webp'), quality=86)
for n, fond in [('crottin', 'green'), ('fourche', 'green'), ('brouette', 'green'), ('herse', 'green'), ('seau_granules', 'green'), ('filet_foin', 'blue'), ('seau_eau', 'green'), ('mash', 'blue')]:
    im = serre(cut(f(n), fond))
    if n == 'seau_granules':   # le caoutchouc noir prend un reflet vert : on le remet en gris sombre
        px = im.load()
        for y in range(im.size[1]):
            for x in range(im.size[0]):
                r, g, b, a = px[x, y]
                if g > r + 6 and g > b and r + g + b < 300: v = (r + b) // 2 + 6; px[x, y] = (v, v, v + 2, a)
    im.thumbnail((320, 320)); im.save(os.path.join(out, 'o_' + n + '.webp'), quality=86)
for n in ['sable_lisse', 'sable_creuse']:
    im = Image.open(f(n)).convert('RGB'); w, h = im.size; im = im.crop((int(w * .12), int(h * .12), int(w * .88), int(h * .88))).resize((768, 768)); im.save(os.path.join(out, 'bg_' + n + '.webp'), quality=82)
s = os.path.join(src, 'sole2_00001_.png')   # le dessous du pied : les talons en bas, la pince en haut
if os.path.exists(s): Image.open(s).convert('RGB').resize((900, 900)).save(os.path.join(out, 'z_sole.webp'), quality=86)
