import {
  Component, computed, inject, input, linkedSignal, signal, untracked, type OnInit,
} from "@angular/core";
import { NOME_ATRIBUTO } from "@contratados-rpg/shared/motores/v5/atributos";
import { escreverFormula } from "@contratados-rpg/shared/motores/v5/comum";
import {
  AtributoEnum, CondicaoEnum, GrauLesaoEnum, HabilidadeEnum, ItemEnum, MaestriaEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import { CONDICOES, NOME_LESAO } from "@contratados-rpg/shared/motores/v5/estado";
import type { AgenteItemAtivoDto, MudancaDto } from "@contratados-rpg/shared/motores/v5/gravacao";
import {
  calcularCura, ENERGETICOS, ENERGETICOS_POR_DIA, ITENS_CURA, ITENS_TOMADOS,
} from "@contratados-rpg/shared/motores/v5/recuperacao";
import {
  rolarFormula, type FormulaRoladaDto,
} from "@contratados-rpg/shared/motores/v5/rolagem";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { InventarioAgente } from "../../inventario-agente";
import { nomearTomado, obterDtItem, TIRA_CONDICAO } from "../../itens-tomaveis";
import { criarCodigo, JogoAgente, type PedidoItem } from "../../jogo-agente";
import { guardarFormula } from "../../resultado-guardado";
import type { HabilidadeUsavel, UsoMarcado } from "../../usos-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { DadosRolados } from "../dados-rolados/dados-rolados.component";
import { Escolha } from "../escolha/escolha.component";
import { Marcas } from "../marcas/marcas.component";
import { UsosHabilidade } from "../usos-habilidade/usos-habilidade.component";

const H = HabilidadeEnum;
const EM_MIM = "EM_MIM";
const NUM_ALIADO = "NUM_ALIADO";
const NADA_SE_PERDE = "NADA_SE_PERDE";
const MARGEM_MAOS_FIRMES = 19;
const DT_DESFIBRILADOR = 10;
const DT_POR_DESFIBRILADA = 5;
/** As que entram ao usar um Item Medicinal. */
const COM_ITEM: readonly HabilidadeEnum[] = [
  H.CURANDEIRO, H.FLUIDO_MEDICINAL, H.COMPETENTE, H.PRIMEIROS_SOCORROS, H.ESTANCAR,
  H.TECNICO_DE_EMERGENCIA, H.SOCORRO_IMEDIATO,
];
/** Estes não valem em si mesmo. */
const SO_EM_ALIADO: readonly ItemEnum[] = [ItemEnum.ESTABILIZADOR_DE_LESAO, ItemEnum.DESFIBRILADOR];

/** Usar um item: em quem, com quais habilidades, o teste e o que ele faz. */
@Component({
  selector: "app-janela-item",
  imports: [AvisoFicha, Botao, DadosRolados, Escolha, Marcas, UsosHabilidade],
  templateUrl: "./janela-item.component.html",
  styleUrl: "../formulario-ficha.scss",
})
export class JanelaItem implements OnInit {
  private readonly store = inject(FichaAgenteStore);
  private readonly jogo = inject(JogoAgente);
  private readonly inventario = inject(InventarioAgente);

  readonly pedido = input.required<PedidoItem>();

  protected readonly ALVOS = [
    { valor: EM_MIM, rotulo: "Em mim" }, { valor: NUM_ALIADO, rotulo: "Num aliado" },
  ];
  protected readonly alvo = linkedSignal<string>(() =>
    (SO_EM_ALIADO.includes(this.pedido().item) || this.pedido().preparo?.emAliado
      ? NUM_ALIADO : EM_MIM));
  protected readonly marcadas = signal<readonly UsoMarcado[]>([]);
  protected readonly comEsterilizante = signal(false);
  protected readonly naoGasta = linkedSignal(() => {
    this.pedido();
    return untracked(() => this.podeNaoGastar());
  });
  protected readonly lesao = signal("");
  /** A cura ou a duração já rolada. */
  protected readonly rolada = signal<FormulaRoladaDto | null>(null);

  protected readonly item = computed(() => this.pedido().item);
  protected readonly emAliado = computed(() => this.alvo() === NUM_ALIADO);
  protected readonly soEmAliado = computed(() => SO_EM_ALIADO.includes(this.item()));
  protected readonly cura = computed(() => ITENS_CURA[this.item()] ?? null);
  private readonly energetico = computed(() => ENERGETICOS[this.item()] ?? null);
  private readonly tomado = computed(() => ITENS_TOMADOS[this.item()] ?? null);
  protected readonly dt = computed(() => obterDtItem(this.item()));
  protected readonly resolvendo = computed(() => this.pedido().preparo !== undefined);
  private readonly maosFirmes = computed(() =>
    this.store.ficha()?.escolhas.maestria === MaestriaEnum.MAOS_FIRMES);
  protected readonly falhou = computed(() =>
    this.pedido().feito?.passou === false && !this.maosFirmes());

  protected readonly opcoes = computed<readonly HabilidadeUsavel[]>(() => (this.cura()
    ? this.jogo.usaveis().filter(({ habilidade }) => habilidade && COM_ITEM.includes(habilidade))
    : []));
  private readonly esterilizante = computed(() => (this.cura() ? this.inventario.doLivro()
    .find(({ item, quebrado }) => item === ItemEnum.ESTERILIZANTE_MEDICINAL && !quebrado) : null));
  protected readonly extras = computed(() => [
    ...(this.esterilizante() ? [{
      codigo: "ESTERILIZANTE", rotulo: "Gastar um Esterilizante junto",
      ligado: this.comEsterilizante(),
    }] : []),
    ...(this.podeNaoGastar() ? [{
      codigo: NADA_SE_PERDE, rotulo: "Nada se Perde: não gasta o item", ligado: this.naoGasta(),
    }] : []),
  ]);
  /** O Analgésico cobre uma lesão Leve ou Grave. */
  protected readonly lesoes = computed(() => (this.item() === ItemEnum.ANALGESICO
    && !this.emAliado() ? (this.jogo.estado()?.lesoes ?? [])
      .filter(({ grau, suprimida }) => grau !== GrauLesaoEnum.MORTAL && !suprimida)
      .map(({ atributo, grau, id }) => ({
        valor: id, rotulo: `${NOME_LESAO[grau]} em ${NOME_ATRIBUTO[atributo]}`,
      })) : []));

  protected readonly formula = computed(() => {
    const agente = this.store.agente();
    if (!agente || !this.cura()) return this.tomado()?.duracao ?? null;
    const { habilidades, esterilizante } = this.pedido().preparo ?? {
      habilidades: this.marcadas().flatMap(({ usavel }) => usavel.habilidade ?? []),
      esterilizante: this.comEsterilizante(),
    };
    return calcularCura({
      item: this.item(), atributos: agente.atributos, habilidades, esterilizante,
      falha: this.falhou(),
    });
  });
  protected readonly escrita = computed(() => {
    const formula = this.formula();
    return this.cura() && formula ? `Cura ${escreverFormula(formula)}.` : "";
  });
  protected readonly avisos = computed(() => {
    const estado = this.jogo.estado();
    if (!estado) return "";
    const item = this.item();
    const naCena = estado.usos.some(({ cena, id }) => id === item && cena > 0);
    return [
      ...this.jogo.listarAvisos(this.marcadas()),
      this.energetico() && estado.energeticosDia >= ENERGETICOS_POR_DIA
        && `Já foram ${estado.energeticosDia} Energéticos hoje, e o limite é `
          + `${ENERGETICOS_POR_DIA}.`,
      (item === ItemEnum.CONFORTO_PESSOAL || item === ItemEnum.CARGA_VITAL) && naCena
        && "Só vale uma vez por cena, e já foi.",
      this.tomado() && !this.emAliado()
        && estado.itensAtivos.some((ativo) => ativo.item === item)
        && "Este item ainda está em efeito: usar de novo soma outro.",
    ].filter(Boolean).join(" ");
  });
  protected readonly rotuloUsar = computed(() =>
    (this.dt() === null ? "Usar" : `Testar Medicina, DT ${this.dt()}`));
  protected readonly ajudaMorrendo = computed(() => {
    const ajuda = this.cura()?.testeMorrendo;
    return ajuda ? `Tirar alguém de Morrendo: +${ajuda.dados} ${
      ajuda.dados === 1 ? "dado" : "dados"} e +${ajuda.valor}` : "";
  });

  /** O que dizer do resultado. */
  protected readonly desfecho = computed(() => {
    const total = this.rolada()?.total ?? 0;
    const quem = this.emAliado() ? "O aliado" : "O agente";
    const { habilidades = [] } = this.pedido().preparo ?? {};
    const item = this.item();
    if (this.cura()) {
      return [
        `${quem} recupera ${total} de Vida.`,
        habilidades.includes(H.ESTANCAR) && "Estancar: sai também uma condição de dano dele.",
        habilidades.includes(H.TECNICO_DE_EMERGENCIA) && "Técnico de Emergência: ele deixa de "
          + "estar Machucado.",
        this.emAliado()
          && this.store.ficha()?.escolhas.maestria === MaestriaEnum.CURATIVO_REFORCADO
          && `Curativo Reforçado: ele ganha ${Math.max(0, this.medicina())} de resistência a dano `
            + "até o início do seu próximo turno.",
      ].filter(Boolean).join(" ");
    }
    if (this.falhou()) return "O teste falhou: o item se perde sem efeito.";
    if (item === ItemEnum.DESFIBRILADOR) {
      return `A DT do teste de Morrendo cai ${total * 5} (${total} no 1D6 × 5). Agora teste se ele `
        + "quebra.";
    }
    if (item === ItemEnum.ESTABILIZADOR_DE_LESAO) {
      return "Uma lesão do aliado fica coberta até o fim da cena. Os −2 pontos de uma Mortal "
        + "continuam.";
    }
    const condicao = TIRA_CONDICAO[item];
    return [
      this.tomado() && !this.energetico()
        && `Dura ${total} ${total === 1 ? "turno" : "turnos"}.`,
      condicao && `${quem} deixa de estar ${CONDICOES[condicao].nome}, se estava.`,
    ].filter(Boolean).join(" ");
  });

  ngOnInit(): void {
    if (!this.resolvendo()) return;
    const formula = this.item() === ItemEnum.DESFIBRILADOR
      ? { dados: [{ quantidade: 1, faces: 6 }], fixo: 0 } : this.formula();
    if (!formula || (this.falhou() && !this.cura())) return;
    const rolada = rolarFormula({
      formula, maximizar: Boolean(this.cura()) && this.pedido().feito?.teste.critico,
    });
    this.rolada.set(rolada);
    this.jogo.registrar({
      titulo: nomearTomado(this.item()), detalhe: escreverFormula(formula),
      total: String(rolada.total), critico: this.pedido().feito?.teste.critico,
      resultado: guardarFormula(rolada),
    });
  }

  protected alternar(codigo: string): void {
    if (codigo === NADA_SE_PERDE) this.naoGasta.update((atual) => !atual);
    else this.comEsterilizante.update((atual) => !atual);
  }

  /** Gasta o item e o que entra junto; depois, o teste ou o efeito. */
  protected usar(): void {
    const { id, item } = this.pedido();
    const naFicha = this.inventario.doLivro().find((atual) => atual.id === id);
    if (!naFicha) return;
    const esterilizante = this.comEsterilizante() ? this.esterilizante() : null;
    const preparo = {
      emAliado: this.emAliado(), esterilizante: Boolean(esterilizante),
      habilidades: this.marcadas().flatMap(({ usavel }) => usavel.habilidade ?? []),
    };
    const contar = (codigo: string): UsoMarcado =>
      ({ usavel: { codigo, nome: "", momento: null, custo: 0 } });
    this.jogo.cobrar(
      [
        ...this.marcadas(), contar(item), ...(this.naoGasta() ? [contar(NADA_SE_PERDE)] : []),
      ],
      ...(this.naoGasta() ? [] : this.inventario.listarMudancasGastar(naFicha)),
      ...(esterilizante ? this.inventario.listarMudancasGastar(esterilizante) : []),
    );
    const dt = this.dt();
    if (dt === null) {
      this.jogo.abrir({ janela: "ITEM", id, item, preparo });
      return;
    }
    this.jogo.abrir({
      janela: "TESTE", titulo: nomearTomado(item), atributo: AtributoEnum.MEDICINA, dt,
      ...(this.maosFirmes() && {
        margemCritico: MARGEM_MAOS_FIRMES,
        nota: "Mãos Firmes: a falha não conta, e a margem de crítico é 19.",
      }),
      desfecho: (feito) => ({
        texto: "",
        acoes: [{
          rotulo: "Continuar",
          fazer: () => this.jogo.abrir({ janela: "ITEM", id, item, preparo, feito }),
        }],
      }),
    });
  }

  /** Só o teste de quem tira alguém de Morrendo, com o que o item soma. O item é gasto. */
  protected ajudarMorrendo(): void {
    const { id, item } = this.pedido();
    const naFicha = this.inventario.doLivro().find((atual) => atual.id === id);
    const ajuda = this.cura()?.testeMorrendo;
    if (!naFicha || !ajuda) return;
    const origem = nomearTomado(item);
    this.inventario.gastar(naFicha);
    this.jogo.abrir({
      janela: "TESTE", titulo: "Tirar de Morrendo", atributo: AtributoEnum.MEDICINA,
      dados: [{ origem, valor: ajuda.dados }], valor: [{ origem, valor: ajuda.valor }],
      nota: "A DT é a do teste de Morrendo de quem recebe.",
    });
  }

  protected concluir(): void {
    const mudancas = this.listarEfeitos();
    if (mudancas.length > 0) this.store.mudar(...mudancas);
    if (this.item() !== ItemEnum.DESFIBRILADOR) {
      this.jogo.fechar();
      return;
    }
    const usos = this.jogo.estado()?.usos.find(({ id }) => id === this.item())?.cena ?? 1;
    const { id } = this.pedido();
    this.jogo.abrir({
      janela: "TESTE", titulo: "O Desfibrilador aguentou?", atributo: AtributoEnum.INTELECTO,
      dt: DT_DESFIBRILADOR + DT_POR_DESFIBRILADA * (usos - 1),
      nota: "A DT sobe 5 por uso desde o último descanso: ajuste se ele foi usado em outra cena.",
      desfecho: ({ passou }) => (passou === false ? {
        texto: "Ele quebra.",
        acoes: [{
          rotulo: "Marcar como Quebrado",
          fazer: () => this.inventario.alterar(id, { quebrado: true }),
        }],
      } : { texto: "Ele continua inteiro." }),
    });
  }

  /** O que muda na ficha de quem recebe, quando é o próprio agente. */
  private listarEfeitos(): readonly MudancaDto[] {
    const [estado, agente] = [this.jogo.estado(), this.store.agente()];
    if (this.emAliado() || !estado || !agente) return [];
    const item = this.item();
    const total = this.rolada()?.total ?? 0;
    if (this.cura()) return this.jogo.preverCura(total);
    if (this.falhou()) return [];
    const energetico = this.energetico();
    const naHora = energetico && item !== ItemEnum.ADESIVO_DE_LIBERACAO_LENTA
      ? agente.unidadesDescanso.energia.total * energetico.multiplicador : 0;
    const ativo: AgenteItemAtivoDto = {
      id: criarCodigo(), item, ...(this.tomado() && { turnos: total }),
      ...(this.lesao() && { lesaoId: this.lesao() }),
    };
    const tira = TIRA_CONDICAO[item];
    return [
      ...(naHora > 0
        ? [{ tipo: "SOMAR", parte: "estado.energiaAtual", diferenca: naHora } as const] : []),
      ...(energetico
        ? [{ tipo: "SOMAR", parte: "estado.energeticosDia", diferenca: 1 } as const] : []),
      ...(this.tomado() || item === ItemEnum.CONFORTO_PESSOAL
        ? [{ tipo: "POR", parte: "estado.itensAtivos", elemento: ativo } as const] : []),
      ...(this.lesao() ? [{
        tipo: "ALTERAR", parte: "estado.lesoes", id: this.lesao(), campos: { suprimida: true },
      } as const] : []),
      ...estado.condicoes.filter(({ condicao }) => condicao === (tira as CondicaoEnum | undefined))
        .map(({ id }): MudancaDto => ({ tipo: "TIRAR", parte: "estado.condicoes", id })),
    ];
  }

  private podeNaoGastar(): boolean {
    return this.store.ficha()?.escolhas.maestria === MaestriaEnum.NADA_SE_PERDE
      && (this.item() in ITENS_CURA || obterDtItem(this.item()) !== null)
      && !this.jogo.estado()?.usos.some(({ id }) => id === NADA_SE_PERDE);
  }

  private medicina(): number {
    return this.store.agente()?.atributos.MEDICINA ?? 0;
  }
}
