import { NgTemplateOutlet } from "@angular/common";
import { booleanAttribute, Component, inject, input, signal } from "@angular/core";

import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { ConfirmarClique } from "../../../../shared/ui/confirmar-clique/confirmar-clique.directive";

const TIPOS = ["image/jpeg", "image/png", "image/webp"];
const TAMANHO_MAXIMO = 2 * 1024 * 1024;

/** Põe, troca e tira a imagem do agente. */
@Component({
  selector: "app-campo-imagem",
  imports: [Botao, Icone, NgTemplateOutlet, ConfirmarClique],
  templateUrl: "./campo-imagem.component.html",
  styleUrl: "./campo-imagem.component.scss",
  host: {
    "[class.campo-imagem--foto]": "naFoto()",
    "[class.campo-imagem--previa]": "comPrevia()",
  },
})
export class CampoImagem {
  private readonly store = inject(FichaAgenteStore);

  /** O que acontece com a imagem escolhida. */
  readonly dica = input("");
  /** O conteúdo projetado, a foto, vira o botão que a troca. */
  readonly naFoto = input(false, { transform: booleanAttribute });
  /** O conteúdo projetado é a foto, à vista ao lado dos botões de trocar e tirar. */
  readonly comPrevia = input(false, { transform: booleanAttribute });

  protected readonly imagemUrl = this.store.imagemUrl;
  protected readonly enviando = signal(false);
  protected readonly erro = signal("");
  protected readonly tipos = TIPOS.join(",");

  protected async escolher(evento: Event): Promise<void> {
    const campo = evento.target as HTMLInputElement;
    const arquivo = campo.files?.[0];
    campo.value = "";
    if (!arquivo) return;
    if (!TIPOS.includes(arquivo.type)) {
      this.erro.set("Use uma imagem JPEG, PNG ou WEBP.");
      return;
    }
    if (arquivo.size > TAMANHO_MAXIMO) {
      this.erro.set("A imagem passa de 2 MB.");
      return;
    }
    await this.trocar(arquivo);
  }

  protected async trocar(arquivo: File | null): Promise<void> {
    this.erro.set("");
    this.enviando.set(true);
    try {
      await this.store.trocarImagem(arquivo);
    } catch {
      // O motivo já sai na notificação de erro.
      this.erro.set("A imagem não mudou.");
    } finally {
      this.enviando.set(false);
    }
  }
}
