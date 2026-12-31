import { Component, ElementRef, computed, input, output, signal, viewChild } from "@angular/core";
import { RouterLink } from "@angular/router";

import { Icone } from "../../icone/icone.component";
import { IndicadorTempoReal } from "../../tempo-real/indicador-tempo-real.component";
import { Botao } from "../../ui/botao/botao.component";
import { Cartao } from "../../ui/cartao/cartao.component";
import { ItemGaveta } from "../item-gaveta/item-gaveta.component";
import { montarAtalhos, montarGavetas, type ContextoNavegacao } from "../navegacao/gavetas";

/** No celular: a linha de cima, a barra de baixo e o painel "Mais" com todas as gavetas. */
@Component({
  selector: "app-barra-celular",
  imports: [Botao, Cartao, Icone, IndicadorTempoReal, ItemGaveta, RouterLink],
  templateUrl: "./barra-celular.component.html",
  styleUrl: "./barra-celular.component.scss",
  host: { "(document:keydown.escape)": "fecharPeloTeclado($event)" },
})
export class BarraCelular {
  readonly contexto = input.required<ContextoNavegacao>();
  readonly versaoRegras = input.required<string>();
  readonly sair = output<void>();

  private readonly gatilho = viewChild<string, ElementRef<HTMLButtonElement>>("gatilho", {
    read: ElementRef,
  });

  protected readonly atalhos = computed(() => montarAtalhos(this.contexto()));
  protected readonly gavetas = computed(() => montarGavetas(this.contexto()));
  protected readonly versaoNova = computed(() => this.contexto().versaoNova);
  protected readonly maisAberto = signal(false);

  protected alternarMais(): void {
    this.maisAberto.update((aberto) => !aberto);
  }

  protected fecharMais(): void {
    this.maisAberto.set(false);
  }

  protected fecharPeloTeclado(evento: Event): void {
    // O Escape dentro do painel de tema é dele.
    if (!this.maisAberto() || (evento.target as Element).closest?.("dialog")) return;
    this.fecharMais();
    this.gatilho()?.nativeElement.focus();
  }
}
