import { CondicaoEnum, ModificacaoEnum, UsoFragmentoEnum } from "../enums";
import type { AgenteFichaDto, MudancaDto } from "./gravacao.dtos";

const { FORJADO } = UsoFragmentoEnum;
const PARTE_FRAGMENTOS = "escolhas.fragmentos";
const PARTE_ITENS = "escolhas.itens";

/**
 * O que o fim da cena muda na ficha: acabam a Anomalia Biológica, o gatilho do Sustento Mental, as
 * condições da cena e a DT de Morrendo de quem já saiu dele, e os usos por cena voltam. A lista vem
 * vazia quando nada muda.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Anomalia Biológica", "Dom", "Usando um Amplificador" e
 * "Morrendo".
 */
export function encerrarCena(
    { escolhas, estado }: Pick<AgenteFichaDto, "escolhas" | "estado">,
): readonly MudancaDto[] {
    const morrendo = estado.condicoes.some(({ condicao }) => condicao === CondicaoEnum.MORRENDO);
    const zerar = (parte: string, usados: readonly { id: string; usosCena?: number }[]) =>
        usados.filter(({ usosCena }) => usosCena).map(({ id }): MudancaDto =>
            ({ tipo: "ALTERAR", parte, id, campos: { usosCena: null } }));
    return [
        ...(["emAnomaliaBiologica", "sustentoMentalAtivo"] as const)
            .filter((parte) => estado[parte])
            .map((parte): MudancaDto =>
                ({ tipo: "DEFINIR", parte: `estado.${parte}`, valor: false })),
        ...(estado.dtMorrendo !== null && !morrendo
            ? [{ tipo: "DEFINIR", parte: "estado.dtMorrendo", valor: null } as const] : []),
        ...estado.condicoes.filter(({ ateFimDaCena }) => ateFimDaCena).map(({ id }): MudancaDto =>
            ({ tipo: "TIRAR", parte: "estado.condicoes", id })),
        ...zerar(PARTE_FRAGMENTOS, escolhas.fragmentos),
        ...zerar("escolhas.amplificadores", escolhas.amplificadores),
    ];
}

/** Entrada de `descansar`. */
export interface DescansarDto {
    readonly ficha: Pick<AgenteFichaDto, "escolhas" | "estado">;
    readonly longo: boolean;
    /** Itens Forjados em par que voltam a ser um só. Vale no descanso longo. */
    readonly separar?: readonly string[];
}

/**
 * O que um descanso muda nos fragmentos, depois do fim da cena: o Forjado Quebrado se refaz e, no
 * longo, os Despertos adormecem, a Fome volta a valer e o par escolhido volta a ser um item.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Usos", "Forjado em par" e "Fome e Exigência".
 */
export function descansar(
    { ficha, longo, separar = [] }: DescansarDto,
): readonly MudancaDto[] {
    const { fragmentos, itens } = ficha.escolhas;
    const forjados = new Set(fragmentos.filter(({ uso }) => uso === FORJADO)
        .map(({ itemId }) => itemId));
    return [
        ...encerrarCena(ficha),
        ...itens.filter(({ id }) => forjados.has(id)).flatMap((item): readonly MudancaDto[] => {
            const { [ModificacaoEnum.AKIMBO]: par, ...outras } = item.modificacoes;
            const volta = longo && Boolean(par) && separar.includes(item.id);
            if (!item.quebrado && !volta) return [];
            return [{
                tipo: "ALTERAR", parte: PARTE_ITENS, id: item.id,
                campos: {
                    ...(item.quebrado && { quebrado: null }),
                    ...(volta && { modificacoes: outras }),
                },
            }];
        }),
        ...(longo ? fragmentos : [])
            .filter(({ desperto, exigenciaQuebrada }) => desperto || exigenciaQuebrada)
            .map(({ id }): MudancaDto => ({
                tipo: "ALTERAR", parte: PARTE_FRAGMENTOS, id,
                campos: { desperto: null, exigenciaQuebrada: null },
            })),
    ];
}
