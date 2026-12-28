import { Component, inject } from "@angular/core";

import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { JogoAgente } from "../../jogo-agente";
import { ItemLista } from "../item-lista/item-lista.component";

/** O que já saiu nos dados desde que a ficha abriu. */
@Component({
  selector: "app-ultimas-rolagens",
  imports: [Cartao, EstadoVazio, ItemLista],
  template: `
    <app-cartao titulo="Últimas rolagens">
      <span cartaoIndice>//</span>
      @if (rolagens().length > 0) {
        <ul class="ultimas" aria-live="polite">
          @for (rolagem of rolagens(); track rolagem.id) {
            <li
              app-item-lista
              [nome]="rolagem.titulo"
              [etiqueta]="rolagem.detalhe + (rolagem.critico ? ', crítico' : '')"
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
  protected readonly rolagens = inject(JogoAgente).rolagens;
}
