# Changelog

## Décembre 2026
- Accueil recomposé comme le HUD : ville plein écran, logo et accroche en haut à gauche, six Overlords en grille 3 × 2 (portrait, filet de faction, coche, règle spéciale) avec fiche de l'Overlord choisi, panneau « Votre partie » à droite (condition de victoire en clair, durée seulement si partie chronométrée), un seul bouton doré en bas à droite (Reprendre passe en avant, avec Overlord et tour, quand une sauvegarde existe). Les trois arguments déplacés dans Règles.
- Page d'accueil refaite : titre doré, accroche et trois arguments (tout le monde joue en même temps, pas de blessés héroïques, des IA qui jouent sale), Overlords en cartes à gauche, réglages et gros bouton « Lancer la partie » à droite, tout sur un écran. Ajout de `install.py` et `requirements.txt` (venv, paquets, Chromium Playwright).
- Écran de fin refondu : phrase d'accroche selon la partie, 18 statistiques de campagne, sort de chaque rival (✝, tour de chute, pic de secteurs), palmarès des squads, fresque chronologique (courbes de secteurs, éliminations, guerres, pactes, légendaires, machines, premier sang, QG pris, jalons) et chronique repliable. Nouvelle chronique `G.chron` (facultative : les anciennes sauvegardes déduisent les éliminations de l'historique).

