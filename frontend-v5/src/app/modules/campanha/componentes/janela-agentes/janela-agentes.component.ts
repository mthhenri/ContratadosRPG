import { Component, computed, inject, input, output } from "@angular/core";
import { concat, EMPTY, type Observable } from "rxjs";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { Retrato } from "../../../ficha/componentes/retrato/retrato.component";
import type { AgenteDaCampanha } from "../../agentes-da-campanha";
import { CombateDaCampanha } from "../../combate-da-campanha";
import { CombateService } from "../../combate.service";

/** Quais agentes da campanha entram no combate. Cada toque já põe ou tira. */
@Component({
  selector: "app-janela-agentes",
  imports: [Botao, EstadoVazio, Modal, Retrato],
  templateUrl: "./janela-agentes.component.html",
  styleUrl: "../janela-ligar-ficha/janela-ligar-ficha.component.scss",
})
export class JanelaAgentes {
  private readonly servico = inject(CombateService);
  private readonly estado = inject(CombateDaCampanha);

  readonly agentes = input.required<readonly AgenteDaCampanha[]>();
  readonly fechou = output<void>();

  protected readonly emOperacao = this.estado.emOperacao;
  private readonly combatentes = computed(() => new Map(
    (this.estado.combate()?.combatentes ?? []).map(({ fichaId, id }) => [fichaId, id]),
  ));
  protected readonly linhas = computed(() => this.agentes().map(({ membro, resumo }) => ({
    ...resumo, jogador: membro.nome, combatenteId: this.combatentes().get(resumo.id) ?? null,
  })));
  protected readonly deFora = computed(() =>
    this.linhas().filter(({ combatenteId }) => combatenteId === null));

  protected alternar({ combatenteId, id }: { combatenteId: number | null; id: number }): void {
    if (combatenteId === null) this.por([id]);
    else this.estado.mudar(() => this.servico.remover(combatenteId));
  }

  protected porTodos(): void {
    this.por(this.deFora().map(({ id }) => id));
  }

  private por(fichas: readonly number[]): void {
    this.estado.mudar((combate): Observable<typeof combate> => (fichas.length === 0 ? EMPTY
      : concat(...fichas.map((fichaId) => this.servico.adicionar(combate.id, {
        fichaId, nomeAvulso: null, vidaMaximaAvulso: null, cadencia: null,
      })))));
  }
}
