import type { BonusSemOrigem } from "../comum";
import { AtributoEnum, HabilidadeEnum, MaestriaEnum, NumeroAgenteEnum } from "../enums";

const H = HabilidadeEnum;
const { CURATIVO_REFORCADO, FOGO_DE_COBERTURA } = MaestriaEnum;
const { DEFESA, VALOR_TESTE } = NumeroAgenteEnum;

// A habilidade ou a Maestria que deixa um efeito ligado por um tempo.
export type OrigemEfeito = HabilidadeEnum | MaestriaEnum;

// Os efeitos que somam sempre o mesmo. Os que dependem de quem usou estão em
// `calculador-efeito.ts`.
export const SOMAS_FIXAS: Readonly<Partial<Record<OrigemEfeito, readonly BonusSemOrigem[]>>> = {
    [H.INSPIRADOR_NATO]: [
        { numero: VALOR_TESTE, atributo: AtributoEnum.SOCIAL, valor: 2 },
        { numero: VALOR_TESTE, atributo: AtributoEnum.VONTADE, valor: 2 },
    ],
    [H.MURALHA]: [{ numero: DEFESA, valor: 2 }],
    [H.VEM_PRA_CIMA]: [{ numero: DEFESA, valor: -5 }],
    [FOGO_DE_COBERTURA]: [{ numero: DEFESA, valor: 2 }],
};

// Os que duram até o fim da cena, ou até alguém os tirar.
export const EFEITOS_DA_CENA: readonly OrigemEfeito[] = [H.REFORCO, H.VEM_PRA_CIMA, H.MURALHA];

// Os que duram tantos turnos quanto um atributo de quem usou a habilidade.
export const TURNOS_POR_ATRIBUTO: Readonly<Partial<Record<OrigemEfeito, AtributoEnum>>> = {
    [H.RESISTIR_A_DOR]: AtributoEnum.VIGOR,
    [H.EXTRAIR_POTENCIAL]: AtributoEnum.INTELECTO,
    [H.ANALISE_TATICA]: AtributoEnum.INTELECTO,
};

// Os que ficam na ficha por um tempo e só o próprio agente liga.
const SO_DO_PROPRIO: readonly OrigemEfeito[] = [
    H.EXOESQUELETO, H.RESISTIR_A_DOR, H.MUSCULATURA_DE_IMPACTO,
];

// Todos os que ficam na ficha por um tempo, do próprio agente ou de um aliado.
export const EFEITOS_COM_TEMPO: readonly OrigemEfeito[] = [
    H.ANALISE_TATICA, H.EXOESQUELETO, H.EXTRAIR_POTENCIAL, H.INSPIRADOR_NATO, H.MURALHA,
    H.MUSCULATURA_DE_IMPACTO, H.RECUAR, H.REFORCO, H.RESISTIR_A_DOR, H.VEM_PRA_CIMA,
    CURATIVO_REFORCADO, FOGO_DE_COBERTURA,
];

// Os que um aliado pode pôr na ficha de outro.
export const EFEITOS_DE_ALIADO: readonly OrigemEfeito[] = EFEITOS_COM_TEMPO.filter(
    (efeito) => !SO_DO_PROPRIO.includes(efeito),
);