- Fiche de gang : les adversaires adjacents repérés mais hors de portée du tir aveugle sont listés avec la raison (aucun allié sur place, allié en mission).
- Rapport de combat refondu : un duel par carte (portraits des deux camps, phrase de narration, dégâts en grand, dés et touches en jauge, barre de Force avant/après, mention coup de maître ou malchance), riposte en ligne compacte, bilan chiffré des combats (dégâts, détruits, pertes, meilleur coup, précision), bandeau illustré et résumé narratif par secteur, calcul détaillé repliable.
- Interface : Cyberdeck déployable dans la colonne gauche (sous Légende), en ambre HUD ; en-têtes (Overlords, Légende, Cyberdeck, Recrutement, Commandement, Conseil) et boutons du bas au gabarit 13 px des boutons du haut ; liseré 1 px autour des icônes de l'onglet Gangs.
- Carte : seule la frontière périphérique d'un territoire est tracée en épais, le reste en trait léger. Cadre des squads et traits squad → carte colorés selon l'attaque relative à la moyenne de mes squads (rouge sombre → or). Échelle typographique unifiée : 13 px Barlow (boutons, onglets, tableaux, menus), 16 px Barlow Condensed (sections), 26 px (fenêtres), IBM Plex Mono 13 px pour coordonnées, valeurs alignées et console.
- Interface : console « CYBERDECK » (journal des actions du joueur), menu d'ordres rapides par gang (déplacements, chaos, cacher, repos, ICE…), onglet Gangs avec icônes d'équipement, onglet Recherche listant les squads aptes, Arsenal en fenêtre pleine page avec « équipé par », actions à droite de la minicarte dans la fiche de gang, lignes squad → carte (case à cocher), recrutement comparatif lisible, panneau latéral arrêté au-dessus des boutons du bas, flou allégé rétabli (3 px, surfaces principales), passe de contraste AA.
- Audit UX, lots A et B : configuration de partie conservée en ouvrant Règles ou Sauvegardes, durée masquée hors modes chronométrés, bouton de lancement fixe, Échap ferme Sauvegardes, Économie, Escouades et Machines, ciblage de déplacement persistant avec raison du refus, capacité et entretien effectif sur les cartes de recrutement (fiche détaillée unique), autosave horodatée à l'écriture avec alerte en cas d'échec, contraste de l'arbre de recherche, condition des légendaires sur leur carte, cadenas sur les slots verrouillés. Rapport de fin de tour : bilan en tête, trois conseils actionnables (plus de seconde fenêtre), combats regroupés par secteur. Escouades : tris, filtre « sans ordre », galons lisibles, retour à la liste. Fiche de gang : ordre prévu en tête, groupes Terrain / Soutien / Renseignement / Gestion. Carte : initiale du propriétaire, contour épais réservé à la sélection, marqueur Vision ; minicarte à traits fixes avec voisinage élargi. Économie en deux onglets. Test `browser_ux.py`.
- Règle fixe : attaques et ripostes avant les déplacements, verrouillée par des tests sur le moteur et sur les textes d'aide (l'aide et les astuces annonçaient encore l'ancien ordre).
- Anti-abus : plancher du prix d'équipement (plus de pompe à cash achat/revente avec les usines), ordres et propositions diplomatiques validés, extorsion plafonnée à 25 % des revenus et unique par couple, objet remplacé lors d'un don revendu. Nouveaux tests : `exploits.test.js` (fuzz d'actions) et `browser_monkey.py` (clics aléatoires).
- IA : correction du blocage introduit par le plafond « 1 gang par secteur ». Les six overlords restaient à 1 secteur et 1 gang ; l'IA sort maintenant son gang pour s'étendre.
- Refactorisation : `ui.html` découpé en modules (`game/ui/`), fonctions mortes supprimées, README mis à jour.
- Vague 2 des assets (134) intégrée : icônes de diplomatie, d'événements, de jauges et d'interface ; marqueurs d'ordres sur la carte ; vignettes du rapport de tour ; illustration de victoire par mode et écran de défaite ; fond de création ; curseurs contextuels ; favicon. Chrome 9-slice, cadres de niveau, anneaux et bordures de faction, états de site et effets sont dans l'atlas mais pas encore utilisés.
- Plafond de recrutement : un gang par secteur contrôlé. Sur 150 parties IA, plus aucun profil ne dépasse 17 % de victoires (Turtle passait de 31 % à 15 %).
- Corruption à coût croissant selon les pots-de-vin déjà versés dans le secteur.
- Annulation des ordres de prise de contrôle quand le secteur change de main ou que la guerre prend fin.
- Rappel guerre/paix et estimation de puissance militaire sur les factions, calculée en confrontant attaque et défense.
- Teinte du propriétaire sur la carte, panneau latéral repliable et déplaçable, biographies au survol des portraits (90 gangs réécrits).
- Conseils : influence des sites non activés, attaques limitées aux factions en guerre.
- Assets v2 (pilote et vague 1) branchés : textures de sol par classe de quartier, drapeaux de propriétaire, marqueurs de QG, jetons de squad par archétype, marqueurs (sélection, caché, police, agent absent), icônes de relations dans la liste des factions, icônes d'opérations et de dossiers, icône de l'onglet Back-channels, bandeau de l'écran de lancement, illustration de victoire, fond de ville et cadre doré du bouton « Terminer le tour ». Non branchés faute d'asset utilisable : panneaux 9-slice, cadres de niveau tech, curseurs, effets.
- Carte zoomable et déplaçable : molette, glisser, boutons + − ⌂ (vue d'ensemble). Un glisser ne sélectionne pas de secteur, et la vue est conservée d'un tour à l'autre.
- Export de la sauvegarde, infobulles sur tous les boutons, fenêtre de 110 conseils de jeu.

## Urban Identity

- Six Overlords sélectionnables avec portrait, spécialité et passifs partagés entre joueurs et IA.
- Cinq districts contigus, sites caractéristiques, synergies économiques et emblèmes pixel art.
- Interface industrielle, configurations et carte retouchées, coûts locaux et accès direct au prochain gang inactif.
- Choix IA tenant compte des districts, des coûts, des prévisions et des objectifs. Évaluation de la présence ennemie limitée aux unités détectées.
- Correction du recrutement depuis le premier emplacement de la file, filtrage des déplacements non adjacents et validation des cibles de recrutement.
- Balance Lab sans interface, export JSON, campagne reproductible, tests moteur et Chromium.

[Notes et résultats de validation](docs/urban-identity/README.md)
