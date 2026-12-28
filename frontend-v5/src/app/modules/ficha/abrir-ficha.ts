/** Abre uma ficha em outra aba, com o caminho de volta para a campanha dela. */
export function abrirFichaEmAba(fichaId: number, campanhaId: number): void {
  window.open(`/fichas/${fichaId}?campanha=${campanhaId}`, "_blank", "noopener");
}
