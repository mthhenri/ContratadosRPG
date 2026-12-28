import {
  afterRenderEffect, Component, computed, type ElementRef, inject, viewChild,
} from "@angular/core";
import { FichaLeituraParteEnum } from "@contratados-rpg/shared/enums";

import { AbaPainel } from "../../../../shared/ui/abas/aba-painel.directive";
import { Aba } from "../../../../shared/ui/abas/aba.component";
import { Abas } from "../../../../shared/ui/abas/abas.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { Esqueleto } from "../../../../shared/ui/esqueleto/esqueleto.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { OriginalAgente } from "../../original-agente";
import { ItemLista } from "../item-lista/item-lista.component";

const PARTES = [
  { valor: FichaLeituraParteEnum.AGENTE, rotulo: "Agente" },
  { valor: FichaLeituraParteEnum.HABILIDADES, rotulo: "Habilidades" },
  { valor: FichaLeituraParteEnum.INVENTARIO, rotulo: "Itens" },
  { valor: FichaLeituraParteEnum.HISTORIA, rotulo: "História" },
] as const;

/** A ficha da 4.1.4 de onde a cópia veio, só para ler. Quem a mostra dá a altura. */
@Component({
  selector: "app-ficha-original",
  imports: [Aba, AbaPainel, Abas, Botao, Cartao, Esqueleto, EstadoVazio, ItemLista],
  templateUrl: "./ficha-original.component.html",
  styleUrl: "./ficha-original.component.scss",
})
export class FichaOriginal {
  protected readonly original = inject(OriginalAgente);
  private readonly corpo = viewChild<ElementRef<HTMLElement>>("corpo");

  protected readonly partes = PARTES;
  protected readonly secoes = computed(() => this.original.leitura()?.partes
    .find(({ parte }) => parte === this.original.parte())?.secoes ?? []);

  constructor() {
    void this.original.carregar();
    afterRenderEffect(() => {
      const corpo = this.corpo()?.nativeElement;
      if (corpo) corpo.scrollTop = this.original.rolagens.get(this.original.parte()) ?? 0;
    });
  }

  protected guardarRolagem(): void {
    const corpo = this.corpo()?.nativeElement;
    if (corpo) this.original.rolagens.set(this.original.parte(), corpo.scrollTop);
  }

  protected abrirParte(valor: string): void {
    this.original.parte.set(valor as FichaLeituraParteEnum);
  }

  protected tentarDeNovo(): void {
    void this.original.carregar();
  }
}
