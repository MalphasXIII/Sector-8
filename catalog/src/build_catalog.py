import json, os, re, sys, collections
sys.path.insert(0, os.path.dirname(__file__))
from content_gangs import GANG_VIS, OVERLORD_VIS
from content_icons import ITEM_VIS, UI_ICONS
from content_buildings import SITE_VIS, DISTRICT_VIS

ROOT = os.path.dirname(os.path.dirname(__file__))
OUT = os.path.join(ROOT, "catalog", "data")
os.makedirs(OUT, exist_ok=True)
D = json.load(open(os.path.join(ROOT, "data.min.json"), encoding="utf-8"))
NAMES = json.load(open(os.path.join(ROOT, "names.json"), encoding="utf-8"))

def slug(s):
    s = s.lower().replace("'", "").replace("/", " ")
    return re.sub(r"[^a-z0-9]+", "_", s).strip("_")

# ---------------------------------------------------------------- palettes
NEUTRALS = ["#0b0b0c", "#14130f", "#1f1d19", "#2e2b25", "#47433a", "#6b665a", "#8a8578", "#b9b2a0", "#e6dcc4"]
def pal(pid, name, usage, accents, bg="#0b0b0c", outline="#0b0b0c", mx=16):
    return {"palette_id": pid, "name": name, "usage": usage, "colors": NEUTRALS + accents, "max_colors": mx,
            "background_color": bg, "outline_color": outline, "dither": "none"}
PALETTES = [
 pal("chaos_dark", "Chaos Dark (palette de base)", "Palette commune à tous les assets : neutres charbon et crème, or ambre, rouge brique, bleu acier, vert pâle, violet cendré.",
     ["#e3b04b", "#a8782a", "#6e4a1c", "#c9606b", "#78a6c9", "#93b886", "#a58fc8"], mx=16),
 pal("chaos_dark_industrial", "Chaos Dark Industrial", "Usines, rouille, métal, feu : neutres chauds, orange fournaise, rouille, jaune danger.",
     ["#e3b04b", "#d28d5a", "#a8502a", "#6e2c1c", "#c9606b", "#6b665a", "#93b886"], mx=16),
 pal("chaos_dark_clinical", "Chaos Dark Clinical", "Médical, laboratoire, corporate : neutres froids, cyan, vert-de-gris, blanc cassé.",
     ["#78a6c9", "#4a7a96", "#2c5368", "#93b886", "#b9d8d0", "#e3b04b", "#c9606b"], mx=16),
 pal("chaos_dark_neon", "Chaos Dark Neon", "Vie nocturne, médias, énergie, objets phasés : fond noir, magenta, cyan, jaune néon en accents rares.",
     ["#e0409a", "#8a2a6a", "#52d6e8", "#2a7f8c", "#e3b04b", "#a58fc8", "#c9606b"], mx=16),
]
FACTIONS = [("gold", "#e3b04b", "#a8782a", "#6e4a1c", "Overlord du joueur"),
            ("blue", "#78a6c9", "#4a7a96", "#2c5368", "Mother Cinder"),
            ("red", "#c9606b", "#8e3a44", "#5a2229", "Pastor Sodium"),
            ("green", "#93b886", "#5f8a55", "#3a5a34", "Doc Rust"),
            ("violet", "#a58fc8", "#6f5a96", "#463a66", "Saint Vat"),
            ("orange", "#d28d5a", "#9a5f33", "#5f3a1f", "Vantablack")]
for fid, c1, c2, c3, who in FACTIONS:
    PALETTES.append(pal("faction_" + fid, "Faction — " + who, "Accent d'overlord (couleur OC du jeu) : " + who + ". Neutres communs + rampe de 3 tons de l'accent.", [c1, c2, c3, "#e3b04b", "#c9606b", "#78a6c9", "#93b886"][:7] if fid != "gold" else [c1, c2, c3, "#c9606b", "#78a6c9", "#93b886", "#a58fc8"], mx=16))
PAL = {p["palette_id"]: p for p in PALETTES}

def palette_hint(pid):
    p = PAL[pid]
    return "limited to " + ", ".join(p["colors"][:6] + p["colors"][9:]) + " (max %d colors)" % p["max_colors"]

