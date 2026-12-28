import { Component, computed, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/** Cor devolvida quando o formulário ainda não tem valor (o controle nativo exige um `#rrggbb`). */
const COR_NEUTRA = '#000000';
const FORMATO_COR = /^#[0-9a-f]{6}$/;

/**
 * Seletor de cor livre (spec `calendario-campanha-mundo`): embrulha o `<input type="color">` nativo
 * numa amostra no padrão do `app-campo` — rótulo mono, foco visível, alvo de toque de 44px e o valor
 * `#rrggbb` ao lado. O valor é sempre minúsculo, no formato `#rrggbb`, que é o que o controle nativo
 * já devolve e o que o backend do calendário valida (`^#[0-9a-f]{6}$`).
 *
 * Integra formulários reativos (`ControlValueAccessor`). Valor fora do formato escrito pelo
 * formulário é descartado (o controle mostra a cor neutra), nunca repassado ao `<input>`.
 * Os usos antigos de `<input type="color">` (cor da ficha, do combatente, do avatar da criatura) **não**
 * migram para cá: é decisão separada do autor.
 */
@Component({
  selector: 'app-seletor-cor',
  templateUrl: './seletor-cor.component.html',
  styleUrl: './seletor-cor.component.scss',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SeletorCor), multi: true },
  ],
})
export class SeletorCor implements ControlValueAccessor {
  /** Rótulo visível (mono, caixa alta), no mesmo degrau de `app-campo`. */
  readonly rotulo = input.required<string>();

  /** Auxílio permanente abaixo do controle. Vazio esconde o elemento. */
  readonly dica = input('');

  readonly desabilitado = input(false);

  protected readonly cor = signal<string | null>(null);
  protected readonly desabilitadoPeloFormulario = signal(false);
  protected readonly indisponivel = computed(
    () => this.desabilitado() || this.desabilitadoPeloFormulario(),
  );
  protected readonly corExibida = computed(() => this.cor() ?? COR_NEUTRA);

  private alterarValor: (valor: string | null) => void = () => {};
  private marcarTocado: () => void = () => {};

  writeValue(valor: string | null): void {
    const minusculo = typeof valor === 'string' ? valor.toLowerCase() : null;
    this.cor.set(minusculo !== null && FORMATO_COR.test(minusculo) ? minusculo : null);
  }

  registerOnChange(alterar: (valor: string | null) => void): void {
    this.alterarValor = alterar;
  }

  registerOnTouched(tocar: () => void): void {
    this.marcarTocado = tocar;
  }

  setDisabledState(desabilitado: boolean): void {
    this.desabilitadoPeloFormulario.set(desabilitado);
  }

  protected aoEscolher(evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value.toLowerCase();
    if (!FORMATO_COR.test(valor)) {
      return;
    }
    this.cor.set(valor);
    this.alterarValor(valor);
  }

  protected aoSair(): void {
    this.marcarTocado();
  }
}
