"""
Génère les textures et l'environnement HDR de la maquette 3D (public/3d/).

Usage : python3 scripts/gen_textures.py <dossier des sources> public/3d
Sources attendues (exemples three.js, CC0 / Poly Haven) :
  quarry_01_1k.hdr, grasslight-big.jpg, hardwood2_diffuse.jpg, hardwood2_roughness.jpg, waternormals.jpg
Les textures béton, enduit, dallage, asphalte et mosaïque sont procédurales (bruit fractal raccordable).
Dépendances : numpy, pillow
"""
import os
import sys

import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
TEX = os.path.join(OUT, "tex")
os.makedirs(TEX, exist_ok=True)
os.makedirs(os.path.join(OUT, "hdri"), exist_ok=True)
rng = np.random.default_rng(7)
N = 512


# --------------------------------------------------------------------------- HDR
def read_hdr(path):
    data = open(path, "rb").read()
    pos = 0
    while True:
        end = data.index(b"\n", pos)
        line = data[pos:end]
        pos = end + 1
        if line.startswith(b"-Y") or line.startswith(b"+Y"):
            parts = line.split()
            h, w = int(parts[1]), int(parts[3])
            break
    img = np.zeros((h, w, 4), dtype=np.uint8)
    for y in range(h):
        if data[pos] == 2 and data[pos + 1] == 2:
            pos += 4
            for c in range(4):
                x = 0
                while x < w:
                    count = data[pos]
                    pos += 1
                    if count > 128:
                        count -= 128
                        img[y, x : x + count, c] = data[pos]
                        pos += 1
                    else:
                        img[y, x : x + count, c] = np.frombuffer(data[pos : pos + count], dtype=np.uint8)
                        pos += count
                    x += count
        else:
            img[y] = np.frombuffer(data[pos : pos + w * 4], dtype=np.uint8).reshape(w, 4)
            pos += w * 4
    e = img[..., 3].astype(np.float64)
    scale = np.where(e > 0, np.ldexp(1.0, (e - 136).astype(np.int64)), 0.0)
    return img[..., :3].astype(np.float64) * scale[..., None]


def write_hdr(path, rgb):
    h, w, _ = rgb.shape
    m = rgb.max(axis=2)
    mant, exp = np.frexp(m)
    scale = np.where(m > 1e-32, mant * 256.0 / np.maximum(m, 1e-32), 0.0)
    rgbe = np.zeros((h, w, 4), dtype=np.uint8)
    rgbe[..., :3] = np.clip(rgb * scale[..., None], 0, 255).astype(np.uint8)
    rgbe[..., 3] = np.where(m > 1e-32, exp + 128, 0).astype(np.uint8)
    with open(path, "wb") as f:
        f.write(b"#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n")
        f.write(f"-Y {h} +X {w}\n".encode())
        f.write(rgbe.tobytes())


