import type { ModificadoresDto } from "../comum";
import type {
    AtributoEnum, CondicaoEnum, DesvantagemProteseEnum, GrauLesaoEnum, MagnitudeMorteEnum,
    ModificadorMorteEnum, PesoCenaEnum, ReacaoEnum, TipoProteseEnum,
} from "../enums";

/** Com o que o alvo resiste e a qual grupo a condição pertence. */
export interface CondicaoDto {
    readonly nome: string;
    readonly grupo: "FISICA" | "MENTAL" | null;
    /** O que ela faz, em uma frase. */
    readonly efeito: string;
    /** Atributos do teste; vazio quando a condição não tem teste próprio. */
    readonly resiste: readonly AtributoEnum[];
}

/** Uma condição em vigor e a condição que a trouxe, como o Exposto do Caído. */
export interface CondicaoVigenteDto {
    readonly condicao: CondicaoEnum;
    readonly causa?: CondicaoEnum;
}

/** Entrada de tudo que lê as condições do agente. */
export interface CondicoesAgenteDto {
    readonly condicoes: readonly CondicaoEnum[];
    /** Em Morrendo, depois de um crítico no teste. */
    readonly acordado?: boolean;
    /** Maestria De Pé: Morrendo não traz nenhuma outra condição. */
    readonly dePe?: boolean;
}

/** O que as condições deixam o agente fazer. */
export interface RestricoesDto {
    readonly reacoes: readonly ReacaoEnum[];
    readonly podeAtacar: boolean;
    readonly podeSeDeslocar: boolean;
    readonly podeMirar: boolean;
    /** Ações no turno, entre a padrão e a de movimento. Ações livres não contam. */
    readonly acoes: 0 | 1 | 2;
}

export interface ProteseDto {
    readonly tipo: TipoProteseEnum;
    /** Só na Conversão. */
    readonly desvantagem?: DesvantagemProteseEnum;
    /** Só a Quebradiça quebra. */
    readonly quebrada?: boolean;
}

export interface LesaoDto {
    readonly id: string;
    readonly atributo: AtributoEnum;
    readonly grau: GrauLesaoEnum;
    readonly protese?: ProteseDto;
    /** Analgésico ou Estabilizador de Lesão em efeito. */
    readonly suprimida?: boolean;
}

/** O que uma lesão tira agora, já com a prótese. */
export interface EfeitoLesaoDto {
    readonly dados: number;
    readonly valor: number;
    readonly pontos: number;
    readonly perda: boolean;
}

/** Entrada de `calcularLesaoGolpe`. */
export interface LesaoGolpeCalcularDto {
    /** Dano que passou das resistências. */
    readonly dano: number;
    /** A Vida máxima no momento do golpe. */
    readonly vidaMaxima: number;
}

/** Entrada de `calcularAtributo`. */
export interface AtributoCalcularDto extends ModificadoresDto {
    readonly atributo: AtributoEnum;
    /** Pontos do agente, sem lesões nem ajuste. */
    readonly pontos: number;
    readonly lesoes: readonly LesaoDto[];
}

/** Entrada de `calcularCustoProtese`. */
export interface ProteseCustoCalcularDto {
    readonly grau: GrauLesaoEnum;
    readonly tipo: TipoProteseEnum;
    /** Nível do Cirurgião Privado. */
    readonly nivelCirurgiao?: number;
}

/** Um Medo ou um Trauma. */
export interface MarcaSanidadeDto {
    readonly id: string;
    readonly tipo: "MEDO" | "TRAUMA";
    readonly gatilho: string;
    readonly peso: PesoCenaEnum;
    /** Diante do gatilho agora. */
    readonly presente?: boolean;
    /** Trauma tratado na Base: perde o corte e mantém o dado. */
    readonly tratado?: boolean;
    /** Inalador suprime só o dado; Calmante e Ampola, tudo. */
    readonly suprimido?: "DADO" | "TUDO";
}

/** Entrada de `calcularEfeitoSanidade`. */
export interface SanidadeEfeitoCalcularDto {
    readonly marcas: readonly MarcaSanidadeDto[];
    /** Diante do gatilho da Fobia da Cicatriz. */
    readonly fobiaPresente?: boolean;
    readonly ehExperimento?: boolean;
}

export interface SanidadeEfeitoDto {
    /** Dados perdidos em todo teste, como número negativo ou 0. */
    readonly dados: number;
    /** Corte no limite de gasto, como número positivo. */
    readonly corte: number;
}

/** Entrada de `avaliarTesteMedo`. */
export interface TesteMedoAvaliarDto {
    readonly resultado: number;
    readonly dt: number;
    /** O agente já carrega um Medo deste gatilho. */
    readonly jaTemMedo?: boolean;
    /** Perda da Vontade: toda falha vira Trauma. */
    readonly falhaViraTrauma?: boolean;
}

/** Entrada de `calcularDtMorte`. */
export interface MorteDtCalcularDto {
    readonly magnitude: MagnitudeMorteEnum;
    readonly modificadores?: readonly ModificadorMorteEnum[];
}

/** Entrada de `calcularDtInicialMorrendo`. */
export interface MorrendoDtCalcularDto {
    /** Lesão do golpe que derrubou; lesão antiga não conta. */
    readonly lesao?: GrauLesaoEnum | null;
    /** DT do próximo teste quando o agente saiu de Morrendo nesta mesma cena. */
    readonly proximaDt?: number;
}

/** Entrada de `avaliarTesteMorrendo`. */
export interface TesteMorrendoAvaliarDto {
    readonly total: number;
    readonly critico: boolean;
    readonly dt: number;
}
