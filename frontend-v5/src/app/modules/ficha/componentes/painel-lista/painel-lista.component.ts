import { NgTemplateOutlet } from "@angular/common";
import { booleanAttribute, Component, input, output } from "@angular/core";

import { Icone } from "../../../../shared/icone/icone.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";

/**
 * Uma lista da ficha: condições, lesões, Medos e Traumas. Com `quadro`, é um quadro como os outros
 * da ficha, com a contagem no alto e o botão de pôr embaixo; sem ele, um filete da cor da lista.
 */
@Component({
  selector: "app-painel-lista",
  imports: [Botao, BotaoIcone, Cartao, Icone, NgTemplateOutlet],
  template: `
    @if (quadro()) {
      <app-cartao [titulo]="titulo()" [cabecalhoQuebravel]="true">
        <span cartaoFim class="painel__contagem">
          @if (!contagemPropria()) {
            {{ contagem() === "0" ? "nenhuma" : contagem() }}
          }
          <ng-content select="[painelContagem]" />
        </span>
        <div class="painel__corpo">
          <ng-container *ngTemplateOutlet="miolo" />
          @if (podeEditar()) {
            <button
              app-botao
              tamanho="medio"
              type="button"
              class="painel__adicionar"
              [variante]="destaque() ? 'primario' : 'secundario'"
              [estilo]="destaque() ? undefined : 'contorno'"
              (click)="adicionar.emit()"
            >
              {{ rotuloAdicionar() }}
            </button>
          }
        </div>
      </app-cartao>
    } @else {
      <header class="painel__cabecalho">
        <h3 class="painel__titulo">{{ titulo() }}</h3>
        <span class="painel__contagem">{{ contagem() }}</span>
        <span class="painel__regua"></span>
        @if (podeEditar()) {
          <button
            app-botao-icone
            tamanho="compacto"
            type="button"
            class="painel__mais"
            [attr.aria-label]="rotuloAdicionar()"
            (click)="adicionar.emit()"
          >
            <app-icone nome="mais" />
          </button>
        }
      </header>
      <ng-container *ngTemplateOutlet="miolo" />
    }

    <ng-template #miolo>
      <ng-content select="app-aviso-ficha" />
      <ng-content select="[painelResumo]" />
      @if (contagem() === "0" && vazio()) {
        <p class="painel__vazio">{{ vazio() }}</p>
      }
      <ul class="painel__lista"><ng-content select="li" /></ul>
      <ng-content select="[painelNota]" />
    </ng-template>
  `,
  styleUrl: "./painel-lista.component.scss",
  host: { "[class]": "quadro() ? 'painel--quadro' : 'painel--' + marca()" },
})
export class PainelLista {
  readonly titulo = input.required<string>();
  /** Quantos há, já em texto: "2" ou "1 de 3". */
  readonly contagem = input.required<string>();
  readonly vazio = input.required<string>();
  readonly marca = input.required<"neutra" | "aviso" | "vida">();
  readonly podeEditar = input.required<boolean>();
  readonly rotuloAdicionar = input.required<string>();
  readonly quadro = input(false, { transform: booleanAttribute });
  /** No quadro, o botão de pôr em destaque. */
  readonly destaque = input(false, { transform: booleanAttribute });
  /** No quadro, quem usa escreve a contagem em `[painelContagem]`. */
  readonly contagemPropria = input(false, { transform: booleanAttribute });
  readonly adicionar = output<void>();
}
