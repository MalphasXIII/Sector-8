#!/usr/bin/env python3
"""Assets générés par code (aucun modèle d'image) : textures de brouillard, pluie, smog, grille de fond.
Tuilables garanties (bruit calculé avec rebouclage). Sortie : assets/final/map/terrain/<id>.png
Usage : python3 tools/gen_procedural.py [--out assets/final]"""
import argparse, os
import numpy as np
from PIL import Image

def tile_noise(n, rng, octaves=4):
    out = np.zeros((n, n))
    for o in range(octaves):
        c = 2 ** (o + 2)
        g = rng.random((c, c))
        big = np.kron(g, np.ones((n // c, n // c)))
        # lissage par moyenne glissante avec rebouclage
        for _ in range(2):
            big = (big + np.roll(big, 1, 0) + np.roll(big, -1, 0) + np.roll(big, 1, 1) + np.roll(big, -1, 1)) / 5
        out += big / (o + 1)
    out -= out.min(); out /= out.max()
    return out

def fog_unexplored(n=128, seed=1):
    rng = np.random.default_rng(seed)
    base = np.full((n, n, 3), (11, 11, 12), float)
    base += (tile_noise(n, rng, 3)[..., None] * 7)
    base[::2] *= 0.82                                    # lignes de balayage
    specks = rng.random((n, n)) < 0.012
    cyan = rng.random((n, n)) < 0.35
    base[specks & cyan] = (42, 127, 140); base[specks & ~cyan] = (71, 67, 58)
    return Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), "RGB")

def fog_remembered(n=128, seed=2):
    rng = np.random.default_rng(seed)
    t = tile_noise(n, rng, 4)
    base = np.stack([20 + t * 14, 24 + t * 16, 32 + t * 20], -1)
    base[::16, :] += (10, 12, 16); base[:, ::16] += (10, 12, 16)  # grille ténue
    specks = rng.random((n, n)) < 0.006
    base[specks] = (168, 120, 42)
    return Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), "RGB")

def rain(n=256, seed=3):
    rng = np.random.default_rng(seed)
    a = np.zeros((n, n), np.uint8)
    for _ in range(90):
        x, y, L = rng.integers(0, n), rng.integers(0, n), rng.integers(6, 18)
        for k in range(L):
            a[(y + k) % n, (x + k // 3) % n] = rng.integers(70, 150)
    rgb = np.zeros((n, n, 4), np.uint8); rgb[..., :3] = (120, 166, 201); rgb[..., 3] = a
    return Image.fromarray(rgb, "RGBA")

def smog(n=256, seed=4):
    rng = np.random.default_rng(seed)
    t = tile_noise(n, rng, 4); t = np.clip((t - 0.45) * 2.2, 0, 1)
    t = (t * 8).astype(int) / 8                          # bandes de pixels
    rgb = np.zeros((n, n, 4), np.uint8); rgb[..., :3] = (138, 133, 120); rgb[..., 3] = (t * 110).astype(np.uint8)
    return Image.fromarray(rgb, "RGBA")

def grid(n=256, seed=5):
    rng = np.random.default_rng(seed)
    base = np.full((n, n, 3), (11, 11, 12), np.uint8)
    base[::32, :] = (30, 52, 60); base[:, ::32] = (30, 52, 60)
    for _ in range(40):
        x, y = rng.integers(0, n // 32) * 32, rng.integers(0, n // 32) * 32
        base[y:y + 2, x:x + 2] = (227, 176, 75)
    return Image.fromarray(base, "RGB")

ITEMS = {"terrain_fog_unexplored": fog_unexplored, "terrain_fog_remembered": fog_remembered, "terrain_rain_overlay": rain,
         "terrain_smog_overlay": smog, "map_backdrop_grid": grid}

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--out", default=os.path.join(os.path.dirname(__file__), "..", "assets/final"))
    a = ap.parse_args(); d = os.path.join(a.out, "map/terrain"); os.makedirs(d, exist_ok=True)
    for k, f in ITEMS.items():
        f().save(os.path.join(d, k + ".png"), optimize=True); print("ok", k)
