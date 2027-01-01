import { afterRenderEffect, Component, ElementRef, inject, input, output } from "@angular/core";
import type { ExpressaoPecasDto, PecaExpressaoDto } from "@contratados-rpg/shared/motores/v5/rolagem";

import { Tooltip } from "../tooltip/tooltip.directive";
import { Botao } from "../ui/botao/botao.component";
import { FichaTermo } from "../ui/ficha-termo/ficha-termo.component";
import { corDaPeca, rotularPeca } from "./montador-apresentacao";
import { nomearDano } from "./montador-leitura";
import { escreverPeca } from "./montador-modelo";

/** A fórmula como uma fita de peças: cada uma é o texto dela, com a cor do tipo de dano. */
@Component({
  selector: "app-montador-fita",
  imports: [Botao, FichaTermo, Tooltip],
  templateUrl: "./montador-fita.component.html",
  styleUrl: "./montador-fita.component.scss",
  host: { role: "group", "aria-label": "Peças da fórmula" },
})
export class MontadorFita {
  readonly formula = input.required<ExpressaoPecasDto>();
  readonly selecionado = input(0);
  readonly escolher = output<number>();

  protected readonly cor = corDaPeca;
  protected readonly escrever = escreverPeca;
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    // A fita cheia rola: a peça escolhida fica à vista.
    afterRenderEffect(() => {
      this.formula();
      this.selecionado();
      this.elemento.nativeElement.querySelector(".fita__peca--escolhida")
        ?.scrollIntoView?.({ block: "nearest" });
    });
  }

  protected tipo({ dano }: PecaExpressaoDto): string {
    return dano ? nomearDano(dano) : "Sem tipo";
  }

  protected nomear(peca: PecaExpressaoDto): string {
    return `Editar ${rotularPeca(peca)}, ${this.tipo(peca)}`;
  }
}
