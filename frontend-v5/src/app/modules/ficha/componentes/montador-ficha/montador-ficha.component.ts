import {
  Component, computed, effect, inject, linkedSignal, signal, untracked, viewChild,
} from "@angular/core";
import { converterAtributoEmDados, ATRIBUTOS } from "@contratados-rpg/shared/motores/v5/atributos";

import { analisarFormula } from "../../../../shared/montador-rolagem/montador-modelo";
import { MontadorRolagem } from "../../../../shared/montador-rolagem/montador-rolagem.component";
import type { AmbienteMontador } from "../../../../shared/montador-rolagem/montador-teste";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { criarCodigo, JogoAgente, MAXIMO_SALVAS } from "../../jogo-agente";
import { DadosRolados } from "../dados-rolados/dados-rolados.component";

/**
 * O montador da ficha. Fica junto das outras janelas, fora do painel das abas, edita a mesma
 * fórmula do cartão Rolar e guarda as combinações salvas.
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
  private readonly montador = viewChild(MontadorRolagem);
  private vezVista = this.jogo.pedidoMontador().vez;

  /** A janela mostra o que rolou desde que abriu, não a rolagem de antes. */
  private readonly anteriores = signal(this.jogo.livres());
  protected readonly resultados = computed(
    () => (this.jogo.livres() === this.anteriores() ? [] : this.jogo.livres()));

  protected readonly nome = linkedSignal(() => this.jogo.combinacao()?.nome ?? "");
  protected readonly erroNome = signal("");
  protected readonly guardada = signal("");
  private readonly salvas = computed(() => this.store.ficha()?.escolhas.rolagensSalvas ?? []);

  /** Os números da ficha que o montador usa, com o que ela soma a cada teste. */
  protected readonly ambiente = computed<AmbienteMontador | null>(() => {
    const [agente, ficha] = [this.store.agente(), this.store.ficha()];
    if (!agente || !ficha) return null;
    const ajustes = Object.fromEntries(ATRIBUTOS.map((atributo) => {
      const { dados, valor } = agente.testes[atributo];
      return [atributo, {
        dados: dados.total - converterAtributoEmDados(agente.atributos[atributo]),
        modificador: valor.total,
      }];
    }));
    return { atributos: agente.atributos, nivel: ficha.escolhas.nivel, ajustes };
  });

  constructor() {
    // Os botões moram nos cartões: o pedido abre, fecha ou traz de volta a janela.
    effect(() => {
      const { vez, abrir } = this.jogo.pedidoMontador();
      const montador = this.montador();
      if (!montador || vez === this.vezVista) return;
      this.vezVista = vez;
      untracked(() => {
        if (!this.jogo.montadorAberto()) this.anteriores.set(this.jogo.livres());
        this.erroNome.set("");
        this.guardada.set("");
        if (!abrir) {
          montador.alternar();
          return;
        }
        montador.recomecar();
        montador.abrir();
      });
    });
  }

  protected mudarAberto(aberto: boolean): void {
    this.jogo.montadorAberto.set(aberto);
    if (aberto) return;
    this.jogo.combinacao.set(null);
    this.nome.set("");
    this.erroNome.set("");
    this.guardada.set("");
  }

  protected escreverNome(evento: Event): void {
    this.nome.set((evento.target as HTMLInputElement).value);
    this.erroNome.set("");
    this.guardada.set("");
  }

  /** Guarda a fórmula com o nome. Vinda da lista, a janela fecha e a lista mostra o que ficou. */
  protected guardar(): void {
    const [nome, expressao] = [this.nome().trim(), this.jogo.formula().trim()];
    const daLista = this.jogo.combinacao() !== null;
    const id = this.jogo.combinacao()?.id ?? null;
    const motivo = this.recusar(nome, expressao, id);
    this.erroNome.set(motivo);
    if (motivo) return;
    const elemento = { id: id ?? criarCodigo(), nome, expressao };
    this.store.mudar({ tipo: "POR", parte: "escolhas.rolagensSalvas", elemento });
    if (daLista) {
      this.montador()!.fechar();
      return;
    }
    this.guardada.set(`"${nome}" está nas combinações salvas.`);
    this.nome.set("");
  }

  private recusar(nome: string, expressao: string, id: string | null): string {
    if (!nome) return "Dê um nome para a combinação.";
    if (!id && this.salvas().length >= MAXIMO_SALVAS) {
      return `São no máximo ${MAXIMO_SALVAS} combinações: remova uma para guardar outra.`;
    }
    const analise = analisarFormula(expressao);
    if (analise.estado === "VAZIA") return "Monte a fórmula antes de guardar.";
    return analise.estado === "INVALIDA" ? analise.erro : "";
  }
}
