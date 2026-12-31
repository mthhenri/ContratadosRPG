import {
  booleanAttribute, Component, computed, effect, inject, input, signal,
} from "@angular/core";
import { obterPatente } from "@contratados-rpg/shared/motores/v5/carreira";

import { FichaAgenteStore } from "../../ficha-agente.store";
import { formatarDinheiro } from "../../formatar-numero";
import { nomearFormacao } from "../../formacao";
import { Atributos } from "../atributos/atributos.component";
import { FotoReticula } from "../foto-reticula/foto-reticula.component";
import { gerarFundo } from "../foto-reticula/reticula";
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
      @if (!semAtributos()) {
        <app-atributos class="topo__atributos" />
      }
    }
  `,
  styleUrl: "./topo-ficha.component.scss",
  host: {
    "[style.--cor-ficha]": "ficha()?.cor ?? null",
    "[style.--fundo]": "fundo() ? 'url(' + fundo() + ')' : null",
    "[class.topo--fundo]": "fundo()",
  },
})
export class TopoFicha {
  private readonly store = inject(FichaAgenteStore);
  /** No celular, os atributos vão para dentro da aba Ficha, e as abas sobem. */
  readonly semAtributos = input(false, { transform: booleanAttribute });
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

  /** A faixa de pontos atrás do topo, tirada da foto. */
  protected readonly fundo = signal("");

  constructor() {
    effect(() => {
      const url = this.imagemUrl();
      // Sem deixar ler os pixels da foto, o fundo sai liso.
      gerarFundo(url).catch(() => gerarFundo(null)).then(
        (fundo) => {
          if (this.imagemUrl() === url) this.fundo.set(fundo);
        },
        () => undefined,
      );
    });
  }
}
