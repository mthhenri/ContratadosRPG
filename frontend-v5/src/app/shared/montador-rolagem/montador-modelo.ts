import {
  EscritorExpressao, LeitorExpressao, type DanoPecaDto, type ExpressaoPecasDto, type FontePeca,
  type PecaDadoDto, type PecaExpressaoDto,
} from "@contratados-rpg/shared/motores/v5/rolagem";
import { TipoDanoEnum } from "@contratados-rpg/shared/motores/v5/enums";

// O estado do montador. O texto da fórmula é a única fonte: as peças saem dele a cada mudança, e
// toda edição pelos controles devolve um texto novo. Quem lê e escreve é o motor.

const ESCRITOR = new EscritorExpressao();

export type MontadorModo = "TESTE" | "DANO" | "LIVRE";

export interface ReceitaMontador {
  readonly modo: MontadorModo;
  readonly titulo: string;
  /** Nome curto, para o botão em tela estreita. */
  readonly curto: string;
  readonly formula: string;
}

export const RECEITAS_MONTADOR: readonly ReceitaMontador[] = [
  { modo: "TESTE", titulo: "Teste de atributo", curto: "Teste", formula: "{LUT}d20" },
  { modo: "DANO", titulo: "Dano de arma", curto: "Dano", formula: "2D6 + FOR [Físico]" },
  { modo: "LIVRE", titulo: "Dados livres", curto: "Livre", formula: "" },
];

/** Os dados das regras, que os controles oferecem. */
export const FACES_MONTADOR: readonly number[] = [3, 4, 6, 8, 10, 12, 20];
export const QUANTIDADE_MAXIMA = 100;
export const HISTORICO_LIMITE = 50;
export const FORMULA_VAZIA: ExpressaoPecasDto = { pecas: [], repeticoes: 1 };

export type EstadoFormula =
  | { readonly estado: "VAZIA" }
  | { readonly estado: "PECAS"; readonly formula: ExpressaoPecasDto }
  | { readonly estado: "INVALIDA"; readonly erro: string };

export function analisarFormula(texto: string): EstadoFormula {
  if (!texto.trim()) return { estado: "VAZIA" };
  try {
    return { estado: "PECAS", formula: ESCRITOR.separarPecas(new LeitorExpressao(texto)) };
  } catch (erro) {
    return { estado: "INVALIDA", erro: erro instanceof Error ? erro.message : "Não entendi." };
  }
}

export function escreverFormula(formula: ExpressaoPecasDto): string {
  return ESCRITOR.escrever(formula);
}

/** O texto de uma peça só, sem sinal nem tipo. */
export function escreverPeca(peca: PecaExpressaoDto): string {
  return ESCRITOR.escreverPeca(peca);
}

/** O tipo de dano que uma peça nova ganha: dano de arma nasce Físico. */
export function danoDoModo(modo: MontadorModo): DanoPecaDto | undefined {
  return modo === "DANO" ? { tipo: TipoDanoEnum.FISICO } : undefined;
}

export function adicionarPeca(
  formula: ExpressaoPecasDto, peca: PecaExpressaoDto,
): ExpressaoPecasDto {
  return { ...formula, pecas: [...formula.pecas, peca] };
}

export function substituirPeca(
  formula: ExpressaoPecasDto, indice: number, peca: PecaExpressaoDto,
): ExpressaoPecasDto {
  return { ...formula, pecas: formula.pecas.map((atual, posicao) =>
    (posicao === indice ? peca : atual)) };
}

/** Sem peças, a repetição também sai. */
export function removerPeca(formula: ExpressaoPecasDto, indice: number): ExpressaoPecasDto {
  const pecas = formula.pecas.filter((_, posicao) => posicao !== indice);
  return { pecas, repeticoes: pecas.length === 0 ? 1 : formula.repeticoes };
}

export function novaPecaFonte(fonte: FontePeca, dano?: DanoPecaDto): PecaExpressaoDto {
  return { forma: "FONTE", sinal: 1, fonte, ...(dano && { dano }) };
}

export function novaPecaNumero(valor: number, dano?: DanoPecaDto): PecaExpressaoDto {
  return { forma: "NUMERO", sinal: 1, valor, ...(dano && { dano }) };
}

function mesmoDano(um?: DanoPecaDto, outro?: DanoPecaDto): boolean {
  return um?.tipo === outro?.tipo && um?.subtipo === outro?.subtipo;
}

/**
 * Um toque num dado soma 1 à última peça daquele dado, sem opções e do mesmo tipo, ou acrescenta
 * 1 dado no fim. Devolve também a posição da peça mexida.
 */
export function adicionarDado(
  formula: ExpressaoPecasDto, faces: number, dano?: DanoPecaDto,
): { readonly formula: ExpressaoPecasDto; readonly indice: number } {
  const indice = formula.pecas.map((peca) =>
    peca.forma === "DADO" && peca.faces === faces && peca.sinal === 1 && !peca.manter
    && !peca.explode && typeof peca.quantidade === "number"
    && peca.quantidade < QUANTIDADE_MAXIMA && mesmoDano(peca.dano, dano)).lastIndexOf(true);
  if (indice < 0) {
    const nova: PecaDadoDto = {
      forma: "DADO", sinal: 1, quantidade: 1, faces, ...(dano && { dano }),
    };
    return { formula: adicionarPeca(formula, nova), indice: formula.pecas.length };
  }
  const peca = formula.pecas[indice] as PecaDadoDto;
  const maior = { ...peca, quantidade: (peca.quantidade as number) + 1 };
  return { formula: substituirPeca(formula, indice, maior), indice };
}

/** Troca o tipo e o subtipo de uma peça; sem tipo, o campo sai. */
export function definirDano(peca: PecaExpressaoDto, dano?: DanoPecaDto): PecaExpressaoDto {
  const semDano = { ...peca };
  delete semDano.dano;
  return dano ? { ...semDano, dano } : semDano;
}

export type ManterDado = "TODOS" | "MAIOR" | "MENOR";

export function lerManter({ manter }: PecaDadoDto): ManterDado {
  if (!manter) return "TODOS";
  return manter.quais === "maiores" ? "MAIOR" : "MENOR";
}

export function definirManter(peca: PecaDadoDto, manter: ManterDado, quantos: number): PecaDadoDto {
  const resto = { ...peca };
  delete resto.manter;
  if (manter === "TODOS") return resto;
  const quais = manter === "MAIOR" ? "maiores" : "menores";
  return { ...resto, manter: { quantos: Math.max(1, Math.trunc(quantos)), quais } };
}

export function definirExplosao(peca: PecaDadoDto, explode: boolean): PecaDadoDto {
  const resto = { ...peca };
  delete resto.explode;
  return explode ? { ...resto, explode } : resto;
}
