import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, filter, finalize, merge, switchMap, tap } from 'rxjs';

import type {
  DocumentoBibliotecaAlteradaDto,
  DocumentoCriadoDto,
  DocumentoRecuperadoDto,
  DocumentoResumoDto,
} from '@contratados-rpg/shared/dtos/documento';
import { DocumentoAlteracaoEnum } from '@contratados-rpg/shared/enums';

import { TempoRealService } from '../../core/services/tempo-real.service';
import { NotificacaoService } from '../../shared/ui/notificacao/notificacao.service';
import { DocumentoService } from './documento.service';
import { DocumentoRevelacaoService } from './documento-revelacao.service';

/** Como a store é iniciada — a forma mestre só existe no painel flutuante (m9-11). */
export interface BibliotecaLeituraOpcoes {
  /**
   * Lista inteira (o backend já inclui os ocultos para o mestre): o aberto **não** fecha quando é
   * ocultado — só `REMOVIDO` fecha com o aviso — e Revelar/Ocultar fica disponível.
   */
  readonly mestre?: boolean;
  /** Leitor auxiliar do Caderno: não compete pela presença da Biblioteca no mesmo socket. */
  readonly informarPresenca?: boolean;
}

/**
 * Estado da Biblioteca em leitura (m9-05) — o que a página do jogador e a do espectador têm em
 * comum: a lista do revelado, o documento aberto e o tempo real. Provida por página (`providers:
 * [BibliotecaLeituraStore]`), vive e morre com ela.
 *
 * O recorte é do backend (m9-02): a lista já chega só com o revelado, e um oculto pedido direto
 * volta 404. Aqui nada é escondido por conta própria.
 *
 * **Tempo real:** todo `documento:alterado` da campanha (e a reconexão) refaz a lista. Do documento
 * aberto: `OCULTADO`/`REMOVIDO` fecham o painel com o aviso "Este documento não está mais
 * disponível."; uma versão nova (`ALTERADO`) recarrega o conteúdo em silêncio, sem esqueleto;
 * `REVELADO` só acrescenta à lista — nada abre sozinho, para não interromper quem está lendo. Se o
 * aberto sumir da lista sem evento (a reconexão depois de um ocultar perdido), fecha do mesmo
 * jeito.
 *
 * **Presença de leitura (m9-09):** a store informa ao gateway o documento aberto — ao abrir, ao
 * fechar (`null`), ao destruir a página (`null`) e de novo a cada reconexão, porque o backend perde
 * o estado do socket antigo. Só o mestre recebe quem está lendo; a exibição é da `m9-10`. O painel
 * flutuante (m9-11) também conta como leitura, enquanto está na tela: fechá-lo pausa a presença
 * (`pausarLeitura`) sem esquecer o aberto, e reabri-lo a retoma.
 *
 * **Forma mestre (m9-11, só o painel flutuante):** a mesma lista e o mesmo tempo real, com a lista
 * inteira e sem fechar o aberto no `OCULTADO` — ver {@link BibliotecaLeituraOpcoes}. A página do
 * mestre continua com o estado próprio (edição, upload, ordem), fora desta store.
 *
 * **Edição no painel (m9-13, forma mestre):** a store só sabe *que* há edição (`editando`) — o
 * rascunho, o salvar e o upload são da `DocumentoEdicao`, a mesma da página. Com edição aberta, uma
 * versão nova do aberto não é recarregada (vale o 409 no salvar, como na página) e Revelar/Ocultar
 * trava; o que a edição devolve entra por {@link acrescentarCriado}, {@link adotarAberto} e
 * {@link aplicarNoAberto}. Trocar ou fechar o documento encerra a edição — confirmar o descarte é
 * de quem monta, antes de chamar.
 *
 * **Remover e ordem da raiz (ui-47, forma mestre):** o painel ganhou o que antes era só da página —
 * `remover` (a confirmação é de quem monta, antes) e `reordenarRaiz` (a troca com o vizinho, com a
 * lista inteira, como a página). O eco `REMOVIDO` do próprio mestre não vira "indisponível".
 *
 * **Sala da campanha:** `entrarSalaCampanha`/`sairSalaCampanha` contam referência no
 * `TempoRealService`, então uma store dentro de uma tela que já está na sala (o painel flutuante)
 * não tira a tela dela ao ser destruída.
 */
