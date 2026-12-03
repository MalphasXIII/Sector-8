# Rapport de génération — catalogue d'assets Chaos Overlords

Version du catalogue : 1.0.0. Source : analyse de `engine.js`, `ai.js`, `ui.html`, `data.min.json`, `names.json`, `build.sh`. Le code du jeu n'a pas été modifié.

## Totaux

| | Nombre |
|---|---|
| **Assets identifiés** | **286** |
| Icônes (64×64) | 155 |
| Portraits (128×128) | 104 |
| Bâtiments et lieux | 27 (dont 12 en 256×256, 15 en 128×128) |

Priorités : high 93 · medium 176 · low 17. Tous les assets sont en statut `pending`.

### Détail par sous-catégorie

| Sous-catégorie | Nombre | Source dans le jeu |
|---|---|---|
| `building/district` | 5 | 5 classes de quartier |
| `building/site` | 22 | SITES (22, HQ inclus) |
| `icon/action` | 22 | ordres, boutons du panneau bas, actions immédiates |
| `icon/faction` | 6 | 6 overlords (couleurs OC) |
| `icon/item_amplifier` | 15 | ITEMS typ 4 |
| `icon/item_armor` | 14 | ITEMS typ 3 |
| `icon/item_melee` | 12 | ITEMS typ 0–1 |
| `icon/item_ranged` | 12 | ITEMS typ 2 |
| `icon/mode` | 10 | MODES (10 modes de victoire) |
| `icon/power` | 7 | POWERS (7 squads à pouvoir) |
| `icon/rank` | 5 | niveaux d'expérience 1–5 |
| `icon/resource` | 8 | barre du haut, cartes de gang |
| `icon/slot` | 4 | 4 emplacements d'équipement |
| `icon/stat` | 16 | grille de stats (SG) + attaque totale |
| `icon/status` | 17 | marqueurs de carte, tags, rapport de combat |
| `icon/tab` | 7 | onglets du panneau latéral |
| `portrait/gang` | 90 | 90 gangs du jeu de base (dont HOLLOW HANDS) |
| `portrait/gang_power` | 7 | POWER_GANGS |
| `portrait/npc` | 1 | police (cops) |
| `portrait/overlord` | 6 | OVERLORDS |

## Assets déjà existants

Aucun asset raster (PNG/JPG/SVG) n'existe dans le projet : les PNG présents dans le dossier sont des captures d'écran de test et des captures de référence de l'interface d'origine, qui ne sont pas des assets du jeu. Les éléments visuels actuels sont tous procéduraux ou typographiques :

- `sigil()` : glyphe symétrique 5×5 généré par hash du nom, un par squad, teinté à la couleur de l'overlord. Conservé comme repli tant que les portraits ne sont pas intégrés.
- Carte SVG : polygones pentagonaux (tuiles de Cairo) ou grille CSS pour la carte carrée, avec carrés de sites de 8 px et motif rayé `#cop` pour la police.
- Glyphes Unicode servant d'icônes : ¤ ■ ▣ ✖ ⌂ ● ○ ⚠ ⛶ 💡.
- Couleurs d'overlord (`OC`) : or, bleu, rouge, vert, violet, orange, reprises dans les palettes de faction.

Aucune de ces ressources n'a été jugée suffisante pour exclure un asset du catalogue : chaque asset a un champ `metadata.existing_alternative` quand un repli existe. Les doublons réels ont été évités : une seule illustration par squad (réutilisée quel que soit son propriétaire, la couleur de faction restant gérée par l'interface), une seule par site (réutilisée sur toutes les tuiles), et les icônes de squad en 64 px sont à dériver du portrait par recadrage plutôt que générées à part.

## Assets manquants

Les 286 assets du catalogue sont tous à générer. Éléments du jeu volontairement sans asset propre, avec justification :

- **Objets** : aucun objet sans icône (53 sur 53).
- **Tuile de carte** : le fond des secteurs reste un aplat SVG teinté par propriétaire ; seuls les sprites de bâtiments et de classes de quartier sont illustrés.
- **Dés, barres de Force et d'XP, flèches de liens de l'arbre de recherche** : éléments dessinés en CSS/SVG par le code, sans besoin d'image (seuls `status_dice_hit` / `status_dice_miss` sont fournis pour un éventuel remplacement des glyphes ●/○).
- **Squad à plusieurs figurants** : chaque squad est représenté par un seul portrait, comme le jeu le représente par une seule carte.
- **Personnages non-joueurs** : le jeu ne contient que la police comme PNJ ; un seul portrait PNJ est produit.
- Aucune suggestion facultative n'a été ajoutée : tout ce qui figure dans le catalogue existe dans le jeu.

