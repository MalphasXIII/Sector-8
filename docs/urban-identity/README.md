# Urban Identity

## Règles des Overlords

| Overlord | Spécialisation | Modificateurs |
| --- | --- | --- |
| You | Polyvalence | Coût de recrutement −10 % |
| Mother Cinder | Industrie | Coût des équipements −15 %, dés de recherche −10 % |
| Pastor Sodium | Influence | Dés d’influence +20 %, revenus passifs des secteurs −10 % |
| Doc Rust | Technologie | Dés de recherche +10 %, coût de recrutement +10 % |
| Saint Vat | Récupération | Soin +1 Force, coût des équipements +10 % |
| Vantablack | Furtivité | Furtivité +2, dés d’influence −15 % |

L’Overlord sélectionné occupe le siège du joueur. Les IA prennent les autres identités disponibles. Le moteur applique les mêmes règles à tous.

## Districts

| District | Règles locales | Sites caractéristiques |
| --- | --- | --- |
| Ironworks | Équipement −20 % | Usine, incinérateur, parking |
| Golden Spire | Revenu passif +5 %, tolérance −3 | Tours, bureaux, copropriétés |
| Neon Row | Dés d’influence +10 % | Casino, club, arène |
| The Underbelly | Recrutement −20 %, revenu passif −15 %, tolérance +3 | Ruelle, logement, clinique |
| Nexus | Dés de recherche +25 %, +1 dé de recherche, soutien +1, revenus +5 % | Laboratoire, centre scientifique |

Chaque secteur reçoit un site caractéristique. Deux sites caractéristiques actifs dans le même secteur ajoutent 1 ¤ au revenu de base avant les multiplicateurs. Les districts forment des zones contiguës sur le graphe de chaque carte. La classe sociale continue de définir le multiplicateur de Chaos et la tolérance de base.

Les multiplicateurs de faction et de district se multiplient. Le recrutement et les dés sont arrondis à l’entier le plus proche, l’équipement à l’entier inférieur et les revenus des secteurs au centième. Les bonus d’équipement et de recherche du district s’appliquent en territoire contrôlé. Les parties sauvegardées avant la mise à jour continuent avec leurs règles d’origine.

## Visuels

Cinq emblèmes transparents 64 × 64, dessinés sur une grille 16 × 16 et agrandis au plus proche, sont disponibles dans `assets/final/icon/district/`. Les portraits, blasons et bâtiments du catalogue existant sont réutilisés. Les emblèmes sont référencés dans le catalogue et intégrés à l’atlas.

[Choix des Overlords](selection.png) · [Carte du Caire](cairo.png) · [Carte carrée](carree.png)

## Compilation et vérification

Depuis la racine du dépôt, lancez les commandes suivantes puis ouvrez `game/index.html` dans un navigateur.

```bash
python tools/district_emblems.py
python tools/build_atlas.py
bash game/build.sh
node --test tests/*.test.js
```

Pillow est nécessaire pour reconstruire les sprites. Le HTML compilé contient les visuels et fonctionne hors ligne. Le test Chromium nécessite Playwright pour Python et un Chromium installé. La variable facultative `SECTOR_CHROMIUM` sélectionne un exécutable local.

```bash
python tests/browser_smoke.py
node tools/balance-lab.js --games 48 --seed 8000 --modes dom,greed,power,accept --out balance.json
```

Les sept tests Node passent, dont les dix conditions de victoire, les districts sur les deux cartes, les modificateurs, la synergie, les ordres invalides et le déterminisme. Le test Chromium hors ligne a lancé chacun des six Overlords, parcouru les panneaux, terminé des tours, rechargé les sauvegardes anciennes et nouvelles et affiché les fenêtres de victoire et de défaite. Aucune erreur de console n’a été relevée dans ce scénario.

## Résultats de Balance Lab

La campagne de 48 parties couvre deux cartes, quatre modes chronométrés et les seeds 8000 à 8047. Elle donne 52 tours et 7,25 descentes de police par partie en moyenne. Le fichier [balance.json](balance.json) contient les séries de trésorerie et de territoire, l’occupation des districts, les positions de départ et les compteurs d’utilisation des gangs et équipements.

| Overlord | Victoires sur 48 | Taux |
| --- | ---: | ---: |
| You | 9 | 18,75 % |
| Mother Cinder | 7 | 14,58 % |
| Pastor Sodium | 8 | 16,67 % |
| Doc Rust | 3 | 6,25 % |
| Saint Vat | 12 | 25,00 % |
| Vantablack | 9 | 18,75 % |

