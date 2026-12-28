import { Component, computed, inject, input, signal } from "@angular/core";
import { NOME_ATRIBUTO } from "@contratados-rpg/shared/motores/v5/atributos";
import { escreverFormula, type FormulaDto } from "@contratados-rpg/shared/motores/v5/comum";
import {
  AmplificadorEnum, AtributoEnum, CondicaoEnum, HabilidadeEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import { CONDICOES } from "@contratados-rpg/shared/motores/v5/estado";
import type { AgenteEfeitoDto, MudancaDto } from "@contratados-rpg/shared/motores/v5/gravacao";
import {
  calcularCustoHabilidade,
  calcularDuracaoEfeito,
  calcularNumerosHabilidade,
  EFEITOS_DE_ALIADO,
} from "@contratados-rpg/shared/motores/v5/habilidades";
import {
  rerolarDadoFormula, rolarFormula, type FormulaRoladaDto,
} from "@contratados-rpg/shared/motores/v5/rolagem";
import { TEXTOS_HABILIDADES } from "@contratados-rpg/shared/motores/v5/textos";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { AmplificadoresAgente } from "../../amplificadores-agente";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { criarCodigo, JogoAgente } from "../../jogo-agente";
import type { UsoMarcado } from "../../usos-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { DadosRolados } from "../dados-rolados/dados-rolados.component";
import { Escolha } from "../escolha/escolha.component";
import { Marcas } from "../marcas/marcas.component";
import { NumeroAvulso } from "../numero-avulso/numero-avulso.component";
import { Passo } from "../passo/passo.component";
import { TextoRegra } from "../texto-regra/texto-regra.component";

const H = HabilidadeEnum;
/** Os que ficam na ficha de quem usa. */
const EFEITO_PROPRIO: readonly HabilidadeEnum[] = [
  H.ANALISE_TATICA, H.EXOESQUELETO, H.RESISTIR_A_DOR,
];
/** Estas pedem um ataque simples em seguida. */
const ABRE_ATAQUE: readonly HabilidadeEnum[] = [
  H.CONTRA_ATAQUE, H.GOLPE_DE_OPORTUNIDADE, H.VIGILIA,
];
const ABRE_TESTE: Readonly<Partial<Record<HabilidadeEnum, AtributoEnum>>> = {
  [H.CLASSIFICACAO_DE_CAMPO]: AtributoEnum.INTELECTO,
  [H.ENCICLOPEDIA_VIVA]: AtributoEnum.INTELECTO,
  [H.QUEBRAR_A_VONTADE]: AtributoEnum.SOCIAL,
  [H.GATUNO]: AtributoEnum.DESTREZA,
};
const TIRA_CONDICAO: readonly HabilidadeEnum[] = [H.SACUDIR, H.INABALAVEL, H.SANGUE_FRIO];
const NAO_SACODE: readonly CondicaoEnum[] = [
  CondicaoEnum.MORRENDO, CondicaoEnum.MACHUCADO, CondicaoEnum.INCONSCIENTE,
];
const NO_ITEM: readonly HabilidadeEnum[] = [
  H.SOBRECARREGAR, H.REFORCO, H.MODIFICACAO_IMPROVISADA,
];

/** Usar uma habilidade fora de um teste ou de um ataque: o custo, os dados e o que ela deixa. */
@Component({
  selector: "app-janela-habilidade",
  imports: [
    AvisoFicha, Botao, DadosRolados, Escolha, Marcas, NumeroAvulso, Passo, TextoRegra,
  ],
  templateUrl: "./janela-habilidade.component.html",
  styleUrl: "../formulario-ficha.scss",
})
export class JanelaHabilidade {
  private readonly store = inject(FichaAgenteStore);
  private readonly jogo = inject(JogoAgente);
  private readonly amplificadores = inject(AmplificadoresAgente);

  readonly codigo = input.required<string>();

  protected readonly custoDito = signal(0);
  protected readonly semCusto = signal(false);
  /** Transfusão: quanto de Vida; Incentivo: quanto de Energia. */
  protected readonly quanto = signal(1);
  protected readonly condicao = signal("");
  /** Memória Perfeita: os D20 rolados, à espera de guardar. */
  protected readonly memoria = signal<FormulaRoladaDto | null>(null);

  protected readonly usavel = computed(() =>
    this.jogo.usaveis().find(({ codigo }) => codigo === this.codigo()) ?? null);
  private readonly habilidade = computed(() => this.usavel()?.habilidade ?? null);
  protected readonly numeros = computed(() => {
    const [agente, ficha] = [this.store.agente(), this.store.ficha()];
    const habilidade = this.habilidade();
    return habilidade && agente && ficha ? calcularNumerosHabilidade({
      habilidade, atributos: agente.atributos, nivel: ficha.escolhas.nivel, bonus: agente.bonus,
      ajustes: ficha.ajustes,
    }) : [];
  });
  protected readonly texto = computed(() => {
    const habilidade = this.habilidade();
    if (habilidade) return TEXTOS_HABILIDADES[habilidade];
    const escolhas = this.store.ficha()?.escolhas;
    return escolhas?.habilidades.find(({ id }) => id === this.codigo())?.personalizado?.texto ?? "";
  });
  protected readonly naMemoria = computed(() => this.habilidade() === H.MEMORIA_PERFEITA);
  private readonly rerolagens = computed(() =>
    this.memoria()?.dados.filter(({ rerolado }) => rerolado).length ?? 0);
  protected readonly custo = computed(() => {
    const agente = this.store.agente();
    if (this.semCusto()) return 0;
    if (this.naMemoria() && agente) {
      return calcularCustoHabilidade({
        habilidade: H.MEMORIA_PERFEITA, atributos: agente.atributos,
        rerolagens: this.rerolagens(),
      });
    }
    return this.usavel()?.custo ?? this.custoDito();
  });
  protected readonly custoLivre = computed(() =>
    this.usavel()?.custo === null && !this.naMemoria());
  private readonly uso = computed<UsoMarcado | null>(() => {
    const usavel = this.usavel();
    return usavel && {
      usavel: { ...usavel, custo: this.custo(), ...(this.semCusto() && { foraDoLimite: true }) },
    };
  });
  protected readonly avisos = computed(() => {
    const uso = this.uso();
    const falta = this.custo() - (this.store.agente()?.energiaAtual ?? 0);
    return [
      ...(uso ? this.jogo.listarAvisos([uso]) : []),
      ...(falta > 0 && this.custo() > 0 ? [`A Energia fica em ${-falta}.`] : []),
    ].join(" ");
  });
  protected readonly conservador = computed(() =>
    (this.jogo.obterAmplificador(AmplificadorEnum.CONSERVADOR) && this.custo() + Number(
      this.semCusto()) > 0 ? [{
      codigo: "CONSERVADOR", rotulo: "Amplificador Conservador: sem gastar",
      ligado: this.semCusto(),
    }] : []));

  /** O campo a mais que a habilidade pede. */
  protected readonly quantia = computed(() => {
    const agente = this.store.agente();
    const [numero] = this.numeros();
    const total = numero && "total" in numero.valor ? numero.valor.total : 0;
    if (!agente) return null;
    if (this.habilidade() === H.TRANSFUSAO) {
      return {
        rotulo: "Vida que você perde", maximo: Math.max(0, Math.min(total, agente.vidaAtual - 1)),
      };
    }
    return this.habilidade() === H.INCENTIVO
      ? { rotulo: "Energia que você passa", maximo: Math.max(0, total) } : null;
  });
  protected readonly condicoes = computed(() => {
    const habilidade = this.habilidade();
    if (!habilidade || !TIRA_CONDICAO.includes(habilidade)) return null;
    return (this.jogo.estado()?.condicoes ?? []).filter(({ condicao }) => {
      const { grupo } = CONDICOES[condicao];
      if (habilidade === H.SACUDIR) return grupo === "FISICA" && !NAO_SACODE.includes(condicao);
      return habilidade !== H.SANGUE_FRIO || grupo === "MENTAL";
    }).map(({ condicao, id }) => ({ valor: id, rotulo: CONDICOES[condicao].nome }));
  });
  protected readonly nota = computed(() => {
    const habilidade = this.habilidade();
    const efeito = this.efeito();
    if (efeito) {
      return `Fica na sua ficha por ${efeito.turnos} `
        + `${efeito.turnos === 1 ? "turno" : "turnos"}, já nas contas.`;
    }
    if (habilidade && ABRE_ATAQUE.includes(habilidade)) return "Em seguida vem o ataque simples.";
    if (habilidade && ABRE_TESTE[habilidade]) {
      return `Em seguida vem o teste de ${NOME_ATRIBUTO[ABRE_TESTE[habilidade]]}.`;
    }
    if (habilidade && NO_ITEM.includes(habilidade)) return "Em seguida, escolha o item.";
    if (habilidade && EFEITOS_DE_ALIADO.includes(habilidade)) {
      return "Quem recebe põe o efeito na própria ficha, em Rolagens.";
    }
    return "";
  });
  protected readonly rotuloUsar = computed(() =>
    (this.naMemoria() && !this.memoria() ? "Rolar os dados" : `Usar (${this.custo()} E)`));
  protected readonly tocaveis = computed(() => new Set(this.memoria()?.dados
    .flatMap(({ rerolado }, indice) => (rerolado ? [] : [indice]))));

  private readonly efeito = computed<AgenteEfeitoDto | null>(() => {
    const [agente, ficha, habilidade] = [
      this.store.agente(), this.store.ficha(), this.habilidade(),
    ];
    if (!agente || !ficha || !habilidade || !EFEITO_PROPRIO.includes(habilidade)) return null;
    const autor = { atributos: agente.atributos, nivel: ficha.escolhas.nivel };
    const { turnos } = calcularDuracaoEfeito({ efeito: habilidade, autor });
    return {
      id: criarCodigo(), efeito: habilidade, autor, ...(turnos !== null && { turnos }),
    };
  });

  protected escreverDados(formula: FormulaDto): string {
    return escreverFormula(formula);
  }

  protected rerolar(indice: number): void {
    this.memoria.update((rolada) => rolada && rerolarDadoFormula(rolada, indice));
  }

  protected usar(): void {
    const [uso, habilidade] = [this.uso(), this.habilidade()];
    if (!uso) return;
    if (this.naMemoria() && !this.memoria()) {
      const quantidade = Math.max(0, this.store.agente()?.atributos.INTELECTO ?? 0);
      this.memoria.set(rolarFormula({
        formula: { dados: [{ quantidade, faces: 20 }], fixo: 0 },
      }));
      return;
    }
    const conservador = this.semCusto()
      && this.jogo.obterAmplificador(AmplificadorEnum.CONSERVADOR);
    if (conservador) this.amplificadores.usarRolando(conservador);
    this.jogo.cobrar([uso], ...this.listarMudancas());
    this.jogo.registrar({
      titulo: uso.usavel.nome, detalhe: "Habilidade usada", total: `${this.custo()} E`,
    });
    this.seguir(habilidade);
  }

  /** O que a habilidade muda na ficha de quem usa, além da Energia. */
  private listarMudancas(): readonly MudancaDto[] {
    const habilidade = this.habilidade();
    const efeito = this.efeito();
    const quanto = Math.min(this.quanto(), this.quantia()?.maximo ?? 0);
    const [numero] = this.numeros();
    return [
      ...(efeito ? [{ tipo: "POR", parte: "estado.efeitos", elemento: efeito } as const] : []),
      ...(this.condicao()
        ? [{ tipo: "TIRAR", parte: "estado.condicoes", id: this.condicao() } as const] : []),
      ...(habilidade === H.TRANSFUSAO && quanto > 0
        ? [{ tipo: "SOMAR", parte: "estado.vidaAtual", diferenca: -quanto } as const] : []),
      ...(habilidade === H.INCENTIVO && quanto > 0
        ? [{ tipo: "SOMAR", parte: "estado.energiaAtual", diferenca: -quanto } as const] : []),
      ...(habilidade === H.SANGUE_FRIO && numero && "total" in numero.valor ? [{
        tipo: "SOMAR", parte: "estado.vidaAtual", diferenca: -numero.valor.total,
      } as const] : []),
      ...(this.memoria()?.dados ?? []).map(({ valor }): MudancaDto => ({
        tipo: "POR", parte: "estado.dadosGuardados", elemento: { id: criarCodigo(), valor } as {
          id: string;
        },
      })),
    ];
  }

  /** O que vem depois de usar: um ataque, um teste, os dados dela ou nada. */
  private seguir(habilidade: HabilidadeEnum | null): void {
    const titulo = this.usavel()?.nome ?? "";
    if (!habilidade) {
      this.jogo.fechar();
      return;
    }
    const atributo = ABRE_TESTE[habilidade];
    const formula = this.numeros().find(({ valor }) => "dados" in valor)?.valor;
    if (ABRE_ATAQUE.includes(habilidade)) {
      this.jogo.abrir({ janela: "ATAQUE", habilidades: [], simples: true });
    } else if (atributo) {
      this.jogo.abrir({
        janela: "TESTE", titulo, atributo,
        nota: "O Mestre não revela a DT: diga o total, e ele diz se passou.",
      });
    } else if (NO_ITEM.includes(habilidade)) {
      this.jogo.abrir({ janela: "ITEM_NA_CENA", habilidade });
    } else if (formula && "dados" in formula) {
      this.jogo.abrir({
        janela: "FORMULA", titulo, formula, cura: habilidade === H.REGENERACAO,
      });
    } else {
      this.jogo.fechar();
    }
  }
}