hdr = read_hdr(os.path.join(SRC, "quarry_01_1k.hdr"))
hdr = hdr.reshape(hdr.shape[0] // 2, 2, hdr.shape[1] // 2, 2, 3).mean(axis=(1, 3))
# Le soleil est rendu par une lumière directionnelle (ombres nettes) : on l'écrête dans l'environnement
lum = hdr @ np.array([0.2126, 0.7152, 0.0722])
hdr *= np.minimum(1.0, 4.0 / np.maximum(lum, 1e-6))[..., None]
write_hdr(os.path.join(OUT, "hdri", "jour.hdr"), hdr.astype(np.float32))


# ---------------------------------------------------------------- bruit fractal
def periodic_noise(octaves, persistence=0.5, base=4):
    total = np.zeros((N, N))
    amp, norm = 1.0, 0.0
    for o in range(octaves):
        g = base * (2**o)
        if g > N:
            break
        grid = rng.random((g, g))
        tiled = np.tile(grid, (3, 3))
        im = Image.fromarray((tiled * 255).astype(np.uint8)).resize((N * 3, N * 3), Image.BICUBIC)
        layer = np.asarray(im, dtype=np.float64)[N : 2 * N, N : 2 * N] / 255.0
        total += layer * amp
        norm += amp
        amp *= persistence
    return total / norm


def normal_map(height, strength):
    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 0.5 * strength
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 0.5 * strength
    n = np.dstack([-dx, dy, np.ones_like(height)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return ((n * 0.5 + 0.5) * 255).astype(np.uint8)


def save(arr, name, quality=84):
    Image.fromarray(arr).save(os.path.join(TEX, name), quality=quality, optimize=True)


def gray(values):
    v = np.clip(values * 255, 0, 255).astype(np.uint8)
    return np.dstack([v, v, v])


# Enduit (plâtre de façade) : albédo presque uniforme et relief fin
fine = periodic_noise(7, 0.62, 16)
broad = periodic_noise(4, 0.5, 2)
save(gray(0.93 + 0.05 * (broad - 0.5) + 0.02 * (fine - 0.5)), "enduit.jpg")
save(normal_map(fine * 0.8 + broad * 0.2, 9.0), "enduit_n.jpg")

# Béton
mottle = periodic_noise(6, 0.55, 3)
pores = (rng.random((N, N)) > 0.996).astype(np.float64)
pores = np.asarray(Image.fromarray((pores * 255).astype(np.uint8)).resize((N, N)), dtype=np.float64) / 255.0
conc = 0.62 + 0.12 * (mottle - 0.5) + 0.04 * (fine - 0.5) - 0.25 * pores
save(gray(conc), "beton.jpg")
save(normal_map(fine * 0.6 + mottle * 0.4 - pores * 0.8, 6.0), "beton_n.jpg")

# Dallage : 4 x 4 dalles avec joints
slab = N // 4
yy, xx = np.mgrid[0:N, 0:N]
joint = ((xx % slab) < 3) | ((yy % slab) < 3)
tile_id = (yy // slab) * 4 + (xx // slab)
tone = rng.normal(0, 0.035, 16)[tile_id]
stone = periodic_noise(7, 0.6, 8)
base = np.dstack([0.80 + tone, 0.77 + tone, 0.71 + tone]) + (stone[..., None] - 0.5) * 0.08
base[joint] = [0.50, 0.49, 0.46]
save((np.clip(base, 0, 1) * 255).astype(np.uint8), "dallage.jpg")
height = stone * 0.3 - joint * 1.0
save(normal_map(height, 4.0), "dallage_n.jpg")

# Asphalte
grain = periodic_noise(8, 0.7, 32)
specks = (rng.random((N, N)) > 0.985).astype(np.float64) * 0.18
asph = 0.24 + 0.07 * (grain - 0.5) + specks + 0.04 * (mottle - 0.5)
save(gray(asph), "asphalte.jpg")
save(normal_map(grain + specks * 2, 5.0), "asphalte_n.jpg")

# Mosaïque de piscine : 16 x 16 carreaux
cell = N // 16
joint_m = ((xx % cell) < 2) | ((yy % cell) < 2)
cid = (yy // cell) * 16 + (xx // cell)
var = rng.normal(0, 0.05, 256)[cid]
mos = np.dstack([0.32 + var * 0.5, 0.66 + var, 0.74 + var])
mos[joint_m] = [0.85, 0.88, 0.88]
save((np.clip(mos, 0, 1) * 255).astype(np.uint8), "mosaique.jpg")

# Gazon : photo réduite, couleur ramenée vers un vert d'arrosage plus naturel
grass = np.asarray(Image.open(os.path.join(SRC, "grasslight-big.jpg")).convert("RGB").resize((N, N), Image.LANCZOS), dtype=np.float64) / 255.0
luma = grass @ np.array([0.299, 0.587, 0.114])
lawn = luma[..., None] + (grass - luma[..., None]) * 0.58
lawn = lawn * np.array([1.04, 1.0, 0.92]) * 1.12 + 0.02
save((np.clip(lawn, 0, 1) * 255).astype(np.uint8), "gazon.jpg", 82)

# Terre sèche (abords) : sable clair, touffes d'herbe rase
dust = periodic_noise(7, 0.6, 6)
tufts = np.clip((periodic_noise(6, 0.55, 24) - 0.56) * 4.0, 0, 1)
terre = np.dstack([0.74, 0.69, 0.58]) + (dust[..., None] - 0.5) * 0.12
terre = terre * (1 - tufts[..., None] * 0.35) + np.dstack([0.56, 0.58, 0.40]) * tufts[..., None] * 0.35
save((np.clip(terre, 0, 1) * 255).astype(np.uint8), "terre.jpg", 82)

# Haie taillée : feuillage dense
leaf = periodic_noise(8, 0.72, 32)
clump = periodic_noise(5, 0.55, 6)
shade = 0.55 + 0.75 * (leaf - 0.5) + 0.35 * (clump - 0.5)
haie = np.dstack([0.20, 0.32, 0.14]) * shade[..., None] * 1.25
save((np.clip(haie, 0, 1) * 255).astype(np.uint8), "haie.jpg", 82)
save(normal_map(leaf * 1.2 + clump * 0.4, 7.0), "haie_n.jpg", 80)

# Textures photographiques réduites
Image.open(os.path.join(SRC, "hardwood2_diffuse.jpg")).resize((N, N // 2), Image.LANCZOS).save(os.path.join(TEX, "bois.jpg"), quality=84, optimize=True)
Image.open(os.path.join(SRC, "hardwood2_roughness.jpg")).resize((N, N // 2), Image.LANCZOS).save(os.path.join(TEX, "bois_r.jpg"), quality=80, optimize=True)
Image.open(os.path.join(SRC, "waternormals.jpg")).resize((N, N), Image.LANCZOS).save(os.path.join(TEX, "eau_n.jpg"), quality=86, optimize=True)

for name in sorted(os.listdir(TEX)):
    print(f"{name:18} {os.path.getsize(os.path.join(TEX, name)) // 1024} Ko")
print("jour.hdr", os.path.getsize(os.path.join(OUT, "hdri", "jour.hdr")) // 1024, "Ko")
