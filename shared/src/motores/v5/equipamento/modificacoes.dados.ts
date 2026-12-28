import { CategoriaItemEnum, ModificacaoEnum } from "../enums";
import type { ModificacaoDefinicaoDto } from "./equipamento.dtos";

export const NOME_MODIFICACAO: Readonly<Record<ModificacaoEnum, string>> = {
    [ModificacaoEnum.PESADA]: "Pesada",
    [ModificacaoEnum.REFORCADA]: "Reforçada",
    [ModificacaoEnum.LETAL]: "Letal",
    [ModificacaoEnum.PLASMA]: "Plasma",
    [ModificacaoEnum.EXPLOSIVA]: "Explosiva",
    [ModificacaoEnum.ACIDA]: "Ácida",
    [ModificacaoEnum.CRIOGENICA]: "Criogênica",
    [ModificacaoEnum.GALVANICA]: "Galvânica",
    [ModificacaoEnum.SANGRAMENTO]: "Sangramento",
    [ModificacaoEnum.VENENOSA]: "Venenosa",
    [ModificacaoEnum.FERVENTE]: "Fervente",
    [ModificacaoEnum.CAUSTICA]: "Cáustica",
    [ModificacaoEnum.ATORDOANTE]: "Atordoante",
    [ModificacaoEnum.ELETRIFICADA]: "Eletrificada",
    [ModificacaoEnum.AKIMBO]: "Akimbo",
    [ModificacaoEnum.BALANCEADA]: "Balanceada",
    [ModificacaoEnum.EMPUNHADURA_SOFISTICADA]: "Empunhadura Sofisticada",
    [ModificacaoEnum.LACERANTE]: "Lacerante",
    [ModificacaoEnum.TATICA]: "Tática",
    [ModificacaoEnum.VELOZ]: "Veloz",
    [ModificacaoEnum.FURTIVA]: "Furtiva",
    [ModificacaoEnum.POTENTE]: "Potente",
    [ModificacaoEnum.DETONANTE]: "Detonante",
    [ModificacaoEnum.ESTILHACOS]: "Estilhaços",
    [ModificacaoEnum.ATORDOAMENTO]: "Atordoamento",
    [ModificacaoEnum.ADESIVA]: "Adesiva",
    [ModificacaoEnum.AERODINAMICA]: "Aerodinâmica",
    [ModificacaoEnum.ESTABILIZADA]: "Estabilizada",
    [ModificacaoEnum.PERSISTENTE]: "Persistente",
    [ModificacaoEnum.POSICIONAVEL]: "Posicionável",
    [ModificacaoEnum.POTENCIA]: "Potência",
    [ModificacaoEnum.CALIBRE]: "Calibre",
    [ModificacaoEnum.MIRA_LASER]: "Mira Laser",
    [ModificacaoEnum.MIRA_DOT]: "Mira Dot",
    [ModificacaoEnum.ALCANCE]: "Alcance",
    [ModificacaoEnum.SILENCIADA]: "Silenciada",
    [ModificacaoEnum.INSTAVEL]: "Instável",
    [ModificacaoEnum.POLVORA_DENSA]: "Pólvora Densa",
    [ModificacaoEnum.MUNICAO_EXTRA]: "Munição Extra",
    [ModificacaoEnum.INCENDIARIA]: "Incendiária",
    [ModificacaoEnum.PONTA_OCA]: "Ponta Oca",
    [ModificacaoEnum.TOXICA]: "Tóxica",
    [ModificacaoEnum.CONGELANTE]: "Congelante",
    [ModificacaoEnum.SUPRESSORA]: "Supressora",
    [ModificacaoEnum.SELANTE]: "Selante",
    [ModificacaoEnum.PERFURANTE]: "Perfurante",
    [ModificacaoEnum.BLINDADA]: "Blindada",
    [ModificacaoEnum.REVESTIDA]: "Revestida",
    [ModificacaoEnum.HAZMAT]: "Hazmat",
    [ModificacaoEnum.ANTIBOMBAS]: "Antibombas",
    [ModificacaoEnum.AJUSTADA]: "Ajustada",
    [ModificacaoEnum.REVESTIMENTO_COGNITIVO]: "Revestimento Cognitivo",
    [ModificacaoEnum.SINTONIZADOR_NEURAL]: "Sintonizador Neural",
    [ModificacaoEnum.CAMUFLADA]: "Camuflada",
    [ModificacaoEnum.ISOLANTE]: "Isolante",
    [ModificacaoEnum.DISFARCADA]: "Disfarçada",
    [ModificacaoEnum.COMBATIVO]: "Combativo",
    [ModificacaoEnum.ARREMESSO]: "Arremesso",
    [ModificacaoEnum.ESPINHOS]: "Espinhos",
    [ModificacaoEnum.FAZ_PARTE]: "Faz Parte",
    [ModificacaoEnum.COMPARTIMENTOS_EXTRAS]: "Compartimentos Extras",
    [ModificacaoEnum.CAMADAS_EXTRAS]: "Camadas Extras",
    [ModificacaoEnum.BOLSO_TATICO]: "Bolso Tático",
    [ModificacaoEnum.COMPARTIMENTO_MEDICO]: "Compartimento Médico",
    [ModificacaoEnum.COMPARTIMENTO_OPERACIONAL]: "Compartimento Operacional",
};

