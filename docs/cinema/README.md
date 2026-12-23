# Cinéma Jasmin : « Les Aventuriers du Jasmin » (`/dessinanime/`)

Commencé avec Codex (22 et 23/12), repris par Claude le 23/12 (demande du papa).

| Épisode | Images | État |
|---|---|---|
| 1 Sidi Bou Saïd, 2 Carthage | Higgsfield (MAGI-2, 35 à 37,5 crédits la scène de 15 s) | en ligne (derja et français d'origine) |
| 3 Tozeur | ComfyUI (scène 1 faite le 23/12) | scènes 2 à 7 à faire |
| 4 El Jem | – | scénario et phrases prêts |

## Les pages
- `index.html` : le cinéma (films entiers). `voix.html` + `studio.js` : **« Nos voix en derja »**, enregistrer chaque réplique des 4 épisodes et l'entendre dans le film. `lecteur.js` : film muet + fond sans voix + une voix par réplique. `repliques.js` : tous les textes et leurs moments dans le film.
- `film.php` : sert les films rangés dans `cinema-jasmin/` (hors du site public) ; y ajouter le nom de chaque nouveau fichier. `api/cinema_voix.php` : les voix (`famille-data/cinema-voix/tn|fr|ar/`).
- `depot.php` + `depot.json` : déposer films et fonds depuis l'onglet ComfyUI (chaque morceau vérifié par son empreinte ; `depot.py` à lancer sur le PC) ; et une voix ElevenLabs par son adresse (`{id, l, url}`).
- Fonds des épisodes 1 et 2 : musique et bruits séparés des voix avec le modèle MDX de `CinemaJasmin/pilote/mdx.onnx`.

## Faire une scène avec ComfyUI (15 à 18 s, environ 30 min de calcul)
1. **Images** FLUX.2 klein 1280 × 720 (6 pas), 3 essais par plan, avec les visages de Carthage en référence : `input/cj_amine.png`, `cj_salma.png`, `cj_duo.png`, `cj_famille.png`. Toujours écrire « exactly the same face as the reference », « gentle colours, not oversaturated ».
2. **Films** Wan 2.2 832 × 480, 81 images, 4 étapes lightx2v (environ 4 min le plan). Ne jamais écrire « his sister off screen » : le modèle ajoute une personne ; dire « one single boy alone, the background stays empty ». Pour qu'il parle toute la phrase : « talks the whole time, his mouth opening and closing on many words ».
3. **Agrandir** : `ImageUpscaleWithModel` avec `video3.pth`, mélangé à moitié avec l'agrandissement simple (sinon des contours noirs), puis 25 images par seconde : `ep3s1.sh`.
4. **Voix** ElevenLabs v4 : Amine = Lulu, Salma = Lucie, la même voix en français et en arabe littéraire.
