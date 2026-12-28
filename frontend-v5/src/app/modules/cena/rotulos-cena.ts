import { CenaStatusEnum, CenaTipoEnum } from "@contratados-rpg/shared/enums";

import type { IconeNome } from "../../shared/icone/icone.component";

interface TipoDeCena {
  readonly rotulo: string;
  readonly icone: IconeNome;
  /** Como se chama o que corre em rodadas nela. A Investigação não corre. */
  readonly encontro: string;
}

const TIPOS: Readonly<Record<CenaTipoEnum, TipoDeCena>> = {
  [CenaTipoEnum.INVESTIGACAO]:
    { rotulo: "Investigação", icone: "cena-investigacao", encontro: "Investigação" },
  [CenaTipoEnum.COMBATE]: { rotulo: "Combate", icone: "cena-combate", encontro: "Combate" },
  [CenaTipoEnum.FURTIVA]: { rotulo: "Furtiva", icone: "cena-furtiva", encontro: "Infiltração" },
  [CenaTipoEnum.PERSEGUICAO]:
    { rotulo: "Perseguição", icone: "cena-perseguicao", encontro: "Perseguição" },
  [CenaTipoEnum.RESISTENCIA]:
    { rotulo: "Resistência", icone: "cena-resistencia", encontro: "Resistência" },
};

const STATUS: Readonly<Record<CenaStatusEnum, string>> = {
  [CenaStatusEnum.PLANEJADA]: "Planejada",
  [CenaStatusEnum.ATIVA]: "Em cena",
  [CenaStatusEnum.ENCERRADA]: "Encerrada",
};

/** Os cinco tipos na ordem do livro, que é a ordem do seletor. */
export const TIPOS_DE_CENA = Object.keys(TIPOS) as readonly CenaTipoEnum[];

export const rotularTipoCena = (tipo: CenaTipoEnum): string => TIPOS[tipo].rotulo;
export const rotularStatusCena = (status: CenaStatusEnum): string => STATUS[status];
export const acharIconeCena = (tipo: CenaTipoEnum): IconeNome => TIPOS[tipo].icone;
export const nomearEncontro = (tipo: CenaTipoEnum): string => TIPOS[tipo].encontro;
