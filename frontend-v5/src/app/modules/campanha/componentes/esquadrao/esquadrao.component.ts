import { Component, computed, input, output, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import type { RolagemResumoDto } from "@contratados-rpg/shared/dtos/rolagem";
import { interval } from "rxjs";

import type { AgenteDaCampanha } from "../../agentes-da-campanha";
import { CartaoMesa } from "../cartao-mesa/cartao-mesa.component";
import { Carteirinha } from "../carteirinha/carteirinha.component";

const MEIO_MINUTO = 30_000;
const UM_DIA = 24 * 60 * 60 * 1000;

/** O menu de um agente, e onde ele abre. */
export interface MenuDoAgente {
  readonly agente: AgenteDaCampanha;
  readonly lugar: DOMRect;
}

/** Os agentes da campanha: um cartão para os que se pode abrir, uma carteirinha para os outros. */
@Component({
  selector: "app-esquadrao",
  imports: [CartaoMesa, Carteirinha],
  template: `
    <ul class="esquadrao">
      @for (agente of agentes(); track agente.resumo.id) {
        <li>
          @if (agente.aberto; as aberto) {
            <app-cartao-mesa
              [agente]="aberto"
              [jogador]="agente.membro.nome"
              [ultimaRolagem]="ultimas().get(aberto.id) ?? null"
              [agora]="agora()"
              [abrivel]="abrivel()"
              [aberto]="fichaAberta() === aberto.id"
              [comMenu]="comMenu()?.(agente) ?? false"
              (abriu)="abriu.emit(aberto.id)"
              (menu)="menu.emit({ agente, lugar: $event })"
            />
          } @else {
            <app-carteirinha [agente]="agente.resumo" [jogador]="agente.membro.nome" />
          }
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
    }

    .esquadrao {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
      gap: var(--gap-grid);
      margin: 0;
      padding: 2px;
      list-style: none;
    }
  `,
})
export class Esquadrao {
  readonly agentes = input.required<readonly AgenteDaCampanha[]>();
  /** De onde sai a última rolagem de cada um. Sem elas, o cartão não a mostra. */
  readonly rolagens = input<readonly RolagemResumoDto[]>([]);
  readonly abrivel = input(false);
  readonly fichaAberta = input<number | null>(null);
  readonly comMenu = input<((agente: AgenteDaCampanha) => boolean) | null>(null);
  readonly abriu = output<number>();
  readonly menu = output<MenuDoAgente>();

  protected readonly agora = signal(Date.now());
  protected readonly ultimas = computed(() => {
    const ultimas = new Map<number, RolagemResumoDto>();
    for (const rolagem of this.rolagens()) {
      if (rolagem.fichaId === null || ultimas.has(rolagem.fichaId)) continue;
      if (this.agora() - Date.parse(rolagem.createdDate) < UM_DIA) {
        ultimas.set(rolagem.fichaId, rolagem);
      }
    }
    return ultimas;
  });

  constructor() {
    interval(MEIO_MINUTO).pipe(takeUntilDestroyed()).subscribe(() => this.agora.set(Date.now()));
  }
}
