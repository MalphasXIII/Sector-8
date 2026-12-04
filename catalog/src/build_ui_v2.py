"""Catalogue d'assets v2 : refonte visuelle (carte, chrome d'interface, diplomatie / black ops, rapports, écrans).
Sortie : catalog/data/assets_ui_*.json (même schéma que le catalogue v1) + catalog/data/batch_ui_v2.jsonl."""
import json, os
ROOT = os.path.dirname(os.path.dirname(__file__)); OUT = os.path.join(ROOT, "data")
KEY = "#ff00ff"
FACT = [("gold","You","Polyvalence"),("blue","Mother Cinder","Industrie"),("red","Pastor Sodium","Influence"),
        ("green","Doc Rust","Technologie"),("violet","Saint Vat","Récupération"),("orange","Vantablack","Furtivité")]
NEG = ("caption, subtitle, writing, handwriting, typography, signage, label, digits, speech bubble, photorealistic, photograph, 3d render, smooth gradients, blurry, anti-aliased soft edges, vector art, cartoon, chibi, kawaii, anime, "
       "text, letters, numbers, logo, watermark, signature, multiple subjects, bright pastel colors, high-key lighting, noise artifacts")
PAL_HINT = "#0b0b0c, #14130f, #1f1d19, #2e2b25, #47433a, #6b665a, #e3b04b, #a8782a, #6e4a1c, #c9606b, #78a6c9, #93b886, #a58fc8"
# style_id -> (préfixe, suffixe, négatif additionnel, rendu, détourage)
ST = {
 "chaos_dark_icon": ("Dark retro cyberpunk pixel art game icon, dystopian industrial atmosphere, limited color palette of at most 12 colors, crisp hard-edged pixel clusters, 1 pixel dark outline, three-tone shading with one accent highlight, strong contrast, 1990s strategy game inventory icon aesthetic,",
    "Composition: one single object or symbol, centered, readable silhouette at 32 px.", ", scenery, background details, character", (1024,1024), True),
 "chaos_dark_ui_frame": ("Dark retro cyberpunk pixel art user interface element, flat front view, orthographic, crisp hard-edged pixel clusters, scratched dark steel and brass trim, riveted corners, faint cyan and amber edge glow, 1990s strategy game HUD aesthetic modernized,",
    "Composition: perfectly flat front elevation, symmetrical, the whole interior is one single flat uniform dark color with no cells, no sub-panels, no content, no pattern, corners ornamented, edges straight and repeatable for 9-slice stretching.", ", perspective, 3d bevel, drop shadow, scene", (1024,1024), True),
 "chaos_dark_texture": ("Dark retro cyberpunk pixel art seamless tileable ground texture, top-down view, muted desaturated roofs and pavement, no brightly colored roofs, very few vehicles, dystopian industrial atmosphere, limited color palette of at most 16 colors, crisp hard-edged pixel clusters, low contrast so sprites stay readable on top,",
    "Composition: seamless tile, edges wrap perfectly, uniform density, no central focal point, no border, no horizon.", ", perspective, horizon, single focal object, vignette, border", (1024,1024), False),
 "chaos_dark_token": ("Dark retro cyberpunk pixel art tiny game token sprite, 3/4 top-down view, one single street-gang figure, dystopian industrial atmosphere, limited color palette of at most 12 colors, crisp hard-edged pixel clusters, 1 pixel dark outline, strong readable silhouette,",
    "Composition: one figure full body, centered on a small round base disc, readable at 24 px, no cast shadow.", ", multiple figures, scenery, close-up portrait", (1024,1024), True),
 "chaos_dark_marker": ("Dark retro cyberpunk pixel art map marker, isometric 2:1 three-quarter view from above, dystopian industrial atmosphere, limited color palette of at most 16 colors, crisp hard-edged pixel clusters, 1 pixel dark outline, strong contrast,",
    "Composition: one single object centered on a small flat ground footprint, readable at 48 px.", ", scenery, people crowd, sky, horizon", (1024,1024), True),
 "chaos_dark_scene": ("Dark retro cyberpunk pixel art wide cinematic scene, dystopian megacity, limited color palette of at most 16 colors, crisp hard-edged pixel clusters, no dithering, rain and smog, dramatic amber key light with cold cyan fill, strong contrast, 1990s strategy game splash screen aesthetic modernized,",
    "Composition: 16:9 landscape, strong foreground silhouette, clear focal point in the right third, leave the left third darker and calm so interface text can overlay it.", ", frame, border, portrait crop", (1024,576), False),
 "chaos_dark_vignette": ("Dark retro cyberpunk pixel art event illustration, one dramatic moment, dystopian megacity street level, limited color palette of at most 16 colors, crisp hard-edged pixel clusters, no dithering, amber key light with cyan fill, strong contrast, 1990s strategy game event card aesthetic,",
    "Composition: 16:9 landscape, one clear action, silhouettes only for people, no faces in detail.", ", frame, border, readable text, gore, blood spray", (1024,576), False),
 "chaos_dark_fx": ("Dark retro cyberpunk pixel art visual effect sprite, single frame, crisp hard-edged pixel clusters, limited color palette of at most 12 colors, strong contrast, glowing core fading to dark,",
    "Composition: one effect, centered, symmetrical, readable on a dark background.", ", character, scenery", (1024,1024), True),
}
LOCK_BASE = ("All surfaces are blank and unmarked: no writing, no lettering, no digits, no readable symbols, no captions, no labels, no readable screens. "
             "Same art direction as every other asset of the game: dark retro cyberpunk pixel art, dystopian industrial low-tech atmosphere, 1 pixel near-black outline on foreground shapes, "
             "hand-placed pixel shading without dithering, mostly desaturated charcoal and warm grey base with sparse saturated accents, hard pixel edges, no anti-aliasing, "
             "chunky pixel clusters of consistent size, 1990s strategy game aesthetic modernized.")
