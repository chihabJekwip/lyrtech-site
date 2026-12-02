"""
Régénère le logo vectorisé, les icônes et l'image Open Graph à partir de la police Outfit.

Usage : python3 scripts/gen_brand.py chemin/vers/Outfit[wght].ttf .
Dépendances : pip install fonttools cairosvg pillow
Réécrit src/components/brand/Logo.tsx, src/app/icon.svg, apple-icon.png, favicon.ico, opengraph-image.png et public/icon-*.png.
"""
import sys, os, json, shutil
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import cairosvg
from PIL import Image

font_path, site = sys.argv[1], sys.argv[2]
f = instantiateVariableFont(TTFont(font_path), {"wght": 600})
gs, cmap, upm = f.getGlyphSet(), f.getBestCmap(), f["head"].unitsPerEm
cap = f["OS/2"].sCapHeight

def text_path(txt, size, ls_em, x0, base):
    s = size / upm; x = x0; parts = []
    for ch in txt:
        g = gs[cmap[ord(ch)]]
        pen = SVGPathPen(gs, ntos=lambda v: ("%.2f" % v).rstrip("0").rstrip("."))
        g.draw(TransformPen(pen, (s, 0, 0, -s, x, base)))
        parts.append(pen.getCommands())
        x += g.width * s + ls_em * size
    return " ".join(p for p in parts if p), x - ls_em * size

G, L = "#0B4F3A", "#B5D334"
BULB = "M60 8 A44 44 0 0 1 104 52 C104 68 96 78 88 88 C83 94 80 100 80 108 H40 C40 100 37 94 32 88 C24 78 16 68 16 52 A44 44 0 0 1 60 8 Z"
BRAIN = ["M60 26 C47 20 36 29 38 40 C30 45 30 57 38 61 C36 72 49 78 60 74",
         "M60 26 C73 20 84 29 82 40 C90 45 90 57 82 61 C84 72 71 78 60 74",
         "M60 44 H53 A5 5 0 0 0 48 49", "M60 44 H67 A5 5 0 0 1 72 49", "M60 60 H52", "M60 60 H68"]
STEM = "M60 26 V108"
HANDS = ["M3 62 C3 98 18 120 38 126 C24 110 15 92 14 66 Z", "M117 62 C117 98 102 120 82 126 C96 110 105 92 106 66 Z"]
BASE = ["M46 120 H74", "M49 130 H71", "M53 140 H67"]

def symbol_svg(fg):
    return (f'<path d="{BULB}" fill="{L}"/>'
            f'<g fill="none" stroke="{G}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">'
            + "".join(f'<path d="{d}"/>' for d in BRAIN + [STEM]) + '</g>'
            + "".join(f'<path d="{d}" fill="{fg}"/>' for d in HANDS)
            + f'<g fill="none" stroke="{fg}" stroke-width="5" stroke-linecap="round">'
            + "".join(f'<path d="{d}"/>' for d in BASE) + '</g>')

# Lockup geometry in symbol units (symbol = 120 x 146)
SIZE, GAP, LS = 45.0, 24.0, 0.12
mid = 146 / 2
base = mid + cap / upm * SIZE / 2
word, xe = text_path("LYRTECH", SIZE, LS, 120 + GAP, base)
W = xe
# ---- React component ----
def jsx_paths(paths, extra=""):
    return "\n".join(f'        <path d="{d}"{extra} />' for d in paths)
