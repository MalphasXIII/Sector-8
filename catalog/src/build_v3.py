"""Catalogue d'assets v3 : refonte des icônes défaillantes, nouveaux splash, nouvelles icônes et images de gang.
Sortie : catalog/data/assets_v3_{redo_icons,splash,new_icons,gang_art}.json + batch_v3.jsonl + palettes_v3.json

Changements de pipeline par rapport à v1/v2 :
  - 32 couleurs (au lieu de 16) ; réduction « mode » (couleur dominante par bloc) ; despeckle.
  - rendu NATIF à la taille finale (128x128 pour les icônes, 128 de hauteur pour les splash) : plus de réduction.
    S8_NATIVE=0 rétablit l'ancien rendu en multiple entier (8x / 4x) + réduction `mode`.
  - plus aucun code hexadécimal de palette dans les prompts (ils étaient dessinés comme des pastilles de couleur) ;
    les couleurs sont nommées. Seule la couleur clé magenta du détourage reste en hexadécimal.
  - les icônes de glyphe sont « sans tuile » : pas de plaque, pas de cadre, pas de bandeau de couleur
    (le cadre est du ressort de l'interface).
"""
import json, os, re, glob
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(ROOT, "data")
KEY = "#ff00ff"

NEG = ("caption, subtitle, writing, handwriting, typography, signage, label, digits, speech bubble, photorealistic, photograph, 3d render, "
       "smooth gradients, blurry, anti-aliased soft edges, vector art, cartoon, chibi, kawaii, anime, text, letters, numbers, logo, watermark, signature, "
       "multiple subjects, bright pastel colors, high-key lighting, noise artifacts, light beam, volumetric light, vignette, "
       "color swatches, rainbow stripes, row of colored squares, palette chart, color chart, grid of cells, rounded square tile, button background, "
       "frame, border, plate, badge background, scattered pixels, floating specks, debris")
FACT = [("gold", "You"), ("blue", "Mother Cinder"), ("red", "Pastor Sodium"), ("green", "Doc Rust"), ("violet", "Saint Vat"), ("orange", "Vantablack")]
FPAL = {"gold": "amber gold, dark brass", "blue": "steel blue, deep navy", "red": "brick red, dark crimson", "green": "pale green, moss green",
        "violet": "ash violet, dark plum", "orange": "burnt orange, rust"}

LOCK = ("All surfaces are blank and unmarked: no writing, no lettering, no digits, no readable symbols, no captions, no labels, no readable screens. "
        "Same art direction as every other asset of the game: dark retro cyberpunk pixel art, dystopian industrial low-tech atmosphere, "
        "1 pixel near-black outline on foreground shapes, hand-placed pixel shading without dithering, mostly desaturated charcoal and warm grey base with sparse saturated accents, "
        "hard pixel edges, no anti-aliasing, chunky pixel clusters of one consistent size, 1990s strategy game aesthetic modernized. "
        "Colors stay within near-black, charcoal, warm grey, cream, amber gold, brick red, steel blue, pale green and ash violet, with up to 32 distinct colors in total.")
GRID = ("True pixel art on a strict square grid: every visible pixel is one clean hard-edged square block of identical size, aligned to a {w}x{h} pixel grid, "
        "no sub-pixel detail, no half-pixels, no smoothing between blocks. ")

# style_id -> (préfixe, composition, négatif additionnel, transparent, éclairage)
ST = {
 "icon": ("Dark retro cyberpunk pixel art game icon, isolated frameless symbol with no tile and no plate behind it, 1 pixel near-black outline, three-tone shading with one accent highlight, strong readable silhouette,",
          "Composition: one single object or symbol, centered, filling about 80 percent of the frame, readable at 24 px.", ", scenery, background details, character", True,
          " Lit softly from the upper left, no glow halos, no gradients."),
 "ornament": ("Dark retro cyberpunk pixel art interface ornament, flat front view, scratched dark steel, brass trim and rivets, faint amber edge light,",
          "Composition: perfectly flat, symmetrical, straight edges that repeat cleanly, nothing else in the frame.", ", perspective, character, scenery", True,
          " Lit softly from the upper left, no glow halos, no gradients."),
 "banner": ("Dark retro cyberpunk pixel art wide banner illustration, panoramic strip, dystopian megacity, crisp hard-edged pixel clusters, no dithering, dramatic amber key light with cold cyan fill,",
          "Composition: very wide panoramic strip, the subject sits in the right half, the left third stays dark and calm so interface text can overlay it, no border.", ", frame, border, portrait crop, text", False,
          " Amber key light from the upper left with cold cyan fill light."),
 "scene": ("Dark retro cyberpunk pixel art wide cinematic scene, dystopian megacity, crisp hard-edged pixel clusters, no dithering, rain and smog, dramatic amber key light with cold cyan fill,",
          "Composition: 16:9 landscape, strong foreground silhouette, one clear focal point in the right third, the left third stays darker and calm so interface text can overlay it.", ", frame, border, portrait crop", False,
          " Amber key light from the upper left with cold cyan fill light."),
 "small_scene": ("Dark retro cyberpunk pixel art small vignette illustration, one clear subject on a dark simple backdrop, crisp hard-edged pixel clusters, no dithering,",
          "Composition: one centered subject, calm dark backdrop with very little detail, readable at 96 px.", ", frame, border, multiple subjects, busy background", False,
          " Amber key light from the upper left with cold cyan fill light."),
 "portrait": ("Dark retro cyberpunk pixel art character portrait, head and shoulders, three-quarter view, dystopian megacity gangster, crisp hard-edged pixel clusters, no dithering,",
          "Composition: one character, head and shoulders, centered, plain dark backdrop, strong rim light, expressive but no readable text.", ", full body, multiple characters, scenery", False,
          " Amber key light from the upper left with cold cyan rim light."),
 "tall": ("Dark retro cyberpunk pixel art tall character card illustration, full figure, dramatic low angle, dystopian megacity, crisp hard-edged pixel clusters, no dithering,",
          "Composition: portrait orientation, one heroic figure filling the frame from head to knees, dark simple backdrop with a faint skyline, no border.", ", multiple characters, frame, border, text", False,
          " Amber key light from the upper left with cold cyan fill light."),
}

