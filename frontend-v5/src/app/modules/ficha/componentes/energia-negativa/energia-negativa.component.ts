import { Component, computed, inject } from "@angular/core";
import { PenalidadeEnergiaEnum } from "@contratados-rpg/shared/motores/v5/enums";
import {
  contarFaixasNegativas,
  listarCondicoesPenalidades,
  PENALIDADES_ENERGIA,
} from "@contratados-rpg/shared/motores/v5/saude";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { Escolha } from "../escolha/escolha.component";
import { ItemLista } from "../item-lista/item-lista.component";
import { PainelLista } from "../painel-lista/painel-lista.component";

const PENALIDADES = Object.values(PenalidadeEnergiaEnum);

/** As faixas de Energia negativa, cada uma com a penalidade que saiu no 1D12. */
@Component({
  selector: "app-energia-negativa",
  imports: [AvisoFicha, Botao, Escolha, ItemLista, PainelLista],
  templateUrl: "./energia-negativa.component.html",
  styleUrl: "./energia-negativa.component.scss",
})
export class EnergiaNegativa {
  private readonly store = inject(FichaAgenteStore);

  protected readonly podeEditar = this.store.podeEditar;
  private readonly penalidades = computed(
    () => this.store.ficha()?.estado.penalidadesEnergia ?? [],
  );
  private readonly faixas = computed(() => {
    const [agente, ficha] = [this.store.agente(), this.store.ficha()];
    if (!agente || !ficha) return 0;
    const { nivel } = ficha.escolhas;
    return contarFaixasNegativas({ energiaAtual: agente.energiaAtual, nivel });
  });
  protected readonly vista = computed(() => {
    const penalidades = this.penalidades();
    const faixas = this.faixas();
    const tamanho = this.store.agente()?.faixaEnergiaNegativa ?? 0;
    if (faixas === 0 && penalidades.length === 0) return null;
    return {
      faltam: Math.max(0, faixas - penalidades.length),
      sobra: penalidades.length > faixas ? penalidades.at(-1)! : null,
      contagem: String(penalidades.length),
      tamanho,
      itens: penalidades.map(({ id, penalidade }, indice) => ({
        id,
        faixa: `Faixa de −${tamanho * (indice + 1)}`,
        ...PENALIDADES_ENERGIA[penalidade],
      })),
    };
  });
  /** Repetir uma que é condição pede outra rolagem; a opção continua lá. */
  protected readonly opcoes = computed(() => {
    const tem = new Set(this.penalidades().map(({ penalidade }) => penalidade));
    return PENALIDADES.map((penalidade, indice) => {
      const repete = tem.has(penalidade) && listarCondicoesPenalidades([penalidade]).length > 0;
      const { nome } = PENALIDADES_ENERGIA[penalidade];
      return {
        valor: penalidade,
        rotulo: `${indice + 1}. ${nome}${repete ? " (já tem: role de novo)" : ""}`,
      };
    });
  });

  protected nomear(penalidade: PenalidadeEnergiaEnum): string {
    return PENALIDADES_ENERGIA[penalidade].nome;
  }

  protected por(penalidade: string): void {
    this.store.mudar({
      tipo: "POR", parte: "estado.penalidadesEnergia",
      elemento: { id: crypto.randomUUID(), penalidade } as { id: string },
    });
  }

  protected tirar(id: string): void {
    this.store.mudar({ tipo: "TIRAR", parte: "estado.penalidadesEnergia", id });
  }
}
