# Cinéma Jasmin : « Les Aventuriers du Jasmin » (`/dessinanime/`)

Commencé avec Codex (22 et 23/12), repris par Claude le 23/12 (demande du papa).

| Épisode | Images | État |
|---|---|---|
| 1 Sidi Bou Saïd, 2 Carthage | Higgsfield (MAGI-2, 35 à 37,5 crédits la scène de 15 s) | en ligne (derja et français d'origine) |
| 3 La rivière à l'envers de Tozeur | ComfyUI | en ligne le 25/12 (2:02) : français, arabe littéraire, et la derja enregistrée par la famille |
| 4 L'écho perdu d'El Jem | ComfyUI | en ligne le 25/12 (1:55), pareil |
| 5 La nuit des étoiles de Douz | ComfyUI, histoire écrite le 25/12 | en ligne le 25/12 (2:10), pareil ; derja à faire relire par la famille ; fin de la première saison |

## Les pages
- `index.html` : le cinéma (films entiers). `voix.html` + `studio.js` : **« Nos voix en derja »**, enregistrer chaque réplique des 5 épisodes et l'entendre dans le film. `lecteur.js` : film muet + fond sans voix + une voix par réplique. `repliques.js` : tous les textes et leurs moments dans le film.
- `film.php` : sert les films rangés dans `cinema-jasmin/` (hors du site public) ; y ajouter le nom de chaque nouveau fichier. `api/cinema_voix.php` : les voix (`famille-data/cinema-voix/tn|fr|ar/`).
- `depot.php` + `depot.json` : déposer films et fonds depuis l'onglet ComfyUI (chaque morceau vérifié par son empreinte ; `depot.py` à lancer sur le PC) ; et une voix ElevenLabs par son adresse (`{id, l, url}`).
- Épisodes 3 à 5 dans `index.html` : un seul film muet `epN.mp4` + `epN-fond.m4a` ; `lecteur.js` pose les voix. « بالتونسي » = la voix enregistrée dans le studio, sinon l'arabe ; dès qu'une phrase est enregistrée, elle passe dans le film (rien à refaire).
- `voix_ia.php` : POST `{id, l, essai}` → ElevenLabs v4 avec la clé du site ; ne dit que les phrases de `textes.json` (refait par `node docs/cinema/textes.mjs`). Pour refaire une phrase ratée : `essai` plus grand (5 au plus).
- `sons_depot.php` + `sons.json` : musiques et bruitages (faits avec le connecteur ElevenLabs, la clé du site n'en a pas le droit), rangés dans `famille-data/cinema-sons/`, lisibles depuis l'onglet ComfyUI.
- Fonds des épisodes 1 et 2 : musique et bruits séparés des voix avec le modèle MDX de `CinemaJasmin/pilote/mdx.onnx`.

## Faire une scène avec ComfyUI (15 à 18 s, environ 30 min de calcul)
1. **Images** FLUX.2 klein 1280 × 720 (6 pas), 3 essais par plan, avec les visages de Carthage en référence : `input/cj_amine.png`, `cj_salma.png`, `cj_duo.png`, `cj_famille.png`. Toujours écrire « exactly the same face as the reference », « gentle colours, not oversaturated ».
2. **Films** Wan 2.2 832 × 480, 81 images, 4 étapes lightx2v (environ 4 min le plan). Ne jamais écrire « his sister off screen » : le modèle ajoute une personne ; dire « one single boy alone, the background stays empty ». Pour qu'il parle toute la phrase : « talks the whole time, his mouth opening and closing on many words ».
3. **Agrandir** : `ImageUpscaleWithModel` avec `video3.pth`, mélangé à moitié avec l'agrandissement simple (sinon des contours noirs), puis 25 images par seconde : `ep3s1.sh`.
4. **Voix** ElevenLabs v4 : Amine = Lulu, Salma = Lucie, la même voix en français et en arabe littéraire.

## Faire un épisode entier (méthode du 25/12, environ 8 h de calcul pour 3 épisodes)
1. `repliques.js` : les textes (derja, français, arabe) ; `textes.mjs`, puis les voix avec `voix_ia.php`. Reporter leurs durées dans `V` de `montage.py`.
2. `plans.py` : tous les plans (image, mouvement, visages en référence) → JSON lu par l'onglet ComfyUI avec `comfy.js` (`__cj.img`, `__cj.vid`, `__cj.hd`). Références dans `input/` : `cj_amine`, `cj_salma`, `cj_duo`, `cjr_essil`, `cjr_imen2`, `cjr_anis`, `cjr_ie`, `cjr_pe`, `cjr_ia`, `cjr_fam` (tirées de Carthage), et les animaux `cjr_chamelon`, `cjr_hirondelle`, `cjr_fennec` : **faire d'abord un modèle de chaque animal**, sinon il change à chaque plan. 10 s par image, 4 min par film de 5 s, 30 s pour agrandir.
3. Regarder une planche contact (5 images par film) avant d'agrandir ; un plan refait se note dans `PRISE` de `montage.py` (nom, début, à l'envers).
4. `montage.py <N> <plans> <sons> <titres> <sortie> [image|son|tout]` : le film, le fond, et `moments<N>.json` ; `moments.py 3 4 5` les écrit dans `repliques.js`. `titres.py` : génériques bilingues. `fleur_etoiles.py` : le dernier plan de l'épisode 5.
5. Mise en ligne : `depot.py` (empreintes), pousser, puis envoyer par morceaux depuis l'onglet ComfyUI. Copier vers le PC **dans un zip coupé en parts de 20 Mo** : sinon une signature est ajoutée aux médias et les empreintes ne vont plus.