# Taille finale unifiée : icônes et portraits 128x128, splash 128 de hauteur (largeur au même rapport, multiple de 8),
# images hautes 128 de large. Rendu NATIF (scale 1) : le modèle dessine directement à la taille finale, sans réduction.
# S8_NATIVE=0 rétablit l'ancien rendu en multiple entier (8x / 4x) suivi d'une réduction `mode`.
NATIVE = os.environ.get("S8_NATIVE", "1") != "0"
def unify(w, h, scale):
    if not NATIVE: return w, h, scale
    if w == h: return 128, 128, 1
    if w > h: return min(512, max(8, round(w * 128 / h / 8) * 8)), 128, 1
    return 128, max(8, round(h * 128 / w / 8) * 8), 1

def render(w, h, scale):
    return w * scale, h * scale

def build(id_, name, cat, sub, w, h, scale, style, visual, desc, prio, placement, palette="chaos_dark", extra=None, ref="", status="pending", reason=None):
    pre, comp, neg, transp, lit = ST[style]
    if not id_.startswith("deco_"): w, h, scale = unify(w, h, scale)   # ornements filiformes : taille d'origine
    rw, rh = render(w, h, scale)
    fp = ("The single accent color of this subject is the faction ramp %s; every other color stays neutral charcoal or grey. " % FPAL[palette[8:]]) if palette.startswith("faction_") else ""
    head = ("Isolated on a perfectly flat solid magenta (%s) background that fills the whole frame to the edges, nothing else in the frame, no gradient, no scenery. " % KEY) if transp else ""
    prompt = "%s%s %sSubject: %s. %s %s%s%s %s No text, no letters, no watermark, no signature." % (
        head, pre, GRID.format(w=w, h=h), visual, comp, fp, "", "", LOCK + lit)
    d = {"id": id_, "name": name, "category": cat, "subcategory": sub, "description": desc + " Rendu : " + visual + ".",
         "generation": {"prompt": prompt, "negative_prompt": NEG + neg, "seed": None, "model": "z-image-turbo", "style_id": "v3_" + style,
                        "render_width": rw, "render_height": rh, "scale_factor": scale},
         "output": {"width": w, "height": h, "format": "png", "transparent_background": transp, "palette": palette,
                    "path": "%s/%s/%s.png" % (cat, sub, id_),
                    "postprocess": {"downscale": "mode" if scale > 1 else "none", "quantize_colors": 32, "dither": "none", "despeckle": True,
                                    "background_removal": ("chroma_key:" + KEY) if transp else "none"}},
         "metadata": {"game_reference": ref, "priority": prio, "status": status, "placement": placement}}
    if reason: d["metadata"]["redo_reason"] = reason
    if extra: d["metadata"].update(extra)
    return d

# =====================================================================================================
# 1. ICÔNES À REFAIRE (défauts constatés sur les planches : bandeaux de pastilles de couleur, tuile de fond,
#    pixels parasites, texte parasite, détourage raté, silhouettes illisibles)
# =====================================================================================================
SW = "bandeau de pastilles de couleur / fond en tuile"
NOISE = "pixels parasites autour du sujet"
TXT = "texte parasite dans l'image"
BG = "fond non détouré"
WEAK = "silhouette illisible"
REDO = {
 # actions
 **{k: SW for k in "action_advice action_attack action_bribe action_chaos action_control action_equip action_give action_hire action_influence action_move action_sell action_snitch action_terminate action_research action_heal action_hide".split()},
 "action_reroll": WEAK,
 # diplomatie / dossiers / événements / opérations / relations
 "icon_dip_accept": NOISE, "icon_dip_buy": NOISE, "icon_dip_sell": NOISE, "icon_dip_tribute": "cadre gris parasite", "icon_compat_good": NOISE,
 "icon_ev_capture": WEAK, "icon_dossier_leak": WEAK, "icon_hud_gangcap": NOISE, "icon_hud_tip": NOISE,
 "icon_op_agent_away": NOISE, "icon_op_flatline": NOISE, "icon_op_return_hq": NOISE, "icon_op_res_burned": WEAK, "icon_op_res_captured": WEAK,
 "icon_rel_war": NOISE, "icon_rel_vassal": WEAK, "icon_rel_integrate": WEAK, "icon_status_flagged": WEAK,
 # factions
 "faction_doc_rust": SW, "faction_mother_cinder": SW, "faction_player": SW, "faction_vantablack": WEAK, "faction_saint_vat": WEAK,
 # modes
 "mode_accept": TXT, "mode_armag": SW, "mode_big40": TXT, "mode_bigman": SW, "mode_dom": SW, "mode_elim": SW, "mode_greed": SW, "mode_kill": SW, "mode_power": SW, "mode_siege": SW,
 # pouvoirs
 "power_eye": BG, "power_jam": BG, "power_rack": SW, "power_sab": SW, "power_med": SW,
 # ressources, emplacements, stats, statuts, onglets
 "res_force": SW, "res_income": WEAK, "res_support": TXT, "res_upkeep": SW,
 "slot_amplifier": SW, "slot_armor": SW, "slot_melee": SW, "slot_ranged": SW,
 **{k: SW for k in "stat_atk stat_cha stat_ctr stat_det stat_fig stat_hel stat_inf stat_mar stat_res stat_stl".split()},
 "status_dice_hit": SW, "status_hidden": SW, "status_level_up": SW, "status_new_recruit": SW, "status_own_gang": "carré blanc vide",
 "status_retaliation": TXT, "status_site_controlled": SW, "status_site_pending": SW, "status_unexplored": SW,
 "tab_gangs": SW, "tab_sector": SW, "tab_rules": SW,
 # objets
 "item_metal_pipe": BG, "item_monom_rod": BG, "item_thunder_mace": NOISE, "item_vitamins": BG, "item_sword": WEAK,
}
# sujets réécrits quand l'ancien posait problème (texte, silhouette) ; sinon on réutilise le sujet d'origine
VIS = {
 "status_retaliation": "a sharp amber arrow bending back in a tight U-turn toward its source, over a small cracked round shield",
 "mode_accept": "two hands shaking over a stack of banknotes, a small gavel resting beside them",
 "mode_big40": "a gold flag planted on top of a tall stack of many tiny city-block tiles",
 "res_support": "three raised fists of different skin tones side by side, seen from the front",
 "faction_vantablack": "a matte black stealth mask with a single glowing orange eye slit, orange rim light on the edges, on a dark circular emblem",
 "faction_saint_vat": "a purple chemical vat with a cracked glass dome and a small halo above it, ash violet accent",
 "icon_ev_capture": "a pennant pole being planted into a small isometric city-block tile, the cloth snapping in the wind",
 "icon_dossier_leak": "a manila folder with a few paper sheets flying out of it and a small glowing leak mark",
 "icon_op_res_burned": "a half burned manila folder with ash and a glowing ember edge",
 "icon_op_res_captured": "a pair of steel handcuffs closed around a dark silhouette's wrist, front view",
 "icon_rel_vassal": "a small crowned figure kneeling in front of a larger throne, simple silhouettes",
 "icon_rel_integrate": "two halves of different colored gang emblems merging into one, a zipper-like seam between them",
 "icon_status_flagged": "a bright red pennant flag on a short pole, tilted, flat red cloth",
 "icon_op_flatline": "a heart-monitor line going flat across a small dark screen, tiny red dot at the end",
 "action_reroll": "two six-sided dice tumbling, one in motion with a curved arrow behind it",
 "res_income": "a stack of coins with an upward arrow growing out of it",
 "status_own_gang": "a stylized raised fist inside a small crowd of silhouettes, the fist drawn in amber gold",
 "action_attack": "a crosshair over a clenched fist, impact lines",
 "action_move": "a boot print with a bold arrow pointing forward",
 "slot_armor": "an armored chest plate with shoulder guards, front view",
 "slot_melee": "a lead pipe crossed with a combat knife",
 "slot_ranged": "a compact pistol seen from the side",
 "slot_amplifier": "a small glowing implant chip with two contact pins",
 "tab_rules": "a closed thick rulebook with a round brass clasp and worn corners",
 "mode_power": "a gold fist raised above a small cluster of hex tiles",
 "action_hide": "a hooded silhouette sinking into a cardboard box, only the eyes visible",
}

