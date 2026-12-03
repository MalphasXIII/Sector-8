# Sector 8

- `game/` : sources du jeu. `bash build.sh` assemble `index.html` (fichier unique jouable hors ligne).
- `catalog/` : catalogue JSON des assets graphiques (`data/`) et scripts qui le génèrent (`src/`).
- `assets/` : images finales réduites (64/128/256). `assets/raw/` : originaux 1024, ignorés par Git.

## Retraitement des assets

`python3 tools/process_assets.py` (dépendances : `pip install pillow numpy scipy`) lit `assets/originals/` (1024 px),
retire le fond (moyenne des 4 coins + flood-fill), réduit aux tailles du catalogue et quantifie à 16 couleurs.
Sortie dans `assets/final/`. Options : `--only <texte>`, `--category icon|portrait|building`, `--sheet` (planches d'aperçu), `--help`.

## Intégration des images dans le jeu

1. `python3 tools/process_assets.py` : originaux (1024 px) → `assets/final/`.
2. `python3 tools/build_atlas.py` : `assets/final/` → planches `assets/atlas/*.png` + `game/assets.js` (base64 + coordonnées).
3. `cd game && bash build.sh` : assemble `game/index.html` (fichier unique, ~2,7 Mo avec images).

Si `game/assets.js` est absent, le jeu se construit quand même et garde ses visuels d'origine (glyphes, identicônes).
Les images sont associées aux éléments du jeu par leur nom (ex. gang `LAB MEAT` → `portrait_gang_lab_meat`).

## Urban Identity

[Déroulé des règles, captures, compilation et résultats de Balance Lab](docs/urban-identity/README.md).
