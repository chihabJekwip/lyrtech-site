"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { CableDir } from "@/content/stops";

/*
 * Le câble suit un tracé orthogonal, comme une vraie installation : il descend dans une gouttière,
 * traverse la page dans les espaces entre les blocs, puis redescend de l'autre côté. Les points
 * d'ancrage sont lus dans le document, dans l'ordre :
 *   [data-cable="in"]  entrée d'un appareil (data-dir : sens de parcours en entrant)
 *   [data-cable="out"] sortie d'un appareil
 *   [data-cable="via"] rangée où le câble traverse la page à l'horizontale
 * Chaque appareil ([data-cable-stop]) passe sous tension quand le câble l'atteint.
 */

interface Pt {
  x: number;
  y: number;
}

interface Anchor extends Pt {
  kind: "in" | "out" | "via";
  dir: CableDir;
  stop: HTMLElement | null;
}

interface Run {
  /** Tronçon dessiné entre deux appareils */
  paths: SVGPathElement[];
  length: number;
  /** Défilement (en px dans le rail) où le tronçon commence et finit de se dessiner */
  y0: number;
  y1: number;
  /** Longueur « effective » cumulée (les horizontales comptent moins) → longueur réelle */
  eff: Float32Array;
  len: Float32Array;
  stop: HTMLElement | null;
}

const LEAD = 48;
const RADIUS = 26;
/** Une horizontale se dessine plus vite qu'une verticale, pour rester calée sur la lecture */
const H_WEIGHT = 0.35;
/** Position de la « pointe » du câble dans la fenêtre */
const TIP = 0.64;
const SVG_NS = "http://www.w3.org/2000/svg";

const step: Record<CableDir, Pt> = { down: { x: 0, y: 1 }, up: { x: 0, y: -1 }, right: { x: 1, y: 0 }, left: { x: -1, y: 0 } };
const horizontal = (d: CableDir) => d === "left" || d === "right";

function push(points: Pt[], p: Pt) {
  const last = points[points.length - 1];
  if (last && Math.abs(last.x - p.x) < 0.5 && Math.abs(last.y - p.y) < 0.5) return;
  const prev = points[points.length - 2];
  // Fusionner les points alignés
  if (prev && last) {
    const sameX = Math.abs(prev.x - last.x) < 0.5 && Math.abs(last.x - p.x) < 0.5;
    const sameY = Math.abs(prev.y - last.y) < 0.5 && Math.abs(last.y - p.y) < 0.5;
    if (sameX || sameY) {
      points[points.length - 1] = p;
      return;
    }
  }
  points.push(p);
}

function route(anchors: Anchor[]) {
  const runs: { points: Pt[]; stop: HTMLElement | null }[] = [];
  let points: Pt[] | null = null;
  for (let i = 0; i < anchors.length; i++) {
    const a = anchors[i];
    if (a.kind === "out") {
      points = [{ x: a.x, y: a.y }];
      continue;
    }
    // Premier appareil : le câble arrive du haut du rail, à son aplomb
    if (!points) {
      if (a.kind !== "in") continue;
      points = [{ x: horizontal(a.dir) ? a.x - step[a.dir].x * LEAD : a.x, y: 0 }];
    }
    const cur = points[points.length - 1];
    if (a.kind === "via") {
      const next = anchors[i + 1];
      if (!next || next.kind !== "in") continue;
      const tx = horizontal(next.dir) ? next.x - step[next.dir].x * LEAD : next.x;
      push(points, { x: cur.x, y: a.y });
      push(points, { x: tx, y: a.y });
      continue;
    }
    if (horizontal(a.dir)) {
      const lx = a.x - step[a.dir].x * LEAD;
      if (Math.abs(cur.x - lx) > 0.5) push(points, { x: cur.x, y: a.y });
      else push(points, { x: lx, y: a.y });
    } else if (Math.abs(cur.x - a.x) > 0.5) {
      const ym = (cur.y + a.y) / 2;
      push(points, { x: cur.x, y: ym });
      push(points, { x: a.x, y: ym });
    }
    push(points, { x: a.x, y: a.y });
    if (points.length > 1) runs.push({ points, stop: a.stop });
    points = null;
  }
  return runs;
}

