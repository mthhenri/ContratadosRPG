import { Component, computed, inject } from "@angular/core";

import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { FichaAgenteStore } from "../../ficha-agente.store";

const GRAVACAO = {
  SALVA: { texto: "Salvo", icone: "check", classe: "situacao--salva" },
  SALVANDO: { texto: "Salvando…", icone: "atualizar", classe: "situacao--salvando" },
  SEM_CONEXAO: { texto: "Sem conexão. Guardado aqui", icone: "alerta", classe: "situacao--erro" },
} as const;

/**
 * Se o que mudou na ficha aberta já foi salvo, ou se ela é só para ler. Salvar é o normal, então
 * aparece só como um sinal; o texto fica para quando a conexão cai.
 */
@Component({
  selector: "app-situacao-ficha",
  imports: [Icone, Tooltip],
  template: `
    @if (podeEditar()) {
      <span
        class="situacao"
        role="status"
        [class]="gravacao().classe"
        [appTooltip]="gravacao().texto"
      >
        <app-icone [nome]="gravacao().icone" />
        <span class="situacao__texto">{{ gravacao().texto }}</span>
      </span>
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
      display: inline-flex;
      align-items: center;
      gap: var(--space-4);
      font: 500 13px var(--font-sans);
      color: var(--text-mute);

      app-icone {
        font-size: 18px;
      }

      &--salva {
        color: var(--positive-texto);
      }

      &--salvando app-icone {
        animation: situacao-gira 1s linear infinite;
      }

      &--erro {
        color: var(--vida-texto);
      }

      &--salva &__texto,
      &--salvando &__texto {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
    }

    @keyframes situacao-gira {
      to {
        rotate: 360deg;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .situacao app-icone {
        animation: none;
      }
    }
  `,
})
export class SituacaoFicha {
  private readonly store = inject(FichaAgenteStore);

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly gravacao = computed(() => GRAVACAO[this.store.situacao()]);
}
