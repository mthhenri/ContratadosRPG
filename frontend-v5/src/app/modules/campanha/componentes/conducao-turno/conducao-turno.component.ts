import { Component, input, output } from "@angular/core";

import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";

/** A barra do Mestre: monta a ordem antes do combate e, durante ele, passa a vez. */
@Component({
  selector: "app-conducao-turno",
  imports: [Botao, BotaoIcone, Icone, Tooltip],
  templateUrl: "./conducao-turno.component.html",
  styleUrl: "./conducao-turno.component.scss",
  host: {
    role: "region", "aria-label": "Condução do combate", "[class.conducao--acesa]": "andando()",
  },
})
export class ConducaoTurno {
  readonly andando = input.required<boolean>();
  /** Quem age agora. */
  readonly nomeDaVez = input("");
  readonly noComeco = input(false);
  readonly esperando = input(false);
  readonly temCombatentes = input(false);
  readonly faltamIniciativas = input(false);

  readonly voltou = output<void>();
  readonly passou = output<void>();
  readonly encerrou = output<void>();
  readonly pediu = output<void>();
  readonly rolou = output<void>();
  readonly comecou = output<void>();
}
