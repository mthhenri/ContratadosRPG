import { NgTemplateOutlet } from "@angular/common";
import { Component, input, output } from "@angular/core";
import { RouterLink, RouterLinkActive, type IsActiveMatchOptions } from "@angular/router";

import { ConfiguracoesTema } from "../../configuracoes-tema/configuracoes-tema.component";
import { Icone } from "../../icone/icone.component";
import { Tooltip } from "../../tooltip/tooltip.directive";
import { Botao } from "../../ui/botao/botao.component";
import type { ItemNavegacao } from "../navegacao/gavetas";

/** `linha` = gaveta da barra; `grade` = painel "Mais"; `atalho` = barra de baixo do celular. */
export type FormaItemGaveta = "linha" | "grade" | "atalho";

const ENDERECO: IsActiveMatchOptions = {
  paths: "subset",
  queryParams: "ignored",
  matrixParams: "ignored",
  fragment: "ignored",
};

/** Um item de gaveta: um link, o Tema ou o Encerrar sessão. */
@Component({
  selector: "app-item-gaveta",
  imports: [Botao, ConfiguracoesTema, Icone, NgTemplateOutlet, RouterLink, RouterLinkActive, Tooltip],
  templateUrl: "./item-gaveta.component.html",
  styleUrl: "./item-gaveta.component.scss",
  host: { "[class]": '"item-gaveta-" + forma()' },
})
export class ItemGaveta {
  readonly item = input.required<ItemNavegacao>();
  readonly forma = input<FormaItemGaveta>("linha");

  /** A pessoa seguiu o item: quem abriu um painel fecha. O Tema não avisa, para o dele ficar. */
  readonly escolhido = output<void>();
  readonly sair = output<void>();

  protected opcoes(): IsActiveMatchOptions {
    return this.item().exato ? { ...ENDERECO, paths: "exact" } : ENDERECO;
  }

  protected fazer(): void {
    this.item().fazer!();
    this.escolhido.emit();
  }

  protected encerrar(): void {
    this.sair.emit();
    this.escolhido.emit();
  }
}
