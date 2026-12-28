import { Injectable, signal } from "@angular/core";
import type { ContaDto, ContaFormulaDto, NumeroAlvoDto } from "@contratados-rpg/shared/motores/v5/comum";

/** Uma conta que não é um número da ficha, como o dano de um ataque ou o preço de um item. */
export interface ContaAvulsa {
  readonly titulo: string;
  readonly conta: ContaDto | ContaFormulaDto;
}

/**
 * Qual conta está aberta na página da ficha. A página o provê e põe um `app-conta-aberta`; qualquer
 * parte dela pede a abertura por aqui.
 */
@Injectable()
export class ContasAbertasService {
  private readonly _aberta = signal<NumeroAlvoDto | ContaAvulsa | null>(null);
  readonly aberta = this._aberta.asReadonly();

  abrir(conta: NumeroAlvoDto | ContaAvulsa): void {
    this._aberta.set(conta);
  }

  fechar(): void {
    this._aberta.set(null);
  }
}
