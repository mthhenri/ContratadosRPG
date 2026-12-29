import { AcaoInvestigacaoEnum, AtributoEnum } from "../enums";

// Uma ação de investigação.
export interface DefinicaoAcao {
    readonly nome: string;

    // Os atributos mais comuns. A mesa pode usar outro.
    readonly atributos: readonly AtributoEnum[];

    // Turnos seguidos que ela leva.
    readonly turnos: number;

    // Dados a mais no teste.
    readonly dados: number;
}

const { DESTREZA, INTELECTO, MEDICINA, SENTIDOS, SOCIAL } = AtributoEnum;

// Livro: "Ações de Investigação".
export const ACOES_INVESTIGACAO: Readonly<Record<AcaoInvestigacaoEnum, DefinicaoAcao>> = {
    [AcaoInvestigacaoEnum.VASCULHAR]: {
        nome: "Vasculhar", atributos: [SENTIDOS, DESTREZA], turnos: 1, dados: 0,
    },
    [AcaoInvestigacaoEnum.EXAMINAR]: {
        nome: "Examinar", atributos: [INTELECTO, MEDICINA], turnos: 1, dados: 0,
    },
    [AcaoInvestigacaoEnum.VIGIAR]: {
        nome: "Vigiar", atributos: [SENTIDOS], turnos: 2, dados: 2,
    },
    [AcaoInvestigacaoEnum.PESQUISAR]: {
        nome: "Pesquisar", atributos: [INTELECTO], turnos: 1, dados: 0,
    },
    [AcaoInvestigacaoEnum.RECONHECIMENTO]: {
        nome: "Reconhecimento", atributos: [SENTIDOS, INTELECTO], turnos: 1, dados: 0,
    },
    [AcaoInvestigacaoEnum.INTERROGAR]: {
        nome: "Interrogar", atributos: [SOCIAL], turnos: 1, dados: 0,
    },
};
