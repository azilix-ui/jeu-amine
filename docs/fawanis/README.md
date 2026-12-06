# Fawanis فوانيس — la médina des lanternes

Jeu de déduction en famille, fait d'après le cahier des charges « La médina des lanternes » (06/12/2026).
La nuit tombe sur la médina : les **Gardiens** rallument les lanternes en faisant de petits jeux ; un **Farceur** caché fait semblant d'aider, endort les lanternes et bloque la roue de la fontaine. On se réunit, on discute avec des phrases toutes prêtes, on vote.

- De 4 à 8 joueurs, **chacun sur sa tablette** (iPad Safari ou Chrome), une partie privée avec un code de 4 lettres.
- Une **initiation** de 2 minutes, seul, qui marche même sans serveur (Nour, Yasmine et Farès s'y promènent).
- **🤖 Jouer contre l'ordinateur** (06/12, après la remarque de Salma « les personnages ne bougent pas, je suis toujours Gardien ») : 3 à 7 robots, et on choisit d'être Gardien, Farceur ou au hasard. Même arbitre que le serveur, mais dans la tablette (`jeux/fawanis/local.js`) : les robots marchent (chemins sur une grille de 20 unités), font leurs tâches sans se presser (la première après 60 à 120 s), endorment un Gardien seul s'ils sont le Farceur, bloquent la roue, signalent, sonnent la cloche quand ils sont sûrs ; en réunion ils disent où ils étaient (le Farceur ment), ce qu'ils ont vu, et votent d'après ce qu'ils ont vu et entendu (un robot qui a vu le Farceur endormir quelqu'un le dénonce ; un joueur qui dit « J'étais au Four » alors qu'un robot l'a vu ailleurs devient suspect). Endormi, on voit toute la médina. La partie attend tant que la fenêtre du rôle ou de l'aide est ouverte.
- Un bouton **❔ Comment jouer** (accueil et en haut de l'écran de jeu) et des étapes numérotées dans la fenêtre du rôle.
- Aucun personnage protégé : petits personnages en terre cuite dessinés par le jeu (couleur + motif), noms inventés.

## Les fichiers

| Fichier | Rôle |
|---|---|
| `jeux/fawanis.html` | la page : écrans Accueil, Salon, Jeu ; fenêtres du rôle, des petits jeux, de la réunion, de la fin |
| `jeux/fawanis/regles.js` | les règles sans dessin (carte, déplacement, postes, petits jeux, votes, fin de partie), importables en Node |
| `jeux/fawanis/local.js` | la partie contre l'ordinateur : l'arbitre recopié pour la tablette, les robots, leur mémoire et leurs messages |
| `jeux/fawanis/jeu.js` | le dessin (Canvas 2D), le joystick et le clavier, les sons (Web Audio), le commentaire (voix), le réseau, l'initiation |
| `api/fawanis_regles.php` | les **mêmes** règles en PHP (préfixe `fw_`), vérifiées identiques à celles du JS |
| `api/fawanis.php` | l'**arbitre** : un seul point d'entrée POST JSON ; tout ce qui compte se décide sur le serveur |
| `docs/fawanis/test-*.mjs`, `croise.*`, `test-*.py` | les tests (voir plus bas) |

## L'arbitre (PHP + SQLite)

- Base : `famille-data/fawanis.sqlite`, **à côté** de `public_html`, donc hors du site public (un redéploiement n'y touche pas). Elle se crée toute seule au premier appel. Il faut PHP 8 avec `pdo_sqlite` (déjà le cas sur Hostinger).
- L'API passe par la porte du site (`ga_garde_api()`), comme les autres jeux en ligne. Elle est aussi ouverte au laissez-passer d'un ami invité (`GA_PASSE_JEUX['fawanis']`).
- Requêtes : `cree`, `rejoint`, `etat` (avec la direction du joystick et une action `act` éventuelle). Chaque action porte un identifiant (`aid`) : la renvoyer deux fois ne la joue qu'une fois.
- Le serveur garde la position de chacun (vitesse limitée), vérifie les distances, les temps d'attente, les tours de réunion. Une action refusée revient avec une explication (`refus`) et l'état à jour.
- **Ce que voit chaque joueur est filtré** : un Gardien ne connaît jamais le rôle des autres ; on ne voit les joueurs que dans son champ de vue ; les votes restent cachés jusqu'au résultat.
- Limites : 20 créations et 60 entrées par 10 minutes et par appareil ; requêtes de 4 Ko au plus ; une salle sans nouvelles pendant 1 heure est effacée.
- Déconnexion : un joueur a **60 s** pour revenir (la tablette garde la salle en mémoire et y retourne toute seule). Après, il quitte la partie et ses lanternes sont redonnées aux autres.
- L'hôte qui ne donne plus de nouvelles pendant 15 s est remplacé par un autre joueur.
- **Revanche** : on rejoue avec le même code, les rôles sont retirés au sort.

### Les règles réglées dans le jeu

| | |
|---|---|
| Durée de la nuit | 6 minutes |
| Lanternes | 2 par Gardien, dans 2 lieux différents (18 postes dans 6 lieux) ; le Farceur reçoit 2 tâches factices |
| Petits jeux | carreaux (refaire un motif), lanterne (allumer dans l'ordre), fontaine (remplir sans déborder) |
| Farce (endormir un Gardien) | possible après 30 s de nuit, puis toutes les 45 s, à portée de main |
| Panne de la roue | toutes les 60 s au plus ; dure 25 s si personne ne répare |
| Réunion | 📣 Signaler un Gardien endormi (toujours possible), ou la cloche de la Place (une fois par joueur, 3 au plus, pas dans les 30 s qui suivent une réunion) |
| Réunion | 20 s de discussion (phrases toutes prêtes), 15 s de vote ; éjecté seulement s'il a plus de voix que « je passe » et que personne d'autre |

## Essayer chez soi

```sh
# depuis la racine du dépôt
FAWANIS_TEST=1 php -S 127.0.0.1:8791 -t .
# puis ouvrir http://127.0.0.1:8791/jeux/fawanis.html dans 4 onglets (ou 4 navigateurs)
```

- **L'initiation** : bouton « 🎓 Initiation ». Elle marche aussi sans PHP (`python3 -m http.server 8792`).
- **Une partie privée** : un onglet « Créer une partie », les trois autres « Rejoindre » avec le code. L'hôte lance quand tout le monde est prêt.
- En local, la porte du site n'existe pas : la page tourne sans elle.
- `FAWANIS_TEST=1` ajoute deux actions de test (avancer l'horloge, téléporter un joueur) et utilise une base à part (`fawanis-test.sqlite`). **Jamais sur le site.**

## Les tests (tous passés le 06/12)

```sh
node docs/fawanis/test-regles.mjs        # les règles : 4 473 vérifications
node docs/fawanis/croise.mjs             # JS et PHP donnent la même chose : 7 102 cas identiques (lance croise.php)
FAWANIS_TEST=1 php -S 127.0.0.1:8791 -t . &
node docs/fawanis/test-api.mjs           # l'arbitre : 65 vérifications (salle, refus, vote, fin, revanche, reconnexion…)
python3 docs/fawanis/test-partie.py      # Playwright, 4 tablettes : code faux, petit jeu, joystick tactile en portrait,
                                         # rotation, coupure réseau puis reprise, farce, signal, message, vote, fin, revanche
python3 -m http.server 8792 &
python3 docs/fawanis/test-initiation.py  # l'initiation jusqu'au bout
node docs/fawanis/test-solo.mjs          # 240 parties de robots : elles finissent, personne dans un mur, les deux camps gagnent (30 000 vérifications)
python3 docs/fawanis/test-solo-page.py   # contre l'ordinateur dans la page : rôle choisi, robots qui bougent, aide, réunion, fin, revanche (paysage et portrait)
```

## Publier (à faire seulement si le papa le demande)

Le cahier des charges laisse la publication hors de la mission : le papa a demandé la publication : **en ligne depuis le 06/12 (version 3.424)**.
Pour le mettre en ligne : `sh docs/outils/version.sh`, commit, `git push` sur `main` (Hostinger se met à jour en 30 s à 1 min), vider le cache du CDN (connecteur Hostinger, `hosting_cache_clear`, scope `cdn`), puis ouvrir la page en ligne et faire une partie à 4.

## Ce qui reste à vérifier sur de vraies tablettes

- Safari et Chrome sur iPad (moteur WebKit, pas testé ici : Playwright a tourné avec Chromium) : deux doigts en même temps (joystick + bouton), le zoom qui ne doit pas partir, le son après le premier toucher.
- Une tablette mise en veille puis rallumée en pleine partie (retour dans les 60 s).
- Une vraie partie à 4 ou plus sur le Wi-Fi de la maison, pour régler la durée de la nuit et le rythme des farces.
- Le commentaire en arabe et en français avec les voix ElevenLabs (le jeu appelle `speechSynthesis`, que `explorateur.js` envoie vers `api/voix.php` sur le site).
