import { NIVEIS_AGENTE } from "../atributos";
import { ARQUETIPOS, ehExperimento, obterClasseOrigem, type FormacaoDto } from "../classes";
import {
    GrupoHabilidadeEnum, HabilidadeEnum, MelhoriaNivelEnum, type ArquetipoEnum, type ClasseEnum,
} from "../enums";
import { HABILIDADES } from "./habilidades.dados";
import type { HabilidadesValidarDto } from "./habilidades.dtos";

/** De onde a habilidade é, do ponto de vista de um agente. */
type CamadaHabilidade = "PROPRIA" | "GERAL" | "OUTRA";

/** Quantas de cada camada uma melhoria aceita: [próprias, gerais, outras]. */
type Composicao = readonly [proprias: number, gerais: number, outras: number];

/**
 * O que cada melhoria pode virar, já com as trocas: uma de classe vale duas gerais, e a
 * Fortificação vale uma de classe ou duas gerais.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Níveis e Melhorias de Agente".
 */
const COMPOSICOES: Readonly<Record<MelhoriaNivelEnum, readonly Composicao[]>> = {
    [MelhoriaNivelEnum.INICIAL]: [[2, 0, 0], [0, 4, 0], [1, 2, 0]],
    [MelhoriaNivelEnum.CLASSE_OU_ARQUETIPO]: [[1, 0, 0], [0, 2, 0]],
    [MelhoriaNivelEnum.GERAL]: [[0, 1, 0]],
    [MelhoriaNivelEnum.OUTRA_CLASSE_OU_ARQUETIPO]: [[0, 0, 1]],
    [MelhoriaNivelEnum.FORTIFICACAO]: [[0, 0, 0], [1, 0, 0], [0, 2, 0]],
};

/** Habilidade inicial do arquétipo ou do Experimento. O agente a tem sem escolher. */
export function obterHabilidadeInicial({ classe, arquetipo }: FormacaoDto): HabilidadeEnum {
    const grupo = (arquetipo ?? classe) as string;
    const inicial = Object.values(HabilidadeEnum).find((habilidade) =>
        HABILIDADES[habilidade].inicial
        && (HABILIDADES[habilidade].grupo as string) === grupo);
    if (!inicial) throw new RangeError("A formação não tem habilidade inicial.");
    return inicial;
}

/**
 * Camada de uma habilidade para um agente; `null` quando ele nunca a pode ter: arquétipo de outra
 * classe, subclasse que não é a dele ou a inicial de alguém.
 */
export function obterCamadaHabilidade(
    habilidade: HabilidadeEnum, { classe, arquetipo }: FormacaoDto,
): CamadaHabilidade | null {
    const { grupo, inicial } = HABILIDADES[habilidade];
    if (inicial) return null;
    if (grupo === GrupoHabilidadeEnum.GERAL) return "GERAL";
    const origem = obterClasseOrigem(classe);
    const nome: string = grupo;
    const proprios: readonly (string | undefined)[] = [origem, classe, arquetipo];
    if (proprios.includes(nome)) return "PROPRIA";
    if (nome in ARQUETIPOS) {
        return ARQUETIPOS[nome as ArquetipoEnum].classe === origem ? "OUTRA" : null;
    }
    return ehExperimento(nome as ClasseEnum) ? null : "OUTRA";
}

/** Habilidades que o agente pode escolher numa melhoria, já com as trocas. */
export function listarHabilidadesDisponiveis(
    melhoria: MelhoriaNivelEnum, formacao: FormacaoDto,
): readonly HabilidadeEnum[] {
    const camadas: readonly CamadaHabilidade[] = ["PROPRIA", "GERAL", "OUTRA"];
    const aceitas = camadas.filter((_, indice) =>
        COMPOSICOES[melhoria].some((composicao) => composicao[indice] > 0));
    return Object.values(HabilidadeEnum).filter((habilidade) => {
        const camada = obterCamadaHabilidade(habilidade, formacao);
        return camada !== null && aceitas.includes(camada);
    });
}

/** Quantas Fortificações de Personalidade o agente tem: as dos Níveis 7 e 14 que não trocou. */
export function contarFortificacoes(
    { nivel, escolhas }: Pick<HabilidadesValidarDto, "nivel" | "escolhas">,
): number {
    return NIVEIS_AGENTE.slice(0, nivel + 1).filter((linha) =>
        linha.melhoria === MelhoriaNivelEnum.FORTIFICACAO
        && !escolhas.some((escolha) =>
            escolha.nivel === linha.nivel && escolha.habilidades.length > 0)).length;
}

/**
 * Confere as habilidades escolhidas, Nível a Nível. Devolve os problemas em texto; vazio quando
 * está certa.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Níveis e Melhorias de Agente".
 */
export function validarHabilidades(dto: HabilidadesValidarDto): readonly string[] {
    const problemas: string[] = [];
    for (const { nivel, melhoria } of NIVEIS_AGENTE.slice(0, dto.nivel + 1)) {
        const contagem = { PROPRIA: 0, GERAL: 0, OUTRA: 0 };
        const escolhidas = dto.escolhas.filter((escolha) => escolha.nivel === nivel)
            .flatMap(({ habilidades }) => habilidades);
        for (const habilidade of escolhidas) {
            const camada = obterCamadaHabilidade(habilidade, dto);
            if (camada) contagem[camada]++;
            else problemas.push(`O agente não pode ter ${HABILIDADES[habilidade].nome}.`);
        }
        const cabe = COMPOSICOES[melhoria].some(([proprias, gerais, outras]) =>
            contagem.PROPRIA === proprias && contagem.GERAL === gerais
            && contagem.OUTRA === outras);
        if (!cabe) problemas.push(`As habilidades do Nível ${nivel} não fecham com a melhoria.`);
    }
    if (dto.escolhas.some(({ nivel }) => nivel > dto.nivel)) {
        problemas.push(`Há habilidade de um Nível acima do ${dto.nivel}.`);
    }
    const todas = dto.escolhas.flatMap(({ habilidades }) => habilidades);
    const repetidas = todas.filter((item, indice) => todas.indexOf(item) !== indice);
    for (const repetida of new Set(repetidas)) {
        problemas.push(`${HABILIDADES[repetida].nome} foi escolhida mais de uma vez.`);
    }
    return problemas;
}
