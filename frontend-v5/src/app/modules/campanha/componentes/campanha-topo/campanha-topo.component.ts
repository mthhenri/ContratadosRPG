import { Component, computed, input, output, signal } from "@angular/core";
import { RouterLink } from "@angular/router";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";

/** A partir de quantas letras a missão vem recolhida. */
const MISSAO_LONGA = 240;

/** O alto da campanha: o emblema, o nome, quem você é nela e a Missão. */
@Component({
  selector: "app-campanha-topo",
  imports: [Botao, BotaoIcone, Cartao, Icone, RouterLink],
  templateUrl: "./campanha-topo.component.html",
  styleUrl: "./campanha-topo.component.scss",
})
export class CampanhaTopo {
  readonly campanha = input.required<{ readonly nome: string; readonly descricao?: string | null }>();
  readonly linha = input.required<string>();
  /** As ações da campanha, ao lado do nome: só o Mestre tem. */
  readonly comMenu = input(false);
  readonly menu = output<Event>();

  protected readonly missaoAberta = signal(false);
  protected readonly missaoLonga = computed(() =>
    (this.campanha().descricao?.length ?? 0) > MISSAO_LONGA);
}
