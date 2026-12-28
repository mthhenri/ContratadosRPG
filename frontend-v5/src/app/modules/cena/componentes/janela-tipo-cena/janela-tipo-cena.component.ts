import { Component, computed, inject, input, output } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import type { CenaTipoEnum } from "@contratados-rpg/shared/enums";
import { cenaTemIniciativa } from "@contratados-rpg/shared/motores/v5/cena";

import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { Seletor } from "../../../../shared/ui/seletor/seletor.component";
import { acharIconeCena, rotularTipoCena, TIPOS_DE_CENA } from "../../rotulos-cena";

/** Escolhe outro tipo para a cena. Quem tem combate nela confirma antes, porque ele se perde. */
@Component({
  selector: "app-janela-tipo-cena",
  imports: [Botao, Campo, Modal, ReactiveFormsModule, Seletor],
  template: `
    <app-modal
      titulo="Trocar tipo"
      largura="min(92vw, 480px)"
      posicao="inferior"
      [aberto]="true"
      (fechou)="fechou.emit()"
    >
      <form class="formulario" [formGroup]="formulario" (ngSubmit)="trocar()">
        <p class="formulario__apoio">{{ apoio() }}</p>
        <app-campo rotulo="Tipo">
          <app-seletor
            rotulo="Tipo"
            formControlName="tipo"
            placeholder="Escolha o novo tipo"
            [opcoes]="tipos()"
            [obrigatorio]="true"
          />
        </app-campo>
        <div class="formulario__acoes">
          <button
            app-botao
            class="formulario__acao formulario__acao--cancelar"
            variante="secundario"
            tamanho="medio"
            type="button"
            (click)="fechou.emit()"
          >
            Cancelar
          </button>
          <button
            app-botao
            class="formulario__acao"
            variante="primario"
            tamanho="medio"
            type="submit"
            [disabled]="formulario.invalid"
          >
            Trocar tipo
          </button>
        </div>
      </form>
    </app-modal>
  `,
  styleUrl: "../formulario-cena.scss",
})
export class JanelaTipoCena {
  private readonly confirmacao = inject(ConfirmacaoService);
  private readonly formBuilder = inject(FormBuilder);

  readonly nome = input.required<string>();
  readonly atual = input.required<CenaTipoEnum>();
  /** Já há alguém na ordem, e trocar o tipo desfaz isso. */
  readonly comCombatentes = input(false);
  readonly escolheu = output<CenaTipoEnum>();
  readonly fechou = output<void>();

  protected readonly apoio = computed(() => (this.comCombatentes()
    ? "Trocar o tipo encerra a ordem atual e tira os inimigos. Os documentos continuam na cena."
    : "Os documentos anexados continuam na cena."));
  protected readonly tipos = computed(() => TIPOS_DE_CENA.map((tipo) => ({
    valor: tipo, icone: acharIconeCena(tipo), desabilitada: tipo === this.atual(),
    rotulo: rotularTipoCena(tipo) + (tipo === this.atual() ? " (atual)" : ""),
  })));
  protected readonly formulario = this.formBuilder.group({
    tipo: this.formBuilder.control<CenaTipoEnum | null>(null, Validators.required),
  });

  protected async trocar(): Promise<void> {
    const { tipo } = this.formulario.getRawValue();
    if (tipo === null || tipo === this.atual()) return;
    if (this.comCombatentes() && !await this.confirmacao.confirmar({
      titulo: "Trocar tipo",
      mensagem: `A ordem atual de ${this.nome()} se perde`
        + (cenaTemIniciativa(tipo) ? ", e outra começa vazia." : "."),
      entidade: this.nome(),
      rotuloConfirmar: "Trocar tipo",
    })) return;
    this.escolheu.emit(tipo);
  }
}