# ---------------------------------------------------------------- styles
NEG_COMMON = "photorealistic, photograph, 3d render, smooth gradients, blurry, anti-aliased soft edges, vector art, cartoon, chibi, kawaii, anime, text, letters, numbers, logo, watermark, signature, frame, border, UI elements, multiple subjects, cropped, bright pastel colors, high-key lighting, noise artifacts"
STYLES = [
 {"style_id": "chaos_dark", "kind": "base",
  "description": "Dark retro cyberpunk pixel art, dystopian industrial atmosphere, limited color palette, crisp pixel clusters, high contrast, 1990s strategy game aesthetic",
  "prompt_prefix": "Dark retro cyberpunk pixel art, dystopian industrial low-tech low-life atmosphere, limited color palette, crisp hard-edged pixel clusters, high contrast, 1990s strategy game aesthetic modernized, no 3D rendering, no photorealism, not cartoonish,",
  "prompt_suffix": "No text, no letters, no watermark, no signature.",
  "negative_prompt": NEG_COMMON, "default_palette": "chaos_dark"},
 {"style_id": "chaos_dark_icon", "kind": "icon", "inherits": "chaos_dark",
  "description": "Icônes 64x64 : sujet unique centré, silhouette lisible, contour sombre 1 px, ombrage à 3 tons plus un accent, fond uni pour détourage.",
  "prompt_prefix": "Dark retro cyberpunk pixel art game icon, dystopian industrial atmosphere, limited color palette of at most 12 colors, crisp hard-edged pixel clusters, 1 pixel dark outline, three-tone shading with one accent highlight, strong contrast, 1990s strategy game inventory icon aesthetic,",
  "prompt_suffix": "No text, no letters, no watermark, no cast shadow, no complex scene.",
  "negative_prompt": NEG_COMMON + ", scenery, background details, hands holding the object, character", "default_palette": "chaos_dark",
  "pipeline": {"render_width": 1024, "render_height": 1024, "downscale": "nearest", "quantize_colors": 12, "dither": "none", "background_removal": "chroma_key"}},
 {"style_id": "chaos_dark_portrait", "kind": "portrait", "inherits": "chaos_dark",
  "description": "Portraits 128x128 : un seul personnage, buste de trois quarts, visage lisible, éclairage de contour ambre et cyan, fond sombre neutre.",
  "prompt_prefix": "Dark retro cyberpunk pixel art character portrait, head and shoulders bust, dystopian industrial atmosphere, limited color palette of at most 16 colors, crisp hard-edged pixel clusters, hand-placed pixel shading without dithering, strong contrast, dramatic cyberpunk rim lighting with amber key light and cold cyan fill, 1990s strategy game character portrait aesthetic, gritty and serious tone,",
  "prompt_suffix": "No text, no letters, no watermark, no frame, only one person.",
  "negative_prompt": NEG_COMMON + ", full body, two characters, group shot, smiling mascot, bright background, glamour retouching", "default_palette": "chaos_dark",
  "pipeline": {"render_width": 1024, "render_height": 1024, "downscale": "nearest", "quantize_colors": 16, "dither": "none", "background_removal": "none"}},
 {"style_id": "chaos_dark_building", "kind": "building", "inherits": "chaos_dark",
  "description": "Bâtiments 128x128 : sprite isométrique 2:1 en vue trois quarts du dessus, silhouette reconnaissable, fenêtres éclairées ambre/cyan/vert maladif, fond uni pour détourage.",
  "prompt_prefix": "Dark retro cyberpunk pixel art isometric building sprite, 2:1 pixel isometric three-quarter view from above, dystopian industrial atmosphere, limited color palette of at most 16 colors, crisp hard-edged pixel clusters, rain-streaked concrete and rusted metal, a few lit windows in amber or cyan, strong contrast, 1990s strategy game aesthetic,",
  "prompt_suffix": "No text, no signage lettering, no people, no watermark.",
  "negative_prompt": NEG_COMMON + ", people, vehicles in motion, sky, horizon, landscape background, flat front elevation, fisheye", "default_palette": "chaos_dark",
  "pipeline": {"render_width": 1024, "render_height": 1024, "downscale": "nearest", "quantize_colors": 16, "dither": "none", "background_removal": "chroma_key"}},
 {"style_id": "chaos_dark_building_hero", "kind": "building", "inherits": "chaos_dark_building",
  "description": "Bâtiments importants 256x256 : même rendu isométrique avec davantage de détails (QG, casino, hôpital, tours corporate, laboratoire, temple, arène, quartiers).",
  "prompt_prefix": "Dark retro cyberpunk pixel art isometric landmark building sprite, 2:1 pixel isometric three-quarter view from above, dystopian industrial atmosphere, limited color palette of at most 16 colors, crisp hard-edged pixel clusters with richer fine detail, rain-streaked concrete and rusted metal, lit windows in amber or cyan, strong contrast, 1990s strategy game aesthetic,",
  "prompt_suffix": "No text, no signage lettering, no people, no watermark.",
  "negative_prompt": NEG_COMMON + ", people, vehicles in motion, sky, horizon, landscape background, flat front elevation, fisheye", "default_palette": "chaos_dark",
  "pipeline": {"render_width": 1024, "render_height": 1024, "downscale": "nearest", "quantize_colors": 16, "dither": "none", "background_removal": "chroma_key"}},
]
STY = {s["style_id"]: s for s in STYLES}
PIPELINE_NOTE = ("Z-Image Turbo est un modèle distillé : le negative_prompt est fourni pour compatibilité et peut être ignoré si le guidance est à 0. "
                 "Génération conseillée en 1024x1024 puis réduction nearest-neighbor vers la taille finale, quantification de palette, détourage par couleur clé si transparent_background est vrai.")

# ---------------------------------------------------------------- helpers
CHROMAS = [("magenta", "#ff00ff", ("magenta", "pink", "violet", "purple")), ("green", "#00ff00", ("green",)), ("blue", "#0000ff", ("blue", "cyan", "teal"))]
PAL_TAGS = {"chaos_dark_neon": " magenta cyan violet", "chaos_dark_clinical": " blue cyan teal green", "faction_blue": " blue", "faction_green": " green", "faction_violet": " violet purple"}
def chroma_for(text, pid=""):
    t = text.lower() + PAL_TAGS.get(pid, "")
    for name, hexv, bad in CHROMAS:
        if not any(b in t for b in bad):
            return name, hexv
    return "mid gray", "#808080"

