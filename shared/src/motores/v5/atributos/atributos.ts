import { dividirParaBaixo, montarContaLivre } from "../comum";
import { AtributoEnum, type MelhoriaNivelEnum } from "../enums";
import type {
    AtributosCriacaoValidarDto, AtributosDto, AtributosNivelValidarDto, PontosAtributoContarDto,
    PontosAtributoDto,
} from "./atributos.dtos";
import { NIVEIS_AGENTE } from "./niveis.dados";

/** Todos os atributos, na ordem do livro. */
export const ATRIBUTOS: readonly AtributoEnum[] = Object.values(AtributoEnum);

export const NOME_ATRIBUTO: Readonly<Record<AtributoEnum, string>> = {
    [AtributoEnum.DESTREZA]: "Destreza",
    [AtributoEnum.INTELECTO]: "Intelecto",
    [AtributoEnum.FORCA]: "Força",
    [AtributoEnum.MEDICINA]: "Medicina",
    [AtributoEnum.LUTA]: "Luta",
    [AtributoEnum.SENTIDOS]: "Sentidos",
    [AtributoEnum.PONTARIA]: "Pontaria",
    [AtributoEnum.SOCIAL]: "Social",
    [AtributoEnum.VIGOR]: "Vigor",
    [AtributoEnum.VONTADE]: "Vontade",
};

export const ATRIBUTOS_FISICOS: readonly AtributoEnum[] = [
    AtributoEnum.DESTREZA, AtributoEnum.FORCA, AtributoEnum.LUTA, AtributoEnum.PONTARIA,
    AtributoEnum.VIGOR,
];
export const ATRIBUTOS_MENTAIS: readonly AtributoEnum[] = [
    AtributoEnum.INTELECTO, AtributoEnum.MEDICINA, AtributoEnum.SENTIDOS, AtributoEnum.SOCIAL,
    AtributoEnum.VONTADE,
];

/** Pontos livres da criação, sem contar o ponto base de cada atributo e o bônus do arquétipo. */
export const PONTOS_LIVRES_CRIACAO = 4;
export const TETO_MAIOR_ATRIBUTO_CRIACAO = 3;
export const TETO_DEMAIS_ATRIBUTOS_CRIACAO = 2;
export const TETO_ATRIBUTO = 6;
/** Pontos de atributo que uma Maestria custa. */
export const CUSTO_MAESTRIA = 2;

function somarPontos(atributos: AtributosDto): number {
    return ATRIBUTOS.reduce((total, atributo) => total + atributos[atributo], 0);
}

/** "Falta distribuir 2 pontos da criação." ou "1 ponto a mais que os dos Níveis." */
function descreverSobra(sobra: number, origem: string): string {
    const pontos = `${Math.abs(sobra)} ${Math.abs(sobra) === 1 ? "ponto" : "pontos"}`;
    return sobra > 0
        ? `Falta distribuir ${pontos} ${origem}.` : `${pontos} a mais que os ${origem}.`;
}

/**
 * Dados de teste de um atributo: 1 + Atributo ÷ 2, só de 1 para cima. De 0 para baixo, a
 * quantidade de dados é o próprio atributo.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Atributos" e "Testes".
 */
export function converterAtributoEmDados(atributo: number): number {
    return atributo >= 1 ? 1 + dividirParaBaixo(atributo, 2) : atributo;
}

/** Pontos de atributo ganhos do Nível 1 até o Nível dado. */
export function calcularPontosAtributo(nivel: number): number {
    return NIVEIS_AGENTE.slice(1, nivel + 1)
        .reduce((total, linha) => total + linha.pontosAtributo, 0);
}

/** Quantas vezes a melhoria apareceu do Nível 1 até o Nível dado. */
export function contarMelhorias(nivel: number, melhoria: MelhoriaNivelEnum): number {
    return NIVEIS_AGENTE.slice(1, nivel + 1).filter((linha) => linha.melhoria === melhoria).length;
}

