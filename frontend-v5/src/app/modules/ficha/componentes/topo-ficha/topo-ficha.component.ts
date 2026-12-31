import { Component, computed, inject } from "@angular/core";
import { obterPatente } from "@contratados-rpg/shared/motores/v5/carreira";

import { FichaAgenteStore } from "../../ficha-agente.store";
import { formatarDinheiro } from "../../formatar-numero";
import { nomearFormacao } from "../../formacao";
import { Atributos } from "../atributos/atributos.component";
import { FotoReticula } from "../foto-reticula/foto-reticula.component";
import { Saude } from "../saude/saude.component";

/** O alto da ficha, em todas as abas: foto, nome, Vida, Energia e atributos. */
@Component({
  selector: "app-topo-ficha",
  imports: [Atributos, FotoReticula, Saude],
  template: `
    @if (ficha(); as ficha) {
      <app-foto-reticula class="topo__foto" [imagemUrl]="imagemUrl()" [cor]="ficha.cor" />
      <div class="topo__nome">
        <h2 class="topo__tarja">{{ ficha.nome }}</h2>
        <p class="topo__linha">
          {{ formacao() }}, nível {{ ficha.escolhas.nivel }}<br />{{ carreira() }}
        </p>
      </div>
      <app-saude class="topo__saude" />
      <app-atributos class="topo__atributos" />
    }
  `,
  styleUrl: "./topo-ficha.component.scss",
  host: { "[style.--cor-ficha]": "ficha()?.cor ?? null" },
})
export class TopoFicha {
  private readonly store = inject(FichaAgenteStore);

  protected readonly ficha = this.store.ficha;
  protected readonly imagemUrl = this.store.imagemUrl;
  protected readonly formacao = computed(() => {
    const ficha = this.ficha();
    return ficha ? nomearFormacao(ficha.escolhas.formacao) : "";
  });
  protected readonly carreira = computed(() => {
    const estado = this.ficha()?.estado;
    return estado
      ? `${obterPatente(estado.patente).nome}, ${formatarDinheiro(estado.dinheiro)}`
      : "";
  });
}
