import { Component, computed, input, signal } from "@angular/core";
import { MomentoHabilidadeEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { NOME_MOMENTO } from "@contratados-rpg/shared/motores/v5/habilidades";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Modal } from "../../../../shared/ui/modal/modal.component";

/** O que cada tipo quer dizer, nas palavras da cópia aprovada, que resumem "Usando Habilidades". */
const EXPLICACOES: Readonly<Record<string, string>> = {
  Livre: "Você usa no seu turno, sem gastar ação, a menos que a descrição diga outra coisa.",
  [NOME_MOMENTO.PREPARACAO]:
    "Você usa antes do teste ou do ataque, sem saber o que vai cair nos dados.",
  [NOME_MOMENTO.INTENSIFICACAO]:
    "Você já viu o resultado do teste, mas ainda não rolou o efeito, que é o dano ou a cura.",
  [NOME_MOMENTO.REFINAMENTO]:
    "Você usa no fim, depois de rolar o efeito, para mexer nos dados que caíram.",
  [NOME_MOMENTO.REACAO]:
    "Você usa fora do seu turno, em resposta ao que acontece com você ou com o grupo.",
  [NOME_MOMENTO.PASSIVA]:
    "Vale sempre, sem gastar Energia. Se a descrição disser, também pode ser usada como ação.",
};

/** O tipo da habilidade por extenso; tocar explica. */
@Component({
  selector: "app-tipo-habilidade",
  imports: [Botao, Modal],
  template: `
    <button
      app-botao
      variante="secundario"
      estilo="contorno"
      tamanho="pequeno"
      type="button"
      [attr.aria-label]="'O que é ' + nome()"
      (click)="aberto.set(true)"
    >
      {{ nome() }}
    </button>
    <app-modal
      largura="min(92vw, 420px)"
      posicao="inferior"
      [titulo]="nome()"
      [aberto]="aberto()"
      (fechou)="aberto.set(false)"
    >
      @if (aberto()) {
        <p class="tipo__texto">{{ explicacao() }}</p>
      }
    </app-modal>
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
    }

    .tipo__texto {
      margin: 0;
      font: 15px/1.45 var(--font-sans);
      color: var(--text);
    }

    @media (max-width: 560px) {
      button[app-botao] {
        min-height: 44px;
      }
    }
  `,
})
export class TipoHabilidade {
  readonly momento = input.required<MomentoHabilidadeEnum | null>();
  protected readonly aberto = signal(false);
  protected readonly nome = computed(() => {
    const momento = this.momento();
    return momento ? NOME_MOMENTO[momento] : "Livre";
  });
  protected readonly explicacao = computed(() => EXPLICACOES[this.nome()]);
}
