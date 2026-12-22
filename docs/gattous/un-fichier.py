"""Gattous en un seul fichier, jouable hors ligne : python3 docs/gattous/un-fichier.py <sortie.html>
(cahier des charges du papa : « un fichier index.html complet, sans dépendances »). Enlève ce qui vient du site (familles, polices, appli)."""
import re, sys, pathlib
R = pathlib.Path(__file__).resolve().parents[2] / 'jeux'
h = (R / 'gattous.html').read_text()
js = ''
for f in ['reserve.js', 'regles.js', 'chats.js', 'refuge.js', 'jeu.js']:
    t = (R / 'gattous' / f).read_text(); t = re.sub(r'^import .*?;\n', '', t, flags=re.M); t = re.sub(r'^export ', '', t, flags=re.M)
    out = {'reserve.js': 'RESERVE', 'regles.js': 'NIVEAUX,niveau,geo,nouvelle,pose,note,photo,remet,doublons,gagne,verrou,indice,revele,depense,saine', 'chats.js': 'CHATS,tete,corps,dansCorps', 'refuge.js': 'COUSSINS,dessineRefuge', 'jeu.js': ''}[f]
    js += f'const {{{out}}} = (() => {{\n{t}\nreturn {{{out}}}; }})();\n' if out else f'(() => {{\n{t}\n}})();\n'
h = re.sub(r'<link rel="(manifest|apple-touch-icon|preconnect|stylesheet)"[^>]*>\n', '', h); h = re.sub(r'<script src="[^"]*"[^>]*></script>\n', '', h); h = re.sub(r'<a class="b" id="retour".*?</a>', '', h)
h = re.sub(r'<script type="module" src="[^"]*"></script>', lambda m: '<script>\n' + js.replace('</script', '<\\/script') + '</script>', h)
assert 'src="' not in re.sub(r'src="\$\{AV\}', '', h)
open(sys.argv[1], 'w').write(h); print(sys.argv[1], len(h) // 1024, 'Ko')
