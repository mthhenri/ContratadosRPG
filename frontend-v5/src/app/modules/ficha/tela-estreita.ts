import { DestroyRef, ElementRef, inject, signal, type Signal } from "@angular/core";

/** O mesmo corte do `bp.tablet`: dali para baixo a ficha tem uma coluna só. */
const ESTREITA = "(max-width: 1080px)";
/** O mesmo corte do `bp.mobile`. */
export const TELA_DE_CELULAR = "(max-width: 560px)";
/** O mesmo corte do `bp.desktop`: dali para baixo não cabem duas colunas e um painel ao lado. */
export const TELA_DE_NOTEBOOK = "(max-width: 1600px)";

/** Se a tela está estreita agora. Acompanha a janela enquanto quem chamou existir. */
export function criarTelaEstreita(corte = ESTREITA): Signal<boolean> {
  // Fora do navegador, como nos testes, `matchMedia` não existe.
  const consulta = globalThis.matchMedia?.(corte);
  const estreita = signal(consulta?.matches ?? false);
  const mudou = (evento: MediaQueryListEvent) => estreita.set(evento.matches);
  consulta?.addEventListener("change", mudou);
  inject(DestroyRef).onDestroy(() => consulta?.removeEventListener("change", mudou));
  return estreita;
}

/**
 * Se quem chamou está mais estreito que `minimo`, em px. Para o que depende do painel, e não da janela:
 * com uma coluna ao lado, sobra pouco mesmo em tela larga. Sem largura, como quando escondido, mantém.
 */
export function criarPainelEstreito(minimo: number): Signal<boolean> {
  const elemento = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const estreito = signal(false);
  // Fora do navegador, como nos testes, `ResizeObserver` não existe.
  if (typeof ResizeObserver === "undefined") return estreito;
  const observador = new ResizeObserver(([{ contentRect }]) => {
    if (contentRect.width > 0) estreito.set(contentRect.width < minimo);
  });
  observador.observe(elemento);
  inject(DestroyRef).onDestroy(() => observador.disconnect());
  return estreito;
}
