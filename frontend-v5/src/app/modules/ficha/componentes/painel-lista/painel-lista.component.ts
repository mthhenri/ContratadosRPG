import { Component, input, output } from "@angular/core";

import { Icone } from "../../../../shared/icone/icone.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";

/** Uma lista da ficha com o filete da cor dela: condições, lesões, Medos e Traumas. */
@Component({
  selector: "app-painel-lista",
  imports: [BotaoIcone, Icone],
  template: `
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
    <ng-content select="app-aviso-ficha" />
    <ng-content select="[painelResumo]" />
    @if (contagem() === "0") {
      <p class="painel__vazio">{{ vazio() }}</p>
    }
    <ul class="painel__lista"><ng-content select="li" /></ul>
  `,
  styleUrl: "./painel-lista.component.scss",
  host: { "[class]": "'painel--' + marca()" },
})
export class PainelLista {
  readonly titulo = input.required<string>();
  /** Quantos há, já em texto: "2" ou "1 de 3". */
  readonly contagem = input.required<string>();
  readonly vazio = input.required<string>();
  readonly marca = input.required<"neutra" | "aviso" | "vida">();
  readonly podeEditar = input.required<boolean>();
  readonly rotuloAdicionar = input.required<string>();
  readonly adicionar = output<void>();
}
