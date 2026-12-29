import { RegeneracaoEnum, TamanhoCriaturaEnum, TenacidadeEnum } from "../enums";

export const NIVEL_MAXIMO_CRIATURA = 20;

// O que o Nível dá pronto. O resto dos números sai de uma conta.
export interface NivelCriatura {
    // Pontos para repartir entre os dez atributos.
    readonly pontos: number;

    // Até onde um atributo pode ir.
    readonly limite: number;

    readonly defesa: number;
}

/** Uma linha da tabela. */
function criarNivel(pontos: number, limite: number, defesa: number): NivelCriatura {
    return { pontos, limite, defesa };
}

// A posição na lista é o Nível, do 0 ao 20.
//
// Guia: "A Ameaça por Nível".
export const NIVEIS_CRIATURA: readonly NivelCriatura[] = [
    criarNivel(20, 4, 18), criarNivel(22, 4, 19), criarNivel(25, 4, 20), criarNivel(27, 4, 21),
    criarNivel(30, 4, 22),

    criarNivel(32, 6, 24), criarNivel(35, 6, 25), criarNivel(37, 6, 26), criarNivel(40, 6, 28),
    criarNivel(42, 6, 29),

    criarNivel(45, 8, 31), criarNivel(47, 8, 32), criarNivel(50, 8, 34), criarNivel(52, 8, 35),
    criarNivel(55, 8, 37),

    criarNivel(57, 10, 39), criarNivel(60, 10, 40), criarNivel(62, 10, 42),
    criarNivel(65, 10, 44), criarNivel(67, 10, 46), criarNivel(70, 10, 48),
];

// Por quanto a Tenacidade multiplica a Vida. A Absoluta começa em 4, e o Mestre pode subir.
//
// Guia: "Vida e Tenacidade".
export const TENACIDADES: Readonly<Record<TenacidadeEnum, {
    readonly nome: string; readonly multiplicador: number;
}>> = {
    [TenacidadeEnum.DESCARTAVEL]: { nome: "Descartável", multiplicador: 0.25 },
    [TenacidadeEnum.QUEBRADICA]: { nome: "Quebradiça", multiplicador: 0.75 },
    [TenacidadeEnum.PADRAO]: { nome: "Padrão", multiplicador: 1 },
    [TenacidadeEnum.ROBUSTA]: { nome: "Robusta", multiplicador: 1.5 },
    [TenacidadeEnum.RESISTENTE]: { nome: "Resistente", multiplicador: 2 },
    [TenacidadeEnum.IMPLACAVEL]: { nome: "Implacável", multiplicador: 3 },
    [TenacidadeEnum.ABSOLUTA]: { nome: "Absoluta", multiplicador: 4 },
};

// A parte da Vida máxima que volta por turno, em porcentagem. A que depende de uma condição vale o
// dobro.
//
// Guia: "Regeneração Natural".
export const REGENERACOES: Readonly<Record<RegeneracaoEnum, {
    readonly nome: string; readonly porcentagem: number;
}>> = {
    [RegeneracaoEnum.RESIDUAL]: { nome: "Residual", porcentagem: 5 },
    [RegeneracaoEnum.MODERADA]: { nome: "Moderada", porcentagem: 10 },
    [RegeneracaoEnum.ALTA]: { nome: "Alta", porcentagem: 15 },
    [RegeneracaoEnum.IMPARAVEL]: { nome: "Imparável", porcentagem: 25 },
};

// O Porte de uma criatura, em metros.
export interface TamanhoCriatura {
    readonly nome: string;

    // O lado do quadrado que ela ocupa. A Minúscula cabe em menos de 1, e a Colossal passa de 12.
    readonly lado: number;

    // Até onde ela alcança sem sair do lugar. 1 é só quem está adjacente.
    readonly alcanceNatural: number;
}

// Guia: "Porte".
export const TAMANHOS_CRIATURA: Readonly<Record<TamanhoCriaturaEnum, TamanhoCriatura>> = {
    [TamanhoCriaturaEnum.MINUSCULO]: { nome: "Minúsculo", lado: 1, alcanceNatural: 1 },
    [TamanhoCriaturaEnum.MEDIO]: { nome: "Médio", lado: 1, alcanceNatural: 1 },
    [TamanhoCriaturaEnum.GRANDE]: { nome: "Grande", lado: 2, alcanceNatural: 1 },
    [TamanhoCriaturaEnum.ENORME]: { nome: "Enorme", lado: 3, alcanceNatural: 2 },
    [TamanhoCriaturaEnum.GIGANTE]: { nome: "Gigante", lado: 5, alcanceNatural: 3 },
    [TamanhoCriaturaEnum.TITANICO]: { nome: "Titânico", lado: 8, alcanceNatural: 4 },
    [TamanhoCriaturaEnum.COLOSSAL]: { nome: "Colossal", lado: 12, alcanceNatural: 5 },
};

// O deslocamento terrestre que o Guia sugere, em metros. Quem decide é o Mestre.
export interface DeslocamentoSugerido {
    // A maior Destreza da linha.
    readonly destreza: number;

    readonly minimo: number;
    readonly maximo: number;
}

// Guia: "Deslocamento", "Terrestre".
export const DESLOCAMENTOS_SUGERIDOS: readonly DeslocamentoSugerido[] = [
    { destreza: 0, minimo: 4, maximo: 6 },
    { destreza: 2, minimo: 7, maximo: 9 },
    { destreza: 4, minimo: 10, maximo: 12 },
    { destreza: 6, minimo: 13, maximo: 16 },
    { destreza: 8, minimo: 17, maximo: 20 },
    { destreza: 10, minimo: 21, maximo: 25 },
];
