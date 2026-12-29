import { AplicadorGolpe, tirarVida, type CuraAplicada } from "../combate/aplicador-golpe";
import type { GrauLesaoEnum } from "../enums";
import type { AgenteCalculadoDto } from "../ficha";
import type { AgenteEstadoDto, MudancaDto } from "./gravacao.dtos";

/** Entrada de `aplicarGolpe` e de `aplicarCura`. */
export interface VidaMudarDto {
    readonly estado: AgenteEstadoDto;
    readonly calculado: AgenteCalculadoDto;
    /** Já com as resistências e as reduções. */
    readonly valor: number;
}

export interface GolpeAplicadoDto {
    readonly mudancas: readonly MudancaDto[];
    /** Quanto a Vida extra segurou. */
    readonly daVidaExtra: number;
    /** A Anestesia segura o dano até o fim dela. */
    readonly anestesiado: boolean;
    readonly lesao: GrauLesaoEnum | null;
    readonly vidaDepois: number;
}

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor um dano, para saber o que sai da Vida extra e o que sai da Vida. */
export function listarMudancasDano(
    { vidaExtra }: Pick<AgenteEstadoDto, "vidaExtra">, dano: number,
): readonly MudancaDto[] {
    return tirarVida(vidaExtra, dano);
}

/** Repassa ao motor um golpe, para saber o que ele muda na ficha. */
export function aplicarGolpe({ estado, calculado, valor }: VidaMudarDto): GolpeAplicadoDto {
    return new AplicadorGolpe(estado, calculado).aplicarDano(valor);
}

/** Repassa ao motor uma cura, para saber o que ela muda na ficha. */
export function aplicarCura({ estado, calculado, valor }: VidaMudarDto): CuraAplicada {
    return new AplicadorGolpe(estado, calculado).aplicarCura(valor);
}
