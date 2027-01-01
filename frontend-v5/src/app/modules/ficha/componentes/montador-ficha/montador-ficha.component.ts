import {
  Component, computed, effect, inject, linkedSignal, signal, untracked, viewChild,
} from "@angular/core";
import { analisarFormula } from "../../../../shared/montador-rolagem/montador-modelo";
import { MontadorRolagem } from "../../../../shared/montador-rolagem/montador-rolagem.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { lerAmbienteMontador } from "../../ambiente-montador";
import { CombinacoesAgente } from "../../combinacoes-agente";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { criarCodigo, JogoAgente } from "../../jogo-agente";
import { DadosRolados } from "../dados-rolados/dados-rolados.component";

/**
 * O montador da ficha. Fica junto das outras janelas, fora do painel das abas, edita a mesma
 * fórmula do cartão Rolar e guarda uma fórmula como combinação de um passo.
 */
@Component({
  selector: "app-montador-ficha",
  imports: [Botao, Campo, DadosRolados, MontadorRolagem],
  templateUrl: "./montador-ficha.component.html",
  styleUrl: "./montador-ficha.component.scss",
})
export class MontadorFicha {
  protected readonly jogo = inject(JogoAgente);
  private readonly store = inject(FichaAgenteStore);
  private readonly combinacoes = inject(CombinacoesAgente);
  private readonly montador = viewChild(MontadorRolagem);
  private vezVista = this.jogo.pedidoMontador().vez;

  /** A janela mostra o que rolou desde que abriu, não a rolagem de antes. */
  private readonly anteriores = signal(this.jogo.livres());
  private readonly formulaRolada = linkedSignal({
    source: () => this.jogo.livres(),
    computation: () => untracked(() => this.jogo.formula()),
  });
  /** Mudou a fórmula, o resultado sai e a faixa dela volta. */
  protected readonly resultados = computed(() => {
    const livres = this.jogo.livres();
    const rolada = this.formulaRolada();
    return livres === this.anteriores() || this.jogo.formula() !== rolada ? [] : livres;
  });
  /** A linha de guardar. */
  protected readonly nomeando = signal(false);

  protected readonly nome = signal("");
  protected readonly erroNome = signal("");
  protected readonly guardada = signal("");

  protected readonly ambiente = computed(() => lerAmbienteMontador(this.store));

  constructor() {
    // Os botões moram nos cartões: o pedido abre, fecha ou traz de volta a janela.
    effect(() => {
      const { vez } = this.jogo.pedidoMontador();
      const montador = this.montador();
      if (!montador || vez === this.vezVista) return;
      this.vezVista = vez;
      untracked(() => {
        if (!this.jogo.montadorAberto()) this.anteriores.set(this.jogo.livres());
        this.erroNome.set("");
        this.guardada.set("");
        this.nomeando.set(false);
        montador.alternar();
      });
    });
  }

  protected mudarAberto(aberto: boolean): void {
    this.jogo.montadorAberto.set(aberto);
    if (aberto) return;
    this.nomeando.set(false);
    this.nome.set("");
    this.erroNome.set("");
    this.guardada.set("");
  }

  protected mudarNomeando(nomeando: boolean): void {
    this.nomeando.set(nomeando);
    this.erroNome.set("");
    this.guardada.set("");
  }

  protected rolar(): void {
    this.guardada.set("");
    this.jogo.rolarFormulaEscrita();
  }

  protected escreverNome(evento: Event): void {
    this.nome.set((evento.target as HTMLInputElement).value);
    this.erroNome.set("");
    this.guardada.set("");
  }

  /** Guarda a fórmula com o nome, como uma combinação de um passo. */
  protected guardar(): void {
    const [nome, expressao] = [this.nome().trim(), this.jogo.formula().trim()];
    const motivo = this.recusar(nome, expressao);
    this.erroNome.set(motivo);
    if (motivo) return;
    this.combinacoes.guardar({
      id: criarCodigo(), nome, passos: [{ id: criarCodigo(), tipo: "ROLAGEM", expressao }],
    });
    this.guardada.set(`"${nome}" está nas combinações salvas.`);
    this.nome.set("");
    this.nomeando.set(false);
  }

  private recusar(nome: string, expressao: string): string {
    if (!nome) return "Dê um nome para a combinação.";
    if (this.combinacoes.cheio()) {
      return "Não cabem mais combinações: remova uma para guardar outra.";
    }
    return this.recusarFormula(expressao);
  }

  private recusarFormula(expressao: string): string {
    const analise = analisarFormula(expressao);
    if (analise.estado === "VAZIA") return "Monte a fórmula antes de guardar.";
    return analise.estado === "INVALIDA" ? analise.erro : "";
  }
}
