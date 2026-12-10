"""10/12 : jeux/khayl.html = la page de Khayl pour Salma et Amine (et toute la famille), fabriquée à partir d'essil/khayl.html.
Même code et mêmes images (base /essil/) ; chacun a sa sauvegarde khayl:<Prénom>. Le bouton ⬅ ramène à l'accueil (donc à l'espace de l'enfant).
À relancer après chaque changement d'essil/khayl.html : python3 docs/khayl/page-famille.py"""
import os
R = os.path.join(os.path.dirname(__file__), '..', '..')
s = open(os.path.join(R, 'essil', 'khayl.html'), encoding='utf-8').read()
s = s.replace('<head>\n', '<head>\n<base href="/essil/">\n<!-- fabriquée par docs/khayl/page-famille.py à partir d\'essil/khayl.html : ne pas modifier ici -->\n', 1)
a = '<a class="pill" href="index.html" aria-label="Retour">⬅</a>'
assert a in s
s = s.replace(a, '<a class="pill" href="/" aria-label="Retour">⬅</a>')
open(os.path.join(R, 'jeux', 'khayl.html'), 'w', encoding='utf-8').write(s)
print('jeux/khayl.html fabriquée')