def gen(prompt, style_id, extra_neg=""):
    st = STY[style_id]
    return {"prompt": prompt, "negative_prompt": st["negative_prompt"] + (", " + extra_neg if extra_neg else ""), "seed": None, "model": "z-image-turbo", "style_id": style_id,
            "render_width": 1024, "render_height": 1024}

def asset(aid, name, cat, sub, desc, g, w, h, transparent, pid, ref, src, prio, extra_meta=None, bgcolor=None, chroma=None, path=None):
    out = {"width": w, "height": h, "format": "png", "transparent_background": transparent, "palette": pid,
           "path": path or "%s/%s/%s.png" % (cat, sub, aid),
           "postprocess": {"downscale": "nearest", "quantize_colors": PAL[pid]["max_colors"], "dither": "none",
                           "background_removal": ("chroma_key:" + chroma if (transparent and chroma) else "none")}}
    if bgcolor: out["background_color"] = bgcolor
    meta = {"game_reference": ref, "source_file": src, "priority": prio, "status": "pending"}
    if extra_meta: meta.update(extra_meta)
    return {"id": aid, "name": name, "category": cat, "subcategory": sub, "description": desc, "generation": g, "output": out, "metadata": meta}

# ---------------------------------------------------------------- icônes : objets
def item_palette(it, d):
    t = ITEM_VIS[it].lower()
    if any(k in t for k in ("medical", "science", "scanner", "syringe", "cyan", "teal")) and d["typ"] in (4,): return "chaos_dark_clinical"
    if any(k in t for k in ("magenta", "violet", "pink", "plasma", "lightning", "ionic", "energy")): return "chaos_dark_neon"
    return "chaos_dark"
SLOT_FR = ["arme contondante (emplacement corps à corps)", "arme blanche (emplacement corps à corps)", "arme à distance", "armure", "amplification"]
SLOT_EN = ["blunt melee weapon", "bladed melee weapon", "ranged weapon", "body armor piece", "amplification accessory"]
icons = []
for it, d in D["items"].items():
    assert it in ITEM_VIS, it
    vis = ITEM_VIS[it]
    pid = item_palette(it, d)
    cn, ck = chroma_for(vis, pid)
    prompt = ("{pre} Subject: a {slot} from a dystopian cyberpunk crime-war game: {v}. Composition: one single object, centered, filling about 80 percent of the frame, strong readable silhouette at 64x64 pixels. "
              "Background: perfectly flat solid {cn} ({ck}) color, no gradient, no ground shadow, easy to remove. Subject palette {ph}; this palette never applies to the background, which stays exactly the flat key color to the very edges. {suf}").format(
        pre=STY["chaos_dark_icon"]["prompt_prefix"], n=it.title(), slot=SLOT_EN[d["typ"]], v=vis, cn=cn, ck=ck, ph=palette_hint(pid), suf=STY["chaos_dark_icon"]["prompt_suffix"])
    prio = "high" if d["rc"] <= 1 else ("medium" if d["rc"] <= 8 else "low")
    desc = "%s : %s. Niveau tech %d, coût ¤%d, recherche %d. Rendu : %s." % (it.title(), SLOT_FR[d["typ"]], d["tec"], d["cos"], d["rc"], vis)
    icons.append(asset("item_" + slug(it), it.title(), "icon", "item_" + ["melee", "melee", "ranged", "armor", "amplifier"][d["typ"]], desc,
                       gen(prompt, "chaos_dark_icon"), 64, 64, True, pid, "ITEMS[%s]" % it, "data.min.json (items)", prio,
                       {"game_data": {"typ": d["typ"], "tec": d["tec"], "cos": d["cos"], "rc": d["rc"]}}, chroma=ck))

# ---------------------------------------------------------------- icônes UI
GLYPH_FALLBACK = {"stat_atk": "texte « Atq »", "res_cash": "glyphe ¤", "status_own_gang": "glyphe ■", "status_rival_gang": "glyphe ▣", "status_police_cordon": "motif CSS/SVG rayé #cop et glyphe ✖",
                  "status_hq": "glyphe ⌂", "status_dice_hit": "glyphe ●", "status_dice_miss": "glyphe ○", "status_idle_warning": "glyphe ⚠", "action_fullscreen": "glyphe ⛶",
                  "action_advice": "emoji 💡", "faction_player": "bordure colorée OC[]", "faction_mother_cinder": "bordure colorée OC[]", "faction_pastor_sodium": "bordure colorée OC[]",
                  "faction_doc_rust": "bordure colorée OC[]", "faction_saint_vat": "bordure colorée OC[]", "faction_vantablack": "bordure colorée OC[]", "status_site_controlled": "carré SVG plein", "status_site_pending": "carré SVG vide",
                  "status_unexplored": "texte « ?? » sur tuile sombre", "status_level_up": "texte « N1 »", "slot_melee": "texte libellé", "slot_ranged": "texte libellé", "slot_armor": "texte libellé", "slot_amplifier": "texte libellé"}
