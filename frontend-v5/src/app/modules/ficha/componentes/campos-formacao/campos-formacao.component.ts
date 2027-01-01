import { Component, computed, input, output } from "@angular/core";
import type { ClasseEnum } from "@contratados-rpg/shared/motores/v5/enums";
import type { AgenteFormacaoDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import {
  arquetipoEscolhido, classeDeContrato, listarArquetipos, montarFormacao, OPCOES_CLASSE,
} from "../../formacao";
import { Escolha } from "../escolha/escolha.component";

/** A classe de contrato e o arquétipo ou a subclasse dela, onde entra o Experimento. */
@Component({
  selector: "app-campos-formacao",
  imports: [Escolha],
  template: `
    <app-escolha
      rotulo="Classe"
      [opcoes]="classes"
      [valor]="classe()"
      (escolheu)="escolherClasse($event)"
    />
    <app-escolha
      rotulo="Arquétipo ou subclasse"
      [opcoes]="arquetipos()"
      [valor]="arquetipo()"
      (escolheu)="escolherArquetipo($event)"
    />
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
  protected readonly classe = computed(() => classeDeContrato(this.formacao().classe));
  protected readonly arquetipo = computed(() => arquetipoEscolhido(this.formacao()));
  protected readonly arquetipos = computed(() => listarArquetipos(this.formacao().classe));

  protected escolherClasse(classe: string): void {
    this.mudou.emit(montarFormacao(classe as ClasseEnum));
  }

  protected escolherArquetipo(arquetipo: string): void {
    this.mudou.emit(montarFormacao(this.formacao().classe, arquetipo));
  }
}
