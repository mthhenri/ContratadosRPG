import { Component, computed, input, linkedSignal, model, output, signal, viewChild } from "@angular/core";
import { AtributoEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { Icone } from "../icone/icone.component";
import { JanelaMontador } from "../janela-montador/janela-montador";
import { Tooltip } from "../tooltip/tooltip.directive";
import { Botao } from "../ui/botao/botao.component";
import { BotaoIcone } from "../ui/botao-icone/botao-icone.component";
import { Campo } from "../ui/campo/campo.component";
import {
  PainelFlutuante, type PainelFlutuantePosicao,
} from "../ui/painel-flutuante/painel-flutuante.component";
import { Segmentado } from "../ui/segmentado/segmentado.component";
import { SegmentadoItem } from "../ui/segmentado/segmentado-item.component";
import { GuiaFormula } from "./guia-formula.component";
import { avisarTeste, escreverFaixa, resumirFormula } from "./montador-leitura";
import {
  analisarFormula, escreverFormula, FORMULA_VAZIA, HISTORICO_LIMITE, RECEITAS_MONTADOR,
  type MontadorModo, type ReceitaMontador,
} from "./montador-modelo";
import { MontadorEditorTermos } from "./montador-editor-termos.component";
import { MontadorEditorTeste } from "./montador-editor-teste.component";
import { MontadorFita } from "./montador-fita.component";
import {
  criarTesteInicial, escreverTesteMontador, lerTesteMontador, type AmbienteMontador,
} from "./montador-teste";

const BREAKPOINT_MOBILE = 560;
const POSICAO_INICIAL: PainelFlutuantePosicao = { x: 40, y: 88 };

interface Passo {
  readonly texto: string;
  readonly modo: MontadorModo | null;
}

/**
 * O montador de rolagem: a janela com os três modelos, a fita de peças, os editores e o rodapé.
 * O texto da fórmula é a única fonte, e quem rola é quem o usa. Fica fora de cartões: eles isolam
 * a camada, e a janela passaria por baixo dos vizinhos.
 */
@Component({
  selector: "app-montador-rolagem",
  imports: [
    Botao, BotaoIcone, Campo, GuiaFormula, Icone, MontadorEditorTermos, MontadorEditorTeste,
    MontadorFita, PainelFlutuante, Segmentado, SegmentadoItem, Tooltip,
  ],
  templateUrl: "./montador-rolagem.component.html",
  styleUrl: "./montador-rolagem.component.scss",
  host: {
    "(window:resize)": "aoRedimensionarTela()",
    "(window:pointermove)": "aoMoverPonteiro($event)",
    "(window:pointerup)": "janela.encerrarRedimensionamento()",
    "(window:pointercancel)": "janela.encerrarRedimensionamento()",
  },
})
export class MontadorRolagem {
  readonly formula = model.required<string>();
  readonly ambiente = input.required<AmbienteMontador>();
  /** Por que a última rolagem não saiu. */
  readonly erro = input("");
  /** O que foi projetado em `montadorResultado` toma o lugar da faixa. */
  readonly resultadoVisivel = input(false);
  /** A linha de `montadorNomear`, que o "Salvar" do rodapé abre e fecha. */
  readonly nomeando = model(false);
  /** Sem ele, a linha fica sempre aberta: quem pediu a fórmula já diz o que fazer com ela. */
  readonly comSalvar = input(true);
  readonly rolar = output<void>();

  protected readonly receitas = RECEITAS_MONTADOR;
  protected readonly posicaoInicial = POSICAO_INICIAL;
  /** Quem usa o montador desenha os botões e chama `alternar()` ou `abrir()`. */
  readonly aberto = model(false);
  protected readonly guia = signal(false);
  protected readonly mobile = signal(telaEstreita());
  private readonly painel = viewChild<PainelFlutuante>("painel");
  protected readonly janela = new JanelaMontador({
    largura: 760, altura: 880, larguraMinima: 360, alturaMinima: 440,
    posicaoInicial: POSICAO_INICIAL,
  });

  protected readonly analise = computed(() => analisarFormula(this.formula()));
  protected readonly pecas = computed(() => {
    const analise = this.analise();
    return analise.estado === "PECAS" ? analise.formula : FORMULA_VAZIA;
  });
  /** Escolhido à mão; sem escolha, o modelo sai da própria fórmula. */
  private readonly modo = signal<MontadorModo | null>(null);
  /** O teste que o editor de teste mostra, ou `null` quando quem edita é o de termos. */
  protected readonly teste = computed(() => {
    const modo = this.modo();
    if (modo === "TESTE" && this.pecas().pecas.length === 0) {
      return criarTesteInicial(AtributoEnum.LUTA, this.ambiente());
    }
    return modo === "DANO" || modo === "LIVRE" ? null : lerTesteMontador(this.pecas());
  });
  /** O botão aceso é sempre o do editor que aparece. Fórmula com tipo de dano chega como dano. */
  protected readonly modoAtual = computed<MontadorModo>(() => {
    if (this.teste()) return "TESTE";
    const escolhido = this.modo();
    if (escolhido === "DANO") return "DANO";
    return escolhido === null && this.pecas().pecas.some(({ dano }) => dano) ? "DANO" : "LIVRE";
  });
  protected readonly leitura = computed(() => {
    const analise = this.analise();
    if (analise.estado !== "PECAS") return null;
    const faixa = resumirFormula(this.formula(), this.ambiente());
    return {
      faixa: faixa && escreverFaixa(faixa),
      repeticoes: analise.formula.repeticoes,
      aviso: avisarTeste(analise.formula, this.ambiente()),
    };
  });

  /** A peça escolhida na fita, dentro do que a fórmula tem agora. */
  protected readonly selecionado = linkedSignal<number, number>({
    source: () => this.pecas().pecas.length,
    computation: (total, antes) => Math.max(0, Math.min(antes?.value ?? 0, total - 1)),
  });
  /** Dano e Livre mostram a fita; a pedido, o texto toma o lugar dela. */
  protected readonly escrevendo = signal(false);
  /** Sem fita para mostrar: no teste, e numa fórmula que não se lê, é o texto que se edita. */
  protected readonly soTexto = computed(
    () => this.modoAtual() === "TESTE" || this.analise().estado === "INVALIDA");

  private readonly guardadas = new Map<MontadorModo, string>();
  private readonly historico = signal<readonly Passo[]>([]);
  protected readonly podeDesfazer = computed(() => this.historico().length > 0);
  protected readonly nota = signal("");

  /** Toda edição pelos controles passa por aqui, e guarda o texto de antes para o Desfazer. */
  protected editar(texto: string, modo = this.modo()): void {
    const antes = this.formula();
    if (texto === antes && modo === this.modo()) return;
    this.historico.update((passos) =>
      [...passos, { texto: antes, modo: this.modo() }].slice(-HISTORICO_LIMITE));
    this.formula.set(texto);
    this.modo.set(modo);
    this.nota.set("");
  }

  protected desfazer(): void {
    const passo = this.historico().at(-1);
    if (!passo) return;
    this.historico.update((passos) => passos.slice(0, -1));
    this.modo.set(passo.modo);
    this.formula.set(passo.texto);
    this.nota.set("");
  }

  protected limpar(): void {
    this.guardadas.delete(this.modoAtual());
    this.editar("", this.modoAtual());
  }

  /** Cada modelo guarda a própria fórmula: trocar e voltar não perde nada. */
  protected escolher(receita: ReceitaMontador): void {
    const anterior = this.modoAtual();
    if (anterior === receita.modo) return;
    const texto = this.formula();
    this.guardadas.set(anterior, texto);
    const guardada = this.guardadas.get(receita.modo);
    const retomada = !!guardada?.trim();
    this.editar(retomada ? guardada! : this.criarPartida(receita), receita.modo);
    if (!retomada && texto.trim()) {
      const titulo = this.receitas.find(({ modo }) => modo === anterior)!.titulo;
      this.nota.set(`A fórmula de "${titulo}" continua guardada: volte a ele para retomar.`);
    }
  }

  protected escrever(evento: Event): void {
    this.formula.set((evento.target as HTMLInputElement).value);
    this.nota.set("");
  }

  /** Traz a janela à vista, aberta ou minimizada. */
  abrir(): void {
    if (this.painel()?.minimizado()) this.painel()!.restaurar();
    this.aberto.set(true);
  }

  /** Esquece o Desfazer e o modelo escolhido: a fórmula que chegou é outra. */
  recomecar(): void {
    this.historico.set([]);
    this.guardadas.clear();
    this.modo.set(null);
    this.escrevendo.set(false);
    this.selecionado.set(0);
    this.nota.set("");
  }

  alternar(): void {
    if (this.aberto() && this.painel()?.minimizado()) {
      this.painel()!.restaurar();
      return;
    }
    if (this.aberto()) {
      this.fechar();
      return;
    }
    this.aberto.set(true);
  }

  fechar(): void {
    this.janela.restaurar(this.painel());
    this.aberto.set(false);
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

  private criarPartida(receita: ReceitaMontador): string {
    if (receita.modo !== "TESTE") return receita.formula;
    const teste = criarTesteInicial(AtributoEnum.LUTA, this.ambiente());
    return escreverFormula(escreverTesteMontador(teste));
  }
}

function telaEstreita(): boolean {
  if (typeof window === "undefined") return false;
  return typeof window.matchMedia === "function"
    ? window.matchMedia(`(max-width: ${BREAKPOINT_MOBILE}px)`).matches
    : window.innerWidth <= BREAKPOINT_MOBILE;
}