for u in UI_ICONS:
    pid = "chaos_dark"
    vis = u["vis"]
    if u["sub"] == "faction":
        pid = "faction_" + {"player": "gold", "mother_cinder": "blue", "pastor_sodium": "red", "doc_rust": "green", "saint_vat": "violet", "vantablack": "orange"}[u["key"].replace("faction_", "")]
    elif any(k in vis.lower() for k in ("neon", "magenta", "static", "antenna")) and u["sub"] == "power":
        pid = "chaos_dark_neon"
    elif u["sub"] in ("action", "stat") and u["key"] in ("action_heal", "stat_hel", "stat_res", "action_research", "action_advice"):
        pid = "chaos_dark_clinical"
    cn, ck = chroma_for(vis, pid)
    kind = {"stat": "a character stat glyph", "resource": "a game resource glyph", "action": "an order or action button glyph", "status": "a status marker glyph", "slot": "an equipment slot glyph",
            "power": "a squad power glyph", "rank": "a level badge", "tab": "a panel tab glyph", "mode": "a victory mode emblem", "faction": "a crime faction emblem"}[u["sub"]]
    prompt = ("{pre} Subject: {kind} for a dystopian cyberpunk gang strategy game: {v}. Composition: one single bold symbol, centered, filling about 80 percent of the frame, very simple shapes that stay legible at 64x64 pixels. "
              "Background: perfectly flat solid {cn} ({ck}) color, no gradient, no ground shadow. Subject palette {ph}; this palette never applies to the background, which stays exactly the flat key color to the very edges. {suf}").format(
        pre=STY["chaos_dark_icon"]["prompt_prefix"], n=u["name"], kind=kind, v=vis, cn=cn, ck=ck, ph=palette_hint(pid), suf=STY["chaos_dark_icon"]["prompt_suffix"])
    meta = {}
    if u["key"] in GLYPH_FALLBACK: meta["existing_alternative"] = GLYPH_FALLBACK[u["key"]]
    icons.append(asset(u["key"], u["name"], "icon", u["sub"], u["fr"] + ".", gen(prompt, "chaos_dark_icon"), 64, 64, True, pid, u["ref"], u["src"], u["prio"], meta, chroma=ck))

# ---------------------------------------------------------------- portraits
portraits = []
POW_KINDS = {}
src_engine = open(os.path.join(ROOT, "engine.js"), encoding="utf-8").read()
for m in re.finditer(r'"([A-Z\' ]+)":\s*\{pow:"(\w+)"', src_engine):
    POW_KINDS[m.group(1)] = m.group(2)
orig_keys = list(D["gangs"].keys())
gang_names = [NAMES.get(k, k) for k in orig_keys]
for gk in gang_names + list(POW_KINDS.keys()):
    assert gk in GANG_VIS, gk
STAT_FR = {"com": "Combat", "def": "Défense", "stl": "Furtivité", "det": "Détection", "cha": "Chaos", "ctr": "Contrôle", "hel": "Soin", "inf": "Influence", "res": "Recherche", "str": "Force", "bla": "Lame", "ran": "Tir", "fig": "Bagarre", "mar": "Arts martiaux"}
def gang_data(gk):
    if gk in POW_KINDS:
        m = re.search(r'"%s":\s*\{([^}]*)\}' % re.escape(gk), src_engine)
        d = {}
        for kv in m.group(1).split(","):
            k, v = kv.split(":"); k = k.strip(); v = v.strip().strip('"')
            d[k] = v if k == "pow" else int(v)
        return d
    return D["gangs"][orig_keys[gang_names.index(gk)]]
for gk in gang_names + list(POW_KINDS.keys()):
    d = gang_data(gk); vis = GANG_VIS[gk]
    top = sorted([(v, k) for k, v in d.items() if k in STAT_FR and v > 0], reverse=True)[:3]
    prof = ", ".join("%s %d" % (STAT_FR[k], v) for v, k in top) or "aucune stat positive notable"
    isp = gk in POW_KINDS
    prompt = ("{pre} Subject: portrait of a gang squad member: {v}. Composition: one single character, head and shoulders, slight three-quarter view, face clearly readable and centered in the upper half of the frame, eyes at about one third of the height. "
              "Background: plain very dark neutral charcoal ({bg}) with a faint banded pixel gradient, nothing else. Lighting: dramatic cyberpunk rim light, warm amber key light from one side and cold cyan fill from the other. Palette: {ph}. {suf}").format(
        pre=STY["chaos_dark_portrait"]["prompt_prefix"], n=gk.title(), v=vis, bg=PAL["chaos_dark"]["background_color"], ph=palette_hint("chaos_dark"), suf=STY["chaos_dark_portrait"]["prompt_suffix"])
    desc = "Squad %s (tech %d, coût ¤%d, entretien %d ; points forts : %s)%s. Rendu : %s." % (gk.title(), d["tec"], d["hir"], d["upk"], prof,
            " — squad à pouvoir « %s »" % POW_KINDS[gk] if isp else "", vis)
    prio = "high" if (isp or gk == "HOLLOW HANDS") else "medium"
    meta = {"existing_alternative": "sigil() : glyphe 5x5 généré par hash du nom (conservé comme repli)",
            "visual_source": "concept visuel déduit du nom et du profil de stats : le jeu ne fournit aucune description d'apparence",
            "game_data": {k: d[k] for k in d if k in STAT_FR or k in ("hir", "upk", "tec", "pow")}}
    if gk == "HOLLOW HANDS": meta["note"] = "Squad de départ de chaque overlord (non recrutable, id interne RIGHT HANDS)"
    portraits.append(asset("portrait_gang_" + slug(gk), gk.title(), "portrait", "gang_power" if isp else "gang", desc, gen(prompt, "chaos_dark_portrait"), 128, 128, False, "chaos_dark",
                           "GANGS[%s]" % gk, "engine.js (POWER_GANGS)" if isp else "data.min.json (gangs) via names.json", prio, meta, bgcolor=PAL["chaos_dark"]["background_color"]))
