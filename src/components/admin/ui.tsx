import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import type { Tone } from "@/lib/admin/documents.ts";

/** Briques d'interface de l'administration : sobres, denses, sur les jetons de couleur de la charte. */

export const inputClass =
  "w-full rounded-[2px] border border-beton-3 bg-beton-2 px-2.5 py-1.5 text-encre placeholder:text-encre-2/50 focus:border-lime focus:outline-none disabled:opacity-60 aria-[invalid=true]:border-red-400";

export const buttonClass = {
  primary:
    "inline-flex items-center justify-center gap-1.5 rounded-[2px] bg-lime px-3 py-1.5 font-semibold text-nuit transition-colors hover:bg-vert disabled:cursor-not-allowed disabled:opacity-50",
  secondary:
    "inline-flex items-center justify-center gap-1.5 rounded-[2px] border border-beton-3 bg-beton-2 px-3 py-1.5 text-encre transition-colors hover:border-encre-2 disabled:cursor-not-allowed disabled:opacity-50",
  danger:
    "inline-flex items-center justify-center gap-1.5 rounded-[2px] border border-red-400/40 px-3 py-1.5 text-red-300 transition-colors hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50",
  ghost: "inline-flex items-center gap-1 rounded-[2px] px-1.5 py-1 text-encre-2 transition-colors hover:bg-beton-3 hover:text-encre",
} as const;

export function PageHeader({ title, subtitle, actions, back }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-beton-3 pb-4">
      <div className="min-w-0">
        {back ? (
          <Link href={back.href} className="text-xs text-encre-2 hover:text-encre">
            ← {back.label}
          </Link>
        ) : null}
        <h1 className="text-[1.375rem] font-semibold leading-tight tracking-tight [font-stretch:88%]">{title}</h1>
        {subtitle ? <div className="mt-1 text-encre-2">{subtitle}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function Card({ title, actions, children, className = "" }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-[2px] border border-beton-3 bg-beton-2/60 ${className}`}>
      {title || actions ? (
        <div className="flex items-center justify-between gap-2 border-b border-beton-3 px-4 py-2.5">
          {title ? <h2 className="font-semibold">{title}</h2> : <span />}
          {actions}
        </div>
      ) : null}
      <div className="p-4">{children}</div>
    </section>
  );
}

const toneClass: Record<Tone, string> = {
  neutral: "bg-beton-3 text-encre-2",
  info: "bg-sky-400/15 text-sky-200",
  success: "bg-lime/15 text-lime",
  warning: "bg-ambre/15 text-ambre",
  danger: "bg-red-400/15 text-red-300",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-[2px] px-1.5 py-0.5 text-xs font-medium ${toneClass[tone]}`}>{children}</span>;
}

export function Field({
  label,
  name,
  error,
  hint,
  children,
  className = "",
}: {
  label: ReactNode;
  name?: string;
  error?: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={name} className="mb-1 block text-xs font-medium text-encre-2">
        {label}
      </label>
      {children}
      {error ? <p className="mt-1 text-xs text-red-300">{error}</p> : hint ? <p className="mt-1 text-xs text-encre-2/80">{hint}</p> : null}
    </div>
  );
}

export function Input({ invalid, ...props }: ComponentProps<"input"> & { invalid?: boolean }) {
  return <input id={props.name} aria-invalid={invalid || undefined} className={inputClass} {...props} />;
}

export function Textarea({ invalid, ...props }: ComponentProps<"textarea"> & { invalid?: boolean }) {
  return <textarea id={props.name} aria-invalid={invalid || undefined} rows={3} className={inputClass} {...props} />;
}

export function Select({ invalid, children, ...props }: ComponentProps<"select"> & { invalid?: boolean }) {
  return (
    <select id={props.name} aria-invalid={invalid || undefined} className={inputClass} {...props}>
      {children}
    </select>
  );
}

export function Alert({ tone = "danger", children }: { tone?: Tone; children: ReactNode }) {
  const cls =
    tone === "success"
      ? "border-lime/40 bg-lime/10 text-lime"
      : tone === "warning"
        ? "border-ambre/40 bg-ambre/10 text-ambre"
        : tone === "info"
          ? "border-sky-400/30 bg-sky-400/10 text-sky-100"
          : "border-red-400/40 bg-red-500/10 text-red-200";
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={`rounded-[2px] border px-3 py-2 ${cls}`}>
      {children}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="px-4 py-8 text-center text-encre-2">{children}</p>;
}

/** Tableau dense : en-têtes et cellules stylés par sélecteurs */
export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-[2px] border border-beton-3">
      <table className="admin-table w-full border-collapse text-left [&_td]:border-t [&_td]:border-beton-3/70 [&_td]:px-3 [&_td]:py-2 [&_td]:align-top [&_th]:bg-beton-2 [&_th]:px-3 [&_th]:py-2 [&_th]:text-xs [&_th]:font-medium [&_th]:text-encre-2 [&_tbody_tr:hover]:bg-beton-2/70">
        {children}
      </table>
    </div>
  );
}

export function Money({ cents, className = "" }: { cents: number; className?: string }) {
  // Import local pour garder ce module léger côté client
  const v = BigInt(cents);
  const neg = v < 0n;
  const abs = neg ? -v : v;
  const int = (abs / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const frac = (abs % 100n).toString().padStart(2, "0");
  return <span className={`whitespace-nowrap tabular-nums ${className}`}>{`${neg ? "-" : ""}${int},${frac}`}</span>;
}

export function Loading() {
  return <p className="py-10 text-center text-encre-2">Chargement…</p>;
}
