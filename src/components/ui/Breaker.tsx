import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "lime" | "forest";

const base =
  "breaker group inline-flex h-12 items-center gap-3 rounded-md pl-2 pr-5 text-[1rem] font-medium leading-none whitespace-nowrap transition-colors duration-150 [--led-off:#2a5143] [--led-on:#b5d334] disabled:cursor-not-allowed disabled:opacity-60";

const variants: Record<Variant, string> = {
  lime: "bg-lime text-forest hover:bg-lime-2",
  forest: "bg-forest text-white hover:bg-forest-2",
};

/** Module de disjoncteur miniature : la manette monte et la LED s'allume au survol ou au focus. */
function BreakerModule() {
  return (
    <span className="grid h-9 w-7 shrink-0 place-items-center rounded-[4px] bg-night" aria-hidden="true">
      <svg viewBox="0 0 14 26" width="12" height="22">
        <circle className="breaker-led" cx="7" cy="3.2" r="2" />
        <rect x="4.5" y="7" width="5" height="17" rx="2.5" fill="#0f4436" />
        <rect className="breaker-lever" x="3" y="12.5" width="8" height="8" rx="2" fill="#e8f0eb" />
      </svg>
    </span>
  );
}

interface LinkProps {
  href: string;
  children: ReactNode;
  variant?: Variant;
  className?: string;
}

export function BreakerLink({ href, children, variant = "lime", className = "" }: LinkProps) {
  const cls = `${base} ${variants[variant]} ${className}`;
  const isInternal = href.startsWith("/");
  if (isInternal) {
    return (
      <Link href={href} className={cls}>
        <BreakerModule />
        {children}
      </Link>
    );
  }
  return (
    <a href={href} className={cls}>
      <BreakerModule />
      {children}
    </a>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant };

export function BreakerButton({ children, variant = "forest", className = "", type = "button", ...props }: ButtonProps) {
  return (
    <button type={type} className={`${base} ${variants[variant]} ${className}`} {...props}>
      <BreakerModule />
      {children}
    </button>
  );
}
