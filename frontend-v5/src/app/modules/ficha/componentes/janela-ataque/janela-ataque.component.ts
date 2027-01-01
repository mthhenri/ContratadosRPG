import {
  booleanAttribute, Component, computed, inject, input, linkedSignal, signal, untracked,
  type OnInit,
} from "@angular/core";
import { AMPLIFICADORES } from "@contratados-rpg/shared/motores/v5/amplificadores";
import { NOME_ATRIBUTO } from "@contratados-rpg/shared/motores/v5/atributos";
import {
  escreverFormula, montarContaLivre, sortearDado, type FormulaDto,
} from "@contratados-rpg/shared/motores/v5/comum";
import { repartirDano, type DanoTipadoDto } from "@contratados-rpg/shared/motores/v5/dano";
import {
  AmplificadorEnum, CondicaoEnum, HabilidadeEnum, MaestriaEnum, MomentoHabilidadeEnum,
  type AtributoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import type { TipoDanoCompletoDto } from "@contratados-rpg/shared/motores/v5/equipamento";
import { CONDICOES } from "@contratados-rpg/shared/motores/v5/estado";
import type { AgenteCalculadoDto, AgenteCalcularDto } from "@contratados-rpg/shared/motores/v5/ficha";
import type {
  AgenteAmplificadorDto, AgenteItemDto, MudancaDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import {
  calcularNumerosHabilidade, HABILIDADES, type UsoHabilidadeDto,
} from "@contratados-rpg/shared/motores/v5/habilidades";
import {
  rerolarDadoFormula, rerolarDadoTeste, rolarFormula, rolarTeste, type FormulaRoladaDto,
  type TesteRoladoDto,
} from "@contratados-rpg/shared/motores/v5/rolagem";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { AmplificadoresAgente } from "../../amplificadores-agente";
import { montarAtaque, type AtaqueMontado } from "../../ataques-agente";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { ehItemDoLivro, InventarioAgente } from "../../inventario-agente";
import { JogoAgente, type PedidoAtaque } from "../../jogo-agente";
import { guardarFormula, guardarTeste } from "../../resultado-guardado";
import { escreverTipoDano, juntarDanos } from "../../tipos-dano";
import { MarcasHabilidade } from "../../marcas-habilidade";
import {
  entraNoAtaque, entraNoDano, listarUsadas, marcarDoPasso, podeNoGolpe, type AlvoDoUso,
  type HabilidadeUsavel, type UsoMarcado,
} from "../../usos-agente";
import { descreverGasto } from "../../descrever-gasto";
import { AcoesJogo } from "../acoes-jogo/acoes-jogo.component";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { DadosRolados, listarDadosTeste } from "../dados-rolados/dados-rolados.component";
import { DanosRolados } from "../../../../shared/danos-rolados/danos-rolados.component";
import { alternarCodigo, Marcas, type OpcaoMarca } from "../marcas/marcas.component";
import { NumeroAvulso } from "../numero-avulso/numero-avulso.component";
import { Passo } from "../passo/passo.component";
import { ResultadoRolado } from "../resultado-rolado/resultado-rolado.component";
import { UsosHabilidade } from "../usos-habilidade/usos-habilidade.component";

const H = HabilidadeEnum;
const { INTENSIFICACAO, PASSIVA } = MomentoHabilidadeEnum;
/** O que outra pessoa dá neste ataque. Quem usou já pagou. */
const DO_ESQUADRAO: readonly HabilidadeEnum[] = [
  H.MARCAR_ALVO, H.ANALISE_TATICA, H.PLANEJAMENTO_TATICO, H.CLASSIFICACAO_DE_CAMPO,
  H.EXTRAIR_POTENCIAL,
];
const FURIA_ATAQUE_EXTRA = 2;

type Situacao = "SIMPLES" | "FURTIVO" | "ADJACENTE" | "NA_MIRA" | "FRAGIL" | "FLANQUEANDO"
  | "ALEM" | "COM_ALIADO" | "EM_CURTO";

/** A ficha como estava ao rolar: o Explosivo arremessado já saiu dela quando o dano rola. */
interface FichaNoAtaque {
  readonly entrada: AgenteCalcularDto;
  readonly calculado: AgenteCalculadoDto;
  readonly itens: readonly AgenteItemDto[];
}

/** Uma parte do dano que já saiu: a arma, o furtivo ou um Dom. */
interface ParteRolada {
  readonly nome: string;
  readonly rolada: FormulaRoladaDto;
  readonly repartir: (total: number) => readonly DanoTipadoDto[];
}

/** O tipo de uma parte inteira; `undefined` quando ela se divide em mais de um, ou não tem. */
function tipoUnico(rolada: FormulaRoladaDto, repartir: ParteRolada["repartir"]) {
  const tipos = new Set(repartir(rolada.total).map(({ tipo }) => tipo?.tipo));
  return tipos.size === 1 ? [...tipos][0] : undefined;
}

function pintar(rolada: FormulaRoladaDto, repartir: ParteRolada["repartir"]) {
  const dano = tipoUnico(rolada, repartir);
  return rolada.dados.map((dado) => ({ ...dado, dano }));
}

/** Um ataque, passo a passo: o que entra antes, o teste, o dano e o que ainda mexe nos dados. */
@Component({
  selector: "app-janela-ataque",
  imports: [
    AcoesJogo, AvisoFicha, Botao, DadosRolados, DanosRolados, Marcas, NumeroAvulso, Passo, ResultadoRolado,
    UsosHabilidade,
  ],
  templateUrl: "./janela-ataque.component.html",
  styleUrls: ["../formulario-ficha.scss", "./janela-ataque.component.scss"],
})
export class JanelaAtaque implements OnInit {
  private readonly store = inject(FichaAgenteStore);
  private readonly jogo = inject(JogoAgente);
  private readonly inventario = inject(InventarioAgente);
  private readonly amplificadores = inject(AmplificadoresAgente);
  private readonly marcas = inject(MarcasHabilidade);

  readonly pedido = input.required<PedidoAtaque>();
  /** No cartão do canto, o resultado vai curto. */
  readonly compacta = input(false, { transform: booleanAttribute });

  protected readonly passo = linkedSignal<"ANTES" | "TESTE" | "DANO" | "FIM">(
    () => (this.pedido().soDano ? "DANO" : "ANTES"),
  );
  protected readonly situacao = linkedSignal<ReadonlySet<Situacao>>(() => {
    const simples = this.pedido().simples;
    return new Set(untracked(() => this.lerSituacao(Boolean(simples))));
  });
  protected readonly antes = linkedSignal(() => this.marcarDoPedido(({ momento }) =>
    momento !== INTENSIFICACAO));
  protected readonly vantagens = linkedSignal(() => {
    this.pedido();
    return untracked(() => this.lerVantagens());
  });
  protected readonly intensificacao = linkedSignal(() => this.marcarDoPedido(({ momento }) =>
    momento === INTENSIFICACAO));
  protected readonly pontoFraco = linkedSignal(() => {
    this.pedido();
    return untracked(() => (this.store.ficha()?.escolhas.maestria === MaestriaEnum.PONTO_FRACO
      ? Math.max(0, this.store.agente()?.atributos.INTELECTO ?? 0) : 0));
  });
  protected readonly maisDados = linkedSignal(() => this.pedido().dados ?? 0);
  protected readonly maisValor = signal(0);
  protected readonly teste = signal<TesteRoladoDto | null>(null);
  protected readonly recado = signal("");
  /** O que os toques gastaram, dito junto do resultado. */
  protected readonly pago = signal<readonly string[]>([]);
  protected readonly errou = signal(false);
  /** O alvo levou o golpe: no erro com aliado junto, o 1D4 é que diz. */
  protected readonly acertou = signal(false);
  private readonly letal = signal(false);
  private readonly insistiu = signal(false);
  private readonly partes = signal<readonly ParteRolada[]>([]);
  protected readonly modo = signal<"CERTEIRO" | "MIMADO" | null>(null);
  protected readonly usadosDepois = signal<ReadonlySet<string>>(new Set());
  private readonly guardada = signal<FichaNoAtaque | null>(null);

  private readonly ficha = computed<FichaNoAtaque | null>(() => {
    const [entrada, calculado] = [this.store.entrada(), this.store.agente()];
    return this.guardada()
      ?? (entrada && calculado && { entrada, calculado, itens: this.inventario.itens() });
  });
  /** O ataque sem nenhuma habilidade: diz o que ele é. */
  protected readonly base = computed(() => this.montar([]));
  protected readonly critico = computed(() => Boolean(this.teste()?.critico) || this.letal()
    || Boolean(this.pedido().acerto?.critico));
  protected readonly ataque = computed(() => this.montar([
    ...listarUsadas(this.antes()), ...listarUsadas(this.vantagens()),
    ...listarUsadas(this.intensificacao()),
  ]));

  protected readonly situacoes = computed(() => {
    const base = this.base();
    if (!base) return [];
    const maestria = this.store.ficha()?.escolhas.maestria;
    const conhecidas = this.jogo.conhecidas();
    const { corpoACorpo, explosivo, torreta } = base;
    const opcoes: readonly (readonly [Situacao, string, boolean])[] = [
      ["SIMPLES", "Ataque simples", !explosivo],
      ["FURTIVO", "Ataque furtivo", !explosivo],
      ["FRAGIL", "Alvo Frágil", true],
      ["FLANQUEANDO", "Flanqueando", corpoACorpo],
      ["ADJACENTE", "Alvo adjacente", !corpoACorpo && conhecidas.has(H.QUEIMA_ROUPA)],
      ["NA_MIRA", "Alvo na mira", !corpoACorpo && maestria !== MaestriaEnum.OLHO_FIXO],
      ["ALEM", "Um alcance além: −1 dado",
        !corpoACorpo && maestria !== MaestriaEnum.OLHO_FIXO],
      ["COM_ALIADO", "Alvo junto de um aliado: −1 dado",
        !corpoACorpo && maestria !== MaestriaEnum.OLHO_FIXO && !this.tem("NA_MIRA")],
      ["EM_CURTO", "Alvo em alcance curto", maestria === MaestriaEnum.VER_SEM_OLHOS],
    ];
    return opcoes.filter(([codigo, , cabe]) => cabe && !(torreta && codigo === "FURTIVO"))
      .map(([codigo, rotulo]) => ({ codigo, rotulo, ligado: this.tem(codigo) }));
  });
  protected readonly opcoesAntes = computed(() => this.listarOpcoes(entraNoAtaque));
  protected readonly opcoesVantagem = computed(() => (this.base()?.torreta ? []
    : DO_ESQUADRAO.map((habilidade): HabilidadeUsavel => ({
      codigo: habilidade, habilidade, nome: HABILIDADES[habilidade].nome,
      momento: null, custo: 0,
    }))));
  protected readonly opcoesIntensificacao = computed(() => this.listarOpcoes(entraNoDano));
  /** Há o que escolher antes do dano: aí o acerto para no passo dele. */
  protected readonly escolheAntesDoDano = computed(
    () => this.opcoesIntensificacao().length > 0 && this.intensificacao().length === 0,
  );

  protected readonly conta = computed(() => {
    const ataque = this.ataque();
    if (!ataque) return null;
    const { atributo, dados, valor } = ataque.teste;
    const somar = (origem: string, quanto: number) =>
      (quanto === 0 ? [] : [{ origem, valor: quanto }]);
    return {
      atributo: NOME_ATRIBUTO[atributo],
      dados: montarContaLivre([
        ...dados.parcelas,
        ...somar("Um alcance além", this.vale("ALEM") ? -1 : 0),
        ...somar("Alvo junto de um aliado", this.vale("COM_ALIADO") ? -1 : 0),
        ...somar("Somado agora", this.maisDados()),
      ]),
      valor: montarContaLivre([...valor.parcelas, ...somar("Somado agora", this.maisValor())]),
    };
  });

  protected readonly dadosTeste = computed(() => listarDadosTeste(this.teste()!));
  protected readonly podeMimar = computed(() => this.acharUsavel(H.MIMADO) !== null);
  protected readonly tocaveisTeste = computed(() => {
    const teste = this.teste();
    return teste && this.podeMimar() && this.passo() === "TESTE"
      ? new Set(teste.rolados.map((_, indice) => indice)) : null;
  });
  /** O que ainda muda um ataque que errou. */
  protected readonly remedios = computed(() => {
    const [ataque, teste] = [this.ataque(), this.teste()];
    if (!ataque || !teste) return [];
    const insiste = this.store.ficha()?.escolhas.maestria === MaestriaEnum.INSISTENCIA
      && ataque.corpoACorpo && !this.insistiu();
    return [
      ...(insiste ? [{
        rotulo: "Insistência: de novo, com −1 dado",
        fazer: () => {
          this.insistiu.set(true);
          this.mostrarTeste(rolarTeste({ ...teste, dados: teste.dados - 1 }));
        },
      }] : []),
      ...(ataque.torreta ? [] : this.amplificadores.lista()).filter(({ amplificador, desligado }) =>
        !desligado && AMPLIFICADORES[amplificador].refaz?.includes(ataque.teste.atributo))
        .map((instalado) => ({
          rotulo: `Amplificador ${AMPLIFICADORES[instalado.amplificador].nome}: refazer`,
          fazer: () => this.refazer(instalado, teste),
        })),
    ];
  });
  protected readonly letalidade = computed(() => (this.critico() || this.ataque()?.torreta ? null
    : this.jogo.obterAmplificador(AmplificadorEnum.LETALIDADE)));

  protected readonly furtivo = computed(() => {
    const ataque = this.ataque();
    return this.vale("FURTIVO") && ataque?.danoFurtivo ? ataque.danoFurtivo : null;
  });
  protected readonly previa = computed(() => {
    const [ataque, furtivo] = [this.ataque(), this.furtivo()];
    if (!ataque?.dano) return null;
    return {
      formula: ataque.dano.formula,
      extras: [
        ...(furtivo ? [`Furtivo ${escreverDado(furtivo)}`] : []),
        ...ataque.danoFragmentos.map(({ dados, origem, tipo }) =>
          `${origem} ${escreverFormula({ dados, fixo: 0 })} ${escreverTipoDano(tipo)}`),
      ],
    };
  });

  protected readonly rolados = computed(() => {
    const limite = this.limiteCerteiro();
    const modo = this.modo();
    return this.partes().map(({ nome, rolada, repartir }) => ({
      nome, rolada, dados: pintar(rolada, repartir),
      tocaveis: modo === null ? null : new Set(rolada.dados.flatMap(({ rerolado, valor }, indice) =>
        (modo === "MIMADO" || (!rerolado && valor <= limite) ? [indice] : []))),
    }));
  });
  protected readonly gruposDano = computed(() => {
    const rolados = this.rolados();
    return rolados.map(({ nome, rolada, tocaveis }) => ({
      nome: rolados.length > 1 ? nome : undefined,
      dados: rolada.dados, fixo: rolada.fixo, tocaveis,
    }));
  });
  protected readonly total = computed(() =>
    this.partes().reduce((soma, { rolada }) => soma + rolada.total, 0));
  /** O que dizer ao Mestre: quanto de cada tipo. */
  protected readonly danos = computed(() => juntarDanos(
    this.partes().flatMap(({ rolada, repartir }) => repartir(rolada.total))));
  protected readonly porTipo = computed(() =>
    this.danos().map(({ nome, total }) => `${total} ${nome}`));
  protected readonly condicoes = computed(() => (this.ataque()?.condicoes ?? []).map((condicao) => {
    const { nome, resiste } = CONDICOES[condicao.condicao];
    const semTeste = condicao.dt === null || this.critico();
    return [
      nome,
      semTeste ? "sem teste"
        : `${resiste.map((atributo) => NOME_ATRIBUTO[atributo]).join(" ou ")} contra DT `
          + condicao.dt,
      condicao.dadoPorAcumulo && `${escreverFormula({
        dados: [condicao.dadoPorAcumulo], fixo: 0,
      })} por acúmulo`,
      condicao.turnos > 0 && `${condicao.turnos} ${condicao.turnos === 1 ? "turno" : "turnos"}`,
      condicao.maximoAcumulos !== null && `até ${condicao.maximoAcumulos} acúmulos`,
    ].filter(Boolean).join(", ");
  }));
  private readonly limiteCerteiro = computed(() => {
    const [numero] = this.contarHabilidade(H.GOLPE_CERTEIRO);
    return numero && "total" in numero.valor ? numero.valor.total : 0;
  });

  protected readonly mimado = computed<readonly OpcaoMarca[]>(() => (
    this.podeMimar() && !this.critico() && this.partes().length > 0 ? [{
      codigo: "MIMADO", rotulo: "Mimado: toque num dado (1 E cada)",
      ligado: this.modo() === "MIMADO",
    }] : []));

  /** O que ainda se gasta depois do dano. */
  protected readonly refinamentos = computed(() => {
    const ataque = this.ataque();
    if (!ataque || !this.acertou() || this.vale("SIMPLES")) return [];
    const usados = this.usadosDepois();
    const cabe = (habilidade: HabilidadeEnum) =>
      (this.podeNoAtaque(habilidade) && !usados.has(habilidade)
        ? this.acharUsavel(habilidade) : null);
    const [certeiro, regeneracao, ruptura] = [
      H.GOLPE_CERTEIRO, H.REGENERACAO, H.RUPTURA,
    ].map(cabe);
    return [
      ...(certeiro && !this.critico() && this.partes().length > 0 ? [{
        rotulo: `Golpe Certeiro: rerolar dados até ${this.limiteCerteiro()} (${certeiro.custo} E)`,
        fazer: () => {
          this.gastarDepois(certeiro);
          this.modo.set("CERTEIRO");
        },
      }] : []),
      ...(regeneracao ? [{
        rotulo: `Regeneração: recuperar Vida (${regeneracao.custo} E)`,
        fazer: () => this.regenerar(regeneracao),
      }] : []),
      ...(ruptura ? [{
        rotulo: `Ruptura: baixar a resistência (${ruptura.custo} E)`,
        fazer: () => {
          this.gastarDepois(ruptura);
          const [normal, noCritico] = this.contarHabilidade(H.RUPTURA, ataque.teste.atributo);
          const { valor } = this.critico() ? noCritico : normal;
          this.recado.set(`Ruptura: a resistência do alvo a este tipo cai ${
            "total" in valor ? valor.total : 0} até o início do seu próximo turno.`);
        },
      }] : []),
    ];
  });

  /** O que pode vir depois deste golpe. */
  protected readonly proximos = computed(() => {
    const base = this.base();
    if (!base) return [];
    const { depois = [], itemId } = this.pedido();
    const [seguinte, ...resto] = depois;
    const deNovo = { janela: "ATAQUE", itemId, arremesso: this.pedido().arremesso } as const;
    const noTurno = new Set(this.jogo.estado()?.usos.filter(({ turno }) => turno > 0)
      .map(({ id }) => id));
    const pago = (habilidade: HabilidadeEnum) => (noTurno.has(habilidade)
      ? null : this.acharUsavel(habilidade));
    const duplo = this.vale("SIMPLES") || base.explosivo ? null : pago(H.ATAQUE_DUPLO);
    const par = this.critico() && base.akimbo && !this.errou()
      ? pago(H.COMBATER_COM_DUAS_ARMAS) : null;
    const emendar = this.critico() && base.corpoACorpo && !this.errou() ? pago(H.EMENDAR) : null;
    const furia = this.jogo.conhecidas().has(H.MUSCULATURA_DE_IMPACTO)
      && (this.jogo.estado()?.furia ?? 0) >= FURIA_ATAQUE_EXTRA;
    return [
      ...(seguinte ? [{
        rotulo: "Próximo golpe do combo",
        fazer: () => this.jogo.abrir({ janela: "ATAQUE", ...seguinte, depois: resto }),
      }] : []),
      ...(duplo ? [{
        rotulo: `Ataque Duplo (${duplo.custo} E)`,
        fazer: () => this.atacarDeNovo(duplo, {
          ...deNovo, habilidades: listarUsadas([...this.antes(), ...this.intensificacao()]),
        }),
      }] : []),
      ...(par ? [{
        rotulo: `Com o par: ataque simples (${par.custo} E)`,
        fazer: () => this.atacarDeNovo(par, { ...deNovo, habilidades: [], simples: true }),
      }, {
        rotulo: `Com o par: alvo Exposto (${par.custo} E)`,
        fazer: () => {
          this.gastarDepois(par);
          this.recado.set("O alvo fica Exposto até o fim do seu próximo turno.");
        },
      }] : []),
      ...(emendar ? [{
        rotulo: `Emendar: ataque simples em outro alvo (${emendar.custo} E)`,
        fazer: () => this.atacarDeNovo(emendar, { ...deNovo, habilidades: [], simples: true }),
      }] : []),
      ...(furia ? [{
        rotulo: `Ataque simples extra (${FURIA_ATAQUE_EXTRA} de Fúria)`,
        fazer: () => {
          this.store.mudar({
            tipo: "SOMAR", parte: "estado.furia", diferenca: -FURIA_ATAQUE_EXTRA,
          });
          this.jogo.abrir({ ...deNovo, habilidades: [], simples: true, semFuria: true });
        },
      }] : []),
    ];
  });

  /** O que está marcado na ficha já entra; no toque direto, o dado rola junto. */
  ngOnInit(): void {
    const marcadas = [
      ...marcarDoPasso(this.jogo.usaveis(), [], this.pedido().daMesa), ...this.marcas.usos(),
    ];
    this.antes.update((atual) => juntarUsos(atual, marcadas, this.opcoesAntes()));
    this.intensificacao.update(
      (atual) => juntarUsos(atual, marcadas, this.opcoesIntensificacao()),
    );
    const { direto, soDano, acerto } = this.pedido();
    /** O teste saiu antes e acertou: o que vem depois do dano continua valendo. */
    if (acerto) this.acertou.set(true);
    if (!direto) return;
    if (soDano) this.rolarDano();
    /** Rolar o Explosivo gasta o item: este espera a confirmação. */
    else if (!this.base()?.explosivo) this.rolar();
  }

  protected alternar(codigo: string): void {
    this.situacao.update((atual) => alternarCodigo(atual, codigo as Situacao));
    /** O ataque simples só aceita as Passivas. */
    if (this.tem("SIMPLES")) {
      const passivas = (usos: readonly UsoMarcado[]) =>
        usos.filter(({ usavel }) => usavel.momento === PASSIVA);
      this.antes.update(passivas);
      this.intensificacao.update(passivas);
    }
  }

  protected rolar(): void {
    const [conta, ataque, ficha] = [this.conta(), this.ataque(), this.ficha()];
    if (!conta || !ataque || !ficha) return;
    const item = this.inventario.itens().find(({ id }) => id === this.pedido().itemId);
    const furtivo = this.jogo.estado()?.condicoes
      .find(({ condicao }) => condicao === CondicaoEnum.FURTIVO);
    const junto: readonly MudancaDto[] = [
      ...(ataque.explosivo && item && ehItemDoLivro(item)
        ? this.inventario.listarMudancasGastar(
          item, item.sobrecarregada ? { sobrecarregada: null } : {},
        ) : []),
      /** Atacar tira do furtivo. */
      ...(furtivo
        ? [{ tipo: "TIRAR", parte: "estado.condicoes", id: furtivo.id } as const] : []),
    ];
    this.guardada.set(ficha);
    this.jogo.cobrar(this.antes(), ...junto);
    this.anotarGasto(this.antes());
    this.mostrarTeste(rolarTeste({
      dados: conta.dados.total, valorFixo: conta.valor.total,
      margemCritico: ataque.margemCritico,
    }));
    this.passo.set("TESTE");
  }

  protected rerolarTeste(indice: number): void {
    const teste = this.teste();
    if (teste && this.mimar()) this.mostrarTeste(rerolarDadoTeste(teste, indice));
  }

  /** A mesma rolagem, agora na janela, para escolher a situação e os bônus antes. */
  protected rolarComSituacao(): void {
    const { itemId, arremesso } = this.pedido();
    this.jogo.abrir({ janela: "ATAQUE", itemId, arremesso, habilidades: [], direto: false });
  }

  /** `jaEscolheu`: o que entra antes do dano já estava à vista, e o dado rola direto. */
  protected acertar(letal = false, jaEscolheu = false): void {
    const amplificador = this.letalidade();
    if (letal && amplificador) {
      this.recado.set(this.amplificadores.usarRolando(amplificador));
      this.letal.set(true);
    }
    /** Decidido antes de o acerto mudar o que cabe. */
    const escolhe = this.escolheAntesDoDano();
    this.acertou.set(true);
    /** O que foi guardado no combo e não serve mais neste golpe sai daqui. */
    const cabem = new Set(this.opcoesIntensificacao().map(({ codigo }) => codigo));
    this.intensificacao.update((usos) => usos.filter(({ usavel }) => cabem.has(usavel.codigo)));
    this.passo.set("DANO");
    if ((jaEscolheu || !escolhe) && this.ataque()?.dano) this.rolarDano();
  }

  protected errar(): void {
    this.errou.set(true);
    if (!this.vale("COM_ALIADO")) {
      this.passo.set("FIM");
      return;
    }
    const lado = sortearDado(4);
    const noAliado = lado % 2 === 0;
    this.acertou.set(!noAliado);
    this.recado.set(`Errou com um aliado junto: ${lado} no 1D4. O ataque acerta ${
      noAliado ? "um aliado, que não pode reagir" : "o alvo"}.`);
    this.passo.set("DANO");
  }

  protected rolarDano(): void {
    const ataque = this.ataque();
    if (!ataque) return;
    const maximizar = this.critico();
    const rolar = (formula: FormulaDto) => rolarFormula({ formula, maximizar });
    const { dano } = ataque;
    const furtivo = this.furtivo();
    const inteiro = (tipo: TipoDanoCompletoDto | null) => (total: number) =>
      [{ dano: total, tipo }];
    this.partes.set(!dano ? [] : [
      {
        nome: ataque.nome, rolada: rolar(dano.formula),
        repartir: (total) => repartirDano(total, dano),
      },
      ...(furtivo ? [{
        nome: "Furtivo", rolada: rolar({ dados: [furtivo.dado], fixo: 0 }),
        repartir: inteiro(furtivo.tipo),
      }] : []),
      ...ataque.danoFragmentos.map(({ dados, origem, tipo }) =>
        ({ nome: origem, rolada: rolar({ dados, fixo: 0 }), repartir: inteiro(tipo) })),
    ]);
    this.jogo.cobrar(this.intensificacao(), ...this.ganharFuria(ataque));
    this.anotarGasto(this.intensificacao());
    this.registrarDano();
    this.jogo.golpe.set(null);
    this.passo.set("FIM");
  }

  protected alternarMimado(): void {
    this.modo.update((modo) => (modo === "MIMADO" ? null : "MIMADO"));
  }

  protected tocarDado(parte: number, dado: number): void {
    if (this.modo() === "MIMADO" && !this.mimar()) return;
    this.partes.update((partes) => partes.map((atual, indice) => (indice === parte
      ? { ...atual, rolada: rerolarDadoFormula(atual.rolada, dado) } : atual)));
    this.registrarDano();
  }

  protected fechar(): void {
    this.jogo.fechar();
  }

  /** Uma margem de 1 é só o 20; de 2, o 19 e o 20. */
  protected margem(margem: number): string {
    return margem <= 1 ? "20" : `${21 - margem} a 20`;
  }

  protected tem(codigo: Situacao): boolean {
    return this.situacao().has(codigo);
  }

  /** Uma situação ligada que também cabe neste ataque. */
  protected vale(codigo: Situacao): boolean {
    return this.situacoes().some((opcao) => opcao.codigo === codigo && opcao.ligado);
  }

  private montar(usadas: readonly UsoHabilidadeDto[]): AtaqueMontado | null {
    const ficha = this.ficha();
    if (!ficha) return null;
    const { arremesso, itemId } = this.pedido();
    return montarAtaque({
      ...ficha, itemId, arremesso, usadas,
      adjacente: this.tem("ADJACENTE"), naMira: this.tem("NA_MIRA"),
      alvoFragil: this.tem("FRAGIL"), flanqueando: this.tem("FLANQUEANDO"),
      alvoEmCurto: this.tem("EM_CURTO"),
      ...(this.pontoFraco() > 0 && { intelectoPontoFraco: this.pontoFraco() }),
    });
  }

  private lerSituacao(simples: boolean): readonly Situacao[] {
    const condicoes = new Set(this.store.agente()?.condicoes.map(({ condicao }) => condicao));
    return [
      ...(simples ? ["SIMPLES" as const] : []),
      ...(condicoes.has(CondicaoEnum.FURTIVO) ? ["FURTIVO" as const] : []),
      ...(condicoes.has(CondicaoEnum.FLANQUEANDO) ? ["FLANQUEANDO" as const] : []),
    ];
  }

  /** O que um aliado já pôs na ficha entra marcado. */
  private lerVantagens(): readonly UsoMarcado[] {
    const efeitos = this.jogo.estado()?.efeitos ?? [];
    return this.opcoesVantagem().filter(({ habilidade }) => efeitos.some(({ efeito, potencial }) =>
      efeito === habilidade
      && (habilidade !== H.EXTRAIR_POTENCIAL || potencial?.tipo === "DADO_DE_DANO")))
      .map((usavel) => ({ usavel }));
  }

  private marcarDoPedido(cabe: (usavel: HabilidadeUsavel) => boolean): readonly UsoMarcado[] {
    const { habilidades } = this.pedido();
    return untracked(() => habilidades.flatMap(({ escolha, habilidade, pontos }) => {
      const usavel = this.acharUsavel(habilidade);
      return usavel && cabe(usavel) ? [{ usavel, escolha, pontos }] : [];
    }));
  }

  private listarOpcoes(
    entra: (usavel: HabilidadeUsavel, alvo: AlvoDoUso) => boolean,
  ): readonly HabilidadeUsavel[] {
    const alvo = this.alvoDoUso();
    const simples = this.tem("SIMPLES");
    return alvo ? this.jogo.usaveis().filter((usavel) =>
      entra(usavel, alvo) && (!simples || usavel.momento === PASSIVA)) : [];
  }

  private alvoDoUso(): AlvoDoUso | null {
    const base = this.base();
    if (!base || base.torreta) return null;
    return {
      atributo: base.teste.atributo, corpoACorpo: base.corpoACorpo,
      armaDeFogo: base.armaDeFogo, akimbo: base.akimbo,
      furtivo: this.vale("FURTIVO"), critico: this.critico(),
    };
  }

  private podeNoAtaque(habilidade: HabilidadeEnum): boolean {
    const alvo = this.alvoDoUso();
    return alvo !== null && podeNoGolpe(habilidade, alvo);
  }

  private anotarGasto(usos: readonly UsoMarcado[]): void {
    const texto = descreverGasto(usos, this.jogo.somarCusto(usos));
    if (texto) this.pago.update((antes) => [...antes, texto]);
    this.marcas.desmarcar(usos);
  }

  private acharUsavel(habilidade: HabilidadeEnum): HabilidadeUsavel | null {
    return this.jogo.usaveis().find((usavel) => usavel.habilidade === habilidade) ?? null;
  }

  private contarHabilidade(habilidade: HabilidadeEnum, atributoAtaque?: AtributoEnum) {
    const agente = this.store.agente();
    const ficha = this.store.ficha();
    return agente && ficha ? calcularNumerosHabilidade({
      habilidade, atributos: agente.atributos, nivel: ficha.escolhas.nivel, bonus: agente.bonus,
      ajustes: ficha.ajustes, atributoAtaque,
    }) : [];
  }

  private mimar(): boolean {
    const mimado = this.acharUsavel(H.MIMADO);
    if (mimado) this.jogo.cobrar([{ usavel: mimado }]);
    return mimado !== null;
  }

  private gastarDepois(usavel: HabilidadeUsavel, ...junto: readonly MudancaDto[]): void {
    this.jogo.cobrar([{ usavel }], ...junto);
    this.usadosDepois.update((usados) => new Set([...usados, usavel.codigo]));
  }

  private regenerar(usavel: HabilidadeUsavel): void {
    const [numero] = this.contarHabilidade(H.REGENERACAO);
    if (!numero || "total" in numero.valor) return;
    const rolada = rolarFormula({ formula: numero.valor });
    const { total } = rolada;
    this.gastarDepois(usavel, ...this.jogo.preverCura(total));
    this.recado.set(`Regeneração: ${total} de Vida.`);
    this.jogo.registrar({
      titulo: "Regeneração", detalhe: escreverFormula(numero.valor), total: String(total),
      resultado: guardarFormula(rolada),
    });
  }

  private refazer(instalado: AgenteAmplificadorDto, teste: TesteRoladoDto): void {
    this.recado.set(this.amplificadores.usarRolando(instalado));
    this.mostrarTeste(rolarTeste(teste));
  }

  private atacarDeNovo(usavel: HabilidadeUsavel, pedido: PedidoAtaque): void {
    this.jogo.cobrar([{ usavel }]);
    this.jogo.abrir(pedido);
  }

  /** Cada acerto corpo a corpo dá 1 de Fúria, até o Vigor. O ataque extra pago com ela não dá. */
  private ganharFuria({ corpoACorpo }: AtaqueMontado): readonly MudancaDto[] {
    const furia = this.jogo.estado()?.furia ?? 0;
    const gasta = this.intensificacao()
      .find(({ usavel }) => usavel.habilidade === H.MUSCULATURA_DE_IMPACTO)?.pontos ?? 0;
    const ganha = corpoACorpo && !this.pedido().semFuria
      && this.jogo.conhecidas().has(H.MUSCULATURA_DE_IMPACTO)
      && furia - gasta < (this.store.agente()?.atributos.VIGOR ?? 0);
    return ganha ? [{ tipo: "SOMAR", parte: "estado.furia", diferenca: 1 }] : [];
  }

  private mostrarTeste(teste: TesteRoladoDto): void {
    this.teste.set(teste);
    const { itemId, arremesso } = this.pedido();
    this.jogo.golpe.set({ itemId, arremesso, total: teste.total, critico: teste.critico });
    this.jogo.registrar({
      titulo: `Ataque: ${this.ataque()?.nome ?? ""}`,
      detalhe: `${teste.rolados.length}D20 (${teste.rolados.join(", ")})`,
      total: String(teste.total), critico: teste.critico, resultado: guardarTeste(teste),
    });
  }

  private registrarDano(): void {
    if (this.partes().length === 0) return;
    this.jogo.registrar({
      titulo: `Dano: ${this.ataque()?.nome ?? ""}`, detalhe: this.porTipo().join(" + "),
      total: String(this.total()), critico: this.critico(),
      resultado: {
        ...guardarFormula(...this.partes().map(({ rolada, repartir }) =>
          ({ ...rolada, dano: tipoUnico(rolada, repartir) }))),
        ...(this.danos().length > 0 && { danos: [...this.danos()] }),
      },
    });
  }
}

/** O que veio no pedido, mais o que está marcado na ficha e cabe aqui. */
function juntarUsos(
  atual: readonly UsoMarcado[], marcadas: readonly UsoMarcado[],
  opcoes: readonly HabilidadeUsavel[],
): readonly UsoMarcado[] {
  const cabem = new Set(opcoes.map(({ codigo }) => codigo));
  const ja = new Set(atual.map(({ usavel }) => usavel.codigo));
  return [...atual, ...marcadas.filter(({ usavel }) =>
    cabem.has(usavel.codigo) && !ja.has(usavel.codigo))];
}

function escreverDado({ dado, tipo }: NonNullable<AtaqueMontado["danoFurtivo"]>): string {
  return `${escreverFormula({ dados: [dado], fixo: 0 })} ${escreverTipoDano(tipo)}`;
}
