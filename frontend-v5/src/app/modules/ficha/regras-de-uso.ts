import { AtributoEnum, HabilidadeEnum } from "@contratados-rpg/shared/motores/v5/enums";

// O que cada habilidade pede quando é usada solta. A janela dela e o "Gastar" leem daqui.

const H = HabilidadeEnum;

/** Os que ficam na ficha de quem usa. */
export const EFEITO_PROPRIO: readonly HabilidadeEnum[] = [
  H.ANALISE_TATICA, H.EXOESQUELETO, H.RESISTIR_A_DOR,
];
/** Estas pedem um ataque simples em seguida. */
export const ABRE_ATAQUE: readonly HabilidadeEnum[] = [
  H.CONTRA_ATAQUE, H.GOLPE_DE_OPORTUNIDADE, H.VIGILIA,
];
export const ABRE_TESTE: Readonly<Partial<Record<HabilidadeEnum, AtributoEnum>>> = {
  [H.CLASSIFICACAO_DE_CAMPO]: AtributoEnum.INTELECTO,
  [H.ENCICLOPEDIA_VIVA]: AtributoEnum.INTELECTO,
  [H.QUEBRAR_A_VONTADE]: AtributoEnum.SOCIAL,
  [H.GATUNO]: AtributoEnum.DESTREZA,
};
export const TIRA_CONDICAO: readonly HabilidadeEnum[] = [H.SACUDIR, H.INABALAVEL, H.SANGUE_FRIO];
export const NO_ITEM: readonly HabilidadeEnum[] = [
  H.SOBRECARREGAR, H.REFORCO, H.MODIFICACAO_IMPROVISADA,
];

/** Tem uma escolha, um número ou um passo seguinte, além de gastar a Energia. */
export function pedeMaisQueEnergia(habilidade: HabilidadeEnum): boolean {
  return EFEITO_PROPRIO.includes(habilidade) || ABRE_ATAQUE.includes(habilidade)
    || ABRE_TESTE[habilidade] !== undefined || TIRA_CONDICAO.includes(habilidade)
    || NO_ITEM.includes(habilidade) || habilidade === H.TRANSFUSAO || habilidade === H.INCENTIVO
    || habilidade === H.MEMORIA_PERFEITA;
}