@Injectable()
export class BibliotecaLeituraStore {
  private readonly documentoService = inject(DocumentoService);
  private readonly tempoRealService = inject(TempoRealService);
  private readonly notificacaoService = inject(NotificacaoService);
  private readonly documentoRevelacaoService = inject(DocumentoRevelacaoService);
  private readonly destroyRef = inject(DestroyRef);

  readonly documentos = signal<readonly DocumentoResumoDto[]>([]);
  readonly carregandoLista = signal(true);
  /** O documento escolhido — decide a vista do celular antes mesmo de ele carregar. */
  readonly abertoId = signal<number | null>(null);
  readonly aberto = signal<DocumentoRecuperadoDto | null>(null);
  /** A carga inicial da lista falhou — o painel mostra o erro com "Tentar novamente". */
  readonly erroLista = signal(false);
  /** Revelar/Ocultar em voo (forma mestre) — trava o botão para não repetir a mutação. */
  readonly emOperacao = signal(false);
  /** Edição do aberto em curso (forma mestre, m9-13). */
  readonly editando = signal(false);
  /** O id que este mestre remove: o eco `REMOVIDO` dele não é "removido em outra sessão". */
  private removendoId: number | null = null;

  /** Pedidos de recarga da lista (evento). */
  private readonly recarregar$ = new Subject<void>();
  /** A campanha desta página — `null` até `iniciar`; a presença só é informada depois dele. */
  private campanhaId: number | null = null;
  private mestre = false;
  private informarPresenca = true;
  /** `false` com o painel fechado: a presença informa `null` sem esquecer o aberto. */
  private leituraAtiva = true;

  /** Carrega a lista e entra na sala da campanha; sai dela quando a página é destruída. */
  iniciar(campanhaId: number, opcoes: BibliotecaLeituraOpcoes = {}): void {
    this.campanhaId = campanhaId;
    this.mestre = opcoes.mestre ?? false;
    this.informarPresenca = opcoes.informarPresenca ?? true;
    this.tempoRealService.conectar();
    this.tempoRealService.entrarSalaCampanha(campanhaId);
    this.destroyRef.onDestroy(() => {
      this.informarLeitura(null);
      this.tempoRealService.sairSalaCampanha(campanhaId);
    });

    // `reconexao$` (P-083): o backend perdeu a presença do socket antigo — informa o aberto de novo.
    this.tempoRealService.reconexao$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.informarLeitura(this.abertoId()));

    merge(
      this.recarregar$,
      this.tempoRealService.documentoAlterado$.pipe(
        filter((evento) => evento.campanhaId === campanhaId),
        tap((evento) => this.aoAlterarDocumento(evento)),
      ),
      // `reconexao$` (P-083): só reconexões futuras a este `iniciar`, nunca uma já ocorrida antes.
      this.tempoRealService.reconexao$,
    )
      .pipe(
        // `switchMap`: numa rajada de eventos, só a última lista vale.
        switchMap(() => this.documentoService.listar(campanhaId)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({ next: (documentos) => this.aplicarLista(documentos) });

    this.carregarLista();
  }

  /** "Tentar novamente" do erro de carga. */
  tentarNovamente(): void {
    if (this.campanhaId !== null && this.erroLista()) {
      this.carregarLista();
    }
  }

  /** Painel fechado: o aberto deixa de contar como leitura, mas continua escolhido. */
  pausarLeitura(): void {
    if (this.leituraAtiva) {
      this.leituraAtiva = false;
      this.informarLeitura(null);
    }
  }

  /** Painel de novo na tela: volta a informar o aberto. */
  retomarLeitura(): void {
    if (!this.leituraAtiva) {
      this.leituraAtiva = true;
      this.informarLeitura(this.abertoId());
    }
  }

  /**
   * Revelar/Ocultar o aberto (forma mestre) — a regra é a do `DocumentoRevelacaoService`, a mesma
   * da página; aqui só a versão nova é aplicada ao aberto e ao resumo, para o próximo evento não
   * recarregar à toa.
   */
  alternarRevelacao(): void {
    const documento = this.aberto();
    if (!this.mestre || !documento || this.emOperacao() || this.editando()) {
      return;
    }
    this.emOperacao.set(true);
    this.documentoRevelacaoService
      .alternar(documento)
      .pipe(
        finalize(() => this.emOperacao.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (resposta) =>
          this.aplicarNoAberto(resposta.id, {
            revelado: resposta.revelado,
            updatedDate: resposta.updatedDate,
          }),
      });
  }

  /**
   * Remover o aberto (forma mestre, ui-47) — quem monta confirma antes. A lista perde o documento,
   * o painel fecha e o toast de sucesso sai daqui, como na página.
   */
  remover(): void {
    const documento = this.aberto();
    if (!this.mestre || !documento || this.emOperacao() || this.editando()) {
      return;
    }
    this.removendoId = documento.id;
    this.emOperacao.set(true);
    this.documentoService
      .remover(documento.id)
      .pipe(
        finalize(() => this.emOperacao.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.documentos.update((documentos) =>
            documentos.filter((item) => item.id !== documento.id),
          );
          if (this.abertoId() === documento.id) {
            this.fecharDocumento();
          }
          this.notificacaoService.notificar({
            severidade: 'sucesso',
            resumo: 'Documento removido',
            detalhe: documento.titulo,
          });
        },
      });
  }

