"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { flushQueue, listQueue } from "@/lib/admin/capture/queue.ts";

/**
 * Application installable : enregistre le service worker (portée /lyrtechadmin uniquement, en production),
 * prépare la page de capture pour le hors-ligne et envoie les photos en attente dès que le réseau revient.
 */
export function PwaRegister() {
  const pathname = usePathname();
  const onLoginPage = pathname.startsWith("/lyrtechadmin/connexion") || pathname.startsWith("/lyrtechadmin/auth/");

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    let cancelled = false;
    navigator.serviceWorker
      .register("/lyrtechadmin/sw.js", { scope: "/lyrtechadmin", updateViaCache: "none" })
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => {
        // Une fois par session de navigation, connecté : la page de capture est mise de côté pour le hors-ligne
        if (cancelled || onLoginPage || !navigator.onLine || sessionStorage.getItem("lyrtech-sw-warm")) return;
        sessionStorage.setItem("lyrtech-sw-warm", "1");
        reg.active?.postMessage({ type: "warm" });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [onLoginPage]);

  useEffect(() => {
    if (onLoginPage || typeof indexedDB === "undefined") return;
    const flush = () => {
      if (!navigator.onLine) return;
      listQueue()
        .then((items) => (items.some((i) => i.state !== "refusee") ? flushQueue() : null))
        .catch(() => {});
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") flush();
    };
    const onMessage = (e: MessageEvent) => {
      if (e.data?.type === "flush-queue") flush();
    };
    flush();
    window.addEventListener("online", flush);
    document.addEventListener("visibilitychange", onVisible);
    navigator.serviceWorker?.addEventListener("message", onMessage);
    // Tant que des photos attendent, nouvel essai régulier (réseau revenu sans événement « online »)
    const timer = window.setInterval(flush, 45_000);
    return () => {
      window.removeEventListener("online", flush);
      document.removeEventListener("visibilitychange", onVisible);
      navigator.serviceWorker?.removeEventListener("message", onMessage);
      window.clearInterval(timer);
    };
  }, [onLoginPage]);

  return null;
}
