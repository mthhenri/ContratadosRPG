import { Component, computed, inject, input, linkedSignal, output } from "@angular/core";
import { obterOrdemPatente } from "@contratados-rpg/shared/motores/v5/carreira";
import { PatenteEnum } from "@contratados-rpg/shared/motores/v5/enums";
import type { AgenteItemDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { StepInput } from "../../../../shared/ui/stepper/step-input.component";
import { formatarDinheiro } from "../../formatar-numero";
import { chamarItem, InventarioAgente } from "../../inventario-agente";
import { AvisoFicha } from "../aviso-ficha/aviso-ficha.component";
import { NumeroAvulso } from "../numero-avulso/numero-avulso.component";
import { ConfirmarClique } from "../../../../shared/ui/confirmar-clique/confirmar-clique.directive";

/** Tira um item da ficha, vendendo ou não. O que a regra não deixa vender avisa e deixa. */
@Component({
  selector: "app-vender-item",
  imports: [AvisoFicha, Botao, Modal, NumeroAvulso, StepInput, ConfirmarClique],
  templateUrl: "./vender-item.component.html",
  styleUrl: "../formulario-ficha.scss",
})
export class VenderItem {
  private readonly inventario = inject(InventarioAgente);

  protected readonly criando = this.inventario.criando;

  /** O item como está na ficha; `null` com a janela fechada. */
  readonly item = input.required<AgenteItemDto | null>();
  readonly fechou = output<void>();

  protected readonly quantidade = linkedSignal<string | null, number>({
    source: () => this.item()?.id ?? null, computation: () => 1,
  });
  protected readonly dados = computed(() => {
    const item = this.item();
    if (!item) return null;
    const quantidade = Math.min(this.quantidade(), item.quantidade);
    const avisos = this.criando ? "" : [
      item.quebrado && "A Fundação não compra um item Quebrado.",
      item.inicial
        && obterOrdemPatente(this.inventario.patente()) < obterOrdemPatente(PatenteEnum.OPERADOR)
        && "O equipamento inicial só pode ser vendido a partir de Operador.",
    ].filter(Boolean).join(" ");
    return {
      item, quantidade, avisos,
      nome: chamarItem(item),
      preco: this.inventario.calcularPreco(item),
      parte: item.irregular ? "um quarto" : "a metade",
      venda: formatarDinheiro(this.inventario.calcularVenda(item) * quantidade),
    };
  });

  protected vender(item: AgenteItemDto, quantidade: number): void {
    this.inventario.vender(item, quantidade);
    this.fechou.emit();
  }

  protected tirar(item: AgenteItemDto, quantidade: number): void {
    this.inventario.tirar(item, quantidade);
    this.fechou.emit();
  }
}
