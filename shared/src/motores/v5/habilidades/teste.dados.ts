import { ATRIBUTOS_MENTAIS } from "../atributos";
import { AtributoEnum, HabilidadeEnum } from "../enums";

const H = HabilidadeEnum;
const { DESTREZA, INTELECTO, SENTIDOS, SOCIAL } = AtributoEnum;

// O que uma habilidade soma num teste que não é de ataque.
export interface SomaTeste {
    readonly dados: number;

    // O valor fixo, em quem deixa escolher entre ele e o dado.
    readonly valor?: number;
}

export const SOMAS_TESTE: Readonly<Partial<Record<HabilidadeEnum, SomaTeste>>> = {
    [H.ACESSO_PRIVILEGIADO]: { dados: 1 },
    [H.ANALISE_TATICA]: { dados: 1 },
    [H.CAMUFLAGEM_RAPIDA]: { dados: 1, valor: 2 },
    [H.ECLETICO]: { dados: 1 },
    [H.ENGENHOSIDADE]: { dados: 1 },
    [H.INVESTIGADOR_NATO]: { dados: 1 },
    [H.PLANEJAMENTO_TATICO]: { dados: 1, valor: 3 },

    // Anula os −2 dados de quem tenta voltar ao furtivo.
    [H.SOMBRA]: { dados: 2 },
    [H.TOM_CERTO]: { dados: 1 },
};

// Os atributos em que a habilidade entra. Quem não está aqui entra em qualquer um.
export const SO_NESTES_ATRIBUTOS: Readonly<
    Partial<Record<HabilidadeEnum, readonly AtributoEnum[]>>
> = {
    [H.ACESSO_PRIVILEGIADO]: [SOCIAL],
    [H.CAMUFLAGEM_RAPIDA]: [DESTREZA],
    [H.ECLETICO]: ATRIBUTOS_MENTAIS,
    [H.MENTE_AFIADA]: [INTELECTO, SENTIDOS],
    [H.SOMBRA]: [DESTREZA],
    [H.TOM_CERTO]: [SOCIAL],
};
