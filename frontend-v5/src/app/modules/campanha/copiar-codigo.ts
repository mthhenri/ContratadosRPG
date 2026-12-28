import { Injectable, signal } from "@angular/core";

/** Copia um código e lembra qual foi o último, para o botão dele mostrar o "feito" por um instante. */
@Injectable()
export class CopiadorDeCodigo {
  private readonly _copiado = signal<string | null>(null);
  readonly copiado = this._copiado.asReadonly();

  async copiar(codigo: string): Promise<void> {
    await navigator.clipboard.writeText(codigo);
    this._copiado.set(codigo);
    setTimeout(() => this._copiado.update((atual) => (atual === codigo ? null : atual)), 1500);
  }
}
