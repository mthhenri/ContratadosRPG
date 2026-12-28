import {
  afterRenderEffect, Component, computed, input, viewChild, type ElementRef,
} from "@angular/core";
import type { EncontroRecuperadoDto } from "@contratados-rpg/shared/dtos/encontro";
import { EncontroStatusEnum } from "@contratados-rpg/shared/enums";

import { Retrato } from "../../../ficha/componentes/retrato/retrato.component";
import { estaEmAndamento, listarPosicoes } from "../../ler-combate";

const SEM_FICHAS: ReadonlySet<number> = new Set();

/** Em que rodada e turno a mesa está, e a ordem em que todos agem. */
@Component({
  selector: "app-trilha-turnos",
  imports: [Retrato],
  templateUrl: "./trilha-turnos.component.html",
  styleUrl: "./trilha-turnos.component.scss",
  host: { "[class.trilha--faixa]": "faixa()" },
})
export class TrilhaTurnos {
  readonly combate = input.required<EncontroRecuperadoDto>();
  readonly minhasFichas = input<ReadonlySet<number>>(SEM_FICHAS);
  /** Deitada, para quando não há coluna para ela. */
  readonly faixa = input(false);

  private readonly lista = viewChild.required<ElementRef<HTMLElement>>("lista");

  protected readonly andando = computed(() => estaEmAndamento(this.combate()));
  /** Uma cena encerrada ainda mostra a ordem que teve. */
  protected readonly situacao = computed(() =>
    (this.combate().status === EncontroStatusEnum.ENCERRADO ? "Encerrada" : "Montando"));
  protected readonly posicoes = computed(() =>
    listarPosicoes(this.combate(), this.minhasFichas()));

  constructor() {
    afterRenderEffect(() => {
      this.posicoes();
      this.faixa();
      this.trazerParaOMeio();
    });
  }

  /** Quem age agora fica à vista; antes do combate, o agente da pessoa. Só a lista rola. */
  private trazerParaOMeio(): void {
    const lista = this.lista().nativeElement;
    const alvo = lista.querySelector(".trilha__item--ativo, .trilha__item--meu");
    if (!alvo) return;
    const [fora, dentro] = [lista.getBoundingClientRect(), alvo.getBoundingClientRect()];
    lista.scrollLeft += dentro.left - fora.left - (fora.width - dentro.width) / 2;
    lista.scrollTop += dentro.top - fora.top - (fora.height - dentro.height) / 2;
  }
}
