import { Component, computed, inject, signal } from "@angular/core";
import {
  BONUS_AMPLIFICADOR_DEFESA,
} from "@contratados-rpg/shared/motores/v5/amplificadores";
import {
  ATRIBUTOS_FISICOS, ATRIBUTOS_MENTAIS, NOME_ATRIBUTO,
} from "@contratados-rpg/shared/motores/v5/atributos";
import {
  montarContaLivre, sortearDado, type ParcelaDto,
} from "@contratados-rpg/shared/motores/v5/comum";
import { calcularDanoRecebido } from "@contratados-rpg/shared/motores/v5/defesa";
import {
  AmplificadorEnum, CondicaoEnum, HabilidadeEnum, MaestriaEnum, ReacaoEnum, TipoDanoEnum,
  type AtributoEnum, type GrauLesaoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import { NOME_LESAO } from "@contratados-rpg/shared/motores/v5/estado";
import type { MudancaDto } from "@contratados-rpg/shared/motores/v5/gravacao";
import { calcularNumerosHabilidade } from "@contratados-rpg/shared/motores/v5/habilidades";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { AmplificadoresAgente } from "../../amplificadores-agente";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { JogoAgente } from "../../jogo-agente";
import { listarMudancasLesao } from "../../lesoes-agente";
import { guardarDado } from "../../resultado-guardado";
import { lerTipoDano, OPCAO_SEM_TIPO, OPCOES_TIPO_DANO } from "../../tipos-dano";
import type { UsoMarcado } from "../../usos-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { Escolha } from "../escolha/escolha.component";
import { alternarCodigo, Marcas, type OpcaoMarca } from "../marcas/marcas.component";
import { NumeroAvulso } from "../numero-avulso/numero-avulso.component";
import { Passo } from "../passo/passo.component";

const H = HabilidadeEnum;
const SEM_REACAO = "NENHUMA";
const APARAR = "APARAR";
const FURIA_NA_DEFESA = 4;
const RESISTENCIA_POR_FURIA = 3;
const COM_FURIA: readonly TipoDanoEnum[] = [
  TipoDanoEnum.FISICO, TipoDanoEnum.BALISTICO, TipoDanoEnum.EXPLOSAO,
];

type Marca = "GUARDA" | "FURIA" | "AMPLIFICADOR_DEFESA" | "METADE" | "RESISTENTE"
  | "COURO_GROSSO" | "EVASAO" | "NAO_VOU_CAIR" | "AMPLIFICADOR_VIDA";

/** Uma parte do golpe, como o Mestre disse: quanto e de que tipo. */
interface ParteGolpe {
  readonly dano: number;
  readonly tipo: string;
}

const PARTE_NOVA: ParteGolpe = { dano: 0, tipo: OPCOES_TIPO_DANO[0].valor };

/** O que o golpe fez, depois de aplicado. */
interface GolpeSofrido {
  readonly texto: string;
  readonly lesao: GrauLesaoEnum | null;
}

/** "Recebi um golpe": a reação e o número dela, o dano que passou e o que ele muda na ficha. */
@Component({
  selector: "app-janela-golpe",
  imports: [AvisoFicha, Botao, Escolha, Marcas, NumeroAvulso, Passo],
  templateUrl: "./janela-golpe.component.html",
  styleUrl: "../formulario-ficha.scss",
})
export class JanelaGolpe {
  private readonly store = inject(FichaAgenteStore);
  private readonly jogo = inject(JogoAgente);
  private readonly amplificadores = inject(AmplificadoresAgente);

  protected readonly TIPOS = [OPCAO_SEM_TIPO, ...OPCOES_TIPO_DANO];
  protected readonly reacao = signal<string>(SEM_REACAO);
  protected readonly marcas = signal<ReadonlySet<Marca>>(new Set());
  protected readonly somaDefesa = signal(0);
  protected readonly partes = signal<readonly ParteGolpe[]>([PARTE_NOVA]);
  protected readonly ignorada = signal(0);
  protected readonly furiaResistencia = signal(0);
  protected readonly sofrido = signal<GolpeSofrido | null>(null);
  protected readonly atributoLesao = signal("");
  protected readonly recado = signal("");

  protected readonly furia = computed(() => this.jogo.estado()?.furia ?? 0);
  protected readonly furiaLivre = computed(() =>
    Math.max(0, this.furia() - (this.tem("FURIA") ? FURIA_NA_DEFESA : 0)));
  private readonly mental = computed(() => this.partes()
    .some(({ tipo }) => lerTipoDano(tipo)?.tipo === TipoDanoEnum.MENTAL));

  protected readonly reacoes = computed(() => {
    const agente = this.store.agente();
    if (!agente) return [];
    const pode = new Set(agente.restricoes.reacoes);
    return [
      { valor: SEM_REACAO, rotulo: "Sem reagir" },
      ...[
        { valor: ReacaoEnum.ESQUIVAR, rotulo: "Esquivar" },
        { valor: ReacaoEnum.BLOQUEAR, rotulo: "Bloquear" },
        { valor: ReacaoEnum.RESISTIR, rotulo: "Resistir (só Mental)" },
      ].map(({ valor, rotulo }) =>
        ({ valor, rotulo: pode.has(valor) ? rotulo : `${rotulo}, não pode agora` })),
      ...(agente.aparar ? [{ valor: APARAR, rotulo: "Aparar (só corpo a corpo)" }] : []),
    ];
  });
  protected readonly defesa = computed(() => {
    const agente = this.store.agente();
    if (!agente) return null;
    const reacao = this.reacao();
    const base = reacao === APARAR && agente.aparar ? agente.aparar
      : agente.reacoes[reacao as ReacaoEnum] ?? agente.defesa;
    const extras: readonly ParcelaDto[] = [
      ...(this.vale("GUARDA") ? [{ origem: "Guarda", valor: 2 }] : []),
      ...(this.vale("FURIA") ? [{ origem: "Fúria", valor: 2 }] : []),
      ...(this.vale("AMPLIFICADOR_DEFESA")
        ? [{ origem: "Amplificador de Defesa", valor: BONUS_AMPLIFICADOR_DEFESA }] : []),
      ...(this.somaDefesa() ? [{ origem: "Somado agora", valor: this.somaDefesa() }] : []),
    ];
    return montarContaLivre([...base.parcelas, ...extras]);
  });
  protected readonly avisoReacao = computed(() => {
    const [reacao, agente] = [this.reacao(), this.store.agente()];
    if (reacao === SEM_REACAO || !agente) return "";
    if (reacao !== APARAR && !agente.restricoes.reacoes.includes(reacao as ReacaoEnum)) {
      return "Uma condição do agente impede esta reação.";
    }
    if (this.mental() && reacao !== ReacaoEnum.RESISTIR) {
      return "Contra ataques Mentais, só Resistir funciona.";
    }
    return !this.mental() && reacao === ReacaoEnum.RESISTIR && this.bruto() > 0
      ? "Resistir só funciona contra ataques Mentais." : "";
  });
  /** Enquanto dura, o Recuar! soma um dado a cada ataque recebido. */
  protected readonly recuar = computed(() => (this.jogo.estado()?.efeitos ?? [])
    .some(({ efeito }) => efeito === H.RECUAR)
    ? { faces: this.store.agente()?.machucado ? 6 : 4 } : null);

  protected readonly opcoesReacao = computed(() => this.listarMarcas([
    ["GUARDA", this.nomearUso(H.GUARDA, "+2"),
      this.reacao() === ReacaoEnum.ESQUIVAR || this.reacao() === ReacaoEnum.BLOQUEAR],
    ["FURIA", `Fúria: +2 por ${FURIA_NA_DEFESA} pontos`, this.furia() >= FURIA_NA_DEFESA],
    ["AMPLIFICADOR_DEFESA", `Amplificador: +${BONUS_AMPLIFICADOR_DEFESA}`,
      this.jogo.obterAmplificador(AmplificadorEnum.DEFESA) !== null],
  ]));
  protected readonly opcoesDano = computed(() => this.listarMarcas([
    ["METADE", this.reflexo() ? "Metade: errou a Esquiva por menos de 5" : "Metade do dano", true],
    ["RESISTENTE", "Amplificador Resistente: metade",
      this.jogo.obterAmplificador(AmplificadorEnum.RESISTENTE) !== null],
    ["COURO_GROSSO", this.nomearUso(H.COURO_GROSSO, `−${this.reduzirCom(H.COURO_GROSSO)}`), true],
    ["EVASAO", this.nomearUso(H.EVASAO, `−${this.reduzirCom(H.EVASAO)}`), true],
  ]));
  protected readonly opcoesQueda = computed(() => (this.cairia() ? this.listarMarcas([
    ["NAO_VOU_CAIR", this.nomearUso(H.NAO_VOU_CAIR, "fica com 1"), true],
    ["AMPLIFICADOR_VIDA", "Amplificador de Vida: fica com 1",
      this.jogo.obterAmplificador(AmplificadorEnum.VIDA) !== null],
  ]) : []));

  protected readonly bruto = computed(() =>
    this.partes().reduce((soma, { dano }) => soma + dano, 0));
  protected readonly passa = computed(() => {
    const agente = this.store.agente();
    if (!agente) return 0;
    const { dano, tipos } = agente.resistencias;
    const daFuria = this.furiaResistencia() * RESISTENCIA_POR_FURIA;
    return calcularDanoRecebido({
      partes: this.partes().map((parte) =>
        ({ dano: parte.dano, tipo: lerTipoDano(parte.tipo)?.tipo })),
      resistenciaDano: dano.total,
      resistencias: Object.fromEntries(Object.values(TipoDanoEnum).map((tipo) =>
        [tipo, tipos[tipo].total + (COM_FURIA.includes(tipo) ? daFuria : 0)])),
      fraquezas: agente.fraquezas,
      resistenciaIgnorada: this.ignorada(),
      metades: Number(this.vale("METADE")) + Number(this.vale("RESISTENTE")),
      reducoes: (this.vale("COURO_GROSSO") ? this.reduzirCom(H.COURO_GROSSO) : 0)
        + (this.vale("EVASAO") ? this.reduzirCom(H.EVASAO) : 0),
    }).total;
  });
  private readonly golpe = computed(() => this.jogo.preverGolpe(this.passa()));
  private readonly cairia = computed(() => {
    const golpe = this.golpe();
    return golpe !== null && !golpe.anestesiado && golpe.vidaDepois <= 0 && this.passa() > 0;
  });
  protected readonly previa = computed(() => {
    const golpe = this.golpe();
    if (!golpe || this.bruto() === 0) return "";
    if (golpe.anestesiado) return `Passam ${this.passa()}, que a Anestesia segura até acabar.`;
    return [
      `Passam ${this.passa()} de ${this.bruto()}.`,
      golpe.daVidaExtra > 0 && `A Vida extra segura ${golpe.daVidaExtra}.`,
      this.cairia() && !this.sobrevive() && "A Vida chega a 0.",
      golpe.lesao && `Causa uma lesão ${NOME_LESAO[golpe.lesao]}.`,
    ].filter(Boolean).join(" ");
  });
  protected readonly avisos = computed(() => this.jogo.listarAvisos(this.listarUsos(true)));
  protected readonly atributosLesao = computed(() =>
    (this.mental() ? ATRIBUTOS_MENTAIS : ATRIBUTOS_FISICOS)
      .map((atributo) => ({ valor: atributo, rotulo: NOME_ATRIBUTO[atributo] })));

  protected alternar(codigo: string): void {
    const marca = codigo as Marca;
    this.marcas.update((atual) => {
      const novas = new Set(alternarCodigo(atual, marca));
      if (marca === "NAO_VOU_CAIR") novas.delete("AMPLIFICADOR_VIDA");
      if (marca === "AMPLIFICADOR_VIDA") novas.delete("NAO_VOU_CAIR");
      return novas;
    });
    this.furiaResistencia.update((pontos) => Math.min(pontos, this.furiaLivre()));
  }

  protected rolarRecuar(faces: number): void {
    const lado = sortearDado(faces);
    this.somaDefesa.update((soma) => soma + lado);
    this.jogo.registrar({
      titulo: "Recuar!", detalhe: `1D${faces}`, total: String(lado),
      resultado: guardarDado(faces, lado),
    });
  }

  protected mudarParte(indice: number, campos: Partial<ParteGolpe>): void {
    this.partes.update((partes) => partes.map((parte, posicao) =>
      (posicao === indice ? { ...parte, ...campos } : parte)));
  }

  protected somarParte(): void {
    this.partes.update((partes) => [...partes, PARTE_NOVA]);
  }

  protected tirarParte(): void {
    this.partes.update((partes) => partes.slice(0, -1));
  }

  /** Não acertou: só a reação é cobrada. */
  protected evitar(): void {
    this.usarAmplificador("AMPLIFICADOR_DEFESA", AmplificadorEnum.DEFESA);
    this.jogo.cobrar(this.listarUsos(false), ...this.gastarFuria(0));
    this.jogo.fechar();
  }

  protected sofrer(): void {
    const golpe = this.golpe();
    const agente = this.store.agente();
    const estado = this.jogo.estado();
    if (!golpe || !agente || !estado) return;
    const passa = this.passa();
    /** Quem fica com 1 perde só até ali. A lesão é a do golpe inteiro. */
    const aplicado = this.sobrevive() && this.cairia()
      ? this.jogo.preverGolpe(Math.max(0, agente.vidaAtual + estado.vidaExtra - 1))! : golpe;
    this.usarAmplificador("AMPLIFICADOR_DEFESA", AmplificadorEnum.DEFESA);
    this.usarAmplificador("RESISTENTE", AmplificadorEnum.RESISTENTE);
    if (this.cairia()) this.usarAmplificador("AMPLIFICADOR_VIDA", AmplificadorEnum.VIDA);
    const usos = this.listarUsos(true);
    this.jogo.lesaoDoGolpe.set(golpe.lesao);
    this.jogo.cobrar(
      usos, ...this.gastarFuria(this.furiaResistencia()), ...aplicado.mudancas,
    );
    const morrendo = agente.condicoes.some(({ condicao }) => condicao === CondicaoEnum.MORRENDO);
    this.jogo.registrar({
      titulo: "Golpe recebido", detalhe: `${this.bruto()} de dano`, total: String(passa),
    });
    this.sofrido.set({
      lesao: golpe.lesao,
      texto: golpe.anestesiado
        ? `A Anestesia segurou ${passa} de dano.`
        : [
          `Passaram ${passa} de dano. Vida: ${aplicado.vidaDepois}.`,
          aplicado.vidaDepois === 0 && !morrendo && "O agente caiu: resolva na Saúde.",
          morrendo && passa > 0 && "Em Morrendo, este dano pede um teste extra.",
        ].filter(Boolean).join(" "),
    });
  }

  protected anotarLesao(grau: GrauLesaoEnum): void {
    const atributo = this.atributoLesao() as AtributoEnum | "";
    if (!atributo) return;
    this.store.mudar(...listarMudancasLesao(this.jogo.estado()?.lesoes ?? [], { atributo, grau }));
    this.jogo.fechar();
  }

  protected nomearLesao(grau: GrauLesaoEnum): string {
    return NOME_LESAO[grau];
  }

  protected fechar(): void {
    this.jogo.fechar();
  }

  private tem(marca: Marca): boolean {
    return this.marcas().has(marca);
  }

  /** Ligada e ainda possível. */
  private vale(marca: Marca): boolean {
    return this.tem(marca) && [...this.opcoesReacao(), ...this.opcoesDano()]
      .some(({ codigo }) => codigo === marca);
  }

  private sobrevive(): boolean {
    return this.tem("NAO_VOU_CAIR") || this.tem("AMPLIFICADOR_VIDA");
  }

  private reflexo(): boolean {
    return this.store.ficha()?.escolhas.maestria === MaestriaEnum.REFLEXO
      && this.reacao() === ReacaoEnum.ESQUIVAR;
  }

  /** O rótulo de uma habilidade conhecida; `null` tira a opção. */
  private nomearUso(habilidade: HabilidadeEnum, efeito: string): string | null {
    const usavel = this.acharUsavel(habilidade);
    return usavel && `${usavel.nome}: ${efeito} (${usavel.custo} E)`;
  }

  private acharUsavel(habilidade: HabilidadeEnum) {
    return this.jogo.usaveis().find((usavel) => usavel.habilidade === habilidade) ?? null;
  }

  private listarMarcas(
    opcoes: readonly (readonly [Marca, string | null, boolean])[],
  ): readonly OpcaoMarca[] {
    return opcoes.flatMap(([codigo, rotulo, cabe]) =>
      (cabe && rotulo ? [{ codigo, rotulo, ligado: this.tem(codigo) }] : []));
  }

  private listarUsos(comDano: boolean): readonly UsoMarcado[] {
    const codigos: readonly (readonly [HabilidadeEnum, boolean])[] = [
      [H.GUARDA, this.vale("GUARDA")],
      [H.COURO_GROSSO, comDano && this.vale("COURO_GROSSO")],
      [H.EVASAO, comDano && this.vale("EVASAO")],
      [H.NAO_VOU_CAIR, comDano && this.tem("NAO_VOU_CAIR") && this.cairia()],
    ];
    return codigos.flatMap(([habilidade, usada]) => {
      const usavel = usada && this.acharUsavel(habilidade);
      return usavel ? [{ usavel }] : [];
    });
  }

  private gastarFuria(naResistencia: number): readonly MudancaDto[] {
    const gasta = naResistencia + (this.vale("FURIA") ? FURIA_NA_DEFESA : 0);
    return gasta > 0 ? [{ tipo: "SOMAR", parte: "estado.furia", diferenca: -gasta }] : [];
  }

  private usarAmplificador(marca: Marca, amplificador: AmplificadorEnum): void {
    const instalado = this.tem(marca) && this.jogo.obterAmplificador(amplificador);
    if (instalado) this.recado.set(this.amplificadores.usarRolando(instalado));
  }

  private reduzirCom(habilidade: HabilidadeEnum): number {
    const [agente, ficha] = [this.store.agente(), this.store.ficha()];
    if (!agente || !ficha) return 0;
    const [numero] = calcularNumerosHabilidade({
      habilidade, atributos: agente.atributos, nivel: ficha.escolhas.nivel, bonus: agente.bonus,
      ajustes: ficha.ajustes,
    });
    return numero && "total" in numero.valor ? numero.valor.total : 0;
  }
}
