import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

/*
 * Scène unique du site : une ampoule à filament suspendue à son câble, et les quatre métiers qui gravitent autour.
 * Unités : centimètres. L'ampoule (format A60) est modélisée à l'échelle : globe de 6 cm, culot E27.
 * La scène lit dans la page les éléments [data-stage] pour savoir où se placer et quoi mettre en avant.
 */

export interface StageOptions {
  icons: string[][];
  slugs: string[];
  reduced: boolean;
  /** Liens posés sur les plaques : la scène les déplace à chaque image */
  anchors: HTMLElement[];
  /** Plaque survolée (-1 : aucune), tenue à jour par les liens */
  ui: { hover: number };
  onReady: () => void;
}

interface Pose {
  fx: number;
  fy: number;
  scale: number;
  power: number;
  focus: number;
  tiles: number;
}

const FOV = 28;
const DIST = 36;
const HALF_H = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * DIST;
const CABLE = 46;
const GLOBE_Y = -4.6;
const FRONT = -0.62;
const WARM = new THREE.Color(1, 0.6, 0.24);

const lerp = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;
const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, 1 - Math.exp(-k * dt));

/** Profil du verre : col, épaule, globe (révolution autour de l'axe vertical, culot en haut) */
function glassProfile() {
  const pts: THREE.Vector2[] = [new THREE.Vector2(1.32, 0), new THREE.Vector2(1.32, -0.5), new THREE.Vector2(1.42, -1.1), new THREE.Vector2(1.78, -1.8), new THREE.Vector2(2.3, -2.5)];
  for (let a = 24; a >= -90; a -= 6) {
    const r = THREE.MathUtils.degToRad(a);
    pts.push(new THREE.Vector2(Math.max(0.001, 3 * Math.cos(r)), GLOBE_Y + 3 * Math.sin(r)));
  }
  return new THREE.SplineCurve(pts).getPoints(90);
}

/** Culot E27 : filets, isolant, puis douille en bakélite et serre-câble */
function capProfile() {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 60; i++) {
    const y = (i / 60) * 2.3;
    pts.push(new THREE.Vector2(1.3 + 0.07 * Math.sin((y / 2.3) * Math.PI * 2 * 4.5), y));
  }
  return pts;
}

class Helix extends THREE.Curve<THREE.Vector3> {
  constructor(
    private width: number,
    private turns: number,
    private radius: number,
    private sag: number,
  ) {
    super();
  }
  getPoint(t: number, target = new THREE.Vector3()) {
    const x = (t - 0.5) * this.width;
    const a = t * this.turns * Math.PI * 2;
    const bow = this.sag * (1 - Math.pow((t - 0.5) * 2, 2));
    return target.set(x, Math.cos(a) * this.radius - bow, Math.sin(a) * this.radius);
  }
}

