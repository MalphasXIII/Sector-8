# Assets v3 : icônes à refaire, splash, nouvelles icônes, images de gang

Généré par `python3 catalog/src/build_v3.py` (330 assets, même schéma que les catalogues v1/v2).

| Fichier | Contenu | Nb |
|---|---|---|
| `catalog/data/assets_v3_redo_icons.json` | icônes défaillantes à régénérer (champ `metadata.redo_reason`, `metadata.replaces`) | 90 |
| `catalog/data/assets_v3_new_icons.json` | HUD, journal, ordres rapides, ressources, statuts, traits, glyphes de sites, ornements | 120 |
| `catalog/data/assets_v3_splash.json` | bandeaux d'onglets et de fenêtres, fonds de quartier, scènes, états vides, règles, astuces | 70 |
| `catalog/data/assets_v3_gang_art.json` | bandeaux d'archétype, cartes légendaires, portraits inconnus, humeurs d'overlord, blasons, silhouettes | 50 |
| `catalog/data/batch_v3.jsonl` | une ligne par asset pour le générateur | 330 |

Chaque asset porte `metadata.placement` : l'endroit de l'interface où il sera posé.

## Pipeline

- **Rendu natif à la taille finale** (`scale_factor` = 1, aucune réduction) : icônes, portraits et blasons en 128×128 ; splash à 128 de hauteur (bandeaux 512×128, scènes 224×128, états vides 168×128, largeur plafonnée à 512) ; silhouettes et cartes hautes à 128 de large. Les ornements filiformes (`deco_*`) gardent leur taille d'origine.
- Repli : `S8_NATIVE=0 python3 catalog/src/build_v3.py` régénère l'ancien lot (rendu 8×/4× puis réduction `mode`).
- **32 couleurs** (au lieu de 16), `despeckle` pour retirer les pixels isolés.
- **Prompts sans codes hexadécimaux de palette** : ils étaient dessinés comme des bandeaux de pastilles. Seule la couleur clé magenta du détourage reste en hexadécimal.
- **Icônes de glyphe sans tuile** : pas de plaque ni de cadre ; le cadre est du ressort de l'interface.

```
python3 tools/process_assets.py --resample box --colors 32 --despeckle          # tout retraiter
python3 tools/process_assets.py --only action_ --resample box --colors 32 --despeckle --sheet
```

Les catalogues v3 sont lus par `process_assets.py` (glob `assets_*.json`) avec leurs propres réglages (`downscale: mode`, 32 couleurs, `despeckle`).
Les icônes déjà correctes n'ont pas besoin d'être régénérées : leurs originaux 1024 px suffisent à un retraitement en 32 couleurs.
