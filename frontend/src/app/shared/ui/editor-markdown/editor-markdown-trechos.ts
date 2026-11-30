/**
 * Ação opcional por bloco do editor Markdown: uma decoração do ProseMirror, fora do documento (não
 * é gravada nem sincronizada pelo Yjs). Bloco = parágrafo, título, item de lista (sem as
 * sublistas), linha de tabela ou bloco de código; o vazio não conta. A ação do bloco onde está o
 * cursor leva uma marca: nas telas estreitas só ela aparece, porque o alvo de toque é mais alto que
 * a linha.
 */
import type { Node as NoDoDocumento } from '@milkdown/kit/prose/model';
import { Plugin } from '@milkdown/kit/prose/state';
import { Decoration, DecorationSet } from '@milkdown/kit/prose/view';
import { $prose } from '@milkdown/kit/utils';

export interface EditorMarkdownTrecho {
  /** Texto do bloco, sem formatação. */
  readonly texto: string;
  /** Posição do bloco entre os blocos não vazios da página. */
  readonly indice: number;
}

export type MontarAcaoDeTrecho = (
  hospedeiro: HTMLElement,
  obterTrecho: () => EditorMarkdownTrecho | null,
) => () => void;

export interface BlocoDoEditor {
  readonly texto: string;
  /** Início do primeiro texto do bloco, onde a ação é ancorada. */
  readonly posicao: number;
}

const BLOCOS_DE_TEXTO = new Set(['paragraph', 'heading', 'code_block']);
const LINHAS = new Set(['table_row', 'table_header_row']);
const LISTAS = new Set(['bullet_list', 'ordered_list']);

function textoDoBloco(no: NoDoDocumento): string {
  if (no.isTextblock) return no.textBetween(0, no.content.size, ' ', ' ');
  const partes: string[] = [];
  no.forEach((filho) => {
    if (!LISTAS.has(filho.type.name)) partes.push(textoDoBloco(filho));
  });
  return partes.join(' ');
}

function inicioDoTexto(no: NoDoDocumento, posicao: number): number | null {
  if (no.isTextblock) return posicao + 1;
  let achado: number | null = null;
  no.forEach((filho, deslocamento) => {
    if (achado === null && !LISTAS.has(filho.type.name)) {
      achado = inicioDoTexto(filho, posicao + 1 + deslocamento);
    }
  });
  return achado;
}

export function blocosDoEditor(documento: NoDoDocumento): readonly BlocoDoEditor[] {
  const blocos: BlocoDoEditor[] = [];
  const visitar = (no: NoDoDocumento, posicao: number, dentroDeItem: boolean): void => {
    const nome = no.type.name;
    const item = nome === 'list_item';
    if (item || (!dentroDeItem && (BLOCOS_DE_TEXTO.has(nome) || LINHAS.has(nome)))) {
      const texto = textoDoBloco(no).replace(/\s+/g, ' ').trim();
      const inicio = inicioDoTexto(no, posicao);
      if (texto && inicio !== null) blocos.push({ texto, posicao: inicio });
      // A linha de tabela é um bloco só; dentro do item de lista ainda há as sublistas.
      if (!item) return;
    }
    no.forEach((filho, deslocamento) =>
      visitar(filho, posicao + 1 + deslocamento, dentroDeItem || item),
    );
  };
  documento.forEach((filho, deslocamento) => visitar(filho, deslocamento, false));
  return blocos;
}

export function acaoPorTrecho(montar: MontarAcaoDeTrecho) {
  const desmontagens = new WeakMap<Node, () => void>();
  return $prose(
    () =>
      new Plugin({
        props: {
          decorations: (estado) => {
            const blocos = blocosDoEditor(estado.doc);
            // O último bloco que começa antes do cursor; no começo do documento, o primeiro.
            const doCursor = Math.max(
              0,
              blocos.filter((bloco) => bloco.posicao <= estado.selection.from).length - 1,
            );
            return DecorationSet.create(
              estado.doc,
              blocos.map((bloco, ordem) =>
                Decoration.widget(
                  bloco.posicao,
                  (view, obterPosicao) => {
                    const hospedeiro = document.createElement('span');
                    hospedeiro.className = 'editor-markdown__ancora-trecho';
                    hospedeiro.classList.toggle(
                      'editor-markdown__ancora-trecho--do-cursor',
                      ordem === doCursor,
                    );
                    hospedeiro.contentEditable = 'false';
                    // Lido no clique: o texto e o índice mudam enquanto se escreve.
                    const obterTrecho = (): EditorMarkdownTrecho | null => {
                      const posicao = obterPosicao();
                      const blocos = blocosDoEditor(view.state.doc);
                      const indice = blocos.findIndex((item) => item.posicao === posicao);
                      return indice < 0 ? null : { texto: blocos[indice].texto, indice };
                    };
                    desmontagens.set(hospedeiro, montar(hospedeiro, obterTrecho));
                    return hospedeiro;
                  },
                  {
                    // Chave diferente: o ProseMirror redesenha ao ganhar ou perder o cursor.
                    key: ordem === doCursor ? 'trecho-do-cursor' : 'trecho',
                    side: -1,
                    ignoreSelection: true,
                    stopEvent: () => true,
                    destroy: (no) => desmontagens.get(no)?.(),
                  },
                ),
              ),
            );
          },
        },
      }),
  );
}
