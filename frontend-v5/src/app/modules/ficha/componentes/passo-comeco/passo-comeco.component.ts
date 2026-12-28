import { Component, computed, inject } from "@angular/core";
import { NIVEL_MAXIMO, type PontosHerdadosDto } from "@contratados-rpg/shared/motores/v5/atributos";
import {
  INSTRUTOR_MAXIMO, obterPatente, TREINAMENTO_MAXIMO,
} from "@contratados-rpg/shared/motores/v5/carreira";
import {
  ComecoAgenteEnum, SituacaoNovoAgenteEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import type { MembroEsquadraoDto } from "@contratados-rpg/shared/motores/v5/criacao";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { SegmentadoItem } from "../../../../shared/ui/segmentado/segmentado-item.component";
import { Segmentado } from "../../../../shared/ui/segmentado/segmentado.component";
import { Stat, StatValor } from "../../../../shared/ui/stat/stat.component";
import { StepInput } from "../../../../shared/ui/stepper/step-input.component";
import { formatarDinheiro } from "../../formatar-numero";
import { RascunhoAgenteStore } from "../../rascunho-agente.store";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { Escolha } from "../escolha/escolha.component";
import { NumeroDigitado } from "../numero-digitado/numero-digitado.component";

const TEXTOS: Readonly<Record<ComecoAgenteEnum, string>> = {
  [ComecoAgenteEnum.ZERO]: "O agente começa no Nível 0, como os colegas.",
  [ComecoAgenteEnum.ESQUADRAO]: "O Nível é a média do esquadrão menos 1. O Prestígio é a média "
    + "com uma redução, que depende do motivo. Conte só os membros ativos, sem quem está saindo.",
  [ComecoAgenteEnum.ESCOLHIDO]: "O Mestre diz com que Nível e Prestígio o agente entra.",
};

/** De onde o agente vem: o que decide o Nível, o Prestígio e o que o antecessor deixou. */
@Component({
  selector: "app-passo-comeco",
  imports: [
    AvisoFicha, Botao, BotaoIcone, Cartao, Escolha, Icone, NumeroDigitado, Segmentado,
    SegmentadoItem, Stat, StatValor, StepInput,
  ],
  templateUrl: "./passo-comeco.component.html",
  styleUrls: ["../formulario-ficha.scss", "./passo-comeco.component.scss"],
})
export class PassoComeco {
  protected readonly store = inject(RascunhoAgenteStore);

  protected readonly NIVEL_MAXIMO = NIVEL_MAXIMO;
  protected readonly HERDADOS = [
    { campo: "treinamento", nome: "Pontos do Treinamento", maximo: TREINAMENTO_MAXIMO },
    { campo: "instrutor", nome: "Pontos do Instrutor de Esquadrão", maximo: INSTRUTOR_MAXIMO },
  ] as const;
  protected readonly COMECOS = [
    { valor: ComecoAgenteEnum.ZERO, rotulo: "Do zero" },
    { valor: ComecoAgenteEnum.ESQUADRAO, rotulo: "Num esquadrão" },
    { valor: ComecoAgenteEnum.ESCOLHIDO, rotulo: "Escolher" },
  ];
  protected readonly SITUACOES = [
    {
      valor: SituacaoNovoAgenteEnum.MORTE_OU_INICIO,
      rotulo: "Morte de um agente ou jogador novo",
    },
    { valor: SituacaoNovoAgenteEnum.APOSENTADORIA, rotulo: "Aposentadoria de um agente" },
    {
      valor: SituacaoNovoAgenteEnum.CONTENCAO, rotulo: "Contenção ou extermínio de um Experimento",
    },
  ];

  protected readonly criacao = this.store.criacao;
  protected readonly doZero = computed(() => this.criacao().comeco === ComecoAgenteEnum.ZERO);
  protected readonly noEsquadrao = computed(
    () => this.criacao().comeco === ComecoAgenteEnum.ESQUADRAO,
  );
  protected readonly texto = computed(() => TEXTOS[this.criacao().comeco]);
  protected readonly resultado = computed(() => {
    const { amaldicoado, nivel, patente, prestigio } = this.store.calculada();
    return { amaldicoado, nivel, prestigio, patente: obterPatente(patente).nome };
  });
  protected readonly bonus = computed(() => {
    const { parcelas } = this.store.calculada().dinheiro;
    const bonus = parcelas.find(({ origem }) => origem === "Bônus Monetário");
    return formatarDinheiro(bonus?.valor ?? 0);
  });

  /** Quem passa a escolher parte do que a conta já dava. */
  protected comecar(comeco: ComecoAgenteEnum): void {
    const { nivel, prestigio } = this.store.calculada();
    this.store.mudarCriacao({
      comeco,
      ...(comeco === ComecoAgenteEnum.ESCOLHIDO && !this.escolhendo()
        && { escolhido: { nivel, prestigio } }),
    });
  }

  protected escolherSituacao(situacao: string): void {
    this.store.mudarCriacao({ situacao: situacao as SituacaoNovoAgenteEnum });
  }

  protected herdar(campo: keyof PontosHerdadosDto, pontos: number): void {
    this.store.mudarCriacao({
      pontosHerdados: { ...this.criacao().pontosHerdados, [campo]: pontos },
    });
  }

  protected escolher(campos: Partial<MembroEsquadraoDto>): void {
    this.store.mudarCriacao({ escolhido: { ...this.criacao().escolhido, ...campos } });
  }

  /** O colega novo repete o último, que costuma ser parecido. */
  protected porColega(): void {
    const { esquadrao } = this.criacao();
    this.store.mudarCriacao({
      esquadrao: [...esquadrao, esquadrao.at(-1) ?? { nivel: 0, prestigio: 0 }],
    });
  }

  protected mudarColega(indice: number, campos: Partial<MembroEsquadraoDto>): void {
    this.store.mudarCriacao({
      esquadrao: this.criacao().esquadrao.map((colega, posicao) =>
        (posicao === indice ? { ...colega, ...campos } : colega)),
    });
  }

  protected tirarColega(indice: number): void {
    this.store.mudarCriacao({
      esquadrao: this.criacao().esquadrao.filter((_, posicao) => posicao !== indice),
    });
  }

  private escolhendo(): boolean {
    return this.criacao().comeco === ComecoAgenteEnum.ESCOLHIDO;
  }
}
