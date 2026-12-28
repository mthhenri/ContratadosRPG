import { Component, inject } from "@angular/core";

import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { JogoAgente } from "../../jogo-agente";
import { ItemLista } from "../item-lista/item-lista.component";

/** O que já saiu nos dados desde que a ficha abriu. */
@Component({
  selector: "app-ultimas-rolagens",
  imports: [Botao, Cartao, EstadoVazio, Icone, ItemLista, Tooltip],
  template: `
    <app-cartao titulo="Últimas rolagens">
      <span cartaoIndice>//</span>
      @if (podeRolar()) {
        <button
          app-botao
          class="ultimas__visibilidade"
          variante="secundario"
          estilo="contorno"
          tamanho="pequeno"
          posicaoIcone="esquerda"
          type="button"
          [attr.aria-pressed]="jogo.privadas()"
          [appTooltip]="jogo.privadas()
            ? 'No histórico, só o Mestre e você veem' : 'No histórico, a campanha toda vê'"
          (click)="jogo.privadas.set(!jogo.privadas())"
        >
          <app-icone [nome]="jogo.privadas() ? 'olho-fechado' : 'olho'" />
          {{ jogo.privadas() ? "Rolagens privadas" : "Rolagens públicas" }}
        </button>
      }
      @if (jogo.rolagens().length > 0) {
        <ul class="ultimas" aria-live="polite">
          @for (rolagem of jogo.rolagens(); track rolagem.id) {
            <li
              app-item-lista
              [nome]="rolagem.titulo"
              [etiqueta]="rolagem.detalhe + (rolagem.critico ? ', crítico' : '')
                + (rolagem.privada ? ', privada' : '')"
              [valor]="rolagem.total"
            ></li>
          }
        </ul>
      } @else {
        <app-estado-vazio tamanho="compacto" icone="dados" titulo="Nada rolado ainda." />
      }
    </app-cartao>
  `,
  styles: `
    @use "tema/breakpoints" as bp;

    .ultimas__visibilidade {
      margin-bottom: var(--space-12);

      @include bp.mobile {
        min-height: bp.$alvo-toque;
      }
    }

    .ultimas {
      display: flex;
      flex-direction: column;
      gap: var(--space-8);
      margin: 0;
      padding: 0;
      list-style: none;
    }
  `,
})
export class UltimasRolagens {
  protected readonly jogo = inject(JogoAgente);
  protected readonly podeRolar = inject(FichaAgenteStore).podeEditar;
}
