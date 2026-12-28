import { DatePipe } from "@angular/common";
import { Component, computed, input, output } from "@angular/core";
import { RouterLink } from "@angular/router";
import type {
  FichaAgenteOriginalResumoDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { nomearFormacao } from "../../formacao";
import { Retrato } from "../retrato/retrato.component";

/** As fichas da 4.1.4 de quem entrou, com o botão que traz cada uma para o Contratados 5. */
@Component({
  selector: "app-fichas-antigas",
  imports: [Botao, Cartao, DatePipe, Retrato, RouterLink],
  templateUrl: "./fichas-antigas.component.html",
  styleUrl: "./fichas-antigas.component.scss",
})
export class FichasAntigas {
  readonly originais = input.required<readonly FichaAgenteOriginalResumoDto[]>();
  readonly trazer = output<FichaAgenteOriginalResumoDto>();
  readonly apagar = output<FichaAgenteOriginalResumoDto>();

  protected readonly fichas = computed(() => this.originais().map((original) => ({
    original,
    linha: [
      original.formacao ? nomearFormacao(original.formacao) : "Civil",
      `Nível ${original.nivel}`,
      ...(original.campanhaNome ? [original.campanhaNome] : []),
    ].join(" · "),
  })));
}
