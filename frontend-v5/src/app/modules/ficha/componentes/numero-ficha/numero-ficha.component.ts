import { Component, computed, inject, input } from "@angular/core";
import type { NumeroAlvoDto } from "@contratados-rpg/shared/motores/v5/comum";
import { nomearNumero, obterContaNumero } from "@contratados-rpg/shared/motores/v5/ficha";
import { montarIdAjuste } from "@contratados-rpg/shared/motores/v5/gravacao";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { formatarAjuste, formatarComSinal, formatarNumero } from "../../formatar-numero";
import { ContasAbertasService } from "../conta-aberta/contas-abertas.service";

/**
 * Um número calculado da ficha, que abre a própria conta (m13-07). Com ajuste na mão, mostra a
 * regra e a diferença ao lado: "90 (100 − 10)". Herda a letra de quem o usa.
 */
@Component({
  selector: "app-numero-ficha",
  imports: [Botao],
  templateUrl: "./numero-ficha.component.html",
  styleUrl: "./numero-ficha.component.scss",
})
export class NumeroFicha {
  private readonly store = inject(FichaAgenteStore);
  private readonly contas = inject(ContasAbertasService);

  readonly alvo = input.required<NumeroAlvoDto>();
  /** Põe "+" nos positivos, para números que somam num teste. */
  readonly comSinal = input(false);
  /** Unidade depois do número, como "m". */
  readonly unidade = input("");
  /** Só o número, sem abrir a conta: para quem já tem um botão por cima. */
  readonly leitura = input(false);

  protected readonly vista = computed(() => {
    const agente = this.store.agente();
    const alvo = this.alvo();
    const conta = agente && obterContaNumero(agente, alvo);
    if (!conta) return null;
    const id = montarIdAjuste(alvo);
    const diferenca = this.store.ficha()?.ajustes.find((item) => item.id === id)?.diferenca ?? 0;
    const total = (this.comSinal() ? formatarComSinal : formatarNumero)(conta.total);
    const ajuste = diferenca === 0 ? "" : formatarAjuste(conta.total - diferenca, diferenca);
    const lido = `${nomearNumero(alvo)}: ${total}${this.unidade()}`;
    return {
      total,
      ajuste,
      rotulo: `${lido}${ajuste ? `, ajustado na mão, ${ajuste}` : ""}. Abrir a conta`,
    };
  });

  protected abrir(): void {
    this.contas.abrir(this.alvo());
  }
}
