import { Component, computed, input, output } from "@angular/core";
import type { ClasseEnum } from "@contratados-rpg/shared/motores/v5/enums";
import type { AgenteFormacaoDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { listarArquetipos, montarFormacao, OPCOES_CLASSE } from "../../formacao";
import { Escolha } from "../escolha/escolha.component";

/** Classe e, quando ela não é um Experimento, arquétipo. */
@Component({
  selector: "app-campos-formacao",
  imports: [Escolha],
  template: `
    <app-escolha
      rotulo="Classe"
      [opcoes]="classes"
      [valor]="formacao().classe"
      (escolheu)="escolherClasse($event)"
    />
    @if (arquetipos().length > 0) {
      <app-escolha
        rotulo="Arquétipo"
        [opcoes]="arquetipos()"
        [valor]="formacao().arquetipo ?? ''"
        (escolheu)="escolherArquetipo($event)"
      />
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr));
      gap: var(--space-12);
    }
  `,
})
export class CamposFormacao {
  readonly formacao = input.required<AgenteFormacaoDto>();
  readonly mudou = output<AgenteFormacaoDto>();

  protected readonly classes = OPCOES_CLASSE;
  protected readonly arquetipos = computed(() => listarArquetipos(this.formacao().classe));

  protected escolherClasse(classe: string): void {
    this.mudou.emit(montarFormacao(classe as ClasseEnum));
  }

  protected escolherArquetipo(arquetipo: string): void {
    this.mudou.emit(montarFormacao(this.formacao().classe, arquetipo));
  }
}
