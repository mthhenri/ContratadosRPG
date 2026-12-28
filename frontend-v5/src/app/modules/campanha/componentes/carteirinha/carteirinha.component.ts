import { Component, computed, input } from "@angular/core";
import type { CampanhaMembroFichaResumoDto } from "@contratados-rpg/shared/dtos/campanha";
import type { AgenteFormacaoDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { nomearFormacao } from "../../../ficha/formacao";
import { Retrato } from "../../../ficha/componentes/retrato/retrato.component";

/** O que todo membro vê de um agente: retrato, nome e formação. */
@Component({
  selector: "app-carteirinha",
  imports: [Retrato],
  templateUrl: "./carteirinha.component.html",
  styleUrl: "./carteirinha.component.scss",
})
export class Carteirinha {
  readonly agente = input.required<CampanhaMembroFichaResumoDto>();
  /** Quem joga com o agente. */
  readonly jogador = input<string | null>(null);

  protected readonly formacao = computed(() => {
    const { classe, arquetipo } = this.agente();
    // O resumo é um DTO só para as duas versões, e o tipo dele é o da 4.1.4.
    return nomearFormacao({ classe, arquetipo } as unknown as AgenteFormacaoDto);
  });
}
