import { Component, computed, inject, signal } from "@angular/core";
import {
  ATRIBUTOS_FISICOS, ATRIBUTOS_MENTAIS, NOME_ATRIBUTO,
} from "@contratados-rpg/shared/motores/v5/atributos";
import {
  calcularDanoRecebido, type DanoRecebidoDto,
} from "@contratados-rpg/shared/motores/v5/defesa";
import {
  AmplificadorEnum, CondicaoEnum, HabilidadeEnum, TipoDanoEnum,
  type AtributoEnum, type GrauLesaoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import { NOME_LESAO } from "@contratados-rpg/shared/motores/v5/estado";
import { NOME_TIPO_DANO } from "@contratados-rpg/shared/motores/v5/ficha";
import type { MudancaDto } from "@contratados-rpg/shared/motores/v5/gravacao";
import { calcularNumerosHabilidade } from "@contratados-rpg/shared/motores/v5/habilidades";

import { Icone, type IconeNome } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { AmplificadoresAgente } from "../../amplificadores-agente";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { JogoAgente } from "../../jogo-agente";
import { listarMudancasLesao } from "../../lesoes-agente";
import type { UsoMarcado } from "../../usos-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { ContaDano } from "../conta-dano/conta-dano.component";
import { Escolha } from "../escolha/escolha.component";
import { alternarCodigo, Marcas, type OpcaoMarca } from "../marcas/marcas.component";
import { lerPartesGolpe, somarGolpe, type ParteGolpe } from "../partes-golpe/partes-golpe.component";
import { Passo } from "../passo/passo.component";

const H = HabilidadeEnum;
const RESISTENCIA_POR_FURIA = 3;
const COM_FURIA: readonly TipoDanoEnum[] = [
  TipoDanoEnum.FISICO, TipoDanoEnum.BALISTICO, TipoDanoEnum.EXPLOSAO,
];

type Marca = "METADE" | "RESISTENTE" | "COURO_GROSSO" | "EVASAO" | "NAO_VOU_CAIR"
  | "AMPLIFICADOR_VIDA";

/** Um dano grande o bastante para mostrar tudo que a resistência tira dele. */
const DANO_DE_SONDA = 1000;
const ATALHOS_DE_DANO = [5, 10, 20] as const;

const SEM_DANO: DanoRecebidoDto = { total: 0, partes: [], parcelas: [] };

/** O que o golpe fez, depois de aplicado. */
interface GolpeSofrido {
  readonly texto: string;
  readonly lesao: GrauLesaoEnum | null;
}

/** O tipo vazio é o dano geral, que as resistências por tipo não seguram. */
const SEM_TIPO: readonly ParteGolpe[] = [{ dano: 0, tipo: "" }];

/**
 * "Levei dano": de que tipos veio e quanto de cada um. O que o agente tem para reduzir aparece junto,
 * só para quem tem.
 */
@Component({
  selector: "app-janela-golpe",
  imports: [
    AvisoFicha, Botao, ContaDano, Escolha, Icone, Marcas, Passo,
  ],
  templateUrl: "./janela-golpe.component.html",
  styleUrls: ["../formulario-ficha.scss", "./janela-golpe.component.scss"],
})
export class JanelaGolpe {
  private readonly store = inject(FichaAgenteStore);
  private readonly jogo = inject(JogoAgente);
  private readonly amplificadores = inject(AmplificadoresAgente);

  protected readonly marcas = signal<ReadonlySet<Marca>>(new Set());
  protected readonly partes = signal(SEM_TIPO);
  protected readonly ignorada = signal(0);
  protected readonly furiaResistencia = signal(0);
  protected readonly sofrido = signal<GolpeSofrido | null>(null);
  protected readonly atributoLesao = signal("");
  protected readonly recado = signal("");
  protected readonly ATALHOS = ATALHOS_DE_DANO;

  protected readonly furia = computed(() => this.jogo.estado()?.furia ?? 0);
  private readonly mental = computed(() => lerPartesGolpe(this.partes())
    .some(({ tipo }) => tipo === TipoDanoEnum.MENTAL));
  protected readonly opcoesDano = computed(() => this.listarMarcas([
    ["METADE", "Metade do dano", true],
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
  /** Os tipos marcados. O dano geral é o vazio. */
  protected readonly marcados = computed<ReadonlySet<string>>(
    () => new Set(this.partes().map(({ tipo }) => tipo)));
  /** O golpe só ignora resistência de quem tem alguma. */
  protected readonly temResistencia = computed(() => {
    const resistencias = this.store.agente()?.resistencias;
    return Boolean(resistencias) && (resistencias!.dano.total > 0
      || Object.values(resistencias!.tipos).some(({ total }) => total > 0));
  });

  protected readonly bruto = computed(() => somarGolpe(this.partes()));
  protected readonly recebido = computed(() => {
    const agente = this.store.agente();
    if (!agente) return SEM_DANO;
    const { dano, tipos } = agente.resistencias;
    const daFuria = this.furiaResistencia() * RESISTENCIA_POR_FURIA;
    return calcularDanoRecebido({
      partes: lerPartesGolpe(this.partes()),
      resistenciaDano: dano.total,
      resistencias: Object.fromEntries(Object.values(TipoDanoEnum).map((tipo) =>
        [tipo, tipos[tipo].total + (COM_FURIA.includes(tipo) ? daFuria : 0)])),
      fraquezas: agente.fraquezas,
      resistenciaIgnorada: this.ignorada(),
      metades: Number(this.vale("METADE")) + Number(this.vale("RESISTENTE")),
      reducoes: (this.vale("COURO_GROSSO") ? this.reduzirCom(H.COURO_GROSSO) : 0)
        + (this.vale("EVASAO") ? this.reduzirCom(H.EVASAO) : 0),
    });
  });
  protected readonly passa = computed(() => this.recebido().total);
  /** O dano geral e os cinco tipos, cada um com o que a resistência do agente tira dele. */
  protected readonly tipos = computed(() => {
    const agente = this.store.agente();
    if (!agente) return [];
    const { dano, tipos } = agente.resistencias;
    const resistencias = Object.fromEntries(
      Object.values(TipoDanoEnum).map((tipo) => [tipo, tipos[tipo].total]),
    );
    const geral = {
      valor: "", nome: "Geral", icone: "dano-geral" as IconeNome, cor: "geral",
      resiste: `resiste ${dano.total}`,
    };
    return [geral, ...Object.values(TipoDanoEnum).map((tipo) => {
      const tira = DANO_DE_SONDA - calcularDanoRecebido({
        partes: [{ dano: DANO_DE_SONDA, tipo }], resistenciaDano: dano.total, resistencias,
        fraquezas: agente.fraquezas, resistenciaIgnorada: 0, metades: 0, reducoes: 0,
      }).total;
      return {
        valor: NOME_TIPO_DANO[tipo],
        nome: NOME_TIPO_DANO[tipo],
        icone: `dano-${tipo.toLowerCase()}` as IconeNome,
        cor: tipo.toLowerCase(),
        resiste: tira > 0 ? `resiste ${tira}` : tira < 0 ? `fraco ${-tira}` : "resiste 0",
      };
    })];
  });
  private readonly golpe = computed(() => this.jogo.preverGolpe(this.passa()));
  private readonly cairia = computed(() => {
    const golpe = this.golpe();
    return golpe !== null && !golpe.anestesiado && golpe.vidaDepois <= 0 && this.passa() > 0;
  });
  /** O que a ficha vai mostrar depois de aplicar. */
  protected readonly previa = computed(() => {
    const [golpe, agente] = [this.golpe(), this.store.agente()];
    if (!golpe || !agente) return "";
    if (this.bruto() === 0) return `Vida: ${agente.vidaAtual}.`;
    if (golpe.anestesiado) return "A Anestesia segura esse dano até acabar.";
    const tirou = this.bruto() - this.passa();
    const depois = this.cairia() && this.sobrevive() ? 1 : golpe.vidaDepois;
    return [
      `Vida vai de ${agente.vidaAtual} para ${depois}.`,
      tirou > 0 && `Você resiste ${tirou} dos ${this.bruto()}.`,
      tirou < 0 && `A fraqueza soma ${-tirou}.`,
      golpe.daVidaExtra > 0 && `A Vida extra segura ${golpe.daVidaExtra}.`,
      this.cairia() && !this.sobrevive() && "A Vida chega a 0.",
      golpe.lesao && `Causa uma lesão ${NOME_LESAO[golpe.lesao]}.`,
    ].filter(Boolean).join(" ");
  });
  protected readonly avisos = computed(() => this.jogo.listarAvisos(this.listarUsos()));
  protected readonly atributosLesao = computed(() =>
    (this.mental() ? ATRIBUTOS_MENTAIS : ATRIBUTOS_FISICOS)
      .map((atributo) => ({ valor: atributo, rotulo: NOME_ATRIBUTO[atributo] })));

  /** O campo único muda o primeiro tipo marcado, ou o dano sem tipo. */
  protected mudarDano(indice: number, dano: number): void {
    this.partes.update((partes) =>
      partes.map((parte, posicao) => (posicao === indice ? { ...parte, dano } : parte)));
  }

  /** Cada toque marca ou desmarca um tipo; o que já foi digitado fica. */
  protected alternarTipo(tipo: string): void {
    this.partes.update((partes) => {
      if (partes.length === 1 && !partes[0].tipo) return [{ tipo, dano: partes[0].dano }];
      if (!partes.some((parte) => parte.tipo === tipo)) return [...partes, { tipo, dano: 0 }];
      return partes.length > 1
        ? partes.filter((parte) => parte.tipo !== tipo) : [{ tipo: "", dano: partes[0].dano }];
    });
  }

  protected alternar(codigo: string): void {
    const marca = codigo as Marca;
    this.marcas.update((atual) => {
      const novas = new Set(alternarCodigo(atual, marca));
      if (marca === "NAO_VOU_CAIR") novas.delete("AMPLIFICADOR_VIDA");
      if (marca === "AMPLIFICADOR_VIDA") novas.delete("NAO_VOU_CAIR");
      return novas;
    });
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
    this.usarAmplificador("RESISTENTE", AmplificadorEnum.RESISTENTE);
    if (this.cairia()) this.usarAmplificador("AMPLIFICADOR_VIDA", AmplificadorEnum.VIDA);
    const usos = this.listarUsos();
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
    return this.tem(marca) && this.opcoesDano().some(({ codigo }) => codigo === marca);
  }

  private sobrevive(): boolean {
    return this.tem("NAO_VOU_CAIR") || this.tem("AMPLIFICADOR_VIDA");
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

  private listarUsos(): readonly UsoMarcado[] {
    const codigos: readonly (readonly [HabilidadeEnum, boolean])[] = [
      [H.COURO_GROSSO, this.vale("COURO_GROSSO")],
      [H.EVASAO, this.vale("EVASAO")],
      [H.NAO_VOU_CAIR, this.tem("NAO_VOU_CAIR") && this.cairia()],
    ];
    return codigos.flatMap(([habilidade, usada]) => {
      const usavel = usada && this.acharUsavel(habilidade);
      return usavel ? [{ usavel }] : [];
    });
  }

  private gastarFuria(gasta: number): readonly MudancaDto[] {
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