def load_existing():
    out = {}
    for f in ("assets_icons.json", "assets_ui_icons.json", "assets_ui_hud.json"):
        for a in json.load(open(os.path.join(D, f), encoding="utf-8"))["assets"]:
            out[a["id"]] = a
    return out

def subject_of(a):
    m = re.search(r"Subject: (.*?)\. (?:Composition|All surfaces)", a["generation"]["prompt"], re.S)
    s = m.group(1) if m else a["description"]
    s = re.sub(r"[,;]?\s*(?:subject )?palette[^.]*", "", s)               # plus de listes de couleurs hexadécimales
    s = re.sub(r"#[0-9a-fA-F]{6}", "", s)
    s = re.sub(r"^(?:a|an) (?:bladed melee weapon|armor|piece of armor|firearm|ranged weapon|amplifier)[^:]*:\s*", "", s)
    s = re.sub(r",? (?:on|over|inside|within) a dark (?:slot )?(?:plate|tile|panel|slot)\b", "", s)
    s = s.replace("question mark-shaped clasp", "round brass clasp")
    return s.strip(" ,.")

def redo_icons():
    ex = load_existing(); out = []; miss = []
    for key, reason in REDO.items():
        a = ex.get(key) or next((v for k, v in ex.items() if k.startswith(key)), None)
        if not a: miss.append(key); continue
        vis = VIS.get(key) or subject_of(a)
        out.append(build(a["id"], a["name"], a["category"], a["subcategory"], 64, 64, 8, "icon", vis, a["description"].split(" Rendu")[0],
                         "high" if a["subcategory"] in ("action", "stat", "tab", "slot", "faction", "mode") else "medium",
                         a["metadata"].get("placement", a["metadata"].get("game_reference", "")),
                         palette=a["output"]["palette"], ref=a["metadata"].get("game_reference", ""), reason=reason,
                         extra={"replaces": "assets/final/" + a["output"]["path"]}))
    return out, miss

# =====================================================================================================
# 2. NOUVELLES ICÔNES (HUD, journal, ordres, ressources, statuts, traits, sites, ornements)
# =====================================================================================================
NEW = []
def ni(id_, name, sub, vis, placement, w=64, scale=8, style="icon", prio="medium", desc=None):
    NEW.append(build(id_, name, "icon", sub, w, w, scale, style, vis, desc or name + ".", prio, placement))

