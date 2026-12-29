import type {
    AgenteEstadoDto as Estado, MudancaDto as Mudanca,
} from "../gravacao/gravacao.dtos";
import { somarEstado } from "../preparador";

// Uma habilidade que sai agora.
export interface UsoCobrado {
    // O código dela no livro ou, na inventada na mesa, o da ficha.
    readonly codigo: string;

    readonly custo: number;

    // Personalidade: gasta Energia e não conta no limite do turno.
    readonly foraDoLimite?: boolean;
}

/**
 * Cobra as habilidades usadas de uma vez: a Energia, o limite de gasto e quantas vezes cada uma já
 * saiu no turno e na cena. Livro: "Energia e Limites de Energia" e "Personalidade".
 */
export function cobrarHabilidades(
    usos: Estado["usos"], cobradas: readonly UsoCobrado[],
): readonly Mudanca[] {
    const noLimite = cobradas.filter(({ foraDoLimite }) => !foraDoLimite);

    return [
        ...somarEstado("energiaAtual", -somarCustos(cobradas)),
        ...somarEstado("gastoTurno", somarCustos(noLimite)),
        ...contarVezes(cobradas).map(([id, vezes]): Mudanca => {
            const { cena, turno } = usos.find((uso) => uso.id === id) ?? { turno: 0, cena: 0 };
            const elemento = { id, turno: turno + vezes, cena: cena + vezes };

            return { tipo: "POR", parte: "estado.usos", elemento };
        }),
    ];
}

function somarCustos(cobradas: readonly UsoCobrado[]): number {
    return cobradas.reduce((total, { custo }) => total + custo, 0);
}

/** Quantas vezes cada habilidade saiu agora, na ordem em que apareceram. */
function contarVezes(cobradas: readonly UsoCobrado[]): readonly (readonly [string, number])[] {
    const vezes = new Map<string, number>();

    for (const { codigo } of cobradas) vezes.set(codigo, (vezes.get(codigo) ?? 0) + 1);

    return [...vezes];
}
