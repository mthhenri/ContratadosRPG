import { Component, computed, ElementRef, inject, input, output, signal } from "@angular/core";
import {
  ATRIBUTOS_FISICOS, ATRIBUTOS_MENTAIS, NOME_ATRIBUTO, TETO_ATRIBUTO, type Atributos,
} from "@contratados-rpg/shared/motores/v5/atributos";
import { MaestriaEnum, type AtributoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { MAESTRIAS } from "@contratados-rpg/shared/motores/v5/maestrias";
import { TEXTOS_MAESTRIAS } from "@contratados-rpg/shared/motores/v5/textos";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { ConfirmarClique } from "../../../../shared/ui/confirmar-clique/confirmar-clique.directive";
import { ItemLista } from "../item-lista/item-lista.component";
import { TextoRegra } from "../texto-regra/texto-regra.component";

/** Os físicos de um lado da roda, os mentais do outro. */
const ORDEM: readonly AtributoEnum[] = [...ATRIBUTOS_FISICOS, ...ATRIBUTOS_MENTAIS];
const PASSO = 360 / ORDEM.length;

/**
 * A escolha da Maestria: os atributos em volta do emblema. O tocado sobe para o topo e abre as três
 * Maestrias dele; o emblema (ou Esc) volta.
 */
@Component({
  selector: "app-roda-maestria",
  imports: [Botao, ConfirmarClique, ItemLista, TextoRegra],
  templateUrl: "./roda-maestria.component.html",
  styleUrl: "./roda-maestria.component.scss",
  host: { "(keydown.escape)": "aoEscape($event)" },
})
export class RodaMaestria {
  private readonly raiz: ElementRef<HTMLElement> = inject(ElementRef);

  readonly atributos = input.required<Atributos>();
  readonly escolhida = input<MaestriaEnum | null>(null);
  readonly escolheu = output<MaestriaEnum>();
  readonly tirou = output<void>();

  private readonly aberto = signal<AtributoEnum | null>(null);

  protected readonly pinos = computed(() => {
    const aberto = this.aberto();
    const escolhida = this.escolhida();
    const giro = aberto ? ORDEM.indexOf(aberto) * PASSO : 0;
    return ORDEM.map((atributo, posicao) => ({
      atributo,
      nome: NOME_ATRIBUTO[atributo],
      sigla: NOME_ATRIBUTO[atributo].slice(0, 3),
      valor: this.atributos()[atributo],
      angulo: `${posicao * PASSO - giro}deg`,
      pode: this.atributos()[atributo] >= TETO_ATRIBUTO,
      marcado: atributo === aberto || (!!escolhida && MAESTRIAS[escolhida].atributo === atributo),
    }));
  });

  protected readonly atual = computed(() => {
    const pino = this.pinos().find(({ atributo }) => atributo === this.aberto());
    if (!pino) return null;
    const maestrias = Object.values(MaestriaEnum)
      .filter((maestria) => MAESTRIAS[maestria].atributo === pino.atributo)
      .map((maestria) => ({
        maestria,
        nome: MAESTRIAS[maestria].nome,
        texto: TEXTOS_MAESTRIAS[maestria],
        naFicha: maestria === this.escolhida(),
      }));
    const situacao = pino.pode
      ? `tem ${pino.valor}: pode escolher`
      : `tem ${pino.valor} de ${TETO_ATRIBUTO}`;
    return { ...pino, situacao, maestrias };
  });

  protected alternar(atributo: AtributoEnum): void {
    if (this.aberto() === atributo) this.voltar();
    else this.aberto.set(atributo);
  }

  protected voltar(): void {
    const atributo = this.aberto();
    this.aberto.set(null);
    // O emblema se desliga ao voltar: o foco vai para o atributo que estava aberto.
    this.raiz.nativeElement.querySelector<HTMLElement>(`[data-atributo="${atributo}"]`)?.focus();
  }

  /** Com um atributo aberto, Esc volta à roda em vez de fechar a janela. */
  protected aoEscape(evento: Event): void {
    if (!this.aberto()) return;
    evento.preventDefault();
    evento.stopPropagation();
    this.voltar();
  }
}
