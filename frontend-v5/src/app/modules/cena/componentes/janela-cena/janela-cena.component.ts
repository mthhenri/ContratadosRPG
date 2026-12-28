import { Component, inject, input, output, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import type { CenaCriadaDto } from "@contratados-rpg/shared/dtos/cena";
import type { CenaTipoEnum } from "@contratados-rpg/shared/enums";
import { finalize } from "rxjs";

import { AutoFocus } from "../../../../shared/auto-focus/auto-focus.directive";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Campo } from "../../../../shared/ui/campo/campo.component";
import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import { Modal } from "../../../../shared/ui/modal/modal.component";
import { Seletor } from "../../../../shared/ui/seletor/seletor.component";
import { CenaService } from "../../cena.service";
import { acharIconeCena, rotularTipoCena, TIPOS_DE_CENA } from "../../rotulos-cena";

/** Cria uma cena: planejada, só para o Mestre, ou já aberta para a mesa. */
@Component({
  selector: "app-janela-cena",
  imports: [AutoFocus, Botao, Campo, Modal, ReactiveFormsModule, Seletor],
  templateUrl: "./janela-cena.component.html",
  styleUrl: "../formulario-cena.scss",
})
export class JanelaCena {
  private readonly servico = inject(CenaService);
  private readonly confirmacao = inject(ConfirmacaoService);

  readonly campanhaId = input.required<number>();
  /** O nome da cena em andamento, que abrir outra encerra. */
  readonly emAndamento = input<string | null>(null);
  readonly criou = output<CenaCriadaDto>();
  readonly fechou = output<void>();

  protected readonly tipos = TIPOS_DE_CENA.map((tipo) =>
    ({ valor: tipo, rotulo: rotularTipoCena(tipo), icone: acharIconeCena(tipo) }));
  protected readonly enviando = signal(false);
  private readonly formBuilder = inject(FormBuilder);
  protected readonly formulario = this.formBuilder.group({
    nome: this.formBuilder.nonNullable.control("", [
      Validators.required, Validators.pattern(/\S/), Validators.maxLength(120),
    ]),
    tipo: this.formBuilder.control<CenaTipoEnum | null>(null, Validators.required),
  });

  protected async criar(ativarImediatamente: boolean): Promise<void> {
    const { nome, tipo } = this.formulario.getRawValue();
    if (this.formulario.invalid || tipo === null || this.enviando()) return;
    const emAndamento = this.emAndamento();
    if (ativarImediatamente && emAndamento !== null && !await this.confirmacao.confirmar({
      titulo: "Abrir nova cena",
      mensagem: `Abrir esta cena agora encerra a que está em andamento, ${emAndamento}.`,
      entidade: emAndamento,
      severidade: "padrao",
      rotuloConfirmar: "Abrir agora",
    })) return;
    this.enviando.set(true);
    this.servico.criar(this.campanhaId(), { nome: nome.trim(), tipo, ativarImediatamente }).pipe(
      finalize(() => this.enviando.set(false)),
    ).subscribe({
      next: (cena) => this.criou.emit(cena),
      // O aviso geral já diz o que houve; a janela fica aberta com o que foi escrito.
      error: () => undefined,
    });
  }
}
