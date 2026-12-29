import { converterAtributoEmDados } from "../atributos";
import type { BonusDto as Bonus, DadoDto as Dado } from "../comum";
import { NumeroAgenteEnum } from "../enums";
import { LEGADOS } from "./legados.dados";

// O que quem morre deixa aos colegas. Livro: "O que Sobrou da Vontade".

/** Dados que quem morre rola = os de Vontade, no mínimo 1, em D12. */
export function calcularDadosLegado(vontade: number): Dado {
    return { quantidade: Math.max(1, converterAtributoEmDados(vontade)), faces: 12 };
}

/** Brasas de Esperança: cada colega recupera 2 + Nível de Energia na hora. */
export function calcularEnergiaBrasas(nivel: number): number {
    return 2 + nivel;
}

/**
 * O que um legado muda na ficha de cada colega. O que age só no ataque ou em um teste específico
 * fica em `LEGADOS`.
 */
export function listarBonusLegado(d12: number): readonly Bonus[] {
    const legado = LEGADOS[d12 - 1];

    if (!legado) throw new RangeError(`Resultado de D12 inválido: ${d12}`);

    const {
        defesa = 0, iniciativa = 0, limiteGasto = 0, nome: origem, resistenciaDano = 0, testes,
    } = legado;

    const bonus: readonly Bonus[] = [
        { origem, valor: defesa, numero: NumeroAgenteEnum.DEFESA },
        { origem, valor: resistenciaDano, numero: NumeroAgenteEnum.RESISTENCIA_DANO },
        { origem, valor: limiteGasto, numero: NumeroAgenteEnum.LIMITE_GASTO },
        { origem, valor: iniciativa, numero: NumeroAgenteEnum.VALOR_INICIATIVA },
        ...(testes?.atributos ?? []).map((atributo) => ({
            origem, valor: testes?.valor ?? 0, numero: NumeroAgenteEnum.VALOR_TESTE, atributo,
        })),
    ];

    return bonus.filter(({ valor }) => valor !== 0);
}
