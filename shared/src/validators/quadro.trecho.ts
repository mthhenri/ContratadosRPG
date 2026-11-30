import type { QuadroAncoraTrechoDto } from '../dtos/quadro';
import { QUADRO_ANCORA_CITACAO_MAXIMA } from './quadro.validators';

/**
 * Onde está, hoje, o trecho de página de que um fio sai. A âncora é o texto citado mais o índice do
 * bloco, e nunca é regravada: "Trecho apagado" é o resultado de não o achar, e some se o texto
 * voltar. Um **bloco** é um parágrafo, título, item de lista, linha de tabela ou bloco de código;
 * quem chama entrega o texto sem formatação de cada um, na ordem da página.
 */

/** Semelhança mínima para um bloco corrigido continuar sendo o trecho. */
export const QUADRO_TRECHO_SEMELHANCA_MINIMA = 0.8;
/** Distância máxima, em blocos, entre o índice guardado e um bloco apenas parecido. */
export const QUADRO_TRECHO_JANELA = 3;

/** A forma em que a citação é guardada e comparada. */
export function normalizarTrecho(texto: string): string {
  const cortado = texto.replace(/\s+/g, ' ').trim().slice(0, QUADRO_ANCORA_CITACAO_MAXIMA);
  // O corte pode partir um emoji ao meio.
  return cortado.replace(/[\uD800-\uDBFF]$/, '').trim();
}

function paresDeLetras(texto: string): Map<string, number> {
  const pares = new Map<string, number>();
  for (let i = 0; i < texto.length - 1; i++) {
    const par = texto.slice(i, i + 2);
    pares.set(par, (pares.get(par) ?? 0) + 1);
  }
  return pares;
}

/** Coeficiente de Dice sobre os pares de letras, de 0 a 1. */
function semelhanca(a: string, b: string): number {
  if (a.length < 2 || b.length < 2) return 0;
  const restantes = paresDeLetras(a);
  let comuns = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const par = b.slice(i, i + 2);
    const quantidade = restantes.get(par) ?? 0;
    if (quantidade > 0) {
      comuns++;
      restantes.set(par, quantidade - 1);
    }
  }
  return (2 * comuns) / (a.length - 1 + (b.length - 1));
}

/**
 * Índice do bloco que é o trecho da âncora, ou `null` se foi apagado. Primeiro o texto idêntico, em
 * qualquer posição (o mais próximo do índice); senão o mais parecido perto de onde estava.
 */
export function resolverTrecho(
  ancora: Pick<QuadroAncoraTrechoDto, 'citacao' | 'indiceBloco'>,
  blocos: readonly string[],
): number | null {
  const citacao = normalizarTrecho(ancora.citacao);
  if (citacao.length === 0) return null;
  const distancia = (indice: number): number => Math.abs(indice - ancora.indiceBloco);

  let achado: number | null = null;
  let melhor = 0;
  blocos.forEach((bloco, indice) => {
    const texto = normalizarTrecho(bloco);
    if (texto.length === 0) return;
    const identico = texto === citacao;
    const nota = identico ? 1 : semelhanca(citacao, texto);
    if (
      !identico &&
      (nota < QUADRO_TRECHO_SEMELHANCA_MINIMA || distancia(indice) > QUADRO_TRECHO_JANELA)
    ) {
      return;
    }
    // Um parecido nunca empata com o idêntico, mesmo que a conta dos pares dê 1.
    const peso = identico ? 2 : nota;
    if (peso > melhor || (peso === melhor && distancia(indice) < distancia(achado ?? indice))) {
      achado = indice;
      melhor = peso;
    }
  });
  return achado;
}

/** Tira o que o Markdown escreve e a tela não mostra: destino de link, HTML e entidades. */
function semMarcacao(markdown: string): string {
  return markdown
    .replace(/\]\([^)]*\)/g, ']')
    .replace(/<\/?[a-z][^>\n]*>/gi, ' ')
    .replace(/&[a-z]+;|&#\d+;/gi, ' ');
}

/** Só letras e números, para a formatação do Markdown não esconder um texto que está lá. */
function esqueleto(texto: string): string {
  return texto
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
}

/**
 * A citação ainda está escrita no Markdown da página? Usado ao compartilhar uma página privada: o
 * que já não está nela não pode viajar no fio.
 */
export function citacaoPresenteNoMarkdown(citacao: string, markdown: string): boolean {
  const procurado = esqueleto(citacao);
  if (procurado.length === 0) {
    return citacao.length > 0 && markdown.includes(citacao);
  }
  return esqueleto(semMarcacao(markdown)).includes(procurado);
}