for oi, (okey, (oname, acc, vis)) in enumerate(OVERLORD_VIS.items()):
    pid = "faction_" + acc
    prompt = ("{pre} Subject: portrait of a crime overlord, leader of one of the six factions: {v}. Composition: one single character, head and shoulders, slight three-quarter view, face clearly readable and centered, stronger and more imposing framing than a normal gang member. "
              "Background: plain very dark neutral ({bg}) with a faint banded pixel gradient. Lighting: dramatic cyberpunk rim light in the faction accent color with a cold fill. Palette: {ph}. {suf}").format(
        pre=STY["chaos_dark_portrait"]["prompt_prefix"], n=oname, v=vis, bg=PAL[pid]["background_color"], ph=palette_hint(pid), suf=STY["chaos_dark_portrait"]["prompt_suffix"])
    meta = {"existing_alternative": "bordure et texte colorés (OC[])", "visual_source": "concept déduit du nom de l'overlord et de sa couleur OC : aucune description dans le jeu"}
    if okey == "You": meta["note"] = "Le nom du joueur est saisi à la création de partie (défaut : The Butcher) ; un portrait générique couvre tous les joueurs"
    portraits.append(asset("portrait_overlord_" + slug(okey if okey != "You" else "player"), oname, "portrait", "overlord", "Overlord (chef de faction) : " + oname + ". Couleur d'accent : " + acc + ". Rendu : " + vis + ".",
                           gen(prompt, "chaos_dark_portrait"), 128, 128, False, pid, "OVERLORDS[%d]" % oi, "ui.html", "high", meta, bgcolor=PAL[pid]["background_color"]))
police_vis = "riot police officer in a dark gray helmet with a lowered scratched visor, padded shoulder armor with a diagonal red and gray striped armband, riot baton held up, thick dark respirator, impassive faceless authority"
prompt = ("{pre} Subject: portrait of a riot police officer from the crackdown units that cordon off sectors: {v}. Composition: one single character, head and shoulders, slight three-quarter view, centered. "
          "Background: plain very dark neutral ({bg}) with a faint banded pixel gradient. Lighting: dramatic red-and-blue police siren rim light, cold fill. Palette: {ph}. {suf}").format(
    pre=STY["chaos_dark_portrait"]["prompt_prefix"], v=police_vis, bg=PAL["chaos_dark"]["background_color"], ph=palette_hint("chaos_dark"), suf=STY["chaos_dark_portrait"]["prompt_suffix"])
portraits.append(asset("portrait_npc_police_riot", "Police anti-émeute", "portrait", "npc", "PNJ : unité de police (cops) qui boucle un secteur lors d'une descente. Rendu : " + police_vis + ".",
                       gen(prompt, "chaos_dark_portrait"), 128, 128, False, "chaos_dark", "Secteur.cops / crackdown()", "engine.js", "medium",
                       {"existing_alternative": "motif rayé #cop sur la tuile du secteur", "visual_source": "la police n'a aucun personnage défini : portrait PNJ unique pour la police"}, bgcolor=PAL["chaos_dark"]["background_color"]))

# ---------------------------------------------------------------- bâtiments
buildings = []
BPAL = {"FACTORY": "chaos_dark_industrial", "WASTE INCINERATOR": "chaos_dark_industrial", "ARENA": "chaos_dark_industrial", "HEADQUARTERS": "chaos_dark_industrial", "PARKING LOT": "chaos_dark_industrial",
        "HOSPITAL": "chaos_dark_clinical", "CLINIC": "chaos_dark_clinical", "RESEARCH LAB": "chaos_dark_clinical", "SCIENCE CENTER": "chaos_dark_clinical", "CORPORATE TOWERS": "chaos_dark_clinical", "OFFICES": "chaos_dark_clinical",
        "CASINO": "chaos_dark_neon", "BAR/DANCE CLUB": "chaos_dark_neon", "MASS MEDIA STATION": "chaos_dark_neon"}
