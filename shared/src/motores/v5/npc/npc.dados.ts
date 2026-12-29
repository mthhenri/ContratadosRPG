import { CategoriaNpcEnum, TipoAcaoEnum } from "../enums";

export const NIVEL_MAXIMO_NPC = 20;

// Tudo o que a Categoria decide. O Nível soma depois.
export interface CategoriaNpc {
    readonly nome: string;

    // Em quantas coisas ele é bom, e os dados e o bônus desses testes.
    readonly bonsEm: number;
    readonly dadosBom: number;
    readonly bonusBom: number;

    // Os dados de todos os outros testes.
    readonly dadosResto: number;

    readonly defesa: number;
    readonly dt: number;

    // O número usado quando uma regra pede um atributo.
    readonly atributo: number;

    // A Físico e a Balístico.
    readonly resistencia: number;

    // Quantas habilidades costuma ter.
    readonly habilidades: number;

    // O que ele ganha quando é oponente.
    readonly trunfos: number;
    readonly socorros: number;
    readonly acoesLendarias: number;

    // A ação que o Socorro gasta. Vazia no Civil, que não tem nenhum.
    readonly acaoSocorro: TipoAcaoEnum | null;

    // Os Níveis em que ele costuma aparecer. É só um costume.
    readonly nivelComum: readonly [minimo: number, maximo: number];
}

// Guia: "Categoria e Nível", "Se uma Regra Pedir um Atributo", "Oponentes", "A Resistência, por
// Categoria" e "Habilidades de NPC".
export const CATEGORIAS_NPC: Readonly<Record<CategoriaNpcEnum, CategoriaNpc>> = {
    [CategoriaNpcEnum.CIVIL]: {
        nome: "Civil",
        bonsEm: 1, dadosBom: 2, bonusBom: 0, dadosResto: 1,
        defesa: 10, dt: 12, atributo: 1, resistencia: 0,
        habilidades: 1, trunfos: 0, socorros: 0, acoesLendarias: 0,
        acaoSocorro: null, nivelComum: [1, 4],
    },
    [CategoriaNpcEnum.OPERATIVO]: {
        nome: "Operativo",
        bonsEm: 2, dadosBom: 2, bonusBom: 1, dadosResto: 1,
        defesa: 12, dt: 14, atributo: 2, resistencia: 3,
        habilidades: 1, trunfos: 0, socorros: 1, acoesLendarias: 0,
        acaoSocorro: TipoAcaoEnum.PADRAO, nivelComum: [3, 8],
    },
    [CategoriaNpcEnum.VETERANO]: {
        nome: "Veterano",
        bonsEm: 3, dadosBom: 3, bonusBom: 2, dadosResto: 2,
        defesa: 13, dt: 16, atributo: 3, resistencia: 6,
        habilidades: 2, trunfos: 1, socorros: 1, acoesLendarias: 0,
        acaoSocorro: TipoAcaoEnum.MOVIMENTO, nivelComum: [6, 12],
    },
    [CategoriaNpcEnum.ELITE]: {
        nome: "Elite",
        bonsEm: 4, dadosBom: 3, bonusBom: 3, dadosResto: 2,
        defesa: 14, dt: 18, atributo: 4, resistencia: 9,
        habilidades: 3, trunfos: 2, socorros: 2, acoesLendarias: 1,
        acaoSocorro: TipoAcaoEnum.MOVIMENTO, nivelComum: [10, 16],
    },
    [CategoriaNpcEnum.LENDARIO]: {
        nome: "Lendário",
        bonsEm: 5, dadosBom: 4, bonusBom: 4, dadosResto: 2,
        defesa: 15, dt: 20, atributo: 5, resistencia: 12,
        habilidades: 4, trunfos: 3, socorros: 3, acoesLendarias: 2,
        acaoSocorro: TipoAcaoEnum.MOVIMENTO, nivelComum: [14, 20],
    },
};

// Até este Nível, a resistência fica de fora: o dano dos agentes ainda é baixo demais.
export const NIVEL_SEM_RESISTENCIA = 2;

// Em metros.
export const DESLOCAMENTO_NPC = 9;
export const DESLOCAMENTO_NPC_CORREDOR = 10;

// Quantos oponentes, no Nível dos agentes, fazem uma luta parelha.
export interface LutaParelha {
    readonly operativos: number;
    readonly membrosBando: number;

    // Operativos ao lado de um só Veterano, Elite ou Lendário. Vazio quando a luta não serve.
    readonly comVeterano: number;
    readonly comElite: number;
    readonly comLendario: number | null;
}

// Pela quantidade de agentes. Um aliado do grupo pede mais um Operativo, ou dois membros no Bando.
//
// Guia: "Uma Luta Parelha" e "O Peso dele na Luta".
export const LUTAS_PARELHAS: Readonly<Record<3 | 4 | 5, LutaParelha>> = {
    3: { operativos: 3, membrosBando: 5, comVeterano: 2, comElite: 0, comLendario: null },
    4: { operativos: 4, membrosBando: 7, comVeterano: 3, comElite: 1, comLendario: null },
    5: { operativos: 5, membrosBando: 8, comVeterano: 4, comElite: 2, comLendario: 0 },
};
