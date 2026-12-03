# Sector 8

- `game/` : sources du jeu. `bash build.sh` assemble `index.html` (fichier unique jouable hors ligne).
- `catalog/` : catalogue JSON des assets graphiques (`data/`) et scripts qui le génèrent (`src/`).
- `assets/` : images finales réduites (64/128/256). `assets/raw/` : originaux 1024, ignorés par Git.

## Retraitement des assets

`python3 tools/process_assets.py` (dépendances : `pip install pillow numpy scipy`) lit `assets/originals/` (1024 px),
retire le fond (moyenne des 4 coins + flood-fill), réduit aux tailles du catalogue et quantifie à 16 couleurs.
Sortie dans `assets/final/`. Options : `--only <texte>`, `--category icon|portrait|building`, `--sheet` (planches d'aperçu), `--help`.
