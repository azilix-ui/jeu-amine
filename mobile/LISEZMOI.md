# L'appli Jasmin 2 (Android et iPhone)

Le jeu de `/jasmin-2/`, emballé avec Capacitor 9. Le jeu du site n'est pas modifié : `fabrique.mjs` prend `jasmin-2/index.html`, y branche les fichiers de `src/`, et s'arrête si un morceau du jeu a changé et ne se retrouve plus.

| Fichier | Rôle |
|---|---|
| `src/panneaux.js` | les textes des pancartes (deux par monde) et leur place |
| `src/boutique.js` | les montures payantes ; gratuits : à pied, le lion, le cheval Jasmin |
| `src/compte.js` | le compte facultatif, le classement, la partie en ligne, l'annonce des mises à jour |
| `src/joueurs.js` | les joueurs de l'appareil (surnom et âge) |
| `src/natif.js` | ce qui vient du téléphone : achats, voix, copie de sauvegarde |
| `../api/jasmin_mobile.php` | le serveur, public, avec sa base à part |

## Fabriquer

```
npm ci
npm run sync            # www/ puis les projets android/ et ios/
npm test                # l'appli dans un téléphone simulé (Playwright et PHP)
sh test/test-serveur.sh # le serveur seul
```

`node fabrique.mjs --essai` fait une version où la boutique fait semblant de vendre. **Ne jamais l'envoyer aux magasins.**
GitHub (`.github/workflows/appli-jasmin2.yml`) fabrique les deux applis à chaque envoi sur la branche `appli-jasmin-2` et les ouvre dans des téléphones simulés.

## Après un changement du jeu

1. `python3 docs/appli/pages.py`, puis `npm run sync` et `npm test`.
2. Augmenter la version : `package.json`, `versionCode` et `versionName` (`android/app/build.gradle`), `MARKETING_VERSION` et `CURRENT_PROJECT_VERSION` (projet iOS).

## Annoncer une mise à jour, vendre une pancarte

Sur le serveur, `famille-data/jasmin-mobile.json` :

```json
{
  "versions": { "android": { "numero": "1.1.0", "lien": "https://play.google.com/store/apps/details?id=com.missaouifamily.jasmin2", "nouveau": "deux mondes de plus" } },
  "panneaux": { "1": [ { "titre": "Nom du client", "texte": "Son message", "image": "data:image/webp;base64,…" } ] }
}
```

`panneaux` : numéro du monde dans le code (1 = Sidi Bou Saïd, voir `TEXTES` dans `src/panneaux.js`), une ou deux pancartes. L'image fait 396 × 152 pixels. La mention « Publicité » s'ajoute toute seule et la pancarte ne se touche pas.

## Les produits à créer dans Google Play et App Store Connect

Achat unique (non consommable), avec exactement ces identifiants :
`monture_panthere`, `monture_guepard`, `monture_sirocco`, `monture_tonnerre`, `monture_soleil`, `monture_domino`, `monture_noisette`, `monture_biscuit`, `monture_tornade`, `toutes_les_montures`.

Page de vie privée demandée par les magasins : `https://www.missaoui-family.com/api/jasmin_mobile.php?a=confidentialite`

## La clé Android

Elle n'est pas dans le dépôt, qui est public. La fabrique la lit dans `CLE_FICHIER`, `CLE_NOM` et `CLE_MOT_DE_PASSE`. Sans la même clé, une mise à jour ne s'installe pas par-dessus l'ancienne.
