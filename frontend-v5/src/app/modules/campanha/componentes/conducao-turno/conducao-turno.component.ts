import { Component, input, output } from "@angular/core";

import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";

/** A barra do Mestre: antes de começar, monta a ordem; depois, passa a vez. */
@Component({
  selector: "app-conducao-turno",
  imports: [Botao, BotaoIcone, Icone, Tooltip],
  templateUrl: "./conducao-turno.component.html",
  styleUrl: "./conducao-turno.component.scss",
  host: {
    role: "region", "aria-label": "Condução dos turnos", "[class.conducao--acesa]": "andando()",
  },
})
export class ConducaoTurno {
  readonly andando = input.required<boolean>();
  /** O nome do que corre em rodadas: combate, infiltração, perseguição ou resistência. */
  readonly encontro = input("combate");
  /** A mesa ainda não vê a cena, e ninguém pode ser chamado. */
  readonly planejada = input(false);
  /** Quem age agora. */
  readonly nomeDaVez = input("");
  readonly noComeco = input(false);
  readonly esperando = input(false);
  readonly temCombatentes = input(false);
  readonly faltamIniciativas = input(false);

  readonly voltou = output<void>();
  readonly passou = output<void>();
  readonly pediu = output<void>();
  readonly rolou = output<void>();
  readonly comecou = output<void>();
}
