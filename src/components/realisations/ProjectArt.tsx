import { getMetier, type BuildingKind, type MetierSlug } from "@/content/site";

const LINE = "#86C0A5";

function VillaOutline({ solar }: { solar: boolean }) {
  return (
    <g fill="none" stroke={LINE} strokeOpacity=".55" strokeWidth="1.6">
      <path d="M40 244H360" strokeOpacity=".3" />
      <rect x="70" y="162" width="262" height="82" />
      <rect x="70" y="92" width="180" height="70" />
      <rect x="92" y="186" width="44" height="34" />
      <rect x="170" y="186" width="44" height="34" />
      <rect x="276" y="176" width="34" height="68" />
      <rect x="96" y="112" width="52" height="30" />
      <rect x="176" y="112" width="40" height="30" />
      <path d="M262 162h70" strokeOpacity=".3" strokeDasharray="4 5" />
      {solar ? (
        <g strokeOpacity=".9" stroke="#B5D334">
          {[84, 124, 164, 204].map((x) => (
            <path key={x} d={`M${x} 86l30-14`} strokeWidth="5" strokeLinecap="round" />
          ))}
        </g>
      ) : null}
    </g>
  );
}

function OfficeOutline() {
  return (
    <g fill="none" stroke={LINE} strokeOpacity=".55" strokeWidth="1.6">
      <path d="M40 244H360" strokeOpacity=".3" />
      <rect x="116" y="44" width="170" height="200" />
      {[94, 144, 194].map((y) => (
        <path key={y} d={`M116 ${y}H286`} />
      ))}
      {[150, 184, 218, 252].map((x) => (
        <path key={x} d={`M${x} 44V244`} strokeOpacity=".25" />
      ))}
      <rect x="186" y="214" width="30" height="30" />
    </g>
  );
}

function wire(building: BuildingKind, i: number) {
  if (building === "villa") return `M24 ${238 - i * 7}H${88 + i * 12}V${172 + i * 7}H${318 - i * 12}`;
  const x = 132 + i * 12;
  return `M24 ${238 - i * 7}H${x}V${58 + i * 6}H${272 - i * 8}M${x} ${108 + i * 5}H${272 - i * 8}M${x} ${158 + i * 5}H${272 - i * 8}`;
}

/** Illustration de remplacement tant qu'il n'y a pas de photo : le bâtiment et un câble par métier. */
export function ProjectArt({ building, metiers, className = "" }: { building: BuildingKind; metiers: MetierSlug[]; className?: string }) {
  return (
    <svg viewBox="0 0 400 300" className={className} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">
      <rect width="400" height="300" fill="#072E23" />
      {building === "villa" ? <VillaOutline solar={metiers.includes("solaire-domotique")} /> : <OfficeOutline />}
      {metiers.map((slug, i) => (
        <path
          key={slug}
          d={wire(building, i)}
          fill="none"
          stroke={getMetier(slug)?.color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
