import { Component, inject } from "@angular/core";

import { DanosRolados } from "../../../../shared/danos-rolados/danos-rolados.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { JogoAgente } from "../../jogo-agente";
import { ItemLista } from "../item-lista/item-lista.component";

/** O que já saiu nos dados desde que a ficha abriu. */
@Component({
  selector: "app-ultimas-rolagens",
  imports: [Cartao, DanosRolados, EstadoVazio, ItemLista],
  template: `
    <app-cartao titulo="Histórico">
      <span cartaoIndice>//</span>
      <span cartaoFim class="ultimas__nota">a mais nova em cima</span>
      @if (jogo.rolagens().length > 0) {
        <ul class="ultimas" aria-live="polite">
          @for (rolagem of jogo.rolagens(); track rolagem.id) {
            <li
              app-item-lista
              [nome]="rolagem.titulo"
              [etiqueta]="rolagem.detalhe + (rolagem.critico ? ', crítico' : '')
                + (rolagem.privada ? ', privada' : '')"
              [valor]="rolagem.total"
            >
              @if (rolagem.resultado?.danos; as danos) {
                <app-danos-rolados [danos]="danos" />
              }
            </li>
          }
        </ul>
      } @else {
        <app-estado-vazio tamanho="compacto" icone="dados" titulo="Nada rolado ainda." />
      }
    </app-cartao>
  `,
  styles: `
    .ultimas__nota {
      font: 12px var(--font-sans);
      color: var(--text-mute);
    }

    // O histórico é o menor da aba: passa disso, rola dentro dele.
    .ultimas {
      display: flex;
      flex-direction: column;
      gap: var(--space-8);
      max-height: 280px;
      margin: 0;
      padding: 0;
      overflow-y: auto;
      list-style: none;
    }
  `,
})
export class UltimasRolagens {
  protected readonly jogo = inject(JogoAgente);
}
