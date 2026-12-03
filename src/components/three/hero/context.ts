import { createContext, useContext } from "react";
import { clamp01, smooth, type TimeUniform } from "../kit";

/** État partagé de la maquette, lu à chaque image */
export interface HeroState {
  /** Progression : 0 hero, 1 à 4 les métiers, 5 tout est sous tension */
  p: number;
  /** Temps écoulé (s) */
  t: number;
}

export interface SceneState {
  st: HeroState;
  time: TimeUniform;
  /** Couches affichées (rendus fixes) ; toutes par défaut */
  layers: readonly number[];
  /** Vue rayons X imposée (rendus fixes), sinon déduite de la progression */
  xray?: number;
}

export const SceneContext = createContext<SceneState | null>(null);

export function useScene() {
  const ctx = useContext(SceneContext);
  if (!ctx) throw new Error("useScene en dehors de la maquette");
  return ctx;
}

/** Révélation d'une couche (1 fort, 2 faible, 3 audiovisuel, 4 solaire) selon la progression */
export const layerOn = (layer: number, p: number) => clamp01((p - (layer - 0.6)) / 0.7);

/** Les façades deviennent transparentes pendant les étapes, puis se referment à l'arrivée */
export function xrayOf(p: number) {
  const open = smooth(clamp01((p - 0.3) / 0.6));
  const close = smooth(clamp01((p - 4.3) / 0.55));
  return open * (1 - close);
}

/** À l'arrivée, l'éclairage intérieur s'allume */
export const arrivalOf = (p: number) => smooth(clamp01((p - 4.35) / 0.6));
