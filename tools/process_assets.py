#!/usr/bin/env python3
"""Sector 8 — retraitement des assets générés (1024 px) vers leur taille finale.

Pour chaque image du catalogue (catalog/data/assets_*.json) :
  1. Fond (icônes et bâtiments, `transparent_background: true`) :
     - couleur de fond = moyenne des 4 coins de l'image ;
     - tout pixel proche de cette couleur ET relié au bord devient transparent
       (flood-fill avec tolérance), puis les poches de fond enfermées (anses, anneaux) ;
     - érosion de la frange pour supprimer le liseré magenta d'anti-aliasing.
  2. Réduction à la taille du catalogue (64 / 128 / 256), par moyenne de zone (box)
     par défaut, ou nearest avec --resample nearest.
  3. Quantification à N couleurs (16 par défaut, valeur du catalogue), calculée sur
     les seuls pixels opaques : le fond n'influence donc plus la palette.

Entrée  : assets/originals/<catégorie>/<sous-catégorie>/<id>.png
Sortie  : assets/final/<même chemin>.png

Exemples (depuis la racine du dépôt) :
  python3 tools/process_assets.py                       # tout traiter
  python3 tools/process_assets.py --only status_        # ids contenant "status_"
  python3 tools/process_assets.py --category building   # une catégorie
  python3 tools/process_assets.py --sheet               # + planches d'aperçu dans assets/preview/
Dépendances : pip install pillow numpy scipy
"""
import argparse, glob, json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


AUTOCROP_SUB = {"token", "marker", "faction", "state", "cursor", "fx", "rel", "dip", "meter", "op", "dossier", "status", "event"}

def load_catalog():
    items = []
    for f in sorted(glob.glob(os.path.join(ROOT, "catalog/data/assets_*.json"))):
        if "manifest" in f:
            continue
        for a in json.load(open(f, encoding="utf-8"))["assets"]:
            if a["generation"].get("model") == "procedural":
                continue
            o, p = a["output"], a["output"]["postprocess"]
            items.append(dict(id=a["id"], cat=a["category"], path=o["path"], w=o["width"], h=o["height"],
                              transparent=o["transparent_background"], autocrop=os.path.basename(f).startswith("assets_ui_") and a["subcategory"] in AUTOCROP_SUB, colors=p.get("quantize_colors") or 16, resample=p.get("downscale"), despeckle=bool(p.get("despeckle")),
                              key=p.get("background_removal", "").split("chroma_key:")[-1] if "chroma_key:" in p.get("background_removal", "") else None))
    return items


def corner_color(rgb, k=8):
    """Moyenne des 4 coins (patchs k×k)."""
    h, w, _ = rgb.shape
    patches = [rgb[:k, :k], rgb[:k, w - k:], rgb[h - k:, :k], rgb[h - k:, w - k:]]
    return np.concatenate([p.reshape(-1, 3) for p in patches]).mean(axis=0)


def corner_means(rgb, k=8):
    h, w, _ = rgb.shape
    return [rgb[:k, :k].reshape(-1, 3).mean(0), rgb[:k, w - k:].reshape(-1, 3).mean(0),
            rgb[h - k:, :k].reshape(-1, 3).mean(0), rgb[h - k:, w - k:].reshape(-1, 3).mean(0)]


def hsv(rgb):
    x = rgb.astype(np.float32) / 255
    mx, mn = x.max(2), x.min(2); d = mx - mn + 1e-6
    r, g, b = x[..., 0], x[..., 1], x[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return h, d / (mx + 1e-6), mx


def native_mask(rgb, key):
    """Détourage pour les rendus natifs (<= 256 px) : les réglages de background_mask sont calés pour du 1024 px
    (érosion de 3 px, îlots de 600 px) et le fond du modèle y est bruité pixel par pixel. On teste donc la teinte de la
    couleur de clé (insensible aux variations de luminosité), on ferme les trous, puis on ne garde que le sujet connexe.
    Retourne (masque_fond, couleur_fond, avertissements)."""
    H, W = rgb.shape[:2]
    kr = np.array([[int(key[1:3], 16), int(key[3:5], 16), int(key[5:7], 16)]], np.uint8).reshape(1, 1, 3)
    kh = hsv(kr)[0][0, 0]; h, sat, val = hsv(rgb)
    dh = np.minimum(abs(h - kh), 360 - abs(h - kh))
    klike = (dh <= 38) & (sat >= 0.40) & (val >= 0.35)
    klike = ndi.binary_closing(klike, structure=np.ones((3, 3)), iterations=1) | klike
    lab, _ = ndi.label(klike)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); border = border[border > 0]
    is_bg = np.isin(lab, border) | (ndi.binary_opening(klike, structure=np.ones((2, 2))) & ~ndi.binary_dilation(~klike, iterations=1))
    subject = ~is_bg
    subject = ndi.binary_opening(subject, structure=np.ones((2, 2)))           # retire les poussières isolées
    lab, n = ndi.label(subject, structure=np.ones((3, 3)))
    if n:
        sizes = ndi.sum(subject, lab, range(1, n + 1)); keep = [i + 1 for i, v in enumerate(sizes) if v >= max(6, 0.004 * H * W)]
        subject = np.isin(lab, keep)
    subject = ndi.binary_fill_holes(subject)
    bg = rgb[~subject].mean(0) if (~subject).any() else np.zeros(3)
    return ~subject, bg, (["sujet vide"] if subject.mean() < 0.01 else [])


