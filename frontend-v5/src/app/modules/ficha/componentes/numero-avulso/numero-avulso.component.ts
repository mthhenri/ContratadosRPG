import { Component, computed, inject, input } from "@angular/core";
import {
  escreverFormula, type ContaDto, type ContaFormulaDto,
} from "@contratados-rpg/shared/motores/v5/comum";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { formatarComSinal, formatarNumero } from "../../formatar-numero";
import { ContasAbertasService } from "../conta-aberta/contas-abertas.service";

/** Um número que não é da ficha, como o de uma habilidade ou o dano de um item. Abre a conta. */
@Component({
  selector: "app-numero-avulso",
  imports: [Botao],
  template: `
    <button
      app-botao
      variante="secundario"
      estilo="texto"
      class="numero-ficha"
      type="button"
      aria-haspopup="dialog"
      [attr.aria-label]="titulo() + ': ' + texto() + '. Abrir a conta'"
      (click)="abrir()"
    >
      <span class="numero-ficha__total">{{ texto() }}</span>
    </button>
  `,
  styleUrl: "../numero-ficha/numero-ficha.component.scss",
})
export class NumeroAvulso {
  private readonly contas = inject(ContasAbertasService);

  readonly conta = input.required<ContaDto | ContaFormulaDto>();
  /** O nome da conta aberta. */
  readonly titulo = input.required<string>();
  /** Põe "+" nos positivos, para o que soma em outro número. */
  readonly comSinal = input(false);

  protected readonly texto = computed(() => {
    const conta = this.conta();
    if (!("total" in conta)) return escreverFormula(conta);
    return (this.comSinal() ? formatarComSinal : formatarNumero)(conta.total);
  });

  protected abrir(): void {
    this.contas.abrir({ titulo: this.titulo(), conta: this.conta() });
  }
}
