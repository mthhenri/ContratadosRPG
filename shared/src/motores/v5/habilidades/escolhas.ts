import { NIVEIS_AGENTE } from "../atributos";
import { ARQUETIPOS, ehExperimento, obterClasseOrigem, type FormacaoDto } from "../classes";
import {
    GrupoHabilidadeEnum, HabilidadeEnum, MelhoriaNivelEnum, type ArquetipoEnum, type ClasseEnum,
} from "../enums";
import { HABILIDADES } from "./habilidades.dados";
import type {
    CamadaHabilidade, HabilidadesValidarDto, MelhoriaConferidaDto, NivelHabilidadeEscolherDto,
} from "./habilidades.dtos";

const CAMADAS: readonly CamadaHabilidade[] = ["PROPRIA", "GERAL", "OUTRA"];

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
    const aceitas = CAMADAS.filter((_, indice) =>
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
            escolha.nivel === linha.nivel
            && escolha.habilidades.length + (escolha.personalizadas ?? 0) > 0)).length;
}

/**
 * Como está cada Nível: se a melhoria fechou, o que falta e de onde ainda pode vir. Habilidade
 * inventada na mesa fecha o Nível em que entrou, porque quem decide o que ela vale é o Mestre.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Níveis e Melhorias de Agente".
 */
export function conferirMelhorias(dto: HabilidadesValidarDto): readonly MelhoriaConferidaDto[] {
    return NIVEIS_AGENTE.slice(0, dto.nivel + 1).map(({ nivel, melhoria }) => {
        const doNivel = dto.escolhas.filter((escolha) => escolha.nivel === nivel);
        const camadas = doNivel.flatMap(({ habilidades }) =>
            habilidades.map((habilidade) => obterCamadaHabilidade(habilidade, dto)));
        const contagem = CAMADAS.map((camada) => camadas.filter((item) => item === camada).length);
        const possiveis = COMPOSICOES[melhoria].filter((composicao) =>
            composicao.every((quantas, indice) => quantas >= contagem[indice]));
        const fechou = doNivel.some(({ personalizadas }) => personalizadas)
            || possiveis.some((composicao) =>
                composicao.every((quantas, indice) => quantas === contagem[indice]));
        const somar = (quantas: readonly number[]) => quantas.reduce((soma, uma) => soma + uma, 0);
        return {
            nivel, melhoria,
            faltam: fechou || possiveis.length === 0
                ? 0 : Math.min(...possiveis.map(somar)) - somar(contagem),
            situacao: fechou ? "FECHADA" : possiveis.length > 0 ? "FALTA" : "SOBRA",
            cabem: CAMADAS.filter((_, indice) =>
                possiveis.some((composicao) => composicao[indice] > contagem[indice])),
        };
    });
}

/**
 * Em que Nível uma habilidade nova entra: o primeiro a que ela falta sem troca ou, se não houver, o
 * primeiro que a aceita como troca. A Fortificação nunca é trocada sozinha. `null` quando não cabe.
 */
export function escolherNivelHabilidade(dto: NivelHabilidadeEscolherDto): number | null {
    const camada = obterCamadaHabilidade(dto.habilidade, dto);
    if (!camada) return null;
    const abertos = conferirMelhorias(dto).filter(({ situacao, cabem }) =>
        situacao === "FALTA" && cabem.includes(camada));
    const semTroca = abertos.find(({ melhoria }) =>
        COMPOSICOES[melhoria][0][CAMADAS.indexOf(camada)] > 0);
    return (semTroca ?? abertos[0])?.nivel ?? null;
}

/**
 * Confere as habilidades escolhidas, Nível a Nível. Devolve os problemas em texto; vazio quando
 * está certa.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Níveis e Melhorias de Agente".
 */
export function validarHabilidades(dto: HabilidadesValidarDto): readonly string[] {
    const problemas: string[] = [];
    for (const { nivel, situacao } of conferirMelhorias(dto)) {
        const escolhidas = dto.escolhas.filter((escolha) => escolha.nivel === nivel)
            .flatMap(({ habilidades }) => habilidades);
        for (const habilidade of escolhidas) {
            if (obterCamadaHabilidade(habilidade, dto)) continue;
            problemas.push(`O agente não pode ter ${HABILIDADES[habilidade].nome}.`);
        }
        if (situacao !== "FECHADA") {
            problemas.push(`As habilidades do Nível ${nivel} não fecham com a melhoria.`);
        }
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
