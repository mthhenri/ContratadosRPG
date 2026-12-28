import { Component, computed, inject, input, signal, type OnInit } from "@angular/core";
import { escreverFormula } from "@contratados-rpg/shared/motores/v5/comum";
import {
  rolarFormula, type FormulaRoladaDto,
} from "@contratados-rpg/shared/motores/v5/rolagem";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { JogoAgente, type PedidoFormula } from "../../jogo-agente";
import { guardarFormula } from "../../resultado-guardado";
import { AcoesJogo } from "../acoes-jogo/acoes-jogo.component";
import { DadosRolados } from "../dados-rolados/dados-rolados.component";

/** Dados já rolados ao abrir, como os de um Dom ou de uma habilidade. */
@Component({
  selector: "app-janela-formula",
  imports: [AcoesJogo, Botao, DadosRolados],
  template: `
    <div class="formulario">
      @if (rolada(); as rolada) {
        <app-dados-rolados
          [dados]="rolada.dados"
          [fixo]="rolada.fixo"
          [total]="rolada.total"
        />
      }
      <p class="formulario__nota" role="status">{{ escrita() }}. {{ pedido().nota }}</p>
      <app-acoes-jogo rotulo="Com o resultado" [acoes]="acoes()" />
      <div class="formulario__acoes">
        <button
          app-botao
          variante="secundario"
          estilo="contorno"
          tamanho="medio"
          type="button"
          (click)="rolar()"
        >
          Rolar de novo
        </button>
        <button app-botao variante="primario" tamanho="medio" type="button" (click)="fechar()">
          Pronto
        </button>
      </div>
    </div>
  `,
  styleUrl: "../formulario-ficha.scss",
})
export class JanelaFormula implements OnInit {
  private readonly jogo = inject(JogoAgente);

  readonly pedido = input.required<PedidoFormula>();
  protected readonly rolada = signal<FormulaRoladaDto | null>(null);
  protected readonly escrita = computed(() => escreverFormula(this.pedido().formula));
  protected readonly acoes = computed(() => (this.pedido().cura ? [{
    rotulo: `Recuperar ${this.rolada()?.total ?? 0} de Vida`,
    fazer: () => {
      this.jogo.curar(this.rolada()?.total ?? 0);
      this.fechar();
    },
  }] : []));

  ngOnInit(): void {
    this.rolar();
  }

  protected rolar(): void {
    const { formula, titulo } = this.pedido();
    const rolada = rolarFormula({ formula });
    this.rolada.set(rolada);
    this.jogo.registrar({
      titulo, detalhe: this.escrita(), total: String(rolada.total),
      resultado: guardarFormula(rolada),
    });
  }

  protected fechar(): void {
    this.jogo.fechar();
  }
}
