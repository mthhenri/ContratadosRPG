import { Component, computed, input, output } from "@angular/core";
import type { TesteRoladoDto } from "@contratados-rpg/shared/motores/v5/rolagem";

import { Icone, type IconeNome } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { formatarNumero } from "../../formatar-numero";

/** Um dado que já saiu, na mesa da ficha. */
export interface DadoNaMesa {
  readonly faces: number;
  readonly valor: number;
  /** Não é o que vale. */
  readonly descartado?: boolean;
  /** Já foi trocado por outro resultado. */
  readonly rerolado?: boolean;
}

const COM_SILHUETA: ReadonlySet<number> = new Set([2, 3, 4, 6, 8, 10, 12, 20, 100]);

/** Os D20 de um teste: só um deles vale. */
export function listarDadosTeste(teste: TesteRoladoDto): readonly DadoNaMesa[] {
  const vale = teste.rolados.indexOf(teste.dado);
  return teste.rolados.map((valor, indice) => ({ faces: 20, valor, descartado: indice !== vale }));
}

/** O resultado de uma rolagem: o total, os dados e o valor fixo. Um dado pode ser tocado. */
@Component({
  selector: "app-dados-rolados",
  imports: [Botao, Icone],
  templateUrl: "./dados-rolados.component.html",
  styleUrl: "./dados-rolados.component.scss",
  host: { role: "status" },
})
export class DadosRolados {
  readonly dados = input.required<readonly DadoNaMesa[]>();
  readonly fixo = input(0);
  /** `null` quando os dados não se somam. */
  readonly total = input<number | null>(null);
  readonly critico = input(false);
  readonly rotulo = input("Total");
  /** Os que respondem ao toque; `null` quando a rolagem é só para ler. */
  readonly tocaveis = input<ReadonlySet<number> | null>(null);
  readonly marcados = input<ReadonlySet<number>>(new Set());
  /** O que o toque faz, para o leitor de tela: "Rerolar". */
  readonly acao = input("Rerolar");
  readonly tocou = output<number>();

  protected readonly linhas = computed(() => this.dados().map((dado, indice) => ({
    ...dado,
    indice,
    icone: COM_SILHUETA.has(dado.faces) ? `d${dado.faces}` as IconeNome : null,
    tocavel: this.tocaveis()?.has(indice) ?? false,
    marcado: this.marcados().has(indice),
  })));
  protected readonly textoTotal = computed(() => {
    const total = this.total();
    return total === null ? "" : formatarNumero(total);
  });
  protected readonly textoFixo = computed(() => {
    const fixo = this.fixo();
    return fixo === 0 ? "" : `${fixo > 0 ? "+" : "−"} ${formatarNumero(Math.abs(fixo))}`;
  });
}