# --- HUD / contrôles (32 px)
for i, n, v, pl in [
 ("hud_turn_clock", "Horloge de tour", "a small analog clock whose hands point at 11 o'clock, amber face", "compteur de tour, barre du haut"),
 ("hud_save", "Sauvegarder", "a floppy disk with a metal shutter and a small down arrow", "bouton Sauvegardes"),
 ("hud_load", "Charger", "a floppy disk with an up arrow leaving it", "fenêtre Sauvegardes"),
 ("hud_settings", "Réglages", "a chunky six-tooth gear with a round hole", "menu"),
 ("hud_help", "Aide", "a large chunky question-mark shape made of one solid blocky glyph with a dot below, amber", "onglet Règles"),
 ("hud_sound_on", "Son activé", "a small speaker with two curved sound waves", "menu"),
 ("hud_sound_off", "Son coupé", "a small speaker with a diagonal slash across it", "menu"),
 ("hud_zoom_in", "Zoom +", "a magnifying glass with a plus sign inside the lens", "contrôles de carte"),
 ("hud_zoom_out", "Zoom −", "a magnifying glass with a minus sign inside the lens", "contrôles de carte"),
 ("hud_recenter", "Recentrer", "a crosshair with four corner brackets", "contrôles de carte"),
 ("hud_filter", "Filtre", "a funnel shape with three short horizontal lines above it", "tableaux"),
 ("hud_sort", "Tri", "three horizontal bars of decreasing length with a small down arrow", "tableaux"),
 ("hud_link_squads", "Liens squads → carte", "a small gang token connected by a thin dotted line to a map hex cell", "case à cocher de l'onglet Gangs"),
 ("hud_cyberdeck", "Cyberdeck", "a flat hacker cyberdeck laptop open with a green glowing blank screen and a few cables", "en-tête du Cyberdeck"),
 ("hud_collapse", "Replier", "a thick chevron pointing up", "en-têtes repliables"),
 ("hud_expand", "Déplier", "a thick chevron pointing down", "en-têtes repliables"),
 ("hud_check", "Valider", "a bold check mark in pale green", "listes, cases"),
 ("hud_info", "Information", "a round lamp-like circle with a lowercase i drawn as a dot and a bar, no letters, only blocks", "bulles d'aide"),
 ("hud_close", "Fermer", "a bold X made of two crossing bars", "fenêtres"),
 ("hud_pin", "Épingler", "a map pin with a round head", "secteur suivi"),
 ("hud_search", "Rechercher", "a magnifying glass, plain", "listes"),
 ("hud_undo", "Annuler", "a thick curved arrow turning back to the left", "ordres"),
 ("hud_lock", "Verrouillé", "a closed padlock", "objets légendaires, actions impossibles"),
 ("hud_eye_toggle", "Afficher / masquer", "an open eye with a small slash option, simple", "filtres de carte"),
 ("hud_layers", "Calques de carte", "three stacked flat diamond-shaped layers", "contrôles de carte"),
]: ni(i, n, "hud", v, pl, w=32, scale=8)

# --- journal / console (32 px)
for i, n, v in [
 ("log_combat", "Combat", "two crossed combat knives with a tiny spark between the blades"),
 ("log_move", "Déplacement", "a boot print with a short arrow"),
 ("log_buy", "Achat", "a shopping crate with a small coin above it"),
 ("log_sell", "Vente", "a shopping crate with a coin leaving it to the right"),
 ("log_hire", "Recrutement", "a hand holding out a small bundle of banknotes toward a silhouette"),
 ("log_fire", "Renvoi", "a silhouette walking away through an open door"),
 ("log_research", "Recherche", "a glass flask with a bubbling green liquid"),
 ("log_op", "Opération", "a black mask with two eye slits"),
 ("log_diplo", "Diplomatie", "two hands clasped over a small folded paper"),
 ("log_police", "Police", "a flashing police light on a short mount, red and blue"),
 ("log_income", "Revenu", "a coin with a small arrow pointing into a pocket"),
 ("log_upkeep", "Entretien", "a wrench crossed with a coin"),
 ("log_levelup", "Promotion", "a single gold chevron with a small star above"),
 ("log_death", "Perte", "a small skull with a crack"),
 ("log_capture", "Prise de secteur", "a pennant pole planted into a hex tile"),
 ("log_equip", "Équipement", "a rifle silhouette over a small helmet"),
]: ni(i, n, "log", v, "journal et Cyberdeck", w=32, scale=8)

# --- ordres rapides (menu déroulant des Gangs)
for i, n, v in [
 ("order_move", "Déplacer", "a bold arrow over a hexagon tile outline"),
 ("order_rest", "Se reposer", "a crescent moon over a small bedroll"),
 ("order_patrol", "Patrouiller", "two small boot prints looping around a dotted circle"),
 ("order_fortify", "Fortifier", "a stack of sandbags with a small flag"),
 ("order_scout", "Reconnaître", "a pair of binoculars with a tiny radar arc"),
 ("order_guard", "Garder", "a round steel shield with a rivet"),
]: ni(i, n, "order", v, "menu d'ordres de l'onglet Gangs", w=32, scale=8)

# --- ressources et économie
for i, n, v in [
 ("res_heat", "Attention policière", "a police badge shield with a small flame behind it"),
 ("res_loot", "Butin", "an open duffel bag overflowing with coins and a gold bar"),
 ("res_bribe_fund", "Caisse noire", "a small steel strongbox with a coin slot"),
 ("res_black_market", "Marché noir", "a trench-coat silhouette opening to reveal rows of small gadgets"),
 ("res_intel", "Renseignement", "a manila folder with a glowing eye mark on the cover"),
 ("res_data_shard", "Éclat de données", "a small glowing cyan crystal chip with circuit traces"),
 ("res_contract", "Contrat", "a rolled scroll tied with a red cord and a wax seal"),
 ("res_scrap", "Ferraille", "a pile of twisted scrap metal and gears"),
 ("res_influence", "Influence", "a speech-wave radiating from a megaphone"),
]: ni(i, n, "resource", v, "barre du haut, économie, rapports", prio="medium")

# --- statuts
for i, n, v in [
 ("status_wounded", "Blessé", "a bandaged arm with a small red stain"),
 ("status_legendary", "Légendaire", "a gold laurel wreath around a small star"),
 ("status_in_transit", "En transit", "a dotted line ending in an arrow over a small van"),
 ("status_under_fire", "Sous le feu", "three bullet impacts on a steel plate with sparks"),
 ("status_burning_site", "Site en feu", "a small building with flames coming out of its windows"),
 ("status_blackout", "Black-out", "a broken light bulb with a dark halo"),
 ("status_lockdown", "Bouclage", "a steel shutter half lowered with hazard stripes"),
 ("status_hacked", "Piraté", "a small monitor with a skull-shaped glitch pattern, no text"),
 ("status_marked", "Cible marquée", "a red target ring over a silhouette"),
 ("status_bounty", "Prime", "a torn wanted-poster shaped sheet with a blank silhouette and a coin"),
 ("status_hostage", "Otage", "a silhouette with bound hands and a small bag over the head"),
 ("status_cooldown", "Indisponible", "an hourglass with a slash"),
]: ni(i, n, "status", v, "marqueurs de carte, listes de squads", prio="medium")

