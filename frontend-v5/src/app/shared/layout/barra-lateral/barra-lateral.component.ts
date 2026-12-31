import { Component, ElementRef, computed, inject, input, output, signal } from "@angular/core";
import { RouterLink } from "@angular/router";

import { chaveNavegador } from "../../../core/navegador/chave-navegador";
import { Icone } from "../../icone/icone.component";
import { IndicadorTempoReal } from "../../tempo-real/indicador-tempo-real.component";
import { Tooltip } from "../../tooltip/tooltip.directive";
import { Botao } from "../../ui/botao/botao.component";
import { Cartao } from "../../ui/cartao/cartao.component";
import { ItemGaveta } from "../item-gaveta/item-gaveta.component";
import { montarGavetas, type ContextoNavegacao, type GavetaNavegacao } from "../navegacao/gavetas";

/** Abaixo desta largura a barra começa recolhida, até a pessoa escolher. */
const LARGURA_ESTREITA = "(max-width: 1239px)";
export const CHAVE_BARRA = chaveNavegador("barra");

/** A barra do computador: gavetas, aberta em 216px ou recolhida só com os ícones. */
@Component({
  selector: "app-barra-lateral",
  imports: [Botao, Cartao, Icone, IndicadorTempoReal, ItemGaveta, RouterLink, Tooltip],
  templateUrl: "./barra-lateral.component.html",
  styleUrl: "./barra-lateral.component.scss",
  host: {
    "[class.barra-lateral--recolhida]": "recolhida()",
    "(document:click)": "fecharSeFora($event)",
    "(document:keydown.escape)": "fecharPeloTeclado($event)",
  },
})
export class BarraLateral {
  readonly contexto = input.required<ContextoNavegacao>();
  readonly versaoRegras = input.required<string>();
  readonly sair = output<void>();

  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private gatilho: HTMLElement | null = null;

  protected readonly recolhida = signal(lerEscolha());
  protected readonly gavetas = computed(() => montarGavetas(this.contexto()));
  /** A gaveta que a pessoa abriu; `null` = fechou todas; `undefined` = ainda não mexeu. */
  private readonly escolhida = signal<string | null | undefined>(undefined);
  protected readonly aberta = computed(() => {
    const escolhida = this.escolhida();
    if (escolhida !== undefined) return escolhida;
    const gavetas = this.gavetas();
    return (gavetas.find((gaveta) => gaveta.id === "campanha") ?? gavetas[0]).id;
  });
  /** Recolhida, a gaveta aberta ao lado e a altura em que ela nasce. */
  protected readonly aoLado = signal<{ id: string; topo: number } | null>(null);

  protected alternarGaveta(gaveta: GavetaNavegacao): void {
    this.escolhida.set(this.aberta() === gaveta.id ? null : gaveta.id);
  }

  protected alternarAoLado(gaveta: GavetaNavegacao, evento: Event): void {
    const gatilho = evento.currentTarget as HTMLElement;
    if (this.aoLado()?.id === gaveta.id) {
      this.aoLado.set(null);
      return;
    }
    this.gatilho = gatilho;
    this.aoLado.set({ id: gaveta.id, topo: gatilho.getBoundingClientRect().top });
  }

  protected fecharAoLado(): void {
    this.aoLado.set(null);
  }

  protected definirRecolhida(recolhida: boolean): void {
    this.aoLado.set(null);
    this.recolhida.set(recolhida);
    localStorage.setItem(CHAVE_BARRA, recolhida ? "recolhida" : "aberta");
  }

  protected fecharSeFora(evento: Event): void {
    if (this.aoLado() && !this.elemento.nativeElement.contains(evento.target as Node)) {
      this.aoLado.set(null);
    }
  }

  protected fecharPeloTeclado(evento: Event): void {
    // O Escape dentro do painel de tema é dele.
    if (!this.aoLado() || (evento.target as Element).closest?.("dialog")) return;
    this.aoLado.set(null);
    this.gatilho?.focus();
  }
}

function lerEscolha(): boolean {
  const escolha = localStorage.getItem(CHAVE_BARRA);
  if (escolha) return escolha === "recolhida";
  return globalThis.matchMedia?.(LARGURA_ESTREITA).matches ?? false;
}
