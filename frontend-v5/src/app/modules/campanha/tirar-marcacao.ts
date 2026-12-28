/** O texto de uma página do Caderno sem a marcação, numa linha só, para mostrar um trecho. */
export function tirarMarcacao(markdown: string): string {
  return markdown
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^[ \t]*(?:#{1,6}|>|[-*+])[ \t]+/gm, "")
    .replace(/\*\*|__|~~|[*_`\\]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
