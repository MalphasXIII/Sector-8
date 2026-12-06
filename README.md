<h1 align="center">SECTOR 8</h1>
<p align="center"><b>La ville qui a éteint ses lumières.</b><br>
Six overlords, une mégapole, un seul fichier HTML. Aucune installation, aucun compte, hors ligne.</p>

![Carte de Sector 8](docs/screens/02-carte.png)

## Le principe

Sector 8 est un jeu de stratégie cyberpunk au tour par tour, remake de *Chaos Overlords* (1996). Vous dirigez un overlord du crime. Chaque tour, vous donnez vos ordres, **tout le monde joue en même temps**, et tout se résout d'un coup : combats, rackets, recherche, descentes de police.

Vous recrutez des gangs, vous prenez la rue secteur par secteur, vous équipez vos hommes, vous achetez des technologies. Puis vous décidez qui devient votre allié, qui devient votre proie et qui vous trahira en premier.

## Pourquoi on y revient

**Un tour tient en une minute.** Une carte lisible d'un coup d'œil : la teinte de chaque case dit à qui elle appartient, les pastilles disent qui est en guerre, qui est en paix et qui est plus fort que vous. Toute la partie tient sur un seul écran, avec une carte que vous glissez et zoomez comme vous voulez.

**Chaque gang a une gueule.** Une vingtaine de gangs avec leur biographie, 4 emplacements d'équipement, des dés qui réussissent une fois sur trois, et une règle qui change tout : un squad qui encaisse plus de la moitié de sa Force en un seul coup meurt sur le coup. Pas de blessés héroïques.

**Les IA jouent le jeu, et elles jouent sale.** Huit tempéraments (spéculateur, pillard, comptable, technocrate, ombre, conquérant, retranché, opportuniste). Elles s'étendent vite, se vendent des secteurs, se rackettent, forment des coalitions contre celui qui domine.

**Les coups bas sont dans le manuel.**
- **Black ops** : brownout, coup de force, Datajack pour voler une technologie. Chaque opération risque de vous faire repérer.
- **Contrats Flatline** pour faire tomber un lieutenant adverse.
- **Dossiers noirs** : enquêter, faire fuiter, faire chanter, revendre ou enterrer.
- **Diplomatie** : paix, pactes, franchises, taxes de protection, ventes de territoire, trahisons. Un allié qu'on poignarde coûte cher en réputation.
- **ICE** : vos propres agents font du contre-espionnage et rendent les vols plus difficiles.

**Un conseiller de poche.** L'onglet Conseils fait le point à chaque tour : quel squad est sous-équipé, quel site influencer, qui menace vos secteurs, qui est votre meilleur chercheur. Il suggère aussi des ordres. Une fenêtre de 110 astuces vous explique le jeu au fil des tours, et chaque bouton a son infobulle.

| Recruter et équiper | Diplomatie et back-channels |
|---|---|
| ![Recrutement](docs/screens/05-recrutement.png) | ![Back-channels](docs/screens/04-back-channels.png) |

| La fiche d'un gang | Les conseils du tour |
|---|---|
| ![Fiche de gang](docs/screens/03-gang.png) | ![Conseils](docs/screens/07-conseils.png) |

## Six overlords

| Overlord | Spécialité |
|---|---|
| **Vous** | Polyvalence : recrutement −10 % |
| **Mother Cinder** | Industrie : équipement −15 %, recherche −10 % |
| **Pastor Sodium** | Influence +20 %, revenus −10 % |
| **Doc Rust** | Technologie : recherche +25 %, recrutement +10 % |
| **Saint Vat** | Récupération : soin +1, équipement +10 % |
| **Vantablack** | Furtivité +2, influence −15 % |

## Dix façons de gagner

| Mode | Objectif |
|---|---|
| Tuez-les tous | Être le dernier overlord debout |
| Big 40 | Tenir 40 secteurs |
| Siège | Tenir les QG de tous les rivaux |
| Élimination ciblée | Éliminer le rival désigné avant les autres |
| Big Man | Tenir les 4 secteurs centraux en même temps |
| Armageddon | Police brutale, tolérance −4 : plus de secteurs à la fin |
| Cupidité | Le plus de cash à la fin |
| Acceptation | Le plus de soutien à la fin |
| Pouvoir | Le plus de secteurs à la fin |
| Domination | Meilleur classement combiné (cash, secteurs, soutien) |

Deux cartes au choix (le Caire en secteurs hexagonaux, ou une grille carrée), cinq quartiers aux règles propres, et une sauvegarde automatique dans le navigateur, avec export en fichier.

## Jouer

1. Ouvrir [`game/index.html`](game/index.html) et cliquer sur l'icône de téléchargement (**Download raw file**).
2. Double-cliquer sur le fichier téléchargé : il s'ouvre dans Chrome, Firefox ou Safari.
3. Choisir son overlord, la carte et le mode de victoire, puis **Lancer la partie**.

L'onglet **Règles** explique tout, en jeu.

![Création de partie](docs/screens/01-setup.png)

---

## Sous le capot

Le jeu est écrit à la main en JavaScript, sans dépendance ni framework. `bash game/build.sh` assemble le fichier unique `game/index.html`.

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

`python3 tools/process_assets.py` (dépendances : `python3 install.py`, qui crée `.venv` et installe `requirements.txt` ainsi que Chromium pour les tests) lit `assets/originals/` (1024 px),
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