for site, d in D["sites"].items():
    size, prio, vis = SITE_VIS[site]
    sid = "building_" + slug(site)
    pid = BPAL.get(site, "chaos_dark")
    st = "chaos_dark_building_hero" if size == 256 else "chaos_dark_building"
    cn, ck = chroma_for(vis)
    eff = [("%s %+d" % (STAT_FR[k], d[k])) for k in STAT_FR if d.get(k)]
    if d.get("sup"): eff.append("Soutien %+d" % d["sup"])
    if d.get("tol"): eff.append("Tolérance %+d" % d["tol"])
    if d.get("cas"): eff.append("Cash %+g" % d["cas"])
    desc = "Site « %s » (résistance %d%s). Effets : %s. Rendu : %s." % (site.title(), d["resist"], ", niveau de labo %d" % d["tl"] if d.get("tl") else "", ", ".join(eff) or "aucun effet de stat", vis)
    prompt = ("{pre} Subject: a {sz} building in a ruined dystopian megacity: {v}. Composition: the whole structure visible and centered on a small flat ground footprint slab, readable silhouette, consistent 2:1 isometric angle seen from above-left. "
              "Background: perfectly flat solid {cn} ({ck}) color, no gradient. Subject palette {ph}; this palette never applies to the background, which stays exactly the flat key color to the very edges. {suf}").format(
        pre=STY[st]["prompt_prefix"], n=site.title(), sz="landmark" if size == 256 else "standard", v=vis, cn=cn, ck=ck, ph=palette_hint(pid), suf=STY[st]["prompt_suffix"])
    meta = {"existing_alternative": "carré SVG de 8 px (plein = site contrôlé) sur la tuile du secteur", "game_data": {"resist": d["resist"], "tl": d["tl"]}}
    if site == "HEADQUARTERS": meta["note"] = "Site fixe n°1 du secteur de départ de chaque overlord, actif d'office"
    buildings.append(asset(sid, site.title(), "building", "site", desc, gen(prompt, st), size, size, True, pid, "SITES[%s]" % site, "data.min.json (sites)", prio, meta, chroma=ck))
for code, (cname, vis) in DISTRICT_VIS.items():
    pid = {"UP": "chaos_dark_clinical", "UM": "chaos_dark", "MI": "chaos_dark", "LM": "chaos_dark_industrial", "LO": "chaos_dark_industrial"}[code]
    cn, ck = chroma_for(vis, pid)
    prompt = ("{pre} Subject: a city district block: {v}. Composition: one compact cluster of several buildings on a single diamond-shaped ground tile, centered, readable at a glance, consistent 2:1 isometric angle seen from above-left. "
              "Background: perfectly flat solid {cn} ({ck}) color, no gradient. Subject palette {ph}; this palette never applies to the background, which stays exactly the flat key color to the very edges. {suf}").format(
        pre=STY["chaos_dark_building_hero"]["prompt_prefix"], n=cname, v=vis, cn=cn, ck=ck, ph=palette_hint(pid), suf=STY["chaos_dark_building_hero"]["prompt_suffix"])
    ci = ["UP", "UM", "MI", "LM", "LO"].index(code)
    buildings.append(asset("district_" + code.lower(), cname, "building", "district", "Classe de quartier %s (%s) : multiplicateur de cash x%s, tolérance de base %d. Rendu : %s." % (code, cname, [1.5, 1.25, 1.0, 0.75, 0.5][ci], [10, 12, 14, 16, 18][ci], vis),
                           gen(prompt, "chaos_dark_building_hero"), 256, 256, True, pid, "CLASS_NAMES/CLASS_CODES[%d]" % ci, "engine.js", "high",
                           {"existing_alternative": "code de classe (UP/UM/MI/LM/LO) et couleur de tuile SVG"}, chroma=ck))

# ---------------------------------------------------------------- validation
allassets = icons + portraits + buildings
ids = [a["id"] for a in allassets]
dups = [i for i, c in collections.Counter(ids).items() if c > 1]
assert not dups, dups
for a in allassets:
    assert a["generation"]["prompt"].strip() and a["generation"]["negative_prompt"].strip() and a["description"].strip()
    assert a["metadata"]["status"] == "pending"
    for k in ("id", "name", "category", "subcategory", "description", "generation", "output", "metadata"): assert k in a, (a["id"], k)
    assert a["output"]["palette"] in PAL and a["generation"]["style_id"] in STY
psums = collections.Counter(p["generation"]["prompt"] for p in allassets)
assert max(psums.values()) == 1, "prompts dupliqués"

def dump(name, obj):
    with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2); f.write("\n")