LOCK_LIT = " Amber key light from the upper left with cold cyan fill light."
LOCK_FLAT = " Lit softly from the upper left, no visible light beams, no light cones, no glow halos, no gradients."
COLORS = "Colors stay within near-black, charcoal, warm grey, cream, amber gold, brick red, steel blue, pale green and ash violet."
FPAL = {"gold":"amber gold, dark brass, bronze","blue":"steel blue, deep blue, navy","red":"brick red, dark crimson, maroon","green":"pale green, moss green, dark forest green","violet":"ash violet, dusty purple, dark plum","orange":"burnt orange, rust, dark umber"}
def asset(cat, sub, aid, name, desc_fr, visual, style, w, h, prio, ref, palette="chaos_dark", extra=None, status="pending"):
    pre, suf, neg, _r, transp = ST[style]
    import math
    k = 1024 / max(w, h); rw = max(128, int(round(w*k/64))*64); rh = max(128, int(round(h*k/64))*64)
    fp = ("The single accent color of this subject is the faction ramp %s; every other color stays neutral charcoal or grey. " % FPAL[palette[8:]]) if palette.startswith("faction_") else ""
    if transp:
        head = "Isolated on a perfectly flat solid magenta (#ff00ff) background that fills the whole frame to the edges, nothing else in the frame, no gradient, no vignette, no scenery, no skyline. "
        lock = LOCK_BASE + LOCK_FLAT
    else:
        head = ""; lock = LOCK_BASE + LOCK_LIT
    prompt = "%s%s Subject: %s. %s %s%s %s No text, no letters, no watermark, no signature." % (head, pre, visual, suf, fp, lock, COLORS)
    d = {"id": aid, "name": name, "category": cat, "subcategory": sub, "description": desc_fr + " Rendu : " + visual + ".",
         "generation": {"prompt": prompt, "negative_prompt": NEG + ", light beam, spotlight cone, volumetric light, vignette, gradient background, skyline, city background, color swatches, rainbow colors, palette chart, grid of cells" + neg, "seed": None, "model": "z-image-turbo", "style_id": style, "render_width": rw, "render_height": rh},
         "output": {"width": w, "height": h, "format": "png", "transparent_background": transp, "palette": palette,
                    "path": "%s/%s/%s.png" % (cat, sub, aid),
                    "postprocess": {"downscale": "box", "quantize_colors": 16, "dither": "none", "background_removal": ("chroma_key:" + KEY) if transp else "none"}},
         "metadata": {"game_reference": ref, "priority": prio, "status": status}}
    if extra: d["metadata"].update(extra)
    return d
A = {"map": [], "ui": [], "icons": [], "scene": []}
CAT = {'icons':'icon'}
add = lambda k, *a, **kw: A[k].append(asset(CAT.get(k,k), *a, **kw))

# ======================= CARTE =======================
D5 = [("up","Haut-quartier","gleaming dark luxury rooftops seen from above, polished black stone plazas, thin amber lane lights, tiny green rooftop gardens"),
      ("um","Quartier aisé","tidy upscale blocks seen from above, slate roofs, narrow courtyards, sparse cyan window glow, clean asphalt"),
      ("mi","Banlieue moyenne","medium-density suburban roofs seen from above, patched tar roofs, small parked vehicles, cracked street grid, a few amber lights"),
      ("lm","Quartier ouvrier","dense tenement roofs seen from above, corrugated sheets, laundry lines, pipes, rust stains, puddles"),
      ("lo","Bas-fonds","slum shanty roofs seen from above, tarps, scrap metal patchwork, oil puddles, tangled cables, scattered embers")]
