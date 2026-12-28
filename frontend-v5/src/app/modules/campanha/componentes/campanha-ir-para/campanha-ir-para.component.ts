import { Component, computed, input, output } from "@angular/core";
import { RouterLink } from "@angular/router";
import { TipoCampanhaMembroPapelEnum } from "@contratados-rpg/shared/enums";

import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import {
  ColunaAcoesItem,
} from "../../../../shared/ui/coluna-acoes/coluna-acoes-item.component";

/** Onde a pessoa está agora: o item vem marcado (`aria-current="page"`). */
export type CampanhaIrParaAtual = "campanha" | "quadro" | "biblioteca" | "calendario" | null;

/** O Mestre olhando a campanha como um jogador ou como espectador. */
export interface CampanhaIrParaPrevia {
  readonly tipo: "jogador" | "espectador";
  readonly usuarioAlvoId?: number;
}

/**
 * O andar "Ir para" da coluna de ações: os lugares da campanha, na mesma ordem em toda tela. Vai
 * dentro de `<app-coluna-acoes-regiao tipo="ir-para">`; o host é `display: contents`, para os itens
 * entrarem direto na pilha do andar e na barra de baixo do celular.
 *
 * Numa prévia, a Biblioteca, o calendário e o quadro do jogador ficam indisponíveis: a API os
 * responderia com o que o Mestre vê. O quadro do espectador funciona, porque a rota dele já tira o
 * que é privado.
 */
@Component({
  selector: "app-campanha-ir-para",
  imports: [ColunaAcoesItem, RouterLink, Tooltip],
  templateUrl: "./campanha-ir-para.component.html",
  host: { style: "display: contents" },
})
export class CampanhaIrPara {
  readonly campanhaId = input.required<number>();
  /** Aceita o valor do enum ou o texto no template (`papel="MESTRE"`). */
  readonly papel = input.required<`${TipoCampanhaMembroPapelEnum}`>();
  readonly atual = input<CampanhaIrParaAtual>(null);
  /** `null` = a tela não tem o painel flutuante da Biblioteca, e o item leva à página dela. */
  readonly bibliotecaAberta = input<boolean | null>(null);
  readonly previa = input<CampanhaIrParaPrevia | null>(null);
  readonly alternarBiblioteca = output<void>();

  private readonly raiz = computed(() => {
    const espectador = this.papel() === TipoCampanhaMembroPapelEnum.ESPECTADOR
      || this.previa()?.tipo === "espectador";
    return ["/campanhas", this.campanhaId(), ...(espectador ? ["espectador"] : [])];
  });
  protected readonly rotaCampanha = computed(() => {
    const previa = this.previa();
    return previa?.tipo === "jogador"
      ? ["/campanhas", this.campanhaId(), "previa", previa.usuarioAlvoId ?? ""] : this.raiz();
  });
  protected readonly rotaQuadro = computed(() => [...this.raiz(), "quadro"]);
  protected readonly rotaBiblioteca = computed(() => [...this.raiz(), "documentos"]);
  protected readonly rotaCalendario = computed(() => [...this.raiz(), "calendario"]);
}
