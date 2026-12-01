import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';

import { validarCalendarioData } from '@contratados-rpg/shared/validators';

import { AutoFocus } from '../../../../shared/auto-focus/auto-focus.directive';
import { Botao } from '../../../../shared/ui/botao/botao.component';
import { Campo } from '../../../../shared/ui/campo/campo.component';
import { Modal } from '../../../../shared/ui/modal/modal.component';
import { CalendarioService } from '../../calendario.service';

/**
 * "Mudar hoje": o mestre escolhe que dia é hoje dentro do jogo. A data é um texto `AAAA-MM-DD` do
 * próprio campo de data (nunca passa por `Date`). Só o mestre abre este diálogo; o backend recusa
 * os demais.
 */
@Component({
  selector: 'app-calendario-hoje-dialog',
  imports: [ReactiveFormsModule, AutoFocus, Botao, Campo, Modal],
  template: `
    <app-modal [aberto]="true" titulo="Mudar hoje no jogo" largura="400px" (fechou)="fechou.emit()">
      <form class="hoje-dialog" [formGroup]="formulario" (ngSubmit)="confirmar()">
        <app-campo
          rotulo="Dia de hoje no jogo"
          tamanho="amplo"
          dica="Os dias depois dele ficam esmaecidos, mas aceitam registros planejados."
          [erro]="erro()"
        >
          <input appAutoFocus class="campo__controle" type="date" formControlName="hojeData" required />
        </app-campo>
        <div class="hoje-dialog__acoes">
          <button app-botao variante="secundario" tamanho="medio" type="button" (click)="fechou.emit()">
            Cancelar
          </button>
          <button app-botao variante="primario" tamanho="medio" type="submit" [carregando]="enviando()">
            Definir
          </button>
        </div>
      </form>
    </app-modal>
  `,
  styles: `
    .hoje-dialog {
      display: flex;
      flex-direction: column;
      gap: var(--space-16);

      &__acoes {
        display: flex;
        justify-content: flex-end;
        gap: var(--space-8);
      }
    }
  `,
})
export class CalendarioHojeDialog implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly calendarioService = inject(CalendarioService);

  readonly campanhaId = input.required<number>();
  readonly hojeAtual = input<string | null>(null);

  readonly salvou = output<void>();
  readonly fechou = output<void>();

  protected readonly enviando = signal(false);
  protected readonly erro = signal('');
  protected readonly formulario = this.formBuilder.nonNullable.group({ hojeData: [''] });

  ngOnInit(): void {
    this.formulario.patchValue({ hojeData: this.hojeAtual() ?? '' });
  }

  protected confirmar(): void {
    const { hojeData } = this.formulario.getRawValue();
    if (!validarCalendarioData(hojeData)) {
      this.erro.set('Escolha uma data válida.');
      return;
    }
    this.erro.set('');
    this.enviando.set(true);
    this.calendarioService.alterarHoje(this.campanhaId(), hojeData).subscribe({
      next: () => {
        this.enviando.set(false);
        this.salvou.emit();
      },
      error: (erro: unknown) => {
        this.enviando.set(false);
        this.erro.set(
          erro instanceof HttpErrorResponse && typeof erro.error?.mensagem === 'string'
            ? erro.error.mensagem
            : 'Não foi possível mudar o dia de hoje.',
        );
      },
    });
  }
}
