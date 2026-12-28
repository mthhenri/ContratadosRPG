import { Component, computed, effect, inject, input, output, signal } from "@angular/core";
import { obterCondicaoRepeticao } from "@contratados-rpg/shared/motores/v5/amplificadores";
import { sortearDado } from "@contratados-rpg/shared/motores/v5/comum";
import { CondicaoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { CONDICOES } from "@contratados-rpg/shared/motores/v5/estado";
import type { AgenteCondicaoDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { AmplificadoresAgente } from "../../amplificadores-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { Escolha } from "../escolha/escolha.component";

/** O 1D6 de quem repete um Amplificador na cena, rolado aqui ou na mesa. */
@Component({
  selector: "app-repetir-amplificador",
  imports: [AvisoFicha, Botao, Escolha, Modal],
  template: `
    <app-modal
      largura="min(92vw, 460px)"
      posicao="inferior"
      [titulo]="'Repetir ' + (nome() ?? '')"
      [aberto]="nome() !== null"
      (fechou)="fechou.emit()"
    >
      @if (nome()) {
        <div class="formulario">
          <p class="formulario__nota">
            O efeito já aconteceu. Agora role 1D6 para saber o que o corpo cobra.
          </p>
          <div class="formulario__dupla">
            <app-escolha
              rotulo="Resultado do 1D6"
              placeholder="Escolha ou role"
              [opcoes]="RESULTADOS"
              [valor]="resultado()"
              (escolheu)="resultado.set($event)"
            />
            <button
              app-botao
              variante="secundario"
              estilo="contorno"
              tamanho="medio"
              type="button"
              (click)="rolar()"
            >
              Rolar 1D6
            </button>
          </div>
          @if (repetida()) {
            <app-aviso-ficha>
              O agente já tem {{ repetida() }}. Role de novo.
            </app-aviso-ficha>
          }
          <button
            app-botao
            variante="primario"
            tamanho="medio"
            type="button"
            class="formulario__salvar"
            [disabled]="!resultado() || !!repetida()"
            (click)="aplicar()"
          >
            Aplicar
          </button>
        </div>
      }
    </app-modal>
  `,
  styleUrl: "../formulario-ficha.scss",
})
export class RepetirAmplificador {
  private readonly amplificadores = inject(AmplificadoresAgente);

  /** O Amplificador repetido; `null` com a janela fechada. */
  readonly nome = input.required<string | null>();
  readonly fechou = output<void>();

  protected readonly resultado = signal("");
  protected readonly RESULTADOS = [1, 2, 3, 4, 5, 6].map((lado) => {
    const condicao = obterCondicaoRepeticao(lado);
    const duracao = condicao === CondicaoEnum.INCONSCIENTE
      ? " até o fim do próximo turno" : " até o fim da cena";
    return {
      valor: String(lado),
      rotulo: `${lado}: ${condicao ? CONDICOES[condicao].nome + duracao : "nada"}`,
    };
  });
  private readonly condicao = computed(() =>
    (this.resultado() ? obterCondicaoRepeticao(Number(this.resultado())) : null));
  /** A condição que saiu, se o agente já a tem. */
  protected readonly repetida = computed(() => {
    const condicao = this.condicao();
    return condicao && this.amplificadores.condicoes().has(condicao)
      ? CONDICOES[condicao].nome : "";
  });

  constructor() {
    effect(() => {
      this.nome();
      this.resultado.set("");
    });
  }

  protected rolar(): void {
    this.resultado.set(String(sortearDado(6)));
  }

  protected aplicar(): void {
    const condicao = this.condicao();
    if (condicao) this.amplificadores.sofrer(condicao as AgenteCondicaoDto["condicao"]);
    this.fechou.emit();
  }
}