/** Se os atributos cabem nos limites da criação: um até 3, e os demais, até 2. */
export function cabeNaCriacao(atributos: AtributosDto): boolean {
    const [maior, segundo] = ATRIBUTOS.map((atributo) => atributos[atributo])
        .sort((primeiro, outro) => outro - primeiro);
    return maior <= TETO_MAIOR_ATRIBUTO_CRIACAO && segundo <= TETO_DEMAIS_ATRIBUTOS_CRIACAO;
}

/**
 * Confere a distribuição da criação. Devolve os problemas em texto; vazio quando está certa.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Atributos".
 */
export function validarAtributosCriacao(dto: AtributosCriacaoValidarDto): readonly string[] {
    const { atributos, bonus } = dto;
    const problemas: string[] = [];
    const esperado = ATRIBUTOS.length + PONTOS_LIVRES_CRIACAO + bonus.length
        + (dto.pontosExtras ?? 0);
    const soma = somarPontos(atributos);
    if (soma !== esperado) problemas.push(descreverSobra(esperado - soma, "da criação"));

    if (!cabeNaCriacao(atributos)) {
        problemas.push("Na criação, um atributo vai até 3, e os demais, até 2.");
    }
    if (ATRIBUTOS.some((atributo) => atributos[atributo] < 0)) {
        problemas.push("Na criação, nenhum atributo fica abaixo de 0.");
    }
    if (ATRIBUTOS.filter((atributo) => atributos[atributo] === 0).length > 1) {
        problemas.push("Só um atributo pode ser zerado na criação.");
    }
    return problemas;
}

/**
 * Confere os pontos gastos depois da criação: teto 6 e a soma dos Níveis, com a Maestria valendo 2
 * pontos.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Atributos", "Maestrias" e "Níveis e Melhorias de Agente".
 */
export function validarAtributosNivel(dto: AtributosNivelValidarDto): readonly string[] {
    const problemas: string[] = [];
    if (ATRIBUTOS.some((atributo) => dto.atributos[atributo] > TETO_ATRIBUTO)) {
        problemas.push(`Nenhum atributo passa de ${TETO_ATRIBUTO}.`);
    }
    if (ATRIBUTOS.some((atributo) => dto.atributos[atributo] < dto.criacao[atributo])) {
        problemas.push("Um atributo está abaixo do valor da criação.");
    }
    const gastos = somarPontos(dto.atributos) - somarPontos(dto.criacao)
        + (dto.temMaestria ? CUSTO_MAESTRIA : 0);
    const ganhos = calcularPontosAtributo(dto.nivel);
    if (gastos !== ganhos) {
        problemas.push(descreverSobra(ganhos - gastos, "dos Níveis"));
    }
    return problemas;
}

/**
 * Pontos que o agente distribuiu contra os que tem: os 10 atributos em 1, os livres e os bônus da
 * criação, os herdados e os ganhos de cada Nível, menos a Maestria.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Atributos", "Maestrias", "Níveis e Melhorias de Agente",
 * "Sair da Fundação" e "Tornar-se Funcionário".
 */
export function contarPontosAtributo(dto: PontosAtributoContarDto): PontosAtributoDto {
    return {
        usados: somarPontos(dto.atributos),
        previstos: montarContaLivre([
            { origem: "1 em cada atributo", valor: ATRIBUTOS.length },
            { origem: "Pontos livres da criação", valor: PONTOS_LIVRES_CRIACAO },
            { origem: "Classe", valor: dto.bonusCriacao },
            { origem: "Treinamento", valor: dto.herdados.treinamento },
            { origem: "Instrutor de Esquadrão", valor: dto.herdados.instrutor },
            { origem: "Níveis", valor: calcularPontosAtributo(dto.nivel) },
            { origem: "Maestria", valor: dto.temMaestria ? -CUSTO_MAESTRIA : 0 },
        ].filter(({ valor }) => valor !== 0)),
        acimaDoTeto: ATRIBUTOS.filter((atributo) => dto.atributos[atributo] > TETO_ATRIBUTO),
    };
}
