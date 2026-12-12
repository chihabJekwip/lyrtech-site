// Logo Lyrtech. Le nom est vectorisé depuis Outfit SemiBold (approche 0,12 em) : aucune police requise.
import type { SVGProps } from "react";

type Props = SVGProps<SVGSVGElement> & { title?: string };

export const BULB = "M60 8 A44 44 0 0 1 104 52 C104 68 96 78 88 88 C83 94 80 100 80 108 H40 C40 100 37 94 32 88 C24 78 16 68 16 52 A44 44 0 0 1 60 8 Z";
export const BRAIN = [
  "M60 26 C47 20 36 29 38 40 C30 45 30 57 38 61 C36 72 49 78 60 74",
  "M60 26 C73 20 84 29 82 40 C90 45 90 57 82 61 C84 72 71 78 60 74",
  "M60 44 H53 A5 5 0 0 0 48 49",
  "M60 44 H67 A5 5 0 0 1 72 49",
  "M60 60 H52",
  "M60 60 H68",
  "M60 26 V108"
];
export const HANDS = [
  "M3 62 C3 98 18 120 38 126 C24 110 15 92 14 66 Z",
  "M117 62 C117 98 102 120 82 126 C96 110 105 92 106 66 Z"
];
export const BASE = [
  "M46 120 H74",
  "M49 130 H71",
  "M53 140 H67"
];
export const WORDMARK = "M147.23 88.82V57.18H153.36V88.82ZM151.73 88.82V83.36H167.83V88.82Z M187.47 76.61 175.21 57.18H182.28L191.78 72.77H187.75L197.25 57.18H204.2L191.85 76.61ZM186.67 88.82V73.36H192.8V88.82Z M218.09 75.6V70.84H225.43Q227.68 70.84 228.92 69.69Q230.15 68.53 230.15 66.51Q230.15 64.65 228.93 63.41Q227.71 62.18 225.46 62.18H218.09V57.18H225.99Q229.05 57.18 231.37 58.38Q233.69 59.58 234.97 61.65Q236.26 63.73 236.26 66.41Q236.26 69.19 234.97 71.25Q233.67 73.3 231.33 74.45Q228.99 75.6 225.88 75.6ZM213.6 88.82V57.18H219.74V88.82ZM230.88 88.82 220.43 75.14 226.07 73.38 238.33 88.82Z M255.66 88.82V57.86H261.79V88.82ZM245.56 62.64V57.18H271.89V62.64Z M281.51 88.82V57.18H287.64V88.82ZM286 88.82V83.41H303.52V88.82ZM286 75.28V70.05H301.96V75.28ZM286 62.59V57.18H303.29V62.59Z M328.69 89.29Q325.2 89.29 322.23 88.05Q319.26 86.81 317.05 84.58Q314.83 82.35 313.62 79.38Q312.41 76.41 312.41 72.99Q312.41 69.56 313.62 66.59Q314.83 63.63 317.04 61.42Q319.25 59.22 322.22 57.96Q325.18 56.71 328.67 56.71Q332.47 56.71 335.34 57.95Q338.21 59.18 340.4 61.32L336.27 65.46Q334.96 64.02 333.07 63.21Q331.18 62.4 328.67 62.4Q326.46 62.4 324.64 63.16Q322.81 63.91 321.47 65.32Q320.14 66.73 319.42 68.69Q318.69 70.64 318.69 72.99Q318.69 75.35 319.42 77.3Q320.14 79.25 321.47 80.67Q322.81 82.08 324.64 82.84Q326.46 83.6 328.67 83.6Q331.33 83.6 333.24 82.78Q335.14 81.97 336.48 80.52L340.62 84.66Q338.4 86.83 335.46 88.06Q332.53 89.29 328.69 89.29Z M350.27 88.82V57.18H356.4V88.82ZM370.12 88.82V57.18H376.26V88.82ZM354.16 75.2V69.79H371.85V75.2Z";

function SymbolPaths() {
  return (
    <>
      <path d={BULB} fill="#B5D334" />
      <g fill="none" stroke="#0B4F3A" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round">
        {BRAIN.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      {HANDS.map((d) => (
        <path key={d} d={d} fill="currentColor" />
      ))}
      <g fill="none" stroke="currentColor" strokeWidth={5} strokeLinecap="round">
        {BASE.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </>
  );
}

/** Symbole seul : ampoule (le métier), cerveau (l'ingénierie), mains (le service). */
export function LogoSymbol({ title, ...props }: Props) {
  return (
    <svg viewBox="0 0 120 146" role={title ? "img" : undefined} aria-hidden={title ? undefined : true} {...props}>
      {title ? <title>{title}</title> : null}
      <SymbolPaths />
    </svg>
  );
}

/** Logo horizontal. Les mains, le culot et le nom prennent la couleur du texte (currentColor). */
export function Logo({ title = "Lyrtech", ...props }: Props) {
  return (
    <svg viewBox="0 0 379.5 146" role="img" aria-label={title} {...props}>
      <SymbolPaths />
      <path d={WORDMARK} fill="currentColor" />
    </svg>
  );
}
