import { CondicaoEnum, ItemEnum } from "../enums";
import { calcularAgente } from "../ficha";
import { calcularDuracaoEfeito } from "../habilidades";
import { ENERGETICOS, ITENS_TOMADOS } from "../recuperacao";
import { listarMudancasDano } from "./golpe";
import type {
    AgenteCondicaoDto, AgenteFichaDto, AgenteItemAtivoDto, MudancaDto,
} from "./gravacao.dtos";
import { montarAgente } from "./montar";

const CONDICOES = "estado.condicoes";
const EFEITOS = "estado.efeitos";
const ITENS_ATIVOS = "estado.itensAtivos";

/** Entrada de tudo que passa o tempo na ficha. */
export interface TurnoPassarDto {
    readonly ficha: Pick<AgenteFichaDto, "escolhas" | "estado" | "ajustes">;
    /** Cria o código de uma condição nova. */
    readonly criarCodigo: () => string;
}

function definir(parte: string, valor: unknown): MudancaDto {
    return { tipo: "DEFINIR", parte: `estado.${parte}`, valor };
}

/** O Cansado que um efeito cobra no fim. */
function porCansado(turnos: number, criarCodigo: () => string): readonly MudancaDto[] {
    if (turnos === 0) return [];
    const elemento: AgenteCondicaoDto = {
        id: criarCodigo(), condicao: CondicaoEnum.CANSADO, turnos,
    };
    return [{ tipo: "POR", parte: CONDICOES, elemento }];
}

/** Um turno a menos no que conta turnos; no último, sai da ficha. */
function passar(
    parte: string, { id, turnos }: { readonly id: string; readonly turnos: number },
): MudancaDto {
    return turnos > 1
        ? { tipo: "SOMAR", parte, id, campo: "turnos", diferenca: -1 }
        : { tipo: "TIRAR", parte, id };
}

/** O que acontece quando o efeito de um item tomado acaba. */
export function encerrarItemTomado(
    { dano = 0, id, item, lesaoId }: AgenteItemAtivoDto, { ficha, criarCodigo }: TurnoPassarDto,
): readonly MudancaDto[] {
    return [
        { tipo: "TIRAR", parte: ITENS_ATIVOS, id },
        ...porCansado(ITENS_TOMADOS[item]?.cansado ?? 0, criarCodigo),
        ...(item === ItemEnum.CARGA_VITAL
            ? [definir("posCargaVital", true), definir("cargaVitalNestaCena", true)] : []),
        ...(lesaoId ? [{
            tipo: "ALTERAR", parte: "estado.lesoes", id: lesaoId, campos: { suprimida: null },
        } as const] : []),
        ...(dano > 0 ? listarMudancasDano(ficha.estado, dano) : []),
    ];
}

function temTurnos<TItem extends { readonly turnos?: number }>(
    item: TItem,
): item is TItem & { readonly turnos: number } {
    return item.turnos !== undefined;
}

/**
 * O começo do turno do agente: o limite de gasto e os usos do turno voltam, e o que dura turnos
 * conta um. O dano das condições fica com quem rola.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Energia e Limites de Energia", "Outros Itens Medicinais",
 * "Consumíveis" e a descrição de cada habilidade.
 */
export function comecarTurno(dto: TurnoPassarDto): readonly MudancaDto[] {
    const { criarCodigo, ficha } = dto;
    const { estado } = ficha;
    const tomados = estado.itensAtivos.filter(temTurnos)
        .filter(({ item }) => !ITENS_TOMADOS[item]?.noFimDoTurno);
    const adesivos = tomados.filter(({ item }) => item === ItemEnum.ADESIVO_DE_LIBERACAO_LENTA);
    const unidade = adesivos.length > 0
        ? calcularAgente(montarAgente(ficha)).unidadesDescanso.energia.total : 0;
    const { multiplicador } = ENERGETICOS[ItemEnum.ADESIVO_DE_LIBERACAO_LENTA]!;
    return [
        definir("emTurno", true),
        definir("gastoTurno", 0),
        ...(estado.acaoPadraoPerdida
            ? [definir("acaoPadraoPerdida", estado.acaoPadraoPerdida === "PROXIMO" ? "AGORA" : null)]
            : []),
        ...estado.usos.filter(({ turno }) => turno > 0).map(({ id }): MudancaDto =>
            ({ tipo: "ALTERAR", parte: "estado.usos", id, campos: { turno: 0 } })),
        /** Só um adesivo ativo por vez. */
        ...(unidade > 0 ? [{
            tipo: "SOMAR", parte: "estado.energiaAtual", diferenca: unidade * multiplicador,
        } as const] : []),
        ...estado.efeitos.filter(temTurnos).flatMap((efeito) => [
            passar(EFEITOS, efeito),
            ...(efeito.turnos <= 1
                ? porCansado(calcularDuracaoEfeito(efeito).cansado, criarCodigo) : []),
        ]),
        ...tomados.flatMap((ativo) => (ativo.turnos > 1
            ? [passar(ITENS_ATIVOS, ativo)] : encerrarItemTomado(ativo, dto))),
    ];
}

/**
 * O fim do turno do agente: cada condição com tempo conta um.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Condições" e "Consumíveis" (Pílula de Adrenalina).
 */
export function terminarTurno(dto: TurnoPassarDto): readonly MudancaDto[] {
    const { estado } = dto.ficha;
    return [
        definir("emTurno", false),
        ...(estado.acaoPadraoPerdida === "AGORA" ? [definir("acaoPadraoPerdida", null)] : []),
        ...estado.condicoes.filter(temTurnos).map((condicao) => passar(CONDICOES, condicao)),
        ...estado.itensAtivos.filter(temTurnos)
            .filter(({ item }) => ITENS_TOMADOS[item]?.noFimDoTurno)
            .flatMap((ativo) => (ativo.turnos > 1
                ? [passar(ITENS_ATIVOS, ativo)] : encerrarItemTomado(ativo, dto))),
    ];
}

/** Quantos fins de turno faltam para algo que vai "até o fim do seu próximo turno". */
export function contarAteFimDoProximoTurno(
    { emTurno }: Pick<AgenteFichaDto["estado"], "emTurno">,
): number {
    return emTurno ? 2 : 1;
}
