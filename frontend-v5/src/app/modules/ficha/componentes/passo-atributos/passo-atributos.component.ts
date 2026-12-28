import { NgTemplateOutlet } from "@angular/common";
import { Component, computed, inject } from "@angular/core";
import {
  ATRIBUTOS_FISICOS,
  ATRIBUTOS_MENTAIS,
  converterAtributoEmDados,
  NOME_ATRIBUTO,
  TETO_ATRIBUTO,
} from "@contratados-rpg/shared/motores/v5/atributos";
import type { PontosGastosDto } from "@contratados-rpg/shared/motores/v5/criacao";
import {
  CriterioRolagemEnum, PassoCriacaoEnum, type AtributoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import { montarRolagemTeste } from "@contratados-rpg/shared/motores/v5/testes";

import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { StepInput } from "../../../../shared/ui/stepper/step-input.component";
import { RascunhoAgenteStore } from "../../rascunho-agente.store";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { Maestria } from "../maestria/maestria.component";

/** Em que parte os pontos entram. */
type Etapa = "CRIACAO" | "NIVEIS";

const GRUPOS = [
  { nome: "Físicos", atributos: ATRIBUTOS_FISICOS },
  { nome: "Mentais", atributos: ATRIBUTOS_MENTAIS },
];

function escreverPontos({ usados, total }: PontosGastosDto): string {
  return `${usados} de ${total} ${total === 1 ? "ponto" : "pontos"}`;
}

function escreverDados(atributo: number): string {
  const { criterio, quantidade } = montarRolagemTeste(converterAtributoEmDados(atributo));
  return `${quantidade}D20${criterio === CriterioRolagemEnum.PIOR ? ", o pior" : ""}`;
}

/** Os pontos da criação e, acima do Nível 0, os que os Níveis deram, cada um na sua conta. */
@Component({
  selector: "app-passo-atributos",
  imports: [AvisoFicha, Cartao, Maestria, NgTemplateOutlet, StepInput],
  templateUrl: "./passo-atributos.component.html",
  styleUrls: ["../formulario-ficha.scss", "./passo-atributos.component.scss"],
})
export class PassoAtributos {
  private readonly store = inject(RascunhoAgenteStore);

  protected readonly TETO_ATRIBUTO = TETO_ATRIBUTO;
  protected readonly nivel = computed(() => this.store.calculada().nivel);
  protected readonly livres = computed(() => escreverPontos(this.store.calculada().pontosLivres));
  protected readonly dosNiveis = computed(
    () => escreverPontos(this.store.calculada().pontosNiveis),
  );
  protected readonly avisos = computed(() => this.store.pendencias()
    .filter(({ passo }) => passo === PassoCriacaoEnum.ATRIBUTOS)
    .map(({ texto }) => texto).join(" "));
  /** Só quem chega a 6 pode ter uma, e quem já a escolheu precisa poder tirar. */
  protected readonly comMaestria = computed(() => {
    const escolhas = this.store.ficha()?.escolhas;
    return escolhas !== undefined && (escolhas.maestria !== null
      || Object.values(escolhas.atributos).some((pontos) => pontos >= TETO_ATRIBUTO));
  });

  protected readonly criacao = computed(() => this.montar("CRIACAO"));
  protected readonly niveis = computed(() => (this.nivel() > 0 || this.gastouNosNiveis()
    ? this.montar("NIVEIS") : null));

  protected mudar(etapa: Etapa, atributo: AtributoEnum, valor: number): void {
    const { atributos, atributosCriacao } = this.store.calculada();
    const campo = etapa === "CRIACAO" ? "pontosLivres" : "pontosNiveis";
    const diferenca = valor - (etapa === "CRIACAO" ? atributosCriacao : atributos)[atributo];
    if (diferenca === 0) return;
    const pontos = this.store.criacao()[campo];
    this.store.mudarCriacao({
      [campo]: { ...pontos, [atributo]: pontos[atributo] + diferenca },
    });
  }

  private gastouNosNiveis(): boolean {
    return this.store.calculada().pontosNiveis.usados > 0;
  }

  private montar(etapa: Etapa) {
    const { atributos, atributosCriacao, bonus } = this.store.calculada();
    const naCriacao = etapa === "CRIACAO";
    return {
      etapa,
      grupos: GRUPOS.map(({ nome, atributos: doGrupo }) => ({
        nome,
        ladrilhos: doGrupo.map((atributo) => {
          const valor = (naCriacao ? atributosCriacao : atributos)[atributo];
          const doArquetipo = bonus.filter((item) => item === atributo).length;
          return {
            atributo, valor,
            nome: NOME_ATRIBUTO[atributo],
            minimo: naCriacao ? 0 : atributosCriacao[atributo],
            dados: escreverDados(valor),
            nota: naCriacao
              ? doArquetipo > 0 ? `+${doArquetipo} da classe` : ""
              : `Criação: ${atributosCriacao[atributo]}`,
          };
        }),
      })),
    };
  }
}
