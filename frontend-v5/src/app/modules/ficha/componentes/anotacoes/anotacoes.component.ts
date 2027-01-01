import { Component, computed, DestroyRef, inject, signal } from "@angular/core";

import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import {
  EditorMarkdown,
} from "../../../../shared/ui/editor-markdown/editor-markdown.component";
import { FichaAgenteStore } from "../../ficha-agente.store";

/** Quanto se espera depois da última tecla para gravar. */
const ESPERA_MS = 500;

/**
 * As anotações do agente: sempre abertas para escrever, sem botão de salvar. Grava quando a pessoa
 * para de digitar, quando sai do campo e quando troca de aba.
 */
@Component({
  selector: "app-anotacoes",
  imports: [Cartao, EditorMarkdown],
  templateUrl: "./anotacoes.component.html",
  styleUrl: "./anotacoes.component.scss",
})
export class Anotacoes {
  private readonly store = inject(FichaAgenteStore);
  private espera: ReturnType<typeof setTimeout> | null = null;

  /** O que foi digitado e ainda não foi gravado. */
  private readonly rascunho = signal<string | null>(null);

  protected readonly podeEditar = this.store.podeEditar;
  /** O rascunho vence o que está na ficha: o que chega de fora não apaga o que se digita. */
  protected readonly texto = computed(
    () => this.rascunho() ?? this.store.ficha()?.textos.anotacoes ?? "",
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => this.gravar());
  }

  protected escrever(valor: string): void {
    this.rascunho.set(valor);
    this.parar();
    this.espera = setTimeout(() => this.gravar(), ESPERA_MS);
  }

  protected gravar(): void {
    this.parar();
    const valor = this.rascunho();
    if (valor === null) return;
    if (valor !== (this.store.ficha()?.textos.anotacoes ?? "")) {
      this.store.mudar({ tipo: "DEFINIR", parte: "textos.anotacoes", valor });
    }
    this.rascunho.set(null);
  }

  private parar(): void {
    if (this.espera !== null) clearTimeout(this.espera);
    this.espera = null;
  }
}
