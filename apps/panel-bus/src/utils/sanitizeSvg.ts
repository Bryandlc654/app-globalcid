import DOMPurify from "dompurify";

/**
 * Limpia el SVG de un layout antes de insertarlo con dangerouslySetInnerHTML.
 * Solo deja elementos y atributos SVG (perfil "svg"): quita <script>,
 * <foreignObject>, manejadores on*, href="javascript:" y cualquier HTML.
 */
export function sanitizeSvg(markup: string | null | undefined): string {
  if (!markup) return "";
  return DOMPurify.sanitize(markup, {
    USE_PROFILES: { svg: true, svgFilters: true },
    FORBID_TAGS: ["foreignObject", "script", "style"],
  });
}
