import type { ReactNode, SVGProps } from "react";
import type { IconName } from "@/content/site";

export type UiIcon = IconName | "call" | "chat" | "mail" | "pin" | "menu" | "close" | "chevron";

const paths: Record<UiIcon, ReactNode> = {
  panel: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M4 12.5h16M8 6.5v3.5M12 6.5v3.5M16 6.5v3.5M8 15.5v3M12 15.5v3" />
    </>
  ),
  cable: (
    <>
      <path d="M3 21c3-.8 4.5-2.8 4.5-6S9 10 12.5 10H15" />
      <rect x="15" y="7" width="4" height="6" rx="1" />
      <path d="M19 8.6h2M19 11.4h2" />
    </>
  ),
  bulb: (
    <>
      <path d="M9.2 18h5.6M10.2 21h3.6" />
      <path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3Z" />
      <path d="M9 12l2 2 4-4.2" />
    </>
  ),
  network: (
    <>
      <rect x="9" y="3" width="6" height="5" rx="1" />
      <rect x="3" y="16" width="6" height="5" rx="1" />
      <rect x="15" y="16" width="6" height="5" rx="1" />
      <path d="M12 8v4M6 16v-4h12v4" />
    </>
  ),
  camera: (
    <>
      <path d="M3.5 6h11l2.5 4.5H6L3.5 6Z" />
      <path d="M17 8.3l3.5-1.3v4.6L17 10.3" />
      <path d="M9 10.5V14H5v6" />
    </>
  ),
  badge: (
    <>
      <rect x="6" y="3" width="12" height="18" rx="2" />
      <circle cx="12" cy="10" r="2.5" />
      <path d="M9 16h6M10.5 3v2h3V3" />
    </>
  ),
  alarm: (
    <>
      <path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15L6 16Z" />
      <path d="M10 20.5a2 2 0 0 0 4 0" />
    </>
  ),
  meeting: (
    <>
      <rect x="5" y="3" width="14" height="8" rx="1" />
      <circle cx="7" cy="15.5" r="1.8" />
      <circle cx="12" cy="15.5" r="1.8" />
      <circle cx="17" cy="15.5" r="1.8" />
      <path d="M4 21c.4-1.4 1.5-2.4 3-2.4s2.6 1 3 2.4M9 21c.4-1.4 1.5-2.4 3-2.4s2.6 1 3 2.4M14 21c.4-1.4 1.5-2.4 3-2.4s2.6 1 3 2.4" />
    </>
  ),
  speaker: (
    <>
      <rect x="6" y="3" width="12" height="18" rx="2" />
      <circle cx="12" cy="14" r="3.5" />
      <circle cx="12" cy="7.2" r="1.2" />
    </>
  ),
  screen: (
    <>
      <rect x="3" y="4" width="18" height="12" rx="1.5" />
      <path d="M8 20h8M12 16v4" />
    </>
  ),
  cinema: (
    <>
      <rect x="3" y="7" width="13" height="10" rx="1.5" />
      <path d="M16 10.5l5-2.5v8l-5-2.5" />
    </>
  ),
  solar: (
    <>
      <path d="M4 19h16l-2-8.5H6L4 19Z" />
      <path d="M5 14.8h14M10.2 10.5 9.5 19M13.8 10.5l.7 8.5" />
      <path d="M12 2.5v2.2M5.6 4.8 7 6.2M18.4 4.8 17 6.2" />
    </>
  ),
  battery: (
    <>
      <rect x="3" y="7" width="16" height="10" rx="2" />
      <path d="M21 10.5v3M7 10v4M10.5 10v4M14 10v4" />
    </>
  ),
  home: (
    <>
      <path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9Z" />
      <path d="M9.4 14.6a3.6 3.6 0 0 1 5.2 0M7.8 12.6a6 6 0 0 1 8.4 0" />
      <circle cx="12" cy="17.2" r=".8" />
    </>
  ),
  phone: (
    <>
      <rect x="7" y="2.5" width="10" height="19" rx="2" />
      <path d="M11 18.5h2" />
    </>
  ),
  call: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1Z" />,
  chat: (
    <>
      <path d="M4 20l1.3-3.9A8 8 0 1 1 8 19l-4 1Z" />
      <path d="M9 10.5h6M9 13.5h4" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3.5 6.5 12 13l8.5-6.5" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  chevron: <path d="M7 10l5 5 5-5" />,
};

type Props = SVGProps<SVGSVGElement> & { name: UiIcon };

export function Icon({ name, strokeWidth = 1.6, ...props }: Props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {paths[name]}
    </svg>
  );
}
