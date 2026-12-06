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

- **Rendu = multiple entier de la taille finale** (`generation.scale_factor`) : 8× pour 32 à 128 px, 4× au-delà (bandeaux 256×64 rendus en 1024×256, scènes 320×180 en 1280×720, cartes 192×256 en 768×1024).
- **Réduction `mode`** (couleur dominante par bloc, au lieu de la moyenne de zone) : pas de teinte boueuse aux contours.
- **32 couleurs** (au lieu de 16), `despeckle` pour retirer les pixels isolés.
- **Prompts sans codes hexadécimaux de palette** : ils étaient dessinés comme des bandeaux de pastilles. Seule la couleur clé magenta du détourage reste en hexadécimal.
- **Icônes de glyphe sans tuile** : pas de plaque ni de cadre ; le cadre est du ressort de l'interface.

```
python3 tools/process_assets.py --resample mode --colors 32 --despeckle          # tout retraiter
python3 tools/process_assets.py --only action_ --resample mode --colors 32 --despeckle --sheet
```

Les catalogues v3 sont lus par `process_assets.py` (glob `assets_*.json`) avec leurs propres réglages (`downscale: mode`, 32 couleurs, `despeckle`).
Les icônes déjà correctes n'ont pas besoin d'être régénérées : leurs originaux 1024 px suffisent à un retraitement en 32 couleurs.
