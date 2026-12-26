"""Les applis à installer /zarbia/ et /karhba-2/, fabriquées à partir de jeux/zarbia.html et jeux/karhba-2.html : python3 docs/appli/pages.py
Fabrique aussi la liste des fichiers à garder pour le mode avion (jeux/appli/<jeu>.json) : elle est faite toute seule à partir des dossiers.
À relancer après CHAQUE changement de ces deux jeux (fichier ajouté, page modifiée) ; « --verifie » dit si c'est à jour (docs/appli/test-appli.mjs le fait).
Tarsif a sa propre fabrique : docs/tarsif/page-appli.py."""
import json, re, sys, pathlib
R = pathlib.Path(__file__).resolve().parents[2]
AIDE = '''<dialog id="installerAide" class="apDialogue" aria-labelledby="installerTitre"><h2 id="installerTitre">📲 Installer {nom}</h2><ol id="installerEtapes"></ol><button type="button" class="oui" id="installerOk">J'ai compris</button></dialog>\n'''
BOUTON = '<button type="button" class="pill" id="installer" hidden>📲 Installer {nom} sur cet appareil</button>\n  <div id="offline" role="status"></div>'
TETES = [f'jeux/avatars/reel/{n}.webp' for n in 'essil salma amine anis imen nour yasmine fares'.split()]
POL = lambda *l: [f'jeux/{p}.woff2' for p in l]
JEUX = {
  'zarbia': dict(nom='Zarbia', titre='Zarbia · tisse ta zarbia !', page='zarbia', html='jeux/zarbia.html', dossier='zarbia', fond='#3a2418', theme='#b0462a',
    retour=r'<a class="pill" href="\.\./".*?</a>', sons="[{url:'/jeux/zarbia/son.php',liste:true},{url:'/jeux/houma/son.php',noms:['noelzar1','grelot1','hoho1','feux1','gel1','aimant1']}]",
    changes=[('id="ensemble">🧶 Jouer ensemble (en ligne)<', 'id="wifi">📡 Deux appareils, même Wi-Fi (essai)<')],
    dossiers=['jeux/zarbia'], fichiers=TETES + ['lib/qr/qrcode-generator-2.0.4.js', 'lib/qr/jsqr-1.4.0.min.js'] + POL('tarsif/polices/baloo-2-latin-600-normal', 'tarsif/polices/baloo-2-latin-800-normal', 'tarsif/polices/nunito-latin-700-normal', 'tarsif/polices/nunito-latin-800-normal')),
  'karhba2': dict(nom='Karhba 2', titre='Karhba 2 · la course en 3D', page='karhba-2', html='jeux/karhba-2.html', dossier='karhba2', fond='#0b1220', theme='#0b1220',
    retour=r'<a class="pill" href="\.\./".*?</a>', sons="[{url:'/jeux/karhba2/son.php',liste:true}]", changes=[('En ligne avec la famille, ou seul.', 'Contre cinq voitures.')],
    dossiers=['jeux/karhba2'], fichiers=TETES + [f'jeux/avatars/{n}.webp' for n in 'essil salma amine anis imen'.split()] + [f'jeux/karhba/{n}.js' for n in 'regles circuits parcours rallye'.split()]
      + ['lib/three-0.170.0.module.min.js', 'lib/three-addons/GLTFLoader.js', 'lib/three-addons/BufferGeometryUtils.js'] + POL('tarsif/polices/lalezar-latin-400-normal', 'tarsif/polices/lalezar-arabic-400-normal', 'tarsif/polices/nunito-latin-800-normal', *[f'appli/polices/saira-latin-{k}' for k in ('600-normal', '700-normal', '800-normal', '800-italic')])),
}
def page(k):
    j = JEUX[k]; h = (R / j['html']).read_text(encoding='utf-8')
    def r(a, b):
        nonlocal h
        assert h.count(a) == 1, (k, h.count(a), a); h = h.replace(a, b)
    def e(a, b):
        nonlocal h
        h, n = re.subn(a, lambda m: b, h, flags=re.S); assert n == 1, (k, n, a)
    r('<meta charset="utf-8">\n', f'<meta charset="utf-8">\n<base href="/jeux/">\n<!-- fabriquée par docs/appli/pages.py à partir de {j["html"]} : ne pas modifier ici -->\n')
    r('href="/manifest.webmanifest"', f'href="{j["dossier"]}/manifest.webmanifest"'); r('href="/icons/apple-touch-icon.png"', f'href="{j["dossier"]}/icones/180.png"')
    r('name="apple-mobile-web-app-title" content="Missaoui"', f'name="apple-mobile-web-app-title" content="{j["nom"]}"')
    r('<script src="/site.js" defer></script>\n', ''); e(r'<link rel="icon"[^\n]*\n', f'<link rel="icon" href="{j["dossier"]}/icones/192.png">\n')
    e(r'<link rel="preconnect" href="https://fonts\.googleapis.*?rel="stylesheet"[^\n]*\n', '<link rel="stylesheet" href="appli/polices.css">\n<link rel="stylesheet" href="appli/appli.css">\n')
    e(j['retour'], ''); e(r'<a class="pill" id="installer".*?</a>', BOUTON.format(nom=j['nom']))
    for a, b in j['changes']: r(a, b)
    r('<script src="../famille.js"></script>\n', AIDE.format(nom=j['nom']) + f'<script>window.APPLI = {{ id:\'{k}\', nom:\'{j["nom"]}\', sons:{j["sons"]} }};</script>\n<script src="appli/famille-locale.js"></script>\n<script type="module" src="appli/appli.js"></script>\n')
    return h