for c, n, v in D5:
    add("map","terrain","terrain_%s"%c,"Sol — "+n,"Texture de sol répétable du quartier %s, posée sous la tuile du secteur (remplace l'aplat de couleur)."%n.lower(),"top-down %s"%v,"chaos_dark_texture",128,128,"high","districtLayer / classes de quartier",extra={"tiling":"seamless"})
add("map","terrain","terrain_fog_unexplored","Brouillard — inexploré","Remplace les « ?? » : secteur jamais vu.","an abstract flat pattern of dark digital static: tiny scattered square pixels of dark grey and dim cyan on a near-black field, faint horizontal scanlines, completely uniform density, no buildings, no streets, no vehicles, no map, no objects, no light beams","chaos_dark_texture",128,128,"high","explored[p] / secteurs « ?? »",extra={"tiling":"seamless"})
add("map","terrain","terrain_fog_remembered","Brouillard — vu puis perdu","Secteur connu mais sans vision actuelle (assombri).","an abstract flat pattern of dark blue-grey haze with very faint thin grid lines and sparse dim amber pixel specks, completely uniform density, no buildings, no streets, no vehicles, no objects, no light beams","chaos_dark_texture",128,128,"medium","known() sans vision",extra={"tiling":"seamless"})
add("map","terrain","terrain_rain_overlay","Pluie (surcouche)","Surcouche animable de pluie sur toute la carte.","diagonal rain streaks over pure black, thin cyan-grey lines of varied length, very sparse","chaos_dark_texture",256,256,"low","ambiance carte",extra={"tiling":"seamless","blend":"screen, 15 % opacité"})
add("map","terrain","terrain_smog_overlay","Smog (surcouche)","Brume basse animable.","soft layered smog banks in dark amber-grey over pure black, pixel clusters, drifting wisps","chaos_dark_texture",256,256,"low","ambiance carte",extra={"tiling":"seamless","blend":"screen, 12 % opacité"})
add("map","terrain","map_backdrop_skyline","Fond de carte — skyline","Décor derrière la carte (remplace le noir uni).","distant megacity skyline silhouettes at night seen through smog, thousands of tiny lit windows, vast dark foreground, a few red aircraft warning lights","chaos_dark_scene",480,270,"high","fond du cadre carte")
add("map","terrain","map_backdrop_grid","Fond de carte — grille de données","Fond alternatif plus sobre.","dark holographic city blueprint grid with faint cyan contour lines and tiny amber tick marks, almost black","chaos_dark_texture",256,256,"low","fond du cadre carte",extra={"tiling":"seamless"})
for fid, who, role in FACT:
    pal = "faction_"+fid
    add("map","faction","hq_marker_"+fid,"QG — "+who,"Marqueur de QG de %s sur la carte (⌂ actuel, trop petit)."%who,"a fortified gang headquarters tower with a large flag of the faction color (%s), searchlight, sandbags, armed silhouettes"%fid,"chaos_dark_marker",64,64,"high","G.hq[p]",palette=pal)
    add("map","faction","flag_"+fid,"Drapeau de territoire — "+who,"Drapeau planté dans les secteurs contrôlés (remplace le simple contour coloré).","a torn plain cloth pennant on a rusted pole planted in rubble, cloth in the faction color (%s), one abstract geometric shape, no symbols"%fid,"chaos_dark_marker",32,32,"high","owner du secteur",palette=pal)
    add("map","faction","token_ring_"+fid,"Anneau de jeton — "+who,"Disque de base des squads (couleur d'overlord).","a flat circular token base disc, riveted metal rim in the faction color (%s), dark center, top-down 3/4 view"%fid,"chaos_dark_marker",32,32,"medium","couleur OC",palette=pal)
    add("map","faction","border_"+fid,"Bordure de territoire — "+who,"Motif de liseré de frontière (tuilable sur les arêtes) pour les secteurs de %s."%who,"a horizontal strip of glowing dashed border light in the faction color (%s) over dark asphalt, repeating pattern"%fid,"chaos_dark_texture",128,16,"medium","frontières",palette=pal,extra={"tiling":"horizontal"})
