/**
 * Trechos de página no quadro (`quadro-04`): o que é um bloco, quais blocos um fio já usa e quando
 * duas ligações são a mesma. A extração é **uma só** — o mural a aplica à folha pintada; o
 * inspetor, a tela e o editor, ao Markdown renderizado —, para o índice do bloco nunca divergir.
 * Achar o trecho de uma âncora é do `shared/` (`resolverTrecho`).
 */
import type { DomSanitizer } from '@angular/platform-browser';

import type {
  QuadroAncoraPontoDto,
  QuadroAncoraTrechoDto,
  QuadroFioDto,
} from '@contratados-rpg/shared/dtos/quadro';
import { QuadroAncoraTipoEnum } from '@contratados-rpg/shared/enums';
import { normalizarTrecho, resolverTrecho } from '@contratados-rpg/shared/validators';

import { renderizarMarkdownSeguro } from '../../shared/markdown/markdown-seguro';

const SELETOR_DE_BLOCO = 'p, h1, h2, h3, h4, h5, h6, li, tr, pre';
/** Elementos cujo texto não se cola ao do vizinho. */
const SEPARADOS = new Set(['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'TR', 'TD', 'TH', 'PRE']);

export interface BlocoDeTrecho {
  readonly elemento: HTMLElement;
  /** Texto sem formatação, já na forma em que é citado. */
  readonly texto: string;
}

function textoDe(no: Node, semListas: boolean): string {
  if (no.nodeType === Node.TEXT_NODE) return no.textContent ?? '';
  const nome = no.nodeName;
  if (nome === 'BR') return ' ';
  if (semListas && (nome === 'UL' || nome === 'OL')) return '';
  const interno = Array.from(no.childNodes, (filho) => textoDe(filho, semListas)).join('');
  return SEPARADOS.has(nome) ? ` ${interno} ` : interno;
}

/**
 * Os blocos de uma página renderizada, na ordem: parágrafo, título, item de lista (sem as
 * sublistas), linha de tabela e bloco de código. O que está dentro de um item de lista conta como o
 * item; bloco vazio não conta.
 */
export function extrairBlocos(raiz: ParentNode): readonly BlocoDeTrecho[] {
  return Array.from(raiz.querySelectorAll<HTMLElement>(SELETOR_DE_BLOCO)).flatMap((elemento) => {
    const item = elemento.nodeName === 'LI';
    if (!item && elemento.parentElement?.closest('li')) return [];
    const texto = normalizarTrecho(textoDe(elemento, item));
    return texto ? [{ elemento, texto }] : [];
  });
}

/** O trecho de onde o fio sai; `null` quando sai do item inteiro. */
export function trechoDeOrigem(fio: QuadroFioDto): QuadroAncoraTrechoDto | null {
  const ancora = fio.ancoraOrigem;
  return ancora?.tipo === QuadroAncoraTipoEnum.TRECHO ? ancora : null;
}

/** O ponto da foto de onde o fio sai (`quadro-05`); `null` quando não sai de um ponto. */
export function pontoDeOrigem(fio: QuadroFioDto): QuadroAncoraPontoDto | null {
  const ancora = fio.ancoraOrigem;
  return ancora?.tipo === QuadroAncoraTipoEnum.PONTO ? ancora : null;
}

/** Os textos dos blocos de uma página, a partir do Markdown dela. */
export function blocosDoMarkdown(markdown: string, sanitizer: DomSanitizer): readonly string[] {
  if (!markdown.trim()) return [];
  // `template` é inerte: nada é executado nem carregado.
  const molde = document.createElement('template');
  molde.innerHTML = renderizarMarkdownSeguro(markdown, sanitizer);
  return extrairBlocos(molde.content).map((bloco) => bloco.texto);
}

/** Quantos blocos distintos da página têm fio. */
export function contarTrechosLigados(
  ancoras: readonly QuadroAncoraTrechoDto[],
  blocos: readonly string[],
): number {
  const ligados = new Set(ancoras.map((ancora) => resolverTrecho(ancora, blocos)));
  ligados.delete(null);
  return ligados.size;
}

export interface LigacaoNova {
  readonly origemId: number;
  readonly destinoId: number;
  readonly ancora: QuadroAncoraTrechoDto | QuadroAncoraPontoDto | null;
}

/**
 * Já há este fio? Entre itens inteiros, basta o par, em qualquer sentido. Saindo de trechos ou de
 * pontos, o par se repete à vontade, desde que não do mesmo trecho da mesma página nem do mesmo
 * ponto da mesma foto.
 */
export function ligacaoRepetida(
  fios: readonly QuadroFioDto[],
  nova: LigacaoNova,
  blocosDaOrigem: readonly string[],
): boolean {
  const { origemId, destinoId, ancora } = nova;
  return fios.some((fio) => {
    const mesmoPar =
      (fio.lugarOrigemId === origemId && fio.lugarDestinoId === destinoId) ||
      (fio.lugarOrigemId === destinoId && fio.lugarDestinoId === origemId);
    if (!mesmoPar) return false;
    const existente = fio.ancoraOrigem;
    if (!existente || !ancora) return !existente && !ancora;
    if (fio.lugarOrigemId !== origemId) return false;
    if (existente.tipo === QuadroAncoraTipoEnum.PONTO) {
      return (
        ancora.tipo === QuadroAncoraTipoEnum.PONTO &&
        existente.x === ancora.x &&
        existente.y === ancora.y
      );
    }
    if (ancora.tipo === QuadroAncoraTipoEnum.PONTO) return false;
    const antes = resolverTrecho(existente, blocosDaOrigem);
    const agora = resolverTrecho(ancora, blocosDaOrigem);
    if (antes !== null || agora !== null) return antes === agora;
    return existente.citacao === ancora.citacao && existente.indiceBloco === ancora.indiceBloco;
  });
}
