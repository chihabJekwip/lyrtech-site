import type { JSX } from "react";
import type { ConnectorKind } from "@/content/site";

const INK = "#0B4F3A";

/** Câble gainé : trait sombre en dessous, couleur du métier au-dessus */
function Cable({ d }: { d: string }) {
  return (
    <>
      <path d={d} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <path d={d} fill="none" stroke="var(--trade)" strokeWidth={5.5} strokeLinecap="round" />
    </>
  );
}

function Power() {
  return (
    <>
      <g className="plug">
        <Cable d="M100 -70 V18" />
        <rect x="90" y="13" width="20" height="13" rx="3" fill="#fff" stroke={INK} strokeWidth="2" />
        <rect x="70" y="24" width="60" height="36" rx="13" fill="#fff" stroke={INK} strokeWidth="2.2" />
        <path d="M82 35h36M82 42h36M82 49h36" stroke={INK} strokeOpacity=".28" strokeWidth="1.6" strokeLinecap="round" />
        <rect x="83" y="58" width="7" height="20" rx="3.5" fill="#B8C4BE" stroke={INK} strokeWidth="1.6" />
        <rect x="110" y="58" width="7" height="20" rx="3.5" fill="#B8C4BE" stroke={INK} strokeWidth="1.6" />
      </g>
      <rect x="46" y="73" width="108" height="40" rx="9" fill="#E1E8E2" stroke={INK} strokeWidth="2.2" />
      <path d="M78 73v6M95 73v6" stroke={INK} strokeOpacity=".35" strokeWidth="1.4" />
      <circle className="plug-led" cx="138" cy="96" r="4.5" />
    </>
  );
}

function Rj45() {
  return (
    <>
      <g className="plug">
        <Cable d="M100 -70 V16" />
        <path d="M88 10h24l-3 16H91L88 10Z" fill="#fff" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <rect x="80" y="25" width="40" height="52" rx="3" fill="#F4F8F5" stroke={INK} strokeWidth="2.2" />
        <path d="M80 36h-6v14h6" fill="none" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <path d="M85 64v8M89.5 64v8M94 64v8M98.5 64v8M103 64v8M107.5 64v8M112 64v8M116 64v8" stroke="#C79A2E" strokeWidth="1.6" />
      </g>
      <rect x="50" y="71" width="100" height="42" rx="5" fill="#E1E8E2" stroke={INK} strokeWidth="2.2" />
      <circle className="plug-led" cx="136" cy="94" r="4.5" />
      <circle cx="64" cy="94" r="4.5" fill={INK} fillOpacity=".18" />
    </>
  );
}

function Hdmi() {
  return (
    <>
      <g className="plug">
        <Cable d="M100 -70 V18" />
        <rect x="85" y="14" width="30" height="14" rx="3" fill="#fff" stroke={INK} strokeWidth="2" />
        <path d="M71 27h58l-5 33H76l-5-33Z" fill="#fff" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M80 60h40l-4 21H84l-4-21Z" fill="#C8D2CD" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M86 66h28" stroke={INK} strokeOpacity=".35" strokeWidth="1.4" />
      </g>
      <rect x="48" y="76" width="104" height="37" rx="5" fill="#E1E8E2" stroke={INK} strokeWidth="2.2" />
      <circle className="plug-led" cx="138" cy="96" r="4.5" />
    </>
  );
}

function Mc4() {
  return (
    <>
      <g className="plug">
        <Cable d="M100 -70 V14" />
        <rect x="86" y="10" width="28" height="40" rx="6" fill="#1D3A31" stroke={INK} strokeWidth="2" />
        <path d="M90 17h20M90 22h20M90 27h20" stroke="#fff" strokeOpacity=".22" strokeWidth="1.6" strokeLinecap="round" />
        <rect x="82" y="36" width="36" height="11" rx="2.5" fill="#12302A" stroke={INK} strokeWidth="1.6" />
        <rect x="92" y="48" width="16" height="30" rx="3" fill="#C8D2CD" stroke={INK} strokeWidth="1.8" />
      </g>
      <Cable d="M100 104 V190" />
      <rect x="84" y="70" width="32" height="36" rx="6" fill="#1D3A31" stroke={INK} strokeWidth="2" />
      <path d="M84 75l-7 8v12M116 75l7 8v12" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle className="plug-led" cx="100" cy="90" r="4.5" />
    </>
  );
}

const arts: Record<ConnectorKind, () => JSX.Element> = { power: Power, rj45: Rj45, hdmi: Hdmi, mc4: Mc4 };

export function ConnectorArt({ kind, className = "" }: { kind: ConnectorKind; className?: string }) {
  const Art = arts[kind];
  return (
    <svg viewBox="0 0 200 120" className={className} aria-hidden="true" focusable="false" overflow="hidden">
      <Art />
    </svg>
  );
}
