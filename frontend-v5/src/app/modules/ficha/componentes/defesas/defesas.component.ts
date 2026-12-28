import { Component, computed, inject } from "@angular/core";
import {
  NumeroAgenteEnum,
  ReacaoEnum,
  TipoDanoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import { NOME_TIPO_DANO } from "@contratados-rpg/shared/motores/v5/ficha";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { Stat, StatValor } from "../../../../shared/ui/stat/stat.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { formatarNumero } from "../../formatar-numero";
import { ContasAbertasService } from "../conta-aberta/contas-abertas.service";
import { NumeroFicha } from "../numero-ficha/numero-ficha.component";

/** Defesa, reações e resistências. A reação que uma condição impede aparece riscada. */
@Component({
  selector: "app-defesas",
  imports: [Botao, Cartao, NumeroFicha, Stat, StatValor],
  templateUrl: "./defesas.component.html",
  styleUrl: "./defesas.component.scss",
})
export class Defesas {
  private readonly store = inject(FichaAgenteStore);
  private readonly contas = inject(ContasAbertasService);

  protected readonly agente = this.store.agente;
  protected readonly DEFESA = { numero: NumeroAgenteEnum.DEFESA };
  protected readonly RESISTENCIA_DANO = { numero: NumeroAgenteEnum.RESISTENCIA_DANO };
  protected readonly formatarNumero = formatarNumero;

  protected readonly reacoes = computed(() => {
    const permitidas = this.agente()?.restricoes.reacoes ?? [];
    return [
      { reacao: ReacaoEnum.ESQUIVAR, nome: "Esquivar", numero: NumeroAgenteEnum.ESQUIVAR },
      { reacao: ReacaoEnum.BLOQUEAR, nome: "Bloquear", numero: NumeroAgenteEnum.BLOQUEAR },
      { reacao: ReacaoEnum.RESISTIR, nome: "Resistir", numero: NumeroAgenteEnum.RESISTIR },
    ].map(({ reacao, nome, numero }) => ({
      nome, alvo: { numero }, impedida: !permitidas.includes(reacao),
    }));
  });
  protected readonly resistencias = computed(() => {
    const fraquezas = this.agente()?.fraquezas ?? {};
    return Object.values(TipoDanoEnum).map((tipoDano) => ({
      nome: NOME_TIPO_DANO[tipoDano],
      classe: tipoDano.toLowerCase(),
      alvo: { numero: NumeroAgenteEnum.RESISTENCIA_TIPO, tipoDano },
      fraqueza: fraquezas[tipoDano] ?? 0,
    }));
  });

  protected abrirAparar(): void {
    const conta = this.agente()?.aparar;
    if (conta) this.contas.abrir({ titulo: "Aparar", conta });
  }
}
