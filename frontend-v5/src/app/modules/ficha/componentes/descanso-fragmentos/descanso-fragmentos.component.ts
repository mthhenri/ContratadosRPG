import { Component, computed, effect, inject, input, output, signal } from "@angular/core";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { FragmentosAgente } from "../../fragmentos-agente";
import { chamarItem } from "../../inventario-agente";
import { Escolha } from "../escolha/escolha.component";

const LONGO = "LONGO";

/** O que um descanso muda nos fragmentos, com os pares Forjados que voltam a ser um item. */
@Component({
  selector: "app-descanso-fragmentos",
  imports: [Botao, Escolha, Modal],
  template: `
    <app-modal
      largura="min(92vw, 460px)"
      posicao="inferior"
      titulo="Descanso"
      [aberto]="aberto()"
      (fechou)="fechou.emit()"
    >
      @if (aberto()) {
        <div class="formulario">
          <app-escolha
            rotulo="Tipo de descanso"
            [opcoes]="TIPOS"
            [valor]="tipo()"
            (escolheu)="tipo.set($event)"
          />
          <p class="formulario__nota">
            Termina a cena e refaz o Forjado Quebrado.
            @if (longo()) {
              Os fragmentos Despertos adormecem, e todos voltam a aceitar a Fome.
            }
            A Vida e a Energia ainda são mudadas à mão.
          </p>
          @if (longo() && pares().length > 0) {
            <div class="formulario__grupo">
              <span class="formulario__rotulo">Pares que voltam a ser um item</span>
              <div class="convite">
                @for (par of pares(); track par.id) {
                  <button
                    app-botao
                    tamanho="pequeno"
                    type="button"
                    [variante]="par.escolhido ? 'primario' : 'secundario'"
                    [estilo]="par.escolhido ? undefined : 'contorno'"
                    [attr.aria-pressed]="par.escolhido"
                    (click)="alternar(par.id)"
                  >
                    {{ par.nome }}
                  </button>
                }
              </div>
            </div>
          }
          <button
            app-botao
            variante="primario"
            tamanho="medio"
            type="button"
            class="formulario__salvar"
            (click)="descansar()"
          >
            Descansar
          </button>
        </div>
      }
    </app-modal>
  `,
  styleUrl: "../formulario-ficha.scss",
})
export class DescansoFragmentos {
  private readonly fragmentos = inject(FragmentosAgente);

  readonly aberto = input.required<boolean>();
  readonly fechou = output<void>();

  protected readonly TIPOS = [
    { valor: LONGO, rotulo: "Longo" }, { valor: "CURTO", rotulo: "Curto" },
  ];
  protected readonly tipo = signal(LONGO);
  protected readonly longo = computed(() => this.tipo() === LONGO);
  private readonly separar = signal<ReadonlySet<string>>(new Set());
  protected readonly pares = computed(() => this.fragmentos.pares().map((item) =>
    ({ id: item.id, nome: chamarItem(item), escolhido: this.separar().has(item.id) })));

  constructor() {
    effect(() => {
      if (!this.aberto()) return;
      this.tipo.set(LONGO);
      this.separar.set(new Set());
    });
  }

  protected alternar(id: string): void {
    this.separar.update((atual) => {
      const novos = new Set(atual);
      if (!novos.delete(id)) novos.add(id);
      return novos;
    });
  }

  protected descansar(): void {
    this.fragmentos.descansar(this.longo(), [...this.separar()]);
    this.fechou.emit();
  }
}
