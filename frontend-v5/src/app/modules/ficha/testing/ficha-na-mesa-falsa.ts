import { Component, input, output, type Type } from "@angular/core";
import { TestBed } from "@angular/core/testing";

import { FichaNaMesa } from "../componentes/ficha-na-mesa/ficha-na-mesa.component";

/** No lugar da ficha inteira, que tem os testes dela: só diz o que recebeu. */
@Component({
  selector: "app-ficha-na-mesa",
  template: "ficha {{ id() }}{{ soLeitura() ? ' só leitura' : '' }}{{ umaColuna() ? ' estreita' : '' }}",
})
export class FichaNaMesaFalsa {
  readonly id = input.required<number>();
  readonly campanhaId = input.required<number>();
  readonly umaColuna = input(false);
  readonly comNome = input(true);
  readonly soLeitura = input(false);
  readonly abriu = output<string>();
}

export function usarFichaFalsa(...ondeAparece: readonly Type<unknown>[]): void {
  for (const componente of ondeAparece) {
    TestBed.overrideComponent(componente, {
      remove: { imports: [FichaNaMesa] }, add: { imports: [FichaNaMesaFalsa] },
    });
  }
}
