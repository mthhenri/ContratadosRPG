import { Component, input, output } from "@angular/core";

import { Botao } from "../../../../shared/ui/botao/botao.component";

export interface OpcaoMarca {
  readonly codigo: string;
  readonly rotulo: string;
  readonly ligado: boolean;
}

/** Opções que ligam e desligam, uma ao lado da outra. Sem nenhuma, não ocupa lugar. */
@Component({
  selector: "app-marcas",
  imports: [Botao],
  template: `
    @if (opcoes().length > 0) {
      <div class="formulario__grupo" role="group" [attr.aria-label]="rotulo()">
        <span class="formulario__rotulo" aria-hidden="true">{{ rotulo() }}</span>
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
      </div>
    }
  `,
  styleUrl: "../formulario-ficha.scss",
})
export class Marcas {
  readonly rotulo = input.required<string>();
  readonly opcoes = input.required<readonly OpcaoMarca[]>();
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