VERSION = "1.0.0"
hdr = {"catalog_version": VERSION, "game": "Chaos Overlords — remake (Secteur 8)", "pipeline_note": PIPELINE_NOTE}
dump("assets_icons.json", dict(hdr, count=len(icons), assets=icons))
dump("assets_portraits.json", dict(hdr, count=len(portraits), assets=portraits))
dump("assets_buildings.json", dict(hdr, count=len(buildings), assets=buildings))
dump("styles.json", dict(hdr, styles=STYLES))
dump("palettes.json", dict(hdr, palettes=PALETTES))
manifest = dict(hdr, totals={"assets": len(allassets), "icons": len(icons), "portraits": len(portraits), "buildings": len(buildings)},
                files={"icons": "assets_icons.json", "portraits": "assets_portraits.json", "buildings": "assets_buildings.json", "styles": "styles.json", "palettes": "palettes.json"},
                by_subcategory=dict(collections.Counter(a["category"] + "/" + a["subcategory"] for a in allassets)),
                assets=[{"id": a["id"], "name": a["name"], "category": a["category"], "subcategory": a["subcategory"], "file": {"icon": "assets_icons.json", "portrait": "assets_portraits.json", "building": "assets_buildings.json"}[a["category"]],
                         "width": a["output"]["width"], "height": a["output"]["height"], "transparent_background": a["output"]["transparent_background"], "palette": a["output"]["palette"], "style_id": a["generation"]["style_id"],
                         "path": a["output"]["path"], "priority": a["metadata"]["priority"], "status": a["metadata"]["status"]} for a in allassets])
dump("assets_manifest.json", manifest)

# ---------------------------------------------------------------- rapport
c = collections.Counter(a["category"] + "/" + a["subcategory"] for a in allassets)
pr = collections.Counter(a["metadata"]["priority"] for a in allassets)
rep = []
rep.append("# Rapport de génération — catalogue d'assets Chaos Overlords\n")
rep.append("Version du catalogue : %s. Source : analyse de `engine.js`, `ai.js`, `ui.html`, `data.min.json`, `names.json`, `build.sh`. Le code du jeu n'a pas été modifié.\n" % VERSION)
rep.append("## Totaux\n")
rep.append("| | Nombre |\n|---|---|\n| **Assets identifiés** | **%d** |\n| Icônes (64×64) | %d |\n| Portraits (128×128) | %d |\n| Bâtiments et lieux | %d (dont %d en 256×256, %d en 128×128) |\n" % (
    len(allassets), len(icons), len(portraits), len(buildings), sum(1 for b in buildings if b["output"]["width"] == 256), sum(1 for b in buildings if b["output"]["width"] == 128)))
rep.append("Priorités : high %d · medium %d · low %d. Tous les assets sont en statut `pending`.\n" % (pr["high"], pr["medium"], pr["low"]))
rep.append("### Détail par sous-catégorie\n")
rep.append("| Sous-catégorie | Nombre | Source dans le jeu |\n|---|---|---|")
SRC = {"icon/item_melee": "ITEMS typ 0–1", "icon/item_ranged": "ITEMS typ 2", "icon/item_armor": "ITEMS typ 3", "icon/item_amplifier": "ITEMS typ 4", "icon/stat": "grille de stats (SG) + attaque totale",
       "icon/resource": "barre du haut, cartes de gang", "icon/action": "ordres, boutons du panneau bas, actions immédiates", "icon/status": "marqueurs de carte, tags, rapport de combat",
       "icon/slot": "4 emplacements d'équipement", "icon/power": "POWERS (7 squads à pouvoir)", "icon/rank": "niveaux d'expérience 1–5", "icon/tab": "onglets du panneau latéral",
       "icon/mode": "MODES (10 modes de victoire)", "icon/faction": "6 overlords (couleurs OC)", "portrait/gang": "90 gangs du jeu de base (dont HOLLOW HANDS)", "portrait/gang_power": "POWER_GANGS",
       "portrait/overlord": "OVERLORDS", "portrait/npc": "police (cops)", "building/site": "SITES (22, HQ inclus)", "building/district": "5 classes de quartier"}
