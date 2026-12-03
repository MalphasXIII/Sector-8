# Objets du jeu (clé = id d'objet dans data.min.json) -> description visuelle de l'icône.
ITEM_VIS = {
"ACID BLADE": "short curved combat blade whose edge drips glowing toxic-green acid, pitted corroded steel, wrapped dark grip, diagonal composition",
"ASSAULT ARMOR": "bulky matte-black chest and shoulder armor with layered plates and a segmented abdomen guard, thin amber stripe on one plate, front view of the torso armor alone",
"ASSAULT RIFLE": "long assault rifle with a curved banana magazine, shoulder stock and short barrel, matte dark gray, side view placed on a diagonal",
"BATTLE SUIT": "heavy sealed powered battle suit standing upright, massive pauldrons, glowing red chest core, closed visored helmet, full figure front view without a wearer visible",
"BODY ARMOR": "ballistic torso armor with olive-black plates, shoulder pads and velcro straps, medium weight, front view",
"BODY STABILIZER": "cyber spine-brace harness with a metal vertebral rail down the center, glowing cyan stabilizer nodes, straps and small medical injectors",
"BOOM BOXES": "pair of stacked oversized boombox stereos with big round speakers and telescopic antennas, glowing equalizer bars, carry strap, heavy bass feel",
"CAMOUFLAGE SUIT": "hooded one-piece suit with shifting patchwork camouflage in dark urban gray-brown tones, torso and hood only, slightly pixel-shimmering",
"COMBAT KNIFE": "straight black tactical combat knife with a serrated spine and a finger-ring pommel, single clear silver edge highlight",
"COMBAT PISTOL": "compact semi-automatic handgun, matte black, side view, small amber highlight on the muzzle",
"COOL HATS": "stylish battered fedora with a metal band and a slim blue neon trim line, tilted slightly, tiny sensor stud on the brim",
"DRAGONBREATH CARBINE": "short carbine with an oversized orange-red incendiary barrel shroud and glowing ember vents, small flame licking from the muzzle",
"EMPATHIC ENHANCER": "ornate neural circlet headband with glowing pink-violet temple nodes and thin trailing wires, floating without a wearer",
"FEAR EMINATOR": "handheld pulse projector with a dark skull-shaped lens and concentric red pulse rings radiating from it, grimy casing",
"FIELD COMPUTER": "ruggedized portable computer with a flip-up screen showing abstract green terminal lines, thick rubber bumpers and a stubby antenna",
"FLAK JACKET": "light quilted flak vest with chest pockets, front zipper and shoulder tabs, gray-green, front view",
"FORCE BLADE": "sword whose blade is a translucent glowing cyan energy field, black hilt with an emitter guard, small humming radiance lines",
"FORCE FIELD": "belt-mounted shield emitter unit projecting a translucent blue hexagon-patterned energy dome in front of it",
"FUSION GUN": "bulky heavy pistol-cannon with an exposed glowing white-yellow fusion core, heat-radiating fins and thick power cables",
"INVISO CLOAK": "long hooded cloak half vanishing into transparency, distortion ripples across the fabric, bottom edges dissolving into scattered pixel noise",
"IONIC MESH VEST": "vest woven from fine metallic mesh with electric-blue ionic sparks arcing across the surface, front view",
"KATANA": "curved single-edge katana half drawn from a black scabbard, wrapped hilt, round guard, visible wavy temper line on the blade",
"KEVLAR VEST": "simple charcoal ballistic vest with a chest plate pocket, visible seams and shoulder straps, front view",
"LASER GUN": "slim sleek sidearm with a prismatic lens muzzle and a chrome body, a thin red beam line shooting out of the muzzle",
"LEATHERS": "worn black leather jacket with metal studs, a zipper and strong shoulders, one patched elbow, front view",
"LIGHTNING SPEAR": "long spear with a metal shaft and insulating grips, the tip crackling with branching electric-blue lightning, diagonal composition",
"LO-LITE GOGGLES": "night-vision goggles with two lenses glowing green, thick rubber strap and side battery pack, front three-quarter view",
"MEDICAL KIT": "rugged first-aid case with the lid open showing injector pens, bandage rolls and a small green status LED, a green plus-shaped latch, no text",
"METAL PIPE": "length of rusted steel pipe with a duct-tape-wrapped grip and a slightly bent end, diagonal composition",
"MONOM ROD": "thin mirror-polished baton with a black handle and a faint prismatic shimmer line along the molecular-thin edge, diagonal",
"PAIN NEGATORS": "blister pack of capsules next to an auto-injector pen, plain unlabeled, soft numb-blue glow around the capsules",
"PARTICLE RIFLE": "long sleek rifle with ring-shaped accelerator coils along the barrel and a glowing violet particle trail from the muzzle",
"PHAZE GLOVES": "pair of dark gloves with glowing translucent magenta phase-shifting fingertips and a ghosted double image of the hand",
"PHAZE HANDGUN": "elegant pistol whose barrel is half phased out as a translucent ghost image, magenta-white light seeping from the seam",
"PLASMA GENERATOR": "huge shoulder-mounted plasma cannon with a spherical glowing plasma core, cooling coils and a thick power-pack cable",
"POLEARM": "long halberd with an axe blade and a back spike on a rusty wooden haft, diagonal composition",
"POWERED ARMOR": "sleek hydraulic exosuit torso with servo cables, shoulder pistons and glowing orange joint lights, front view without a wearer",
"RAGE REPEATER": "rapid-fire revolver-style repeater with a long drum magazine, scratched body and a red heat glow around the barrel",
"REACTION LEATHER": "black flexible leather coat with reactive amber hexagon plates lighting up across the chest, front view",
"RIOT GEAR": "scuffed gray-white riot shield with a transparent visor panel, a helmet and a baton laid together as one stacked kit",
"ROCKET LAUNCHER": "shoulder-fired tube launcher with a sight and a rocket nose cone protruding from the front, thin smoke trace",
"SCANNERS": "handheld scanner wand with a small round radar screen, short antenna and teal sweep arcs radiating from the tip",
"SCIENCE KIT": "briefcase lab kit open to show test tubes, a glowing cyan sample vial, a tiny microscope and small gadgets",
"SHADES": "sleek black wraparound sunglasses with a slim amber glint across the lenses, thin frame, three-quarter view",
"SHOCK PADS": "set of knee and elbow impact pads, rubbery black with yellow shock-absorber ribs, arranged as a pair",
"SHOTGUN": "pump-action shotgun with a wooden grip slab and a heavy barrel, two red shells beside it",
"SMOKE BOMBS": "three round smoke grenades with pull rings, thin gray smoke wisps curling from the top of one",
"SNEAKERS": "worn dark high-top sneakers with silent thick soles and a single amber stripe, laces untied, one shoe in side view",
"SOFT METAL ACCELERATOR": "rifle with a coiled copper soft-metal slug accelerator rail glowing warm orange, metal slug cartridge feed on top",
"SWORD": "straight double-edged steel sword with a plain crossguard and a leather-wrapped grip, upright, bright edge highlight",
"THUNDER MACE": "heavy flanged mace with a spiked head, blue-white lightning arcs jumping between the spikes, thick handle",
"VITAMINS": "plain orange pill bottle tipped over with capsules spilled beside it, small glowing energy sparkle above, no label text",
"WHIP": "coiled bullwhip with a leather handle and a sparking braided metal tip",
}

