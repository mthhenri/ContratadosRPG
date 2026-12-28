import { DesvantagemProteseEnum, GrauLesaoEnum, TipoProteseEnum } from "../enums";
import type { EfeitoLesao } from "./calculador-lesoes";

const { LEVE, GRAVE, MORTAL } = GrauLesaoEnum;
const { REPARO, CONVERSAO } = TipoProteseEnum;

// Do menor para o maior.
export const GRAUS_LESAO: readonly GrauLesaoEnum[] = Object.values(GrauLesaoEnum);

// Com este tanto de Mortais ativas, o agente fica Incapacitado.
export const LIMITE_LESOES_MORTAIS = 3;

export const NOME_LESAO: Readonly<Record<GrauLesaoEnum, string>> = {
    [LEVE]: "Lesão Leve",
    [GRAVE]: "Lesão Grave",
    [MORTAL]: "Lesão Mortal",
};

// O que cada grau faz, sem prótese, escrito para o jogador.
export const EFEITO_LESAO: Readonly<Record<GrauLesaoEnum, string>> = {
    [LEVE]: "−1 dado nos testes do atributo.",
    [GRAVE]: "−3 nos testes do atributo.",
    [MORTAL]: "−2 pontos no atributo e uma Perda, que o Mestre narra.",
};

export const SEM_EFEITO: EfeitoLesao = { dados: 0, valor: 0, pontos: 0, perda: false };

// O mesmo, em números.
export const EFEITO_POR_GRAU: Readonly<Record<GrauLesaoEnum, EfeitoLesao>> = {
    [LEVE]: { ...SEM_EFEITO, dados: -1 },
    [GRAVE]: { ...SEM_EFEITO, valor: -3 },
    [MORTAL]: { ...SEM_EFEITO, pontos: -2, perda: true },
};

export const NOME_PROTESE: Readonly<Record<TipoProteseEnum, string>> = {
    [REPARO]: "Reparo",
    [CONVERSAO]: "Conversão",
};

// Livro: "Próteses e Neuropróteses".
export const DESVANTAGENS_PROTESE: Readonly<Record<DesvantagemProteseEnum, {
    readonly nome: string;
    readonly efeito: string;
}>> = {
    [DesvantagemProteseEnum.PESADA]: {
        nome: "Pesada",
        efeito: "Ocupa inventário: 1 na Leve, 2 na Grave e 3 na Mortal.",
    },
    [DesvantagemProteseEnum.RUIDOSA]: {
        nome: "Ruidosa",
        efeito: "−1 dado em Destreza para entrar em furtivo, e 1 de Ruído por rodada.",
    },
    [DesvantagemProteseEnum.EXIGENTE]: {
        nome: "Exigente",
        efeito: "−1 no limite de gasto.",
    },
    [DesvantagemProteseEnum.QUEBRADICA]: {
        nome: "Quebradiça",
        efeito: "Pode ser Quebrada, e aí a lesão volta inteira.",
    },
};

// Peso que a prótese Pesada ocupa no inventário, pelo grau da lesão (autor, 28/12/2026).
export const PESO_PROTESE_PESADA: Readonly<Record<GrauLesaoEnum, number>> = {
    [LEVE]: 1,
    [GRAVE]: 2,
    [MORTAL]: 3,
};

// O que a prótese Ruidosa tira de Destreza no furtivo e soma de Ruído por rodada.
export const PROTESE_RUIDOSA = { dados: -1, ruidoPorRodada: 1 } as const;

// Preço em D$. A Leve não tem Reparo.
export const CUSTO_PROTESE: Readonly<
    Record<TipoProteseEnum, Readonly<Record<GrauLesaoEnum, number | null>>>
> = {
    [REPARO]: { [LEVE]: null, [GRAVE]: 1500, [MORTAL]: 3000 },
    [CONVERSAO]: { [LEVE]: 1000, [GRAVE]: 2500, [MORTAL]: 5000 },
};

// Quanto cada nível do Cirurgião Privado tira do preço.
export const DESCONTO_CIRURGIAO = 100;
