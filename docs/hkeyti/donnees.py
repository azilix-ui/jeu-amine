"""Hkeyti (حكايتي) : fabrique jeux/hkeyti/donnees.js (les décors, les objets, les personnages, la boutique).
   python3 docs/hkeyti/donnees.py   (lit le catalogue de Ma maison dans jeux/ma-houma.html : KAT_L)"""
import os, re, json, subprocess
ICI = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(ICI))

# les objets : le catalogue de Ma maison (KAT_L de ma-houma.html, lu par node)
h = open(os.path.join(R, 'jeux', 'ma-houma.html'), encoding='utf-8').read()
i = h.index('const KAT_L = ['); j = h.index('];', i)
src = h[i + len('const KAT_L = '):j + 1]
kat = json.loads(subprocess.check_output(['node', '-e', 'process.stdout.write(JSON.stringify(eval(require("fs").readFileSync(0, "utf8"))))'], input=src.encode()).decode())
CATS_OBJ = {'salon':'Salon', 'cuisine':'Cuisine', 'chambre':'Chambre', 'bain':'Salle de bain', 'jardin':'Jardin', 'mur':'Aux murs', 'plafond':'Au plafond', 'tunisie':'Tunisie',
            'enfants':'Jouets', 'ferme':'La ferme', 'noel':'Noël', 'souk':'Trésors du souk', 'couffin':'Le marché'}
PROPS = [[k[0], k[1], k[2], k[3]] for k in kat if k[2] in CATS_OBJ]
# les catégories gratuites ; les autres s'ouvrent à la boutique
GRATUITS = ['salon', 'cuisine', 'chambre', 'bain', 'jardin', 'mur', 'plafond', 'couffin']

# les décors : [id, nom, fichier (depuis jeux/), gratuit]
D = [
 ['classe', 'La classe', 'hkeyti/img/d_classe.webp', 1], ['parc', 'Le parc', 'hkeyti/img/d_parc.webp', 1], ['chambre', 'La chambre', 'hkeyti/img/d_chambre.webp', 1],
 ['foret', 'La forêt d\'Aïn Draham', 'hkeyti/img/d_foret.webp', 1], ['espace', 'L\'espace', 'hkeyti/img/d_espace.webp', 0], ['desert', 'Le Sahara la nuit', 'hkeyti/img/d_nuit.webp', 0],
 ['mariage', 'La fête de mariage', 'hkeyti/img/d_mariage.webp', 0], ['aeroport', 'L\'aéroport', 'hkeyti/img/d_aeroport.webp', 0], ['theatre', 'Le petit théâtre', 'hkeyti/img/menu.webp', 1],
 ['cafe', 'Le café', 'houma/lieux/bg_cafe.webp', 1], ['ecole', 'La cour de l\'école', 'houma/lieux/bg_ecole.webp', 1], ['souk', 'Le souk', 'houma/lieux/bg_souk.webp', 1],
 ['plage', 'La plage', 'houma/lieux/bg_plage.webp', 1], ['boulangerie', 'La boulangerie', 'houma/lieux/bg_boulangerie.webp', 0], ['hammam', 'Le hammam', 'houma/lieux/bg_hammam.webp', 0],
 ['port', 'Le port de pêche', 'houma/lieux/bg_port.webp', 0], ['fete', 'La fête foraine', 'houma/lieux/bg_fete.webp', 0], ['tapis', 'Le souk des tapis', 'houma/lieux/bg_ktapis.webp', 0],
 ['makroud', 'La pâtisserie', 'houma/lieux/bg_kmakroud.webp', 0], ['bassins', 'Les bassins de Kairouan', 'houma/lieux/bg_kbassins.webp', 0], ['bir', 'Bir Barouta', 'houma/lieux/bg_kbir.webp', 0],
 ['d_salon', 'Le salon de Dar Yasmine', 'houma/lieux/dar_salon.webp', 1], ['d_cuisine', 'La cuisine', 'houma/lieux/dar_cuisine.webp', 1], ['d_patio', 'Le patio', 'houma/lieux/dar_patio.webp', 1],
 ['d_terrasse', 'La terrasse', 'houma/lieux/dar_terrasse.webp', 0], ['d_bain', 'La salle de bain', 'houma/lieux/dar_bain.webp', 0], ['d_dodo', 'La chambre des parents', 'houma/lieux/dar_chambre.webp', 0],
 ['ecurie', 'L\'écurie', '../essil/khayl/img/bg_ecurie1.webp', 0], ['carriere', 'La carrière', '../essil/khayl/img/bg_carriere.webp', 0], ['pre', 'Le pré', '../essil/khayl/img/bg_pre4.webp', 0],
 ['sidibou', 'Sidi Bou Saïd', 'yajour/img/pano-sidibou.webp', 1], ['carthage', 'Carthage', 'yajour/img/pano-carthage.webp', 0], ['djerba', 'Djerba', 'yajour/img/pano-djerba.webp', 0],
 ['eljem', 'El Jem', 'yajour/img/pano-eljem.webp', 0], ['kairouan', 'Kairouan', 'yajour/img/pano-kairouan.webp', 0], ['sahara', 'Le Sahara', 'yajour/img/pano-sahara.webp', 0],
 ['tabarka', 'Tabarka', 'yajour/img/pano-tabarka.webp', 0], ['tozeur', 'L\'oasis de Tozeur', 'yajour/img/pano-tozeur.webp', 0], ['medina', 'La médina', 'jasmin3/m6/fond.webp', 0],
 ['ferme', 'La ferme', 'houma/reel/f-enclos.webp', 0], ['jardin', 'Le jardin', 'houma/reel/a-jardin.webp', 1], ['cartes', 'Le café des cartes', 'chkobba/img/monde-tunis.webp', 0],
]
DECORS = [[a, b, c, bool(g)] for a, b, c, g in D]