Golden Spire affiche 18 victoires sur 73 départs, contre 4 sur 39 pour Nexus. L’avantage observé peut tenir au mode de victoire, au profil IA, aux sites ou à la position. La campagne utilise des parties chronométrées et aucun test d’équilibrage humain n’a été réalisé. Les modes à objectif immédiat sont couverts par des tests ciblés du moteur.

## Interface de commandement

Les polices Barlow et Barlow Condensed sont embarquées dans le HTML. La barre inférieure démarre repliée. Le recrutement s’ouvre depuis la barre, avec les statistiques détaillées dans un volet. Le prochain gang inactif et la fin du tour restent accessibles en mode compact.

[Barre repliée](barre-repliee.png) · [Barre déployée](barre-deployee.png)

## Rééquilibrage sur 240 parties par variante

Les trois séries reprennent les graines 8000 à 8239, les deux cartes et les mêmes profils, positions et objectifs initiaux. Chaque série comporte 60 parties par mode. Les changements de règles peuvent modifier les décisions des IA et les tirages ultérieurs.

| Indicateur | Référence | Doc Rust +10 % seul | Doc Rust + quartiers |
| --- | ---: | ---: | ---: |
| Victoires de Doc Rust | 37/240 | 38/240 | 37/240 |
| Victoires avec un QG initial à Nexus | 23/211 | 19/211 | 20/211 |
| Victoires avec un QG initial à Neon Row | 57/257 | 50/257 | 59/257 |

Le nerf de Doc Rust seul donne une victoire de plus au total, avec 10 à 7 victoires en Acceptation. Avec les deux changements de district, les vainqueurs détiennent 859 secteurs Nexus à la fin de leurs parties contre 770 dans la série Doc Rust seul. Le taux de victoire des départs à Neon Row augmente lors de la comparaison des deux dernières séries malgré la réduction de son bonus. Cette comparaison mesure les deux changements de district ensemble.

[Résultats agrégés par variante](balance-240.json)

```bash
node tools/balance-lab.js --games 240 --seed 8000 --modes dom,greed,power,accept --out balance-240-final.json
```

## Deuxième backtest des districts

Deux séries appariées de 240 parties, graines 8000 à 8239, 60 parties par mode. Doc Rust reste à +10 % dans les deux séries. Nexus reçoit un dé supplémentaire après arrondi, pour un chercheur disposant d’une statistique de recherche positive dans un secteur contrôlé. Neon Row passe à +10 % d’influence et Golden Spire à +15 % de revenus.

| Indicateur | Avant | Après |
| --- | ---: | ---: |
| Victoires de Doc Rust | 37/240 | 41/240 |
| Victoires avec QG à Nexus | 20/211 | 18/211 |
| Victoires avec QG à Neon Row | 59/257 | 51/257 |
| Victoires avec QG à Golden Spire | 76/330 | 84/330 |
| Première technologie avec QG à Nexus, tour moyen parmi les joueurs ayant débloqué une technologie | 15,59 (199/211) | 13,77 (196/211) |
| Technologies débloquées à mi-partie avec QG à Nexus, moyenne | 5,37 | 6,05 |

Le profil technologique de Nexus se renforce, tandis que son taux de victoire reste faible. L’écart entre le meilleur et le moins bon district de départ passe de 13,55 à 16,92 points. Les trois modifications sont testées ensemble.

[Données agrégées du deuxième backtest](balance-districts-240.json)

## Golden Spire à +5 % de revenus

Les 240 graines 8000 à 8239 ont été rejouées avec Golden Spire à +5 % au lieu de +15 %. La tolérance reste à −3 et les autres règles restent identiques. Les cartes, positions, profils d’IA et modes initiaux correspondent partie par partie.

Golden Spire passe de 84/330 victoires (25,45 %) à 79/330 (23,94 %) et reste le meilleur quartier de départ. L’écart entre le meilleur et le moins bon quartier passe de 16,92 à 13,04 points. Sur les paires de parties, Golden Spire perd 28 victoires et en gagne 23.

[Résultats agrégés du test Golden Spire](balance-golden-spire-240.json)

## Renfort des trois quartiers les moins performants

Les 240 graines 8000 à 8239 ont été rejouées avec un bonus de revenus de +5 % à Nexus, une remise d’équipement de 20 % à Ironworks (15 % auparavant) et une pénalité de revenus de 15 % à The Underbelly (20 % auparavant). La référence est la version où Golden Spire rapporte +5 %.

L’écart entre le meilleur et le moins bon quartier de départ passe de 13,04 à 9,80 points. Nexus passe de 23 à 26 victoires sur 211 départs, Ironworks de 45 à 53 sur 407 et The Underbelly de 41 à 36 sur 235. Les trois modifications sont testées ensemble.

[Résultats agrégés par quartier et par mode](balance-three-districts-240.json)
