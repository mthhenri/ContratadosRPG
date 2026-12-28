import { Component, computed, inject, input, signal } from "@angular/core";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import {
  EditorMarkdown,
} from "../../../../shared/ui/editor-markdown/editor-markdown.component";
import { FichaAgenteStore } from "../../ficha-agente.store";

const TITULOS = {
  aparencia: "Aparência", historia: "História", anotacoes: "Anotações",
} as const;

/** Um texto livre da ficha, em markdown: aparência, história ou anotações. */
@Component({
  selector: "app-historia",
  imports: [Botao, Cartao, EditorMarkdown],
  templateUrl: "./historia.component.html",
  styleUrls: ["../formulario-ficha.scss", "./historia.component.scss"],
})
export class Historia {
  private readonly store = inject(FichaAgenteStore);

  readonly campo = input.required<keyof typeof TITULOS>();

  protected readonly podeEditar = this.store.podeEditar;
  protected readonly titulo = computed(() => TITULOS[this.campo()]);
  protected readonly texto = computed(() => this.store.ficha()?.textos[this.campo()] ?? "");
  /** O texto sendo escrito; `null` fora da edição. */
  protected readonly rascunho = signal<string | null>(null);

  protected editar(): void {
    this.rascunho.set(this.texto());
  }

  protected salvar(valor: string): void {
    if (this.rascunho() === null) return;
    if (valor !== this.texto()) {
      this.store.mudar({ tipo: "DEFINIR", parte: `textos.${this.campo()}`, valor });
    }
    this.rascunho.set(null);
  }
}
