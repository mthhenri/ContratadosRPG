import { Component, computed, inject } from "@angular/core";
import { AlcanceEnum, NumeroAgenteEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { Stat, StatValor } from "../../../../shared/ui/stat/stat.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { formatarNumero } from "../../formatar-numero";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { NumeroFicha } from "../numero-ficha/numero-ficha.component";

const NOME_ALCANCE: Readonly<Record<AlcanceEnum, string>> = {
  [AlcanceEnum.CORPO_A_CORPO]: "Corpo a corpo",
  [AlcanceEnum.CURTO]: "Curto",
  [AlcanceEnum.MEDIO]: "Médio",
  [AlcanceEnum.LONGO]: "Longo",
  [AlcanceEnum.LONGINQUO]: "Longínquo",
};

/** O resto do que se consulta em jogo: movimento, Iniciativa, percepção, DT e inventário. */
@Component({
  selector: "app-numeros-jogo",
  imports: [AvisoFicha, Cartao, NumeroFicha, Stat, StatValor],
  templateUrl: "./numeros-jogo.component.html",
  styleUrl: "./numeros-jogo.component.scss",
})
export class NumerosJogo {
  protected readonly agente = inject(FichaAgenteStore).agente;
  protected readonly formatarNumero = formatarNumero;

  protected readonly DESLOCAMENTO = { numero: NumeroAgenteEnum.DESLOCAMENTO };
  protected readonly DADOS_INICIATIVA = { numero: NumeroAgenteEnum.DADOS_INICIATIVA };
  protected readonly VALOR_INICIATIVA = { numero: NumeroAgenteEnum.VALOR_INICIATIVA };
  protected readonly DT_PERSONAGEM = { numero: NumeroAgenteEnum.DT_PERSONAGEM };
  protected readonly INVENTARIO = { numero: NumeroAgenteEnum.INVENTARIO };

  protected readonly percepcao = computed(() => {
    const percepcao = this.agente()?.percepcao;
    if (!percepcao) return null;
    const { area, visao, audicao } = percepcao;
    return {
      area: NOME_ALCANCE[area],
      nota: `Visão: ${visao ? NOME_ALCANCE[visao].toLowerCase() : "nenhuma"}. `
        + `Audição: ${audicao ? NOME_ALCANCE[audicao].toLowerCase() : "nenhuma"}.`,
    };
  });
  protected readonly notaIniciativa = computed(() => {
    const agente = this.agente();
    if (!agente) return "";
    if (agente.agePorUltimo) return "Age por último";
    const vezes = agente.rerolagensIniciativa;
    if (vezes === 0) return "Sem rerolagem";
    return vezes === 1 ? "Rerola 1 dado" : `Rerola até ${vezes} dados`;
  });
  /** O que as condições tiram do turno, em uma frase. */
  protected readonly restricoes = computed(() => {
    const restricoes = this.agente()?.restricoes;
    if (!restricoes) return "";
    const { acoes, podeAtacar, podeSeDeslocar, podeMirar } = restricoes;
    if (acoes === 0) return "As condições não deixam o agente agir.";
    const impedidas = [
      !podeAtacar && "atacar", !podeSeDeslocar && "se deslocar", !podeMirar && "Mirar",
    ].filter(Boolean);
    return [
      acoes === 1 && "Só uma ação no turno.",
      impedidas.length > 0 && `Não pode ${impedidas.join(", ")}.`,
    ].filter(Boolean).join(" ");
  });
}
