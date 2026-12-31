import { Component, input, output } from "@angular/core";
import type { CampanhaMembroResumoDto } from "@contratados-rpg/shared/dtos/campanha";

import { Modal } from "../../../../shared/ui/modal/modal.component";
import { ListaMembros } from "../lista-membros/lista-membros.component";

/** A lista de membros numa janela, para quem não tem a parte Membros na página. */
@Component({
  selector: "app-janela-membros",
  imports: [ListaMembros, Modal],
  template: `
    <app-modal
      titulo="Membros"
      largura="min(92vw, 640px)"
      posicao="inferior"
      [aberto]="true"
      (fechou)="fechou.emit()"
    >
      <app-lista-membros
        [campanhaId]="campanhaId()"
        [membros]="membros()"
        [podeGerir]="podeGerir()"
        (mudou)="mudou.emit()"
      />
    </app-modal>
  `,
})
export class JanelaMembros {
  readonly campanhaId = input.required<number>();
  readonly membros = input.required<readonly CampanhaMembroResumoDto[]>();
  readonly podeGerir = input.required<boolean>();
  readonly fechou = output<void>();
  readonly mudou = output<void>();
}
