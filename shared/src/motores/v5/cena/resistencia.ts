import type {
    ResultadoResistencia, RodadaResistenciaFechadaDto, RodadaResistenciaFecharDto,
    TesteCenaDto,
} from "./cena.dtos";

const PRESSAO = 2;
const FALTA_MAXIMA_AO_FORCAR = 5;
/** Energia para transformar uma falha em sucesso, uma vez por cena. */
export const CUSTO_FORCAR = 3;

const PROGRESSO: Readonly<Record<ResultadoResistencia, number>> = {
    CRITICO: 2, SUCESSO: 1, FALHA: 0, OUTRA_ACAO: 0,
};

/** Como o teste conta para o Progresso. O crítico que não alcança a dificuldade é uma falha. */
export function lerTesteResistencia(dto: TesteCenaDto): ResultadoResistencia {
    if (dto.resultado < dto.dt) return "FALHA";
    return dto.critico ? "CRITICO" : "SUCESSO";
}

/** Se dá para Forçar: só ao falhar por 5 ou menos, e uma vez por cena. */
export function podeForcar({ resultado, dt }: TesteCenaDto, jaForcou = false): boolean {
    const falta = dt - resultado;
    return !jaForcou && falta > 0 && falta <= FALTA_MAXIMA_AO_FORCAR;
}

/**
 * O fim de uma rodada: soma o Progresso, sobe a dificuldade se metade do grupo ou mais falhou e diz
 * se a cena acabou. Quem Forçou entra como sucesso.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Cena de Resistência".
 */
export function fecharRodadaResistencia(
    dto: RodadaResistenciaFecharDto,
): RodadaResistenciaFechadaDto {
    const { resultados } = dto;
    const progresso = resultados.reduce((soma, tipo) => soma + PROGRESSO[tipo], dto.progresso);
    const falhas = resultados.filter((tipo) => tipo === "FALHA").length;
    const pressiona = falhas > 0 && falhas * 2 >= resultados.length;
    return {
        progresso,
        dificuldade: dto.dificuldade + (pressiona ? PRESSAO : 0),
        situacao: progresso >= dto.objetivo ? "CONSEGUIU"
            : dto.rodada >= dto.prazo ? "PRAZO_ACABOU" : "SEGUE",
    };
}
