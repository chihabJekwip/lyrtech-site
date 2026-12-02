import { BASE, BRAIN, BULB, HANDS } from "./Logo";

export type LogoPartName = "brain" | "bulb" | "hands";

/** Les trois symboles du logo, dessinés séparément : cerveau (ingénierie), ampoule (métier), mains (service). */
export function LogoPart({ part, className = "" }: { part: LogoPartName; className?: string }) {
  if (part === "brain") {
    return (
      <svg viewBox="26 14 68 68" className={className} aria-hidden="true" focusable="false">
        <g fill="none" stroke="currentColor" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round">
          {BRAIN.slice(0, 6).map((d) => (
            <path key={d} d={d} />
          ))}
          <path d="M60 26 V76" />
        </g>
      </svg>
    );
  }
  if (part === "bulb") {
    return (
      <svg viewBox="8 2 104 146" className={className} aria-hidden="true" focusable="false">
        <path d={BULB} fill="#B5D334" fillOpacity={0.35} stroke="currentColor" strokeWidth={3.4} strokeLinejoin="round" />
        <g fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round">
          {BASE.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="-2 54 124 80" className={className} aria-hidden="true" focusable="false">
      {HANDS.map((d) => (
        <path key={d} d={d} fill="currentColor" />
      ))}
    </svg>
  );
}
