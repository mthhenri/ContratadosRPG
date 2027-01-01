import { Component, input } from "@angular/core";
import type { RolagemResumoDto } from "@contratados-rpg/shared/dtos/rolagem";

export type DanoRolado = NonNullable<RolagemResumoDto["resultado"]["danos"]>[number];

/** A cor do tipo, dos tokens `--dano-*`; sem tipo, `null`. */
export function corDoDano(codigo: string | undefined): string | null {
  return codigo ? `var(--dano-${codigo.toLowerCase()})` : null;
}

/** Quanto saiu de cada tipo de dano, cada um na sua cor. */
@Component({
  selector: "app-danos-rolados",
  template: `
    <ul class="danos" aria-label="Dano por tipo">
      @for (dano of danos(); track dano.nome) {
        <li class="danos__item" [style.--cor-dano]="cor(dano.codigo)">
          <strong>{{ dano.total }}</strong> {{ dano.nome }}
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
    }

    .danos {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-4) var(--space-12);
      margin: 0;
      padding: 0;
      list-style: none;

      &__item {
        font: 600 13px var(--font-mono);
        color: var(--cor-dano, var(--text-dim));
      }
    }
  `,
})
export class DanosRolados {
  readonly danos = input.required<readonly DanoRolado[]>();

  protected readonly cor = corDoDano;
}
