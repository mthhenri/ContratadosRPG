import type { FormulaDto } from "../comum";
import {
    AtributoEnum, DefeitoExplosivoEnum, FechaduraEnum, ItemEnum, LugarSucataEnum,
} from "../enums";
import type { DefeitoExplosivoDto, TesteItemDto } from "./efeitos.dtos";

const { DESTREZA, FORCA } = AtributoEnum;

/**
 * As DTs fixas de quem está do outro lado do item: soltar-se, passar ou abrir.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Kits e Ferramentas".
 */
export const TESTES_CONTRA_ITEM: Readonly<Partial<Record<ItemEnum, readonly TesteItemDto[]>>> = {
    [ItemEnum.ALGEMAS]: [
        { atributo: FORCA, dt: 20 }, { atributo: DESTREZA, dt: 10, com: "Lockpick" },
    ],
    [ItemEnum.SENSOR_DE_MOVIMENTO]: [{ atributo: DESTREZA, dt: 20, com: "Furtivo" }],
    [ItemEnum.TRAVA_DE_PORTA]: [{ atributo: FORCA, dt: 25 }],
};

/** Testes de Força para se soltar da Contingência Viva, um por turno. */
export const TESTES_CONTINGENCIA = 2;

export function calcularDtContingencia(dtIntelecto: number): number {
    return dtIntelecto + 5;
}

/** Destreza ou Intelecto, com o Lockpick. */
export const DT_FECHADURA: Readonly<Record<FechaduraEnum, number>> = {
    [FechaduraEnum.SIMPLES]: 10,
    [FechaduraEnum.BOA]: 20,
    [FechaduraEnum.ALTA_SEGURANCA]: 30,
};

/** Fonte: docs/core/sistema-v5.0.0.md — "Encontrar Sucata". */
export const DT_SUCATA: Readonly<Record<LugarSucataEnum, number>> = {
    [LugarSucataEnum.OFICINA]: 15,
    [LugarSucataEnum.PREDIO_COMUM]: 25,
    [LugarSucataEnum.POBRE_EM_MATERIAL]: 35,
};

/** Turnos em que o Sinalizador ilumina. */
export const DURACAO_SINALIZADOR: FormulaDto = { dados: [{ quantidade: 1, faces: 4 }], fixo: 1 };

/** Quanto o Desfibrilador tira da DT de Morrendo: 1D6 × 5. */
export function calcularReducaoDesfibrilador(d6: number): number {
    return d6 * 5;
}

/** Teste de Intelecto para ele não quebrar: 10, +5 por uso desde o último descanso. */
export function calcularDtDesfibrilador(usosAntes: number): number {
    return 10 + 5 * usosAntes;
}

/** Chance, em %, de a Instável perder uma cena da munição ao errar, com qualquer empilhamento. */
export const RISCO_INSTAVEL = 10;

function definirDefeito(
    nome: string, campos: Partial<DefeitoExplosivoDto> = {},
): DefeitoExplosivoDto {
    return {
        nome, detona: true, atraso: 0, fraco: false, raio: 0, coice: false, turnosSurdo: 0,
        ...campos,
    };
}

/** Fonte: docs/core/sistema-v5.0.0.md — "Montar Explosivo". */
export const DEFEITOS_EXPLOSIVO: Readonly<Record<DefeitoExplosivoEnum, DefeitoExplosivoDto>> = {
    [DefeitoExplosivoEnum.PAVIO_MOLHADO]: definirDefeito("Pavio molhado", { detona: false }),
    [DefeitoExplosivoEnum.RETARDO]: definirDefeito("Retardo", { atraso: 1 }),
    [DefeitoExplosivoEnum.FRACO]: definirDefeito("Fraco", { fraco: true }),
    [DefeitoExplosivoEnum.RAIO_ERRADO]: definirDefeito("Raio errado", { raio: -1 }),
    [DefeitoExplosivoEnum.INSTAVEL]: definirDefeito("Instável", { raio: 2 }),
    [DefeitoExplosivoEnum.COICE]: definirDefeito("Coice", { coice: true }),
    [DefeitoExplosivoEnum.BARULHENTO]: definirDefeito("Barulhento", { turnosSurdo: 1 }),
    [DefeitoExplosivoEnum.SEM_DEFEITO]: definirDefeito("Sem defeito"),
};

const DEFEITOS: readonly DefeitoExplosivoEnum[] = Object.values(DefeitoExplosivoEnum);

/** Os defeitos que saem nos D8; o repetido rola de novo. */
export function sortearDefeitos(
    quantidade: number, sortear: (faces: number) => number,
): readonly DefeitoExplosivoEnum[] {
    const defeitos = new Set<DefeitoExplosivoEnum>();
    while (defeitos.size < Math.min(DEFEITOS.length, quantidade)) {
        defeitos.add(DEFEITOS[sortear(DEFEITOS.length) - 1]);
    }
    return [...defeitos];
}
