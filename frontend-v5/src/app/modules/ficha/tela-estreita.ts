import { DestroyRef, inject, signal, type Signal } from "@angular/core";

/** O mesmo corte do `bp.tablet`: dali para baixo a ficha tem uma coluna só. */
const ESTREITA = "(max-width: 1080px)";

/** Se a tela está estreita agora. Acompanha a janela enquanto quem chamou existir. */
export function criarTelaEstreita(): Signal<boolean> {
  // Fora do navegador, como nos testes, `matchMedia` não existe.
  const consulta = globalThis.matchMedia?.(ESTREITA);
  const estreita = signal(consulta?.matches ?? false);
  const mudou = (evento: MediaQueryListEvent) => estreita.set(evento.matches);
  consulta?.addEventListener("change", mudou);
  inject(DestroyRef).onDestroy(() => consulta?.removeEventListener("change", mudou));
  return estreita;
}
