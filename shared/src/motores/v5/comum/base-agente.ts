import type { Atributos } from "../atributos/calculador-atributos";
import type { AtributoEnum, NumeroAgenteEnum } from "../enums";
import { montarConta } from "./conta";
import type {
    ContaDto as Conta, ModificadoresDto as Modificadores, ParcelaDto as Parcela,
} from "./conta.dtos";

// O que os motores consultam do agente: Nível, atributos, bônus e ajustes feitos na mão.
export class BaseAgente {
    constructor(
        readonly nivel: number,

        // Atributos já com as lesões Mortais.
        readonly atributos: Atributos,

        // Bônus com dono e ajustes feitos na mão.
        readonly modificadores: Modificadores = {},
    ) {}

    /**
     * Monta a conta de um número: as parcelas da regra, os bônus e, por cima, o ajuste na mão. O
     * atributo só entra nos números que existem uma vez para cada um, como a DT.
     */
    montarConta(
        numero: NumeroAgenteEnum, parcelas: readonly Parcela[], atributo?: AtributoEnum,
    ): Conta {
        return montarConta({
            alvo: { numero, atributo },
            base: parcelas,
            bonus: this.modificadores.bonus,
            ajustes: this.modificadores.ajustes,
        });
    }
}
