import { Component, input, output } from "@angular/core";

import { Icone } from "../../../../shared/icone/icone.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { ConfirmarClique } from "../../../../shared/ui/confirmar-clique/confirmar-clique.directive";

/** Uma linha de `app-painel-lista`: etiqueta, nome, o que faz e as ações. */
@Component({
  selector: "li[app-item-lista]",
  imports: [BotaoIcone, Icone, ConfirmarClique],
  template: `
    <div class="item__linha">
      <div class="item__textos">
        @if (etiqueta()) {
          <span class="item__etiqueta">{{ etiqueta() }}</span>
        }
        <span class="item__nome">{{ nome() }}</span>
      </div>
      @if (valor()) {
        <span class="item__valor">{{ valor() }}</span>
      }
      @if (podeEditar()) {
        <div class="item__acoes">
          <ng-content select="[itemAcao]" />
          @if (editavel()) {
            <button
              app-botao-icone
              tamanho="compacto"
              type="button"
              [attr.aria-label]="'Editar ' + nome()"
              (click)="editar.emit()"
            >
              <app-icone nome="editar" />
            </button>
          }
          @if (tiravel()) {
            <button
              app-botao-icone
              tamanho="compacto"
              type="button"
              appConfirmarClique
              #certeza="confirmarClique"
              [direto]="!confirmar()"
              [attr.aria-label]="(certeza.armado() ? 'Tem certeza? ' : '') + 'Tirar ' + nome()"
              (confirmado)="tirar.emit()"
            >
              @if (certeza.armado()) {
                Tem certeza?
              } @else {
                <app-icone nome="excluir" />
              }
            </button>
          }
        </div>
      }
    </div>
    @if (descricao()) {
      <p class="item__descricao">{{ descricao() }}</p>
    }
    <ng-content />
  `,
  styleUrl: "./item-lista.component.scss",
  host: { "[class.item--apagado]": "apagado()" },
})
export class ItemLista {
  readonly nome = input.required<string>();
  readonly etiqueta = input("");
  readonly descricao = input("");
  /** À direita do nome, como o custo em Energia. */
  readonly valor = input("");
  readonly podeEditar = input(false);
  readonly editavel = input(true);
  /** O que a ficha põe sozinha não sai por aqui. */
  readonly tiravel = input(true);
  /** Falso quando tirar abre uma janela que já pergunta. */
  readonly confirmar = input(true);
  /** Não vale agora: coberto por remédio, prótese ou longe do gatilho. */
  readonly apagado = input(false);
  readonly editar = output<void>();
  readonly tirar = output<void>();
}
