import { conferirOrigem, listarAssuntos, type AreasOrigem, type Origem } from "./origem";
import { conferirPersonalidade, type Personalidade } from "./personalidade";

// Os nomes antigos: cada um só chama o motor e sai quando ninguém mais o usar.

export type AssuntosOrigemListarDto = AreasOrigem;
export type AvisosOrigemListarDto = Origem;

export interface PersonalidadeAvisosListarDto extends Personalidade {
    readonly fortificacoes: number;
}

/** Repassa ao motor a Personalidade escrita na ficha. */
export function listarAvisosPersonalidade(
    { fortificacoes, ...personalidade }: PersonalidadeAvisosListarDto,
): readonly string[] {
    return conferirPersonalidade(personalidade, fortificacoes);
}

/** Repassa ao motor as Áreas, para saber que assuntos valem. */
export function listarAssuntosOrigem(dto: AssuntosOrigemListarDto): readonly string[] {
    return listarAssuntos(dto);
}

/** Repassa ao motor a Origem escrita na ficha. */
export function listarAvisosOrigem(dto: AvisosOrigemListarDto): readonly string[] {
    return conferirOrigem(dto);
}