# --- traits d'overlord / diplomatie
for i, n, v in [
 ("trait_aggressive", "Belliqueux", "a clenched spiked gauntlet raised up"),
 ("trait_merchant", "Marchand", "a pair of old brass scales weighing coins"),
 ("trait_schemer", "Intrigant", "a chess knight piece with a thin dagger behind it"),
 ("trait_turtle", "Retranché", "a fortified bunker door with a heavy bar"),
 ("trait_expansionist", "Expansionniste", "a hex tile spreading into several smaller hex tiles with arrows"),
 ("trait_loyal", "Loyal", "two interlocked chain links in gold"),
]: ni(i, n, "trait", v, "fiches d'overlord, Back-channels", prio="low")
for i, n, v in [
 ("dip_ultimatum", "Ultimatum", "a lit fuse burning toward a small bomb with a clock face"),
 ("dip_gift", "Cadeau", "a wrapped parcel with a bow and a small amber coin"),
 ("dip_embargo", "Embargo", "a crate sealed with crossed hazard tape"),
 ("dip_intel_trade", "Échange d'infos", "two folders swapping places with two arrows"),
 ("dip_ceasefire", "Cessez-le-feu", "a white-flag pole planted beside a broken gun"),
 ("dip_ally_call", "Appel aux alliés", "a hand-held radio with signal waves going out"),
]: ni(i, n, "dip", v, "Back-channels, propositions", prio="low")

# --- glyphes de sites (32 px) : un par site
SITES = [("arboretum", "Arboretum", "a small glass dome with a green tree inside"), ("arena", "Arena", "a round stadium seen from the front with a gate"),
 ("back_alley_network", "Back Alley Network", "a narrow alley with a single lit lamp"), ("bar_dance_club", "Bar/Dance Club", "a cocktail glass with a small star above"),
 ("casino", "Casino", "a pair of dice over a roulette wheel"), ("clinic", "Clinic", "a small building with a cross on the door"),
 ("condos", "Condos", "a tall apartment block with lit windows"), ("corporate_towers", "Corporate Towers", "two glass skyscrapers side by side"),
 ("factory", "Factory", "a factory with a chimney and a gear"), ("gym", "Gym", "a barbell with two heavy plates"),
 ("headquarters", "Headquarters", "a fortified tower with a flag"), ("hospital", "Hospital", "a larger building with a cross and a helipad"),
 ("housing", "Housing", "a low block of flats with a laundry line"), ("mass_media_station", "Mass Media Station", "a broadcast tower with radio arcs"),
 ("museum", "Museum", "a columned building with a pediment"), ("offices", "Offices", "a mid-rise office block with a grid of windows"),
 ("parking_lot", "Parking Lot", "a flat lot with painted lines and a small car"), ("research_lab", "Research Lab", "a building with a satellite dish and a flask"),
 ("science_center", "Science Center", "a domed observatory with an atom symbol made of blocks"), ("temple", "Temple", "a small pagoda-like temple with a flame"),
 ("vacant_lot", "Vacant Lot", "an empty fenced lot with weeds and a broken sign"), ("waste_incinerator", "Waste Incinerator", "a squat furnace building with a tall smoking chimney")]
for i, n, v in SITES:
    ni("site_glyph_" + i, "Glyphe — " + n, "site_glyph", v + ", compact building icon", "tableau des sites, secteur", w=32, scale=8, desc="Glyphe compact du site " + n + ".")

# --- ornements de HUD
def orn(i, n, v, w, h, scale=8, pl=""):
    NEW.append(build(i, n, "icon", "ornament", w, h, scale, "ornament", v, n + ".", "low", pl))
for c in ("tl", "tr", "bl", "br"):
    orn("deco_corner_" + c, "Angle de fenêtre " + c.upper(), "a chamfered steel window corner piece with two rivets and a thin brass edge, oriented for the %s corner" % {"tl": "top-left", "tr": "top-right", "bl": "bottom-left", "br": "bottom-right"}[c], 32, 32, pl="coins des fenêtres")
for k, v in [("a", "a thin horizontal steel divider with a small diamond in the middle and tapering ends"),
             ("b", "a horizontal divider made of a dashed amber line with a central rivet"),
             ("c", "a horizontal circuit-trace divider with three small solder nodes")]:
    orn("deco_divider_" + k, "Séparateur " + k.upper(), v, 96, 8, pl="séparateurs de sections")
orn("deco_rivet_row", "Rangée de rivets", "a horizontal row of evenly spaced steel rivets on a thin dark strip", 96, 8, pl="bords de panneaux")
orn("deco_hazard_tape", "Ruban de danger", "a horizontal strip of diagonal amber and black hazard stripes", 96, 16, pl="fenêtres d'alerte, rapport")
orn("deco_circuit_h", "Piste de circuit", "a horizontal strip of green circuit board traces with tiny solder pads", 96, 16, pl="pied de la console")
orn("deco_barcode", "Code-barres", "a small abstract barcode made of vertical bars of varied width, no digits", 48, 16, pl="cartes de dossier")
orn("deco_warning_decal", "Décalque d'avertissement", "a small triangular warning decal with an abstract lightning bolt, scuffed", 32, 32, pl="alertes")
orn("deco_flourish_l", "Fioriture de titre gauche", "a left-pointing ornamental steel and brass end flourish for a title bar", 96, 24, pl="titres de fenêtre")
orn("deco_flourish_r", "Fioriture de titre droite", "a right-pointing ornamental steel and brass end flourish for a title bar", 96, 24, pl="titres de fenêtre")
for t, v in [("fist", "a clenched fist inside a circle drawn in rough spray paint"), ("crown", "a crooked crown drawn in rough spray paint"),
             ("spiral", "a spiral drawn in rough spray paint"), ("arrow", "a bold arrow pointing up-right drawn in rough spray paint")]:
    ni("deco_tag_" + t, "Tag — " + t, "ornament", v + ", abstract street-art tag, no letters", "fonds de fenêtres, séparateurs", prio="low")

