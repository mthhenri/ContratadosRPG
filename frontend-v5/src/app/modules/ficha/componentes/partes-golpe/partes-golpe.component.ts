import { Component, input, output } from "@angular/core";
import type { GolpeParteDto } from "@contratados-rpg/shared/motores/v5/defesa";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { lerTipoDano, OPCAO_SEM_TIPO, OPCOES_TIPO_DANO } from "../../tipos-dano";
import { Escolha } from "../escolha/escolha.component";
import { Passo } from "../passo/passo.component";

/** Uma parte do golpe, como foi dita na mesa: quanto e de que tipo. */
export interface ParteGolpe {
  readonly dano: number;
  readonly tipo: string;
}

const PARTE_NOVA: ParteGolpe = { dano: 0, tipo: OPCOES_TIPO_DANO[0].valor };
export const GOLPE_NOVO: readonly ParteGolpe[] = [PARTE_NOVA];

export function lerPartesGolpe(partes: readonly ParteGolpe[]): readonly GolpeParteDto[] {
  return partes.map(({ dano, tipo }) => ({ dano, tipo: lerTipoDano(tipo)?.tipo }));
}

export function somarGolpe(partes: readonly ParteGolpe[]): number {
  return partes.reduce((soma, { dano }) => soma + dano, 0);
}

/** O dano e o tipo de um golpe. Um golpe de dois tipos tem duas partes. */
@Component({
  selector: "app-partes-golpe",
  imports: [Botao, Escolha, Passo],
  template: `
    <div class="formulario">
      @for (parte of partes(); track $index; let indice = $index) {
        <div class="formulario__dupla">
          <app-passo
            [rotulo]="rotulo()"
            [max]="9999"
            [valor]="parte.dano"
            (mudou)="mudar(indice, { dano: $event })"
          />
          <app-escolha
            rotulo="Tipo"
            [opcoes]="TIPOS"
            [valor]="parte.tipo"
            (escolheu)="mudar(indice, { tipo: $event })"
          />
        </div>
      }
      <div class="convite">
        <button
          app-botao
          variante="secundario"
          estilo="contorno"
          tamanho="pequeno"
          type="button"
          (click)="somar()"
        >
          + Outro tipo de dano
        </button>
        @if (partes().length > 1) {
          <button
            app-botao
            variante="secundario"
            estilo="contorno"
            tamanho="pequeno"
            type="button"
            (click)="tirar()"
          >
            Tirar o último
          </button>
        }
      </div>
    </div>
  `,
  styleUrl: "../formulario-ficha.scss",
})
export class PartesGolpe {
  /** O nome do campo do dano. */
  readonly rotulo = input.required<string>();
  readonly partes = input.required<readonly ParteGolpe[]>();
  readonly mudou = output<readonly ParteGolpe[]>();

  protected readonly TIPOS = [OPCAO_SEM_TIPO, ...OPCOES_TIPO_DANO];

  protected mudar(indice: number, campos: Partial<ParteGolpe>): void {
    this.mudou.emit(this.partes().map((parte, posicao) =>
      (posicao === indice ? { ...parte, ...campos } : parte)));
  }

  protected somar(): void {
    this.mudou.emit([...this.partes(), PARTE_NOVA]);
  }

  protected tirar(): void {
    this.mudou.emit(this.partes().slice(0, -1));
  }
}
