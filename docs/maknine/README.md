# Maknine مقنين — les cerfs-volants de la médina

Jeu de casse-têtes physiques fait le 06/12/2026 d'après le cahier des charges du papa « Les Catapotes » (titre provisoire).
Le vent a coincé les cerfs-volants des enfants dans des échafaudages : un **vrai chardonneret** (*maknine* en tunisien) part d'une fronde en bois d'olivier pour les libérer. Le **pigeon** est l'oiseau lourd. Rien n'est repris d'un jeu existant : oiseaux, décors, sons, textes et niveaux sont à nous.

- Pour les enfants dès 7 ans (Amine y joue aussi, avec de l'aide), en solo, en français ; consignes lues à voix haute, commentaire en arabe par défaut (réglage 🗣️ : arabe, français, sans voix).
- iPad (Safari et Chrome), en portrait et en paysage, et ordinateur (souris, clavier).
- 12 niveaux, 3 lieux : **l'Atelier des potiers** (tirs directs), **le Souk aux tissus** (cascades, rampe), **les Terrasses** (tout ensemble).

## Les fichiers

| Fichier | Rôle |
|---|---|
| `jeux/maknine.html` | la page : accueil, carte des niveaux, jeu (Canvas 2D + boutons HTML), fenêtre de fin |
| `jeux/maknine/regles.js` | les règles sans DOM ni physique : traction → tir, boutons, étoiles, états de la manche, progression, sauvegarde |
| `jeux/maknine/monde.js` | la physique : le monde Matter.js, les matériaux, les pinces, la terre cuite qui casse, l'aperçu, la fin du tir, `Partie` et `rejoue` (sans interface) |
| `jeux/maknine/niveaux.js` | les 12 niveaux en données (pièces, pinces, oiseaux, seuils d'étoiles) et leurs **tirs de référence** |
| `jeux/maknine/jeu.js` | les doigts (Pointer Events + capture), les boutons, le clavier, le dessin, les sons Web Audio, les voix, la sauvegarde |
| `jeux/maknine/img/` | les images ComfyUI (FLUX.2 klein sur l'ordinateur du papa), fabriquées par `docs/maknine/build_images.py` |
| `lib/matter-0.20.0.min.js` | **Matter.js 0.20.0** (licence MIT : `lib/matter-LICENSE.txt`), copié dans le site : pas de CDN |

## La physique

- Matter.js 0.20.0, le même fichier dans la page (`window.Matter`) et dans Node (`createRequire`).
- Pas fixe de 1/60 s, découpé en **4 sous-pas** : un oiseau à pleine vitesse ne traverse pas une planche de 12 unités (vérifié par les tests). La boucle de la page accumule le temps de l'écran et fait des pas fixes ; après une mise en arrière-plan, le temps écoulé n'est pas rattrapé.
- Monde de 1600 × 900 unités, sol à 820, la fronde au point (230, 610). L'échelle est gardée quand on tourne la tablette ; les coordonnées des doigts sont recalculées d'après la taille affichée ; la netteté suit la densité de l'écran.
- Matériaux : **roseau** léger (traits), **terre cuite** cassante au-delà d'un choc de 5,2 (petits points), **pierre** dense (briques). Les pièces `fixe` ne bougent pas ; la **rampe** fait rebondir.
- Une **pince** lâche son cerf-volant si elle est cognée (choc ≥ 3,2), si elle tombe au sol ou si elle sort de l'écran ; chaque cerf-volant n'est compté qu'une fois.
- Un tir se termine quand tout est calme pendant 0,6 s, ou au **plafond de 8 s** simulées (on fige alors ce qui bouge encore).
- L'aperçu (les points blancs) lance le même oiseau dans un petit monde vide avec le même moteur et le même pas : il est identique au vrai début du tir (testé).

## Les commandes

- **Au doigt ou à la souris** : saisir l'oiseau (zone large), tirer vers l'arrière (direction opposée au tir, la force suit la distance, cercle de limite visible), lâcher. Une traction trop petite, un geste interrompu par l'iPad, une rotation ou une mise en arrière-plan : l'oiseau revient, rien n'est consommé.
- **Boutons** : ⤴ ⤵ l'angle (2° par appui), ➕ ➖ la force (5 %), « Lancer ! ».
- **Clavier** : ↑ ↓ angle, ← → force, Espace ou Entrée pour lancer, R recommencer, M son, Échap carte.

## La sauvegarde

- Clé `maknine:v1:<Prénom>` dans `localStorage` (`{ meilleur: { id: étoiles }, son }`) ; si le stockage ne marche pas ou est abîmé, le jeu démarre quand même et garde la progression en mémoire.
- Si le site est là, elle part aussi sur le serveur de la famille (`Famille.track('maknine', …)`, `api/famille.php`) et revient sur une autre tablette (le meilleur des deux). Record de la famille : `Famille.score('maknine', 'etoiles', …)`.

## Les tests (tous passés le 06/12)

```sh
node docs/maknine/test-regles.mjs     # 41 : traction min/max, annulation sans consommation, 3 paliers d'étoiles, verrou pendant le vol,
                                      # défaite après le dernier tir, pince libérée une seule fois, terre cuite cassée et pierre intacte,
                                      # pas de traversée, aperçu = vrai tir, sauvegarde (reprise, abîmée, fusion), déterminisme
node docs/maknine/test-niveaux.mjs    # 117 : chaque niveau tient debout 8 s sans rien libérer, les tirs de référence gagnent avec 3 étoiles
python3 -m http.server 8792 &         # à la racine du dépôt
python3 docs/maknine/test-page.py     # Playwright, paysage et portrait, tactile : petit geste annulé, pointercancel, rotation,
                                      # vrai geste, boutons jusqu'à la victoire du niveau 1, déblocage, rechargement, clavier, pas de débordement
node docs/maknine/cherche.mjs [id]    # cherche des tirs gagnants sur les valeurs des boutons (pour un nouveau niveau)
```

## Ajouter un niveau

1. Une entrée dans `NIVEAUX` (`jeux/maknine/niveaux.js`) : `id`, `lieu`, `nom`, `aide`, `pieces` (aides `col`, `dalle`, `P`), `pinces` (aide `pince(x, dessus)`), `oiseaux`, `seuils`.
2. `node docs/maknine/cherche.mjs <id>` : il dit si le niveau tient debout, combien de premiers tirs gagnent, et donne des tirs gagnants à recopier dans `REF`.
3. Régler les seuils pour que les tirs de référence donnent 3 étoiles, puis `node docs/maknine/test-niveaux.mjs`.

## Publier

Comme tout le site : `sh docs/outils/version.sh`, commit, `git push` sur `main` (Hostinger se met à jour en 30 s à 1 min), vider le cache du CDN (connecteur Hostinger, `hosting_cache_clear`, scope `cdn`), puis ouvrir `https://www.missaoui-family.com/jeux/maknine.html` et jouer un niveau. **Publié le 06/12 à la demande du papa.**

## Reste à vérifier sur un vrai iPad

Le geste au doigt dans Safari et dans Chrome (moteur WebKit, pas testé ici : Playwright a tourné avec Chromium), la rotation pendant un geste, le premier son après le premier toucher, et la fluidité de la physique sur une vieille tablette.
