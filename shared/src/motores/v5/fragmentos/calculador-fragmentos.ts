import { dividirParaBaixo, montarContaLivre, type ContaDto as Conta } from "../comum";
import { UsoFragmentoEnum } from "../enums";
import { CUSTO_MODULO, CUSTO_NATURAL_VII, MODULOS } from "./fragmentos.dados";
import type { FragmentoAgente, FragmentosAgente } from "./fragmento-agente";
import { nomearModulo } from "./modulos";
import { ehParForjado } from "./usos";

// A Energia máxima do agente antes de tirar os fragmentos, e o mínimo a que eles a levam.
export interface EnergiaFragmentos {
    readonly semFragmentos: number;
    readonly piso: number;
}

// Quanto os fragmentos tiram.
export interface CustoFragmentos {
    readonly conta: Conta;

    // Eles tiram metade ou mais da Energia máxima: a Anomalia Biológica pode ser ativada.
    readonly permiteAnomaliaBiologica: boolean;
}

// Calcula quanto os fragmentos tiram da Energia máxima e se cabe mais um.
//
// Livro: "Custo", "Usos" (Forjado em par), "Experimento Artificial" (Anomalia) e "Anomalia
// Biológica e Metamorfose".
export class CalculadorFragmentos {
    constructor(private readonly agente: Omit<FragmentosAgente, "emAnomaliaBiologica">) {}

    /**
     * Custo = o do Módulo, +50% num par Forjado, × 2 com a Anomalia. No Estojo, o fragmento é
     * inerte e não custa nada.
     */
    calcularCusto(
        fragmento: Pick<FragmentoAgente, "modulo" | "uso" | "formaNatural" | "itemId">,
        ehPar = ehParForjado(fragmento, this.agente.itens),
    ): number {
        if (fragmento.uso === UsoFragmentoEnum.NO_ESTOJO) return 0;

        const doModulo = calcularCustoModulo(fragmento);

        // A Anomalia dobra o custo do par já arredondado.
        const custo = ehPar ? dividirParaBaixo(doModulo * 3, 2) : doModulo;

        return this.agente.anomalia ? custo * 2 : custo;
    }

    /** Custo total = soma de todos os que estão com o agente, fora os contidos. */
    calcularTotal(): Conta {
        const contam = this.agente.fragmentos
            .filter(({ uso }) => uso !== UsoFragmentoEnum.NO_ESTOJO);

        return montarContaLivre(contam.map((fragmento) => ({
            origem: nomearModulo(fragmento.modulo),
            valor: this.calcularCusto(fragmento),
        })));
    }

    /** A Anomalia Biológica pede fragmentos que tirem metade ou mais da Energia máxima. */
    permiteAnomalia(energiaSemFragmentos: number): boolean {
        const { total } = this.calcularTotal();

        return total > 0 && total * 2 >= energiaSemFragmentos;
    }

    /** Se mais um cabe sem levar a Energia máxima abaixo do piso. O que não custa nada cabe. */
    podeCarregar(novo: FragmentoAgente, { semFragmentos, piso }: EnergiaFragmentos): boolean {
        if (this.calcularCusto(novo) === 0) return true;

        // Um fragmento que muda de lugar já está na lista: ele não conta duas vezes.
        const outros = this.agente.fragmentos.filter(({ id }) => id !== novo.id);

        const comEle = new CalculadorFragmentos({ ...this.agente, fragmentos: [...outros, novo] });

        return semFragmentos - comEle.calcularTotal().total >= piso;
    }
}

/**
 * O custo do Módulo ou, na forma natural da criatura, o do Módulo anterior. Solto, custa sempre o
 * do próprio Módulo (autor, 28/12/2026).
 */
function calcularCustoModulo(
    { modulo, uso, formaNatural }: Pick<FragmentoAgente, "modulo" | "uso" | "formaNatural">,
): number {
    const linha = MODULOS.indexOf(modulo);

    if (!formaNatural || uso === UsoFragmentoEnum.SOLTO) return CUSTO_MODULO[linha];

    return linha === 0 ? CUSTO_NATURAL_VII : CUSTO_MODULO[linha - 1];
}
