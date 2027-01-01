import { Component, computed, effect, inject, linkedSignal, signal, viewChild } from "@angular/core";
import { NOME_ATRIBUTO } from "@contratados-rpg/shared/motores/v5/atributos";
import { AtributoEnum, HabilidadeEnum, MomentoHabilidadeEnum } from "@contratados-rpg/shared/motores/v5/enums";
import type {
  AgentePassoAtaqueDto, AgentePassoDto, AgentePassoTesteDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";

import { Icone } from "../../../../shared/icone/icone.component";
import { JanelaMontador } from "../../../../shared/janela-montador/janela-montador";
import { MontadorEditorTermos } from "../../../../shared/montador-rolagem/montador-editor-termos.component";
import { MontadorFita } from "../../../../shared/montador-rolagem/montador-fita.component";
import { analisarFormula, FORMULA_VAZIA } from "../../../../shared/montador-rolagem/montador-modelo";
import { ATRIBUTOS_MONTADOR } from "../../../../shared/montador-rolagem/montador-teste";
import { ResultadoRolagem } from "../../../../shared/resultado-rolagem/resultado-rolagem.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { Opcao } from "../../../../shared/ui/opcao/opcao.component";
import { PainelFlutuante } from "../../../../shared/ui/painel-flutuante/painel-flutuante.component";
import { Segmentado } from "../../../../shared/ui/segmentado/segmentado.component";
import { SegmentadoItem } from "../../../../shared/ui/segmentado/segmentado-item.component";
import { StepInput } from "../../../../shared/ui/stepper/step-input.component";
import { lerAmbienteMontador } from "../../ambiente-montador";
import { listarAtaques, type OpcaoAtaque } from "../../ataques-agente";
import { CombinacoesAgente, criarPasso, type TipoDoPasso } from "../../combinacoes-agente";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { InventarioAgente } from "../../inventario-agente";
import { criarCodigo, JogoAgente, type RolagemFeita } from "../../jogo-agente";
import {
  entraNoAtaque, entraNoDano, entraNoTeste, listarUsadas, marcarDoPasso, type AlvoDoUso,
  type HabilidadeUsavel, type UsoMarcado,
} from "../../usos-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { Marcas, type OpcaoMarca } from "../marcas/marcas.component";
import { UsosHabilidade } from "../usos-habilidade/usos-habilidade.component";

const BREAKPOINT_MOBILE = 560;
const POSICAO_INICIAL = { x: 40, y: 72 };
const MAXIMO_DE_PASSOS = 10;

const TIPOS: readonly { readonly tipo: TipoDoPasso; readonly rotulo: string; readonly curto: string }[] = [
  { tipo: "TESTE", rotulo: "Teste de atributo", curto: "Teste" },
  { tipo: "ATAQUE", rotulo: "Ataque", curto: "Ataque" },
  { tipo: "ROLAGEM", rotulo: "Dados livres", curto: "Livre" },
  { tipo: "HABILIDADE", rotulo: "Habilidade", curto: "Habilidade" },
];

/** As que só fazem sentido num teste ou num dano: numa rolagem livre não entram. */
const SO_COM_ARMA_OU_TESTE: ReadonlySet<HabilidadeEnum | undefined> = new Set([
  HabilidadeEnum.ESFORCO_EXTRA, HabilidadeEnum.MUSCULATURA_DE_IMPACTO,
]);

const codificarArma = ({ arremesso, itemId }: Pick<OpcaoAtaque, "arremesso" | "itemId">) =>
  `${arremesso ? "ARREMESSO:" : ""}${itemId ?? "SOCO"}`;

/**
 * A janela de montar uma combinação: a lista dos passos de um lado e, do outro, o montador editando
 * o passo escolhido. Fica junto das outras janelas, fora do painel das abas.
 */
@Component({
  selector: "app-montador-combinacao",
  imports: [
    AvisoFicha, Botao, BotaoIcone, Campo, Icone, Marcas, MontadorEditorTermos, MontadorFita, Opcao,
    PainelFlutuante, ResultadoRolagem, Segmentado, SegmentadoItem, StepInput, Tooltip,
    UsosHabilidade,
  ],
  templateUrl: "./montador-combinacao.component.html",
  styleUrls: ["../formulario-ficha.scss", "./montador-combinacao.component.scss"],
  host: {
    "(window:resize)": "aoRedimensionarTela()",
    "(window:pointermove)": "aoMoverPonteiro($event)",
    "(window:pointerup)": "janela.encerrarRedimensionamento()",
    "(window:pointercancel)": "janela.encerrarRedimensionamento()",
  },
})
export class MontadorCombinacao {
  private readonly store = inject(FichaAgenteStore);
  private readonly inventario = inject(InventarioAgente);
  private readonly jogo = inject(JogoAgente);
  private readonly combinacoes = inject(CombinacoesAgente);

  protected readonly rascunho = this.combinacoes.editando;
  protected readonly TIPOS = TIPOS;
  protected readonly posicaoInicial = POSICAO_INICIAL;
  protected readonly janela = new JanelaMontador({
    largura: 1040, altura: 720, larguraMinima: 360, alturaMinima: 440,
    posicaoInicial: POSICAO_INICIAL,
  });
  protected readonly mobile = signal(telaEstreita());
  private readonly painel = viewChild<PainelFlutuante>("painel");

  protected readonly nome = linkedSignal(() => this.rascunho()?.nome ?? "");
  protected readonly passos = linkedSignal(() => this.rascunho()?.passos ?? []);
  private readonly escolhido = linkedSignal(() => this.rascunho()?.passos[0]?.id ?? "");
  protected readonly erro = linkedSignal({ source: this.rascunho, computation: () => "" });
  /** O que saiu no último "Testar passo"; mudou o passo, sai da tela. */
  protected readonly testes = linkedSignal<unknown, readonly RolagemFeita[]>({
    source: () => [this.rascunho(), this.passos(), this.escolhido()],
    computation: () => [],
  });
  /** Nos dados livres, o texto toma o lugar da fita. */
  protected readonly escrevendo = signal(false);
  protected readonly peca = signal(0);
  /** O que cada tipo de um passo já tinha: trocar e voltar não perde nada. */
  private readonly guardados = new Map<string, AgentePassoDto>();

  protected readonly linhas = computed(() =>
    this.passos().map((passo) => this.combinacoes.descrever(passo)));
  protected readonly atual = computed(() => {
    const passos = this.passos();
    return passos.find(({ id }) => id === this.escolhido()) ?? passos[0] ?? null;
  });
  protected readonly linha = computed(() =>
    this.linhas().find(({ passo }) => passo === this.atual()) ?? null);
  protected readonly cabeMais = computed(() => this.passos().length < MAXIMO_DE_PASSOS);
  protected readonly custo = computed(() =>
    this.linhas().reduce((soma, { custo }) => soma + custo, 0));
  protected readonly aviso = computed(() => {
    const limite = this.store.agente()?.limiteGasto.total ?? 0;
    const usadas = this.passos().flatMap((passo) => ("habilidades" in passo
      ? (passo.habilidades ?? []).map(({ habilidade }) => habilidade) : []));
    return [
      this.custo() > limite && `Custa ${this.custo()} E, e o limite de gasto do turno é ${limite}.`,
      new Set(usadas).size < usadas.length
        && "A mesma habilidade só vale uma vez por turno, e aparece em mais de um passo.",
    ].filter(Boolean).join(" ");
  });

  protected readonly ambiente = computed(() => lerAmbienteMontador(this.store));
  protected readonly atributos = computed(() => {
    const agente = this.store.agente();
    return ATRIBUTOS_MONTADOR.map((atributo) => ({
      valor: atributo,
      nome: NOME_ATRIBUTO[atributo],
      sigla: atributo.slice(0, 3),
      total: agente?.atributos[atributo] ?? 0,
    }));
  });
  protected readonly armas = computed<readonly OpcaoMarca[]>(() => {
    const passo = this.atual();
    const atual = passo?.tipo === "ATAQUE" ? codificarArma(passo) : "";
    return listarAtaques(this.inventario.itens()).map((opcao) => {
      const codigo = codificarArma(opcao);
      return { codigo, rotulo: opcao.nome, ligado: codigo === atual };
    });
  });
  protected readonly soltas = computed<readonly OpcaoMarca[]>(() => {
    const passo = this.atual();
    const atual = passo?.tipo === "HABILIDADE" ? passo.codigo : "";
    return this.jogo.usaveis().map(({ codigo, custo, nome }) => ({
      codigo, rotulo: custo ? `${nome} (${custo} E)` : nome, ligado: codigo === atual,
    }));
  });
  /** As habilidades que cabem no passo escolhido. */
  protected readonly opcoes = computed(() => {
    const passo = this.atual();
    return passo ? this.jogo.usaveis().filter((usavel) => this.cabe(passo, usavel)) : [];
  });
  protected readonly marcados = computed(() => {
    const passo = this.atual();
    return passo && passo.tipo !== "HABILIDADE"
      ? marcarDoPasso(this.jogo.usaveis(), passo.habilidades, passo.daMesa) : [];
  });

  protected readonly formula = computed(() => {
    const passo = this.atual();
    return passo?.tipo === "ROLAGEM" ? passo.expressao : "";
  });
  private readonly analise = computed(() => analisarFormula(this.formula()));
  protected readonly pecas = computed(() => {
    const analise = this.analise();
    return analise.estado === "PECAS" ? analise.formula : FORMULA_VAZIA;
  });
  protected readonly recusada = computed(() => {
    const analise = this.analise();
    return analise.estado === "INVALIDA" ? analise.erro : "";
  });

  constructor() {
    // Outra combinação aberta: a janela volta à vista e esquece o que guardou da anterior.
    effect(() => {
      if (!this.rascunho()) return;
      this.guardados.clear();
      this.painel()?.restaurar();
    });
  }

  protected lerNome(evento: Event): void {
    this.nome.set((evento.target as HTMLInputElement).value);
    this.erro.set("");
  }

  protected escolher(id: string): void {
    this.escolhido.set(id);
    this.escrevendo.set(false);
    this.peca.set(0);
  }

  protected juntar(): void {
    const passo = criarPasso("TESTE");
    this.passos.update((passos) => [...passos, passo]);
    this.escolher(passo.id);
    this.erro.set("");
  }

  protected tirar(id: string): void {
    const posicao = this.passos().findIndex((passo) => passo.id === id);
    this.passos.update((passos) => passos.filter((passo) => passo.id !== id));
    const vizinho = this.passos()[Math.min(posicao, this.passos().length - 1)];
    if (this.escolhido() === id) this.escolher(vizinho?.id ?? "");
  }

  protected mover(indice: number, quanto: -1 | 1): void {
    this.passos.update((passos) => {
      const novos = [...passos];
      const [passo] = novos.splice(indice, 1);
      novos.splice(indice + quanto, 0, passo);
      return novos;
    });
  }

  protected trocarTipo(tipo: TipoDoPasso): void {
    const atual = this.atual();
    if (!atual || atual.tipo === tipo) return;
    this.guardados.set(`${atual.id}:${atual.tipo}`, atual);
    this.trocar(this.guardados.get(`${atual.id}:${tipo}`) ?? this.criarNoLugar(tipo, atual.id));
  }

  /** Zera o passo escolhido, sem mudar o tipo dele. */
  protected limpar(): void {
    const atual = this.atual();
    if (!atual) return;
    this.peca.set(0);
    this.trocar(this.criarNoLugar(atual.tipo, atual.id));
  }

  protected testar(): void {
    const linha = this.linha();
    if (linha) this.testes.set(this.combinacoes.testar(linha.passo, linha.nome));
  }

  protected escolherAtributo(atributo: AtributoEnum): void {
    this.alterarTeste({ atributo });
  }

  protected alterarDados(dados: number): void {
    const atual = this.atual();
    if (atual?.tipo !== "TESTE" && atual?.tipo !== "ATAQUE") return;
    const { dados: antes, ...resto } = atual;
    if (dados === (antes ?? 0)) return;
    this.trocar(dados ? { ...resto, dados } : resto);
  }

  protected alterarBonus(bonus: number): void {
    const atual = this.atual();
    if (atual?.tipo === "TESTE" && bonus !== (atual.bonus ?? 0)) this.alterarTeste({ bonus });
  }

  /** Nome e DT vazios saem do passo, em vez de ficarem em branco. */
  protected ler(campo: "nome" | "dt", evento: Event): void {
    const escrito = (evento.target as HTMLInputElement).value;
    const atual = this.atual();
    if (!atual) return;
    const novo: Record<string, unknown> = { ...atual, [campo]: escrito };
    if (campo === "dt") novo[campo] = Math.min(999, Math.max(0, Math.trunc(Number(escrito))));
    if (escrito === "") delete novo[campo];
    this.trocar(novo as unknown as AgentePassoDto);
  }

  protected escreverFormula(expressao: string): void {
    const atual = this.atual();
    if (atual?.tipo === "ROLAGEM") this.trocar({ ...atual, expressao });
    this.erro.set("");
  }

  protected escrever(evento: Event): void {
    this.escreverFormula((evento.target as HTMLInputElement).value);
  }

  protected escolherArma(valor: string): void {
    const atual = this.atual();
    if (atual?.tipo !== "ATAQUE") return;
    const opcao = listarAtaques(this.inventario.itens())
      .find((arma) => codificarArma(arma) === valor);
    if (!opcao) return;
    const { itemId, arremesso } = opcao;
    const { id, tipo, habilidades, daMesa, dados } = atual;
    this.trocar({
      id, tipo, habilidades, ...(daMesa && { daMesa }), ...(dados && { dados }),
      ...(itemId && { itemId }), ...(arremesso && { arremesso }),
    });
  }

  protected escolherSolta(codigo: string): void {
    const atual = this.atual();
    if (atual?.tipo === "HABILIDADE") this.trocar({ ...atual, codigo });
  }

  /** As do livro vão pelo código delas; as da mesa e da Personalidade, pelo da ficha. */
  protected marcar(usos: readonly UsoMarcado[]): void {
    const atual = this.atual();
    if (!atual || atual.tipo === "HABILIDADE") return;
    const habilidades = listarUsadas(usos);
    const daMesa = usos.filter(({ usavel }) => !usavel.habilidade).map(({ usavel }) => usavel.codigo);
    this.trocar({ ...atual, habilidades, daMesa: daMesa.length > 0 ? daMesa : undefined });
  }

  protected guardar(): void {
    const rascunho = this.rascunho();
    if (!rascunho) return;
    const nome = this.nome().trim();
    const motivo = this.recusar(nome);
    this.erro.set(motivo);
    if (motivo) return;
    this.combinacoes.guardar({ id: rascunho.id ?? criarCodigo(), nome, passos: this.passos() });
    this.fechar();
  }

  protected fechar(): void {
    this.janela.restaurar(this.painel());
    this.combinacoes.fecharEdicao();
  }

  protected alternarMaximizar(): void {
    this.janela.alternarMaximizar(this.painel());
  }

  protected aoMoverPonteiro(evento: PointerEvent): void {
    this.janela.moverRedimensionamento(evento, this.painel());
  }

  protected aoRedimensionarTela(): void {
    this.janela.atualizarViewport();
    this.mobile.set(telaEstreita());
  }

  private recusar(nome: string): string {
    if (!nome) return "Dê um nome para a combinação.";
    if (this.passos().length === 0) return "Junte pelo menos um passo.";
    for (const [indice, passo] of this.passos().entries()) {
      if (passo.tipo !== "ROLAGEM") continue;
      const analise = analisarFormula(passo.expressao);
      if (analise.estado === "PECAS") continue;
      this.escolher(passo.id);
      return `Passo ${indice + 1}: ${analise.estado === "VAZIA" ? "monte a fórmula." : analise.erro}`;
    }
    return "";
  }

  /** Um passo novo no lugar de outro; o ataque herda a arma do ataque de cima. */
  private criarNoLugar(tipo: TipoDoPasso, id: string): AgentePassoDto {
    const novo = { ...criarPasso(tipo, this.jogo.usaveis()[0]?.codigo), id };
    if (novo.tipo !== "ATAQUE") return novo;
    const anterior = this.passos()
      .find((passo): passo is AgentePassoAtaqueDto => passo.tipo === "ATAQUE" && passo.id !== id);
    const { itemId, arremesso } = anterior ?? {};
    return { ...novo, ...(itemId && { itemId }), ...(arremesso && { arremesso }) };
  }

  private alterarTeste(mudanca: Partial<AgentePassoTesteDto>): void {
    const atual = this.atual();
    if (atual?.tipo === "TESTE") this.trocar({ ...atual, ...mudanca });
  }

  private trocar(novo: AgentePassoDto): void {
    const passoNovo = this.aparar(novo);
    this.passos.update((passos) =>
      passos.map((passo) => (passo.id === passoNovo.id ? passoNovo : passo)));
  }

  /**
   * Mudou o atributo ou a arma, sai a habilidade que já não cabe: escondida, ela seguiria contando.
   * A que o agente perdeu fica, para o passo dizer o que falta.
   */
  private aparar(passo: AgentePassoDto): AgentePassoDto {
    if (passo.tipo !== "TESTE" && passo.tipo !== "ATAQUE") return passo;
    /** Sem a arma em mãos não se sabe o que cabe. */
    if (passo.tipo === "ATAQUE" && !this.alvoDoAtaque(passo)) return passo;
    const usaveis = this.jogo.usaveis();
    const fica = (usavel: HabilidadeUsavel | undefined) => !usavel || this.cabe(passo, usavel);
    const habilidades = passo.habilidades?.filter(({ habilidade }) =>
      fica(usaveis.find((usavel) => usavel.habilidade === habilidade)));
    const daMesa = passo.daMesa?.filter((codigo) =>
      fica(usaveis.find((usavel) => usavel.codigo === codigo)));
    return {
      ...passo, ...(habilidades && { habilidades }),
      daMesa: daMesa?.length ? daMesa : undefined,
    };
  }

  private cabe(passo: AgentePassoDto, usavel: HabilidadeUsavel): boolean {
    switch (passo.tipo) {
      case "TESTE":
        return entraNoTeste(usavel, passo.atributo);
      case "ATAQUE": {
        const alvo = this.alvoDoAtaque(passo);
        return alvo !== null && (entraNoAtaque(usavel, alvo) || entraNoDano(usavel, alvo));
      }
      case "ROLAGEM":
        return usavel.momento !== MomentoHabilidadeEnum.PASSIVA
          && !SO_COM_ARMA_OU_TESTE.has(usavel.habilidade);
      default:
        return false;
    }
  }

  /** Furtivo e crítico só se sabem na hora: aqui valem, para a escolha não sumir da lista. */
  private alvoDoAtaque(passo: AgentePassoAtaqueDto): AlvoDoUso | null {
    const ataque = this.combinacoes.montarDoPasso({ ...passo, habilidades: [], daMesa: [] });
    return ataque && !ataque.torreta ? {
      atributo: ataque.teste.atributo, corpoACorpo: ataque.corpoACorpo,
      armaDeFogo: ataque.armaDeFogo, akimbo: ataque.akimbo, furtivo: true, critico: true,
    } : null;
  }
}

function telaEstreita(): boolean {
  if (typeof window === "undefined") return false;
  return typeof window.matchMedia === "function"
    ? window.matchMedia(`(max-width: ${BREAKPOINT_MOBILE}px)`).matches
    : window.innerWidth <= BREAKPOINT_MOBILE;
}