# Icônes UI. (id, nom, sous-catégorie, description FR, sujet visuel EN, référence jeu, fichier, priorité)
UI_ICONS = []
def add(sub, key, name, fr, vis, ref, src="ui.html", prio="medium"):
    UI_ICONS.append(dict(sub=sub, key=key, name=name, fr=fr, vis=vis, ref=ref, src=src, prio=prio))

# --- statistiques (SG, ui.html)
STATS = [
("com","Combat","Bonus de Combat ajouté à l'attaque","two crossed combat knives over a small clenched fist silhouette"),
("def","Défense","Retranchée à l'attaque adverse","round dented shield with a bold diagonal reinforcement bar"),
("stl","Furtivité","Visibilité du squad pour l'adversaire","hooded silhouette half dissolving into a dark shadow with a closed eye"),
("det","Détection","Repère les squads adverses","single open eye with a radar sweep arc inside the iris"),
("tec","Technologie","Niveau technologique, objets utilisables","gear cog with a circuit trace running through the center"),
("cha","Chaos","Dés de chaos, génère du cash","burning trash can spitting sparks with a small explosion star above"),
("ctr","Contrôle","Renforce la prise de contrôle","clenched fist holding a flag pole planted into a city block"),
("hel","Soin","Force regagnée en se soignant","medical cross shaped by two overlapping bandage strips with a small heart pulse line"),
("inf","Influence","Dés d'influence sur les sites","speech wave rings radiating from a pointing hand with a small coin"),
("res","Recherche","Dés de recherche","glass flask with bubbling cyan liquid and a tiny atom symbol"),
("str","Force","Base de l'attaque de mêlée","flexed muscular forearm with a clenched fist"),
("fig","Bagarre","Bonus de Force à mains nues","bare knuckles fist wrapped in tape striking forward with impact lines"),
("mar","Arts martiaux","Alternative à Force + Bagarre","martial arts high-kick silhouette with a speed arc"),
("bla","Lame","Bonus de Force avec arme blanche","single curved blade with a bright edge streak"),
("ran","Tir","Base de l'attaque à distance","crosshair reticle with a bullet hole in the center"),
]
for k,n,fr,v in STATS:
    add("stat", "stat_"+k, n, fr, v, "SG/STAT_FR."+k, "ui.html", "high")
