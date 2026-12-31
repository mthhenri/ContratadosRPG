import { Component, computed, inject, input, signal } from "@angular/core";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { JogoAgente, type PedidoRecurso } from "../../jogo-agente";
import { Passo } from "../passo/passo.component";

const ACOES = {
  CURAR: { recurso: "Vida", botao: "Curar", atalhos: [5, 10, 20] },
  GASTAR: { recurso: "Energia", botao: "Gastar", atalhos: [1, 2, 5] },
  GANHAR: { recurso: "Energia", botao: "Ganhar", atalhos: [1, 2, 5] },
} as const;

/** Curar, gastar ou ganhar: quanto, o antes e o depois, e um toque para aplicar. */
@Component({
  selector: "app-janela-recurso",
  imports: [Botao, Passo],
  template: `
    <div class="formulario">
      <app-passo rotulo="Quanto" [max]="9999" [valor]="quanto()" (mudou)="quanto.set($event)" />
      <div class="rapidos">
        @for (atalho of opcao().atalhos; track atalho) {
          <button
            app-botao
            variante="secundario"
            estilo="contorno"
            tamanho="medio"
            type="button"
            (click)="quanto.set(quanto() + atalho)"
          >
            +{{ atalho }}
          </button>
        }
      </div>
      <p class="antes-depois" role="status">
        {{ opcao().recurso }} vai de {{ atual() }} para
        <strong>{{ depois().valor }}</strong>
        @if (depois().extra) {
          <span>Mais {{ depois().extra }} de Vida extra.</span>
        }
      </p>
      <div class="formulario__acoes">
        <button
          app-botao
          variante="secundario"
          estilo="contorno"
          tamanho="medio"
          type="button"
          (click)="jogo.fechar()"
        >
          Cancelar
        </button>
        <button
          app-botao
          variante="primario"
          tamanho="medio"
          type="button"
          [disabled]="quanto() === 0"
          (click)="aplicar()"
        >
          {{ opcao().botao }}
        </button>
      </div>
    </div>
  `,
  styleUrl: "../formulario-ficha.scss",
})
export class JanelaRecurso {
  private readonly store = inject(FichaAgenteStore);
  protected readonly jogo = inject(JogoAgente);

  readonly acao = input.required<PedidoRecurso["acao"]>();

  protected readonly quanto = signal(0);
  protected readonly opcao = computed(() => ACOES[this.acao()]);
  protected readonly atual = computed(() => {
    const agente = this.store.agente();
    if (!agente) return 0;
    return this.acao() === "CURAR" ? agente.vidaAtual : agente.energiaAtual;
  });
  /** A cura segue a regra da ficha, com a Vida extra; a Energia ganha para no máximo. */
  protected readonly depois = computed(() => {
    const [atual, quanto] = [this.atual(), this.quanto()];
    if (this.acao() === "GASTAR") return { valor: atual - quanto, extra: 0 };
    if (this.acao() === "GANHAR") {
      const falta = Math.max(0, (this.store.agente()?.energiaMaxima.total ?? 0) - atual);
      return { valor: atual + Math.min(quanto, falta), extra: 0 };
    }
    const somado = (parte: string) => this.jogo.preverCura(quanto)
      .reduce((soma, mudanca) => (mudanca.tipo === "SOMAR" && mudanca.parte === parte
        ? soma + mudanca.diferenca : soma), 0);
    return { valor: atual + somado("estado.vidaAtual"), extra: somado("estado.vidaExtra") };
  });

  protected aplicar(): void {
    if (this.acao() === "CURAR") this.jogo.curar(this.quanto());
    else {
      const diferenca = this.depois().valor - this.atual();
      if (diferenca !== 0) {
        this.store.mudar({ tipo: "SOMAR", parte: "estado.energiaAtual", diferenca });
      }
    }
    this.jogo.fechar();
  }
}
