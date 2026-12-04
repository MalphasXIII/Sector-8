# Refonte visuelle : diagnostic, recommandations, liste d'assets v2

État des lieux sur une partie à 28 tours (captures dans `screens/`), recommandations, puis catalogue de **206 assets** à générer (`catalog/data/assets_ui_*.json`, lot prêt à l'emploi dans `catalog/data/batch_ui_v2.jsonl`). Le catalogue v1 (291 assets : icônes, portraits, bâtiments) est déjà intégré ; la v2 comble ce qui manque.

## 1. Diagnostic

| Écran | Constat |
|---|---|
| **Carte** ![](screens/01-carte-t28.png) | Aplats de couleur semi-transparents par quartier, un liseré fin pour le propriétaire, 3 mini-bâtiments par secteur noyés dans le bruit. Aucune texture de sol, aucun fond (noir uni), aucun cadre. Un tiers de la carte affiche des « ?? » : du bruit, pas de l'inconnu. Le QG est un ⌂ minuscule, les squads des glyphes de 8 px, la police un ✖. On ne lit pas qui possède quoi à plus d'un écran de distance. |
| **Panneau gauche** | Liste d'overlords en rectangles plats, emblème de 16 px. Aucune trace des relations (paix, guerre, pacte) ni de la street cred. |
| **Onglets** ![](screens/02-tab-4-Back-channels.png) | 8 boutons identiques ; Back-channels n'a pas d'icône et passe sur 2 lignes ; icônes de 16 px floues. L'état actif ne se distingue que par la couleur du texte. |
| **Gangs / Arsenal** ![](screens/02-tab-2-Arsenal.png) | Tableaux denses ; la colonne Effets est tronquée verticalement, les icônes d'objets minuscules, aucun cadre de niveau tech. |
| **Back-channels** | Matrice d'affinité en chiffres bruts, aucun symbole de relation, aucun visuel de dossier, de contrat ou d'opération. |
| **Recherche** ![](screens/02-tab-3-Recherche.png) | Onglet quasi vide (un bouton) ; l'arbre vit ailleurs. |
| **Recrutement** ![](screens/03-recrutement.png) | Les portraits marchent bien. Les cartes sont des rectangles plats, sans cadre de niveau. |
| **Rapport de tour** ![](screens/05-rapport.png) | Les dés sont des micro-icônes roses ; le texte est lisible mais il n'y a aucune illustration d'événement. |
| **Création de partie** ![](screens/00-setup.png) | Bonne base (portraits), mais fond noir vide, titre sans emblème. |
| **Boutons** | Tous identiques ; seul « Terminer le tour » est doré. Pas d'états survol / enfoncé / inactif distincts. |

## 2. Recommandations (dans l'ordre de gain visuel)

1. **Donner un sol à la carte.** Une texture par classe de quartier (5), sous les tuiles ; la couleur de propriétaire devient une bordure lumineuse, plus un drapeau planté (6 couleurs). Les 3 mini-bâtiments restent, mais plus gros et espacés.
2. **Rendre l'inconnu beau.** Un brouillard « signal perdu » pour l'inexploré (fini les « ?? ») et un brouillard plus doux pour « vu puis perdu ».
3. **Marquer les QG et les squads.** QG en grand (6 couleurs) ; jetons de squad par archétype (9) sur un anneau à la couleur de l'overlord, à la place des glyphes. États en marqueurs : caché (fantôme), hors carte / sous contrat (mallette), police, chaos, influence.
4. **Encadrer la carte.** Cadre riveté, fond skyline derrière, pluie et smog en surcouche discrète, rose des coordonnées.
5. **Un vrai chrome d'interface.** Panneaux, modales, infobulles, onglets à 3 états, boutons à 5 états (repos, survol, enfoncé, inactif, principal), jauges, séparateurs : tout en 9-slice, pour ne rien changer au layout.
6. **Encadrer par niveau tech.** 11 cadres (tec 0 à 10) pour objets et gangs : on lit la qualité sans lire le chiffre.
7. **Montrer la diplomatie.** Symboles de relation (paix, guerre, pacte, franchise, fusion, hégémon) dans le panneau gauche et la matrice ; icônes pour taxe, cession, trahison, grief, street cred, puissance.
8. **Montrer les black ops et les contrats.** Icônes Brownout, Coup de force, Datajack, Flatline, ICE, traque ; les 5 résultats (caché, repéré, raté, capturé, grillé) ; dossiers à 3 niveaux et leurs 5 actions ; icône d'onglet Back-channels.
9. **Illustrer le rapport de tour.** Dés lumineux (touche / rate / coup mortel) et 14 vignettes d'événements (prise, combat, descente de police, sabotage, flatline discret ou repéré, pacte, trahison, coalition…).
10. **Soigner les écrans-clés.** Écran-titre, fond de création, menu, défaite, victoire, plus une illustration par mode de victoire (10).
11. **Curseurs et favicon.** 6 curseurs contextuels (normal, sélection, attaque, déplacement, black op, contrat), un emblème sans texte, un favicon. Le lettrage « SECTOR 8 » reste en police, le générateur d'images ne sait pas écrire.
12. **Effets.** 6 images fixes animées en CSS (explosion, tir, pulsation de capture, pluie de cash, glitch, fumée).

## 3. Liste d'assets v2

| Fichier | Contenu | Nb |
|---|---|---|
| `assets_ui_map.json` | sols (5), brouillards (2), surcouches pluie et smog (2), fonds (2), QG (6), drapeaux (6), anneaux (6), bordures (6), jetons (9), marqueurs (10), états de site (6), cadre et rose (3) | 63 |
| `assets_ui_ui.json` | chrome 9-slice (25), fiches d'overlord (6), cadres tec 0 à 10 (11), curseurs (6), emblème, favicon | 51 |
| `assets_ui_icons.json` | relations, diplomatie, jauges, black ops, dossiers, statuts, événements, onglet Back-channels (64×64) | 57 |
| `assets_ui_scene.json` | écrans (5), victoires par mode (10), vignettes d'événements (14), FX (6) | 35 |
| **Total** | priorité haute 73 · moyenne 100 · basse 33 | **206** |

Génération identique à la v1 : Z-Image Turbo, rendu 1024 px (1024×576 pour les scènes), réduction `box`, quantification 16 couleurs, détourage `chroma_key #ff00ff` quand le fond est transparent. `batch_ui_v2.jsonl` contient une ligne par asset (`id`, `path`, `prompt`, `negative_prompt`, `width`, `height`, `final`, `priority`) : filtrer sur `priority` pour lancer d'abord les 73 prioritaires.

Textures procédurales : `python3 tools/gen_procedural.py` produit directement brouillards, pluie, smog et grille de fond (5 assets, sans modèle d'image, tuilables garantis).

Après génération : déposer les PNG dans `assets/originals/<path>`, puis `python3 tools/process_assets.py`. Textures et scènes (`transparent_background: false`) gardent leur fond. Les éléments `nine_slice: true` et `tiling` demandent un traitement au moment de l'intégration dans l'interface, pas à la génération.

Lots suivants : `batch_ui_v2_vague2.jsonl` (134 assets restants : chrome 9-slice, cadres tec, curseurs, anneaux et bordures de faction, états de site, vignettes d'événements, victoires par mode, effets, icônes de diplomatie, de jauges et de statuts, 5 icônes d'interface `icon/hud`) et `batch_ui_v2_retouches.jsonl` (8 assets de la vague 1 à refaire : résidus de fond, carte tronquée, 3 portraits d'overlords avec texte incrusté). Les 5 icônes d'interface sont décrites dans `assets_ui_hud.json`.

Régénérer le catalogue : `python3 catalog/src/build_ui_v2.py`.

## 4. Cohérence de style

- Chaque prompt v2 se termine par un **verrou de style commun** : même direction artistique que la v1 (pixel art cyberpunk sombre, lumière ambre en haut à gauche, remplissage cyan froid, contour de 1 px #0b0b0c, pas de dithering, base charbon désaturée avec accents rares, pas d'anti-aliasing).
- La **palette** de base est la même qu'en v1 ; pour les éléments de faction, la rampe de 3 tons de l'overlord est injectée dans le prompt.
- Les préfixes de style v2 reprennent ceux de la v1 (icônes : identiques ; bâtiments → marqueurs ; portraits → jetons).
- Limite connue : le modèle n'a pas de référence d'image, donc la cohérence repose sur le texte. Avant le lot complet, lancer `batch_ui_v2_pilot.jsonl` (12 assets, un par famille) et les comparer côte à côte avec des assets v1 (un portrait, une icône d'objet, un bâtiment). Si une famille dérive, on ajuste son préfixe et on régénère le catalogue avant de lancer les 206.
- Mêmes tailles de pixel : une scène 480×270 et une icône 64×64 n'ont pas la même densité de pixels apparente ; c'est voulu (l'écran-titre est affiché en grand), mais les éléments de carte (jetons 48 px, marqueurs 48 px, QG 64 px) sont calibrés sur les bâtiments v1 (128 px affichés ~24 px).

## 5. Texte parasite dans les images

- Constat : 3 portraits d'overlords v1 portent du texte incrusté (« Player overlord (default name The Butcher) », « Saint Vat », « Vantablack »). Ces chaînes sont exactement les champs `name` du catalogue, absents des prompts : le texte vient donc très probablement de la chaîne de génération côté Mac (nom ou description injectés dans le prompt). **Ne lui passer que `prompt` et `negative_prompt`**, jamais `name`, `description` ni le nom de fichier. Les lignes de `batch_ui_v2.jsonl` ne contiennent d'ailleurs ni nom ni description.
- v2 : chaque prompt contient désormais « surfaces vierges, ni écriture, ni chiffres, ni légendes », le négatif ajoute caption, writing, typography, signage, label, digits ; les sujets qui invitent du texte (panneau, poster, écran, étiquette, prix, horloge à chiffres, emblème « 8 ») ont été reformulés.
- v1 : `batch_v1_regen_text_risk.jsonl` regroupe les assets à vérifier ou régénérer (3 portraits avec texte constaté en priorité haute, puis ceux dont le sujet contient un mot à risque, comme casino, hôpital, panneau, écran, bannière), avec prompt assaini.

## 6. Retour du pilote (13 déc. : 12 assets générés)

Famille cohérente (pixel art sombre, ambre et cyan), aucun texte. Défauts techniques corrigés dans le catalogue :

- **Fonds non plats** : les icônes montraient des skylines et les marqueurs des dégradés magenta, ce qui casse le détourage. La consigne de fond est maintenant placée en tête du prompt, avec « rien d'autre dans le cadre, ni décor, ni skyline, ni vignette ».
- **Cônes de lumière** translucides (QG, police, jeton) : venaient de la consigne « lumière ambre ». Retirée pour les assets détourés (éclairage doux, sans faisceau) et ajoutée au négatif.
- **Pastilles de couleur** dans un cadre de niveau et sur un bouclier : les codes hex de la palette étaient dessinés comme des échantillons. Les listes hex ont disparu des prompts v2 (remplacées par des noms de couleurs) ; la palette est imposée à la quantification.
- **Cadres** rendus en carré alors que la cible est large : le format de rendu suit maintenant le ratio de l'asset (bouton 1024×448, séparateur 1024×128…), et l'intérieur doit être uni.
- **Sols** : toits trop colorés et voitures ; consigne « toits et chaussée ternes, très peu de véhicules ».

## 7. Pilote n°2 (16 images) et traitement

Verdict : texte parasite disparu, familles cohérentes, cadres et scènes réussis. Problèmes restants, traités dans `tools/process_assets.py` :

- **Plaque grise** derrière le sujet (icônes Flatline et Guerre, jeton furtif) : le fond magenta se réduisait à un liseré. Le traitement retire maintenant toute plaque unie qui touche le bord du sujet.
- **Sujet trop petit** dans le cadre (jetons, marqueurs, icônes, FX) : recadrage automatique sur le sujet avant réduction pour les sous-catégories de la v2 (`token`, `marker`, `faction`, `state`, `cursor`, `fx`, icônes de relations, diplomatie, black ops, dossiers, statuts, événements). La v1 n'est pas touchée.
- **Brouillard d'inexploré** : le modèle a dessiné une rue avec voitures au lieu d'un bruit abstrait. Prompts réécrits (motif abstrait, aucun bâtiment ni véhicule) : `batch_ui_v2_retry.jsonl`.
- **Sols** : toits encore colorés ; à atténuer à l'intégration (opacité ou désaturation du calque), pas besoin de régénérer.
