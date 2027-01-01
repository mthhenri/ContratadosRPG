import type { AgenteCombinacaoDto, AgenteEscolhasDto, MudancaDto } from "./gravacao.dtos";

/** Cabem os 30 combos e as 40 rolagens guardados antes das combinações. */
export const MAXIMO_COMBINACOES = 70;

const PARTE = "escolhas.combinacoes";

type Guardado = Pick<AgenteEscolhasDto, "combos" | "rolagensSalvas" | "combinacoes">;

interface Antiga {
    readonly parte: string;
    readonly combinacao: AgenteCombinacaoDto;
}

/** Todas as combinações, as de antes já com passos. */
export function listarCombinacoes(escolhas: Guardado): readonly AgenteCombinacaoDto[] {
    const novas = escolhas.combinacoes ?? [];
    return [...novas, ...listarAntigas(escolhas).map(({ combinacao }) => combinacao)];
}

export function guardarCombinacao(
    escolhas: Guardado, combinacao: AgenteCombinacaoDto,
): readonly MudancaDto[] {
    return [...passarAntigas(escolhas), { tipo: "POR", parte: PARTE, elemento: combinacao }];
}

export function tirarCombinacao(escolhas: Guardado, id: string): readonly MudancaDto[] {
    return [...passarAntigas(escolhas), { tipo: "TIRAR", parte: PARTE, id }];
}

/** Na primeira mudança, o que é de antes passa para a lista nova, na ordem em que aparecia. */
function passarAntigas(escolhas: Guardado): readonly MudancaDto[] {
    return listarAntigas(escolhas).flatMap(({ parte, combinacao }): readonly MudancaDto[] => [
        { tipo: "POR", parte: PARTE, elemento: combinacao },
        { tipo: "TIRAR", parte, id: combinacao.id },
    ]);
}

function listarAntigas(escolhas: Guardado): readonly Antiga[] {
    const { combinacoes = [], combos, rolagensSalvas = [] } = escolhas;
    const passadas = new Set(combinacoes.map(({ id }) => id));
    return [
        ...combos.map(({ id, nome, golpes }): Antiga => ({
            parte: "escolhas.combos",
            combinacao: {
                id, nome, passos: golpes.map((golpe) => ({ ...golpe, tipo: "ATAQUE" })),
            },
        })),
        ...rolagensSalvas.map(({ id, nome, expressao }): Antiga => ({
            parte: "escolhas.rolagensSalvas",
            combinacao: { id, nome, passos: [{ id, tipo: "ROLAGEM", expressao }] },
        })),
    ].filter(({ combinacao }) => !passadas.has(combinacao.id));
}
