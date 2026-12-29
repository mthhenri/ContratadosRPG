import { AtributoEnum, HabilidadeEnum } from "../enums";

const H = HabilidadeEnum;
const { DESTREZA, INTELECTO, LUTA, PONTARIA, VIGOR } = AtributoEnum;

// A troca que uma habilidade faz no atributo do teste de ataque.
export interface TrocaAtributo {
    readonly novo: AtributoEnum;
    readonly noLugarDe: readonly AtributoEnum[];
}

// As habilidades que trocam o atributo do ataque.
export const TROCAS_ATRIBUTO: Readonly<Partial<Record<HabilidadeEnum, TrocaAtributo>>> = {
    [H.ESTILO_LIVRE]: { novo: DESTREZA, noLugarDe: [LUTA, PONTARIA] },
    [H.FISICA_APLICADA]: { novo: INTELECTO, noLugarDe: [LUTA, PONTARIA] },
    [H.JOGO_DE_CORPO]: { novo: VIGOR, noLugarDe: [LUTA] },
};

// As habilidades que somam um dado de dano: sempre, ou só quando o jogador escolhe o dado de dano
// no lugar do bônus no teste.
export const DADOS_DANO: Readonly<Partial<Record<HabilidadeEnum, "SEMPRE" | "ESCOLHA">>> = {
    [H.ABRIR_CABECAS]: "SEMPRE",
    [H.REFORCO]: "SEMPRE",
    [H.CLASSIFICACAO_DE_CAMPO]: "SEMPRE",
    [H.EXTRAIR_POTENCIAL]: "SEMPRE",
    [H.NA_BASE_DO_ODIO]: "ESCOLHA",
    [H.ANALISE_TATICA]: "ESCOLHA",
};
