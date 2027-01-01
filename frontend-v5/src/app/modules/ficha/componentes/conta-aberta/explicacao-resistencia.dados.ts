import { NumeroAgenteEnum, TipoDanoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import type { NumeroAlvoDto } from "@contratados-rpg/shared/motores/v5/comum";

const { FISICO, BALISTICO, EXPLOSAO, QUIMICO, MENTAL } = TipoDanoEnum;

/** O que é cada tipo de dano, nas palavras de "Dano" e "Resistências" do livro, resumidas. */
const POR_TIPO: Readonly<Record<TipoDanoEnum, string>> = {
  [FISICO]: "Dano Físico é Corte, Impacto ou Perfuração: armas corpo a corpo, soco, escudos, "
    + "balestra, estilhaços, espinhos e motosserra.",
  [BALISTICO]: "Dano Balístico é o das Armas de Fogo e das instáveis.",
  [EXPLOSAO]: "Dano de Explosão é o das armas explosivas, das granadas de mão e do míssil.",
  [QUIMICO]: "Dano Químico é Fogo, Frio, Elétrico, Ácido ou Tóxico.",
  [MENTAL]: "Dano Mental vem de conceitos impossíveis, vozes e visões. Ele tira Vida, e só a "
    + "resistência Mental o reduz.",
};

const COMO_VALE = "A resistência tira o valor dela de cada golpe daquele tipo.";

const A_DANO = "A resistência a dano vale contra qualquer dano, menos o Mental, e soma com a "
  + "resistência do tipo.";

/** O texto que acompanha a conta de uma resistência; `""` nos outros números. */
export function explicarResistencia({ numero, tipoDano }: NumeroAlvoDto): string {
  if (numero === NumeroAgenteEnum.RESISTENCIA_DANO) return A_DANO;
  if (numero !== NumeroAgenteEnum.RESISTENCIA_TIPO || !tipoDano) return "";
  return `${POR_TIPO[tipoDano]} ${COMO_VALE}`;
}
