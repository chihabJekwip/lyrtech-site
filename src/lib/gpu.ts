/**
 * Estimation rapide de la puissance graphique, avant de charger la 3D.
 *   "high"  : carte graphique dédiée ou puce récente
 *   "low"   : puce intégrée (Intel, mobiles) : effets allégés
 *   "none"  : rendu logiciel ou WebGL absent : images fixes à la place de la 3D
 */
export type GpuTier = "high" | "low" | "none";

export function detectGpuTier(coarse: boolean): GpuTier {
  if (typeof document === "undefined") return "low";
  let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
  try {
    const canvas = document.createElement("canvas");
    gl = (canvas.getContext("webgl2") ?? canvas.getContext("webgl")) as WebGLRenderingContext | WebGL2RenderingContext | null;
    if (!gl) return "none";
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).toLowerCase();
    if (/swiftshader|llvmpipe|softpipe|basic render|software/.test(renderer)) return "none";
    if (coarse) return "low";
    if (/intel|uhd|iris|hd graphics|mali|adreno|powervr|videocore/.test(renderer)) return "low";
    return "high";
  } catch {
    return "none";
  } finally {
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
