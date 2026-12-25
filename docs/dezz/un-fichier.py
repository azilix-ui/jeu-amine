"""Dezz en un seul fichier, jouable hors ligne : python3 docs/dezz/un-fichier.py <sortie.html>
Enlève ce qui vient du site (familles, polices, appli) et range les images dans la page (réduites). Voix : celles de l'appareil."""
import re, sys, io, base64, json, pathlib
from PIL import Image
R = pathlib.Path(__file__).resolve().parents[2] / 'jeux'
def uri(f, cote, q=80):
    im = Image.open(f); im.thumbnail((cote, cote), Image.LANCZOS); b = io.BytesIO(); im.save(b, 'webp', quality=q); return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
images = {f.stem: uri(f, 1100 if f.stem.startswith(('fond', 'menu')) else 300, 72 if f.stem.startswith(('fond', 'menu')) else 84) for f in sorted((R / 'dezz/img').glob('*.webp'))}
code = (R / 'dezz/jeu.js').read_text()
for t in sorted(set(re.findall(r"'(maison/tex/\w+)'", code))): images[t] = uri(R / (t + '.webp'), 512)
js = ''
for f in ['regles.js', 'niveaux.js', 'jeu.js']:
    t = (R / 'dezz' / f).read_text(); noms = re.findall(r'^export (?:const|function) (\w+)', t, flags=re.M)
    t = re.sub(r'^import .*?;\n', '', t, flags=re.M); t = re.sub(r'^export ', '', t, flags=re.M); t = re.sub(r"new URL\('[^']*', import\.meta\.url\)\.href", "''", t)
    js += (f'const {{ {", ".join(noms)} }} = (() => {{\n{t}\nreturn {{ {", ".join(noms)} }}; }})();\n' if noms else f'(() => {{\n{t}\n}})();\n')
h = (R / 'dezz.html').read_text()
h = re.sub(r'<link rel="(manifest|apple-touch-icon|preconnect|stylesheet)"[^>]*>\n', '', h); h = re.sub(r'<script src="[^"]*"[^>]*></script>\n', '', h); h = re.sub(r'<a class="pill" id="retour".*?</a>', '', h)
h = re.sub(r"  fetch\('/reseau/api/erreur'.*?catch\(e\)\{\} \}\n", "  }catch(e){} }\n", h, flags=re.S)
for n in ['menu', 'menu_p']: h = h.replace(f'url(dezz/img/{n}.webp)', f'url({images[n]})')
h = h.replace('src="dezz/img/amine_pousse.webp"', 'src="' + images['amine_pousse'] + '"')
h = re.sub(r'<script type="module" src="[^"]*"></script>', lambda m: '<script>\nwindow.DEZZ_IMAGES = ' + json.dumps({k: v for k, v in images.items() if not k.startswith('menu')}) + ';\n' + js.replace('</script', '<\\/script') + '</script>', h)
h = h.replace('</title>\n', '</title>\n<meta name="claude:search" content="Dezz (دزّ, pousse !) : jeu de casse-tête en français. On pousse des caisses de fruits et de sardines sur des ronds rouges dans un marché tunisien, genre Sokoban. 60 niveaux en 4 lieux, aide en 3 étapes, étoiles ; au doigt ou au clavier.">\n', 1)
assert 'import.meta' not in h and 'dezz/img/' not in h and '/reseau/' not in h
open(sys.argv[1], 'w').write(h); print(sys.argv[1], len(h) // 1024, 'Ko')
