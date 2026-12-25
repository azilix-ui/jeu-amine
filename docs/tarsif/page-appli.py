"""tarsif/index.html = Tarsif en application (adresse /tarsif/), fabriquée à partir de jeux/tarsif.html : python3 docs/tarsif/page-appli.py
Sans session, sans famille.js ni site.js : on choisit son joueur dans le jeu et les étoiles restent sur l'appareil.
À relancer après chaque changement de jeux/tarsif.html (docs/tarsif/test-horsligne.mjs vérifie qu'elle est à jour)."""
import re, sys, pathlib
R = pathlib.Path(__file__).resolve().parents[2]
def page():
    h = (R / 'jeux/tarsif.html').read_text(encoding='utf-8')
    def r(a, b):
        nonlocal h
        assert h.count(a) == 1, (h.count(a), a); h = h.replace(a, b)
    r('<meta charset="utf-8">\n', '<meta charset="utf-8">\n<base href="/jeux/">\n<!-- fabriquée par docs/tarsif/page-appli.py à partir de jeux/tarsif.html : ne pas modifier ici -->\n')
    r('href="/manifest.webmanifest"', 'href="tarsif/manifest.webmanifest"')
    r('<script src="/site.js" defer></script>\n', ''); r('<script src="../famille.js"></script>\n', '')
    h, n = re.subn(r'<script>window\.FAMILLE_HORS_LIGNE.*?</script>\n', '', h); assert n == 1
    h, n = re.subn(r'\s*<a class="pill" id="retour".*?</a>', '', h); assert n == 1
    h, n = re.subn(r'<a class="pill" id="installer".*?</a>', '<button type="button" class="pill" id="installer" hidden>📲 Installer Tarsif sur cet appareil</button>', h); assert n == 1
    r('<div id="modal"', '<dialog id="installerAide" aria-labelledby="installerTitre"><h2 id="installerTitre">📲 Installer Tarsif</h2><ol id="installerEtapes"></ol><button type="button" class="pill go" id="installerOk">J\'ai compris</button></dialog>\n  <div id="modal"')
    r('<script type="module" src="tarsif/jeu.js', '<script type="module" src="tarsif/appli.js"></script>\n<script type="module" src="tarsif/jeu.js')
    return h
if __name__ == '__main__':
    if '--verifie' in sys.argv: sys.exit((R / 'tarsif/index.html').read_text(encoding='utf-8') != page())
    (R / 'tarsif').mkdir(exist_ok=True); (R / 'tarsif/index.html').write_text(page(), encoding='utf-8'); print('tarsif/index.html fabriquée')
