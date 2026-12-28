import { Component, computed, input } from "@angular/core";
import { nomearTipoDano, type NumerosDomDto } from "@contratados-rpg/shared/motores/v5/ficha";

import { nomearDom } from "../../fragmentos-agente";
import { NumeroAvulso } from "../numero-avulso/numero-avulso.component";

const DURACAO = {
  "1_TURNO": "Dura 1 turno", "1_MINUTO": "Dura 1 minuto", CENA: "Dura até o fim da cena",
} as const;

/** Um Dom com os números dele: o que soma, alcance, duração e usos. */
@Component({
  selector: "app-dados-dom",
  imports: [NumeroAvulso],
  template: `
    <strong class="dom__nome">{{ nome() }}</strong>
    @for (numero of numeros(); track numero.rotulo) {
      <span>
        {{ numero.rotulo }}&ngsp;<app-numero-avulso
          [conta]="numero.valor"
          [comSinal]="numero.soma"
          [titulo]="nome() + ': ' + numero.rotulo"
        />&ngsp;{{ numero.tipos }}
      </span>
    }
    @for (nota of notas(); track nota) {
      <span>{{ nota }}</span>
    }
  `,
  styleUrl: "../dados-item/dados-item.component.scss",
  styles: ".dom__nome { font-weight: 600; color: var(--text); }",
})
export class DadosDom {
  readonly dados = input.required<NumerosDomDto>();

  protected readonly nome = computed(() => nomearDom(this.dados().dom));
  protected readonly numeros = computed(() => this.dados().numeros.map((numero) => ({
    ...numero, tipos: numero.tipos.map(nomearTipoDano).join(" e "),
  })));
  protected readonly notas = computed(() => {
    const { outros } = this.dados();
    return [
      outros.metros !== undefined && `Alcance de ${outros.metros} m`,
      outros.dadosSentidos && "+1 dado em Sentidos no alcance",
      outros.metrosNoModo !== undefined && `${outros.metrosNoModo} m no modo da criatura`,
      outros.duracao && DURACAO[outros.duracao],
      outros.usosPorCena
        && (outros.usosPorCena === 1 ? "1 uso por cena" : `${outros.usosPorCena} usos por cena`),
      outros.dadosAlvo && "O alvo rola com −1 dado",
    ].filter((nota): nota is string => Boolean(nota));
  });
}
