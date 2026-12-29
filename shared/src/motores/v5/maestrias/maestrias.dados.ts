import { AtributoEnum, CondicaoEnum, MaestriaEnum } from "../enums";

// O nome de uma Maestria e o atributo em que ela pede 6.
export interface Maestria {
    readonly nome: string;
    readonly atributo: AtributoEnum;
}

// Livro: "Maestrias".
export const MAESTRIAS: Readonly<Record<MaestriaEnum, Maestria>> = {
    [MaestriaEnum.LIGEIRO]: { nome: "Ligeiro", atributo: AtributoEnum.DESTREZA },
    [MaestriaEnum.REFLEXO]: { nome: "Reflexo", atributo: AtributoEnum.DESTREZA },
    [MaestriaEnum.MAOS_VELOZES]: { nome: "Mãos Velozes", atributo: AtributoEnum.DESTREZA },
    [MaestriaEnum.PESO_DO_CORPO]: { nome: "Peso do Corpo", atributo: AtributoEnum.FORCA },
    [MaestriaEnum.MAO_PESADA]: { nome: "Mão Pesada", atributo: AtributoEnum.FORCA },
    [MaestriaEnum.QUEBRA_GUARDA]: { nome: "Quebra-Guarda", atributo: AtributoEnum.FORCA },
    [MaestriaEnum.PONTO_FRACO]: { nome: "Ponto Fraco", atributo: AtributoEnum.INTELECTO },
    [MaestriaEnum.DOSE_CERTA]: { nome: "Dose Certa", atributo: AtributoEnum.INTELECTO },
    [MaestriaEnum.CALCULO_PERFEITO]: { nome: "Cálculo Perfeito", atributo: AtributoEnum.INTELECTO },
    [MaestriaEnum.INSISTENCIA]: { nome: "Insistência", atributo: AtributoEnum.LUTA },
    [MaestriaEnum.APARAR]: { nome: "Aparar", atributo: AtributoEnum.LUTA },
    [MaestriaEnum.MARCACAO_CERRADA]: { nome: "Marcação Cerrada", atributo: AtributoEnum.LUTA },
    [MaestriaEnum.MAOS_FIRMES]: { nome: "Mãos Firmes", atributo: AtributoEnum.MEDICINA },
    [MaestriaEnum.CURATIVO_REFORCADO]: { nome: "Curativo Reforçado", atributo: AtributoEnum.MEDICINA },
    [MaestriaEnum.NADA_SE_PERDE]: { nome: "Nada se Perde", atributo: AtributoEnum.MEDICINA },
    [MaestriaEnum.OLHO_FIXO]: { nome: "Olho Fixo", atributo: AtributoEnum.PONTARIA },
    [MaestriaEnum.TIRO_LIMPO]: { nome: "Tiro Limpo", atributo: AtributoEnum.PONTARIA },
    [MaestriaEnum.FOGO_DE_COBERTURA]: { nome: "Fogo de Cobertura", atributo: AtributoEnum.PONTARIA },
    [MaestriaEnum.SEXTO_SENTIDO]: { nome: "Sexto Sentido", atributo: AtributoEnum.SENTIDOS },
    [MaestriaEnum.ANTECIPAR]: { nome: "Antecipar", atributo: AtributoEnum.SENTIDOS },
    [MaestriaEnum.VER_SEM_OLHOS]: { nome: "Ver Sem Olhos", atributo: AtributoEnum.SENTIDOS },
    [MaestriaEnum.PALAVRA_CERTA]: { nome: "Palavra Certa", atributo: AtributoEnum.SOCIAL },
    [MaestriaEnum.PRESENCA]: { nome: "Presença", atributo: AtributoEnum.SOCIAL },
    [MaestriaEnum.BOA_IMPRESSAO]: { nome: "Boa Impressão", atributo: AtributoEnum.SOCIAL },
    [MaestriaEnum.CASCA_GROSSA]: { nome: "Casca Grossa", atributo: AtributoEnum.VIGOR },
    [MaestriaEnum.DE_PE]: { nome: "De Pé", atributo: AtributoEnum.VIGOR },
    [MaestriaEnum.ORGANISMO_TEIMOSO]: { nome: "Organismo Teimoso", atributo: AtributoEnum.VIGOR },
    [MaestriaEnum.MENTE_BLINDADA]: { nome: "Mente Blindada", atributo: AtributoEnum.VONTADE },
    [MaestriaEnum.FORCA_INTERIOR]: { nome: "Força Interior", atributo: AtributoEnum.VONTADE },
    [MaestriaEnum.VONTADE_DE_FERRO]: { nome: "Vontade de Ferro", atributo: AtributoEnum.VONTADE },
};

// Condições entre as quais o Organismo Teimoso escolhe a imunidade.
export const CONDICOES_ORGANISMO_TEIMOSO: readonly CondicaoEnum[] = [
    CondicaoEnum.SANGRAMENTO, CondicaoEnum.ENVENENADO, CondicaoEnum.ATORDOADO,
    CondicaoEnum.ELETRIFICADO,
];
