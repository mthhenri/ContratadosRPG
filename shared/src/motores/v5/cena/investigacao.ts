import { AcaoInvestigacaoEnum, AtributoEnum, TipoAcaoEnum } from "../enums";
import type {
    AcaoInvestigacaoCalculadaDto, AcaoInvestigacaoCalcularDto, AcaoInvestigacaoDefinicaoDto,
} from "./cena.dtos";

const { DESTREZA, INTELECTO, MEDICINA, SENTIDOS, SOCIAL } = AtributoEnum;

function criarAcao(
    nome: string, atributos: readonly AtributoEnum[], turnos = 1, dados = 0,
): AcaoInvestigacaoDefinicaoDto {
    return { nome, atributos, turnos, dados };
}

/** Fonte: docs/core/sistema-v5.0.0.md — "Ações de Investigação". */
export const ACOES_INVESTIGACAO:
Readonly<Record<AcaoInvestigacaoEnum, AcaoInvestigacaoDefinicaoDto>> = {
    [AcaoInvestigacaoEnum.VASCULHAR]: criarAcao("Vasculhar", [SENTIDOS, DESTREZA]),
    [AcaoInvestigacaoEnum.EXAMINAR]: criarAcao("Examinar", [INTELECTO, MEDICINA]),
    [AcaoInvestigacaoEnum.VIGIAR]: criarAcao("Vigiar", [SENTIDOS], 2, 2),
    [AcaoInvestigacaoEnum.PESQUISAR]: criarAcao("Pesquisar", [INTELECTO]),
    [AcaoInvestigacaoEnum.RECONHECIMENTO]: criarAcao("Reconhecimento", [SENTIDOS, INTELECTO]),
    [AcaoInvestigacaoEnum.INTERROGAR]: criarAcao("Interrogar", [SOCIAL]),
};

/** O que a ação gasta do turno de combate. */
function obterGasto(dto: AcaoInvestigacaoCalcularDto): TipoAcaoEnum {
    if (dto.olhoClinico) return TipoAcaoEnum.LIVRE;
    if (dto.acao === AcaoInvestigacaoEnum.PESQUISAR) return TipoAcaoEnum.TURNO;
    return dto.acao === AcaoInvestigacaoEnum.VASCULHAR && dto.completa
        ? TipoAcaoEnum.COMPLETA : TipoAcaoEnum.PADRAO;
}

/**
 * O que uma ação de investigação gasta e muda no teste. `null` quando não dá para fazer: Vigiar no
 * meio de um combate.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Ações de Investigação" e "Investigação durante Combate".
 */
export function calcularAcaoInvestigacao(
    dto: AcaoInvestigacaoCalcularDto,
): AcaoInvestigacaoCalculadaDto | null {
    const { dados, turnos } = ACOES_INVESTIGACAO[dto.acao];
    if (!dto.emCombate) return { gasta: null, turnos, dados, valor: 0, danoInterrompe: false };
    if (dto.acao === AcaoInvestigacaoEnum.VIGIAR) return null;
    const gasta = obterGasto(dto);
    const apressada = dto.acao === AcaoInvestigacaoEnum.VASCULHAR
        && gasta !== TipoAcaoEnum.COMPLETA;
    return {
        gasta,
        turnos,
        dados: dados - 1,
        valor: apressada ? -5 : 0,
        danoInterrompe: dto.acao === AcaoInvestigacaoEnum.EXAMINAR,
    };
}