  /**
   * Troca um documento da raiz com o vizinho (forma mestre, ui-47). O backend exige a lista
   * **inteira** (m9-02): a troca é feita sobre ela e enviada completa, como na página.
   */
  reordenarRaiz(documentoId: number, vizinhoId: number): void {
    const campanhaId = this.campanhaId;
    const ordem = this.documentos().map((item) => item.id);
    const origem = ordem.indexOf(documentoId);
    const destino = ordem.indexOf(vizinhoId);
    if (
      !this.mestre ||
      campanhaId === null ||
      origem < 0 ||
      destino < 0 ||
      this.emOperacao() ||
      this.editando()
    ) {
      return;
    }
    [ordem[origem], ordem[destino]] = [ordem[destino], ordem[origem]];
    this.emOperacao.set(true);
    this.documentoService
      .reordenar(campanhaId, ordem)
      .pipe(
        finalize(() => this.emOperacao.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({ next: (documentos) => this.aplicarLista(documentos) });
  }

  /** Editar o aberto (forma mestre). */
  iniciarEdicao(): void {
    if (this.mestre && this.aberto()) {
      this.editando.set(true);
    }
  }

  encerrarEdicao(): void {
    this.editando.set(false);
  }

  /**
   * Criado pelo "Novo documento" (forma mestre): entra na lista (oculto, no fim) e abre já em
   * edição — o `IMAGEM`, pedindo o arquivo. O próximo evento traz a lista do backend.
   */
  acrescentarCriado(documento: DocumentoCriadoDto): void {
    if (!this.mestre) {
      return;
    }
    this.documentos.update((documentos) => [
      ...documentos.filter((item) => item.id !== documento.id),
      documento,
    ]);
    if (documento.id !== this.abertoId()) {
      this.abertoId.set(documento.id);
      this.informarLeitura(documento.id);
    }
    this.aberto.set(documento);
    this.editando.set(true);
  }

  /** Versão inteira devolvida pela edição (salvar, "Recarregar"): vale no aberto e no resumo. */
  adotarAberto(documento: DocumentoRecuperadoDto): void {
    if (this.abertoId() === documento.id) {
      this.aberto.set(documento);
    }
    this.aplicarNoAberto(documento.id, {
      titulo: documento.titulo,
      updatedDate: documento.updatedDate,
    });
  }

  /**
   * Resposta de uma escrita do próprio mestre (revelar, ocultar, imagem): adota a versão nova no
   * aberto e no resumo — senão o próximo evento recarregaria à toa e a edição levaria o próprio
   * 409.
   */
  aplicarNoAberto(
    id: number,
    alteracao: Partial<
      Pick<DocumentoRecuperadoDto, 'titulo' | 'revelado' | 'imagemUrl' | 'updatedDate'>
    >,
  ): void {
    this.aberto.update((aberto) =>
      aberto && aberto.id === id ? { ...aberto, ...alteracao } : aberto,
    );
    this.documentos.update((documentos) =>
      documentos.map((item) => (item.id === id ? { ...item, ...alteracao } : item)),
    );
  }

  /** A lista alterna entre o documento aberto e o painel vazio. */
  selecionar(id: number): void {
    if (id === this.abertoId()) {
      this.fecharDocumento();
      return;
    }
    this.abrirDocumento(id);
  }

  /** Resultado da busca abre sem alternar a seleção atual. */
  abrirDocumento(id: number): void {
    if (id !== this.abertoId()) {
      this.carregar(id, false);
    }
  }

  /** "Voltar" do celular: fecha o documento e mostra a lista. */
  fecharDocumento(): void {
    const estavaAberto = this.abertoId() !== null;
    this.editando.set(false);
    this.abertoId.set(null);
    this.aberto.set(null);
    if (estavaAberto) {
      this.informarLeitura(null);
    }
  }

  private carregarLista(): void {
    const campanhaId = this.campanhaId;
    if (campanhaId === null) {
      return;
    }
    this.erroLista.set(false);
    this.carregandoLista.set(true);
    this.documentoService
      .listar(campanhaId)
      .pipe(
        finalize(() => this.carregandoLista.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (documentos) => this.documentos.set(documentos),
        error: () => this.erroLista.set(true),
      });
  }

  /** `silencioso`: troca o conteúdo sem passar pelo esqueleto (versão nova do mesmo documento). */
  private carregar(id: number, silencioso: boolean): void {
    const trocou = id !== this.abertoId();
    this.abertoId.set(id);
    if (trocou) {
      this.editando.set(false);
      this.informarLeitura(id);
    }
    if (!silencioso) {
      this.aberto.set(null);
    }
    this.documentoService
      .recuperar(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (documento) => {
          if (this.abertoId() === documento.id) {
            this.aberto.set(documento);
          }
        },
        error: () => {
          // Ocultado entre a lista e o clique (404): o painel não fica preso no esqueleto.
          if (this.abertoId() === id) {
            this.fecharIndisponivel();
          }
        },
      });
  }

  /**
   * Nova lista. O aberto saiu dela? Fecha com o aviso. A versão dele mudou? Recarrega em silêncio —
   * menos com edição em curso, em que vale o 409 no salvar. Enquanto o aberto ainda carrega, a
   * resposta do `recuperar` é que manda.
   */
  private aplicarLista(documentos: readonly DocumentoResumoDto[]): void {
    this.documentos.set(documentos);
    this.erroLista.set(false);
    const abertoId = this.abertoId();
    if (abertoId === null) {
      return;
    }
    const resumo = documentos.find((item) => item.id === abertoId);
    if (!resumo) {
      // Editando o que acabou de criar, uma lista pedida antes da criação pode chegar depois dela
      // (eco antes do REST): a remoção de verdade chega pelo `REMOVIDO`, que fecha do mesmo jeito.
      if (!(this.mestre && this.editando())) {
        this.fecharIndisponivel();
      }
      return;
    }
    const aberto = this.aberto();
    if (aberto && !this.editando() && resumo.updatedDate !== aberto.updatedDate) {
      this.carregar(abertoId, true);
    }
  }

  private aoAlterarDocumento(evento: DocumentoBibliotecaAlteradaDto): void {
    // O mestre continua vendo o oculto: para ele, só a remoção tira o documento da frente.
    const fecha =
      evento.alteracao === DocumentoAlteracaoEnum.REMOVIDO ||
      (!this.mestre && evento.alteracao === DocumentoAlteracaoEnum.OCULTADO);
    if (evento.documentoId !== null && evento.documentoId === this.removendoId) {
      return;
    }
    if (evento.documentoId !== null && evento.documentoId === this.abertoId() && fecha) {
      this.fecharIndisponivel();
    }
  }

  private informarLeitura(documentoId: number | null): void {
    if (this.campanhaId !== null && this.informarPresenca) {
      this.tempoRealService.informarLeitura(
        this.campanhaId,
        this.leituraAtiva ? documentoId : null,
      );
    }
  }

  private fecharIndisponivel(): void {
    this.fecharDocumento();
    this.notificacaoService.notificar({
      severidade: 'aviso',
      resumo: 'Documento indisponível',
      detalhe: 'Este documento não está mais disponível.',
    });
  }
}
