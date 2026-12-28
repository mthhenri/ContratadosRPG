import { Component, input, output, signal } from "@angular/core";

import { ValorEditavel } from "../../../../shared/ui/valor-editavel/valor-editavel.component";
import { formatarNumero } from "../../formatar-numero";

/**
 * Um número que a pessoa digita no próprio lugar: toca, escreve o total e Enter salva. Quem o usa
 * recebe o novo total e decide o que gravar. Herda a letra de quem o usa.
 */
@Component({
  selector: "app-numero-digitado",
  imports: [ValorEditavel],
  template: `
    @if (podeEditar()) {
      <app-valor-editavel
        variante="herdado"
        [valor]="formatarNumero(valor())"
        [editando]="editando()"
        [rotuloAria]="rotulo() + ', agora ' + formatarNumero(valor())"
        (editarSolicitado)="editando.set(true)"
      >
        <input
          #entrada
          class="numero-digitado"
          type="number"
          [attr.inputmode]="min() < 0 ? 'text' : 'numeric'"
          [min]="min()"
          [max]="max()"
          [value]="valor()"
          [attr.aria-label]="rotulo()"
          (focus)="iniciar(entrada)"
          (keydown.enter)="confirmar(entrada.value)"
          (keydown.escape)="editando.set(false)"
          (blur)="confirmar(entrada.value)"
        />
      </app-valor-editavel>
    } @else {
      <span>{{ formatarNumero(valor()) }}</span>
    }
  `,
  styleUrl: "./numero-digitado.component.scss",
})
export class NumeroDigitado {
  readonly valor = input.required<number>();
  readonly rotulo = input.required<string>();
  readonly podeEditar = input.required<boolean>();
  readonly min = input(0);
  readonly max = input(9999);
  readonly mudou = output<number>();

  protected readonly editando = signal(false);
  protected readonly formatarNumero = formatarNumero;

  /** O campo é o mesmo a cada abertura: sem isto, voltaria com o que se digitou e não valeu. */
  protected iniciar(entrada: HTMLInputElement): void {
    entrada.value = String(this.valor());
    entrada.select();
  }

  /** Enter e a saída do campo chegam aqui; a segunda vez não faz nada. */
  protected confirmar(texto: string): void {
    if (!this.editando()) return;
    this.editando.set(false);
    const digitado = Math.trunc(Number(texto));
    if (texto.trim() === "" || !Number.isFinite(digitado)) return;
    const novo = Math.min(this.max(), Math.max(this.min(), digitado));
    if (novo !== this.valor()) this.mudou.emit(novo);
  }
}
