import { NgTemplateOutlet } from "@angular/common";
import { Component, effect, inject, input, signal, untracked } from "@angular/core";

import { Icone } from "../../../../shared/icone/icone.component";
import { Tooltip } from "../../../../shared/tooltip/tooltip.directive";
import { Aba } from "../../../../shared/ui/abas/aba.component";
import { Abas } from "../../../../shared/ui/abas/abas.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { BotaoIcone } from "../../../../shared/ui/botao-icone/botao-icone.component";
import { Gaveta } from "../../../../shared/ui/gaveta/gaveta.component";
import { LayoutInvestigacao } from "../../layout-investigacao";

type Painel = "PALCO" | "QUADRO" | "DOCUMENTOS" | "MESA";

const PAINEIS: readonly { readonly valor: Painel; readonly rotulo: string }[] = [
  { valor: "PALCO", rotulo: "Palco" }, { valor: "QUADRO", rotulo: "Quadro" },
  { valor: "DOCUMENTOS", rotulo: "Documentos" }, { valor: "MESA", rotulo: "Mesa" },
];

/**
 * Os lugares da Investigação: documentos à esquerda, o quadro no meio com o palco no canto, agentes
 * e rolagens à direita. Em largura menor as laterais viram gavetas; no celular, abas. O que se
 * recolhe continua montado.
 */
@Component({
  selector: "app-casca-investigacao",
  imports: [Aba, Abas, Botao, BotaoIcone, Gaveta, Icone, NgTemplateOutlet, Tooltip],
  templateUrl: "./casca-investigacao.component.html",
  styleUrl: "./casca-investigacao.component.scss",
})
export class CascaInvestigacao {
  protected readonly layout = inject(LayoutInvestigacao);

  /** O documento no palco. Um novo reabre o palco: ninguém perde o que foi apresentado. */
  readonly palcoId = input.required<number | null>();
  readonly rotuloDocumentos = input.required<string>();
  protected readonly rotuloMesa = "Agentes e rolagens";

  protected readonly paineis = PAINEIS;
  protected readonly painel = signal<Painel>("QUADRO");
  protected readonly gavetaDocumentos = signal(false);
  protected readonly gavetaMesa = signal(false);
  /** No celular, o aviso do palco sobre as outras abas, fechado até o próximo. */
  protected readonly avisoFechado = signal(false);

  constructor() {
    effect(() => {
      const id = this.palcoId();
      untracked(() => {
        this.avisoFechado.set(false);
        if (id === null) return;
        if (this.layout.palcoMinimizado()) this.layout.abrir("palco");
        if (this.layout.modo() === "CELULAR") this.painel.set("PALCO");
      });
    });
  }

  protected ir(painel: string): void {
    this.painel.set(painel as Painel);
  }

  /** Traz o quadro à frente do que o cobre. */
  mostrarQuadro(): void {
    this.painel.set("QUADRO");
    this.gavetaDocumentos.set(false);
  }
}
