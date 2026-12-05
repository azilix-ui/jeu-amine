"""Le Noël de Flocon (05/12) : images et films ComfyUI → amine/flocon/img/.
Usage : python3 -I docs/flocon/build_images.py <dossier contenant noel/ et fl/ (sortie ComfyUI)>
noel/ : décors (fond_salon, fond_ciel, 1792x1024), sapin (fond bleu), boules (bleu et vert sur fond bleu), cadeaux (bleu sur fond bleu), cartes du mémo m_* ;
fl/   : scènes du film f1..f8 (__edit avec fam_affiche.jpg + noel_flocon.png), films fl/v_f1..8 (Wan 2.2), Flocon : traineau, joie, coucou ; noel/flocon_7302 = Flocon debout."""
import sys, os, glob, subprocess
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); D = os.path.join(R, 'amine', 'flocon', 'img'); os.makedirs(D, exist_ok=True)
sys.path.insert(0, os.path.join(R, 'docs', 'houma')); from detoure import cut
src = sys.argv[1]
def last(p):
    f = sorted(glob.glob(os.path.join(src, p + '_0000*_.png'))); return f[-1] if f else None
BLEU = {'sapin', 'boule_vert', 'm_bonhomme', 'm_flocon'}   # boule_bleu et les cadeaux refaits sur fond vert (graines 7321, 7331 : ruban blanc)
def objet(nom, chemin, haut=420, fond='green', bouche=False):
    f = last(chemin)
    if not f: print('manque', nom); return
    im = cut(f, fond)
    if bouche:   # le ruban blanc partait avec le fond vert : on rebouche les trous du masque avec les couleurs d'origine
        import numpy as np; from scipy.ndimage import binary_fill_holes
        A = np.array(im); m = A[:, :, 3] > 40; h = binary_fill_holes(m)
        ys = np.where(m.any(1))[0]; y0 = int(ys[0] + (ys[-1] - ys[0]) * .3)   # la boîte (sous le nœud) : on remplit chaque ligne d'un bord à l'autre
        for y in range(y0, ys[-1] + 1):
            xs = np.where(m[y])[0]
            if len(xs): h[y, xs[0]:xs[-1] + 1] = True
        h = h & ~m; O = np.array(Image.open(f).convert('RGB')); A[h, :3] = np.repeat(np.clip(O[h].max(1, keepdims=True) * 1.02, 0, 255), 3, 1).astype('uint8');   # ruban blanc (le reflet vert est retiré)
        A[h, 3] = 255; im = Image.fromarray(A)
    a = im.getchannel('A').point(lambda v: 255 if v > 40 else 0); im = im.crop(a.getbbox())
    k = min(1, haut / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); im.save(os.path.join(D, nom + '.webp'), quality=84, method=6)
for n in ['fond_salon', 'fond_ciel']:
    f = last('noel/' + n)
    if f: im = Image.open(f).convert('RGB'); im.thumbnail((1600, 1600)); im.save(os.path.join(D, n + '.webp'), quality=78, method=6)
objet('sapin', 'noel/sapin', 900, 'blue')
for c in ['rouge', 'bleu', 'jaune', 'vert', 'violet', 'orange']: objet('boule_' + c, 'noel/boule_' + c, 200, 'blue' if 'boule_' + c in BLEU else 'green')
for c in ['rouge', 'bleu', 'jaune', 'violet']: objet('cadeau_' + c, 'noel/cadeau_' + c, 300, 'blue' if 'cadeau_' + c in BLEU else 'green', True)
for m in ['bonhomme', 'chaussette', 'cloche', 'bonnet', 'sucre', 'etoile', 'lanterne', 'flocon']: objet('m_' + m, 'noel/m_' + m, 320, 'blue' if 'm_' + m in BLEU else 'green')
objet('flocon', 'noel/flocon_7302', 600)
# les versions retenues (relues sur une planche : la 1re fournée avait des enfants en double ou un renne en trop ;
# refaites avec noel_enfants.png = Salma et Amine découpés dans l'affiche, graines 9101-9106)
CHOIX = { 'f1':'f1b_00001', 'f2':'f2b_00002', 'f3':'f3_00001', 'f4':'f4_00001', 'f5':'f5b_00001', 'f6':'f6b_00002', 'f7':'f7b_00002', 'f8':'f8b_00002', 'traineau':'traineaub_00002' }
def fichier(k): return os.path.join(src, 'fl', CHOIX[k] + '_.png')
objet('joie', 'fl/joie', 560); objet('coucou', 'fl/coucou', 560)
im = cut(fichier('traineau'), 'green'); a = im.getchannel('A').point(lambda v: 255 if v > 40 else 0); im = im.crop(a.getbbox()); im.thumbnail((640, 640)); im.save(os.path.join(D, 'traineau.webp'), quality=84, method=6)
for k in range(1, 9):
    f = fichier(f'f{k}')
    if not os.path.isfile(f): f = None
    if f: im = Image.open(f).convert('RGB'); im.thumbnail((1280, 1280)); im.save(os.path.join(D, f'f{k}.webp'), quality=80, method=6)
    v = sorted(glob.glob(os.path.join(src, f'fl/v_f{k}_*.mp4')), key=os.path.getmtime)
    if v:
        v = v[-1]; d = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', v]))
        fc = f'[0:v]scale=832:-2,split[a][b];[a]trim=0.6:{d},setpts=PTS-STARTPTS[m];[b]trim=0:0.6,setpts=PTS-STARTPTS[h];[m][h]xfade=transition=fade:duration=0.6:offset={d - 1.2:.3f}[o]'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', v, '-an', '-filter_complex', fc, '-map', '[o]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', os.path.join(D, f'f{k}.mp4')], check=True)
print(sorted(os.listdir(D)))