/** Modificações de uma categoria, com os empilhamentos e os bloqueios dela. */
export type ModificacoesCategoriaDto =
    Readonly<Partial<Record<ModificacaoEnum, ModificacaoDefinicaoDto>>>;

/** `■■□` é `inicial` 2 e `maximo` 3. */
function definir(
    inicial: number, maximo: number, bloqueia: readonly ModificacaoEnum[] = [],
): ModificacaoDefinicaoDto {
    return { inicial, maximo, bloqueia };
}

/**
 * Modificações por categoria. A troca de tipo bloqueia as outras trocas da mesma categoria.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Modificações" e as listas de cada categoria.
 */
export const MODIFICACOES: Readonly<Record<CategoriaItemEnum, ModificacoesCategoriaDto>> = {
    [CategoriaItemEnum.CORPO_A_CORPO]: {
        [ModificacaoEnum.PESADA]: definir(2, 3, [
            ModificacaoEnum.TATICA, ModificacaoEnum.VELOZ, ModificacaoEnum.FURTIVA,
        ]),
        [ModificacaoEnum.REFORCADA]: definir(1, 3),
        [ModificacaoEnum.LETAL]: definir(1, 3),
        [ModificacaoEnum.PLASMA]: definir(2, 3, [
            ModificacaoEnum.EXPLOSIVA, ModificacaoEnum.ACIDA, ModificacaoEnum.CRIOGENICA,
            ModificacaoEnum.GALVANICA, ModificacaoEnum.FURTIVA,
        ]),
        [ModificacaoEnum.EXPLOSIVA]: definir(2, 3, [
            ModificacaoEnum.PLASMA, ModificacaoEnum.ACIDA, ModificacaoEnum.CRIOGENICA,
            ModificacaoEnum.GALVANICA, ModificacaoEnum.FURTIVA,
        ]),
        [ModificacaoEnum.ACIDA]: definir(2, 3, [
            ModificacaoEnum.PLASMA, ModificacaoEnum.EXPLOSIVA, ModificacaoEnum.CRIOGENICA,
            ModificacaoEnum.GALVANICA,
        ]),
        [ModificacaoEnum.CRIOGENICA]: definir(2, 3, [
            ModificacaoEnum.PLASMA, ModificacaoEnum.EXPLOSIVA, ModificacaoEnum.ACIDA,
            ModificacaoEnum.GALVANICA,
        ]),
        [ModificacaoEnum.GALVANICA]: definir(2, 3, [
            ModificacaoEnum.PLASMA, ModificacaoEnum.EXPLOSIVA, ModificacaoEnum.ACIDA,
            ModificacaoEnum.CRIOGENICA,
        ]),
        [ModificacaoEnum.SANGRAMENTO]: definir(1, 3),
        [ModificacaoEnum.VENENOSA]: definir(1, 3),
        [ModificacaoEnum.FERVENTE]: definir(1, 3),
        [ModificacaoEnum.CAUSTICA]: definir(1, 3),
        [ModificacaoEnum.ATORDOANTE]: definir(1, 3),
        [ModificacaoEnum.ELETRIFICADA]: definir(1, 3),
        [ModificacaoEnum.AKIMBO]: definir(1, 1),
        [ModificacaoEnum.BALANCEADA]: definir(1, 1),
        [ModificacaoEnum.EMPUNHADURA_SOFISTICADA]: definir(1, 3),
        [ModificacaoEnum.LACERANTE]: definir(1, 3),
        [ModificacaoEnum.TATICA]: definir(1, 1, [
            ModificacaoEnum.PESADA,
        ]),
        [ModificacaoEnum.VELOZ]: definir(1, 2, [
            ModificacaoEnum.PESADA,
        ]),
        [ModificacaoEnum.FURTIVA]: definir(1, 2, [
            ModificacaoEnum.PESADA, ModificacaoEnum.PLASMA, ModificacaoEnum.EXPLOSIVA,
        ]),
    },
    [CategoriaItemEnum.EXPLOSIVO]: {
        [ModificacaoEnum.POTENTE]: definir(1, 3),
        [ModificacaoEnum.DETONANTE]: definir(1, 3),
        [ModificacaoEnum.ESTILHACOS]: definir(2, 3),
        [ModificacaoEnum.ATORDOAMENTO]: definir(1, 3),
        [ModificacaoEnum.CAUSTICA]: definir(1, 3),
        [ModificacaoEnum.ADESIVA]: definir(1, 3, [
            ModificacaoEnum.POSICIONAVEL,
        ]),
        [ModificacaoEnum.AERODINAMICA]: definir(1, 3, [
            ModificacaoEnum.POSICIONAVEL,
        ]),
        [ModificacaoEnum.ESTABILIZADA]: definir(1, 3),
        [ModificacaoEnum.PERSISTENTE]: definir(1, 2),
        [ModificacaoEnum.POSICIONAVEL]: definir(1, 3, [
            ModificacaoEnum.ADESIVA, ModificacaoEnum.AERODINAMICA,
        ]),
    },
    [CategoriaItemEnum.ARMA_DE_FOGO]: {
        [ModificacaoEnum.POTENCIA]: definir(2, 3),
        [ModificacaoEnum.CALIBRE]: definir(1, 3),
        [ModificacaoEnum.PLASMA]: definir(2, 3, [
            ModificacaoEnum.EXPLOSIVA, ModificacaoEnum.ACIDA, ModificacaoEnum.ESTILHACOS,
            ModificacaoEnum.SILENCIADA, ModificacaoEnum.FURTIVA,
        ]),
        [ModificacaoEnum.EXPLOSIVA]: definir(2, 3, [
            ModificacaoEnum.PLASMA, ModificacaoEnum.ACIDA, ModificacaoEnum.ESTILHACOS,
            ModificacaoEnum.SILENCIADA, ModificacaoEnum.FURTIVA,
        ]),
        [ModificacaoEnum.ACIDA]: definir(2, 3, [
            ModificacaoEnum.PLASMA, ModificacaoEnum.EXPLOSIVA, ModificacaoEnum.ESTILHACOS,
        ]),
        [ModificacaoEnum.ESTILHACOS]: definir(2, 3, [
            ModificacaoEnum.PLASMA, ModificacaoEnum.EXPLOSIVA, ModificacaoEnum.ACIDA,
        ]),
        [ModificacaoEnum.AKIMBO]: definir(1, 1),
        [ModificacaoEnum.MIRA_LASER]: definir(1, 1),
        [ModificacaoEnum.MIRA_DOT]: definir(1, 3),
        [ModificacaoEnum.ALCANCE]: definir(2, 2),
        [ModificacaoEnum.TATICA]: definir(1, 1),
        [ModificacaoEnum.SILENCIADA]: definir(1, 1, [
            ModificacaoEnum.PLASMA, ModificacaoEnum.EXPLOSIVA,
        ]),
        [ModificacaoEnum.FURTIVA]: definir(1, 2, [
            ModificacaoEnum.PLASMA, ModificacaoEnum.EXPLOSIVA,
        ]),
    },
    [CategoriaItemEnum.MUNICAO]: {
        [ModificacaoEnum.INSTAVEL]: definir(1, 3, [
            ModificacaoEnum.POLVORA_DENSA,
        ]),
        [ModificacaoEnum.POLVORA_DENSA]: definir(1, 3, [
            ModificacaoEnum.INSTAVEL,
        ]),
        [ModificacaoEnum.MUNICAO_EXTRA]: definir(2, 3),
        [ModificacaoEnum.INCENDIARIA]: definir(1, 3),
        [ModificacaoEnum.PONTA_OCA]: definir(1, 3),
        [ModificacaoEnum.TOXICA]: definir(1, 3),
        [ModificacaoEnum.CAUSTICA]: definir(1, 3),
        [ModificacaoEnum.ATORDOANTE]: definir(1, 3),
        [ModificacaoEnum.ELETRIFICADA]: definir(1, 3),
        [ModificacaoEnum.CONGELANTE]: definir(1, 3),
        [ModificacaoEnum.SUPRESSORA]: definir(2, 3),
        [ModificacaoEnum.SELANTE]: definir(1, 3),
        [ModificacaoEnum.PERFURANTE]: definir(1, 3),
    },
    [CategoriaItemEnum.PROTECAO]: {
        [ModificacaoEnum.BLINDADA]: definir(2, 3, [
            ModificacaoEnum.REVESTIDA, ModificacaoEnum.AJUSTADA, ModificacaoEnum.CAMUFLADA,
        ]),
        [ModificacaoEnum.REVESTIDA]: definir(1, 3, [
            ModificacaoEnum.BLINDADA, ModificacaoEnum.CAMUFLADA,
        ]),
        [ModificacaoEnum.HAZMAT]: definir(1, 3),
        [ModificacaoEnum.ANTIBOMBAS]: definir(1, 3),
        [ModificacaoEnum.AJUSTADA]: definir(2, 3, [
            ModificacaoEnum.BLINDADA,
        ]),
        [ModificacaoEnum.REVESTIMENTO_COGNITIVO]: definir(1, 3),
        [ModificacaoEnum.SINTONIZADOR_NEURAL]: definir(1, 2),
        [ModificacaoEnum.CAMUFLADA]: definir(1, 3, [
            ModificacaoEnum.BLINDADA, ModificacaoEnum.REVESTIDA,
        ]),
    },
    [CategoriaItemEnum.ESCUDO]: {
        [ModificacaoEnum.AKIMBO]: definir(1, 1),
        [ModificacaoEnum.BLINDADA]: definir(2, 3, [
            ModificacaoEnum.REVESTIDA, ModificacaoEnum.DISFARCADA, ModificacaoEnum.AJUSTADA,
        ]),
        [ModificacaoEnum.REVESTIDA]: definir(1, 3, [
            ModificacaoEnum.BLINDADA, ModificacaoEnum.DISFARCADA,
        ]),
        [ModificacaoEnum.ANTIBOMBAS]: definir(1, 3),
        [ModificacaoEnum.ISOLANTE]: definir(1, 3),
        [ModificacaoEnum.DISFARCADA]: definir(1, 3, [
            ModificacaoEnum.BLINDADA, ModificacaoEnum.REVESTIDA, ModificacaoEnum.ESPINHOS,
        ]),
        [ModificacaoEnum.AJUSTADA]: definir(2, 2, [
            ModificacaoEnum.BLINDADA,
        ]),
        [ModificacaoEnum.COMBATIVO]: definir(1, 1),
        [ModificacaoEnum.ARREMESSO]: definir(1, 2),
        [ModificacaoEnum.ESPINHOS]: definir(1, 3, [
            ModificacaoEnum.DISFARCADA,
        ]),
    },
    [CategoriaItemEnum.EXOTICO]: {
        [ModificacaoEnum.FAZ_PARTE]: definir(2, 2),
    },
    [CategoriaItemEnum.ARMAZENAMENTO]: {
        [ModificacaoEnum.COMPARTIMENTOS_EXTRAS]: definir(1, 3),
        [ModificacaoEnum.CAMADAS_EXTRAS]: definir(1, 3),
        [ModificacaoEnum.BOLSO_TATICO]: definir(1, 3),
        [ModificacaoEnum.COMPARTIMENTO_MEDICO]: definir(2, 2),
        [ModificacaoEnum.COMPARTIMENTO_OPERACIONAL]: definir(2, 2),
    },
    [CategoriaItemEnum.OPERACIONAL]: {},
    [CategoriaItemEnum.MEDICINAL]: {},
};
