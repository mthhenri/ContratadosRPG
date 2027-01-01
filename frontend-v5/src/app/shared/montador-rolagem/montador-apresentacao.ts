import { NOME_ATRIBUTO } from "@contratados-rpg/shared/motores/v5/atributos";
import { SubtipoDanoEnum, TipoDanoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { NOME_TIPO_DANO } from "@contratados-rpg/shared/motores/v5/defesa";
import { NOME_SUBTIPO_DANO } from "@contratados-rpg/shared/motores/v5/ficha";
import {
  escreverSigla, TIPO_POR_SUBTIPO, type PecaExpressaoDto,
} from "@contratados-rpg/shared/motores/v5/rolagem";

import type { IconeNome } from "../icone/icone.component";
import type { FichaTermoCor } from "../ui/ficha-termo/ficha-termo.component";
import { QUANTIDADE_MAXIMA } from "./montador-modelo";

// Os nomes, as cores e os valores que os editores mostram de cada peça.

export const TIPOS_MONTADOR = Object.values(TipoDanoEnum)
  .map((tipo) => ({ tipo, nome: NOME_TIPO_DANO[tipo] }));

export function listarSubtipos(tipo: TipoDanoEnum) {
  return Object.values(SubtipoDanoEnum)
    .filter((subtipo) => TIPO_POR_SUBTIPO[subtipo] === tipo)
    .map((subtipo) => ({ subtipo, nome: NOME_SUBTIPO_DANO[subtipo] }));
}

const CORES: Readonly<Record<TipoDanoEnum, FichaTermoCor | null>> = {
  [TipoDanoEnum.FISICO]: "fisico",
  [TipoDanoEnum.BALISTICO]: "balistico",
  [TipoDanoEnum.EXPLOSAO]: "explosao",
  [TipoDanoEnum.QUIMICO]: "quimico",
  // A faixa neutra já é o cinza do Mental.
  [TipoDanoEnum.MENTAL]: null,
};

export function corDaPeca({ dano }: PecaExpressaoDto): FichaTermoCor | null {
  return dano ? CORES[dano.tipo] : null;
}

export function iconeDoDado(faces: number): IconeNome {
  const icones: Readonly<Record<number, IconeNome>> = {
    3: "d3", 4: "d4", 6: "d6", 8: "d8", 10: "d10", 12: "d12", 20: "d20",
  };
  return icones[faces] ?? "dado";
}

export function rotularPeca(peca: PecaExpressaoDto, abreviado = false): string {
  switch (peca.forma) {
    case "DADO":
      return typeof peca.quantidade === "number" || /^[A-Z]{3}$/.test(peca.quantidade)
        ? `${peca.quantidade}d${peca.faces}`
        : `Conta d${peca.faces}`;
    case "FONTE": {
      let nome: string = escreverSigla(peca.fonte);
      if (!abreviado) nome = peca.fonte === "NIVEL" ? "Nível" : NOME_ATRIBUTO[peca.fonte];
      if (peca.multiplicador !== undefined) return `${nome} × ${peca.multiplicador}`;
      return peca.divisor === undefined ? nome : `${nome} ÷ ${peca.divisor}`;
    }
    case "NUMERO":
      return `Número ${peca.sinal === -1 ? "−" : "+"}${peca.valor}`;
    case "CONTA":
      return peca.texto;
    case "TESTE":
      return `Teste ${peca.dados}`;
  }
}

/** A conta escrita de uma peça, quando ela tem uma. */
export function lerContaDaPeca(peca: PecaExpressaoDto): string | null {
  if (peca.forma === "CONTA") return peca.texto;
  if (peca.forma === "TESTE") return peca.dados;
  return peca.forma === "DADO" && typeof peca.quantidade === "string" ? peca.quantidade : null;
}

/** O número que o stepper da peça muda, ou `null` quando ela não tem um. */
export function lerValorDaPeca(peca: PecaExpressaoDto): number | null {
  if (peca.forma === "NUMERO") return peca.valor;
  if (peca.forma === "FONTE") return peca.divisor ?? peca.multiplicador ?? 1;
  return peca.forma === "DADO" && typeof peca.quantidade === "number" ? peca.quantidade : null;
}

export function nomearValorDaPeca(peca: PecaExpressaoDto): string {
  if (peca.forma === "FONTE") {
    return peca.divisor === undefined ? "Multiplicador (×)" : "Divisor (÷)";
  }
  return peca.forma === "DADO" ? "Quantidade" : "Valor";
}

export function limitarValorDaPeca(peca: PecaExpressaoDto): { min: number; max: number } {
  if (peca.forma === "NUMERO") return { min: 0, max: 999 };
  return { min: 1, max: peca.forma === "DADO" ? QUANTIDADE_MAXIMA : 999 };
}

export function definirValorDaPeca(peca: PecaExpressaoDto, valor: number): PecaExpressaoDto {
  if (!Number.isFinite(valor)) return peca;
  const { min, max } = limitarValorDaPeca(peca);
  const limitado = Math.min(max, Math.max(min, Math.trunc(valor)));
  if (peca.forma === "NUMERO") return { ...peca, valor: limitado };
  if (peca.forma === "DADO") return { ...peca, quantidade: limitado };
  if (peca.forma !== "FONTE") return peca;
  if (peca.divisor !== undefined) return { ...peca, divisor: limitado };
  // Vezes 1 é o próprio atributo.
  const resto = { ...peca };
  delete resto.multiplicador;
  return limitado === 1 ? resto : { ...resto, multiplicador: limitado };
}
