import { PassoCriacaoEnum } from "@contratados-rpg/shared/motores/v5/enums";

export const PASSOS: readonly PassoCriacaoEnum[] = Object.values(PassoCriacaoEnum);

export const NOME_PASSO: Readonly<Record<PassoCriacaoEnum, string>> = {
  [PassoCriacaoEnum.COMECO]: "Começo",
  [PassoCriacaoEnum.AGENTE]: "Agente",
  [PassoCriacaoEnum.ATRIBUTOS]: "Atributos",
  [PassoCriacaoEnum.HABILIDADES]: "Habilidades",
  [PassoCriacaoEnum.ORIGEM]: "Origem",
  [PassoCriacaoEnum.EQUIPAMENTO]: "Equipamento",
  [PassoCriacaoEnum.REVISAO]: "Revisão",
};
