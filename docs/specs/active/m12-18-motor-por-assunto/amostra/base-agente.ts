import type { AtributosDto as Atributos } from "../atributos";
import {
    montarConta, type ContaDto as Conta, type ModificadoresDto as Modificadores,
    type ParcelaDto as Parcela,
} from "../comum";
import type { NumeroAgenteEnum } from "../enums";

// O que os motores consultam do agente: Nível, atributos, bônus e ajustes feitos na mão.
export class BaseAgente {
    constructor(
        readonly nivel: number,
        readonly atributos: Atributos,
        private readonly modificadores: Modificadores = {},
    ) {}

    /** Monta a conta de um número: as parcelas da regra, os bônus e, por cima, o ajuste na mão. */
    montarConta(numero: NumeroAgenteEnum, parcelas: readonly Parcela[]): Conta {
        return montarConta({
            alvo: { numero },
            base: parcelas,
            ...this.modificadores,
        });
    }
}
