# Fabrique jeux/les-ecuries.html (les Écuries pour toute la famille) à partir de essil/les-ecuries.html : python3 docs/ecuries/page-famille.py
import os
R = os.path.join(os.path.dirname(__file__), '../..')
s = open(os.path.join(R, 'essil/les-ecuries.html'), encoding='utf-8').read()
rep = [("<title>Les Écuries d'Essil</title>", "<title>Les Écuries de la famille</title>"),
  ("/* Les Écuries d'Essil : un club hippique.", "/* Les Écuries de la famille : la même page que essil/les-ecuries.html (même code essil/ecuries/, mêmes sauvegardes), ouverte à tous.\n   Les Écuries d'Essil : un club hippique."),
  ("url(ecuries/img/", "url(../essil/ecuries/img/"),
  ('<a class="pill" href="./" aria-label="Retour à l\'espace d\'Essil">←</a>', '<a class="pill" href="../" aria-label="Retour à l\'accueil">←</a>'),
  ("<h1>Les Écuries <span>d'Essil</span></h1>", '<h1>Les Écuries <span id="owner">de la famille</span></h1>'),
  ('src="ecuries/', 'src="../essil/ecuries/')]
for a, b in rep:
    assert a in s, a
    s = s.replace(a, b)
open(os.path.join(R, 'jeux/les-ecuries.html'), 'w', encoding='utf-8').write(s)
print('jeux/les-ecuries.html refaite')
