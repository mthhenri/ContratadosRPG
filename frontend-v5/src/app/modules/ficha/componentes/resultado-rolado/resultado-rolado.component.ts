import { Component, computed, input, output } from "@angular/core";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { formatarNumero } from "../../formatar-numero";
import type { DadoNaMesa } from "../dados-rolados/dados-rolados.component";

/** Os dados de uma parte da rolagem: a arma, o furtivo ou um Dom. */
export interface GrupoRolado {
  readonly nome?: string;
  readonly dados: readonly DadoNaMesa[];
  readonly fixo: number;
  /** Os dados que respondem ao toque. */
  readonly tocaveis?: ReadonlySet<number> | null;
}

/** O resultado como no cartão da cópia: o total grande, o nome e os dados que saíram. */
@Component({
  selector: "app-resultado-rolado",
  imports: [Botao],
  template: `
    <strong class="resultado__total" [class.resultado__total--critico]="critico()">
      {{ escrito() }}
    </strong>
    <div class="resultado__dito">
      <p class="resultado__nome">
        <b>{{ titulo() }}</b>
        @if (critico()) {
          <span class="resultado__critico">Crítico</span>
        }
      </p>
      @for (grupo of linhas(); track $index; let parte = $index) {
        <p class="resultado__dados">
          @if (grupo.nome) {
            <span>{{ grupo.nome }}</span>
          }
          @for (dado of grupo.dados; track $index; let indice = $index) {
            @if (grupo.tocaveis?.has(indice)) {
              <button
                app-botao
                variante="secundario"
                type="button"
                class="resultado__dado resultado__dado--toque"
                [attr.aria-label]="acao() + ' ' + dado.valor + ' em D' + dado.faces"
                (click)="tocou.emit({ parte, dado: indice })"
              >
                {{ dado.valor }}
              </button>
            } @else {
              <span
                class="resultado__dado"
                [class.resultado__dado--vale]="!dado.descartado"
                [attr.aria-label]="dado.valor + (dado.descartado ? ', não vale' : '')"
              >
                {{ dado.valor }}
              </span>
            }
          }
          <em>{{ grupo.formula }}</em>
        </p>
      }
    </div>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: var(--space-16);
      // O lugar do fechar, no canto do cartão.
      padding-right: 36px;
    }

    .resultado__total {
      flex: none;
      min-width: 54px;
      text-align: center;
      font: 900 46px/1 var(--font-titulo);
      color: var(--text);

      &--critico {
        color: var(--vida-texto);
      }
    }

    .resultado__dito {
      min-width: 0;

      p {
        margin: 0;
      }
    }

    .resultado__nome {
      font: 400 15px/1.35 var(--font-sans);
      color: var(--text-mute);

      b {
        margin-right: var(--space-8);
        font-size: 16px;
        color: var(--text);
      }
    }

    .resultado__critico {
      font-weight: 700;
      color: var(--vida-texto);
    }

    .resultado__dados {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-4);
      margin-top: 3px;
      font: 400 14px/1.3 var(--font-sans);
      color: var(--text-mute);

      em {
        margin-left: 5px;
        font-style: normal;
      }
    }

    .resultado__dado {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 26px;
      height: 26px;
      padding: 0 var(--space-4);
      border-radius: var(--radius-control);
      background: var(--surface-2);
      font: 500 14px var(--font-sans);
      color: var(--text-mute);

      &--vale {
        background: var(--text);
        color: var(--surface);
        font-weight: 600;
      }

      &--toque {
        min-width: 32px;
        height: 32px;
        border: 1px dashed var(--accent);
        color: var(--text);
      }
    }
  `,
  host: { role: "status" },
})
export class ResultadoRolado {
  readonly titulo = input.required<string>();
  readonly total = input.required<number>();
  readonly grupos = input.required<readonly GrupoRolado[]>();
  readonly critico = input(false);
  /** O que o toque faz, para o leitor de tela. */
  readonly acao = input("Rerolar");
  readonly tocou = output<{ readonly parte: number; readonly dado: number }>();

  protected readonly escrito = computed(() => formatarNumero(this.total()));
  protected readonly linhas = computed(() => this.grupos().map((grupo) => {
    const faces = new Map<number, number>();
    for (const dado of grupo.dados) faces.set(dado.faces, (faces.get(dado.faces) ?? 0) + 1);
    const dados = [...faces].map(([lados, quantos]) => `${quantos}D${lados}`).join(" + ");
    const sinal = grupo.fixo > 0 ? "+" : "−";
    const fixo = grupo.fixo === 0 ? "" : ` ${sinal}${formatarNumero(Math.abs(grupo.fixo))}`;
    return { ...grupo, formula: dados + fixo };
  }));
}
