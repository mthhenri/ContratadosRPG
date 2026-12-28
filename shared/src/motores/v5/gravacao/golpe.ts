import { HabilidadeEnum, ItemEnum, type GrauLesaoEnum } from "../enums";
import { calcularLesaoGolpe } from "../estado";
import type { AgenteCalculadoDto } from "../ficha";
import type { AgenteEstadoDto, MudancaDto } from "./gravacao.dtos";

const VIDA_EXTRA_POR_VIGOR = 5;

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

/** Tira dano da Vida extra e, depois, da Vida. */
export function listarMudancasDano(
    { vidaExtra }: Pick<AgenteEstadoDto, "vidaExtra">, dano: number,
): readonly MudancaDto[] {
    const daExtra = Math.min(vidaExtra, dano);
    return [
        ...(daExtra > 0
            ? [{ tipo: "SOMAR", parte: "estado.vidaExtra", diferenca: -daExtra } as const] : []),
        ...(dano > daExtra ? [{
            tipo: "SOMAR", parte: "estado.vidaAtual", diferenca: daExtra - dano,
        } as const] : []),
    ];
}

/**
 * O que um golpe muda na ficha: a Vida extra sai primeiro, e com a Anestesia o dano espera, sem
 * causar lesão.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Experimento Bestial" (Carapaça Excessiva), "Outros Itens
 * Medicinais" (Anestesia) e "Lesões".
 */
export function aplicarGolpe({ estado, calculado, valor }: VidaMudarDto): GolpeAplicadoDto {
    const anestesia = estado.itensAtivos.find(({ item }) => item === ItemEnum.ANESTESIA);
    const { vidaAtual, vidaMaxima } = calculado;
    if (anestesia) {
        return {
            mudancas: valor > 0 ? [{
                tipo: "SOMAR", parte: "estado.itensAtivos", id: anestesia.id, campo: "dano",
                diferenca: valor,
            }] : [],
            daVidaExtra: 0, anestesiado: true, lesao: null, vidaDepois: vidaAtual,
        };
    }
    const daVidaExtra = Math.min(estado.vidaExtra, valor);
    return {
        mudancas: listarMudancasDano(estado, valor),
        daVidaExtra,
        anestesiado: false,
        lesao: calcularLesaoGolpe({ dano: valor, vidaMaxima: vidaMaxima.total }),
        vidaDepois: Math.max(0, vidaAtual - (valor - daVidaExtra)),
    };
}

/** O que uma cura muda: o que passa da Vida máxima vira Vida extra na Carapaça Excessiva. */
export function aplicarCura(
    { estado, calculado, valor }: VidaMudarDto,
): { readonly mudancas: readonly MudancaDto[]; readonly vidaExtra: number } {
    const falta = Math.max(0, calculado.vidaMaxima.total - calculado.vidaAtual);
    const naVida = Math.min(valor, falta);
    const teto = calculado.habilidades.includes(HabilidadeEnum.CARAPACA_EXCESSIVA)
        ? Math.max(0, calculado.atributos.VIGOR * VIDA_EXTRA_POR_VIGOR) : 0;
    const vidaExtra = Math.max(0, Math.min(valor - naVida, teto - estado.vidaExtra));
    return {
        vidaExtra,
        mudancas: [
            ...(naVida > 0
                ? [{ tipo: "SOMAR", parte: "estado.vidaAtual", diferenca: naVida } as const] : []),
            ...(vidaExtra > 0
                ? [{ tipo: "SOMAR", parte: "estado.vidaExtra", diferenca: vidaExtra } as const]
                : []),
        ],
    };
}