add("stat","stat_atk","Attaque totale","Attaque totale = Combat + compétence + Force du gang (case dorée de la grille de stats)","golden spiked starburst impact with a sword silhouette cutting across it","statGrid/atkBox","ui.html","high")

# --- ressources
for k,n,fr,v,ref in [
("cash","Cash","Monnaie du jeu (symbole ¤)","stack of three worn circular coins marked with a plain currency glyph shape, no letters, one coin tilted","G.cash / topHTML"),
("income","Revenus","Revenus par tour des secteurs et sites","coins falling into an open palm with a small upward arrow","incomeOf / topHTML"),
("upkeep","Entretien","Coût d'entretien des squads par tour","coin being pulled out of a pocket by a thin chain with a downward arrow","upkeepOf / topHTML"),
("support","Soutien","Soutien de la population d'un secteur","three raised fists in a crowd silhouette beneath a small banner","support() / SITES.sup"),
("tolerance","Tolérance","Seuil de tolérance de la police avant descente","police badge shaped shield with a thermometer-style gauge near its limit","tol() / SITES.tol"),
("xp","Expérience","Points d'expérience des squads","glowing diamond shard above a small segmented progress bar","giveXp / lvlHTML"),
("force","Force du gang","Points de vie d'un squad, de 0 à 10","stack of ten small segmented bars forming a battery-like life gauge with a heart shape","g.force / gcard"),
("research_pts","Points de recherche","Progression d'une recherche d'objet","microchip with a tiny progress ring around it","G.rprog / treeSVG"),
]:
    add("resource","res_"+k,n,fr,v,ref,"ui.html","high" if k in ("cash","force") else "medium")

# --- actions et ordres
for k,n,fr,v,ref in [
("move","Déplacer","Ordre de déplacement vers un secteur voisin","boots with a bold directional arrow pointing forward over a cracked street tile","order move"),
("control","Prendre le contrôle","Ordre de prise de contrôle d'un secteur","hand planting a spiked flag into a city block tile","order control"),
("chaos","Semer le chaos","Ordre de chaos, génère du cash au risque d'une descente","molotov bottle with a lit rag and a spreading flame burst","order chaos"),
("heal","Se soigner","Ordre de soin, regagne de la Force","syringe injector with a glowing green dose and a small plus shape","order heal"),
("hide","Se cacher","Ordre de cachette, invisible aux détections faibles","hooded head silhouette sinking behind a cardboard box edge, eyes only","order hide"),
("snitch","Dénoncer","Ordre de délation, baisse la tolérance du secteur","telephone handset with a small police siren light above it","order snitch"),
("influence","Influencer","Ordre d'influence d'un site du secteur","handshake over a briefcase with a small glowing site marker","order influence"),
("research","Rechercher","Ordre de recherche d'un objet","magnifying glass over a circuit board with a cyan spark","order research"),
("equip","Acheter et équiper","Équipement instantané d'un objet","gloved hand placing a rifle into a rack slot with a coin shape beside it","doEquip"),
("attack","Attaquer","Ordre d'attaque d'un squad adverse","crosshair target with a fist-shaped impact burst at its center","order attack"),
("sell","Vendre","Revente d'un objet à 50 %","item silhouette being exchanged for coins with a half-circle gauge","doSell"),
("give","Donner","Transfert d'un objet à un squad voisin","two hands passing a small box between them","doGive"),
("terminate","Licencier","Licenciement immédiat d'un squad","severed rope-like chain with a skull-less simple broken link, red tint","doTerm"),
("hire","Recruter","Recrutement d'un squad de la file","hand-shake over a stack of coins with a plus shape","pickHire"),
("reroll","Écarter","Remplace un gang de la file de recrutement","two circular arrows around a small dice cube","rerollOne"),
("repeat","Réappliquer les ordres","Reprend les ordres du tour précédent","stacked clipboard sheets with a backward circular arrow","repeatOrders"),
("end_turn","Fin de tour","Termine le tour et résout les ordres","large triangular play arrow inside a square frame with a small hourglass","endTurn"),
("bribe","Pot-de-vin","Arrose la police pour augmenter la tolérance","folded cash bills passing into a uniform's open hand","UI.pend.bribe"),
("advice","Conseils","Propose des ordres pour les squads inactifs","glowing lightbulb with a circuit filament and small ray lines","advise"),
("menu","Menu","Retour au menu / abandon de la partie","three horizontal bars forming a hamburger icon on a dark metal plate","menuBtn"),
("fullscreen","Plein écran","Bascule du plein écran","four corner brackets pointing outward from a central square","toggleFS"),
("cancel","Annuler l'ordre","Retire l'ordre persistant d'un squad","bold X mark cut into a metal plate with a small backward arrow","setOrder(null)"),
]:
    add("action","action_"+k,n,fr,v,ref,"ui.html","high" if k in ("move","control","chaos","heal","hide","influence","research","attack","end_turn") else "medium")

