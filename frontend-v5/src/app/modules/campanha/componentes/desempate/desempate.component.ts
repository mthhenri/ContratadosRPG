import { CdkDrag, CdkDragHandle, CdkDropList, moveItemInArray } from "@angular/cdk/drag-drop";
import { Component, input, output } from "@angular/core";

import { Icone } from "../../../../shared/icone/icone.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import type { Combatente } from "../../ler-combate";

/** Quem empatou em tudo: a mesa decide, e o Mestre arrasta ou usa as setas. */
@Component({
  selector: "app-desempate",
  imports: [BotaoIcone, CdkDrag, CdkDragHandle, CdkDropList, Icone],
  templateUrl: "./desempate.component.html",
  styleUrl: "./desempate.component.scss",
})
export class Desempate {
  readonly empatados = input.required<readonly Combatente[]>();
  readonly esperando = input(false);
  /** Os combatentes na ordem nova. */
  readonly ordenou = output<readonly number[]>();

  protected mover(de: number, para: number): void {
    if (de === para) return;
    const ids = this.empatados().map(({ id }) => id);
    moveItemInArray(ids, de, para);
    this.ordenou.emit(ids);
  }
}
