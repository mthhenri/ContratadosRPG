import { Component, computed, input, output } from "@angular/core";
import { RouterLink } from "@angular/router";

import { Icone } from "../../../../shared/icone/icone.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import type { AgenteListado } from "../../acervo.service";
import { nomearFormacao } from "../../formacao";
import { Retrato } from "../retrato/retrato.component";

/** Um agente na lista de fichas. */
@Component({
  selector: "app-cartao-agente",
  imports: [BotaoIcone, Icone, Retrato, RouterLink],
  templateUrl: "./cartao-agente.component.html",
  styleUrl: "./cartao-agente.component.scss",
})
export class CartaoAgente {
  readonly agente = input.required<AgenteListado>();
  /** Onde abrir o menu de ações. */
  readonly menu = output<DOMRect>();

  protected readonly formacao = computed(() => nomearFormacao(this.agente().formacao));

  protected abrirMenu(evento: Event): void {
    this.menu.emit((evento.currentTarget as HTMLElement).getBoundingClientRect());
  }
}
