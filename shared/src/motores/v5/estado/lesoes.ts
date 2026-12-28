import { ATRIBUTOS_FISICOS, ATRIBUTOS_MENTAIS } from "../atributos";
import { montarConta, type BonusDto, type ContaDto } from "../comum";
import {
    type AtributoEnum, DesvantagemProteseEnum, GrauLesaoEnum, NumeroAgenteEnum, TipoProteseEnum,
} from "../enums";
import type {
    AtributoCalcularDto, EfeitoLesaoDto, LesaoDto, LesaoGolpeCalcularDto, ProteseCustoCalcularDto,
} from "./estado.dtos";

const { LEVE, GRAVE, MORTAL } = GrauLesaoEnum;
const { REPARO, CONVERSAO } = TipoProteseEnum;

/** Do menor para o maior. */
export const GRAUS_LESAO: readonly GrauLesaoEnum[] = Object.values(GrauLesaoEnum);
/** Com este tanto de Mortais ativas, o agente fica Incapacitado. */
export const LIMITE_LESOES_MORTAIS = 3;
/** Peso que a prótese Pesada ocupa no inventário, pelo grau da lesão (autor, 28/12/2026). */
export const PESO_PROTESE_PESADA: Readonly<Record<GrauLesaoEnum, number>> = {
    [LEVE]: 1, [GRAVE]: 2, [MORTAL]: 3,
};
export const NOME_LESAO: Readonly<Record<GrauLesaoEnum, string>> = {
    [LEVE]: "Lesão Leve", [GRAVE]: "Lesão Grave", [MORTAL]: "Lesão Mortal",
};
/** O que cada grau faz, sem prótese. */
export const EFEITO_LESAO: Readonly<Record<GrauLesaoEnum, string>> = {
    [LEVE]: "−1 dado nos testes do atributo.",
    [GRAVE]: "−3 nos testes do atributo.",
    [MORTAL]: "−2 pontos no atributo e uma Perda, que o Mestre narra.",
};
export const NOME_PROTESE: Readonly<Record<TipoProteseEnum, string>> = {
    [REPARO]: "Reparo", [CONVERSAO]: "Conversão",
};
/** Fonte: docs/core/sistema-v5.0.0.md — "Próteses e Neuropróteses". */
export const DESVANTAGENS_PROTESE: Readonly<Record<DesvantagemProteseEnum, {
    readonly nome: string; readonly efeito: string;
}>> = {
    [DesvantagemProteseEnum.PESADA]: {
        nome: "Pesada", efeito: "Ocupa inventário: 1 na Leve, 2 na Grave e 3 na Mortal.",
    },
    [DesvantagemProteseEnum.RUIDOSA]: {
        nome: "Ruidosa",
        efeito: "−1 dado em Destreza para entrar em furtivo, e 1 de Ruído por rodada.",
    },
    [DesvantagemProteseEnum.EXIGENTE]: {
        nome: "Exigente", efeito: "−1 no limite de gasto.",
    },
    [DesvantagemProteseEnum.QUEBRADICA]: {
        nome: "Quebradiça", efeito: "Pode ser Quebrada, e aí a lesão volta inteira.",
    },
};
/** O que a prótese Ruidosa tira de Destreza no furtivo e soma de Ruído por rodada. */
export const PROTESE_RUIDOSA = { dados: -1, ruidoPorRodada: 1 } as const;

const SEM_EFEITO: EfeitoLesaoDto = { dados: 0, valor: 0, pontos: 0, perda: false };
const EFEITO_POR_GRAU: Readonly<Record<GrauLesaoEnum, EfeitoLesaoDto>> = {
    [LEVE]: { ...SEM_EFEITO, dados: -1 },
    [GRAVE]: { ...SEM_EFEITO, valor: -3 },
    [MORTAL]: { ...SEM_EFEITO, pontos: -2, perda: true },
};

const CUSTO_PROTESE: Readonly<Record<TipoProteseEnum, Record<GrauLesaoEnum, number | null>>> = {
    [REPARO]: { [LEVE]: null, [GRAVE]: 1500, [MORTAL]: 3000 },
    [CONVERSAO]: { [LEVE]: 1000, [GRAVE]: 2500, [MORTAL]: 5000 },
};
const DESCONTO_CIRURGIAO = 100;

/**
 * Lesão que um golpe causa, ou `null`: 1×, 1,5× e 2× a Vida máxima do momento.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Lesões".
 */
export function calcularLesaoGolpe(
    { dano, vidaMaxima }: LesaoGolpeCalcularDto,
): GrauLesaoEnum | null {
    if (dano >= vidaMaxima * 2) return MORTAL;
    if (dano * 2 >= vidaMaxima * 3) return GRAVE;
    return dano >= vidaMaxima ? LEVE : null;
}

/** Atributos que um golpe pode lesionar: mentais no dano Mental, físicos nos outros. */
export function listarAtributosLesao(danoMental: boolean): readonly AtributoEnum[] {
    return danoMental ? ATRIBUTOS_MENTAIS : ATRIBUTOS_FISICOS;
}

/** A Conversão apaga a lesão enquanto a prótese não estiver Quebrada. */
function estaConvertida({ protese }: LesaoDto): boolean {
    return protese?.tipo === CONVERSAO
        && !(protese.quebrada && protese.desvantagem === DesvantagemProteseEnum.QUEBRADICA);
}