# =====================================================================================================
# 3. SPLASH (bandeaux d'onglets et de fenêtres, scènes, états vides, illustrations de règles)
# =====================================================================================================
SP = []
def sp(id_, name, sub, w, h, scale, style, vis, placement, prio="medium", desc=None):
    SP.append(build(id_, name, "splash", sub, w, h, scale, style, vis, desc or name + ".", prio, placement))

# --- bandeaux 256x64 (rendu 1024x256)
for i, n, v, pl in [
 ("banner_sector", "Secteur", "a rain-soaked street corner of a dense city block, neon-lit shop fronts, one small gang silhouette leaning on a wall", "tête de l'onglet Secteur"),
 ("banner_gangs", "Gangs", "a line of gang silhouettes of different builds standing under a flickering street lamp", "tête de l'onglet Gangs"),
 ("banner_research", "Recherche", "a cramped back-room lab with beakers, glowing screens and cables", "tête de l'onglet Recherche"),
 ("banner_backchannel", "Back-channels", "a dim back room with a table, several burner phones and one hanging lamp", "tête de l'onglet Back-channels"),
 ("banner_ranking", "Classement", "a rooftop podium with three platforms and a city skyline behind it", "tête de l'onglet Classement"),
 ("banner_log", "Journal", "a worn desk with an open ledger, a lamp and a cup of coffee", "tête de l'onglet Journal"),
 ("banner_rules", "Règles", "a blueprint table with rolled plans pinned under a lamp", "tête de l'onglet Règles"),
 ("banner_economy", "Économie", "a back-office counting room with stacks of banknotes and a heavy steel safe", "fenêtre Économie"),
 ("banner_arsenal", "Arsenal", "a wall rack of improvised weapons and armor lit by a single bulb", "fenêtre Arsenal"),
 ("banner_squads", "Squads", "a lineup of armed silhouettes in an underpass, seen from a low angle", "fenêtre Squads"),
 ("banner_recruit", "Recrutement", "a dark alley where three silhouettes wait under a hanging lamp", "bandeau Recrutement"),
 ("banner_machines", "Machines", "a garage with a rusty tank, a motorbike and a hanging chain hoist", "fenêtre Machines"),
 ("banner_saves", "Sauvegardes", "a wall of blinking server racks with tangled cables", "fenêtre Sauvegardes"),
 ("banner_menu", "Menu", "a rooftop antenna forest against an amber smog sky", "fenêtre Menu"),
 ("banner_report_quiet", "Rapport — tour calme", "an empty rain-wet street at dawn, one lit shop window", "rapport de tour sans combat"),
 ("banner_report_fight", "Rapport — accrochages", "muzzle flashes down a dark street with silhouettes taking cover behind a wreck", "rapport de tour avec combats"),
 ("banner_report_op", "Rapport — opération", "a silhouette on a rooftop with a rope descending toward a lit window", "rapport avec black op"),
 ("banner_diplo_offer", "Proposition reçue", "two silhouettes meeting in a parking garage under a flickering light", "proposition diplomatique"),
 ("banner_advice", "Conseils", "a lone advisor silhouette with a tablet under a street lamp", "fenêtre Conseils"),
]: sp(i, n, "banner", 256, 64, 4, "banner", v, pl)

# --- fonds de quartier 320x180 (rendu 1280x720)
for c, n, v in [("up", "Haut-quartier", "gleaming dark luxury towers with amber lit terraces, polished plazas and a private helipad under rain"),
                ("um", "Quartier aisé", "tidy upscale blocks with cyan window glow, clean wet asphalt and a small park"),
                ("mi", "Banlieue moyenne", "patched suburban roofs, parked vehicles, cracked streets and a few amber street lamps"),
                ("lm", "Quartier ouvrier", "dense tenement stacks with laundry lines, pipes, rust stains and puddles"),
                ("lo", "Bas-fonds", "slum shanties of tarps and scrap metal, oil puddles, tangled cables and scattered embers")]:
    sp("district_bg_" + c, "Fond — " + n, "district", 320, 180, 4, "scene", v, "carte d'info du secteur, fond du quartier " + n)

# --- scènes de création par overlord
for fid, who in FACT:
    sp("setup_" + fid, "Repaire — " + who, "setup", 320, 180, 4, "scene",
       "the hideout of a gang overlord, a throne-like chair in a converted warehouse, banners and lamps in %s tones, rain on a high window" % FPAL[fid],
       "écran de création de partie, arrière-plan quand on choisit " + who)

# --- héros de sites (22 sites => 10 principaux) 192x96 (rendu 768x384)
for i, n, v in [("casino", "Casino", "the neon-lit front of a casino with a long queue of silhouettes under rain"), ("hospital", "Hospital", "a hospital entrance with ambulances and a green cross glow at night"),
                ("factory", "Factory", "a factory yard with smoking chimneys, conveyor belts and orange furnace light"), ("temple", "Temple", "a small incense-lit temple courtyard between tower blocks"),
                ("arena", "Arena", "a cage-fighting arena packed with silhouettes under hard white lamps"), ("research_lab", "Research Lab", "a glass-walled lab with green glowing tanks seen from the street"),
                ("corporate_towers", "Corporate Towers", "two glass skyscrapers with amber lit floors and security drones"), ("back_alley_network", "Back Alley Network", "a labyrinth of alleys with market stalls and hanging cables"),
                ("mass_media_station", "Mass Media Station", "a broadcast tower with giant dim screens and cables across the street"), ("headquarters", "Headquarters", "a fortified headquarters with searchlights, sandbags and armed silhouettes")]:
    sp("site_hero_" + i, "Site — " + n, "site", 192, 96, 4, "scene", v, "carte d'info du secteur quand le site est sélectionné", prio="low")

