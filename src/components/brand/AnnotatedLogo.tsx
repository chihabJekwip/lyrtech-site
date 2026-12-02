import { BASE, BRAIN, BULB, HANDS } from "./Logo";

/** Le symbole du logo annoté comme un plan : ce que représente chaque partie. */
export function AnnotatedLogo({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 560 320"
      className={className}
      role="img"
      aria-label="Le logo Lyrtech : le cerveau pour l'ingénierie, l'ampoule pour le métier, les mains pour le service."
    >
      <g transform="translate(190 30) scale(1.6)">
        <path d={BULB} fill="#B5D334" />
        <g fill="none" stroke="#0B4F3A" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round">
          {BRAIN.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
        {HANDS.map((d) => (
          <path key={d} d={d} fill="#E8F0EB" />
        ))}
        <g fill="none" stroke="#E8F0EB" strokeWidth={5} strokeLinecap="round">
          {BASE.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      </g>
      <g stroke="#C9D8CF" strokeWidth="1.5" fill="none">
        <path d="M248 108H152" />
        <path d="M337 66H428" />
        <path d="M224 218H152" />
      </g>
      <g fill="#B5D334">
        <circle cx="248" cy="108" r="4" />
        <circle cx="337" cy="66" r="4" />
        <circle cx="224" cy="218" r="4" />
      </g>
      <g fontFamily="inherit">
        <text x="140" y="104" textAnchor="end" fill="#FFFFFF" fontSize="20" fontWeight="600">
          L&apos;ingénierie
        </text>
        <text x="140" y="126" textAnchor="end" fill="#C9D8CF" fontSize="14">
          le cerveau
        </text>
        <text x="440" y="62" fill="#FFFFFF" fontSize="20" fontWeight="600">
          Le métier
        </text>
        <text x="440" y="84" fill="#C9D8CF" fontSize="14">
          l&apos;ampoule
        </text>
        <text x="140" y="214" textAnchor="end" fill="#FFFFFF" fontSize="20" fontWeight="600">
          Le service
        </text>
        <text x="140" y="236" textAnchor="end" fill="#C9D8CF" fontSize="14">
          les mains
        </text>
      </g>
    </svg>
  );
}
