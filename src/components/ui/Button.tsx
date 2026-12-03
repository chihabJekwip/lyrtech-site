import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "light" | "outline" | "outline-light";

const base =
  "inline-flex h-12 items-center justify-center gap-2.5 rounded-[2px] px-6 text-[0.975rem] font-medium leading-none whitespace-nowrap transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-vert text-white hover:bg-profond",
  light: "bg-white text-encre hover:bg-beton",
  outline: "text-encre ring-1 ring-inset ring-encre/30 hover:bg-encre/[0.04] hover:ring-encre/60",
  "outline-light": "text-white ring-1 ring-inset ring-white/35 hover:bg-white/10 hover:ring-white/60",
};

export function buttonClass(variant: ButtonVariant = "primary", className = "") {
  return `${base} ${variants[variant]} ${className}`;
}

export function ButtonLink({
  href,
  children,
  variant = "primary",
  className = "",
  external = false,
}: {
  href: string;
  children: ReactNode;
  variant?: ButtonVariant;
  className?: string;
  external?: boolean;
}) {
  const cls = buttonClass(variant, className);
  if (href.startsWith("/") && !external) {
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} className={cls} {...(external ? { target: "_blank", rel: "noopener" } : {})}>
      {children}
    </a>
  );
}

export function Button({
  children,
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button type={type} className={buttonClass(variant, className)} {...props}>
      {children}
    </button>
  );
}
