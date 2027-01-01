import { Component, DestroyRef, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, of } from 'rxjs';

import type { DocumentoOrganizacaoRecuperadaDto, DocumentoResumoDto } from '@contratados-rpg/shared/dtos/documento';
import type { PaginaCadernoResumoDto } from '@contratados-rpg/shared/dtos/pagina-caderno';
import { TipoCalendarioAnexoEnum } from '@contratados-rpg/shared/enums';

import { Icone } from '../../../../shared/icone/icone.component';
import { AutoFocus } from '../../../../shared/auto-focus/auto-focus.directive';
import { Tooltip } from '../../../../shared/tooltip/tooltip.directive';
import { Botao } from '../../../../shared/ui/botao/botao.component';
import { BotaoIcone } from '../../../../shared/ui/botao-icone/botao-icone.component';
import { Campo } from '../../../../shared/ui/campo/campo.component';
import { Chip } from '../../../../shared/ui/chip/chip.component';
import { EstadoVazio } from '../../../../shared/ui/estado-vazio/estado-vazio.component';
import { Esqueleto } from '../../../../shared/ui/esqueleto/esqueleto.component';
import { Modal } from '../../../../shared/ui/modal/modal.component';
import { PastaLinha } from '../../../../shared/ui/pasta-linha/pasta-linha.component';
import { Segmentado } from '../../../../shared/ui/segmentado/segmentado.component';
import { SegmentadoItem } from '../../../../shared/ui/segmentado/segmentado-item.component';
import { DocumentoCartao } from '../../../documento/componentes/documento-cartao/documento-cartao.component';
import { linhasVisiveis, montarArvore, type LinhaArvore, type NoPasta } from '../../../documento/documento-arvore';
import { DocumentoService } from '../../../documento/documento.service';
import { PaginaCadernoService } from '../../../pagina-caderno/pagina-caderno.service';
import { CalendarioService } from '../../calendario.service';
import { Linha } from '../../../../shared/ui/linha/linha.component';

/** Onde os anexos escolhidos ficam presos: um acontecimento ou um dia. */
export type CalendarioAtrelarAlvo =
  | { readonly tipo: 'EVENTO'; readonly eventoId: number; readonly rotulo: string }
  | { readonly tipo: 'DIA'; readonly data: string; readonly rotulo: string };

type Aba = 'DOCUMENTO' | 'PAGINA';
type Escopo = 'ESQUADRAO' | 'MEU';

const CHAVE_ESCOPO = 'calendario-atrelar-escopo';

/** Lembra, neste aparelho, qual caderno foi usado por último. Falha de armazenamento não importa. */
function lerEscopoLembrado(): Escopo {
  try {
    return localStorage.getItem(CHAVE_ESCOPO) === 'MEU' ? 'MEU' : 'ESQUADRAO';
  } catch {
    return 'ESQUADRAO';
  }
}

function lembrarEscopo(escopo: Escopo): void {
  try {
    localStorage.setItem(CHAVE_ESCOPO, escopo);
  } catch {
    // Sem armazenamento: só não lembra.
  }
}

/** Todos os documentos de uma pasta e das subpastas dela. */
export function documentosDaPasta(no: NoPasta): readonly DocumentoResumoDto[] {
  return [...no.documentos, ...no.pastas.flatMap((filha) => documentosDaPasta(filha))];
}

/**
 * Modal "Atrelar": duas abas — Biblioteca (árvore de pastas, busca, "já atrelado" e o selo
 * Oculto/Revelado para o mestre) e Caderno ("Caderno do esquadrão" e "Meu caderno", com busca) — e
 * seleção múltipla. As listas já vêm recortadas pelo backend para quem atrela; o backend recusa de
 * novo um alvo que o usuário não pode abrir. Análogo: o vínculo à Biblioteca do Caderno.
 */