TOK = [("melee","Bagarreur","a brawler in a heavy jacket with a metal pipe"),("ranged","Tireur","a gunman in a long coat aiming a pistol"),
       ("heavy","Lourd","a hulking armored enforcer with riot shield"),("tech","Technicien","a hacker with a cyberdeck and trailing cables"),
       ("stealth","Furtif","a hooded infiltrator in a cloak, half translucent"),("medic","Soigneur","a street medic with a glowing medkit"),
       ("leader","Chef de bande","a gang boss with a long coat and a glowing cyber eye"),("psychic","Mystique","a mystic with floating glowing talismans"),
       ("mob","Meute","a small crowd of three rough silhouettes")]
for k, n, v in TOK:
    add("map","token","token_%s"%k,"Jeton — "+n,"Sprite de squad sur la carte, type %s (à teinter par couleur d'overlord)."%n.lower(),v,"chaos_dark_token",48,48,"high","gangs sur la carte (aujourd'hui des glyphes minuscules)")
for k, n, v in [("police","Cordon de police","a police barricade with flashing red-blue lights and two armored cops"),("cop_patrol","Patrouille","a lone armored police drone hovering with a red searchlight"),
                ("select_ring","Anneau de sélection","a glowing amber target ring with four corner brackets, top-down 3/4 view"),
                ("move_arrow","Flèche de déplacement","a glowing cyan dotted path ending in an arrowhead on the ground"),
                ("attack_mark","Marqueur d'attaque","a glowing red crosshair on the ground with scorch marks"),
                ("hidden_ghost","Unité cachée","a translucent flickering ghost silhouette of a gang member with a dashed outline"),
                ("away_case","Unité hors carte","a closed black briefcase with a faint lock glow, sitting on a small base disc"),
                ("contested","Secteur disputé","crossed glowing red and amber sparks over rubble, a tug-of-war marker"),
                ("chaos_fire","Chaos en cours","a burning oil drum with sparks and thrown bricks, street riot marker"),
                ("influence_ring","Influence en cours","a pulsing violet ring of radio waves rising from a antenna base")]:
    add("map","marker","marker_"+k,"Marqueur — "+n,"Marqueur de carte : "+n.lower()+".",v,"chaos_dark_marker",48,48,"high" if k in("police","select_ring","hidden_ghost","away_case") else "medium","marqueurs de carte")
for k, n, v in [("controlled","Site contrôlé","a lit window-style small neon badge, green check shape made only of light"),
                ("pending","Site en cours d'influence","a half filled circular progress gauge of amber pixels around a small tower"),
                ("brownout","Brownout actif","a dead transformer with a dark cracked glow and blue arcs of electricity, dim"),
                ("ruined","Secteur dévasté","a collapsed building with twisted rebar and smoke, charred"),
                ("sold","Secteur cédé","a rusted blank metal plate nailed to a barricade with torn hazard tape"),
                ("tribute","Tribut perçu","a stack of glowing credit chips guarded by a thug silhouette")]:
    add("map","state","state_"+k,"Surcouche — "+n,"Surcouche d'état posée sur un site : "+n.lower()+".",v,"chaos_dark_marker",32,32,"medium","états de site")
add("map","chrome","map_frame_corner","Cadre de carte — coin","Coin ornemental du cadre de la carte (à miroir ×4).","dark riveted steel corner bracket with a small cyan status LED, scratches","chaos_dark_ui_frame",64,64,"medium","cadre carte")
add("map","chrome","map_frame_edge","Cadre de carte — bord","Bord répétable du cadre de la carte.","a thin horizontal strip of dark steel trim with rivets and tiny amber ticks like a ruler","chaos_dark_ui_frame",128,16,"medium","cadre carte",extra={"tiling":"horizontal"})
add("map","chrome","compass_rose","Rose de coordonnées","Repère décoratif (A–H / 1–8) dans un coin de la carte.","an industrial compass made of gears and cross hair lines with only tick marks","chaos_dark_marker",96,96,"low","carte")

