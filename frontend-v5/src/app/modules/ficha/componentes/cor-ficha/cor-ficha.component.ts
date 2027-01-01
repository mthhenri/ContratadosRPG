import { Component, computed, effect, inject } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormControl, ReactiveFormsModule } from "@angular/forms";

import { SeletorCor } from "../../../../shared/ui/seletor-cor/seletor-cor.component";
import { FichaAgenteStore } from "../../ficha-agente.store";

/** As cores prontas da ficha, as mesmas do desenho. Outra qualquer entra pelo "+". */
const CORES_FICHA = [
  "#d53030", "#4c8dd0", "#4a9d6b", "#d9a441", "#9a6dd7", "#d95a9d", "#c9a227", "#3bb9b3",
  "#8b929b", "#ffffff", "#000000",
];

/** A cor do agente, que vale só dentro da ficha dele. */
@Component({
  selector: "app-cor-ficha",
  imports: [ReactiveFormsModule, SeletorCor],
  template: `
    @if (podeEditar()) {
      <div class="cor-ficha">
        <span class="cor-ficha__rotulo" aria-hidden="true">
          Cor da ficha
          <span class="cor-ficha__nota">{{ cor() ? "só dentro dela" : "usa a cor do site" }}</span>
        </span>
        <app-seletor-cor rotulo="Cor da ficha" semCor compacto [amostras]="CORES" [formControl]="controle" />
      </div>
    }
  `,
  styleUrl: "./cor-ficha.component.scss",
})
export class CorFicha {
  private readonly store = inject(FichaAgenteStore);

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly cor = computed(() => this.store.ficha()?.cor ?? null);
  protected readonly controle = new FormControl<string | null>(null);
  protected readonly CORES = CORES_FICHA;

  constructor() {
    effect(() => this.controle.setValue(this.cor(), { emitEvent: false }));
    this.controle.valueChanges.pipe(takeUntilDestroyed()).subscribe((valor) => {
      if (valor !== this.cor()) this.store.mudar({ tipo: "DEFINIR", parte: "cor", valor });
    });
  }
}
