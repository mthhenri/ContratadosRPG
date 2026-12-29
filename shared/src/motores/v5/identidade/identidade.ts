import {
    conferirArea, conferirOrigem, listarAssuntos, type AreasOrigem, type Origem,
} from "./origem";
import {
    conferirCustos, conferirPalavra, conferirPersonalidade, type Personalidade,
} from "./personalidade";

// Os nomes antigos: cada um só chama o motor e sai quando ninguém mais o usar.

export type AssuntosOrigemListarDto = AreasOrigem;
export type AvisosOrigemListarDto = Origem;

export interface PersonalidadeAvisosListarDto extends Personalidade {
    readonly fortificacoes: number;
}

export interface PersonalidadeValidarDto {
    readonly palavra: string;

    // O custo base e, depois, o de cada Fortificação.
    readonly custos: readonly number[];

    // As ganhas nos Níveis 7 e 14 e não trocadas.
    readonly fortificacoes: number;
}

/** Repassa ao motor a palavra e os custos, e confere se há um para cada Fortificação. */
export function validarPersonalidade(
    { palavra, custos, fortificacoes }: PersonalidadeValidarDto,
): readonly string[] {
    const fecham = custos.length === 1 + fortificacoes;

    return [
        ...conferirPalavra(palavra),
        ...conferirCustos(custos),
        ...(fecham ? [] : ["Os estágios da Personalidade não batem com as Fortificações."]),
    ];
}

/** Repassa ao motor a Personalidade escrita na ficha. */
export function listarAvisosPersonalidade(
    { fortificacoes, ...personalidade }: PersonalidadeAvisosListarDto,
): readonly string[] {
    return conferirPersonalidade(personalidade, fortificacoes);
}

/** Repassa ao motor uma Área. */
export function validarAreaOrigem(assuntos: readonly string[], nome?: string): readonly string[] {
    return conferirArea(assuntos, nome);
}

/** Repassa ao motor as Áreas, para saber que assuntos valem. */
export function listarAssuntosOrigem(dto: AssuntosOrigemListarDto): readonly string[] {
    return listarAssuntos(dto);
}

/** Repassa ao motor a Origem escrita na ficha. */
export function listarAvisosOrigem(dto: AvisosOrigemListarDto): readonly string[] {
    return conferirOrigem(dto);
}
