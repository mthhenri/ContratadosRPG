import { Editor, parserCtx, rootCtx } from '@milkdown/kit/core';
import { commonmark } from '@milkdown/kit/preset/commonmark';
import { gfm } from '@milkdown/kit/preset/gfm';
import { prosemirrorToYXmlFragment } from 'y-prosemirror';
import * as Y from 'yjs';

import { tabelaAdmiteSoCabecalho } from './editor-markdown-tabela';

/**
 * Documento Yjs (base64) de um texto em Markdown, para uma página que passa ao modo colaborativo.
 * Usa o mesmo schema do editor (`editor-markdown-fabrica.ts`: commonmark, gfm e a tabela própria)
 * e grava no fragmento `prosemirror`, o que o editor vincula.
 */
export async function criarEstadoColaborativoDoMarkdown(markdown: string): Promise<string> {
  const editor = await Editor.make()
    .config((contexto) => contexto.set(rootCtx, document.createElement('div')))
    .use(commonmark)
    .use(gfm)
    .use(tabelaAdmiteSoCabecalho)
    .create();
  const documento = new Y.Doc();
  try {
    editor.action((contexto) => {
      prosemirrorToYXmlFragment(
        contexto.get(parserCtx)(markdown),
        documento.getXmlFragment('prosemirror'),
      );
    });
    let binario = '';
    for (const byte of Y.encodeStateAsUpdate(documento)) binario += String.fromCharCode(byte);
    return btoa(binario);
  } finally {
    documento.destroy();
    await editor.destroy();
  }
}
