/** Fiche débranchée qui pend devant sa prise (page 404). */
export function UnpluggedArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 260" className={className} aria-hidden="true" focusable="false">
      {/* Prise murale, éteinte */}
      <rect x="214" y="132" width="78" height="86" rx="12" fill="#0A3A2D" stroke="#3D6153" strokeWidth="2" />
      <circle cx="240" cy="175" r="5" fill="#03211A" />
      <circle cx="266" cy="175" r="5" fill="#03211A" />
      <circle cx="253" cy="204" r="3.5" fill="#2A5143" />
      {/* Câble et fiche qui se balancent depuis le haut */}
      <g className="swing" style={{ transformOrigin: "120px 0px" }}>
        <path d="M120 -10 C120 60 118 110 120 150" fill="none" stroke="#0B4F3A" strokeWidth="11" strokeLinecap="round" />
        <path d="M120 -10 C120 60 118 110 120 150" fill="none" stroke="#B5D334" strokeOpacity=".35" strokeWidth="6" strokeLinecap="round" />
        <rect x="108" y="146" width="24" height="14" rx="3" fill="#E8F0EB" />
        <rect x="90" y="158" width="60" height="40" rx="14" fill="#E8F0EB" />
        <path d="M101 170h38M101 177h38M101 184h38" stroke="#0B4F3A" strokeOpacity=".3" strokeWidth="1.6" strokeLinecap="round" />
        <rect x="103" y="196" width="7" height="22" rx="3.5" fill="#9DB0A7" />
        <rect x="130" y="196" width="7" height="22" rx="3.5" fill="#9DB0A7" />
      </g>
    </svg>
  );
}