function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function iconTexture(paths: string[]) {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.scale(size / 48, size / 48);
  g.strokeStyle = "#fff";
  g.lineWidth = 2.1;
  g.lineCap = "round";
  g.lineJoin = "round";
  for (const d of paths) g.stroke(new Path2D(d));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, "rgba(255,190,110,0.55)");
  grad.addColorStop(0.16, "rgba(255,160,70,0.2)");
  grad.addColorStop(0.5, "rgba(255,140,50,0.05)");
  grad.addColorStop(1, "rgba(255,130,40,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Où placer l'ampoule selon la fenêtre de la page (élément [data-stage]) et la largeur de l'écran */
function poseFor(el: HTMLElement | null, p: number, slugs: string[], narrow: boolean): Pose {
  const key = el?.dataset.stage ?? "ambient";
  if (key === "hero") {
    const step = p < 0.55 ? 0 : clamp(Math.round(p), 1, 4);
    const out = clamp((p - 4.45) / 0.55, 0, 1);
    if (narrow) return { fx: 0.5, fy: 0.235 - out * 0.02, scale: 0.6, power: 1, focus: step - 1, tiles: step ? 1 : 0.7 };
    return { fx: step ? 0.72 : 0.7, fy: 0.5 - out * 0.06, scale: step ? 0.86 : 1, power: 1, focus: step - 1, tiles: step ? 1 : 0.7 };
  }
  if (narrow) {
    // Mobile : l'ampoule occupe le haut de l'écran, le contenu défile en cartes dans la moitié basse
    const base: Pose = { fx: 0.5, fy: 0.25, scale: 0.58, power: 1, focus: -1, tiles: 0.7 };
    if (key.startsWith("metier:")) return { ...base, focus: slugs.indexOf(key.slice(7)), tiles: 1 };
    if (key === "contact") return { ...base, power: 1.3 };
    if (key === "left" || key === "right") {
      // La carte métier actuellement en place désigne la plaque à mettre devant
      let focus = el?.dataset.focus ? slugs.indexOf(el.dataset.focus) : -1;
      if (el && focus < 0) {
        const limit = window.innerHeight * 0.62;
        for (const card of el.querySelectorAll<HTMLElement>("[data-tile]")) {
          if (card.getBoundingClientRect().top <= limit) focus = slugs.indexOf(card.dataset.tile ?? "");
        }
      }
      return { ...base, focus, tiles: Number(el?.dataset.tiles ?? 0) ? 1 : 0.7 };
    }
    return base;
  }
  if (key.startsWith("metier:")) return { fx: 0.75, fy: 0.5, scale: 0.8, power: 1, focus: slugs.indexOf(key.slice(7)), tiles: 1 };
  if (key === "contact") return { fx: 0.77, fy: 0.46, scale: 0.8, power: 1.3, focus: -1, tiles: 0.7 };
  if (key === "left" || key === "right") {
    const hovered = slugs.indexOf(document.documentElement.dataset.stageFocus ?? "");
    const focus = el?.dataset.focus ? slugs.indexOf(el.dataset.focus) : hovered;
    return { fx: key === "left" ? 0.25 : 0.8, fy: 0.5, scale: 0.74, power: Number(el?.dataset.power ?? 1), focus, tiles: Number(el?.dataset.tiles ?? 0) };
  }
  if (key === "page") return { fx: 0.8, fy: 0.42, scale: 0.66, power: 0.9, focus: -1, tiles: 0.6 };
  return { fx: 0.88, fy: 0.2, scale: 0.42, power: 0.7, focus: -1, tiles: 0 };
}

export function createStage(canvas: HTMLCanvasElement, opts: StageOptions) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", alpha: false });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  const bg = new THREE.Color("#06110d");
  renderer.setClearColor(bg, 1);

  const scene = new THREE.Scene();
  scene.background = bg;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.32;

  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 200);
  camera.position.set(0, 0, DIST);

  // Mur du fond : il reçoit la lumière de l'ampoule et donne la profondeur
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(400, 240), new THREE.MeshStandardMaterial({ color: "#0c1c16", roughness: 0.94, metalness: 0 }));
  wall.position.z = -13;
  scene.add(wall);

  scene.add(new THREE.HemisphereLight("#8fb4a6", "#050a08", 0.18));
  const key = new THREE.DirectionalLight("#cfe3da", 0.5);
  key.position.set(-14, 18, 22);
  scene.add(key);

  const rig = new THREE.Group();
  scene.add(rig);

  // ---- Suspension : le pivot est très au-dessus du cadre, l'ampoule pend au bout du câble
  const pendant = new THREE.Group();
  pendant.position.y = CABLE - GLOBE_Y;
  rig.add(pendant);
  const body = new THREE.Group();
  body.position.y = -CABLE;
  pendant.add(body);

  const glassMat = new THREE.MeshPhysicalMaterial({ color: "#ffffff", transmission: 1, thickness: 0.22, ior: 1.5, roughness: 0.03, metalness: 0, specularIntensity: 1, envMapIntensity: 2.2, clearcoat: 1, clearcoatRoughness: 0.02 });
  const glass = new THREE.Mesh(new THREE.LatheGeometry(glassProfile(), 96), glassMat);
  glass.renderOrder = 2;
  body.add(glass);

  // Pied de verre, hampes et filament
  const innerGlass = new THREE.MeshPhysicalMaterial({ color: "#eef6f2", transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0, envMapIntensity: 1.6, depthWrite: false });
  const stem = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.95, -0.3), new THREE.Vector2(0.8, -1.2), new THREE.Vector2(0.42, -2.3), new THREE.Vector2(0.3, -3.1), new THREE.Vector2(0.38, -3.35), new THREE.Vector2(0.001, -3.5)], 32), innerGlass);
  body.add(stem);

  const wireMat = new THREE.MeshStandardMaterial({ color: "#7a756c", roughness: 0.4, metalness: 1 });
  const filamentY = GLOBE_Y - 0.15;
  for (const side of [-1, 1]) {
    const path = new THREE.CatmullRomCurve3([new THREE.Vector3(side * 0.16, -3.3, 0), new THREE.Vector3(side * 0.55, -3.9, 0), new THREE.Vector3(side * 1.02, filamentY + 0.1, 0), new THREE.Vector3(side * 1.05, filamentY, 0)]);
    body.add(new THREE.Mesh(new THREE.TubeGeometry(path, 24, 0.028, 8), wireMat));
  }
  for (const x of [-0.36, 0.36]) {
    const path = new THREE.CatmullRomCurve3([new THREE.Vector3(x * 0.4, -3.45, 0), new THREE.Vector3(x, filamentY - 0.28, 0.02)]);
    body.add(new THREE.Mesh(new THREE.TubeGeometry(path, 8, 0.016, 6), wireMat));
  }

  const filamentMat = new THREE.MeshStandardMaterial({ color: "#2a2622", roughness: 0.5, metalness: 0.9, emissive: WARM.clone(), emissiveIntensity: 0 });
  const filament = new THREE.Mesh(new THREE.TubeGeometry(new Helix(2.1, 46, 0.085, 0.3), 900, 0.02, 6), filamentMat);
  filament.position.y = filamentY;
  body.add(filament);

  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  glow.position.set(0, filamentY, 0);
  glow.scale.setScalar(15);
  glow.renderOrder = 3;
  body.add(glow);

  const bulbLight = new THREE.PointLight(WARM, 0, 90, 2);
  bulbLight.position.set(0, filamentY, 0);
  body.add(bulbLight);

  // Culot, douille et câble
  const brass = new THREE.MeshStandardMaterial({ color: "#b89a5e", roughness: 0.28, metalness: 1, envMapIntensity: 2.4 });
  const bakelite = new THREE.MeshPhysicalMaterial({ color: "#0b0c0b", roughness: 0.32, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 1.8 });
  const cap = new THREE.Mesh(new THREE.LatheGeometry(capProfile(), 64), brass);
  cap.position.y = -0.05;
  body.add(cap);
  const socketPts = [new THREE.Vector2(1.62, 0.55), new THREE.Vector2(1.7, 0.62), new THREE.Vector2(1.7, 1.0), new THREE.Vector2(1.58, 1.06), new THREE.Vector2(1.58, 1.3), new THREE.Vector2(1.7, 1.36), new THREE.Vector2(1.7, 3.5), new THREE.Vector2(1.6, 3.9), new THREE.Vector2(1.2, 4.35), new THREE.Vector2(0.62, 4.6), new THREE.Vector2(0.62, 5.5), new THREE.Vector2(0.5, 5.62), new THREE.Vector2(0.001, 5.62)];
  body.add(new THREE.Mesh(new THREE.LatheGeometry(socketPts, 64), bakelite));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.71, 0.05, 12, 64), brass);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 3.5;
  body.add(ring);
  const cableMat = new THREE.MeshStandardMaterial({ color: "#101311", roughness: 0.72, metalness: 0 });
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, CABLE, 20), cableMat);
  cable.position.y = 5.5 + CABLE / 2;
  body.add(cable);

  // ---- Les quatre métiers : plaques de verre sombre, pictogramme lumineux
  const tileGroup = new THREE.Group();
  rig.add(tileGroup);
  const slabGeo = new THREE.ExtrudeGeometry(roundedRect(2.5, 2.5, 0.42), { depth: 0.16, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 4, curveSegments: 10 });
  slabGeo.translate(0, 0, -0.08);
  const frameGeo = new THREE.ExtrudeGeometry(
    (() => {
      const outer = roundedRect(2.72, 2.72, 0.5);
      outer.holes.push(roundedRect(2.62, 2.62, 0.46));
      return outer;
    })(),
    { depth: 0.1, bevelEnabled: false, curveSegments: 10 },
  );
  frameGeo.translate(0, 0, -0.05);
  const iconGeo = new THREE.PlaneGeometry(1.5, 1.5);
  const tiles = opts.icons.map((paths, i) => {
    const g = new THREE.Group();
    const slab = new THREE.Mesh(slabGeo, new THREE.MeshPhysicalMaterial({ color: "#0b1813", roughness: 0.16, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 2 }));
    const frame = new THREE.Mesh(frameGeo, brass);
    const iconMat = new THREE.MeshBasicMaterial({ map: iconTexture(paths), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const icon = new THREE.Mesh(iconGeo, iconMat);
    icon.position.z = 0.16;
    g.add(slab, frame, icon);
    tileGroup.add(g);
    return { g, iconMat, y: [1.5, -2.4, 2.7, -1.2][i % 4], lift: 0, vis: 0 };
  });

  // ---- Rendu
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.5, 0.55, 1);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let width = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    width = w;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  // ---- État animé
  const cur: Pose = { fx: 0.7, fy: 0.5, scale: 1, power: 0, focus: -1, tiles: 0 };
  let orbit = 0;
  let orbitTarget = 0;
  const swing = { x: 0, z: 0, vx: 0, vz: 0 };
  let lastScroll = window.scrollY;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const born = performance.now();
  let last = born;
  let frames = 0;
  let slow = 0;
  let acc = 0;
  let count = 0;
  let raf = 0;
  let ready = false;
  let placed = false;
  let disposed = false;

  const onPointer = (e: PointerEvent) => {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", onPointer, { passive: true });

  /** Quelle fenêtre de la page laisse voir la scène, et avec quelle progression */
  function readPage(): { el: HTMLElement | null; p: number; covered: boolean; offTop: number } {
    const els = document.querySelectorAll<HTMLElement>("[data-stage]");
    let best: HTMLElement | null = null;
    let bestH = 0;
    let covered = false;
    let offTop = Infinity;
    const vh = window.innerHeight;
    for (const el of els) {
      const r = el.getBoundingClientRect();
      const visible = Math.min(r.bottom, vh) - Math.max(r.top, 0);
      if (el.dataset.stage === "off") {
        if (visible > vh * 0.92) covered = true;
        if (visible > 0) offTop = Math.min(offTop, Math.max(r.top, 0));
        continue;
      }
      if (visible > bestH) {
        bestH = visible;
        best = el;
      }
    }
    if (!best || bestH < vh * 0.12) return { el: null, p: 0, covered, offTop };
    const r = best.getBoundingClientRect();
    const total = r.height - vh;
    const p = total > 0 ? clamp(-r.top / total, 0, 1) * Number(best.dataset.steps ?? 0) : 0;
    return { el: best, p, covered, offTop };
  }

  const tmp = new THREE.Vector3();

  function frame(now: number) {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (document.hidden || !width) return;

    const page = readPage();
    const scrollY = window.scrollY;
    const dScroll = scrollY - lastScroll;
    lastScroll = scrollY;
    if (page.covered && ready) {
      for (const link of opts.anchors) link.style.visibility = "hidden";
      return; // la scène est recouverte : rien à calculer
    }

    const narrow = camera.aspect < 0.9;
    const goal = poseFor(page.el, page.p, opts.slugs, narrow);
    if (!placed) {
      // Première image : l'ampoule est déjà à sa place, seule la lumière s'installe
      placed = true;
      cur.fx = goal.fx;
      cur.fy = goal.fy;
      cur.scale = goal.scale;
    }
    const k = opts.reduced ? 40 : 3.2;
    cur.fx = damp(cur.fx, goal.fx, k, dt);
    cur.fy = damp(cur.fy, goal.fy, k, dt);
    cur.scale = damp(cur.scale, goal.scale, k, dt);
    cur.tiles = damp(cur.tiles, goal.tiles, k, dt);
    cur.focus = goal.focus;

    // Mise sous tension : l'ampoule s'allume peu après le chargement, avec deux hésitations
    const age = (now - born) / 1000;
    let on = age < 0.45 ? 0 : 1;
    if (!opts.reduced && ((age > 0.62 && age < 0.7) || (age > 0.86 && age < 0.9))) on = 0.15;
    cur.power = damp(cur.power, goal.power * on, on < 1 ? 30 : 5, dt);
    const breathe = opts.reduced ? 1 : 1 + Math.sin(now / 1700) * 0.025;
    const power = cur.power * breathe;

    // Position à l'écran
    const halfW = HALF_H * camera.aspect;
    pointer.x = damp(pointer.x, pointer.tx, 4, dt);
    pointer.y = damp(pointer.y, pointer.ty, 4, dt);
    const par = opts.reduced || narrow ? 0 : 1;
    rig.position.set((cur.fx - 0.5) * 2 * halfW, (0.5 - cur.fy) * 2 * HALF_H, 0);
    rig.scale.setScalar(cur.scale);
    camera.position.set(pointer.x * 1.2 * par, -pointer.y * 0.7 * par, DIST);
    camera.lookAt(pointer.x * 0.3 * par, -pointer.y * 0.2 * par, 0);

    // Balancement : le défilement et le pointeur donnent de l'élan, le câble ramène à la verticale
    if (!opts.reduced) {
      swing.vz += clamp(dScroll, -80, 80) * 0.00035 + (pointer.tx - pointer.x) * 0.02 * dt * 60;
      swing.vz += (-swing.z * 14 - swing.vz * 1.6) * dt;
      swing.vx += (-swing.x * 14 - swing.vx * 1.6) * dt + (pointer.ty - pointer.y) * 0.006;
      swing.z = clamp(swing.z + swing.vz * dt, -0.09, 0.09);
      swing.x = clamp(swing.x + swing.vx * dt, -0.05, 0.05);
      pendant.rotation.set(swing.x, 0, swing.z + Math.sin(now / 2300) * 0.004);
    }

    // Lumière
    filamentMat.emissiveIntensity = power * 9;
    bulbLight.intensity = power * 70;
    (glow.material as THREE.SpriteMaterial).opacity = Math.min(1, power * 0.3);
    glow.scale.setScalar(8.5 + power * 1.5);

    // Les métiers gravitent ; celui de la section vient devant
    if (cur.focus >= 0) {
      const want = FRONT - cur.focus * (Math.PI / 2);
      orbitTarget = want + Math.round((orbit - want) / (Math.PI * 2)) * Math.PI * 2;
      orbit = damp(orbit, orbitTarget, 3, dt);
    } else if (!opts.reduced && opts.ui.hover < 0) {
      orbit += dt * 0.16;
    }
    const pxPerUnit = canvas.clientHeight / (2 * HALF_H);
    tiles.forEach((t, i) => {
      const active = cur.focus === i ? 1 : opts.ui.hover === i ? 0.55 : 0;
      t.lift = damp(t.lift, active, 5, dt);
      t.vis = damp(t.vis, cur.tiles, 4, dt);
      const a = orbit + i * (Math.PI / 2);
      const radius = (narrow ? 4.9 : 6.3) + t.lift * 0.9;
      const depth = Math.cos(a);
      t.g.position.set(Math.sin(a) * radius, lerp(t.y, -0.4, t.lift) + (opts.reduced ? 0 : Math.sin(now / 1900 + i * 1.7) * 0.14), depth * radius * 0.62);
      t.g.quaternion.copy(camera.quaternion);
      t.g.rotateY(Math.sin(a) * -0.28);
      const s = t.vis * (0.72 + depth * 0.1 + t.lift * 0.5);
      t.g.scale.setScalar(Math.max(0.0001, s));
      t.g.visible = t.vis > 0.02;
      const glowLevel = (0.34 + depth * 0.14 + t.lift * 1.9) * Math.min(1, power + 0.25);
      t.iconMat.color.setRGB(glowLevel, glowLevel * 0.78, glowLevel * 0.5);

      // Le lien cliquable suit la plaque à l'écran
      const link = opts.anchors[i];
      if (link) {
        let shown = t.vis > 0.5;
        if (shown) {
          t.g.getWorldPosition(tmp).project(camera);
          const size = 2.8 * s * cur.scale * pxPerUnit;
          shown = ((1 - tmp.y) / 2) * canvas.clientHeight + size / 2 < page.offTop;
          link.style.transform = `translate(${((tmp.x + 1) / 2) * width - size / 2}px, ${((1 - tmp.y) / 2) * canvas.clientHeight - size / 2}px)`;
          link.style.width = link.style.height = `${size}px`;
          link.style.zIndex = String(Math.round(depth * 10) + 20);
        }
        link.style.visibility = shown ? "visible" : "hidden";
      }
    });

    composer.render(dt);
    frames++;
    if (!ready && frames >= 2) {
      ready = true;
      opts.onReady();
    }

    // Si la cadence chute, la résolution baisse d'un cran
    if (frames > 30) {
      acc += dt;
      count++;
      if (count >= 50) {
        if (acc / count > 0.03 && dpr > 0.8) {
          slow++;
          dpr = slow >= 2 ? Math.max(0.8, dpr - 0.25) : dpr;
          if (slow >= 2) {
            slow = 0;
            bloom.enabled = dpr > 0.8;
            resize();
          }
        } else slow = 0;
        acc = 0;
        count = 0;
      }
    }
  }
  raf = requestAnimationFrame(frame);

  return {
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
      });
      pmrem.dispose();
      target.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };
}
