import { Component, computed, input, output } from "@angular/core";
import { RouterLink } from "@angular/router";

import { Icone } from "../../../../shared/icone/icone.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Chip } from "../../../../shared/ui/chip/chip.component";
import type { AgenteListado } from "../../acervo.service";
import { nomearFormacao } from "../../formacao";
import { Retrato } from "../retrato/retrato.component";

/** Um agente na lista de fichas. */
@Component({
  selector: "app-cartao-agente",
  imports: [BotaoIcone, Chip, Icone, Retrato, RouterLink],
  templateUrl: "./cartao-agente.component.html",
  styleUrl: "./cartao-agente.component.scss",
})
export class CartaoAgente {
  readonly agente = input.required<AgenteListado>();
  /** Veio de uma ficha da 4.1.4. */
  readonly copia = input(false);
  /** Quem joga com ele, quando a lista tem agentes de mais de uma pessoa. */
  readonly jogador = input<string | null>(null);
  /** A campanha de onde a ficha é aberta, para o "voltar" dela trazer de volta. */
  readonly campanhaId = input<number | null>(null);
  readonly comMenu = input(true);
  /** Onde abrir o menu de ações. */
  readonly menu = output<DOMRect>();

  protected readonly deOnde = computed(() =>
    (this.campanhaId() === null ? {} : { campanha: this.campanhaId() }));
  protected readonly formacao = computed(() => nomearFormacao(this.agente().formacao));

  protected abrirMenu(evento: Event): void {
    this.menu.emit((evento.currentTarget as HTMLElement).getBoundingClientRect());
  }
}