/** Grau que vale agora: o Reparo faz a Grave descer para Leve. */
export function obterGrauVigente({ grau, protese }: LesaoDto): GrauLesaoEnum {
    return grau === GRAVE && protese?.tipo === REPARO ? LEVE : grau;
}

/**
 * O que a lesão tira do agente agora, com a prótese e com o remédio que a suprime. Suprimir não
 * devolve os pontos da Mortal.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Lesões" e "Próteses e Neuropróteses".
 */
export function obterEfeitoLesao(lesao: LesaoDto): EfeitoLesaoDto {
    if (estaConvertida(lesao)) return SEM_EFEITO;
    const efeito = EFEITO_POR_GRAU[obterGrauVigente(lesao)];
    if (lesao.suprimida) return { ...SEM_EFEITO, pontos: efeito.pontos };
    return { ...efeito, perda: efeito.perda && lesao.protese?.tipo !== REPARO };
}

/**
 * Um atributo: os pontos, os −2 de cada Mortal e o ajuste na mão. Tudo o que usa o atributo parte
 * daqui: Vida, Energia, reações, inventário, deslocamento e habilidades.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Atributos" e "Lesões".
 */
export function calcularAtributo(
    { atributo, pontos, lesoes, bonus, ajustes }: AtributoCalcularDto,
): ContaDto {
    return montarConta({
        alvo: { numero: NumeroAgenteEnum.ATRIBUTO, atributo },
        base: [
            { origem: "Pontos", valor: pontos },
            ...lesoes.filter((lesao) => lesao.atributo === atributo)
                .map((lesao) => ({ origem: NOME_LESAO[lesao.grau], valor: obterEfeitoLesao(lesao).pontos }))
                .filter(({ valor }) => valor !== 0),
        ],
        bonus,
        ajustes,
    });
}

/** O que as lesões e as próteses mudam nos testes e no limite de gasto. */
export function listarBonusLesoes(lesoes: readonly LesaoDto[]): readonly BonusDto[] {
    return lesoes.flatMap((lesao): BonusDto[] => {
        const { atributo } = lesao;
        const { dados, valor } = obterEfeitoLesao(lesao);
        const origem = NOME_LESAO[obterGrauVigente(lesao)];
        const bonus: BonusDto[] = [];
        if (dados) {
            bonus.push({ origem, valor: dados, numero: NumeroAgenteEnum.DADOS_TESTE, atributo });
        }
        if (valor) bonus.push({ origem, valor, numero: NumeroAgenteEnum.VALOR_TESTE, atributo });
        if (temDesvantagem(lesao, DesvantagemProteseEnum.EXIGENTE)) {
            bonus.push({
                origem: "Prótese Exigente", valor: -1, numero: NumeroAgenteEnum.LIMITE_GASTO,
            });
        }
        return bonus;
    });
}

function temDesvantagem({ protese }: LesaoDto, desvantagem: DesvantagemProteseEnum): boolean {
    return protese?.tipo === CONVERSAO && protese.desvantagem === desvantagem;
}

/** Peso que as próteses Pesadas ocupam no inventário. */
export function calcularPesoProteses(lesoes: readonly LesaoDto[]): number {
    return lesoes
        .filter((lesao) => temDesvantagem(lesao, DesvantagemProteseEnum.PESADA))
        .reduce((total, { grau }) => total + PESO_PROTESE_PESADA[grau], 0);
}

/**
 * Junta uma lesão nova às que o agente já tem. Duas do mesmo grau no mesmo atributo viram uma do
 * grau seguinte, e a prótese da antiga se perde. A Mortal não sobe mais. O Reparo muda o efeito da
 * lesão, e não o grau: outra Leve não se junta à Grave com ele (autor, 28/12/2026).
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Lesões", Evolução.
 */
export function adicionarLesao(
    lesoes: readonly LesaoDto[], nova: LesaoDto,
): readonly LesaoDto[] {
    const igual = nova.grau === MORTAL ? undefined : lesoes.find((lesao) =>
        lesao.atributo === nova.atributo && lesao.grau === nova.grau);
    if (!igual) return [...lesoes, nova];
    const grau = GRAUS_LESAO[GRAUS_LESAO.indexOf(nova.grau) + 1];
    return adicionarLesao(
        lesoes.filter((lesao) => lesao !== igual), { id: nova.id, atributo: nova.atributo, grau },
    );
}

/** Mortais que contam para a aposentadoria: a com Reparo conta; a com Conversão, não. */
export function contarMortaisAtivas(lesoes: readonly LesaoDto[]): number {
    return lesoes.filter((lesao) => lesao.grau === MORTAL && !estaConvertida(lesao)).length;
}

/** Preço da prótese, ou `null` quando ela não existe (a Leve não tem Reparo). */
export function calcularCustoProtese(
    { grau, tipo, nivelCirurgiao = 0 }: ProteseCustoCalcularDto,
): number | null {
    const custo = CUSTO_PROTESE[tipo][grau];
    return custo === null ? null : custo - DESCONTO_CIRURGIAO * nivelCirurgiao;
}
