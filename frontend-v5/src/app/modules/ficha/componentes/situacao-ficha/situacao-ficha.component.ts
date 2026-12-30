import { Component, computed, inject } from "@angular/core";

import { FichaAgenteStore } from "../../ficha-agente.store";

const GRAVACAO = {
  SALVA: { texto: "Salvo", classe: "situacao--salva" },
  SALVANDO: { texto: "Salvando…", classe: "" },
  SEM_CONEXAO: { texto: "Sem conexão. Guardado aqui", classe: "situacao--erro" },
} as const;

/** Se o que mudou na ficha aberta já foi salvo, ou se ela é só para ler. */
@Component({
  selector: "app-situacao-ficha",
  template: `
    @if (podeEditar()) {
      <span class="situacao" role="status" [class]="gravacao().classe">{{ gravacao().texto }}</span>
    } @else {
      <span class="situacao">Só leitura</span>
    }
  `,
  styles: `
    :host {
      flex: none;
      max-width: 50%;
      text-align: right;
    }

    .situacao {
      font: 600 10px var(--font-mono);
      text-transform: uppercase;
      letter-spacing: var(--tracking-label);
      color: var(--text-mute);

      &--salva {
        color: var(--positive-texto);
      }

      &--erro {
        color: var(--vida-texto);
      }
    }
  `,
})
export class SituacaoFicha {
  private readonly store = inject(FichaAgenteStore);

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly gravacao = computed(() => GRAVACAO[this.store.situacao()]);
}