# --- transitions de tour et fins de partie 320x180
for i, n, v, pl in [("turn_dawn", "Aube", "dawn over the megacity, amber light on wet rooftops, a few lit windows", "transition de tour, tour calme"),
                    ("turn_night_rain", "Nuit de pluie", "heavy rain at night on a crowded neon street seen from above", "transition de tour, nuit"),
                    ("turn_tension", "Tension", "a quiet street with two gangs facing each other far apart under red light", "transition de tour, guerre déclarée"),
                    ("turn_ceasefire", "Trêve", "a rooftop meeting with two distant silhouettes under a white flag at sunrise", "transition de tour, paix"),
                    ("defeat_eliminated", "Défaite — éliminé", "an overturned throne in a burning headquarters, rain through a broken roof", "fin de partie : éliminé"),
                    ("defeat_betrayed", "Défaite — trahi", "a lone silhouette in a corridor facing three allies lowering their weapons", "fin de partie : trahison"),
                    ("defeat_bankrupt", "Défaite — ruiné", "an empty vault with scattered banknotes and a collapsed gang banner", "fin de partie : ruine"),
                    ("title_alt_day", "Titre — journée", "a megacity at midday under heavy amber smog, a lone figure on a rooftop", "variante de l'écran-titre"),
                    ("title_alt_storm", "Titre — orage", "a storm over the megacity with lightning behind distant towers", "variante de l'écran-titre"),
                    ("title_alt_rooftops", "Titre — toits", "a crowd of rooftop antennas and water tanks with a distant glowing skyline", "variante de l'écran-titre")]:
    sp(i, n, "scene", 320, 180, 4, "scene", v, pl)

# --- états vides 128x96 (rendu 1024x768)
for i, n, v, pl in [("empty_research", "Rien à rechercher", "an empty lab bench with a single dusty flask and a dark screen", "onglet Recherche sans squad apte"),
                    ("empty_gangs", "Aucun gang", "an empty street corner with a lone lamp and a gang banner on the ground", "liste de gangs vide"),
                    ("empty_log", "Journal vide", "a blank notebook on a desk with a pencil", "Journal et Cyberdeck vides"),
                    ("empty_dossiers", "Aucun dossier", "an empty filing cabinet with open drawers", "Back-channels sans dossier"),
                    ("empty_offers", "Aucune offre", "a silent phone on a table in a dark room", "Back-channels sans proposition"),
                    ("empty_squads", "Aucun squad", "an empty parking space with chalk outlines of boots", "fenêtre Squads vide"),
                    ("empty_enemies", "Aucun ennemi", "a quiet sector street with a flickering sign and no one around", "secteur sans adversaire"),
                    ("empty_orders", "Tous les ordres donnés", "a locked steel briefcase and a sealed envelope on a desk", "tous les gangs ont un ordre")]:
    sp(i, n, "empty", 128, 96, 8, "small_scene", v, pl, prio="medium")

# --- illustrations de règles 160x90 (rendu 1280x720)
for i, n, v in [("rules_turn", "Le tour", "a circular clock-like diagram of a city with four arrows around it, orders then combats then movement then income"),
                ("rules_combat", "Le combat", "two gang silhouettes clashing under a streetlight with three dice in the foreground"),
                ("rules_territory", "Les secteurs", "a hexagonal city map with several owned hexes outlined in different colors"),
                ("rules_economy", "L'économie", "a stack of coins feeding a machine that outputs small figures"),
                ("rules_diplomacy", "La diplomatie", "two overlords at a table passing a folded paper under a lamp"),
                ("rules_blackops", "Les black ops", "a masked agent on a rooftop reaching into a vent with a glowing wire")]:
    sp(i, n, "rules", 160, 90, 8, "scene", v, "onglet Règles, une illustration par chapitre", prio="low")

# --- astuces 96x96 (rendu 768x768)
for i, n, v in [("tip_economy", "Astuce économie", "a coin stack beside a small calculator-like device"), ("tip_combat", "Astuce combat", "a dice trio and a crossed pair of knives"),
                ("tip_ops", "Astuce black ops", "a masked silhouette peeking from behind a crate"), ("tip_diplo", "Astuce diplomatie", "a handshake in a dim alley"),
                ("tip_research", "Astuce recherche", "a flask and a lightbulb on a bench"), ("tip_police", "Astuce police", "a police light on a wet street")]:
    sp(i, n, "tip", 96, 96, 8, "small_scene", v, "panneau Conseil du bas gauche", prio="low")

# =====================================================================================================
# 4. IMAGES DE GANG
# =====================================================================================================
GA = []
def ga(id_, name, sub, w, h, scale, style, vis, placement, prio="medium", palette="chaos_dark", desc=None):
    GA.append(build(id_, name, "gangart", sub, w, h, scale, style, vis, desc or name + ".", prio, placement, palette=palette))

ARCH = [("melee", "Corps à corps", "brawlers with pipes and knives charging through a smoky underpass"), ("ranged", "Tireurs", "riflemen on a catwalk silhouetted against a neon sign"),
        ("heavy", "Lourds", "heavily armored brutes with shields advancing in a narrow corridor"), ("tech", "Techs", "hackers hunched over glowing cyberdecks among cables"),
        ("stealth", "Furtifs", "cloaked infiltrators crouching on a rain-slick rooftop edge"), ("medic", "Médics", "street medics tending to a wounded fighter under a green lamp"),
        ("leader", "Chefs", "a charismatic leader flanked by guards in a banner-hung warehouse"), ("psychic", "Psychiques", "cultists in a circle with floating debris and violet light"),
        ("mob", "Foules", "a large angry crowd with improvised torches filling a plaza")]
