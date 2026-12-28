import { Component, computed, input } from "@angular/core";
import type { RolagemResumoDto } from "@contratados-rpg/shared/dtos/rolagem";

import { Icone, type IconeNome } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { BarraRecurso } from "../../../../shared/ui/barra-recurso/barra-recurso.component";
import { Chip } from "../../../../shared/ui/chip/chip.component";
import { Retrato } from "../../../ficha/componentes/retrato/retrato.component";
import { nomearFormacao } from "../../../ficha/formacao";
import type { AgenteListado } from "../../../ficha/acervo.service";
import { dizerHaQuantoTempo } from "../../ha-quanto-tempo";

const REACOES: readonly {
  readonly chave: "defesa" | "esquiva" | "bloqueio";
  readonly nome: string;
  readonly icone: IconeNome;
}[] = [
  { chave: "defesa", nome: "Defesa", icone: "defesa" },
  { chave: "esquiva", nome: "Esquiva", icone: "reacao-esquiva" },
  { chave: "bloqueio", nome: "Bloqueio", icone: "reacao-bloqueio" },
];

/** Um agente à mesa: Vida, Energia, reações e a última rolagem. Só mostra; não muda nada. */
@Component({
  selector: "app-cartao-mesa",
  imports: [BarraRecurso, Chip, Icone, Retrato, Tooltip],
  templateUrl: "./cartao-mesa.component.html",
  styleUrl: "./cartao-mesa.component.scss",
})
export class CartaoMesa {
  readonly agente = input.required<AgenteListado>();
  readonly jogador = input.required<string>();
  readonly ultimaRolagem = input<RolagemResumoDto | null>(null);
  /** O relógio da tela, para o "há 3 min" andar. */
  readonly agora = input.required<number>();

  protected readonly formacao = computed(() => nomearFormacao(this.agente().formacao));
  protected readonly reacoes = computed(() => REACOES.flatMap(({ chave, nome, icone }) => {
    const valor = this.agente()[chave];
    return valor === undefined ? [] : [{ nome, icone, valor }];
  }));
  protected readonly estado = computed(() => {
    const { morrendo, inconsciente, machucado } = this.agente();
    if (morrendo) return "Morrendo";
    if (inconsciente) return "Inconsciente";
    return machucado ? "Machucado" : null;
  });
  protected readonly quando = computed(() => {
    const rolagem = this.ultimaRolagem();
    return rolagem ? dizerHaQuantoTempo(Date.parse(rolagem.createdDate), this.agora()) : "";
  });
}
