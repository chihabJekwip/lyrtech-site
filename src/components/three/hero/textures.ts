import * as THREE from "three";

/* Textures dessinées au canevas (feuillage, panneaux, grilles), créées une seule fois */

const cache = new Map<string, THREE.Texture>();

function canvasTexture(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, color = true) {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const tex = new THREE.CanvasTexture(c);
  if (color) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  cache.set(key, tex);
  return tex;
}

/** Générateur pseudo-aléatoire déterministe */
function rand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Palme : rachis au centre, folioles de part et d'autre (fond transparent) */
export function frondTexture() {
  return canvasTexture("frond", 512, 160, (g) => {
    const r = rand(11);
    const mid = 80;
    g.clearRect(0, 0, 512, 160);
    for (let i = 0; i < 120; i++) {
      const t = i / 120;
      const x = 10 + t * 494;
      const len = (70 * (1 - t * 0.72) + r() * 10) * (t < 0.06 ? t / 0.06 : 1);
      for (const side of [-1, 1]) {
        const ang = (0.42 + r() * 0.12) * side;
        const ex = x + Math.cos(ang) * len * 0.55;
        const ey = mid + Math.sin(ang) * len;
        const hue = 78 + r() * 22;
        const light = 26 + r() * 14 + t * 6;
        g.fillStyle = `hsl(${hue} ${34 + r() * 14}% ${light}%)`;
        g.beginPath();
        g.moveTo(x - 1.6, mid);
        g.quadraticCurveTo((x + ex) / 2 + side * 2, (mid + ey) / 2, ex, ey);
        g.quadraticCurveTo((x + ex) / 2 - side * 2, (mid + ey) / 2, x + 1.6, mid);
        g.closePath();
        g.fill();
      }
    }
    g.strokeStyle = "hsl(60 22% 46%)";
    g.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      g.lineWidth = 5 - i;
      g.beginPath();
      g.moveTo(0, mid);
      g.lineTo(510, mid);
      g.stroke();
    }
  });
}

/** Écorce de palmier : anneaux irréguliers */
export function barkTexture() {
  return canvasTexture("bark", 128, 512, (g) => {
    const r = rand(5);
    g.fillStyle = "#7d7262";
    g.fillRect(0, 0, 128, 512);
    for (let y = 0; y < 512; y += 9 + r() * 6) {
      g.fillStyle = `rgba(${60 + r() * 30}, ${52 + r() * 24}, ${42 + r() * 18}, 0.85)`;
      g.fillRect(0, y, 128, 2 + r() * 2.5);
      g.fillStyle = `rgba(190, 176, 150, ${0.12 + r() * 0.12})`;
      g.fillRect(0, y + 3, 128, 3);
    }
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${40 + r() * 60}, ${36 + r() * 50}, ${30 + r() * 40}, 0.18)`;
      g.fillRect(r() * 128, r() * 512, 1 + r() * 3, 1);
    }
  });
}

/** Module photovoltaïque monocristallin : cellules noires, bus-bars fins */
export function pvTexture() {
  return canvasTexture("pv", 256, 384, (g) => {
    g.fillStyle = "#c9ced2";
    g.fillRect(0, 0, 256, 384);
    const cols = 6;
    const rows = 10;
    const pad = 6;
    const cw = (256 - pad * 2) / cols;
    const ch = (384 - pad * 2) / rows;
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const x = pad + i * cw + 1;
        const y = pad + j * ch + 1;
        const grad = g.createLinearGradient(x, y, x + cw, y + ch);
        grad.addColorStop(0, "#141b26");
        grad.addColorStop(1, "#0d121a");
        g.fillStyle = grad;
        g.fillRect(x, y, cw - 2, ch - 2);
        g.fillStyle = "rgba(170,180,195,0.28)";
        for (let k = 1; k < 4; k++) g.fillRect(x + ((cw - 2) * k) / 4, y, 0.8, ch - 2);
      }
    }
  });
}

/** Grille d'aération (groupes de climatisation en toiture) */
export function grilleTexture() {
  return canvasTexture("grille", 128, 128, (g) => {
    g.fillStyle = "#b9bcbb";
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#5d6261";
    for (let y = 4; y < 128; y += 8) g.fillRect(6, y, 116, 4);
  });
}

/** Contenu de l'écran de la salle de réunion */
export function screenTexture() {
  return canvasTexture("ecran", 512, 288, (g) => {
    const grad = g.createLinearGradient(0, 0, 512, 288);
    grad.addColorStop(0, "#14352b");
    grad.addColorStop(1, "#0b4f3a");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 288);
    g.fillStyle = "rgba(255,255,255,0.92)";
    g.fillRect(40, 44, 210, 18);
    g.fillStyle = "rgba(255,255,255,0.5)";
    for (let i = 0; i < 4; i++) g.fillRect(40, 92 + i * 26, 170 - i * 22, 9);
    g.fillStyle = "rgba(181,211,52,0.95)";
    [66, 104, 52, 132, 90].forEach((h, i) => g.fillRect(300 + i * 36, 240 - h, 22, h));
    g.fillStyle = "rgba(255,255,255,0.35)";
    g.fillRect(290, 240, 190, 2);
  });
}

/** Lames de parquet / carrelage intérieur clair */
export function floorTexture() {
  return canvasTexture("sol", 256, 256, (g) => {
    const r = rand(3);
    g.fillStyle = "#d9d3c7";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        const v = 200 + r() * 22;
        g.fillStyle = `rgb(${v}, ${v - 6}, ${v - 16})`;
        g.fillRect(i * 64 + 1, j * 64 + 1, 62, 62);
      }
    }
  });
}
