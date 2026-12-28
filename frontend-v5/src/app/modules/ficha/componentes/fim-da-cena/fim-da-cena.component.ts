import { Component, computed, inject } from "@angular/core";
import { encerrarCena } from "@contratados-rpg/shared/motores/v5/gravacao";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { FichaAgenteStore } from "../../ficha-agente.store";

/** Termina a cena na ficha inteira. Só aparece quando há o que terminar. */
@Component({
  selector: "app-fim-da-cena",
  imports: [Botao],
  template: `
    @if (mudancas().length > 0) {
      <button
        app-botao
        variante="secundario"
        estilo="contorno"
        tamanho="pequeno"
        type="button"
        (click)="encerrar()"
      >
        Fim da cena
      </button>
    }
  `,
  styleUrl: "../formulario-ficha.scss",
})
export class FimDaCena {
  private readonly store = inject(FichaAgenteStore);

  protected readonly mudancas = computed(() => {
    const ficha = this.store.ficha();
    return ficha && this.store.podeEditar() ? encerrarCena(ficha) : [];
  });

  protected encerrar(): void {
    this.store.mudar(...this.mudancas());
  }
}
