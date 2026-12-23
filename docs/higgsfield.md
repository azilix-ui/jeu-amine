# Higgsfield : images et vidéos de la famille

Compte du papa (forfait **Plus**), relié à Claude par le connecteur MCP Higgsfield. Workspace `4e64cbea-0ec9-4fa0-a4ee-549fc3718306`. Préférence : pas de projet créé automatiquement.

## Règles

1. **Toujours donner le prix exact avant de générer** (`get_cost: true`), attendre l'accord, puis montrer le résultat avant de publier.
2. Envoyer seulement des **visages recadrés** (jamais une planche de photos d'identité avec numéros, ni un document scolaire).
3. Pas de personnage protégé ni de style nommé d'après une marque ; personnages et créatures originaux.
4. Télécharger les fichiers (domaines `d8j0ntlcm91z4.cloudfront.net`, `d2ol7oe51mr4n9.cloudfront.net`, `upload.higgsfield.ai` autorisés), les alléger (ffmpeg → `.webp` / `.mp4` 960 px) avant de les mettre sur le site, et copier les originaux PNG sur le PC.
5. Envoi d'une image de référence : `media_upload` → `curl -X PUT` → `media_confirm` (type image).

## Modèles utilisés

| Modèle | Usage | Prix constaté |
|---|---|---|
| `flux_3_image` (1k) | avatars, cartes, illustrations, avec images de référence (rôle `image_references`, jusqu'à 10) | 2 crédits / image |
| `seedance_2_5` (5 s, 720p, 16:9) | vidéos ; `mode: omni_reference` + `start_image` pour animer une image | 35 crédits / vidéo |

**Solde le 23/12 (0 h 50)** : 553 crédits (dont 423 dépensés le même soir hors de cette conversation : 12 vidéos MAGI-2, 2 Seedream) (formule Plus ; le papa a dit « j'ai des crédits, fais en autonomie » pour Gattous).

## Ce qui a été généré (790 → 505 crédits)

| Date | Quoi | Fichiers sur le site | Crédits |
|---|---|---|---|
| 01/11 | Cheval au pas, au trot, au galop (vidéos) | `salma/cheval/{pas,trot,galop}.mp4` + `-poster.webp` | 105 |
| 01/11 | Salma à cheval : 2 images (réaliste, dessin animé) + 2 vidéos ; son = sa vraie voix | `salma/cheval/salma-{realiste,cartoon}.mp4` | 74 |
| 01/11 | Avatars Essil, Salma, Amine | `jeux/avatars/{essil,salma,amine}.webp` | 6 |
| 01/11 | Cartes légendes des enfants (×3 légendes) | `jeux/avatars/<enfant>-{dragon,licorne,phenix}.webp` | 18 (une relance gratuite) |
| 01/11 | Avatars Anis, Imen | `jeux/avatars/{anis,imen}.webp` | 4 |
| 02/11 | Cartes légendes d'Anis et Imen + illustration Ludo (famille autour du plateau) | `jeux/avatars/{anis,imen}-*.webp`, `jeux/avatars/ludo-famille.webp` | 14 |
| 02/11 | 15 cartes illustrées de l'Ardoise magique (un serpent par skin) + Amine devant son ardoise (écran d'accueil) | `jeux/cartes/<skin>.webp`, `amine/ardoise-amine.webp` | 32 |
| 02/11 | Cartes rares : 4 mythiques (Amine, Salma, Essil, les 3 ensemble) + 4 secrètes | `jeux/cartes/{alphabet,polyglotte,hydre,aurore,tonnerre,arclune,tresor}.webp` | 16 |
| 02/11 | Illustration de Grimpe-Glace (la famille saute dans la tour de glace, les 5 avatars en référence) | `jeux/avatars/grimpe-glace.webp` | 2 |
| 04/11 | La Légende du Jasmin : titre (la famille sur les toits de Sidi Bou Saïd, 5 avatars), 5 fonds de monde (21:9), le Scorpion d'Or | `jeux/jasmin/{titre,monde1…5,boss}.webp` | 14 |
| 05/11 | La Légende du Jasmin : 4 nouveaux fonds de monde (21:9, `flux_3_image`) : médina de Tunis, Carthage, Djerba, Matmata (jobs 18469668…, 379786bb…, 4a552b16…, a1aa2957…) | `jeux/jasmin/monde6…9.webp` | 8 |
| 05/11 | La Légende du Jasmin : 4 fonds de plus (21:9, `flux_3_image`) : Tabarka, El Jem, Chott el-Jérid, Lézard Rouge (jobs 9f3b5685…, f6f2202d…, 1c4d4753…, 7bbe527c…) | `jeux/jasmin/monde10…13.webp` | 8 |
| 05/11 | Mascottes de La Légende du Jasmin : Nour (garçon, jasmin à l'oreille) et Farès (jeune homme) (jobs 77ea6059…, ee81e6cb…) | `jeux/avatars/mascotte-{nour,fares}.webp` | 4 |
| 05/11 | Mascotte fille Yasmine (job 34da25b6…) | `jeux/avatars/mascotte-yasmine.webp` | 2 |
| 09/11 | Salma's Weather Station : 14 images (la même maison sous chaque temps et à chaque saison, 1:1) + image d'accueil (Salma présentatrice, avatar en référence, 16:9) (`flux_3_image`) | `salma/meteo/*.webp` | 30 |
| 09/11 | Salma's Weather Station : 47 voix anglaises (`seed_audio`, voix **Raina** `1c3a4775-9afb-52c1-a2bf-b6543231a9a1` choisie par le papa, `speech_rate` −15, mp3), découpées et rognées | `salma/meteo/voix/*.mp3` | ~8 |
| 09/11 | La Légende du Jasmin : 6 fonds (21:9) : Kairouan, Ksar Ouled Soltane, Ichkeul, Tamerza, aqueduc de Zaghouan (+ un Sidi Bou Saïd non utilisé : ce monde existait déjà) | `jeux/jasmin/monde14…18.webp` | 12 |
| 09/11 | Vidéo 1 d'Essil « La clôture des chèvres » : 12 images 9:16 + voix off française (Elodie, refaite en wav car le mp3 coupait les fins) | PC : `videos temple\perimetre-cloture-des-chevres.mp4` | ≈ 44 |
| 09/11 | Essais de 6 voix françaises (ElevenLabs, MiniMax) puis toute la voix off de la vidéo 1 avec **Céline** | `essil/videos/perimetre.mp4` | ≈ 8 |
| 09/11 | Épisode 2 d'Essil « Carreler la cuisine de mamie » (l'aire) : 11 images 9:16 + 14 phrases de Céline | `essil/videos/aire.mp4` | ≈ 27 |
| 10/11 | English Garden de Salma : 171 phrases enregistrées (anglais **Raina** `seed_audio` en wav ; français d'Ollie refait avec **Céline**), découpées en clips | `salma/english/voix/*.mp3` | ≈ 17 |
| 10/11 | Épisodes 3, 4, 5 d'Essil (le piège du fermier, le bassin de Kairouan, le minaret) : 27 images 9:16 `flux_3_image` + 33 phrases de Céline | `essil/videos/{piege,volume,angles}.mp4` | ≈ 72 |
| 10/11 | L'Atelier du Jasmin : 19 paysages au trait (4:3 ; Sidi Bou Saïd refait une fois, le premier était sorti en couleurs), 9 costumes au trait (3:4), 1 essai, l'image d'accueil (16:9) (`flux_3_image`) + 10 consignes de Julian (2 prises ElevenLabs) | `jeux/atelier/*.webp`, `jeux/atelier/voix/*.mp3` | ≈ 62 |
| 10/11 | Jasmin : l'image d'accueil animée (la famille saute, boucle de 5 s ; `kling3_0`, mode std, sans son, même image au début et à la fin pour boucler) | `jeux/jasmin/titre.mp4` | 7,5 |
| 10/11 | L'Atelier du Jasmin, suite : 20 dessins au trait (14 animaux de la ferme, 6 paysages), 47 modèles en couleur (un par dessin : `flux_3_image` avec le trait en `image_references`, consigne « Color this exact coloring page. Keep exactly the same drawing… bright cheerful flat colors »), 3 consignes de Julian | `jeux/atelier/{a-*,p-*,m-*}.webp`, `jeux/atelier/voix/{animaux,modele,envoyer}.mp3` | 134,75 |
| 11/11 | L'Atelier du Jasmin : 3 consignes de Julian pour le puzzle (`text2speech_v2`, `variant: elevenlabs` obligatoire) | `jeux/atelier/voix/{puzzle,puzzle-go,puzzle-bravo}.mp3` | ≈ 0,3 |
| 11/11 | Pas à pas · Les fractions : 27 images 9:16 (`flux_3_image`) + 33 phrases de Céline (une par prise) + 9 prises groupées non utilisées | `essil/videos/fractions-*.mp4` | ≈ 67 |
| 11/11 | Les Écuries d'Essil : 12 races, 10 robes, 8 outils de pansage, le filet, la selle, l'image d'accueil (`flux_3_image`) + 3 refaites (selle sortie avec un pommeau western, cure-pied sorti sans crochet) | `essil/ecuries/img/*.webp` | 72 |
| 11/11 | Médina Express : 8 têtes vues de dos (`flux_3_image`, 1:1, l'avatar en référence, « same character… seen exactly from behind… The face is not visible at all ») ; essai de corps animé pour Essil : 1 image de dos en course sur fond vert + 1 vidéo `kling3_0` std 3 s sans son (6,5 crédits : 2 l'image + 4,5 la vidéo) | `jeux/avatars/*-dos.webp`, `jeux/medina/corps-essil.webp` | 34 |
| 11/11 | Médina Express, corps animés : 7 images de dos sur fond vert (14), 23 vidéos `kling3_0` std 3 s sans son à **4,5 crédits** (103,5 : course, saut, accroupi pour 8 personnages), 44 planches habillées `flux_3_image` à 2 crédits (88 : 40 tenues, 1 essai, 3 astronautes refaits sans vrai gain). Planche verte envoyée par `media_upload`, `aspect_ratio: auto` ; l'image revient en 976 × 1065, poses et places conservées | `jeux/medina/corps-*.webp` (48), scripts `docs/medina-corps/` | 205,5 |
| 11/11 | Médina Express, le policier : 1 image de dos sur fond vert (`flux_3_image`, l'image de départ d'Anis en référence pour le style et la pose, job `d7005857-e7c7-44ce-bb08-b86bdfe06f7a`) + 1 vidéo de course `kling3_0` std 3 s | `jeux/medina/policier.webp` | 6,5 |
| 11/11 | Jasmin 2, héros de profil : 8 images debout de profil sur fond vert (16), 8 vidéos de course (36), 8 vidéos de saut **non utilisées** (36 : la tête sort du cadre), 1 course refaite pour Nour (4,5 : le mot « treadmill » avait fait apparaître un tapis de course) | `jeux/jasmin2/corps-*.webp` (8), script `docs/jasmin2-corps/sheet2.py` | 92,5 |
| 11/11 | Jasmin 2, face, soupir et tenues : 8 images de face (16), 8 retouches « soupir » à partir de l'image de face (16), 40 planches habillées (80 ; 1 échec non facturé, relancé). Consigne des tenues : « keep the same 24 figures (side views facing right, and front views in the last row)… » ; l'astronaute des 3 mascottes garde une combinaison crème | `jeux/jasmin2/corps-*.webp` (48) | 112 |
| 11/11 | Jasmin 2, créatures : 4 images 1:1 sur fond vert (scorpion, crabe de face, mouette, Scorpion d'Or ; 8) + 6 vidéos `kling3_0` std 3 s 1:1 (marche du scorpion, du crabe, vol de la mouette, boss qui fonce, sonné, qui lance ; 27). Toutes réussies du premier coup | `jeux/jasmin2/{scorpion,crabe,mouette,scorpion-or}.webp` | 35 |
| 11/11 | Jasmin 2, chat, grenouille, cigogne : 3 images 1:1 (6) + 3 vidéos `kling3_0` std 3 s (13,5), réussies du premier coup | `jeux/jasmin2/{chat,grenouille,cigogne}.webp` | 19,5 |
| 11/11 | Jasmin, formule mixte : 5 images (10 : faucon, chauve-souris de face, hérisson en deux vues dans une image 16:9, cactus sur fond bleu, poisson) + 2 vidéos de vol (9). Une image du poisson refusée à tort par le filtre (« nsfw », non facturée) : relancée sans le mot « plump » | `jeux/jasmin2/{faucon,chauve-souris,herisson,herisson-boule,cactus,poisson}.webp` | 19 |
| 11/11 | Jasmin, 3 mondes et l'ivrogne : 3 décors 21:9 (6, avec `monde7.webp` envoyé comme référence de style, media `0ec6927f-7085-40e5-84df-b9f01a9a5d20`), l'ivrogne en deux poses dans une image 16:9 (2), la chèvre (2), le poulpe (2) | `jeux/jasmin/monde19-21.webp`, `jeux/jasmin2/{ivrogne,chevre,poulpe}.webp` | 12 |
| 11/11 | Jasmin, 3 décors de plus 21:9 (Bizerte, Testour, Monastir), même référence de style | `jeux/jasmin/monde22-24.webp` | 6 |
| 10/11 | La Planète des Nombres (Amine) : 8 aliens (2 refaits pour être bien originaux : le vert à un œil et le rose à grandes oreilles rappelaient des personnages connus), soucoupe, décor et accueil (`flux_3_image`, fond blanc détouré par remplissage depuis les bords) ; voix de Julian : les nombres de 0 à 59 en 6 prises de dix (« Zéro. Un. … Neuf. Voilà. », découpées aux silences avec `split2.py`), « Soixante » et 19 consignes à part | `amine/nombres/*.webp`, `amine/nombres/voix/*.mp3` | 28 |
| 10/11 | Nouvel avatar de Salma : 3 propositions (`flux_3_image`, 1:1), références = 3 gros plans de son visage recadrés (sans le fond ni son frère) + l'avatar d'Essil pour le style ; choix 1 retenu (job 1960c07c…) | `jeux/avatars/salma.webp` | 6 |
| 10/11 | Salma refaite sur 9 images (retouche `flux_3_image` : 1re référence = l'ancienne image, 2e = le nouvel avatar ; consigne « Edit the first image. Keep everything exactly the same… Only change the girl… ») + vidéo d'accueil du Jasmin refaite (`kling3_0`, 5 s, std, sans son, même image au début et à la fin) | `jeux/avatars/salma-{dragon,licorne,phenix}.webp`, `ludo-famille`, `grimpe-glace`, `jeux/cartes/{verbes,hydre}.webp`, `jeux/jasmin/titre.{webp,mp4}`, `salma/meteo/titre.webp` | 25,5 |
| 10/11 | Têtes de profil pour le héros du Jasmin : 8 images (`flux_3_image`, 1:1, l'avatar en référence, « same character… clean side profile view… looking to the RIGHT ») | `jeux/avatars/*-profil.webp` | 16 |
| 11/11 | Têtes « soupir » du héros du Jasmin : 8 images (`flux_3_image`, 1:1, l'avatar en référence, « Exactly the same image… Only the expression changes: a funny bored sigh… ») — même cadrage que l'avatar, donc même réglage de tête | `jeux/avatars/*-soupir.webp` | 16 |
| 23/12 | Gattous, la démonstration : 3 films `seedance_2_6` de 6 s, 720p, sans son (la ligne, la colonne, le carré : le jumeau refusé ; 42 chacun) et 3 films `kling3_0` std de 5 s (l'arrivée, la fête, le coup de patte ; 7,5 chacun), réussis du premier coup. Images de départ ComfyUI dans `docs/gattous/images/`, importées par leur adresse GitHub (`media_import_url`) | `jeux/gattous/vid/*.mp4` | 148,5 |
| | **Total** (solde Higgsfield le 11/11 au soir : 1,1 crédit ; renouvellement vers le 7/12, les crédits non utilisés sont remis à zéro) | | **≈ 1 330** |

La carte mythique de Salma (`verbes`) a une crête de plumes qui rappelle une coiffe ; publiée telle quelle à la demande du papa (02/11).

Originaux PNG sur le PC : `OneDrive\Amine\grande section\avatars serpent legendes\` (avatars, cartes, illustration ; sous-dossier `cartes ardoise\` pour les cartes des skins et les cartes rares) et `OneDrive\Salma etude\video-cheval\` (vidéos de Salma).

## Identifiants à réutiliser (même visage, même style)

Avatars (à passer en `image_references` pour garder la ressemblance) :

| Personne | Job de l'avatar | Visage recadré (media) |
|---|---|---|
| Essil | `b227d137-954b-4b50-92b9-48d38093f44d` | `b9b454c0-6984-4a8f-8a58-65e1c6fb25d1` |
| Salma | `1960c07c-bf62-41bc-84bf-441acc842e25` (nouvel avatar du 10/11 ; l'ancien : `6f770cde-3515-4b15-a440-199ce7fa29b0`) | `9d549ae9-421c-4bc2-b097-f85bc5a05cbc` (et photo de la vidéo : `85b8bc08-b5b9-46ee-b7b9-bfcab9174a83`) |
| Amine | `5f2f13ce-4ac0-474e-a2f6-ac2c9009ec46` | `99a026b6-35df-49d8-8a73-04d6a5a2debb` |
| Anis | `89ebb3d9-6c6a-4e61-8ff4-79fd2ae7ce2c` | `be2d86c4-32d0-4204-ab4d-fce778095040` |
| Imen | `9a51905a-ec98-49a9-9a17-3fbf1f85ab10` | `fd516196-f994-4f02-8093-5c20cb0201b9` |

Tenues des avatars : Essil sweat bleu marine à étoile dorée (fond bleu-violet) ; Salma sweat rose zippé, cheveux lisses mi-longs (fond bleu-vert ; depuis le 10/11) ; Amine tee-shirt orange au petit dragon vert (fond violet-orange) ; Anis polo bleu col rose (fond vert sarcelle) ; Imen haut bordeaux, cheveux longs lisses (fond framboise-corail).

## Style des prompts qui marchent

- Avatars : « Stylized 3D animated-movie character portrait of the [âge] [girl/boy/man/woman] in the reference photo: keep face shape, eyes, eyebrows, hair recognizable… Head and shoulders, centered, facing camera. Plain smooth gradient background… Bright cheerful video game avatar, high quality render, no text. »
- Cartes légendes : « …the same [person] as the reference (same face, hair, outfit), proudly riding on the back of a giant friendly cartoon [snake-dragon doré / serpent licorne nacré arc-en-ciel / serpent phénix de feu]… raises one fist in victory… Trophy card composition, ornate thin golden frame… no text. » Format 4:3.
- Une génération peut échouer (statut `failed`) : relancer une fois, elle n'est normalement pas facturée ; vérifier le solde ensuite.
- Voix (`seed_audio`, 0,1 crédit la phrase) : pas plus de 3 ou 4 demandes à la fois (sinon erreur 429) ; une prise de plusieurs phrases séparées par des lignes vides se découpe aux silences, mais les petits mots enchaînés vite se découpent mal : une phrase par demande est plus sûr. **En mp3, les phrases de plus de ~6 s sont coupées à la fin : demander `format: wav`.** Une prise a été refusée deux fois (« nsfw ») sans raison : la refaire en phrases séparées.
- Vidéo (prix vérifiés le 09/11, clip 9:16 de 10 s) : Grok Imagine 1.5 Lite 10 crédits, Kling 3.0 sans son 15 (avec son 20), Wan 2.6 15, Seedance 2.5 70.
- Dessins à colorier (`flux_3_image`, 2 crédits) : « Simple children's coloring book page for a 5-year-old, strictly black and white line art, absolutely no color. [scène]. Bold thick uniform black outlines on a pure white background, only big simple closed shapes (about 40 areas), no tiny details, no texture, no shading, no gray, no hatching, no solid black areas, no text, no frame. » Ne pas écrire « white houses » ni « blue » : le dessin sort colorié. Pour un personnage : « Full body, front view, standing, centered… whole character visible from head to feet… hair is outlined, not filled ». Ensuite : niveaux de gris, contraste (70 → 190), WebP.
- Schémas à légender (filet, selle) : demander « no text, no labels », puis regarder l'image de près et vérifier chaque partie ; pour une selle anglaise, écrire « absolutely no horn » (sinon un pommeau western apparaît). Les numéros sont posés par nous (positions en %).
- Mascottes des invités (références) : Nour `29f9748f-b058-4efa-ac06-bffd967ba649`, Yasmine `f2eeda05-aedf-48d3-ad5d-999b40f59a3e`, Farès `bee2dfe5-42b3-46f9-a241-4ce1e94f010e`.
- Personnage animé à incruster (fond vert) : demander « perfectly flat solid pure green chroma key background, no shadow » pour l'image, puis en vidéo « runs in place… stays exactly centered… static locked camera… background stays flat green ». Le découpage du vert se fait bien (vert − max(rouge, bleu)).


## ComfyUI en local (depuis le 12/11) : la solution gratuite quand il n'y a plus de crédits

- **Où** : PC du papa (« laptopimen »), Comfy Desktop, RTX 5060 Laptop 8 Go, 32 Go de RAM. ComfyUI doit être ouvert, ainsi que l'application Claude.
- **Comment Claude s'en sert** : navigateur intégré de l'application Claude sur `http://127.0.0.1:8188` (`/prompt` pour lancer, `/queue`, `/history`, `/object_info`) ; fichiers par le dossier connecté `C:\Users\azili\AppData\Local\Comfy-Desktop\ComfyUI-Shared` (`input`, `output` ; les gros lots passent en zip). Une image de `output` se recharge avec `nom.png [output]`. Le shell du PC ne joint pas ComfyUI (seul le navigateur intégré le peut).
- **Modèles installés** : Wan 2.2 image vers vidéo 14B (haut et bas bruit) + accélérateurs lightx2v 4 étapes, VAE wan 2.1, encodeur umt5 ; Wan 2.2 5B ; **FLUX.2 klein 4B** (`flux-2-klein-4b-fp8`, `qwen_3_4b`, `flux2-vae`, 12,5 Go, téléchargés le 12/11 avec l'accord du papa par le gestionnaire de ComfyUI : `POST /v2/manager/queue/install_model` puis `/v2/manager/queue/start`). **TRELLIS.2 + Pixal3D** (image → modèle 3D texturé, 19/11, accord du papa : `trellis_2_int8_convrot`, `pixal3d_int8_convrot`, VAE forme et texture, `dino_v3_L_naf_fp32`, `moge_2_vitl_normal_fp16`, `birefnet`, environ 8 Go ; pour les types inconnus du gestionnaire, il faut `save_path` = le nom du dossier, sinon le fichier n'arrive pas). Le graphe vient du modèle « Pixal3D & TRELLIS.2: Image to Model » : `app.loadGraphData(modèle)` puis `app.graphToPrompt()` donne la version API (environ 7 min par modèle). **23/12, Karhba 2** : 8 voitures faites ainsi (`docs/karhba2/README.md`) ; partir d'une vue de trois quarts **arrière** si l'objet est surtout vu de dos ; le modèle sort penché, `docs/karhba2/voiture.py` le redresse et l'allège (60 000 → 24 000 triangles, 1 Mo).
- **Vitesses mesurées** : vidéo Wan 480 × 832, 33 images, 4 étapes : environ 75 s ; image FLUX.2 klein (texte ou retouche, 4 étapes) : 4 à 10 s.
- **Ce que ça fait bien** : faire bouger un personnage ou une créature existants (s'asseoir, courir, nager), changer une tenue en gardant le visage, créer un objet isolé sur fond uni. Demander un fond uni vert (bleu ou magenta si l'objet est vert) pour détourer.
- **Recettes** : graphes décrits dans le journal du 12/11 ; scripts `docs/houma/entree_comfy.py`, `build_assis.py`, `build_tenues.py`, `detoure.py`, `docs/jasmin2-corps/objets_comfy.py`, `bande_comfy.py`.
- **Règle** : gratuit, donc pas de prix à annoncer ; mais tout **téléchargement de modèle** se demande au papa (nom, source, taille).

### Nuit du 12 au 13/11 : Ma maison
- 81 meubles/objets (texte → image, FLUX.2 klein 4B, 4 étapes, ~20 s chacun avec la file pleine) : prompt « Photorealistic studio product photo of … straight front view … isolated on a flat uniform pure green background » (fond bleu pour ce qui est vert ou blanc : plantes, dinosaure, tortue, lapin, toilettes, couscoussier, darbouka). Liste et prompts : `docs/maison/catalogue.py`.
- 20 textures 768 px (« Seamless flat texture photo, … ») rendues raccordables par miroir.
- Gestes : 5 retouches par personnage et par tenue (8 × 10 × 5 = 400 images) depuis l'image debout (`input/houma_<id>[_<tenue>].png` ou `output/houma2/<id>_<tenue>_00001_.png`), prompt « The same person with exactly the same face, hair, body and the same clothes, now … Full body visible … same size and same position in the frame … plain flat bright green background », graine 777. Le cadrage est bien gardé : le saut reste en l'air.
- Astuce : `POST /prompt` avec `"front": true` fait passer une image devant la file.

## ElevenLabs Sound Effects (depuis le 12/11) : les bruitages

- Compte ElevenLabs du papa, **formule Starter** (~6 $/mois, 30 000 crédits, usage commercial, pas de mention obligatoire). Il se connecte lui-même dans le navigateur intégré ; Claude n'entre jamais le mot de passe.
- Claude génère dans `elevenlabs.io/app/sound-effects` (modèle v3, durée auto, ambiances : boucle activée + 15 s), puis télécharge les 4 variantes en MP3 depuis l'onglet **Historique** (un fichier par variante, nommé `<20 premiers caractères du prompt>_#<n>-….mp3`, dans `Téléchargements` du PC ; copie dans `Téléchargements\sons-11labs\`).
- Liste des sons et prompts : `docs/sons/sons.json`. Préparation : `python3 docs/sons/prepare.py <dossier des mp3>` → `jeux/sons/<jeu>-<nom>.mp3` (mono, niveau égalisé, silences coupés, longueur plafonnée) + `jeux/sons/variantes/` + `choix.json`.
- Choix de variante : automatique (la plus proche d'une durée idéale), à corriger à l'oreille par le papa sur `jeux/sons/ecoute.html` (« pièce 3 » → mettre 3 dans `docs/sons/choix.json` et relancer).
- 1re session (12-13/11) : 34 sons × 4 variantes = 136 fichiers.
- 2e session (13/11, nuit) : 24 ambiances du Jasmin (`jasmin-amb-1` à `24`, boucle + 15 s, prompts dans `docs/sons/sons.json`) ; 2 à 5 variantes selon les mondes.
### 13/11 (après-midi) : Jasmin 3 et Ma Houma
- Les aides ComfyUI sont maintenant écrites dans `docs/comfy/aides.js` (à recoller dans l'onglet 127.0.0.1:8188 si la page est rechargée) : `__t2i`, `__edit`, `__assis` (Wan 2.2), `__fpb`, `__q`.
- Jasmin 3 : 7 images par monde × 23 (fond 1792×768, décor du milieu 1536×640 détouré, 4 textures 768, pics détourés). Fond bleu pour le décor des mondes 2, 4, 10, 15, 17, 18, 19, 21, 23 et pour les pics des mondes 2, 14, 15, 16, 17, 19, 23.
- Ma Houma : 32 tenues debout + 32 yeux fermés + 32 vidéos assises (Wan) + 160 gestes ; Imen en sport refaite en violet (le vert clair partait au détourage). 62 décorations, dont 20 arabesques et graffitis.


## ElevenLabs : les voix de « Je lis ! » (14/11)
- Le papa n'a plus de crédits Higgsfield : les voix se font avec son compte ElevenLabs Starter (30 000 crédits par mois ; 31 291 restants le 14/11 à 1 h).
- **Voix** : **Lulu - Je lis (Amine)**, créée avec *Voice Design* (description : jeune femme française joyeuse, voix de dessin animé pour enfants, articulation claire ; 171 crédits) ; **Olivier - Eccentric and Aged** (acteur français, vieux personnage de dessin animé) et **Jon - Le Narrateur Cinématique** (voix française douce pour histoires d'enfants), ajoutées depuis la bibliothèque (gratuites). Philippine et Darling ont un **tarif personnalisé** (0,25 $ / 1000 crédits facturés par leur auteur) : non ajoutées.
- **Méthode sans téléchargements** : page Text to Speech, modèle Eleven v4 ; une phrase par génération, tapée par un petit script dans l'éditeur ; le son arrive dans la page (lecteur `data:audio/mpeg`) et il est rangé dans la base du navigateur (IndexedDB `jelis`), puis **envoyé directement au site** par la page elle-même (`fetch` vers `amine/lire/depot.php`, protégé par un jeton dont seule l'empreinte SHA-256 est dans le dépôt public ; le jeton n'est gardé que dans la page de génération) : **aucun téléchargement à accepter**. Les sons sont rangés hors du site public dans `famille-data/lire-voix/<voix>/<clé>.mp3` (un redéploiement n'y touche pas, et pas dans le dépôt GitHub), servis par `amine/lire/son.php`, listés par `amine/lire/voix.php`. Le silence et le volume sont réglés à la lecture (Web Audio). Pour refaire un son : le régénérer dans la page et le renvoyer, il remplace l'ancien. Pour une nouvelle série de sons il faudra un nouveau jeton (en générer un, mettre son empreinte dans `depot.php`). 157 phrases par voix (≈ 930 caractères, chaque génération en donne 2 versions).

## ElevenLabs : les voix de « L'Épicerie de Lulu » (16/11, soir)
- Voix **Lulu - Je lis (Amine)**, page Text to Speech (Eleven v4) ; 145 sons (≈ 2 300 crédits ; 9 728 → environ 7 400 restants). Liste et clés : `EPICERIE_SONS()` dans `amine/epicerie-de-lulu.html`. Rangés avec ceux de Je lis dans `famille-data/lire-voix/lulu/` (294 sons en tout).
- **Nouveau jeton** pour `amine/lire/depot.php` (empreinte changée le 16/11 ; le jeton n'est gardé que dans la page de génération, jamais dans le dépôt).
- **Récupérer le son sans téléchargement** : la page reçoit le son soit en `data:audio/mpeg` (attribut `src` du lecteur), soit en morceaux MP3 par MediaSource (`SourceBuffer.appendBuffer`) ; un petit crochet sur ces deux chemins garde le son créé par la page (aucun en-tête ni jeton ElevenLabs n'est lu). On ne prend le son que lorsque le titre du lecteur du bas affiche la phrase demandée, et seulement les événements arrivés après le clic (sinon on récupère parfois le son d'avant).
- **L'onglet doit être au premier plan** : en arrière-plan, le navigateur ralentit les minuteries (une par minute) et la génération traîne ; les attentes passent par un petit Worker, qui n'est pas ralenti.

## ElevenLabs : l'anglais d'Ollie's House (16/11, soir)
- Voix **Alice - Clear, Engaging Educator** (voix de base ElevenLabs, accent britannique, `Xb7hH8MSUJpSbSDYk0k2`), choisie par le papa après un essai (90 crédits). 164 phrases et mots (≈ 2 900 crédits) : « The cat is under the table. », « There are three chairs. », les pièces, les meubles, les félicitations. Même méthode que l'Épicerie (page Text to Speech, envoi par `amine/lire/depot.php`, voix `ollie`).

## 14/11 (soir) : portraits de la famille avec ComfyUI
- Sources : photos et vidéos du papa dans `OneDrive\Amine\grande section\avatar\version2` (selfie d'Anis, Salma en rose, Essil, Amine dans les vidéos avec papa) ; images des vidéos tirées avec ffmpeg sur le PC ; visages recadrés dans `ComfyUI-Shared/input/v2/`. **Les photos ne sont jamais publiées.**
- Portrait : `__edit([visage], « Stylise <description> as a 3D animated family movie character, staying very close to the real person: keep the exact same warm olive-tan North African (Tunisian) skin tone…, head and shoulders, plain <couleur de l'enfant> background »)`. Sans la phrase sur le teint, la peau sort trop claire (essai v2). Choix du papa : v2 Salma, v3 Essil et Amine.
- Coloriage : 1) personnage en couleur, en pied, style livre de coloriage (`__edit` sur une toile 768×1024 avec le portrait en haut) ; 2) le même en noir et blanc (« all colours removed… only clean thick black outlines ») ; seuil à 150 pour un noir et blanc pur.
- Affiche : `__edit` avec 6 images (toile 896×1152 + 5 portraits, 0,45 Mpx chacun, toile à 1,1 Mpx), tenues décrites une à une sinon Imen disparaît ou change de robe ; graine 8484 retenue ; titre posé ensuite (Playwright, police Bricolage Grotesque).
- Mur : `__t2i` 1600×704 « empty cork noticeboard in a sky-blue wooden frame on a whitewashed Tunisian wall, bougainvillea », graine 8080.


## 14/11 (nuit) : Jasmin · Stage 2, monde 1 avec ComfyUI
- Images fixes (FLUX.2 klein, `__t2i`, préfixe `s2/m1_<nom>`) : photo de ruelle de la médina (`fond`), façades (`maisons`, fond vert), textures carrées `t_mur` (mur à la chaux), `t_fissure` (enduit fissuré), `t_planche` (planches turquoise), `t_dessus` (tuiles vertes : on garde la bande de tuiles), objets sur fond vert (caisse, ballon rond en cuir, pierre, clé, levier, grille, porte verrouillée, porte de sortie, échelle, sac), ennemis de profil sur fond vert 832 × 480 (garde en jebba et chéchia, chien, vieux marchand avec une orange). La pierre grise a des reflets verts : `build_m1.py` la découpe en ovale.
- Animations (Wan 2.2 image → vidéo, aide `__anim`) : le garde qui marche, le chien qui court, le marchand qui lève l'orange (il ne la lance pas vraiment : la bande suit l'aller-retour du bras). Les images fixes sont copiées dans `input/s2_<nom>.png` avant.

## 17/11 (nuit) : Khyout et Yajour avec ComfyUI, la voix arabe
- **Khyout** (préfixe `kh/`, graines 7101-7106) : atelier de tissage de Kairouan (1792×1024 et 1024×1792), pelote de laine grise (fond vert, teinte par le jeu), planche de noyer, brin de laine torsadé sur fond noir (1536×256 → bande de 768×48, le noir devient transparent), pont de pierre vu de dessus. `docs/khyout/build_images.py`.
- **Yajour** (préfixe `yaj/`) : 3 panoramas 1792×768 (graines 8101-8103), 3 sols, 9 matières (`m_*` ; `m_terre` a donné une jarre : on en garde le milieu comme texture), le chaton (fond bleu), la rosace de zellige. Héros : `__edit` de `input/houma_<id>_super.png` (« the same person … superhero costume with cape, now … ») en 5 poses (dos, vol, joie, oups, face). **Leçon** : une cape verte part avec le fond vert, et sur fond bleu c'est le costume violet qui part ; Amine, Anis, Imen, Essil et Farès ont donc une **cape rouge** (« but now with a bright RED cape », graine 4244, préfixe `r_`). `docs/yajour/build_images.py`.
- **ElevenLabs** : essais en derja de 4 voix tunisiennes (Adel, Salim, Yasmin, Wajdi : 83 crédits chacun) puis de **Mohammad - Warm Arabic** en arabe standard (101 crédits) : c'est elle que le papa a choisie (« sans l'accent tunisien »). Ajoutée à « Mes voix » depuis la bibliothèque (pas de tarif personnalisé).

- **23/12** : Karhba 2 : 25 bruitages (2 à 10 crédits l'un, environ 125 en tout) et 2 musiques (450 + 300 crédits) par le connecteur ElevenLabs ; rangés par le serveur (`jeux/karhba2/depot.php`), sans téléchargement.
- **19/11 (nuit)** : Concours en vrai : 18 bruitages ElevenLabs (17 crédits chacun, environ 306) + une musique de 30 s (900 crédits), par le connecteur ElevenLabs. Récupération : la page du son (elevenlabsusercontent.com) rassemble tous les MP3 en un seul fichier téléchargé dans `Téléchargements` du PC (ce téléchargement-là a demandé une validation au papa : à éviter, ou le prévenir avant).
