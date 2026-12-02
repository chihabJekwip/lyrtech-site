"use client";

import { useSyncExternalStore } from "react";

const subscribers = new Map<string, (callback: () => void) => () => void>();

function subscribe(query: string) {
  let fn = subscribers.get(query);
  if (!fn) {
    fn = (callback: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", callback);
      return () => media.removeEventListener("change", callback);
    };
    subscribers.set(query, fn);
  }
  return fn;
}

export function useMediaQuery(query: string, serverValue = false) {
  return useSyncExternalStore(
    subscribe(query),
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}

export function useReducedMotion() {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}