# les personnages des autres jeux (PNJ) : [id, nom, voix, {pose: [fichier, cadres, cadre]}]
P = []
for k, n, v in [('hamadi', 'Si Hamadi', 'jon'), ('lamine', 'Am Lamine', 'jon'), ('fethi', 'Fethi', 'jon'), ('mokhtar', 'Si Mokhtar', 'jon')]:
    P.append([k, n, v, 'chkobba', {'debout':['hkeyti/img/pnj_' + k + '_debout.webp', 1, 0], 'salut':['hkeyti/img/pnj_' + k + '_salut.webp', 1, 0]}])
for k, n, v in [('sonia', 'Sonia la monitrice', ''), ('karim', 'Karim le moniteur', 'jon'), ('leila', 'Leïla la monitrice', ''), ('hedi', 'Hédi le moniteur', 'jon')]:
    P.append([k, n, v, 'moniteurs', {'debout':['hkeyti/img/pnj_' + k + '_debout.webp', 1, 0], 'salut':['hkeyti/img/pnj_' + k + '_salut.webp', 1, 0]}])
for k, n, v in [('zamsalah', 'Am Salah', 'jon'), ('zbechir', 'Béchir le boulanger', 'jon'), ('zfatma', 'Khalti Fatma', ''), ('zhedi', 'Hédi le pêcheur', 'jon'),
                ('zleila', 'Leïla', ''), ('zmoncef', 'Moncef', 'jon'), ('ztaher', 'Taher le berger', 'jon'), ('zzohra', 'Zohra la potière', '')]:
    P.append([k, n, v, 'quartier', {'debout':['hkeyti/img/pnj_' + k + '_debout.webp', 1, 0], 'salut':['hkeyti/img/pnj_' + k + '_salut.webp', 1, 0]}])
for k, n in [('voleur', 'Le Voleur de Jasmin'), ('masques', 'L\'Homme aux Mille Masques'), ('pirate', 'Capitaine Barbe-Sel'), ('centurion', 'Le Centurion Rouillé'), ('golem', 'Le Golem d\'El Jem'),
             ('scorpions', 'La Reine des Scorpions'), ('sables', 'Le Seigneur des Sables'), ('ombre', 'L\'Ombre de Matmata'), ('crabe', 'Le Roi des Crabes'), ('fer', 'Le Roi de Fer')]:
    P.append(['m' + k, n, 'jon', 'mechants', {p: ['3arka/img/' + k + '-' + f + '.webp', 1, 0] for p, f in [('debout', 'face'), ('garde', 'garde'), ('victoire', 'victoire'), ('saut', 'saut'), ('tombe', 'ko'), ('lance', 'lance')]}])
for k, n in [('chameau', 'Le chameau farceur'), ('chevre', 'La chèvre au journal'), ('chat', 'Le chat et sa pelote'), ('mouette', 'La mouette gourmande'), ('ane', 'L\'âne têtu'), ('poussins', 'Les trois poussins')]:
    P.append(['f' + k, n, '', 'farceurs', {'debout':['houma/farceurs/' + k + '-anim.webp', 12, 0], 'bouge':['houma/farceurs/' + k + '-anim.webp', 12, 6]}])
PNJ = P

# la boutique : [id, nom, prix, rareté (pour le coffre), contenu]
B = []
for d in DECORS:
    if not d[3]: B.append(['d:' + d[0], 'Décor : ' + d[1], 20, 'commun'])
for c in CATS_OBJ:
    if c not in GRATUITS: B.append(['o:' + c, 'Objets : ' + CATS_OBJ[c], 40, 'rare'])
for g, n, prix, r in [('chkobba', 'Les joueurs de Chkobba', 60, 'rare'), ('moniteurs', 'Les moniteurs de Khayl', 60, 'rare'), ('quartier', 'Les gens du quartier', 60, 'rare'),
                      ('mechants', 'Les méchants de 3arka', 90, 'epique'), ('farceurs', 'Les farceurs de Ma Houma', 80, 'epique')]:
    B.append(['p:' + g, 'Personnages : ' + n, prix, r])
for a, n, prix, r in [('bonnet', 'Le bonnet de Noël', 20, 'commun'), ('casquette', 'La casquette', 20, 'commun'), ('paille', 'Le chapeau de paille', 20, 'commun'),
                      ('noeud', 'Le nœud papillon', 30, 'rare'), ('couronne', 'La couronne d\'or', 120, 'legendaire')]:
    B.append(['a:' + a, 'Accessoire : ' + n, prix, r])
out = '// fabriqué par docs/hkeyti/donnees.py\nexport const CATS_OBJ = ' + json.dumps(CATS_OBJ, ensure_ascii=False) + ';\nexport const GRATUITS = ' + json.dumps(GRATUITS) + \
  ';\nexport const PROPS = ' + json.dumps(PROPS, ensure_ascii=False) + ';\nexport const DECORS = ' + json.dumps(DECORS, ensure_ascii=False) + \
  ';\nexport const PNJ = ' + json.dumps(PNJ, ensure_ascii=False) + ';\nexport const BOUTIQUE = ' + json.dumps(B, ensure_ascii=False) + ';\n'
open(os.path.join(R, 'jeux', 'hkeyti', 'donnees.js'), 'w', encoding='utf-8').write(out)
print(len(PROPS), 'objets,', len(DECORS), 'décors,', len(PNJ), 'personnages,', len(B), 'à la boutique')
