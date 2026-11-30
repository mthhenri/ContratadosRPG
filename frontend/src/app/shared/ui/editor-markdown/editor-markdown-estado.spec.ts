import { Editor, rootCtx } from '@milkdown/kit/core';
import { commonmark } from '@milkdown/kit/preset/commonmark';
import { gfm } from '@milkdown/kit/preset/gfm';
import { getMarkdown } from '@milkdown/kit/utils';
import { collab, collabServiceCtx } from '@milkdown/plugin-collab';
import { describe, expect, it } from 'vitest';
import * as Y from 'yjs';

import { criarEstadoColaborativoDoMarkdown } from './editor-markdown-estado';
import { tabelaAdmiteSoCabecalho } from './editor-markdown-tabela';

const TEXTO = `# Interrogatório

## Guarda-chaves

- chave **mestra**
- lanterna

| Hora | Quem |
| - | - |
| 22h | Vigia |

Ver [o laudo](#biblioteca-documento-5).
`;

/** Lê o estado como o editor colaborativo o lê: vinculado ao fragmento `prosemirror`. */
async function lerNoEditor(estado: string): Promise<string> {
  const documento = new Y.Doc();
  Y.applyUpdate(
    documento,
    Uint8Array.from(atob(estado), (caractere) => caractere.charCodeAt(0)),
  );
  const raiz = document.createElement('div');
  document.body.appendChild(raiz);
  const editor = await Editor.make()
    .config((contexto) => contexto.set(rootCtx, raiz))
    .use(commonmark)
    .use(gfm)
    .use(tabelaAdmiteSoCabecalho)
    .use(collab)
    .create();
  editor.action((contexto) => {
    contexto
      .get(collabServiceCtx)
      .bindDoc(documento)
      .bindXmlFragment(documento.getXmlFragment('prosemirror'))
      .connect();
  });
  const markdown = editor.action(getMarkdown());
  await editor.destroy();
  raiz.remove();
  documento.destroy();
  return markdown;
}

describe('criarEstadoColaborativoDoMarkdown', () => {
  it('preserva títulos, lista, tabela e link na volta pelo editor colaborativo', async () => {
    const markdown = await lerNoEditor(await criarEstadoColaborativoDoMarkdown(TEXTO));

    expect(markdown).toContain('# Interrogatório');
    expect(markdown).toContain('## Guarda-chaves');
    expect(markdown).toMatch(/[-*] chave \*\*mestra\*\*/);
    expect(markdown).toMatch(/[-*] lanterna/);
    expect(markdown).toMatch(/\|\s*Hora\s*\|\s*Quem\s*\|/);
    expect(markdown).toMatch(/\|\s*22h\s*\|\s*Vigia\s*\|/);
    expect(markdown).toContain('[o laudo](#biblioteca-documento-5)');
  });
});
