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

/** A frase embaixo do nome de cada passo. */
export const DICA_PASSO: Readonly<Record<PassoCriacaoEnum, string>> = {
  [PassoCriacaoEnum.COMECO]: "Onde a carreira dele começa.",
  [PassoCriacaoEnum.AGENTE]: "A classe dá Vida, Energia e habilidades.",
  [PassoCriacaoEnum.ATRIBUTOS]: "O que ele faz bem e o que faz mal.",
  [PassoCriacaoEnum.HABILIDADES]: "O que já vem e o que você escolhe.",
  [PassoCriacaoEnum.ORIGEM]: "Quem ele é por dentro e de onde veio.",
  [PassoCriacaoEnum.EQUIPAMENTO]: "Pode comprar agora ou deixar para depois.",
  [PassoCriacaoEnum.REVISAO]: "Confira antes de criar. Tudo dá para mudar depois na ficha.",
};