/** Polyligne aux coudes arrondis (arcs de cercle) */
function pathData(points: Pt[]) {
  let d = `M${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const p0 = points[i - 1];
    const p = points[i];
    const p1 = points[i + 1];
    const d0 = Math.hypot(p.x - p0.x, p.y - p0.y);
    const d1 = Math.hypot(p1.x - p.x, p1.y - p.y);
    const r = Math.min(RADIUS, d0 / 2, d1 / 2);
    const u0 = { x: (p.x - p0.x) / d0, y: (p.y - p0.y) / d0 };
    const u1 = { x: (p1.x - p.x) / d1, y: (p1.y - p.y) / d1 };
    const a = { x: p.x - u0.x * r, y: p.y - u0.y * r };
    const b = { x: p.x + u1.x * r, y: p.y + u1.y * r };
    const sweep = u0.x * u1.y - u0.y * u1.x > 0 ? 1 : 0;
    d += ` L${a.x.toFixed(1)} ${a.y.toFixed(1)} A${r.toFixed(1)} ${r.toFixed(1)} 0 0 ${sweep} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  }
  const last = points[points.length - 1];
  return `${d} L${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
}

function svgPath(d: string, attrs: Record<string, string>) {
  const el = document.createElementNS(SVG_NS, "path");
  el.setAttribute("d", d);
  el.setAttribute("fill", "none");
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

export function CableRail({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const svg = svgRef.current;
    if (!root || !svg) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const wide = window.matchMedia("(min-width: 1024px)");
    let runs: Run[] = [];
    let raf = 0;

    const setLive = (el: HTMLElement | null, live: boolean) => {
      if (el && el.dataset.live !== String(live)) el.dataset.live = String(live);
    };

    const measure = () => {
      runs = [];
      svg.replaceChildren();
      if (!wide.matches) return;
      const box = root.getBoundingClientRect();
      svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
      const anchors: Anchor[] = [];
      root.querySelectorAll<HTMLElement>("[data-cable]").forEach((el) => {
        if (el.getClientRects().length === 0) return;
        const r = el.getBoundingClientRect();
        anchors.push({
          kind: el.dataset.cable as Anchor["kind"],
          dir: (el.dataset.dir as CableDir) ?? "down",
          x: Math.round(r.left + r.width / 2 - box.left),
          y: Math.round(r.top + r.height / 2 - box.top),
          stop: el.closest<HTMLElement>("[data-cable-stop]"),
        });
      });

      for (const { points, stop } of route(anchors)) {
        const d = pathData(points);
        const shadow = svgPath(d, { class: "cable-shadow", "stroke-width": "11", "stroke-linecap": "round", transform: "translate(1.5 3)" });
        const edge = svgPath(d, { class: "cable-edge", "stroke-width": "9", "stroke-linecap": "round" });
        const sheath = svgPath(d, { class: "cable-sheath", "stroke-width": "6.5", "stroke-linecap": "round" });
        const core = svgPath(d, { class: "cable-core", "stroke-width": "1.6", "stroke-linecap": "round" });
        svg.append(shadow, edge, sheath, core);
        const length = edge.getTotalLength();
        const drawn = [shadow, edge, sheath, core];
        for (const p of drawn) p.style.strokeDasharray = `${length + 1} ${length + 1}`;

        // Longueur effective le long du tracé
        const n = Math.max(2, Math.ceil(length / 6));
        const eff = new Float32Array(n + 1);
        const len = new Float32Array(n + 1);
        let prev = edge.getPointAtLength(0);
        let e = 0;
        for (let i = 1; i <= n; i++) {
          const l = (length * i) / n;
          const p = edge.getPointAtLength(l);
          const dx = Math.abs(p.x - prev.x);
          const dy = Math.abs(p.y - prev.y);
          e += dy + dx * H_WEIGHT;
          eff[i] = e;
          len[i] = l;
          prev = p;
        }
        runs.push({ paths: drawn, length, y0: points[0].y, y1: points[points.length - 1].y, eff, len, stop });
      }
      update();
    };

    const update = () => {
      raf = 0;
      const box = root.getBoundingClientRect();
      const tip = window.innerHeight * TIP - box.top;
      if (!wide.matches) {
        // Sans tracé : chaque appareil visible s'allume en entrant dans la fenêtre
        root.querySelectorAll<HTMLElement>("[data-cable-stop]").forEach((el) => {
          const r = el.getBoundingClientRect();
          setLive(el, reduce.matches || (r.height > 0 && r.top < window.innerHeight * 0.72));
        });
        return;
      }
      for (const run of runs) {
        const total = run.eff[run.eff.length - 1];
        const t = reduce.matches ? 1 : Math.min(1, Math.max(0, (tip - run.y0) / Math.max(1, run.y1 - run.y0)));
        const target = t * total;
        let lo = 0;
        let hi = run.eff.length - 1;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (run.eff[mid] < target) lo = mid + 1;
          else hi = mid;
        }
        let l = run.len[lo];
        if (lo > 0 && run.eff[lo] > run.eff[lo - 1]) {
          const f = (target - run.eff[lo - 1]) / (run.eff[lo] - run.eff[lo - 1]);
          l = run.len[lo - 1] + f * (run.len[lo] - run.len[lo - 1]);
        }
        if (t >= 1) l = run.length;
        const offset = String(run.length + 1 - l);
        for (const p of run.paths) p.style.strokeDashoffset = offset;
        setLive(run.stop, t >= 1);
      }
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    measure();
    const ro = new ResizeObserver(() => measure());
    ro.observe(root);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    wide.addEventListener("change", measure);
    reduce.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      wide.removeEventListener("change", measure);
      reduce.removeEventListener("change", schedule);
    };
  }, []);

  return (
    <div ref={rootRef} className="relative">
      {children}
      <svg ref={svgRef} aria-hidden="true" className="cable pointer-events-none absolute inset-0 z-10 hidden h-full w-full overflow-visible lg:block" />
    </div>
  );
}