## Éléments nécessitant une vérification humaine

1. **Concepts visuels des 97 squads, 6 overlords et de la police** : le jeu ne contient aucune description d'apparence. Chaque concept est déduit du nom en jeu et, pour les points forts, du profil de stats (champ `metadata.visual_source`). À valider ou à réécrire, en particulier pour les squads dont le nom est ambigu (FACELESS MEN, SMILING TOURISTS, DERAILED, SHADOW EXTRAS, UNPAID VOLUNTEERS).
2. **FACELESS MEN** : le prompt demande un masque lisse sans traits, ce qui contredit « visage clairement identifiable » ; c'est voulu par le nom du squad. À confirmer.
3. **FLAYED FOOLS, CONDEMNED SQUAD, LAB MEAT** : description volontairement stylisée (cicatrices, sutures, charges explosives) ; vérifier que le rendu reste dans le ton souhaité.
4. **Symboles à risque de texte parasite** : les icônes `item_medical_kit`, `action_menu`, `tab_rules`, `res_cash` et les enseignes de bâtiments demandent explicitement l'absence de lettres ; les modèles d'image en ajoutent parfois malgré tout. Prévoir un contrôle visuel.
5. **Détourage** : chaque asset transparent est demandé sur un fond de couleur clé (magenta, vert, bleu ou gris choisi pour ne pas entrer en conflit avec les couleurs du sujet, champ `output.postprocess.background_removal`). Le détourage et la réduction pixel art sont à la charge du script Python.
6. **Cohérence des rendus** : les prompts partagent un préfixe de style commun, mais la cohérence réelle dépend du modèle. Un test sur 10 assets par catégorie est conseillé avant le lancement complet.

## Ambiguïtés rencontrées

- **Perspective des bâtiments** : la consigne demande une « perspective cohérente avec celle du jeu », mais la carte actuelle est un pavage plat sans perspective. Le catalogue impose une vue isométrique 2:1 depuis le haut gauche pour tous les bâtiments et classes de quartier ; elle reste à valider avant intégration.
- **Taille des bâtiments** : 256×256 pour les lieux importants (QG, casino, hôpital, tours corporate, laboratoire, temple, arène) et les 5 classes de quartier, 128×128 pour les autres. Choix de priorité de ma part, modifiable site par site.
- **Overlord du joueur** : son nom est saisi à la création de partie. Un seul portrait générique et un seul emblème doré couvrent tous les joueurs.
- **Squads à pouvoir et niveaux** : les pouvoirs ont une icône dédiée ; les niveaux 1 à 5 sont couverts par 5 badges. Aucun asset n'est prévu pour l'équipement porté sur le portrait (le portrait ne change pas avec les objets équipés).
- **Nom des squads** : les noms utilisés sont ceux du jeu après `names.json` (noms anglais cyberpunk), pas les noms de l'original de 1996.
- **Pas d'ID de fichier existant à réutiliser** : les chemins de sortie (`output.path`) suivent `catégorie/sous-catégorie/id.png` ; ils sont à adapter à l'arborescence réelle du générateur si elle diffère.
- **Z-Image Turbo** : modèle distillé, `negative_prompt` fourni pour compatibilité et à ignorer si le guidance est nul.

## Structure des fichiers

Les fichiers sont à placer dans `data/` du générateur : `assets_icons.json`, `assets_portraits.json`, `assets_buildings.json`, `styles.json`, `palettes.json`, `assets_manifest.json`. Chaque asset suit la structure demandée (`id`, `name`, `category`, `subcategory`, `description`, `generation`, `output`, `metadata`), avec des champs ajoutés : `generation.style_id`, `generation.render_width/height`, `output.path`, `output.postprocess`, `output.background_color`, `metadata.game_data`, `metadata.existing_alternative`, `metadata.visual_source`. Les `seed` sont nulles et tous les statuts sont `pending`.