@Component({
  selector: 'app-calendario-atrelar-dialog',
  imports: [
    Linha, AutoFocus,
    Botao,
    BotaoIcone,
    Campo,
    Chip,
    DocumentoCartao,
    EstadoVazio,
    Esqueleto,
    Icone,
    Modal,
    PastaLinha,
    Segmentado,
    SegmentadoItem,
    Tooltip,
  ],
  templateUrl: './calendario-atrelar-dialog.component.html',
  styleUrl: './calendario-atrelar-dialog.component.scss',
})
export class CalendarioAtrelarDialog implements OnInit {
  private readonly documentoService = inject(DocumentoService);
  private readonly paginaService = inject(PaginaCadernoService);
  private readonly calendarioService = inject(CalendarioService);
  private readonly destroyRef = inject(DestroyRef);

  readonly campanhaId = input.required<number>();
  readonly alvo = input.required<CalendarioAtrelarAlvo>();
  readonly abaInicial = input<Aba>('DOCUMENTO');
  readonly ehMestre = input(false);
  /** Ids de documentos e de páginas que já estão presos a este lugar. */
  readonly documentosAtrelados = input<readonly number[]>([]);
  readonly paginasAtreladas = input<readonly number[]>([]);

  readonly salvou = output<void>();
  readonly fechou = output<void>();

  protected readonly aba = signal<Aba>('DOCUMENTO');
  protected readonly escopo = signal<Escopo>(lerEscopoLembrado());
  protected readonly busca = signal('');

  protected readonly carregandoDocumentos = signal(true);
  protected readonly carregandoPaginas = signal(true);
  protected readonly erro = signal('');
  protected readonly salvando = signal(false);

  private readonly documentos = signal<readonly DocumentoResumoDto[]>([]);
  private readonly organizacao = signal<DocumentoOrganizacaoRecuperadaDto | null>(null);
  private readonly paginasEsquadrao = signal<readonly PaginaCadernoResumoDto[]>([]);
  private readonly paginasMeuCaderno = signal<readonly PaginaCadernoResumoDto[]>([]);
  private readonly pastasRecolhidas = signal<ReadonlySet<number>>(new Set());

  protected readonly selecionadosDocumentos = signal<ReadonlySet<number>>(new Set());
  protected readonly selecionadasPaginas = signal<ReadonlySet<number>>(new Set());
  protected readonly total = computed(
    () => this.selecionadosDocumentos().size + this.selecionadasPaginas().size,
  );

  protected readonly titulo = computed(() => `Atrelar a ${this.alvo().rotulo}`);
  private readonly termo = computed(() => this.busca().trim().toLocaleLowerCase('pt-BR'));

  /** Árvore da Biblioteca; com busca, os documentos que casam ficam todos à vista. */
  protected readonly linhasDocumentos = computed<LinhaArvore[]>(() => {
    const termo = this.termo();
    const arvore = montarArvore(this.organizacao(), this.documentos());
    if (termo) {
      return this.documentos()
        .filter((documento) => documento.titulo.toLocaleLowerCase('pt-BR').includes(termo))
        .map((documento) => ({
          tipo: 'documento' as const,
          documento,
          nivel: 0,
          pastaMaeId: null,
          primeiro: false,
          ultimo: false,
        }));
    }
    const recolhidas = this.pastasRecolhidas();
    const expandidas = new Set([...arvore.porId.keys()].filter((id) => !recolhidas.has(id)));
    return linhasVisiveis(arvore, expandidas);
  });

  protected readonly paginasVisiveis = computed(() => {
    const termo = this.termo();
    const lista = this.escopo() === 'ESQUADRAO' ? this.paginasEsquadrao() : this.paginasMeuCaderno();
    return termo ? lista.filter((pagina) => pagina.titulo.toLocaleLowerCase('pt-BR').includes(termo)) : lista;
  });

