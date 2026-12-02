"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/useMediaQuery";

interface Geometry {
  d: string;
  width: number;
  height: number;
}

/**
 * Câble fil conducteur : il descend le long des sections au fil du scroll,
 * allume chaque point de passage ([data-cable-node]) et finit branché dans la prise ([data-cable-socket]).
 * Dessiné à partir de md ; sur mobile, seule la prise réagit.
 */
export function CableRail({ children }: { children: ReactNode }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const sheathRef = useRef<SVGPathElement>(null);
  const coreRef = useRef<SVGPathElement>(null);
  const [geo, setGeo] = useState<Geometry | null>(null);
  const reduced = useReducedMotion();

  // Tracé : verticale passant par chaque nœud, puis coude jusqu'à la prise
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const desktop = window.matchMedia("(min-width: 768px)");
    let frame = 0;
    const build = () => {
      frame = 0;
      if (!desktop.matches) {
        setGeo(null);
        return;
      }
      const box = wrap.getBoundingClientRect();
      const nodes = Array.from(wrap.querySelectorAll<HTMLElement>("[data-cable-node]"));
      if (!nodes.length) return;
      const first = nodes[0].getBoundingClientRect();
      const x = first.left - box.left + first.width / 2;
      let d = `M ${x} 0`;
      for (const n of nodes) {
        const r = n.getBoundingClientRect();
        d += ` L ${x} ${r.top - box.top + r.height / 2}`;
      }
      const socket = wrap.querySelector<HTMLElement>("[data-cable-socket]");
      if (socket) {
        const r = socket.getBoundingClientRect();
        const sy = r.top - box.top + r.height / 2;
        const sx = r.left - box.left;
        const bend = Math.min(48, Math.max(8, (sx - x) / 2));
        d += ` L ${x} ${sy - bend} Q ${x} ${sy} ${x + bend} ${sy} L ${sx + 2} ${sy}`;
      }
      setGeo((prev) => (prev && prev.d === d && prev.width === box.width && prev.height === box.height ? prev : { d, width: box.width, height: box.height }));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(build);
    };
    build();
    const observer = new ResizeObserver(schedule);
    observer.observe(wrap);
    desktop.addEventListener("change", schedule);
    return () => {
      observer.disconnect();
      desktop.removeEventListener("change", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // Dessin au scroll
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const core = coreRef.current;
    const sheath = sheathRef.current;
    const nodes = Array.from(wrap.querySelectorAll<HTMLElement>("[data-cable-node]"));
    const socket = wrap.querySelector<HTMLElement>("[data-cable-socket]");

    const box0 = wrap.getBoundingClientRect();
    const yOf = (el: Element) => {
      const r = el.getBoundingClientRect();
      return r.top - box0.top + r.height / 2;
    };
    const nodeY = nodes.map(yOf);
    const socketY = socket ? yOf(socket) : Infinity;

    // Table longueur → hauteur « effective » : la partie horizontale finale se dessine en continuant à défiler
    let length = 0;
    const lut: { l: number; y: number }[] = [];
    if (geo && core) {
      length = core.getTotalLength();
      const steps = 300;
      let prev = core.getPointAtLength(0);
      let yEff = prev.y;
      lut.push({ l: 0, y: yEff });
      for (let i = 1; i <= steps; i++) {
        const l = (length * i) / steps;
        const pt = core.getPointAtLength(l);
        yEff += Math.max(Math.max(0, pt.y - prev.y), (length / steps) * 0.45);
        lut.push({ l, y: yEff });
        prev = pt;
      }
      for (const p of [core, sheath]) {
        if (!p) continue;
        p.style.strokeDasharray = `${length} ${length}`;
      }
    }

    const lengthAt = (y: number) => {
      if (!lut.length) return 0;
      if (y <= lut[0].y) return 0;
      if (y >= lut[lut.length - 1].y) return length;
      let lo = 0;
      let hi = lut.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (lut[mid].y < y) lo = mid;
        else hi = mid;
      }
      const a = lut[lo];
      const b = lut[hi];
      return a.l + ((y - a.y) / (b.y - a.y || 1)) * (b.l - a.l);
    };

    let raf = 0;
    const update = () => {
      raf = 0;
      const box = wrap.getBoundingClientRect();
      const tip = reduced ? Infinity : window.innerHeight * 0.62 - box.top;
      if (geo && core) {
        const l = lengthAt(tip);
        const offset = String(length - l);
        core.style.strokeDashoffset = offset;
        if (sheath) sheath.style.strokeDashoffset = offset;
        if (socket) socket.dataset.live = String(l >= length - 1);
      } else if (socket) {
        socket.dataset.live = String(tip >= socketY);
      }
      nodes.forEach((n, i) => {
        const live = String(tip >= nodeY[i]);
        if (n.dataset.live !== live) n.dataset.live = live;
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [geo, reduced]);

  return (
    <div ref={wrapRef} className="relative">
      {children}
      {geo ? (
        <svg
          className="pointer-events-none absolute inset-0 z-10 hidden md:block"
          width={geo.width}
          height={geo.height}
          viewBox={`0 0 ${geo.width} ${geo.height}`}
          aria-hidden="true"
          focusable="false"
        >
          <path d={geo.d} fill="none" stroke="#0B4F3A" strokeOpacity="0.18" strokeWidth="2" strokeDasharray="2 8" strokeLinecap="round" />
          <path
            ref={sheathRef}
            d={geo.d}
            fill="none"
            stroke="#0B4F3A"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ strokeDasharray: "0 100000" }}
          />
          <path
            ref={coreRef}
            d={geo.d}
            fill="none"
            stroke="#B5D334"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ strokeDasharray: "0 100000" }}
          />
        </svg>
      ) : null}
    </div>
  );
}
