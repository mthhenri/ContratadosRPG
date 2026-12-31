import { Component, computed, inject } from "@angular/core";
import {
  NumeroAgenteEnum,
  ReacaoEnum,
  TipoDanoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import type { NumeroAlvoDto } from "@contratados-rpg/shared/motores/v5/comum";
import { NOME_TIPO_DANO } from "@contratados-rpg/shared/motores/v5/ficha";

import { Icone, type IconeNome } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { formatarNumero } from "../../formatar-numero";
import { ContasAbertasService } from "../conta-aberta/contas-abertas.service";
import { NumeroFicha } from "../numero-ficha/numero-ficha.component";

/** Defesa, reações e resistências. A reação que uma condição impede aparece riscada. */
@Component({
  selector: "app-defesas",
  imports: [Botao, Cartao, Icone, NumeroFicha, Tooltip],
  templateUrl: "./defesas.component.html",
  styleUrl: "./defesas.component.scss",
})
export class Defesas {
  private readonly store = inject(FichaAgenteStore);
  private readonly contas = inject(ContasAbertasService);

  protected readonly agente = this.store.agente;
  protected readonly formatarNumero = formatarNumero;

  /** A Defesa e as três reações, na mesma fileira. */
  protected readonly quadros = computed(() => {
    const permitidas = this.agente()?.restricoes.reacoes ?? [];
    const reacoes = [
      {
        reacao: ReacaoEnum.ESQUIVAR, nome: "Esquivar", icone: "reacao-esquiva" as const,
        numero: NumeroAgenteEnum.ESQUIVAR,
      },
      {
        reacao: ReacaoEnum.BLOQUEAR, nome: "Bloquear", icone: "reacao-bloqueio" as const,
        numero: NumeroAgenteEnum.BLOQUEAR,
      },
      {
        reacao: ReacaoEnum.RESISTIR, nome: "Resistir", icone: "reacao-resistir" as const,
        numero: NumeroAgenteEnum.RESISTIR,
      },
    ].map(({ reacao, icone, nome, numero }) => ({
      icone, nome, alvo: { numero }, impedida: !permitidas.includes(reacao),
    }));
    return [
      {
        icone: "defesa" as const, nome: "Defesa",
        alvo: { numero: NumeroAgenteEnum.DEFESA }, impedida: false,
      },
      ...reacoes,
    ];
  });
  protected readonly resistencias = computed(() => {
    const fraquezas = this.agente()?.fraquezas ?? {};
    const tipos = Object.values(TipoDanoEnum).map((tipoDano) => ({
      nome: NOME_TIPO_DANO[tipoDano],
      explicacao: `Resistência a ${NOME_TIPO_DANO[tipoDano]}`,
      classe: tipoDano.toLowerCase(),
      icone: `dano-${tipoDano.toLowerCase()}` as IconeNome,
      alvo: { numero: NumeroAgenteEnum.RESISTENCIA_TIPO, tipoDano },
      fraqueza: fraquezas[tipoDano] ?? 0,
    }));
    return [
      ...tipos,
      {
        nome: "Dano", classe: "dano", icone: "dano-geral" as IconeNome,
        explicacao: "Resistência a dano: soma com a de cada tipo, menos a Mental",
        alvo: { numero: NumeroAgenteEnum.RESISTENCIA_DANO }, fraqueza: 0,
      },
    ];
  });

  protected abrir(alvo: NumeroAlvoDto): void {
    this.contas.abrir(alvo);
  }

  protected abrirAparar(): void {
    const conta = this.agente()?.aparar;
    if (conta) this.contas.abrir({ titulo: "Aparar", conta });
  }
}