# ======================= UI : chrome =======================
for k, n, v, w, h in [("panel","Panneau principal","large dark steel panel frame with a scratched amber trim line and riveted corners",96,96),
    ("panel_inset","Panneau creux","recessed dark inset panel with a thin cyan inner glow line, carved look",64,64),
    ("card","Carte / fiche","small card frame with a notched top-left corner, thin brass border",64,64),
    ("modal","Fenêtre modale","heavy modal window frame with thick dark steel border, glowing amber top bar, corner bolts",128,128),
    ("tooltip","Infobulle","small thin tooltip frame with a tiny pointer notch, dark with a cyan hairline",48,48),
    ("tab_idle","Onglet — repos","flat tab button frame, dark, thin muted border",64,40),
    ("tab_hover","Onglet — survol","flat tab button frame, dark with a cyan glowing bottom edge",64,40),
    ("tab_active","Onglet — actif","flat tab button frame lit from within, amber glowing border, brighter fill",64,40),
    ("btn_idle","Bouton — repos","wide button frame, dark steel, thin brass border, subtle top highlight",64,32),
    ("btn_hover","Bouton — survol","wide button frame, dark steel, brighter cyan inner glow",64,32),
    ("btn_pressed","Bouton — enfoncé","wide button frame pressed in, darker, inner shadow",64,32),
    ("btn_disabled","Bouton — inactif","wide button frame, grey-black, no glow, crossed hatch texture",64,32),
    ("btn_primary","Bouton principal (Terminer le tour)","wide gold button frame, amber metal with brass trim and a faint glow, chunky",96,40),
    ("btn_danger","Bouton danger","wide button frame, dark with red warning stripes on the sides",64,32),
    ("input","Champ de saisie","empty input field frame, dark recessed, thin cyan vertical caret line",64,32),
    ("select","Liste déroulante","dropdown frame with a small arrow notch on the right, dark steel",64,32),
    ("slider_track","Curseur — rail","a thin horizontal slider rail with notches, dark",128,16),
    ("slider_thumb","Curseur — poignée","a small chunky slider knob, brass with amber center",24,24),
    ("scrollbar","Barre de défilement","a thin vertical scrollbar track with a ridged brass thumb",16,64),
    ("divider","Séparateur ornemental","a horizontal ornamental divider, dark steel line with a small central diamond and circuit traces",192,16),
    ("header_banner","Bandeau de titre de panneau","a wide header banner strip, angled ends, dark steel with an amber underline",192,32),
    ("row_alt","Ligne de tableau","a very subtle repeating table row texture, dark with faint scanlines",64,32),
    ("badge","Pastille de statut","a small rounded status pill frame, dark with thin border",48,24),
    ("toast","Notification","a wide notification toast frame with an angled left tab and cyan edge glow",128,40),
    ("meter_frame","Jauge — cadre","a horizontal gauge frame with segmented dark cells, brass ends",128,24),
    ("meter_fill","Jauge — remplissage","a horizontal gauge fill strip, glowing amber segments with dark gaps",128,24)]:
    add("ui","chrome","ui_"+k,"UI — "+n,"Élément de chrome d'interface : "+n.lower()+" (9-slice).",v,"chaos_dark_ui_frame",w,h,"high" if k in("panel","modal","tab_idle","tab_active","btn_idle","btn_primary","btn_hover","card") else "medium","CSS : panneaux, onglets, boutons",extra={"nine_slice":True})
for fid, who, role in FACT:
    add("ui","chrome","ui_card_faction_"+fid,"Fiche overlord — "+who,"Cadre de fiche d'overlord (panneau gauche, setup) aux couleurs de %s."%who,"a character card frame with a faction color (%s) accent bar on the left, notched corners, dark center"%fid,"chaos_dark_ui_frame",96,48,"medium","panneau overlords",palette="faction_"+fid,extra={"nine_slice":True})
for t in range(0, 11):
    add("ui","tier","ui_tier_frame_%d"%t,"Cadre de niveau tech %d"%t,"Bordure d'objet / gang selon le niveau tech %d (0–10) : plus c'est haut, plus c'est riche."%t,"an empty square item slot frame with a uniform flat dark interior and no inner cells, %s"%("plain scratched grey metal" if t<3 else "brass trimmed metal with small studs" if t<6 else "amber glowing alloy with etched circuits" if t<9 else "cyan and violet glowing chrome with energy veins"),"chaos_dark_ui_frame",64,64,"medium" if t in (0,5,10) else "low","tec 0–10 (arsenal, recrutement, popups)")
for k, n, v in [("default","Curseur normal","a thin sharp pointer arrow, white with a dark outline, tiny cyan glint"),("select","Curseur sélection","a pointing hand-shaped pixel cursor in amber with dark outline"),
    ("attack","Curseur attaque","a red crosshair cursor with outline"),("move","Curseur déplacement","a cyan four-way arrow cursor"),
    ("op","Curseur black op","a violet cursor with a tiny mask glyph, glitching edges"),("contract","Curseur contrat","an amber cursor with a tiny crosshair and a folded corner")]:
    add("ui","cursor","cursor_"+k,n,"Curseur de souris : "+n.lower()+".",v,"chaos_dark_icon",32,32,"low","curseurs CSS")
add("ui","chrome","ui_logo_mark","Emblème du jeu (sans texte)","Emblème « Sector 8 » pour l'écran-titre et l'onglet du navigateur (le lettrage reste en police).","an octagonal emblem containing an abstract figure-eight loop made only of glowing light bars, hexagonal city sectors behind it","chaos_dark_marker",128,128,"high","écran-titre")
add("ui","chrome","favicon","Favicon","Icône d'onglet navigateur / application.","a bold simple symbol: a glowing amber octagon with a dark twisted-loop slit, very simple, readable at 16 px","chaos_dark_icon",64,64,"medium","<link rel=icon>")

