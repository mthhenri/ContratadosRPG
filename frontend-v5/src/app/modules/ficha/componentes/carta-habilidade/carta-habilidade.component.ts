import { booleanAttribute, Component, input, output } from "@angular/core";

import { Icone } from "../../../../shared/icone/icone.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { MenuAcoes, type MenuAcoesItem } from "../../../../shared/ui/menu-acoes/menu-acoes.component";

const ACOES: readonly MenuAcoesItem[] = [
  { id: "EDITAR", rotulo: "Editar" },
  { id: "EXCLUIR", rotulo: "Excluir", perigo: true, confirmar: true },
];

/** O cartão de uma habilidade: a marca, o nome, o custo, o menu e, dentro, o que ela faz. */
@Component({
  selector: "app-carta-habilidade",
  imports: [BotaoIcone, Icone, MenuAcoes],
  templateUrl: "./carta-habilidade.component.html",
  styleUrls: ["../_custo.scss", "../_marca-habilidade.scss", "./carta-habilidade.component.scss"],
  host: { "[class.carta--marcada]": "marcada()" },
})
export class CartaHabilidade {
  readonly nome = input.required<string>();
  /** Como "2 E", que vira o número com o raio; ou o texto do custo que só se sabe na hora. */
  readonly custo = input("");
  readonly marcavel = input(false, { transform: booleanAttribute });
  readonly marcada = input(false);
  /** Mostra o menu, com Editar e Excluir. */
  readonly podeEditar = input(false);
  /** No pé, de onde ela vem. */
  readonly origem = input("");
  readonly foraDaFormacao = input(false);
  readonly marcar = output<void>();
  readonly editar = output<void>();
  readonly tirar = output<void>();

  protected readonly ACOES = ACOES;

  protected agir(acao: string): void {
    (acao === "EDITAR" ? this.editar : this.tirar).emit();
  }
}