for k in sorted(c): rep.append("| `%s` | %d | %s |" % (k, c[k], SRC.get(k, "")))
rep.append("\n## Assets déjà existants\n")
rep.append("Aucun asset raster (PNG/JPG/SVG) n'existe dans le projet : les PNG présents dans le dossier sont des captures d'écran de test et des captures de référence de l'interface d'origine, qui ne sont pas des assets du jeu. Les éléments visuels actuels sont tous procéduraux ou typographiques :\n")
rep.append("- `sigil()` : glyphe symétrique 5×5 généré par hash du nom, un par squad, teinté à la couleur de l'overlord. Conservé comme repli tant que les portraits ne sont pas intégrés.\n- Carte SVG : polygones pentagonaux (tuiles de Cairo) ou grille CSS pour la carte carrée, avec carrés de sites de 8 px et motif rayé `#cop` pour la police.\n- Glyphes Unicode servant d'icônes : ¤ ■ ▣ ✖ ⌂ ● ○ ⚠ ⛶ 💡.\n- Couleurs d'overlord (`OC`) : or, bleu, rouge, vert, violet, orange, reprises dans les palettes de faction.\n")
rep.append("Aucune de ces ressources n'a été jugée suffisante pour exclure un asset du catalogue : chaque asset a un champ `metadata.existing_alternative` quand un repli existe. Les doublons réels ont été évités : une seule illustration par squad (réutilisée quel que soit son propriétaire, la couleur de faction restant gérée par l'interface), une seule par site (réutilisée sur toutes les tuiles), et les icônes de squad en 64 px sont à dériver du portrait par recadrage plutôt que générées à part.\n")
rep.append("## Assets manquants\n")
rep.append("Les %d assets du catalogue sont tous à générer. Éléments du jeu volontairement sans asset propre, avec justification :\n" % len(allassets))
rep.append("- **Objets** : aucun objet sans icône (53 sur 53).\n- **Tuile de carte** : le fond des secteurs reste un aplat SVG teinté par propriétaire ; seuls les sprites de bâtiments et de classes de quartier sont illustrés.\n- **Dés, barres de Force et d'XP, flèches de liens de l'arbre de recherche** : éléments dessinés en CSS/SVG par le code, sans besoin d'image (seuls `status_dice_hit` / `status_dice_miss` sont fournis pour un éventuel remplacement des glyphes ●/○).\n- **Squad à plusieurs figurants** : chaque squad est représenté par un seul portrait, comme le jeu le représente par une seule carte.\n- **Personnages non-joueurs** : le jeu ne contient que la police comme PNJ ; un seul portrait PNJ est produit.\n- Aucune suggestion facultative n'a été ajoutée : tout ce qui figure dans le catalogue existe dans le jeu.\n")
rep.append("## Éléments nécessitant une vérification humaine\n")
rep.append("1. **Concepts visuels des 97 squads, 6 overlords et de la police** : le jeu ne contient aucune description d'apparence. Chaque concept est déduit du nom en jeu et, pour les points forts, du profil de stats (champ `metadata.visual_source`). À valider ou à réécrire, en particulier pour les squads dont le nom est ambigu (FACELESS MEN, SMILING TOURISTS, DERAILED, SHADOW EXTRAS, UNPAID VOLUNTEERS).\n2. **FACELESS MEN** : le prompt demande un masque lisse sans traits, ce qui contredit « visage clairement identifiable » ; c'est voulu par le nom du squad. À confirmer.\n3. **FLAYED FOOLS, CONDEMNED SQUAD, LAB MEAT** : description volontairement stylisée (cicatrices, sutures, charges explosives) ; vérifier que le rendu reste dans le ton souhaité.\n4. **Symboles à risque de texte parasite** : les icônes `item_medical_kit`, `action_menu`, `tab_rules`, `res_cash` et les enseignes de bâtiments demandent explicitement l'absence de lettres ; les modèles d'image en ajoutent parfois malgré tout. Prévoir un contrôle visuel.\n5. **Détourage** : chaque asset transparent est demandé sur un fond de couleur clé (magenta, vert, bleu ou gris choisi pour ne pas entrer en conflit avec les couleurs du sujet, champ `output.postprocess.background_removal`). Le détourage et la réduction pixel art sont à la charge du script Python.\n6. **Cohérence des rendus** : les prompts partagent un préfixe de style commun, mais la cohérence réelle dépend du modèle. Un test sur 10 assets par catégorie est conseillé avant le lancement complet.\n")
rep.append("## Ambiguïtés rencontrées\n")
rep.append("- **Perspective des bâtiments** : la consigne demande une « perspective cohérente avec celle du jeu », mais la carte actuelle est un pavage plat sans perspective. Le catalogue impose une vue isométrique 2:1 depuis le haut gauche pour tous les bâtiments et classes de quartier ; elle reste à valider avant intégration.\n- **Taille des bâtiments** : 256×256 pour les lieux importants (QG, casino, hôpital, tours corporate, laboratoire, temple, arène) et les 5 classes de quartier, 128×128 pour les autres. Choix de priorité de ma part, modifiable site par site.\n- **Overlord du joueur** : son nom est saisi à la création de partie. Un seul portrait générique et un seul emblème doré couvrent tous les joueurs.\n- **Squads à pouvoir et niveaux** : les pouvoirs ont une icône dédiée ; les niveaux 1 à 5 sont couverts par 5 badges. Aucun asset n'est prévu pour l'équipement porté sur le portrait (le portrait ne change pas avec les objets équipés).\n- **Nom des squads** : les noms utilisés sont ceux du jeu après `names.json` (noms anglais cyberpunk), pas les noms de l'original de 1996.\n- **Pas d'ID de fichier existant à réutiliser** : les chemins de sortie (`output.path`) suivent `catégorie/sous-catégorie/id.png` ; ils sont à adapter à l'arborescence réelle du générateur si elle diffère.\n- **Z-Image Turbo** : modèle distillé, `negative_prompt` fourni pour compatibilité et à ignorer si le guidance est nul.\n")
rep.append("## Structure des fichiers\n")
rep.append("Les fichiers sont à placer dans `data/` du générateur : `assets_icons.json`, `assets_portraits.json`, `assets_buildings.json`, `styles.json`, `palettes.json`, `assets_manifest.json`. Chaque asset suit la structure demandée (`id`, `name`, `category`, `subcategory`, `description`, `generation`, `output`, `metadata`), avec des champs ajoutés : `generation.style_id`, `generation.render_width/height`, `output.path`, `output.postprocess`, `output.background_color`, `metadata.game_data`, `metadata.existing_alternative`, `metadata.visual_source`. Les `seed` sont nulles et tous les statuts sont `pending`.\n")
open(os.path.join(ROOT, "catalog", "generation_report.md"), "w", encoding="utf-8").write("\n".join(rep))
print(len(allassets), len(icons), len(portraits), len(buildings), dict(pr))