# ======================= ICÔNES nouvelles features =======================
IC = [
 ("tab","tab_backchannels","Onglet Back-channels","a closed hand-held burner phone with a green glowing screen showing only abstract pulses"),
 ("rel","rel_peace","Relation — Paix","two clasped hands made of rusted metal with a small white flag shape"),
 ("rel","rel_war","Relation — Guerre","two crossed combat knives over a red flash"),
 ("rel","rel_ally","Relation — Pacte","two interlocking gears, one amber and one cyan, with a spark"),
 ("rel","rel_vassal","Relation — Franchise","a small crown on a leash chain held by a large metal fist"),
 ("rel","rel_integrate","Relation — Fusion-acquisition","two gang emblems merging into one with a flash"),
 ("rel","rel_hegemon","Hégémon","a heavy iron crown with red warning lights circled by small orbiting skulls"),
 ("dip","dip_treaty","Proposition / accord","a rolled scroll sealed with a round wax seal and a glowing ring"),
 ("dip","dip_tribute","Taxe de protection (offrir)","a hand passing a thick envelope of credit chips under a table"),
 ("dip","dip_extort","Taxe de protection (exiger)","a baseball bat resting on a briefcase of credit chips, menacing"),
 ("dip","dip_sell","Céder un secteur","a small flat city-block tile being handed over from one hand to another with a small hanging coin"),
 ("dip","dip_buy","Acheter un secteur","a small flat city-block tile with a bag of credit chips attached"),
 ("dip","dip_joint","Contrat conjoint","two hands each holding the same crosshair target"),
 ("dip","dip_betrayal","Trahison","a knife in the back of a handshake, drop of red light"),
 ("dip","dip_casus_belli","Casus belli (grief)","a cracked glass shield with a red exclamation-like slash"),
 ("dip","dip_offer_expiry","Offre qui expire","an hourglass made of a circuit board with the sand glowing amber"),
 ("dip","dip_accept","Accepter","a thick checkmark made of amber light on a dark disc"),
 ("dip","dip_refuse","Refuser","a thick cross made of red light on a dark disc"),
 ("meter","street_cred","Street cred","a clenched fist with a flame outline over a skull badge"),
 ("meter","military_power","Puissance militaire","a stacked set of three armored chevrons over a rifle silhouette"),
 ("meter","compat_good","Affinité positive","two small hearts made of circuit lines, green glow"),
 ("meter","compat_bad","Affinité négative","two cracked circuit hearts pulled apart, red glow"),
 ("op","op_brownout","Brownout","a transformer pylon with a dead lightbulb and falling blue sparks"),
 ("op","op_unrest","Coup de force","a raised fist inside a smashed-glass ring, flame"),
 ("op","op_datajack","Datajack","a neural cable plug jacking into a cartridge with flowing green data"),
 ("op","op_flatline","Flatline","a flat heartbeat line across a dark crosshair, cold cyan"),
 ("op","op_contract","Contrat Flatline","a black blank card with a crosshair mark and a small hourglass"),
 ("op","op_prep_clock","Préparation du contrat","a round gear mechanism with a red countdown arc and a single hand"),
 ("op","op_agent_away","Agent hors carte","a dark silhouette walking away through a doorway of light"),
 ("op","op_return_hq","Retour au QG","a dark silhouette returning through a tower gate, small arrow"),
 ("op","op_ice","ICE (contre-espionnage)","a frost-blue hexagonal firewall shield with a scanning beam"),
 ("op","op_trace","Traque / enquête","a magnifying lens over a city map with a glowing red pin"),
 ("op","op_res_hidden","Résultat : réussi et caché","a ghost hand lifting a key without a trace, calm green"),
 ("op","op_res_seen","Résultat : réussi mais repéré","a successful check hidden behind a flashing red eye"),
 ("op","op_res_fail","Résultat : raté","a broken lockpick snapped in a keyhole"),
 ("op","op_res_captured","Résultat : agent capturé","a handcuffed silhouette behind interrogation light"),
 ("op","op_res_burned","Résultat : agent grillé","a burning blank plastic ID tag turning to ash, evidence dropping"),
 ("dossier","dossier_fragment","Dossier — indice","a torn scrap of paper with a blurred fingerprint, grey"),
 ("dossier","dossier_corr","Dossier — faisceau","a corkboard of three photos linked by red string, amber"),
 ("dossier","dossier_proof","Dossier — preuve","a sealed evidence bag with a glowing data chip, green"),
 ("dossier","dossier_leak","Leak","a cracked pipe spraying glowing documents"),
 ("dossier","dossier_shakedown","Shakedown","a folder clamped in a vice with a coin falling"),
 ("dossier","dossier_resale","Revendre","a blank folder passing through a dark hand with a small hanging coin"),
 ("dossier","dossier_share","Canal sûr","a folder inside an encrypted padlocked tube"),
 ("dossier","dossier_purge","Purge","a folder dropping into a furnace, embers"),
 ("status","status_under_contract","Sous contrat","a small padlocked briefcase with a small hourglass"),
 ("status","status_vassal","Franchisé","a small leash tag attached to a gang emblem"),
 ("status","status_flagged","Cible de grief","a red target ring floating over a gang emblem"),
 ("status","status_warning_spotted","Vous pensez avoir été repéré","a surveillance camera eye with a red pulse"),
 ("event","ev_capture","Prise de secteur","a pennant pole being planted into a small flat city-block tile"),
 ("event","ev_kill","Squad détruit","a shattered gang emblem with a small skull"),
 ("event","ev_bribe","Pot-de-vin","a police cap with a folded bill sticking out"),
 ("event","ev_raid","Descente de police","a police siren light with a battering ram"),
 ("event","ev_elim","Overlord éliminé","a toppled throne with a smoking crown"),
 ("event","ev_hit","Succès de dé","a pixel die with a glowing amber hit pip, bright"),
 ("event","ev_miss","Échec de dé","a pixel die with a dark empty face, dim"),
 ("event","ev_crit","Coup mortel","a die with a red fractured face and bone shard"),
]
for sub, aid, n, v in IC:
    add("icons", sub, "icon_"+aid, n, "Icône : "+n.lower()+".", v, "chaos_dark_icon", 64, 64, "high" if sub in("rel","op","dossier","tab") else "medium", "diplomatie / black ops / rapports", palette="chaos_dark_neon" if sub=="op" else "chaos_dark")

