import { InjectionToken } from '@angular/core';
import { Editor, defaultValueCtx, editorViewCtx, rootCtx } from '@milkdown/kit/core';
import { history, redoCommand, undoCommand } from '@milkdown/kit/plugin/history';
import { listener, listenerCtx } from '@milkdown/kit/plugin/listener';
import {
  addColAfterCommand,
  addColBeforeCommand,
  addRowAfterCommand,
  addRowBeforeCommand,
  exitTable,
  gfm,
  insertTableCommand,
} from '@milkdown/kit/preset/gfm';
import {
  commonmark,
  toggleEmphasisCommand,
  toggleStrongCommand,
} from '@milkdown/kit/preset/commonmark';
import { closeHistory, redoDepth, undoDepth } from '@milkdown/kit/prose/history';
import { type Command, type EditorState, Plugin } from '@milkdown/kit/prose/state';
import { deleteTable } from '@milkdown/kit/prose/tables';
import { $prose, callCommand, getMarkdown, replaceAll } from '@milkdown/kit/utils';
import { collab, collabServiceCtx } from '@milkdown/plugin-collab';
import {
  redo as refazerColaborativo,
  undo as desfazerColaborativo,
  yUndoPluginKey,
} from 'y-prosemirror';
import type { Awareness } from 'y-protocols/awareness';
import type { Doc } from 'yjs';

import {
  type AcaoMarkdown,
  type EstadoEditorMarkdown,
  alternarCitacao,
  alternarCodigoEmLinha,
  alternarLista,
  alternarTitulo,
  lerEstadoTabela,
  lerFormatosAtivos,
  sairDoBlocoDeCodigo,
} from './editor-markdown-formatos';
import {
  inserirLinhaAcimaDoCabecalho,
  removerEstruturaTabela,
  tabelaAdmiteSoCabecalho,
} from './editor-markdown-tabela';

import { acaoPorTrecho, type MontarAcaoDeTrecho } from './editor-markdown-trechos';
import { EditorMarkdownSelecoes, selecaoAdmiteLink, type EditorMarkdownSelecao } from './editor-markdown-selecao';

export const LIMITE_MARKDOWN = 100_000;
/** Folga padrão do ProseMirror ao rolar até o cursor (`scrollMargin`), em px. */
const MARGEM_ROLAGEM = 5;

export interface EditorMarkdownOpcoes {
  readonly raiz: HTMLElement;
  readonly valorInicial: string;
  readonly documentoColaborativo: Doc | null;
  /** Presença Yjs (cursor/seleção remotos) do modo colaborativo; ausente no caderno privado. */
  readonly awareness: Awareness | null;
  readonly aoAlterar: (markdown: string) => void;
  /** A cada atualização do ProseMirror (seleção, digitação, eco remoto). */
  readonly aoAlterarEstado: (estado: EstadoEditorMarkdown) => void;
  readonly aoAlterarSelecao?: (valida: boolean) => void;
  /** Sem debounce para consumidores que persistem o Markdown junto da transação Yjs. */
  readonly propagarImediatamente?: boolean;
  /** Presente: cada bloco ganha uma ação, que este callback desenha. */
  readonly montarAcaoDeTrecho?: MontarAcaoDeTrecho;
}

export interface EditorMarkdownInstancia {
  criar(): Promise<void>;
  capturarSelecao?(): EditorMarkdownSelecao | null;
  obterLinkNaSelecao?(): string | null;
  destruir(): void;
  obterMarkdown(): string;
  definirMarkdown(markdown: string): void;
  definirSomenteLeitura(somenteLeitura: boolean): void;
  aplicarAcao(acao: AcaoMarkdown): void;
  /** Barra ancorada sobre o fim do editor (mobile): o cursor não pode rolar para trás dela. */
  definirMargemInferiorRolagem(pixels: number): void;
}

type EditorMarkdownFactory = (opcoes: EditorMarkdownOpcoes) => EditorMarkdownInstancia;

export const EDITOR_MARKDOWN_FACTORY = new InjectionToken<EditorMarkdownFactory>(
  'EDITOR_MARKDOWN_FACTORY',
  {
    providedIn: 'root',
    factory: () => criarEditorMarkdown,
  },
);

