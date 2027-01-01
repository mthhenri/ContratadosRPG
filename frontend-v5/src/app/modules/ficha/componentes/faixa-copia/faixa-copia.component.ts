import { formatDate } from "@angular/common";
import { Component, computed, inject, LOCALE_ID, output } from "@angular/core";
import { listarFaltasFicha } from "@contratados-rpg/shared/motores/v5/criacao";

import { MenuAcoes, type MenuAcoesItem } from "../../../../shared/ui/menu-acoes/menu-acoes.component";
import { FichaAgenteStore } from "../../ficha-agente.store";

/** Onde se resolve uma pendência: a aba e o quadro dentro dela. */
export interface DestinoFicha {
  readonly aba: "HABILIDADES" | "QUEM";
  readonly alvo: string;
}

const DESTINOS: Readonly<Record<string, DestinoFicha>> = {
  HABILIDADES: { aba: "QUEM", alvo: "app-niveis-habilidades" },
  PECULIARIDADE: { aba: "HABILIDADES", alvo: ".habilidades__peculiaridade" },
  PERSONALIDADE: { aba: "HABILIDADES", alvo: "app-personalidade" },
  ORIGEM: { aba: "QUEM", alvo: "app-origem" },
};

/**
 * Numa ficha trazida da 4.1.4: um ícone ao lado do "Salvo". O menu dele diz que ela é um teste, abre
 * a ficha de origem e, quando falta algo, leva até lá.
 */
@Component({
  selector: "app-faixa-copia",
  imports: [MenuAcoes],
  template: `
    <app-menu-acoes
      icone="alerta"
      [class.faixa--pendente]="aviso().pendente"
      [rotulo]="aviso().texto"
      [itens]="aviso().itens"
      (escolheu)="ir($event)"
    />
  `,
  styles: `
    :host {
      flex: none;
    }

    :host ::ng-deep .faixa--pendente button {
      color: var(--warning);
    }
  `,
})
export class FaixaCopia {
  private readonly store = inject(FichaAgenteStore);
  private readonly localidade = inject(LOCALE_ID);

  readonly pediuParte = output<DestinoFicha>();
  readonly pediuOriginal = output<void>();

  protected readonly aviso = computed(() => {
    const data = this.store.aberta()?.copiaDe?.data;
    const quando = data ? `, feita em ${formatDate(data, "dd/MM/yyyy", this.localidade)}` : "";
    const sobre: MenuAcoesItem = this.store.podeEditar()
      ? { id: "ORIGINAL", rotulo: "Ver a ficha da 4.1.4", descricao: `Cópia de teste${quando}` }
      // Quem só vê não abre a ficha de origem: a linha só informa.
      : { id: "SOBRE", rotulo: "Cópia de teste", descricao: `Da ficha da 4.1.4${quando}` };
    const faltas = this.listarFaltas();
    if (!faltas) return { texto: "Cópia de teste.", itens: [sobre], pendente: false };
    return {
      texto: `Cópia de teste. ${faltas.texto}`,
      itens: [sobre, ...faltas.itens],
      pendente: true,
    };
  });

  protected ir(qual: string): void {
    if (qual === "ORIGINAL") this.pediuOriginal.emit();
    else if (DESTINOS[qual]) this.pediuParte.emit(DESTINOS[qual]);
  }

  /** O que falta escolher, para quem pode escolher. */
  private listarFaltas(): { readonly texto: string; readonly itens: MenuAcoesItem[] } | null {
    const ficha = this.store.ficha();
    if (!ficha || !this.store.podeEditar()) return null;
    const { habilidades, origem, peculiaridade, personalidade } = listarFaltasFicha(ficha);
    const nomes = [
      habilidades > 0 && `${habilidades} ${habilidades === 1 ? "habilidade" : "habilidades"}`,
      peculiaridade && "a Peculiaridade",
      personalidade && "a Personalidade",
      origem && "a Origem",
    ].filter((nome): nome is string => Boolean(nome));
    if (nomes.length === 0) return null;
    const varias = nomes.length > 1 || habilidades > 1;
    const lista = [nomes.slice(0, -1).join(", "), nomes.at(-1)].filter(Boolean).join(" e ");
    const itens: MenuAcoesItem[] = [];
    if (habilidades > 0) {
      itens.push({ id: "HABILIDADES", rotulo: "Habilidades", descricao: `Faltam ${habilidades}` });
    }
    if (peculiaridade) itens.push({ id: "PECULIARIDADE", rotulo: "Peculiaridade" });
    if (personalidade) itens.push({ id: "PERSONALIDADE", rotulo: "Personalidade" });
    if (origem) itens.push({ id: "ORIGEM", rotulo: "Origem" });
    return { texto: `${varias ? "Faltam" : "Falta"} ${lista}.`, itens };
  }
}
