import { Component, input, output } from "@angular/core";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";

export interface OpcaoMarca {
  readonly codigo: string;
  readonly rotulo: string;
  readonly ligado: boolean;
  /** O que a opção muda, mostrado na forma de caixas. */
  readonly efeito?: string;
}

/** Opções que ligam e desligam, uma ao lado da outra. Sem nenhuma, não ocupa lugar. */
@Component({
  selector: "app-marcas",
  imports: [Botao, Icone],
  template: `
    @if (opcoes().length > 0) {
      <div class="formulario__grupo" role="group" [attr.aria-label]="rotulo()">
        <span class="formulario__rotulo" aria-hidden="true">{{ rotulo() }}</span>
        @if (caixas()) {
          <div class="marcas__lista">
            @for (opcao of opcoes(); track opcao.codigo) {
              <button
                app-botao
                variante="secundario"
                estilo="texto"
                tamanho="pequeno"
                type="button"
                role="checkbox"
                class="marcas__linha marcar"
                [attr.aria-checked]="opcao.ligado"
                (click)="alternou.emit(opcao.codigo)"
              >
                <span class="marcar__caixa">
                  @if (opcao.ligado) {
                    <app-icone nome="check" />
                  }
                </span>
                <span class="marcas__nome">{{ opcao.rotulo }}</span>
                @if (opcao.efeito) {
                  <span class="marcas__efeito">{{ opcao.efeito }}</span>
                }
              </button>
            }
          </div>
        } @else {
          <div class="convite">
            @for (opcao of opcoes(); track opcao.codigo) {
              <button
                app-botao
                tamanho="pequeno"
                type="button"
                [variante]="opcao.ligado ? 'primario' : 'secundario'"
                [estilo]="opcao.ligado ? undefined : 'contorno'"
                [attr.aria-pressed]="opcao.ligado"
                (click)="alternou.emit(opcao.codigo)"
              >
                {{ opcao.rotulo }}
              </button>
            }
          </div>
        }
      </div>
    }
  `,
  styleUrls: ["../formulario-ficha.scss", "./marcas.component.scss"],
})
export class Marcas {
  readonly rotulo = input.required<string>();
  readonly opcoes = input.required<readonly OpcaoMarca[]>();
  /** Uma por linha, com a caixa de marcar: para não se confundirem com botões. */
  readonly caixas = input(false);
  readonly alternou = output<string>();
}

/** Liga ou desliga um código num conjunto. */
export function alternarCodigo<TCodigo extends string>(
  conjunto: ReadonlySet<TCodigo>, codigo: TCodigo,
): ReadonlySet<TCodigo> {
  const novo = new Set(conjunto);
  if (!novo.delete(codigo)) novo.add(codigo);
  return novo;
}
