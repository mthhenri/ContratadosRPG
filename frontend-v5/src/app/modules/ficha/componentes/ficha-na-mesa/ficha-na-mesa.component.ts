import { Component, computed, effect, inject, input, output } from "@angular/core";
import { RouterLink } from "@angular/router";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Esqueleto } from "../../../../shared/ui/esqueleto/esqueleto.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { PROVEDORES_FICHA } from "../../provedores-ficha";
import { PartesFicha } from "../partes-ficha/partes-ficha.component";
import { SituacaoFicha } from "../situacao-ficha/situacao-ficha.component";

/** Uma ficha aberta dentro da campanha, com as mesmas partes da página dela. */
@Component({
  selector: "app-ficha-na-mesa",
  imports: [Botao, Esqueleto, EstadoVazio, Icone, PartesFicha, RouterLink, SituacaoFicha],
  providers: [...PROVEDORES_FICHA],
  template: `
    @if (ficha(); as ficha) {
      <div class="na-mesa__topo">
        @if (comNome()) {
          <span class="na-mesa__nome">{{ ficha.nome }}</span>
        }
        <span class="na-mesa__regua"></span>
        <app-situacao-ficha />
        @if (!soLeitura()) {
          <a
            app-botao
            class="na-mesa__completa"
            variante="secundario"
            estilo="contorno"
            tamanho="pequeno"
            posicaoIcone="esquerda"
            [routerLink]="['/fichas', id()]"
            [queryParams]="{ campanha: campanhaId() }"
          >
            <app-icone nome="visao-geral" /> Abrir completa
          </a>
        }
      </div>
      <app-partes-ficha [umaColuna]="umaColuna()" />
    } @else if (falha(); as falha) {
      <app-estado-vazio icone="alerta" titulo="A ficha não abriu." [linhaApoio]="falha">
        <button
          estadoVazioAcao
          app-botao
          variante="secundario"
          estilo="contorno"
          tamanho="medio"
          type="button"
          (click)="abrir()"
        >
          Tentar de novo
        </button>
      </app-estado-vazio>
    } @else {
      <div role="status" aria-label="Carregando ficha">
        <app-esqueleto class="na-mesa__esqueleto" />
      </div>
    }
  `,
  styleUrl: "./ficha-na-mesa.component.scss",
})
export class FichaNaMesa {
  private readonly store = inject(FichaAgenteStore);

  readonly id = input.required<number>();
  readonly campanhaId = input.required<number>();
  readonly umaColuna = input(false);
  /** Sem ele quando quem hospeda já o mostra. */
  readonly comNome = input(true);
  /** Mesmo quem pode mudar a ficha só a lê, como o Mestre na prévia de um jogador. */
  readonly soLeitura = input(false);
  /** O nome, assim que a ficha abre. */
  readonly abriu = output<string>();

  protected readonly ficha = this.store.ficha;
  protected readonly falha = this.store.falha;
  private readonly nome = computed(() => this.ficha()?.nome ?? "");

  constructor() {
    effect(() => this.abrir());
    effect(() => {
      if (this.nome()) this.abriu.emit(this.nome());
    });
  }

  protected abrir(): void {
    void this.store.abrir(this.id(), this.soLeitura());
  }
}
