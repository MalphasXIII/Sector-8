# Sector 8

Remake cyberpunk d'un jeu de stratégie de 1996 (*Chaos Overlords*) : six overlords se disputent une mégapole, secteur par secteur. Vous recrutez des gangs, prenez le contrôle des quartiers, faites de la recherche, rackettez, trahissez, et tentez d'être le dernier debout ou le premier à remplir un objectif de victoire. Tour par tour, ordres simultanés, IA adverse comprise.

![Carte](docs/screens/02-carte.png)

## Jouer

Aucune installation. Le jeu tient dans **un seul fichier HTML**, hors ligne :

1. Ouvrir [`game/index.html`](game/index.html), cliquer sur **Download raw file** (icône de téléchargement en haut à droite).
2. Double-cliquer sur le fichier téléchargé : il s'ouvre dans le navigateur (Chrome, Firefox, Safari).
3. Choisir son overlord, la carte et le mode de victoire, puis **Lancer la partie**. L'onglet **Règles** explique tout en jeu.

La partie est sauvegardée automatiquement dans le navigateur.

| Création de partie | Recrutement et commandement |
|---|---|
| ![Setup](docs/screens/01-setup.png) | ![Recrutement](docs/screens/05-recrutement.png) |

| Fiche de gang (biographie au survol du portrait) | Classement |
|---|---|
| ![Gang](docs/screens/03-gang.png) | ![Classement](docs/screens/06-classement.png) |

## Ce qu'il y a dedans

- **Un gang par secteur contrôlé, pas plus.** On garde ceux qu'on a en trop, mais on ne peut plus en embaucher. Les pots-de-vin coûtent de plus en plus cher quand on les répète dans un même secteur.
- **Lisibilité** : la teinte de chaque case indique son propriétaire, la guerre ou la paix et une estimation de puissance militaire s'affichent pour chaque faction, le panneau de droite se replie ou passe à gauche, chaque bouton a une infobulle, et une fenêtre de 110 conseils (un nouveau par tour) explique le jeu.
- **Conseils d'ordres** : le bouton Conseils propose des ordres (influence sur les sites libres, attaques seulement contre les factions en guerre).
- **Sauvegarde** : automatique dans le navigateur, avec un export en fichier JSON (bouton ⭳ en haut à gauche).

- **Gangs et équipement** : une vingtaine de profils, 4 emplacements d'objets, recherche technologique, armures de mouvement, amplificateurs à double attaque.
- **Combat sans pitié** : un squad touché de plus de la moitié de sa Force en une attaque meurt sur le coup.
- **10 modes de victoire**, six overlords, deux cartes, huit profils d'IA (greedy, raider, economist, scientist, stealth, conqueror, turtle, balanced).
- **Diplomatie et back-channels** : paix, guerre, pactes, franchises, taxes de protection, vente de secteurs, trahisons, coalition contre l'hégémon.
- **Black ops** : Brownout, Coup de force, Datajack, avec risque d'être repéré. **Contrats Flatline** pour éliminer un lieutenant adverse. **Dossiers noirs** : enquêtes, leak, shakedown, revente ou purge. La **street cred** dépend de la réputation et de la puissance militaire.

![Back-channels](docs/screens/04-back-channels.png)

## Développement

`bash game/build.sh` assemble `game/index.html`, le fichier unique jouable hors ligne.

**Structure de `game/`**

| Élément | Rôle |
|---|---|
| `engine.js` | règles : carte, tours, combats, économie, équipement, victoire |
| `diplo.js` | diplomatie, dossiers, black ops, contrats |
| `ai.js` | profils et décisions des IA |
| `bios.js`, `tips.js` | biographies des gangs, conseils du jeu |
| `data.min.json`, `names.json` | gangs, objets, sites |
| `ui/` | interface, assemblée dans l'ordre de `ui/ORDER` : `page.*.html` (squelette), `style/*.css`, `js/*.js` (cœur et widgets, état et sauvegarde, ordres, prévisions, coque et HUD, carte, panneaux, onglets, déroulement du tour, recherche, conseils, rapport) |
| `assets.js` | images en base64 (généré par `tools/build_atlas.py`) |

**Tests**

- `node --test tests/*.test.js` : moteur, diplomatie, IA, rythme, abus (`exploits.test.js` : pompes à cash, ordres mal formés, fuzz d'actions) ;
- `SECTOR_CHROMIUM=<chrome> python3 tests/browser_smoke.py` : parcours complet de l'interface ;
- `SECTOR_CHROMIUM=<chrome> python3 tests/browser_monkey.py` : clics aléatoires, invariants vérifiés à chaque pas (`MONKEY_STEPS` pour la durée) ;
- `node tools/balance-lab.js --games 24 --seed 8000 --modes dom,greed` : simulations d'équilibrage entre IA.

**Règles anti-abus** : prix d'équipement plancher à 60 % du prix de base (revente à 50 %), ordres et propositions diplomatiques validés dans le moteur, extorsion limitée à 25 % des revenus de la cible et unique par couple.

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