for k, n, v in ARCH:
    ga("gang_banner_" + k, "Bandeau d'archétype — " + n, "banner", 256, 64, 4, "banner", v, "en-tête de la fiche de gang selon l'archétype du squad")
ga("gang_banner_vehicle", "Bandeau — Machines", "banner", 256, 64, 4, "banner", "a rusty armored vehicle and a motorbike idling in a floodlit garage", "en-tête de la fiche d'une machine")

LEG = [("trigger_jack", "Trigger Jack", "a lean noir gunslinger in a long coat and wide hat, two chrome revolvers, casino neon behind him"),
       ("bloom_guy", "Bloom Guy", "a grinning demolition expert whose chest harness blooms with petal-shaped charges, orange blast glow"),
       ("kane_spinkless", "Kane Spinkless", "a hunched sinister enforcer with an exposed articulated spine implant and dark bandages"),
       ("count_vlad", "Count Vlad", "a pale aristocratic gang lord in a high collared cape with a red-lined hood, candle light"),
       ("red_judge", "Red Judge", "a crimson-robed executioner judge holding a heavy gavel-hammer, courtroom shadows behind him"),
       ("jack_baumer", "Jack Baumer", "a grim federal agent in a rolled-sleeve shirt and tactical vest with a pistol, urgent expression"),
       ("walker_karate", "Walker Karate", "a stern martial artist in a leather vest and cowboy boots in a low kick stance, dusty alley")]
for i, n, v in LEG:
    ga("legend_" + i, "Carte légendaire — " + n, "legend", 192, 256, 4, "tall", v + ", original character design inspired only by the squad name", "fiche du squad légendaire, recrutement, rapport", prio="high")
for i, n, v in [("unknown_a", "Squad inconnu A", "a full silhouette whose face is hidden by digital static, hooded"), ("unknown_b", "Squad inconnu B", "a group of three silhouettes seen through a rain-covered window"),
                ("unknown_c", "Squad inconnu C", "a bulky silhouette with a glowing red eye behind a chain-link fence")]:
    ga("gang_" + i, n, "unknown", 128, 128, 8, "portrait", v, "portrait de remplacement pour les squads adverses repérés mais non identifiés", prio="medium")
MOODS = [("pleased", "satisfait", "a faint satisfied smirk, relaxed shoulders"), ("hostile", "hostile", "a cold hard glare, jaw clenched"), ("scheming", "calculateur", "one raised eyebrow and a thin knowing smile")]
OV = [("gold", "You", "a confident overlord in an amber-trimmed long coat"), ("blue", "Mother Cinder", "a stern matriarch in a steel-blue hooded coat with ash-grey hair"),
      ("red", "Pastor Sodium", "a fiery preacher in a dark crimson jacket with a cross-shaped pendant"), ("green", "Doc Rust", "a lean back-alley surgeon in a green-stained apron and round goggles"),
      ("violet", "Saint Vat", "a eerie saintlike figure in violet robes with a faint halo of vapor"), ("orange", "Vantablack", "a shadowy operator in a matte black hood with a faint orange rim light")]
for fid, who, base in OV:
    for m, mfr, mv in MOODS:
        ga("overlord_%s_%s" % (fid, m), "%s — %s" % (who, mfr), "overlord_mood", 96, 96, 8, "portrait", base + ", " + mv, "Back-channels : proposition de %s selon l'attitude" % who, prio="medium", palette="faction_" + fid)
    ga("crest_" + fid, "Blason — " + who, "crest", 128, 128, 8, "icon", "a large heraldic gang crest of a worn metal shield with an abstract emblem for %s, riveted rim" % who, "rapport, diplomatie, fiche d'overlord", prio="medium", palette="faction_" + fid)
    GA[-1]["output"]["transparent_background"] = True
    ga("standee_" + fid, "Silhouette de sélection — " + who, "standee", 128, 192, 4, "tall", base + ", full figure standing, neutral pose", "création de partie, choix de l'overlord", prio="medium", palette="faction_" + fid)

# =====================================================================================================
def write(name, items):
    with open(os.path.join(D, name), "w", encoding="utf-8") as f:
        json.dump({"catalog_version": "3.0.0", "game": "Sector 8", "count": len(items),
                   "pipeline_note": "v3 : rendu natif à la taille finale (128x128 pour les icônes, 128 de hauteur pour les splash), sans réduction ; 32 couleurs, despeckle. "
                                    "Commande : python3 tools/process_assets.py --resample mode --colors 32 --despeckle",
                   "assets": items}, f, ensure_ascii=False, indent=1)

if __name__ == "__main__":
    redo, miss = redo_icons()
    write("assets_v3_redo_icons.json", redo); write("assets_v3_new_icons.json", NEW)
    write("assets_v3_splash.json", SP); write("assets_v3_gang_art.json", GA)
    allv = redo + NEW + SP + GA
    ids = [a["id"] for a in allv]; assert len(ids) == len(set(ids)), [i for i in ids if ids.count(i) > 1]
    with open(os.path.join(D, "batch_v3.jsonl"), "w", encoding="utf-8") as f:
        for a in allv:
            g, o = a["generation"], a["output"]
            row = {"id": a["id"], "path": o["path"], "prompt": g["prompt"], "negative_prompt": g["negative_prompt"], "width": g["render_width"], "height": g["render_height"],
                   "final": "%dx%d" % (o["width"], o["height"]), "priority": a["metadata"]["priority"]}   # mêmes clés que les lots v1/v2 lus par le générateur
            if a["metadata"].get("redo_reason"): row["reason"] = a["metadata"]["redo_reason"]
            row.update({"scale_factor": g["scale_factor"], "seed": g["seed"], "transparent": o["transparent_background"]})
            f.write(json.dumps(row, ensure_ascii=False) + "\n")
    base = json.load(open(os.path.join(D, "palettes.json")))
    print("redo", len(redo), "manquants", miss, "| nouvelles icônes", len(NEW), "| splash", len(SP), "| gang art", len(GA), "| total", len(allv))