tsx = f'''// Logo Lyrtech. Le nom est vectorisé depuis Outfit SemiBold (approche 0,12 em) : aucune police requise.
import type {{ SVGProps }} from "react";

type Props = SVGProps<SVGSVGElement> & {{ title?: string }};

export const BULB = "{BULB}";
export const BRAIN = {json.dumps(BRAIN + [STEM], indent=2)};
export const HANDS = {json.dumps(HANDS, indent=2)};
export const BASE = {json.dumps(BASE, indent=2)};
const WORDMARK = "{word}";

function SymbolPaths() {{
  return (
    <>
      <path d={{BULB}} fill="#B5D334" />
      <g fill="none" stroke="#0B4F3A" strokeWidth={{4.5}} strokeLinecap="round" strokeLinejoin="round">
        {{BRAIN.map((d) => (
          <path key={{d}} d={{d}} />
        ))}}
      </g>
      {{HANDS.map((d) => (
        <path key={{d}} d={{d}} fill="currentColor" />
      ))}}
      <g fill="none" stroke="currentColor" strokeWidth={{5}} strokeLinecap="round">
        {{BASE.map((d) => (
          <path key={{d}} d={{d}} />
        ))}}
      </g>
    </>
  );
}}

/** Symbole seul : ampoule (le métier), cerveau (l'ingénierie), mains (le service). */
export function LogoSymbol({{ title, ...props }}: Props) {{
  return (
    <svg viewBox="0 0 120 146" role={{title ? "img" : undefined}} aria-hidden={{title ? undefined : true}} {{...props}}>
      {{title ? <title>{{title}}</title> : null}}
      <SymbolPaths />
    </svg>
  );
}}

/** Logo horizontal. Les mains, le culot et le nom prennent la couleur du texte (currentColor). */
export function Logo({{ title = "Lyrtech", ...props }}: Props) {{
  return (
    <svg viewBox="0 0 {W:.1f} 146" role="img" aria-label={{title}} {{...props}}>
      <SymbolPaths />
      <path d={{WORDMARK}} fill="currentColor" />
    </svg>
  );
}}
'''
os.makedirs(f"{site}/src/components/brand", exist_ok=True)
open(f"{site}/src/components/brand/Logo.tsx", "w").write(tsx)

# ---- Icons ----
icon = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="116" fill="{G}"/>'
        f'<g transform="translate(106 73) scale(2.5)">{symbol_svg("#FFFFFF")}</g></svg>')
open(f"{site}/src/app/icon.svg", "w").write(icon)
square = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="{G}"/>'
          f'<g transform="translate(106 73) scale(2.5)">{symbol_svg("#FFFFFF")}</g></svg>')
cairosvg.svg2png(bytestring=square.encode(), write_to=f"{site}/src/app/apple-icon.png", output_width=180, output_height=180)
cairosvg.svg2png(bytestring=icon.encode(), write_to="/tmp/icon256.png", output_width=256, output_height=256)
Image.open("/tmp/icon256.png").save(f"{site}/src/app/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
for size in (192, 512):
    cairosvg.svg2png(bytestring=square.encode(), write_to=f"{site}/public/icon-{size}.png", output_width=size, output_height=size)

# ---- Open Graph image 1200x630 ----
sc = 2.1
lw = W * sc; lh = 146 * sc
ox = (1200 - lw) / 2; oy = 170
tag, txe = text_path("Électricité, réseaux, audiovisuel, solaire et domotique", 30, 0.0, 0, 0)
tag2, txe2 = text_path("Casablanca · Dar Bouazza", 26, 0.02, 0, 0)
og = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#072E23"/>'
      f'<g transform="translate({ox:.1f} {oy}) scale({sc})" fill="#FFFFFF" color="#FFFFFF">{symbol_svg("#FFFFFF")}<path d="{word}" fill="#FFFFFF"/></g>'
      f'<g transform="translate({(1200 - txe) / 2:.1f} {oy + lh + 70})"><path d="{tag}" fill="#DCE7E1"/></g>'
      f'<g transform="translate({(1200 - txe2) / 2:.1f} {oy + lh + 118})"><path d="{tag2}" fill="#B5D334"/></g></svg>')
cairosvg.svg2png(bytestring=og.encode(), write_to=f"{site}/src/app/opengraph-image.png", output_width=1200, output_height=630)
open(f"{site}/src/app/opengraph-image.alt.txt", "w").write("Logo Lyrtech : électricité, réseaux, audiovisuel, solaire et domotique à Casablanca")

print("wordmark width", round(W, 1))
