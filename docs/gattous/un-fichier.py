"""Gattous en un seul fichier, jouable hors ligne : python3 docs/gattous/un-fichier.py <sortie.html>
(cahier des charges du papa : « un fichier index.html complet, sans dépendances »). Enlève ce qui vient du site (familles, polices, appli)."""
import re, sys, pathlib
R = pathlib.Path(__file__).resolve().parents[2] / 'jeux'
h = (R / 'gattous.html').read_text()
js = ''
for f in ['reserve.js', 'regles.js', 'chats.js', 'refuge.js', 'demo.js', 'jeu.js']:
    t = (R / 'gattous' / f).read_text(); t = re.sub(r'^import .*?;\n', '', t, flags=re.M); t = re.sub(r'^export ', '', t, flags=re.M)
    t = t.replace("new URL('./img/', import.meta.url).href", "''").replace('style = { vrai:true }', 'style = { vrai:false }').replace("VID = 'gattous/vid/'", "VID = ''")   # chats dessinés, sans films
    out = {'reserve.js': 'RESERVE', 'regles.js': 'NIVEAUX,niveau,geo,nouvelle,pose,note,photo,remet,doublons,gagne,verrou,indice,revele,depense,saine', 'chats.js': 'CHATS,tete,corps,dansCorps,style,FORMES,imageCorps,imageToit', 'refuge.js': 'COUSSINS,dessineRefuge', 'demo.js': 'demonstration', 'jeu.js': ''}[f]
    js += f'const {{{out}}} = (() => {{\n{t}\nreturn {{{out}}}; }})();\n' if out else f'(() => {{\n{t}\n}})();\n'
h = re.sub(r'<link rel="(manifest|apple-touch-icon|preconnect|stylesheet)"[^>]*>\n', '', h); h = re.sub(r'<script src="[^"]*"[^>]*></script>\n', '', h); h = re.sub(r'<a class="b" id="retour".*?</a>', '', h)
h = re.sub(r'<script type="module" src="[^"]*"></script>', lambda m: '<script>\n' + js.replace('</script', '<\\/script') + '</script>', h)
h = h.replace('<button class="b" id="oStyle"></button>', '<button class="b" id="oStyle" hidden></button>'); assert 'import.meta' not in h and '<link rel="stylesheet' not in h
open(sys.argv[1], 'w').write(h); print(sys.argv[1], len(h) // 1024, 'Ko')