# --- statuts et effets
for k,n,fr,v,ref in [
("hidden","Caché","Squad caché ce tour","closed eye symbol inside a dark hood outline","g.hide / tag caché"),
("new_recruit","Recrue inactive","Squad recruté ce tour, ne peut pas agir","small cardboard box with a clock hand and a sleeping Z mark shape","g.isNew"),
("police_cordon","Cordon de police","Secteur bouclé par la police (cops)","diagonal red-and-gray striped barricade with a siren light","s.cops / pattern #cop"),
("bribed","Police arrosée","Pot-de-vin actif, tolérance accrue","police cap with a folded bill tucked under the band","s.bribe"),
("snitched","Délateur actif","Tolérance réduite par une dénonciation","phone handset with a downward arrow over a siren","s.snitch"),
("hq","Quartier général","Marqueur de QG sur la carte","small fortified house keep with a radio mast and a star shape","G.hq / mapSVG"),
("site_controlled","Site contrôlé","Site influencé et actif (carré plein)","filled square building marker with a small check glow","s.active[i]"),
("site_pending","Site non contrôlé","Site à influencer (carré vide)","hollow square building outline with a dotted progress ring","s.active[i] false"),
("unexplored","Secteur inexploré","Secteur non exploré, sites inconnus (??)","dense dark fog block with scattered static noise pixels","known(loc)"),
("level_up","Niveau supérieur","Squad qui passe un niveau","upward chevron stack glowing in gold with a spark","levelUps"),
("idle_warning","Squad inactif","Avertissement de squads sans ordre","amber triangular warning sign with an exclamation bar shape","tab Gangs ⚠"),
("own_gang","Vos gangs","Marqueur de vos gangs sur la carte (carré plein)","solid white square marker with a tiny stripe, glowing edge","mapSVG ■"),
("rival_gang","Gang rival repéré","Marqueur de gangs adverses détectés","hollow red square marker with a crosshair tick on each side","mapSVG ▣"),
("retaliation","Riposte","Riposte unique d'un squad attaqué","curved return arrow bouncing back from a fist","combatCard retal"),
("destroyed","Squad détruit","Squad détruit au combat","cracked broken helmet with a small smoke wisp","combatCard killed"),
("dice_hit","Dé réussi","Succès d'un dé (1 chance sur 3)","solid red filled pixel die face with a bright center dot","diceHTML ●"),
("dice_miss","Dé raté","Échec d'un dé","hollow dark die outline with an empty face","diceHTML ○"),
]:
    add("status","status_"+k,n,fr,v,ref,"ui.html","high" if k in ("hidden","police_cordon","hq","site_controlled","unexplored","own_gang","rival_gang") else "medium")

# --- emplacements d'équipement
for k,n,fr,v in [
("melee","Corps à corps","Emplacement d'arme de corps à corps","crossed machete and mace silhouette on a dark slot plate"),
("ranged","Distance","Emplacement d'arme à distance","pistol silhouette pointing right on a dark slot plate with a bullet trail"),
("armor","Armure","Emplacement d'armure","armored chest plate silhouette on a dark slot plate"),
("amplifier","Amplification","Emplacement d'amplification (lunette, ordinateur, cyberware)","cybernetic eye implant with trailing wires on a dark slot plate"),
]:
    add("slot","slot_"+k,n,fr,v,"slotOf / SLOT_NAMES","engine.js","high")

