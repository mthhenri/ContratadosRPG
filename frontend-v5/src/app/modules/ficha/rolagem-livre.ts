import type { Atributos } from "@contratados-rpg/shared/motores/v5/atributos";
import {
  LeitorExpressao, RoladorDados, type ExpressaoRolada, type SorteioDado, type Valor,
} from "@contratados-rpg/shared/motores/v5/rolagem";

import type { DadoNaMesa } from "./componentes/dados-rolados/dados-rolados.component";
import type { ResultadoGuardado } from "./resultado-guardado";

/** O que saiu de uma fórmula escrita, montada nos dados ou salva. */
export interface RolagemLivre {
  readonly total: number;
  readonly critico: boolean;
  readonly dados: readonly DadoNaMesa[];
  /** O que entrou na conta além dos dados. */
  readonly fixo: number;
  /** A fórmula e o que saiu nos dados: "3D20 + 10 (18, 7, 3)". */
  readonly detalhe: string;
  readonly resultado: ResultadoGuardado;
}

type Sinal = 1 | -1;

/** Rola a fórmula com os números do agente: um resultado por repetição. Lança o que não entender. */
export function rolarLivre(
  texto: string, atributos: Atributos, nivel: number, sortear?: SorteioDado,
): readonly RolagemLivre[] {
  const expressao = new LeitorExpressao(texto);
  const sinais = listarSinais(expressao);
  return new RoladorDados(sortear).rolarExpressao({ expressao, atributos, nivel })
    .map((rolada) => resumir(texto.trim(), expressao, sinais, rolada));
}

/** Os passos com dados que entram no total, cada um somando ou tirando. */
function listarSinais({ partes, passos }: LeitorExpressao): ReadonlyMap<number, Sinal> {
  const sinais = new Map<number, Sinal>();
  const visitar = (valor: Valor, sinal: Sinal): void => {
    if ("numero" in valor) return;
    const indice = valor.passo - 1;
    const { acao, usa } = passos[indice];
    if (acao === "rolar" || acao === "testar") sinais.set(indice, sinal);
    else usa.forEach((outro, posicao) =>
      visitar(outro, acao === "subtrair" && posicao === 1 ? (sinal === 1 ? -1 : 1) : sinal));
  };
  partes.forEach(({ valor }) => visitar(valor, 1));
  return sinais;
}

function resumir(
  texto: string, { passos }: LeitorExpressao, sinais: ReadonlyMap<number, Sinal>,
  rolada: ExpressaoRolada,
): RolagemLivre {
  const grupos = [...sinais].sort(([primeiro], [segundo]) => primeiro - segundo)
    .map(([indice, sinal]) => {
      const { rolados = [], validos = [] } = rolada.passos[indice];
      return {
        sinal, faces: passos[indice].faces ?? 20, rolados, validos,
        subtotal: validos.reduce((soma, valor) => soma + valor, 0),
      };
    });
  const dados = grupos.flatMap(({ faces, rolados, validos }) => {
    const valem = [...validos];
    return rolados.map((valor): DadoNaMesa => {
      const posicao = valem.indexOf(valor);
      if (posicao >= 0) valem.splice(posicao, 1);
      return { faces, valor, descartado: posicao < 0 };
    });
  });
  const { total } = rolada;
  const fixo = total - grupos.reduce((soma, { sinal, subtotal }) => soma + sinal * subtotal, 0);
  const critico = rolada.passos.some((passo) => passo.critico);
  const saiu = dados.map(({ valor }) => valor).join(", ");
  return {
    total, critico, dados, fixo, detalhe: saiu ? `${texto} (${saiu})` : texto,
    resultado: {
      dados: grupos.map(({ sinal, faces, rolados, validos, subtotal }) => ({
        sinal, faces, valores: [...rolados], subtotal,
        ...(validos.length < rolados.length && { mantidos: [...validos] }),
      })),
      atributos: [], constante: fixo, total, ...(critico && { critico }),
    },
  };
}

/** Um toque num dado: soma 1 ao termo daquele dado, ou o acrescenta no fim. */
export function somarDado(texto: string, faces: number): string {
  const termo = new RegExp(`(\\d+)[dD]${faces}(?!\\d)`);
  const achou = termo.exec(texto);
  if (!achou) return texto.trim() ? `${texto.trim()} + 1D${faces}` : `1D${faces}`;
  return texto.replace(termo, `${Number(achou[1]) + 1}D${faces}`);
}

/** O +1 e o −1: mexem no número solto do fim da fórmula. */
export function somarFixo(texto: string, passo: number): string {
  const fim = /\s*([+-])\s*(\d+)\s*$/.exec(texto);
  const antes = (fim ? texto.slice(0, fim.index) : texto).trim();
  const valor = (fim ? Number(`${fim[1]}${fim[2]}`) : 0) + passo;
  if (valor === 0) return antes;
  if (!antes) return String(valor);
  return `${antes} ${valor > 0 ? "+" : "-"} ${Math.abs(valor)}`;
}
