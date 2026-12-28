import { Component, computed, input, output } from "@angular/core";
import { listarNumeros, nomearNumero } from "@contratados-rpg/shared/motores/v5/ficha";
import {
  montarIdAjuste,
  type BonusPersonalizadoDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { StepInput } from "../../../../shared/ui/stepper/step-input.component";
import { Escolha } from "../escolha/escolha.component";

const NUMEROS = new Map(listarNumeros().map((alvo) => [montarIdAjuste(alvo), alvo]));

/** Os números que algo inventado na mesa soma ou tira enquanto está na ficha. */
@Component({
  selector: "app-bonus-mesa",
  imports: [Botao, BotaoIcone, Escolha, Icone, StepInput],
  template: `
    <span class="bonus__rotulo" aria-hidden="true">Muda números da ficha</span>
    @for (linha of linhas(); track $index) {
      <div class="bonus__linha">
        <app-escolha
          class="bonus__numero"
          [rotulo]="'Número ' + ($index + 1)"
          [opcoes]="OPCOES"
          [valor]="linha.id"
          (escolheu)="trocar($index, $event)"
        />
        <app-step-input
          [ariaRotulo]="'Quanto soma em ' + linha.nome"
          [min]="-999"
          [max]="999"
          [comSinal]="true"
          [valorExterno]="linha.valor"
          (valorAlterado)="mudar($index, $event)"
        />
        <button
          app-botao-icone
          tamanho="compacto"
          type="button"
          class="bonus__tirar"
          [attr.aria-label]="'Tirar ' + linha.nome"
          (click)="tirar($index)"
        >
          <app-icone nome="excluir" />
        </button>
      </div>
    }
    <button
      app-botao
      variante="secundario"
      estilo="contorno"
      tamanho="pequeno"
      type="button"
      class="bonus__mais"
      (click)="adicionar()"
    >Somar em um número</button>
  `,
  styleUrl: "./bonus-mesa.component.scss",
})
export class BonusMesa {
  readonly bonus = input.required<readonly BonusPersonalizadoDto[]>();
  readonly mudou = output<readonly BonusPersonalizadoDto[]>();

  protected readonly OPCOES = [...NUMEROS].map(([valor, alvo]) =>
    ({ valor, rotulo: nomearNumero(alvo) }));
  protected readonly linhas = computed(() => this.bonus().map((bonus) => ({
    id: montarIdAjuste(bonus), nome: nomearNumero(bonus), valor: bonus.valor,
  })));

  protected adicionar(): void {
    this.mudou.emit([...this.bonus(), { ...NUMEROS.values().next().value!, valor: 1 }]);
  }

  protected trocar(indice: number, id: string): void {
    this.substituir(indice, ({ valor }) => ({ ...NUMEROS.get(id)!, valor }));
  }

  protected mudar(indice: number, valor: number): void {
    this.substituir(indice, (bonus) => ({ ...bonus, valor }));
  }

  protected tirar(indice: number): void {
    this.mudou.emit(this.bonus().filter((_, posicao) => posicao !== indice));
  }

  private substituir(
    indice: number, trocar: (bonus: BonusPersonalizadoDto) => BonusPersonalizadoDto,
  ): void {
    this.mudou.emit(this.bonus().map((bonus, posicao) =>
      (posicao === indice ? trocar(bonus) : bonus)));
  }
}