# --- pouvoirs de squads
for k,n,fr,v in [
("cmd","Commandement","+1 Combat aux alliés de la case","officer cap above a raised baton with a bright rallying chevron burst"),
("med","Médic","+1 Force par tour aux alliés proches","medical bag with a pulsing green plus shaped aura ring"),
("sap","Sapeur","−2 Défense aux ennemis de la case","bundle of dynamite sticks with a lit fuse next to a cracked shield"),
("sab","Saboteur","−2 Combat aux ennemis de la case","wire cutters snipping a cable with a small spark"),
("jam","Brouilleur","+2 Furtivité aux alliés de la case","radio antenna with crossed-out signal arcs and static noise"),
("eye","Guetteur","+2 Détection aux alliés de la case","telescopic lens eye with a dish antenna beam"),
("rack","Racketteur","+2 ¤ par tour en secteur allié","open palm collecting falling coins with a ledger beneath"),
]:
    add("power","power_"+k,n,fr,v,"POWERS."+k,"engine.js","high")

# --- niveaux
for i in range(1,6):
    add("rank","rank_level_%d"%i,"Niveau %d"%i,"Badge de niveau d'expérience %d sur 5"%i,"small military-style rank badge made of %d gold chevron bars on a dark plate%s"%(i," with a star on top" if i==5 else ""),"g.lvl","ui.html","medium")

# --- onglets
for k,n,fr,v in [
("sector","Secteur","Détails du secteur sélectionné","city block tile with a pin marker"),
("gangs","Gangs","Liste de tous les gangs et leurs ordres","group of three hooded silhouettes side by side"),
("arsenal","Arsenal","Objets recherchés, coûts et effets","weapon rack with a rifle and a blade"),
("research","Recherche","Arbre de recherche","branching tree diagram of three connected nodes with a flask"),
("ranking","Classement","Classement des overlords","podium with three steps and a crown"),
("log","Journal","Événements des tours passés","open notebook page with scribbled lines and a bookmark ribbon"),
("rules","Règles","Aide et règles du jeu","closed rulebook with a question mark-shaped clasp"),
]:
    add("tab","tab_"+k,n,fr,v,"sideHTML tabs","ui.html","medium")

# --- modes de victoire
for k,n,fr,v in [
("kill","Tuez-les tous","Dernier overlord debout","single raised fist holding a crown over a pile of broken helmets"),
("big40","Big 40","Premier à tenir 40 secteurs","large map grid with forty marked tiles and a gold flag"),
("siege","Siège","Tenir les QG de tous les rivaux","fortress gate under siege with a battering ram and a flag"),
("elim","Élimination ciblée","Éliminer le rival désigné","single crosshair locked on a hooded silhouette"),
("bigman","Big Man","Tenir les 4 secteurs centraux","four center tiles of a map glowing gold with a throne above"),
("armag","Armageddon","Tolérance −4, police brutale, plus de secteurs à la fin","burning skyline with a mushroom-like smoke column"),
("greed","Cupidité","Plus de cash à la fin","overflowing gold coin vault pile"),
("accept","Acceptation","Plus de soutien à la fin","crowd of raised hands beneath a glowing banner"),
("power","Pouvoir","Plus de secteurs à la fin","large map tile cluster with a gold fist stamped on it"),
("dom","Domination","Meilleur classement combiné","three small icons of coin, tile and fist orbiting a crown"),
]:
    add("mode","mode_"+k,n,fr,v,"MODES."+k,"engine.js","medium")

# --- emblèmes de factions (overlords)
for k,n,fr,v,acc in [
("player","Overlord du joueur","Emblème de l'overlord du joueur (or)","angular gold sigil of a crown cut by a vertical blade, gold accent #e3b04b","gold"),
("mother_cinder","Mother Cinder","Emblème de Mother Cinder (bleu)","stylized glowing ember inside a bun-shaped ring, steel-blue accent #78a6c9","blue"),
("pastor_sodium","Pastor Sodium","Emblème de Pastor Sodium (rouge)","salt crystal cross cut by a flame, crimson accent #c9606b","red"),
("doc_rust","Doc Rust","Emblème de Doc Rust (vert)","rusted surgical scalpel crossed with a gear, green accent #93b886","green"),
("saint_vat","Saint Vat","Emblème de Saint Vat (violet)","tank vat with a halo ring and a drop, violet accent #a58fc8","violet"),
("vantablack","Vantablack","Emblème de Vantablack (orange)","solid black circle void with a thin orange outline ring, orange accent #d28d5a","orange"),
]:
    add("faction","faction_"+k,n,fr,v,"OVERLORDS / OC","ui.html","high")