def background_mask(rgb, tol, tol_inner, erode, min_blob, key=None, key_area=0.08):
    """True = fond. Retourne (masque_fond, couleur_fond, avertissements)."""
    warn = []
    if key and min(rgb.shape[:2]) <= 256: return native_mask(rgb, key)
    cs = corner_means(rgb)
    spread = max(np.linalg.norm(p - q) for p in cs for q in cs)
    if spread <= 60:   # fond uniforme : moyenne des 4 coins
        bg = np.mean(cs, axis=0)
    else:              # un coin est occupé par le décor : on moyenne le plus grand groupe de coins concordants
        warn.append("fond non uniforme (écart coins %d)" % spread)
        groups = [[q for q in cs if np.linalg.norm(p - q) <= 60] for p in cs]
        bg = np.mean(max(groups, key=len), axis=0)
    H, W = rgb.shape[:2]
    x = rgb.astype(np.float32)
    dist = np.sqrt(((x - bg) ** 2).sum(2)); near = dist <= tol
    lab, _ = ndi.label(near)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    border = border[border > 0]
    is_bg = np.isin(lab, border)
    is_bg |= dist <= tol_inner            # poches de fond enfermées
    # passe "couleur de clé" : grande zone de la teinte du fond demandé collée au fond retiré
    # (le modèle dessine parfois une tuile de la couleur de clé sous un liseré blanc)
    if key:
        kr = np.array([[int(key[1:3], 16), int(key[3:5], 16), int(key[5:7], 16)]], np.uint8).reshape(1, 1, 3)
        kh = hsv(kr)[0][0, 0]
        h, sat, val = hsv(rgb)
        dh = np.minimum(abs(h - kh), 360 - abs(h - kh))
        klike = (dh <= 40) & (sat >= 0.55) & (val >= 0.45) & ~is_bg
        kl, kn = ndi.label(klike)
        if kn:
            touch = ndi.binary_dilation(is_bg, iterations=4)
            ids = [i for i in range(1, kn + 1) if (kl == i).sum() >= key_area * H * W and touch[kl == i].any()]
            if ids:
                is_bg |= np.isin(kl, ids); warn.append("tuile couleur de clé retirée")
    opaque = ~is_bg
    lab, n = ndi.label(opaque)
    if n:
        sizes = ndi.sum(opaque, lab, range(1, n + 1))
        opaque &= ~np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s < min_blob])
    if erode > 0:
        opaque = ndi.binary_erosion(opaque, iterations=erode, border_value=1)
    frac = opaque.mean()
    if frac > 0.85: warn.append("fond probablement non retiré (%.0f%% opaque)" % (frac * 100))
    if frac < 0.03: warn.append("presque vide (%.1f%% opaque)" % (frac * 100))
    return ~opaque, bg, warn


def strip_plate(rgb, bgm, tol=24, band=8, share=0.6):
    """Le modèle dessine parfois une plaque grise unie derrière le sujet (fond magenta réduit à un liseré).
    Si le bord de la zone opaque est dominé par une couleur unie, la retire (région connectée au bord seulement)."""
    for _ in range(2):
        ys, xs = np.where(~bgm)
        if len(ys) == 0: return bgm
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        sub = rgb[y0:y1, x0:x1].astype(int); m = ~bgm[y0:y1, x0:x1]
        ring = np.zeros(m.shape, bool); ring[:band, :] = ring[-band:, :] = ring[:, :band] = ring[:, -band:] = True
        ring &= m
        if ring.sum() < 200: return bgm
        med = np.median(sub[ring], axis=0)
        close = (np.abs(sub - med).sum(axis=2) <= tol * 1.7)
        if (close & ring).sum() / ring.sum() < share: return bgm
        if med.max() - med.min() > 40: return bgm  # seulement des gris / bruns ternes
        lab, n = ndi.label(close & m)
        edge = np.unique(np.concatenate([lab[:band].ravel(), lab[-band:].ravel(), lab[:, :band].ravel(), lab[:, -band:].ravel()]))
        edge = edge[edge > 0]
        if not len(edge): return bgm
        rem = np.isin(lab, edge)
        new = bgm.copy(); new[y0:y1, x0:x1] |= rem
        if (new != bgm).sum() < 500: return bgm
        bgm = new
    return bgm


