import { Component, computed, inject, signal } from "@angular/core";
import {
  ATRIBUTOS, ATRIBUTOS_FISICOS, ATRIBUTOS_MENTAIS, NOME_ATRIBUTO,
} from "@contratados-rpg/shared/motores/v5/atributos";
import {
  type AtributoEnum,
  DesvantagemProteseEnum,
  GrauLesaoEnum,
  TipoProteseEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import {
  adicionarLesao,
  calcularCustoProtese,
  calcularLesaoGolpe,
  contarMortaisAtivas,
  DESVANTAGENS_PROTESE,
  EFEITO_LESAO,
  GRAUS_LESAO,
  type LesaoDto,
  LIMITE_LESOES_MORTAIS,
  NOME_LESAO,
  NOME_PROTESE,
  obterEfeitoLesao,
  obterGrauVigente,
  type ProteseDto,
} from "@contratados-rpg/shared/motores/v5/estado";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { Opcao } from "../../../../shared/ui/opcao/opcao.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { formatarNumero } from "../../formatar-numero";
import { listarMudancasLesao } from "../../lesoes-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { Escolha } from "../escolha/escolha.component";
import { ItemLista } from "../item-lista/item-lista.component";
import { PainelLista } from "../painel-lista/painel-lista.component";

const SEM_PROTESE = "SEM_PROTESE";
/** O nome curto do cartão de cada grau e o limiar de golpe dele. */
const CARTAO_GRAU = {
  [GrauLesaoEnum.LEVE]: { curto: "Leve", golpe: "leve" },
  [GrauLesaoEnum.GRAVE]: { curto: "Grave", golpe: "grave" },
  [GrauLesaoEnum.MORTAL]: { curto: "Mortal", golpe: "mortal" },
} as const;
const opcoesAtributo = (atributos: readonly AtributoEnum[]) =>
  atributos.map((valor) => ({ valor, rotulo: NOME_ATRIBUTO[valor] }));

/** As lesões do agente, com a prótese de cada uma e a evolução de grau. */
@Component({
  selector: "app-lesoes",
  imports: [AvisoFicha, Botao, Escolha, ItemLista, Modal, Opcao, PainelLista],
  templateUrl: "./lesoes.component.html",
  styleUrl: "../formulario-ficha.scss",
})
export class Lesoes {
  private readonly store = inject(FichaAgenteStore);

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly NOME_LESAO = NOME_LESAO;
  protected readonly EFEITO_LESAO = EFEITO_LESAO;
  protected readonly QUEBRADICA = DesvantagemProteseEnum.QUEBRADICA;
  protected readonly CONVERSAO = TipoProteseEnum.CONVERSAO;
  protected readonly DESVANTAGENS = DESVANTAGENS_PROTESE;
  protected readonly LIMITE_MORTAIS = LIMITE_LESOES_MORTAIS;
  protected readonly GRAUS = GRAUS_LESAO
    .map((grau) => ({ valor: grau, ...CARTAO_GRAU[grau] }));
  protected readonly GRUPOS_ATRIBUTOS = [
    { rotulo: "Atributo físico (dano comum)", opcoes: opcoesAtributo(ATRIBUTOS_FISICOS) },
    { rotulo: "Atributo mental (dano Mental)", opcoes: opcoesAtributo(ATRIBUTOS_MENTAIS) },
  ];
  protected readonly OPCOES_DESVANTAGEM = Object.values(DesvantagemProteseEnum)
    .map((valor) => ({ valor, rotulo: DESVANTAGENS_PROTESE[valor].nome }));

  private readonly lesoes = computed<readonly LesaoDto[]>(
    () => this.store.ficha()?.estado.lesoes ?? [],
  );
  protected readonly contagem = computed(() => String(this.lesoes().length));
  /** O menor dano de um golpe que causa cada grau, pela Vida máxima de agora. */
  protected readonly golpes = computed(() => {
    const vidaMaxima = this.store.agente()?.vidaMaxima.total;
    if (!vidaMaxima) return null;
    let dano = 0;
    const achar = (grau: GrauLesaoEnum) => {
      while (calcularLesaoGolpe({ dano, vidaMaxima }) !== grau) dano++;
      return dano;
    };
    return {
      leve: achar(GrauLesaoEnum.LEVE),
      grave: achar(GrauLesaoEnum.GRAVE),
      mortal: achar(GrauLesaoEnum.MORTAL),
    };
  });
  protected readonly incapacitado = computed(
    () => contarMortaisAtivas(this.lesoes()) >= LIMITE_LESOES_MORTAIS,
  );
  protected readonly linhas = computed(() => this.lesoes().map((lesao) => ({
    lesao,
    nome: `${NOME_LESAO[lesao.grau]} em ${NOME_ATRIBUTO[lesao.atributo]}`,
    etiqueta: this.descreverProtese(lesao.protese),
    efeito: this.descreverEfeito(lesao),
    apagada: this.estaApagada(lesao),
    quebravel: lesao.protese?.desvantagem === DesvantagemProteseEnum.QUEBRADICA,
  })));

  /** A lesão nova do formulário; `null` com ele fechado. */
  protected readonly nova = signal<Pick<LesaoDto, "atributo" | "grau"> | null>(null);
  /** No que a nova vira ao se juntar às que o agente já tem, quando ela muda de grau. */
  protected readonly evolucao = computed(() => {
    const nova = this.nova();
    if (!nova) return null;
    const antes = this.lesoes();
    const depois = adicionarLesao(antes, { id: "nova", ...nova });
    const final = depois.find(({ id }) => id === "nova");
    if (!final || final.grau === nova.grau) return null;
    const perdeProtese = antes.some((lesao) => lesao.protese && !depois.includes(lesao));
    return `${NOME_ATRIBUTO[nova.atributo]} já tem uma ${NOME_LESAO[nova.grau]}: as duas viram uma `
      + `${NOME_LESAO[final.grau]}${perdeProtese ? ", e a prótese da antiga se perde" : ""}.`;
  });

  /** A lesão que o formulário da prótese muda. */
  protected readonly tratada = signal<LesaoDto | null>(null);
  protected readonly opcoesProtese = computed(() => {
    const grau = this.tratada()?.grau;
    if (!grau) return [];
    return [
      { valor: SEM_PROTESE, rotulo: "Sem prótese" },
      ...Object.values(TipoProteseEnum).flatMap((tipo) => {
        const custo = calcularCustoProtese({ grau, tipo });
        return custo === null
          ? [] : [{ valor: tipo, rotulo: `${NOME_PROTESE[tipo]} (D$ ${formatarNumero(custo)})` }];
      }),
    ];
  });

  protected abrirNova(): void {
    this.nova.set({ atributo: ATRIBUTOS[0], grau: GrauLesaoEnum.LEVE });
  }

  protected escolherAtributo(atributo: AtributoEnum): void {
    this.nova.update((nova) => nova && { ...nova, atributo });
  }

  protected escolherGrau(grau: GrauLesaoEnum): void {
    this.nova.update((nova) => nova && { ...nova, grau });
  }

  protected adicionar(evento: Event): void {
    evento.preventDefault();
    const nova = this.nova();
    if (!nova) return;
    this.store.mudar(...listarMudancasLesao(this.lesoes(), nova));
    this.nova.set(null);
  }

  protected tirar({ id }: LesaoDto): void {
    this.store.mudar({ tipo: "TIRAR", parte: "estado.lesoes", id });
  }

  protected escolherProtese(tipo: string): void {
    this.tratada.update((lesao) => lesao && {
      ...lesao,
      protese: tipo === SEM_PROTESE ? undefined : {
        tipo: tipo as TipoProteseEnum,
        ...(tipo === TipoProteseEnum.CONVERSAO && { desvantagem: DesvantagemProteseEnum.PESADA }),
      },
    });
  }

  protected escolherDesvantagem(desvantagem: string): void {
    this.tratada.update((lesao) => lesao && {
      ...lesao,
      protese: {
        tipo: TipoProteseEnum.CONVERSAO, desvantagem: desvantagem as DesvantagemProteseEnum,
      },
    });
  }

  protected salvarProtese(evento: Event): void {
    evento.preventDefault();
    const lesao = this.tratada();
    if (!lesao) return;
    this.alterar(lesao, { protese: lesao.protese ?? null });
    this.tratada.set(null);
  }

  protected suprimir(lesao: LesaoDto, suprimida: boolean): void {
    this.alterar(lesao, { suprimida: suprimida || null });
  }

  protected quebrar(lesao: LesaoDto, quebrada: boolean): void {
    const { protese } = lesao;
    if (!protese) return;
    const { tipo, desvantagem } = protese;
    this.alterar(lesao, {
      protese: { tipo, ...(desvantagem && { desvantagem }), ...(quebrada && { quebrada }) },
    });
  }

  private alterar({ id }: LesaoDto, campos: Readonly<Record<string, unknown>>): void {
    this.store.mudar({ tipo: "ALTERAR", parte: "estado.lesoes", id, campos });
  }

  private descreverProtese(protese?: ProteseDto): string {
    if (!protese) return "";
    const { tipo, desvantagem, quebrada } = protese;
    const nome = desvantagem ? ` ${DESVANTAGENS_PROTESE[desvantagem].nome}` : "";
    return `Prótese de ${NOME_PROTESE[tipo]}${nome}${quebrada ? ", Quebrada" : ""}`;
  }

  private descreverEfeito(lesao: LesaoDto): string {
    const { dados, valor, pontos, perda } = obterEfeitoLesao(lesao);
    const { desvantagem } = lesao.protese ?? {};
    const daProtese = desvantagem ? ` ${DESVANTAGENS_PROTESE[desvantagem].efeito}` : "";
    if (dados === 0 && valor === 0 && pontos === 0) {
      return (lesao.suprimida ? "Coberta pelo remédio." : "A prótese apaga a lesão.") + daProtese;
    }
    if (pontos !== 0 && !perda) {
      return `−2 pontos no atributo. ${lesao.suprimida ? "O remédio" : "A prótese"} cobre a Perda.`
        + daProtese;
    }
    return EFEITO_LESAO[obterGrauVigente(lesao)] + daProtese;
  }

  private estaApagada(lesao: LesaoDto): boolean {
    const { dados, valor, pontos } = obterEfeitoLesao(lesao);
    return dados === 0 && valor === 0 && pontos === 0;
  }
}
