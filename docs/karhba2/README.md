# Karhba 2 (كرهبة) : la course en 3D

Demandé par le papa le 23/12 : « une nouvelle version de Karhba, dans le même style, un peu plus réaliste et moderne, avec choix des voitures et modèles, mais dans le même esprit ; utilise ElevenLabs et ComfyUI ». La première Karhba reste en ligne, sans changement de style.

- **Page** : `jeux/karhba-2.html`. **Code** : `jeux/karhba2/` : `rendu.js` (la 3D, Three.js), `voitures.js` (les 8 modèles et les 10 peintures), `sons.js`, `jeu.js` (menus, garage, carte, commandes, voix, sauvegarde), `depot.php` + `son.php` (sons), `img/`, `3d/`.
- **Partagé avec la première** : `jeux/karhba/regles.js`, `circuits.js`, `parcours.js`, `rallye.js` et `api/karhba.php`. Un changement de règle vaut donc pour les deux jeux, et on peut faire le Grand Rallye ensemble, l'un sur Karhba, l'autre sur Karhba 2.
- **La Coupe des Aventuriers (24/12)** : 15 mondes de plus, seulement ici (`CIRCUITS2` dans `circuits.js`, numéros 26 à 40, deuxième onglet du menu, ouverte sans finir les 25). `niv` (0 à 24) donne la difficulté d'un monde : ne jamais ajouter de monde dans `CIRCUITS`, sinon la difficulté des anciens et les parcours du Grand Rallye changent. `obs` accepte aussi `cadeau`, `tremplin`, `fleche`, `mouton`, `poule`, `pasteque` (ils reviennent à chaque tour).
- **Les adversaires féroces (24/12, seulement dans la Coupe, `feroce`)** : `attaque()` et `colere()` dans `regles.js`. Par moments, un adversaire proche se met en colère (😤, klaxon, lumières rouges, cadre rouge sur la petite carte), se met à côté du joueur et le pousse vers le bord ; ceux qui sont loin derrière donnent des coups d'accélérateur. `P.rage` règle la force par enfant : Amine .35 (environ 1 poussée par course), Salma .65, Essil et les grands 1 (environ 3), conduite aidée .2. La bulle et la voiture géante protègent.
- **Pièges ajoutés** : `nid` (nid-de-poule, secoue la voiture) et `tonneau` (roule d'un bord à l'autre).
- **Ajouter un monde** : une ligne dans `CIRCUITS2`, le sol dans `SOLS` et l'horizon dans `HZ` (`rendu.js`), la photo `img/f_<id>.webp` (1536 × 448), son nom dans `karhbaCard` de `progression.html`, puis les deux tests. Décors : photos ComfyUI sur mesure (24/12) ; commandes dans `docs/karhba2/decors_coupe.js`, choix et conversion avec `python3 docs/karhba2/decors_coupe.py <dossier karhba5>`.
- **Sauvegarde** : `karhba2:<Prénom>` (`voit`, `coul`, `best`, `rallye`, `auto`, `aidee`, `t`). Les étoiles de la première Karhba comptent aussi pour ouvrir les voitures.

## Les voitures
| Modèle | Idée | Qualité | Étoiles |
|---|---|---|---|
| Foulla فلّة | petite citadine ronde | tourne très bien | 0 |
| Rih ريح | coupé sport | équilibrée | 0 |
| Jmal جمل | 4×4 du désert | roule bien hors de la route, glisse peu | 0 |
| Louage لواج | le taxi blanc à bande rouge | sage, bonne accélération | 0 |
| Jedda جدّة | la voiture de mamie, années 50 | glisse peu | 8 |
| Ramla رملة | buggy des dunes | hors de la route et virages | 20 |
| Barq برق | électrique | démarre très vite | 32 |
| Sqar صقر | bolide à aileron | la plus rapide | 45 |
| Taxi تاكسي | le taxi jaune (24/12) | bon partout | 0 |
| Taxi bleu التاكسي الأزرق | le louage avec une bande bleue (24/12 ; même fichier 3D, `bande` repeint la bande rouge) | bon départ, hors route | 0 |
| Camiouna كميونة | pick-up aux oranges (24/12) | hors de la route, glisse peu | 4 |
| Touktouk تكتك | petit tuk-tuk (24/12) | tourne le mieux | 14 |
| Nasr نسر | l'aigle du rallye (24/12) | bonne en tout | 60 |

Ajouter une voiture à couleur unique : `fixe` (nom de la peinture des vignettes) et `fixeT` (la phrase du garage). Photos du 24/12 : ComfyUI `karhba6/` (graines 9300 et 9400), entrées `k6_*.png`.

Les qualités passent par `o.voiture` dans `course()` (vitesse, accélération, virage, herbe, glisse). `node docs/karhba2/test-voitures.mjs` vérifie qu'on peut monter sur le podium partout avec chacune.

## Fabriquer une voiture (ComfyUI, PC du papa)
1. Photo FLUX.2 klein de trois quarts avant, peinture **bleu cobalt** (c'est ce bleu que le jeu remplace par la couleur choisie), sans marque ; puis `__edit` pour la **vue arrière** de trois quarts (c'est elle qu'on voit en course). Effacer les emblèmes (`cv2.inpaint`), refuser une forme trop proche d'une vraie voiture.
2. Graphe TRELLIS.2 / Pixal3D (onglet « cev3d » de ComfyUI) : image dans le nœud 122, `target_face_count` 60000, textures 2048, `target_resolution` 1152 : 6 à 12 minutes par voiture.
3. `python3 docs/karhba2/voiture.py <glb> jeux/karhba2/3d/<nom>.glb <longueur> 0 <largeur max>,<hauteur max>` : redresse (sol = les 4 roues, axe = symétrie), met à l'échelle, allège (24 000 triangles, environ 1 Mo).
4. Une ligne dans `voitures.js`, puis `SEUL=<nom> python3 docs/karhba2/vignettes.py vignettes`.

## Le dessin
- La route est une bande refaite à chaque image autour de la voiture (300 segments devant) : 1 unité des règles = 0,0046 m. Textures photo du sol par monde (`SOLS`), bordures, tunnel éclairé, portique de départ.
- Le ciel : la photo du monde sur une grande sphère ; `HZ` donne la hauteur de l'horizon dans la photo ; 6 mondes ont une deuxième photo de nuit (`n_*`) fondue pendant la course.
- Lumière selon l'heure (`LUM`), reflets du ciel sur la route mouillée, phares, feux arrière, pluie, neige, poussière, flammes du turbo, feux d'artifice.
- Si la tablette peine, la finesse baisse toute seule (`cadence`). Sans WebGL, la page propose la première Karhba.
- Dans les règles, deux voitures se touchent à 0,8 m : à l'écran elles sont écartées quand elles se suivent (dans `dessine`, « les autres voitures »).

## Images et sons
- `build_images.py` (décors, objets, sols), `vignettes.py` (vignettes et affiches, photographiées dans le jeu). Graines dans les en-têtes.
- 20 sons ElevenLabs dans `famille-data/karhba2-sons/` (6 moteurs en boucle, dérapage, turbo, choc, plouf, pluie, 3 klaxons, garage, passage, foule) et 2 musiques (course 60 s, garage 40 s). Le gravier est fabriqué par le navigateur. `sons.js` met tous les sons au même volume.
