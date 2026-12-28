import type { AgenteEstadoDto, AgenteUsoDto, MudancaDto } from "./gravacao.dtos";

/** Uma habilidade que sai agora. */
export interface UsoCobrarDto {
    /** O código dela no livro ou, na inventada na mesa, o da ficha. */
    readonly codigo: string;
    readonly custo: number;
    /** Personalidade: gasta Energia e não conta no limite do turno. */
    readonly foraDoLimite?: boolean;
}

/**
 * Cobra as habilidades usadas de uma vez: a Energia, o limite de gasto e quantas vezes cada uma já
 * saiu no turno e na cena.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Energia e Limites de Energia" e "Personalidade".
 */
export function cobrarUsos(
    { usos }: Pick<AgenteEstadoDto, "usos">, cobrados: readonly UsoCobrarDto[],
): readonly MudancaDto[] {
    const somar = (lista: readonly UsoCobrarDto[]): number =>
        lista.reduce((total, { custo }) => total + custo, 0);
    const energia = somar(cobrados);
    const noLimite = somar(cobrados.filter(({ foraDoLimite }) => !foraDoLimite));
    const vezes = new Map<string, number>();
    for (const { codigo } of cobrados) vezes.set(codigo, (vezes.get(codigo) ?? 0) + 1);
    return [
        ...(energia > 0
            ? [{ tipo: "SOMAR", parte: "estado.energiaAtual", diferenca: -energia } as const] : []),
        ...(noLimite > 0
            ? [{ tipo: "SOMAR", parte: "estado.gastoTurno", diferenca: noLimite } as const] : []),
        ...[...vezes].map(([id, quantas]): MudancaDto => {
            const uso = usos.find((atual) => atual.id === id) ?? { turno: 0, cena: 0 };
            const elemento: AgenteUsoDto = {
                id, turno: uso.turno + quantas, cena: uso.cena + quantas,
            };
            return { tipo: "POR", parte: "estado.usos", elemento };
        }),
    ];
}
