import { Component, computed, inject, output } from "@angular/core";
import type { PassoCriacaoEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { NOME_PASSO, PASSOS } from "../../passos-criacao";
import { RascunhoAgenteStore } from "../../rascunho-agente.store";
import { Atributos } from "../atributos/atributos.component";
import { Defesas } from "../defesas/defesas.component";
import { NumerosJogo } from "../numeros-jogo/numeros-jogo.component";

/** O que ficou faltando e os números do agente, antes de criar a ficha. */
@Component({
  selector: "app-passo-revisao",
  imports: [Atributos, Botao, Cartao, Defesas, NumerosJogo],
  templateUrl: "./passo-revisao.component.html",
  styleUrls: ["../formulario-ficha.scss", "./passo-revisao.component.scss"],
})
export class PassoRevisao {
  private readonly pendencias = inject(RascunhoAgenteStore).pendencias;

  readonly pediuPasso = output<PassoCriacaoEnum>();

  protected readonly grupos = computed(() => PASSOS.map((passo) => ({
    passo,
    nome: NOME_PASSO[passo],
    textos: this.pendencias().filter((pendencia) => pendencia.passo === passo)
      .map(({ texto }) => texto).join(" "),
  })).filter(({ textos }) => textos !== ""));
}