def liste(k):
    j = JEUX[k]; L = [f'{j["page"]}/', 'jeux/appli/appli.js', 'jeux/appli/appli.css', 'jeux/appli/famille-locale.js', 'jeux/appli/polices.css', f'jeux/appli/{k}.json'] + j['fichiers']
    for d in j['dossiers']: L += [p.relative_to(R).as_posix() for p in sorted((R / d).rglob('*')) if p.is_file() and p.suffix != '.php' and p.name != 'couverture.webp']
    v = re.search(rf'src="{j["dossier"]}/(jeu\.js\?v=\d+)"', page(k)).group(1)
    L = [f'jeux/{j["dossier"]}/{v}' if x == f'jeux/{j["dossier"]}/jeu.js' else x for x in L]   # la page appelle jeu.js?v=… : c'est cette adresse qu'il faut garder
    for x in L: assert (R / x.split('?')[0]).exists() or x.endswith(('.json', 'manifest.webmanifest')) or x == f'{j["page"]}/', x
    return json.dumps({'fichiers': ['/' + x for x in dict.fromkeys(L)]}, ensure_ascii=False, indent=0) + '\n'
def manifeste(k):
    j = JEUX[k]; u = f'/{j["page"]}/'
    return json.dumps({'id': u, 'name': j['titre'], 'short_name': j['nom'], 'lang': 'fr', 'start_url': u, 'scope': u, 'display': 'standalone', 'background_color': j['fond'], 'theme_color': j['theme'],
      'icons': [{'src': f'icones/{n}.png', 'sizes': f'{n}x{n}', 'type': 'image/png'} for n in (192, 512)]}, ensure_ascii=False, indent=2) + '\n'
if __name__ == '__main__':
    faux = []
    for k, j in JEUX.items():
        for f, t in ((f'jeux/{j["dossier"]}/manifest.webmanifest', manifeste), (f'{j["page"]}/index.html', page), (f'jeux/appli/{k}.json', liste)):
            p, c = R / f, t(k)
            if '--verifie' in sys.argv: faux += [f] if not p.exists() or p.read_text(encoding='utf-8') != c else []
            else: p.parent.mkdir(exist_ok=True); p.write_text(c, encoding='utf-8'); print(f, 'fabriqué')
    if faux: sys.exit('à refaire : ' + ' '.join(faux))
