import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

import type {
  DocumentoRecuperadoDto,
  DocumentoResumoDto,
} from '@contratados-rpg/shared/dtos/documento';

import { Icone } from '../../../../shared/icone/icone.component';
import { BotaoIcone } from '../../../../shared/ui/botao-icone/botao-icone.component';
import { NENHUM_LEITOR, type DocumentoLeitoresPorDocumento } from '../../documento-leitores';
import { BibliotecaCorpo } from '../biblioteca-corpo/biblioteca-corpo.component';
import { LeitorDocumento } from '../leitor-documento/leitor-documento.component';
import type { DocumentoMovimento } from '../lista-documentos/lista-documentos.component';

/**
 * Estrutura comum da Biblioteca (m9-05) — a composição da página do mestre da `m9-04`, agora
 * usada pelas três visões (mestre, jogador, espectador): a casca do hub de cenas (cabeçalho com
 * voltar, `//`, "Biblioteca", nome da campanha) em volta do corpo — a lista com a busca no topo e o
 * painel do documento aberto, que desde a `m9-11` é o `BibliotecaCorpo`, o mesmo do painel
 * flutuante. Os inputs e outputs do corpo só atravessam esta casca, e os dois slots de documento
 * são reprojetados nele.
 *
 * Só apresenta — o estado (lista, documento aberto, tempo real) é da página. O que muda por papel
 * entra por input (`mostrarEstado`, `ordenavel`, os textos dos vazios) e por projeção:
 * - `[bibliotecaAcaoLista]`: a ação da lista (o "Novo documento" do mestre), no mesmo lugar do
 *   painel flutuante (ui-47);
 * - `[bibliotecaCorpoDocumento]`: o corpo do documento aberto — sem projeção, o `LeitorDocumento`.
 *
 * As ações do documento aberto são do corpo (`DocumentoAcoes`, ui-47): aqui só atravessam `gerir`,
 * `podeRevelar`, `editando` e os eventos.
 */
@Component({
  selector: 'app-biblioteca-layout',
  imports: [RouterLink, Icone, BotaoIcone, BibliotecaCorpo, LeitorDocumento],
  templateUrl: './biblioteca-layout.component.html',
  styleUrl: './biblioteca-layout.component.scss',
})
export class BibliotecaLayout {
  readonly campanhaId = input.required<number>();
  readonly campanhaNome = input('');
  /** Destino do "voltar" do cabeçalho — a campanha, ou o painel do espectador. */
  readonly voltarRota = input.required<readonly (string | number)[]>();
  readonly voltarRotulo = input.required<string>();

  readonly documentos = input.required<readonly DocumentoResumoDto[]>();
  readonly carregandoLista = input(false);
  /** O documento escolhido — decide a vista do celular antes mesmo de ele carregar. */
  readonly abertoId = input<number | null>(null);
  /** O documento aberto já carregado; `null` com `abertoId` é o esqueleto do painel. */
  readonly documento = input<DocumentoRecuperadoDto | null>(null);

  /** Chip Revelado/Oculto na lista, na busca e no documento aberto — só o mestre. */
  readonly mostrarEstado = input(false);
  /**
   * Quem está lendo cada documento (m9-10) — chip "N lendo" na lista e na busca, "Lendo agora" no
   * documento aberto. Só o mestre passa; a mesa fica com o mapa vazio e nada aparece.
   */
  readonly leitoresPorDocumento = input<DocumentoLeitoresPorDocumento>(NENHUM_LEITOR);
  /** Ordem manual da raiz (modo Organizar e ⋯ do aberto) — só o mestre. */
  readonly ordenavel = input(false);
  /** Ações do mestre no documento aberto (ui-47). */
  readonly gerir = input(false);
  readonly podeRevelar = input(true);
  readonly editando = input(false);
  /**
   * Há uma `app-coluna-acoes` projetada em `[bibliotecaColuna]` (ui-43, só o mestre): a casca a põe
   * antes do conteúdo e, no celular, mantém o piso da barra inferior que ela vira.
   */
  readonly comColuna = input(false);
  readonly bloqueado = input(false);

  readonly vazioTitulo = input.required<string>();
  readonly vazioApoio = input.required<string>();
  readonly painelVazioApoio = input.required<string>();

  readonly selecionar = output<number>();
  /** Navegação pela busca: abre sem alternar o documento já aberto. */
  readonly abrir = output<number>();
  readonly mover = output<DocumentoMovimento>();
  /** "Voltar" do celular: a página fecha o documento (o mestre pergunta antes, se há rascunho). */
  readonly fecharDocumento = output<void>();
  readonly alternarRevelacao = output<void>();
  readonly editar = output<void>();
  readonly remover = output<void>();
}
