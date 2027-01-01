import { Component, computed, input, linkedSignal, signal } from "@angular/core";
import type { MomentoHabilidadeEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { FASES_DO_TESTE, TIPOS_DE_HABILIDADE } from "./tipo-habilidade.dados";

/** Uma habilidade da ficha, para a lista das que são do tipo aberto. */
export interface HabilidadeDoTipo {
  readonly nome: string;
  readonly momento: MomentoHabilidadeEnum | null;
  readonly custo: string;
}

/** O tipo da habilidade por extenso. Tocar explica, e dá para passar pelos outros tipos. */
@Component({
  selector: "app-tipo-habilidade",
  imports: [Botao, Icone, Modal],
  templateUrl: "./tipo-habilidade.component.html",
  styleUrls: ["../_custo.scss", "./tipo-habilidade.component.scss"],
})
export class TipoHabilidade {
  readonly momento = input.required<MomentoHabilidadeEnum | null>();
  /** As habilidades da ficha; sem elas, a janela só explica. */
  readonly daFicha = input<readonly HabilidadeDoTipo[]>([]);
  readonly dono = input("");

  protected readonly tipos = TIPOS_DE_HABILIDADE;
  protected readonly aberto = signal(false);
  /** O tipo que a janela está mostrando: começa no desta habilidade e volta a ele ao reabrir. */
  protected readonly escolhido = linkedSignal(() => {
    this.aberto();
    return this.momento();
  });
  protected readonly tipo = computed(() => this.acharTipo(this.escolhido()));
  protected readonly nome = computed(() => this.acharTipo(this.momento()).nome);
  /** A fila do teste, só nos três momentos que fazem parte dela. */
  protected readonly fases = computed(() => {
    const escolhido = this.escolhido();
    if (escolhido === null || !FASES_DO_TESTE.includes(escolhido)) return [];
    return FASES_DO_TESTE.map((fase) => (fase === "teste" || fase === "efeito"
      ? { rolagem: fase, tipo: null } : { rolagem: "", tipo: this.acharTipo(fase) }));
  });
  protected readonly daqui = computed(() =>
    this.daFicha().filter(({ momento }) => momento === this.escolhido()));

  private acharTipo(momento: MomentoHabilidadeEnum | null) {
    return this.tipos.find((tipo) => tipo.momento === momento)!;
  }
}