# ======================= ÉCRANS / VIGNETTES =======================
SC = [("title_hero","Écran-titre","a lone overlord in a long coat seen from behind, standing at the far right on a dark rooftop ledge, looking out over a vast rain-soaked megacity of dense dark skyscrapers fading into amber smog, thousands of tiny lit windows in amber and cyan, wet streets far below, left half of the image calm dark towers and haze with few lights"),
      ("setup_bg","Fond de création de partie","a dark empty war room with a large round table lit from within by a soft cyan glow and six empty chairs around it, concrete walls, pipes, dust in the air"),
      ("pause_menu","Fond du menu","a back-alley wall covered in torn blank paper scraps and abstract spray-paint swirls, neon glow"),
      ("defeat","Écran de défaite","an empty burned out throne room with ash and a cracked dark glass panel, cold light"),
      ("victory_generic","Écran de victoire","an overlord silhouette crowned by a halo of city lights standing over a kneeling city, dawn smog")]
for k, n, v in SC:
    add("scene","splash","splash_"+k,n,"Écran plein cadre : "+n.lower()+".",v,"chaos_dark_scene",480,270,"high" if k in("title_hero","victory_generic") else "medium","écrans")
for mid, n, v in [("kill","Dernier debout","a lone survivor in a city of silent wrecked towers, one lit window"),("big40","40 gros","forty plain cloth pennants flying over a mountain of dark towers"),
    ("siege","Siège","a besieged headquarters tower ringed by searchlights and enemy squads"),("elim","Élimination ciblée","a crosshair held over a rival overlord's tower"),
    ("bigman","Big man","a towering gang boss silhouette dominating a crowded street"),("armag","Armageddon","a skyline ablaze with a falling orbital strike"),
    ("greed","Cupidité","a vault door opening on a mountain of credit chips"),("accept","Respectabilité","an overlord shaking hands with city officials in a clean office"),
    ("power","Puissance","an army of armored squads marching in formation under red banners"),("dom","Domination","a vast dark megacity at night where every tower window glows in one single amber color, seen from a high rooftop")]:
    add("scene","victory","splash_win_"+mid,"Victoire — "+n,"Illustration de victoire du mode « %s »."%n,v,"chaos_dark_vignette",256,144,"medium","MODES : "+mid)