def mode_downscale(rgb, size, pre=48):
    """Réduction « couleur dominante par bloc » : pré-quantifie l'image pleine taille (pre couleurs),
    puis garde dans chaque bloc la couleur la plus fréquente. Pas de moyenne, donc pas de teinte
    boueuse aux contours : les aplats restent des aplats, les liserés de 1 px restent nets."""
    h, w, _ = rgb.shape
    q = Image.fromarray(rgb, "RGB").quantize(colors=pre, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    idx = np.array(q); pal = np.array(q.getpalette()[: 3 * pre], np.uint8).reshape(-1, 3)
    W, H = size; out = np.zeros((H, W), np.int32)
    ys = np.linspace(0, h, H + 1).astype(int); xs = np.linspace(0, w, W + 1).astype(int)
    for j in range(H):
        for i in range(W):
            blk = idx[ys[j]:ys[j + 1], xs[i]:xs[i + 1]].ravel()
            out[j, i] = np.bincount(blk, minlength=pre).argmax()
    return pal[out]


def despeckle(alpha):
    """Supprime les pixels opaques isolés (aucun voisin opaque en 4-connexité) : bruit de détourage."""
    a = alpha > 0; n = np.zeros_like(a, int)
    n[1:] += a[:-1]; n[:-1] += a[1:]; n[:, 1:] += a[:, :-1]; n[:, :-1] += a[:, 1:]
    return np.where(a & (n == 0), 0, alpha).astype(np.uint8)


def quantize_opaque(rgb, alpha, colors):
    """Palette calculée sur les pixels opaques uniquement ; fond exclu."""
    op = alpha > 0
    if not op.any():
        return rgb
    px = rgb[op].reshape(1, -1, 3)
    pal_img = Image.fromarray(px, "RGB").quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    pal = pal_img.getpalette()[: 3 * colors]
    pal_img2 = Image.new("P", (1, 1)); pal_img2.putpalette(pal + [0] * (768 - len(pal)))
    q = Image.fromarray(rgb, "RGB").quantize(palette=pal_img2, dither=Image.Dither.NONE).convert("RGB")
    return np.array(q)


def prune_specks(alpha, min_px=10, reach=3):
    """Rendus natifs : supprime les îlots opaques minuscules isolés (poussières), garde les petits détails collés au sujet."""
    op = alpha > 0
    lab, n = ndi.label(op, structure=np.ones((3, 3)))
    if n < 2: return alpha
    sizes = ndi.sum(op, lab, range(1, n + 1)); big = np.isin(lab, [i + 1 for i, v in enumerate(sizes) if v >= min_px])
    near = ndi.binary_dilation(big, structure=np.ones((3, 3)), iterations=reach)
    drop = [i + 1 for i, v in enumerate(sizes) if v < min_px and not near[lab == i + 1].any()]
    out = alpha.copy(); out[np.isin(lab, drop)] = 0
    return out


def process(src, dst, it, a):
    im = Image.open(src).convert("RGB")
    rgb = np.array(im)
    size = (it["w"], it["h"])
    rs = a.resample or it.get("resample") or "box"
    res = Image.Resampling.NEAREST if rs == "nearest" else Image.Resampling.BOX
    shrink = (lambda arr, sz: mode_downscale(arr, sz)) if rs == "mode" else (lambda arr, sz: np.array(Image.fromarray(arr, "RGB").resize(sz, res)))
    if it["transparent"]:
        bgm, bg, warn = background_mask(rgb, a.tol, a.tol_inner, a.erode, a.min_blob, it.get("key"))
        it["warn"] = warn
        bgm = strip_plate(rgb, bgm)
        if it.get("autocrop"):
            ys, xs = np.where(~bgm)
            if len(ys):
                y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
                aw, ah = it["w"], it["h"]; bw, bh = x1 - x0, y1 - y0
                side = max(bw / aw, bh / ah) * (1 + 2 * 0.06); cw, ch = int(round(side * aw)), int(round(side * ah))
                cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
                ya, xa = max(0, cy - ch // 2), max(0, cx - cw // 2); yb, xb = min(rgb.shape[0], ya + ch), min(rgb.shape[1], xa + cw)
                rgb, bgm = rgb[ya:yb, xa:xb], bgm[ya:yb, xa:xb]
                pad = (ch - rgb.shape[0], cw - rgb.shape[1])
                if pad[0] > 0 or pad[1] > 0:
                    rgb = np.pad(rgb, ((0, max(0, pad[0])), (0, max(0, pad[1])), (0, 0)), mode="edge"); bgm = np.pad(bgm, ((0, max(0, pad[0])), (0, max(0, pad[1]))), constant_values=True)
        # RGB : on remplace le fond par la couleur du sujet voisine pour que la réduction ne le mélange pas
        filled = rgb.copy()
        idx = ndi.distance_transform_edt(bgm, return_distances=False, return_indices=True)
        filled = rgb[idx[0], idx[1]]
        small_rgb = shrink(filled, size)
        alpha_small = np.array(Image.fromarray((~bgm * 255).astype(np.uint8), "L").resize(size, Image.Resampling.BOX))
        alpha = np.where(alpha_small >= 128, 255, 0).astype(np.uint8)
        if a.despeckle or it.get("despeckle"): alpha = despeckle(alpha)
        if min(size) <= 256: alpha = prune_specks(alpha)
        small_rgb = quantize_opaque(small_rgb, alpha, it["colors"] if not a.colors else a.colors)
        out = np.dstack([small_rgb, alpha])
        out[alpha == 0] = 0
        Image.fromarray(out, "RGBA").save(dst, optimize=True)
        return bg
    rgb_s = shrink(rgb, size)
    rgb_s = quantize_opaque(rgb_s, np.full(rgb_s.shape[:2], 255, np.uint8), it["colors"] if not a.colors else a.colors)
    Image.fromarray(rgb_s, "RGB").save(dst, optimize=True)
    return None


def contact_sheet(files, out, cell, cols=12, scale=None):
    if not files:
        return
    scale = scale or max(1, 128 // cell)
    sz = cell * scale
    rows = (len(files) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * (sz + 6) + 6, rows * (sz + 6) + 6), (70, 70, 74))
    chk = Image.new("RGB", (sz, sz), (110, 110, 114)); d = ImageDraw.Draw(chk)
    for y in range(0, sz, 8):
        for x in range(0, sz, 8):
            if (x // 8 + y // 8) % 2: d.rectangle([x, y, x + 7, y + 7], fill=(150, 150, 154))
    for i, f in enumerate(files):
        im = Image.open(f).convert("RGBA").resize((sz, sz), Image.Resampling.NEAREST)
        t = chk.copy(); t.paste(im, (0, 0), im)
        sheet.paste(t, (6 + (i % cols) * (sz + 6), 6 + (i // cols) * (sz + 6)))
    os.makedirs(os.path.dirname(out), exist_ok=True); sheet.save(out)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--src", default=os.path.join(ROOT, "assets/originals"))
    ap.add_argument("--dst", default=os.path.join(ROOT, "assets/final"))
    ap.add_argument("--only", help="ne traiter que les ids contenant cette chaîne")
    ap.add_argument("--category")
    ap.add_argument("--resample", choices=["box", "nearest", "mode"], default=None, help="réduction : box = moyenne de zone (défaut), nearest, mode = couleur dominante par bloc (recommandé en pixel art)")
    ap.add_argument("--tol", type=float, default=70, help="tolérance couleur du fond, distance RGB (défaut 70)")
    ap.add_argument("--tol-inner", type=float, default=35, help="tolérance pour les poches de fond enfermées (défaut 35)")
    ap.add_argument("--erode", type=int, default=3, help="érosion de la frange à 1024 px (défaut 3)")
    ap.add_argument("--min-blob", type=int, default=600, help="îlots opaques plus petits que ça (px) supprimés")
    ap.add_argument("--colors", type=int, help="forcer le nombre de couleurs (sinon : valeur du catalogue)")
    ap.add_argument("--sheet", action="store_true", help="écrit des planches d'aperçu dans assets/preview/")
    ap.add_argument("--despeckle", action="store_true", help="supprime les pixels opaques isolés (bruit de détourage)")
    a = ap.parse_args()

    items = [i for i in load_catalog() if (not a.only or a.only in i["id"]) and (not a.category or i["cat"] == a.category)]
    done = miss = 0
    outs = {}; flagged = []
    for it in items:
        src = os.path.join(a.src, it["path"]); dst = os.path.join(a.dst, it["path"])
        if not os.path.exists(src):
            miss += 1; print("absent :", it["path"]); continue
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        process(src, dst, it, a); done += 1
        if it.get("warn"): flagged.append((it["id"], it["warn"]))
        outs.setdefault((it["cat"], it["w"]), []).append(dst)
    if flagged:
        print("\nÀ vérifier / régénérer :")
        for i, w in flagged: print("  %-34s %s" % (i, " ; ".join(w)))
    print(f"{done} images traitées, {miss} absentes -> {a.dst}")
    if a.sheet:
        for (cat, w), fs in outs.items():
            contact_sheet(fs, os.path.join(ROOT, f"assets/preview/{cat}_{w}.png"), w, cols=12 if w <= 64 else 8)
        print("planches :", os.path.join(ROOT, "assets/preview/"))


if __name__ == "__main__":
    sys.exit(main())
