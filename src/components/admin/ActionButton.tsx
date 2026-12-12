"use client";

import { useState, useTransition } from "react";
import type { FormState } from "@/lib/admin/actions/shared.ts";
import { buttonClass } from "./ui";

/** Bouton qui appelle une action serveur, avec confirmation facultative et message d'erreur. */
export function ActionButton({
  action,
  children,
  confirm,
  variant = "secondary",
}: {
  action: () => Promise<FormState | void>;
  children: React.ReactNode;
  confirm?: string;
  variant?: keyof typeof buttonClass;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        disabled={pending}
        className={buttonClass[variant]}
        onClick={() => {
          if (confirm && !window.confirm(confirm)) return;
          setError(null);
          start(async () => {
            const result = await action();
            if (result && result.error) setError(result.error);
          });
        }}
      >
        {pending ? "…" : children}
      </button>
      {error ? (
        <span role="alert" className="mt-1 max-w-xs text-xs text-red-300">
          {error}
        </span>
      ) : null}
    </span>
  );
}
