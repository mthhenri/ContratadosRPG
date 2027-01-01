import { Component, computed, inject, input, signal } from "@angular/core";
import type { AgenteCombinacaoDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { ResultadoRolagem } from "../../../../shared/resultado-rolagem/resultado-rolagem.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { CombinacoesAgente, type PassoDescrito } from "../../combinacoes-agente";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";

/** Os passos de uma combinação, um embaixo do outro, com o que cada um rolou. */
@Component({
  selector: "app-passos-combinacao",
  imports: [AvisoFicha, Botao, ResultadoRolagem],
  templateUrl: "./passos-combinacao.component.html",
  styleUrls: ["../formulario-ficha.scss", "./passos-combinacao.component.scss"],
})
export class PassosCombinacao {
  private readonly store = inject(FichaAgenteStore);
  private readonly combinacoes = inject(CombinacoesAgente);

  readonly combinacao = input.required<AgenteCombinacaoDto>();

  protected readonly podeEditar = this.store.podeEditar;
  /** A fórmula que não se leu, e por quê. */
  protected readonly falha = signal("");

  protected readonly linhas = computed(() => {
    const { id, passos } = this.combinacao();
    const linhas = passos.map((passo) => ({
      ...this.combinacoes.descrever(passo),
      resultados: this.combinacoes.resultados(id, passo.id),
    }));
    const vez = linhas.findIndex(({ resultados }) => !resultados);
    return linhas.map((linha, indice) => ({
      ...linha, feito: Boolean(linha.resultados), vez: indice === vez,
    }));
  });
  protected readonly acabou = computed(() => this.linhas().every(({ feito }) => feito));

  protected rodar({ passo }: PassoDescrito): void {
    const motivo = this.combinacoes.rodar(this.combinacao(), passo);
    this.falha.set(motivo);
  }

  protected recomecar(): void {
    this.combinacoes.recomecar(this.combinacao().id);
  }
}
