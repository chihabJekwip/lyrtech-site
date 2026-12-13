"""
Icônes de l'application installable /lyrtechadmin, à partir du symbole du logo (public/brand/lyrtech-symbole.svg).

Usage : python3 scripts/gen_admin_icons.py
Dépendances : pip install cairosvg
Écrit public/lyrtechadmin/icons/ : icon-192.png, icon-512.png, maskable-512.png, apple-touch-icon.png.

Fond nuit (#06110D) et filet ambre en bas : se distingue de l'icône du site public (fond vert).
Les mains et le culot, verts sur le logo, passent en clair pour rester lisibles sur le fond sombre.
"""
import os
import re
import cairosvg

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "public", "brand", "lyrtech-symbole.svg")
OUT = os.path.join(ROOT, "public", "lyrtechadmin", "icons")

with open(SRC, encoding="utf-8") as f:
    svg = f.read()
inner = re.search(r"<svg[^>]*>(.*)</svg>", svg, re.S).group(1)
# Mains et culot : clairs sur fond sombre (le cerveau dans l'ampoule lime reste vert)
parts = inner.split("</g>", 1)
inner = parts[0] + "</g>" + parts[1].replace("#0B4F3A", "#EEF2ED")

NUIT, AMBRE = "#06110D", "#F0B062"


def icon(size_symbol: float, rounded: bool) -> str:
    """Symbole (120 x 146) centré dans un carré 512, hauteur size_symbol."""
    scale = size_symbol / 146
    w = 120 * scale
    x = (512 - w) / 2
    y = (512 - size_symbol) / 2 - 12
    rx = 'rx="96"' if rounded else ""
    bar_w = 120
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">'
        f'<rect width="512" height="512" {rx} fill="{NUIT}"/>'
        f'<g transform="translate({x:.2f} {y:.2f}) scale({scale:.4f})">{inner}</g>'
        f'<rect x="{(512 - bar_w) / 2}" y="{y + size_symbol + 22:.2f}" width="{bar_w}" height="10" rx="5" fill="{AMBRE}"/>'
        f"</svg>"
    )


os.makedirs(OUT, exist_ok=True)
# Icône standard : symbole sur ~62 % de la hauteur
standard = icon(318, rounded=False)
# Icône « maskable » : tout le dessin dans la zone sûre (cercle de 80 % du côté), fond plein jusqu'aux bords
maskable = icon(250, rounded=False)

cairosvg.svg2png(bytestring=standard.encode(), write_to=os.path.join(OUT, "icon-512.png"), output_width=512, output_height=512)
cairosvg.svg2png(bytestring=standard.encode(), write_to=os.path.join(OUT, "icon-192.png"), output_width=192, output_height=192)
cairosvg.svg2png(bytestring=maskable.encode(), write_to=os.path.join(OUT, "maskable-512.png"), output_width=512, output_height=512)
# iOS arrondit lui-même les angles : fond plein
cairosvg.svg2png(bytestring=maskable.encode(), write_to=os.path.join(OUT, "apple-touch-icon.png"), output_width=180, output_height=180)
print("Icônes écrites dans", OUT)
