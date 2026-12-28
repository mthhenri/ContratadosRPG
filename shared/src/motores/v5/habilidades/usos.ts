import { HabilidadeEnum, MomentoHabilidadeEnum } from "../enums";
import { HABILIDADES } from "./habilidades.dados";
import type { UsoAvaliadoDto, UsoAvaliarDto } from "./habilidades.dtos";

const H = HabilidadeEnum;

/** As que o texto limita por cena. */
const UMA_POR_CENA: readonly HabilidadeEnum[] = [
    H.SACUDIR, H.NAO_VOU_CAIR, H.MODIFICACAO_IMPROVISADA, H.INTERVENCAO, H.ANALISE_TATICA,
    H.EXTRAIR_POTENCIAL, H.FORMACAO_TATICA, H.INABALAVEL, H.RESISTIR_A_DOR,
];
/** As que o texto deixa usar mais de uma vez no turno. */
const SEM_LIMITE_NO_TURNO: readonly HabilidadeEnum[] = [H.MIMADO, H.MUSCULATURA_DE_IMPACTO];

export function ehUmaPorCena(habilidade: HabilidadeEnum): boolean {
    return UMA_POR_CENA.includes(habilidade);
}

/** Passiva não se usa: ela já está nas contas. A Fúria e o Esforço Extra são gastos na hora. */
export function podeUsarHabilidade(habilidade: HabilidadeEnum): boolean {
    return HABILIDADES[habilidade].momento !== MomentoHabilidadeEnum.PASSIVA
        || habilidade === H.MUSCULATURA_DE_IMPACTO || habilidade === H.ESFORCO_EXTRA;
}

/**
 * O que um uso passa do que o livro deixa. Só avisa: quem decide é a mesa.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Usando Habilidades" e "Energia e Limites de Energia".
 */
export function avaliarUso(dto: UsoAvaliarDto): UsoAvaliadoDto {
    const { custo, gastoTurno, habilidade, limiteGasto, uso } = dto;
    return {
        repetidaNoTurno: Boolean(uso?.turno)
            && (habilidade === undefined || !SEM_LIMITE_NO_TURNO.includes(habilidade)),
        repetidaNaCena: Boolean(uso?.cena) && habilidade !== undefined && ehUmaPorCena(habilidade),
        /** Quanto o turno passa do limite com este gasto. */
        excesso: dto.foraDoLimite || custo === 0
            ? 0 : Math.max(0, gastoTurno + custo - limiteGasto),
    };
}
