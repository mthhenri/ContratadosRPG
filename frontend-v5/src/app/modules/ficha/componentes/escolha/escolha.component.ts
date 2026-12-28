import { Component, effect, input, output } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormControl, ReactiveFormsModule } from "@angular/forms";

import { Seletor, type SeletorOpcao } from "../../../../shared/ui/seletor/seletor.component";

/** O seletor do site com o rótulo à vista e ligado a um valor: recebe o valor e avisa a troca. */
@Component({
  selector: "app-escolha",
  imports: [ReactiveFormsModule, Seletor],
  template: `
    <span class="escolha__rotulo" aria-hidden="true">{{ rotulo() }}</span>
    <app-seletor
      [rotulo]="rotulo()"
      [opcoes]="opcoes()"
      [placeholder]="placeholder()"
      [formControl]="controle"
    />
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      min-width: 0;
    }

    .escolha__rotulo {
      font: 10px var(--font-mono);
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: var(--text-mute);
    }
  `,
})
export class Escolha {
  readonly rotulo = input.required<string>();
  readonly opcoes = input.required<readonly SeletorOpcao[]>();
  readonly valor = input.required<string>();
  readonly placeholder = input("Escolha…");
  readonly escolheu = output<string>();

  protected readonly controle = new FormControl("", { nonNullable: true });

  constructor() {
    effect(() => this.controle.setValue(this.valor(), { emitEvent: false }));
    this.controle.valueChanges.pipe(takeUntilDestroyed()).subscribe((valor) => {
      if (valor === this.valor()) return;
      this.escolheu.emit(valor);
      // Quem manda é o valor recebido: se ele não mudar, a escolha não fica na tela.
      this.controle.setValue(this.valor(), { emitEvent: false });
    });
  }
}
