import { Component, computed, inject, input, output } from "@angular/core";
import { UsoFragmentoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { MERCADO_FRAGMENTO } from "@contratados-rpg/shared/motores/v5/fragmentos";
import type { AgenteFragmentoDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { formatarDinheiro } from "../../formatar-numero";
import { FragmentosAgente, nomearFragmento } from "../../fragmentos-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { ConfirmarClique } from "../../../../shared/ui/confirmar-clique/confirmar-clique.directive";

/** Tira um fragmento da ficha, vendendo ao LDA ou não. */
@Component({
  selector: "app-tirar-fragmento",
  imports: [AvisoFicha, Botao, Modal, ConfirmarClique],
  template: `
    <app-modal
      largura="min(92vw, 420px)"
      posicao="inferior"
      [titulo]="'Tirar ' + (dados()?.nome ?? '')"
      [aberto]="fragmento() !== null"
      (fechou)="fechou.emit()"
    >
      @if (dados(); as dados) {
        <div class="formulario">
          <p class="formulario__nota">
            @if (dados.venda) {
              O LDA paga {{ dados.venda }} por este Módulo, de qualquer Patente.
            } @else {
              O Módulo Zero não é comprado nem vendido.
            }
          </p>
          @if (dados.forjado) {
            <app-aviso-ficha>
              Ele é o próprio item: o item e as modificações dele saem junto.
            </app-aviso-ficha>
          }
          <div class="formulario__acoes">
            <button
              app-botao
              variante="secundario"
              estilo="contorno"
              tamanho="medio"
              type="button"
              appConfirmarClique
              #certeza="confirmarClique"
              (confirmado)="tirar(dados.fragmento, false)"
            >
              {{ certeza.armado() ? "Tem certeza?" : "Só tirar" }}
            </button>
            @if (dados.venda) {
              <button
                app-botao
                variante="primario"
                tamanho="medio"
                type="button"
                (click)="tirar(dados.fragmento, true)"
              >
                Vender por {{ dados.venda }}
              </button>
            }
          </div>
        </div>
      }
    </app-modal>
  `,
  styleUrl: "../formulario-ficha.scss",
})
export class TirarFragmento {
  private readonly fragmentos = inject(FragmentosAgente);

  /** O fragmento como está na ficha; `null` com a janela fechada. */
  readonly fragmento = input.required<AgenteFragmentoDto | null>();
  readonly fechou = output<void>();

  protected readonly dados = computed(() => {
    const fragmento = this.fragmento();
    if (!fragmento) return null;
    const mercado = MERCADO_FRAGMENTO[fragmento.modulo];
    return {
      fragmento,
      nome: nomearFragmento(fragmento),
      forjado: fragmento.uso === UsoFragmentoEnum.FORJADO,
      venda: mercado ? formatarDinheiro(mercado.venda) : "",
    };
  });

  protected tirar(fragmento: AgenteFragmentoDto, vender: boolean): void {
    this.fragmentos.tirar(fragmento, vender);
    this.fechou.emit();
  }
}