  ngOnInit(): void {
    this.aba.set(this.abaInicial());
    const campanhaId = this.campanhaId();
    this.documentoService
      .listar(campanhaId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (documentos) => {
          this.documentos.set(documentos);
          this.carregandoDocumentos.set(false);
        },
        error: () => {
          this.carregandoDocumentos.set(false);
          this.erro.set('Não foi possível carregar a Biblioteca.');
        },
      });
    this.documentoService
      .recuperarOrganizacao(campanhaId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (organizacao) => this.organizacao.set(organizacao), error: () => undefined });
    forkJoin({
      esquadrao: this.paginaService.listarPaginasEsquadrao(campanhaId),
      meu: this.paginaService.listarPaginas(campanhaId),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ esquadrao, meu }) => {
          this.paginasEsquadrao.set(esquadrao);
          this.paginasMeuCaderno.set(meu);
          this.carregandoPaginas.set(false);
        },
        error: () => {
          this.carregandoPaginas.set(false);
          this.erro.set('Não foi possível carregar o Caderno.');
        },
      });
  }

  protected aoDigitarBusca(evento: Event): void {
    this.busca.set((evento.target as HTMLInputElement).value);
  }

  protected alternarPasta(id: number): void {
    this.pastasRecolhidas.update((atual) => {
      const proximo = new Set(atual);
      if (!proximo.delete(id)) {
        proximo.add(id);
      }
      return proximo;
    });
  }

  protected pastaAberta(id: number): boolean {
    return !this.pastasRecolhidas().has(id);
  }

  protected escolherEscopo(escopo: Escopo): void {
    this.escopo.set(escopo);
    lembrarEscopo(escopo);
  }

  /** Documentos da pasta que ainda podem ser escolhidos (o que já está atrelado fica de fora). */
  private selecionaveisDaPasta(no: NoPasta): number[] {
    return documentosDaPasta(no)
      .map((documento) => documento.id)
      .filter((id) => !this.jaAtrelado('DOCUMENTO', id));
  }

  protected pastaInteiraSelecionada(no: NoPasta): boolean {
    const ids = this.selecionaveisDaPasta(no);
    return ids.length > 0 && ids.every((id) => this.selecionadosDocumentos().has(id));
  }

  protected pastaSemSelecionaveis(no: NoPasta): boolean {
    return this.selecionaveisDaPasta(no).length === 0;
  }

  /** Marca todos os documentos da pasta (e subpastas); se já estão todos marcados, desmarca. */
  protected alternarPastaInteira(no: NoPasta): void {
    const ids = this.selecionaveisDaPasta(no);
    const todos = this.pastaInteiraSelecionada(no);
    this.selecionadosDocumentos.update((atual) => {
      const proximo = new Set(atual);
      ids.forEach((id) => (todos ? proximo.delete(id) : proximo.add(id)));
      return proximo;
    });
  }

  protected jaAtrelado(tipo: Aba, id: number): boolean {
    return (tipo === 'DOCUMENTO' ? this.documentosAtrelados() : this.paginasAtreladas()).includes(id);
  }

  protected alternarDocumento(id: number): void {
    this.alternar(this.selecionadosDocumentos, id);
  }

  protected alternarPagina(id: number): void {
    this.alternar(this.selecionadasPaginas, id);
  }

  private alternar(conjunto: ReturnType<typeof signal<ReadonlySet<number>>>, id: number): void {
    conjunto.update((atual) => {
      const proximo = new Set(atual);
      if (!proximo.delete(id)) {
        proximo.add(id);
      }
      return proximo;
    });
  }

  protected confirmar(): void {
    if (this.salvando() || this.total() === 0) {
      return;
    }
    const alvo = this.alvo();
    const lugar =
      alvo.tipo === 'EVENTO'
        ? { eventoId: alvo.eventoId, anexoData: null }
        : { eventoId: null, anexoData: alvo.data };
    const pedidos = [
      ...[...this.selecionadosDocumentos()].map((documentoId) =>
        this.calendarioService.criarAnexo(this.campanhaId(), {
          tipo: TipoCalendarioAnexoEnum.DOCUMENTO,
          ...lugar,
          documentoId,
          paginaCadernoId: null,
        }),
      ),
      ...[...this.selecionadasPaginas()].map((paginaCadernoId) =>
        this.calendarioService.criarAnexo(this.campanhaId(), {
          tipo: TipoCalendarioAnexoEnum.PAGINA_CADERNO,
          ...lugar,
          documentoId: null,
          paginaCadernoId,
        }),
      ),
    ];
    this.salvando.set(true);
    this.erro.set('');
    forkJoin(pedidos.length > 0 ? pedidos : [of(null)])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.salvando.set(false);
          this.salvou.emit();
        },
        error: () => {
          this.salvando.set(false);
          this.erro.set('Não foi possível atrelar. Algum item pode ter deixado de estar disponível.');
        },
      });
  }
}