for k, n, v in [("capture","Prise de secteur","a squad of silhouettes raising a gang flag over a freshly taken street, rain"),("combat","Combat de rue","two squads clashing across an alley, muzzle flashes, overturned barrels"),
    ("ambush","Embuscade","silhouettes dropping from fire escapes onto a lone convoy"),("raid","Descente de police","police armored vans flooding a street with red-blue strobes, gang silhouettes scattering"),
    ("sabotage","Sabotage (Brownout)","a whole district going dark block by block, sparks at a substation"),("datajack","Datajack","a hacker jacked into a glowing rack stealing streams of data"),
    ("flatline_hidden","Flatline discret","a lone silhouette lowering a silenced pistol on a rooftop, target tower far below"),("flatline_seen","Flatline repéré","a silhouette caught by a searchlight on a rooftop, alarm flare"),
    ("treaty","Pacte conclu","two overlord silhouettes shaking hands over a table, cyan light"),("betrayal","Trahison","a handshake turning into a knife strike in a dim room"),
    ("tribute","Racket","a thug collecting envelopes from shopkeepers at shuttered shops"),("coalition","Coalition","five silhouettes pointing at a giant looming tower"),
    ("elim_overlord","Overlord éliminé","a collapsing headquarters tower in flames, silhouettes fleeing"),("dossier_leak","Dossier révélé","blank paper sheets and dark photo squares raining over a crowded plaza, glowing panels showing a faceless silhouette")]:
    add("scene","event","ev_"+k,"Événement — "+n,"Vignette du rapport de tour / journal : "+n.lower()+".",v,"chaos_dark_vignette",256,144,"medium" if k in("capture","combat","treaty","betrayal","flatline_hidden") else "low","rapport de tour")
for k, n, v in [("explosion","Explosion","a pixel explosion burst, white-hot core, orange smoke ring"),("muzzle","Tir","a pixel muzzle flash with spark rays"),
    ("capture_pulse","Pulsation de capture","a ring of amber light spreading outward"),("coins","Pluie de cash","a burst of glowing credit chips flying upward"),
    ("glitch","Glitch de piratage","a violet-green digital corruption burst with fragmented squares"),("smoke_hide","Fumée de disparition","a puff of grey smoke with cyan edge glow")]:
    add("scene","fx","fx_"+k,"FX — "+n,"Effet visuel (image fixe, à animer en CSS) : "+n.lower()+".",v,"chaos_dark_fx",64,64,"low","effets")

PROC = {"terrain_fog_unexplored","terrain_fog_remembered","terrain_rain_overlay","terrain_smog_overlay","map_backdrop_grid"}
for items in A.values():
    for a in items:
        if a["id"] in PROC:
            a["generation"] = {"model": "procedural", "style_id": a["generation"]["style_id"], "source": "tools/gen_procedural.py"}
# ---------------------------------------------------------------- écriture
tot = 0; batch = []; summary = {}
for key, items in A.items():
    doc = {"catalog_version": "2.0.0", "game": "Sector 8",
           "pipeline_note": "Z-Image Turbo : rendu 1024 (ou 1024x576 pour les scènes), réduction box vers la taille finale, quantification 16 couleurs, détourage par couleur clé (#ff00ff) si transparent_background. Même pipeline que le catalogue v1 (tools/process_assets.py).",
           "count": len(items), "assets": items}
    json.dump(doc, open(os.path.join(OUT, "assets_ui_%s.json" % key), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    tot += len(items)
    for a in items:
        if a["generation"]["model"] == "procedural": summary.setdefault((a["category"], a["subcategory"]), 0); summary[(a["category"], a["subcategory"])] += 1; continue
        summary.setdefault((a["category"], a["subcategory"]), 0); summary[(a["category"], a["subcategory"])] += 1
        batch.append({"id": a["id"], "path": a["output"]["path"], "prompt": a["generation"]["prompt"], "negative_prompt": a["generation"]["negative_prompt"],
                      "width": a["generation"]["render_width"], "height": a["generation"]["render_height"], "final": "%dx%d" % (a["output"]["width"], a["output"]["height"]),
                      "priority": a["metadata"]["priority"]})
with open(os.path.join(OUT, "batch_ui_v2.jsonl"), "w", encoding="utf-8") as f:
    for b in batch: f.write(json.dumps(b, ensure_ascii=False) + "\n")
ids = [b["id"] for b in batch]; assert len(ids) == len(set(ids)), "ids dupliqués"
v1 = set()
import glob
for fn in glob.glob(os.path.join(OUT, "assets_*.json")):
    if "assets_ui_" in fn or "manifest" in fn: continue
    v1 |= {a["id"] for a in json.load(open(fn, encoding="utf-8"))["assets"]}
assert not (v1 & set(ids)), v1 & set(ids)
prio = {}
for b in batch: prio[b["priority"]] = prio.get(b["priority"], 0) + 1
print(tot, prio); [print(k, v) for k, v in sorted(summary.items())]
