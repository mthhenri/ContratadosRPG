import { Component, computed, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { lerCalendarioData } from '@contratados-rpg/shared/validators';

import { Campo } from '../campo/campo.component';

/** `AAAA-MM-DD` → `dd/mm/aaaa`; texto que não é uma data vira vazio. */
export function isoParaExibicao(iso: string | null | undefined): string {
  const partes = typeof iso === 'string' ? lerCalendarioData(iso) : null;
  if (!partes) {
    return '';
  }
  const dois = (valor: number): string => String(valor).padStart(2, '0');
  return `${dois(partes.dia)}/${dois(partes.mes)}/${String(partes.ano).padStart(4, '0')}`;
}

/** Só dígitos, no máximo 8, com as barras nos lugares: `1203` → `12/03`, `12032026` → `12/03/2026`. */
export function mascararData(texto: string): string {
  const digitos = texto.replace(/\D/g, '').slice(0, 8);
  const partes = [digitos.slice(0, 2), digitos.slice(2, 4), digitos.slice(4, 8)].filter((p) => p !== '');
  return partes.join('/');
}

/** `dd/mm/aaaa` completo e existente → `AAAA-MM-DD`; qualquer outra coisa → `null`. */
export function exibicaoParaIso(texto: string): string | null {
  const encontrado = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto);
  if (!encontrado) {
    return null;
  }
  const iso = `${encontrado[3]}-${encontrado[2]}-${encontrado[1]}`;
  return lerCalendarioData(iso) ? iso : null;
}

/**
 * Campo de data no formato brasileiro `dd/mm/aaaa`, igual em qualquer aparelho (o `<input type="date">`
 * segue o idioma do navegador). Digita-se só números; as barras entram sozinhas. Usa o `app-campo`
 * (rótulo, dica, erro, foco). O valor do formulário é a data de calendário pura `AAAA-MM-DD`, ou `''`
 * enquanto a digitação está incompleta ou inválida — o mesmo que o `<input type="date">` devolvia.
 */
@Component({
  selector: 'app-campo-data',
  imports: [Campo],
  templateUrl: './campo-data.component.html',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CampoData), multi: true }],
})
export class CampoData implements ControlValueAccessor {
  readonly rotulo = input.required<string>();
  readonly dica = input('');
  /** Erro vindo do formulário (por exemplo, intervalo inválido); some o erro local de formato. */
  readonly erro = input('');
  readonly obrigatorio = input(false);
  readonly desabilitado = input(false);

  protected readonly texto = signal('');
  protected readonly desabilitadoPeloFormulario = signal(false);
  protected readonly indisponivel = computed(
    () => this.desabilitado() || this.desabilitadoPeloFormulario(),
  );
  /** Completo (10 caracteres) mas que não é uma data existente. */
  protected readonly erroDeFormato = computed(() =>
    this.texto().length === 10 && exibicaoParaIso(this.texto()) === null ? 'Data inválida.' : '',
  );
  protected readonly erroExibido = computed(() => this.erro() || this.erroDeFormato());

  private alterarValor: (valor: string) => void = () => {};
  private marcarTocado: () => void = () => {};

  writeValue(valor: string | null): void {
    this.texto.set(isoParaExibicao(valor));
  }

  registerOnChange(alterar: (valor: string) => void): void {
    this.alterarValor = alterar;
  }

  registerOnTouched(tocar: () => void): void {
    this.marcarTocado = tocar;
  }

  setDisabledState(desabilitado: boolean): void {
    this.desabilitadoPeloFormulario.set(desabilitado);
  }

  protected aoDigitar(evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    const texto = mascararData(entrada.value);
    // Reescreve o campo com a máscara (inclusive quando nada muda, para descartar letras digitadas).
    entrada.value = texto;
    this.texto.set(texto);
    this.alterarValor(exibicaoParaIso(texto) ?? '');
  }

  protected aoSair(): void {
    this.marcarTocado();
  }
}
