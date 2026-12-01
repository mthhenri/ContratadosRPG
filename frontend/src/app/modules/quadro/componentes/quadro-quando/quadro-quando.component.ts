import { Component, effect, input, output, signal, untracked } from '@angular/core';

import type { QuadroQuandoDto } from '@contratados-rpg/shared/dtos/quadro';
import { formatarQuadroData, validarQuadroQuando } from '@contratados-rpg/shared/validators';

import { Botao } from '../../../../shared/ui/botao/botao.component';
import { Campo } from '../../../../shared/ui/campo/campo.component';
import {
  completarData,
  completarHora,
  dataParaIso,
  mascararData,
  mascararHora,
} from './quadro-quando-mascara';

/**
 * Os campos do "Quando" (`quadro-09`), do mundo do jogo e com autoformatação: a data (dia e mês, com
 * ou sem ano), a hora, ou as duas.
 * Usado no pedido que aparece ao soltar um item na linha do tempo e no inspetor.
 */
@Component({
  selector: 'app-quadro-quando',
  imports: [Botao, Campo],
  templateUrl: './quadro-quando.component.html',
  styleUrl: './quadro-quando.component.scss',
})
export class QuadroQuando {
  readonly inicial = input<QuadroQuandoDto | null>(null);
  /** De quem é o rascunho: outro item começa do zero. */
  readonly item = input<number | null>(null);
  readonly rotuloConfirmar = input('Gravar');
  /** Mostra "Cancelar". */
  readonly cancelavel = input(false);

  readonly confirmar = output<QuadroQuandoDto>();
  readonly cancelar = output<void>();

  protected readonly data = signal('');
  protected readonly hora = signal('');
  protected readonly erro = signal('');

  constructor() {
    // Só o valor muda o rascunho: um eco igual do tempo real não apaga o que se digita.
    let carregado = '';
    effect(() => {
      const quando = this.inicial();
      const chave = `${this.item()}|${quando?.data ?? ''}|${quando?.hora ?? ''}`;
      untracked(() => {
        if (chave === carregado) return;
        carregado = chave;
        this.data.set(quando?.data ? formatarQuadroData(quando.data) : '');
        this.hora.set(quando?.hora ?? '');
        this.erro.set('');
      });
    });
  }

  protected digitar(campo: 'data' | 'hora', evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    // A máscara só age com o cursor no fim: no meio do texto ela o faria saltar.
    if (entrada.selectionStart === entrada.value.length) {
      entrada.value = campo === 'data' ? mascararData(entrada.value) : mascararHora(entrada.value);
    }
    this[campo].set(entrada.value);
    this.erro.set('');
  }

  protected completar(campo: 'data' | 'hora'): void {
    const valor = this[campo]();
    this[campo].set(campo === 'data' ? completarData(valor) : completarHora(valor));
  }

  protected enviar(): void {
    this.completar('data');
    this.completar('hora');
    const data = this.data();
    // Data pela metade não vira "sem data": vai ao validador como veio, e ele recusa.
    const quando = {
      data: data ? (dataParaIso(data) ?? data) : null,
      hora: this.hora() || null,
    };
    if (!validarQuadroQuando(quando)) {
      this.erro.set('Informe o dia (06/02 ou 06/02/2026), a hora (12:00) ou os dois.');
      return;
    }
    this.confirmar.emit(quando);
  }
}