function criarEditorMarkdown({
  raiz,
  valorInicial,
  documentoColaborativo,
  awareness,
  aoAlterar,
  aoAlterarEstado,
  aoAlterarSelecao,
  propagarImediatamente = false,
  montarAcaoDeTrecho,
}: EditorMarkdownOpcoes): EditorMarkdownInstancia {
  let editor: Editor | null = null;
  let conectado = false;
  const selecoes = new EditorMarkdownSelecoes();
  const colaborativo = documentoColaborativo !== null;

  const executar = (comando: Command): boolean =>
    editor!.action((contexto) => {
      const view = contexto.get(editorViewCtx);
      return comando(view.state, view.dispatch);
    });
  const chamar = (chave: Parameters<typeof callCommand>[0], payload?: unknown): boolean =>
    editor!.action(callCommand(chave, payload));

  const acoes = {
    // No colaborativo o histórico é o `yUndoPlugin` (pilha do Yjs, só edições locais); fora dele,
    // o plugin de histórico do Milkdown. Os dois nunca coexistem (ver `criar`).
    DESFAZER: () => (colaborativo ? executar(desfazerColaborativo) : chamar(undoCommand.key)),
    REFAZER: () => (colaborativo ? executar(refazerColaborativo) : chamar(redoCommand.key)),
    TITULO_1: () => executar(alternarTitulo(1)),
    TITULO_2: () => executar(alternarTitulo(2)),
    NEGRITO: () => chamar(toggleStrongCommand.key),
    ITALICO: () => chamar(toggleEmphasisCommand.key),
    CODIGO: () => executar(sairDoBlocoDeCodigo()) || executar(alternarCodigoEmLinha()),
    LISTA: () => executar(alternarLista('LISTA')),
    LISTA_NUMERADA: () => executar(alternarLista('LISTA_NUMERADA')),
    CITACAO: () => executar(alternarCitacao()),
    TABELA: () => chamar(insertTableCommand.key, { row: 3, col: 3 }),
    LINHA_ACIMA: () =>
      executar(inserirLinhaAcimaDoCabecalho()) || chamar(addRowBeforeCommand.key),
    LINHA_ABAIXO: () => chamar(addRowAfterCommand.key),
    LINHA_REMOVER: () => executar(removerEstruturaTabela('linha')),
    COLUNA_ESQUERDA: () => chamar(addColBeforeCommand.key),
    COLUNA_DIREITA: () => chamar(addColAfterCommand.key),
    COLUNA_REMOVER: () => executar(removerEstruturaTabela('coluna')),
    TABELA_SAIR: () => chamar(exitTable.key),
    TABELA_REMOVER: () => executar(deleteTable),
  } satisfies Record<AcaoMarkdown, () => boolean>;

  /**
   * Fecha o passo atual do histórico: ações da barra em sequência rápida (< 500 ms, o
   * `newGroupDelay` do ProseMirror e o `captureTimeout` do Yjs) se fundiam com a digitação e entre
   * si — desfazer um "Apagar tabela" feito logo depois de digitar voltava para antes da tabela.
   */
  const fecharPassoDoHistorico = (): void =>
    editor!.action((contexto) => {
      const view = contexto.get(editorViewCtx);
      if (colaborativo) yUndoPluginKey.getState(view.state)?.undoManager?.stopCapturing();
      else view.dispatch(closeHistory(view.state.tr));
    });

  const lerEstado = (estado: EditorState): EstadoEditorMarkdown => ({
    ativos: lerFormatosAtivos(estado),
    ...lerEstadoTabela(estado),
    // A pilha do Yjs só recebe a edição depois desta atualização do ProseMirror — no
    // colaborativo os dois botões ficam sempre habilitados em vez de mostrar um estado atrasado.
    podeDesfazer: colaborativo || undoDepth(estado) > 0,
    podeRefazer: colaborativo || redoDepth(estado) > 0,
  });
  // Estado da barra (ativos, tabela, histórico) pelo próprio ProseMirror — `click`/`keyup` no
  // host não viam seleção por toque (alças do celular) nem alteração remota do Yjs.
  const estadoBarra = $prose(
    () =>
      new Plugin({
        state: {
          init: () => null,
          apply: (transacao) => { selecoes.remapear(transacao); return null; },
        },
        view: (view) => {
          aoAlterarEstado(lerEstado(view.state));
          aoAlterarSelecao?.(selecaoAdmiteLink(view.state));
          return { update: (atualizada, anterior) => {
            aoAlterarEstado(lerEstado(atualizada.state));
            aoAlterarSelecao?.(selecaoAdmiteLink(atualizada.state));
            if (propagarImediatamente && editor &&
              !atualizada.state.doc.eq(anterior.doc)) {
              const markdown = editor.action(getMarkdown());
              if (markdown.length <= LIMITE_MARKDOWN) aoAlterar(markdown);
            }
          } };
        },
      }),
  );

  return {
    obterLinkNaSelecao: () => editor?.action((contexto) => {
      const selecao = contexto.get(editorViewCtx).state.selection;
      if (!selecao.empty) return null;
      return selecao.$from.marks().find((marca) => marca.type.name === 'link')?.attrs['href'] ?? null;
    }) ?? null,
    capturarSelecao: () => editor?.action((contexto) => selecoes.capturar(
      contexto.get(editorViewCtx), fecharPassoDoHistorico, fecharPassoDoHistorico,
    )) ?? null,
    criar: async () => {
      const construtor = Editor.make()
        .config((contexto) => {
          contexto.set(rootCtx, raiz);
          contexto.set(defaultValueCtx, valorInicial);
          contexto.get(listenerCtx).markdownUpdated((_contexto, markdown, anterior) => {
            if (markdown === anterior) return;
            if (markdown.length > LIMITE_MARKDOWN) {
              editor?.action(replaceAll(markdown.slice(0, LIMITE_MARKDOWN)));
              return;
            }
            // Neste modo o snapshot já foi emitido pelo update síncrono da view. O listener
            // continua responsável pelo limite, sem devolver um snapshot atrasado ao consumidor.
            if (!propagarImediatamente) aoAlterar(markdown);
          });
        })
        .use(commonmark)
        .use(gfm)
        // Depois do `gfm`: troca o nó `table` dele por um que aceita tabela só com cabeçalho.
        .use(tabelaAdmiteSoCabecalho)
        .use(listener)
        .use(estadoBarra)
        .use(collab);
      // Histórico local só fora do modo colaborativo: lá o `yUndoPlugin` do plugin-collab
      // já liga Mod-z/Mod-y/Mod-Shift-z, e o histórico do ProseMirror desfaria edições remotas.
      if (!colaborativo) construtor.use(history);
      if (montarAcaoDeTrecho) construtor.use(acaoPorTrecho(montarAcaoDeTrecho));
      editor = await construtor.create();
      // `collabServiceCtx` só é registrado pelo pipeline depois que `.use(collab)` roda —
      // chamar `bindDoc`/`connect` dentro do `.config()` acima (antes do pipeline existir)
      // lança `MilkdownError: Context not bind`. Precisa ser uma ação pós-`create()`.
      if (documentoColaborativo) {
        editor.action((contexto) => {
          const servico = contexto
            .get(collabServiceCtx)
            .bindDoc(documentoColaborativo)
            .bindXmlFragment(documentoColaborativo.getXmlFragment('prosemirror'));
          // `setAwareness` precisa vir antes de `connect()` — só aí o `#createPlugins()`
          // interno decide incluir o `yCursorPlugin` (cursor/seleção remotos, P-039).
          if (awareness) servico.setAwareness(awareness);
          servico.connect();
        });
        conectado = true;
      }
    },
    destruir: () => {
      selecoes.cancelar();
      // P-147: sair da colaboração antes, e de forma síncrona. O `y-prosemirror` agenda um
      // `dispatch` a cada mudança de presença e, com o editor já desmontado, ele estoura no
      // Milkdown ("editorState" não encontrado). Sem os plugins do Yjs, o agendado é ignorado.
      if (conectado) {
        conectado = false;
        editor!.action((contexto) => contexto.get(collabServiceCtx).disconnect());
      }
      editor?.destroy();
    },
    obterMarkdown: () => editor?.action(getMarkdown()) ?? valorInicial,
    // `flush` recria o EditorState: troca de página/`writeValue` zera o histórico, senão o
    // Ctrl+Z logo depois traria de volta o texto da página anterior.
    definirMarkdown: (markdown) => {
      selecoes.cancelar();
      editor?.action(replaceAll(markdown, true));
    },
    definirSomenteLeitura: (somenteLeitura) => {
      if (somenteLeitura) selecoes.cancelar();
      editor?.action((contexto) =>
        contexto.get(editorViewCtx).setProps({ editable: () => !somenteLeitura }),
      );
    },
    aplicarAcao: (acao) => {
      if (!editor) return;
      const passoProprio = acao !== 'DESFAZER' && acao !== 'REFAZER';
      if (passoProprio) fecharPassoDoHistorico();
      acoes[acao]();
      if (passoProprio) fecharPassoDoHistorico();
      editor.action((contexto) => contexto.get(editorViewCtx).focus());
    },
    definirMargemInferiorRolagem: (pixels) => {
      editor?.action((contexto) =>
        contexto.get(editorViewCtx).setProps({
          scrollMargin: {
            top: MARGEM_ROLAGEM,
            right: MARGEM_ROLAGEM,
            bottom: MARGEM_ROLAGEM + pixels,
            left: MARGEM_ROLAGEM,
          },
        }),
      );
    },
  };
}
