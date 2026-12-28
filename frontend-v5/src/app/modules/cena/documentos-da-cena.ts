import { HttpErrorResponse } from "@angular/common/http";
import { computed, inject, Injectable, signal } from "@angular/core";
import { takeUntilDestroyed, toObservable } from "@angular/core/rxjs-interop";
import type { CenaDocumentoResumoDto } from "@contratados-rpg/shared/dtos/cena";
import type { DocumentoRecuperadoDto } from "@contratados-rpg/shared/dtos/documento";
import {
  catchError, distinctUntilChanged, EMPTY, filter, finalize, merge, of, Subject, switchMap, tap,
  type Observable,
} from "rxjs";

import { TempoRealService } from "../../core/services/tempo-real.service";
import { DocumentoService } from "../documento/documento.service";
import { CenaService } from "./cena.service";

type Documentos = readonly CenaDocumentoResumoDto[];

interface CenaDosDocumentos {
  readonly campanhaId: number;
  readonly cenaId: number;
  /** Pelo caminho de quem só assiste: o espectador e o Mestre numa prévia. */
  readonly assistindo: boolean;
}

/** Os documentos da cena de Investigação e o que está no palco dela. */
@Injectable()
export class DocumentosDaCena {
  private readonly servico = inject(CenaService);
  private readonly biblioteca = inject(DocumentoService);
  private readonly tempoReal = inject(TempoRealService);

  private readonly leituras = new Subject<void>();
  private readonly leiturasDoPalco = new Subject<number | null>();
  private cena: CenaDosDocumentos | null = null;
  private readonly _documentos = signal<Documentos | null>(null);
  private readonly _falhou = signal(false);
  private readonly _palco = signal<DocumentoRecuperadoDto | null>(null);
  private readonly _palcoFalhou = signal(false);
  private readonly mudancas = signal(0);

  /** `null` até a primeira resposta. */
  readonly documentos = this._documentos.asReadonly();
  readonly falhou = this._falhou.asReadonly();
  readonly emOperacao = computed(() => this.mudancas() > 0);
  readonly noPalco = computed(() => this._documentos()?.find(({ noPalco }) => noPalco) ?? null);
  readonly palcoId = computed(() => this.noPalco()?.documentoId ?? null);
  /** O documento do palco com o texto ou a imagem; `null` enquanto carrega. */
  readonly palco = this._palco.asReadonly();
  readonly palcoFalhou = this._palcoFalhou.asReadonly();

  constructor() {
    this.leituras.pipe(switchMap(() => this.ler()), takeUntilDestroyed()).subscribe();
    merge(toObservable(this.palcoId).pipe(distinctUntilChanged()), this.leiturasDoPalco).pipe(
      switchMap((id) => this.lerPalco(id)), takeUntilDestroyed(),
    ).subscribe();
    const { tempoReal } = this;
    merge(
      tempoReal.cenaDocumentoAlterado$.pipe(filter(({ cenaId }) => cenaId === this.cena?.cenaId)),
      tempoReal.documentoAlterado$.pipe(
        filter(({ campanhaId }) => campanhaId === this.cena?.campanhaId),
        // O texto do que está no palco pode ter mudado sem a lista mudar.
        tap(({ documentoId }) => {
          if (documentoId !== null && documentoId === this.palcoId()) this.tentarPalcoDeNovo();
        }),
      ),
      tempoReal.reconexao$.pipe(tap(() => this.tentarPalcoDeNovo())),
    ).pipe(takeUntilDestroyed()).subscribe(() => this.leituras.next());
  }

  abrir(cena: CenaDosDocumentos): void {
    this.cena = cena;
    this._documentos.set(null);
    this.leituras.next();
  }

  reler(): void {
    this.leituras.next();
  }

  tentarPalcoDeNovo(): void {
    this.leiturasDoPalco.next(this.palcoId());
  }

  anexar(documentoId: number): void {
    this.mudar((cenaId) => this.servico.anexarDocumento(cenaId, documentoId));
  }

  remover(documentoId: number): void {
    this.mudar((cenaId) => this.servico.removerDocumento(cenaId, documentoId));
  }

  apresentar(documentoId: number): void {
    this.mudar((cenaId) => this.servico.apresentarDocumento(cenaId, documentoId));
  }

  tirarDoPalco(): void {
    this.mudar((cenaId) => this.servico.limparPalco(cenaId));
  }

  mover(documentoId: number, passo: -1 | 1): void {
    const ordem = (this._documentos() ?? []).map((documento) => documento.documentoId);
    const de = ordem.indexOf(documentoId);
    const para = de + passo;
    if (de < 0 || para < 0 || para >= ordem.length) return;
    [ordem[de], ordem[para]] = [ordem[para], ordem[de]];
    this.mudar((cenaId) => this.servico.ordenarDocumentos(cenaId, ordem));
  }

  private mudar(montar: (cenaId: number) => Observable<Documentos>): void {
    const { cena } = this;
    if (!cena || this.emOperacao()) return;
    this.mudancas.update((quantas) => quantas + 1);
    montar(cena.cenaId).pipe(
      finalize(() => this.mudancas.update((quantas) => quantas - 1)),
    ).subscribe({
      next: (documentos) => {
        if (cena === this.cena) this._documentos.set(documentos);
      },
      // O aviso geral já diz o que houve; a leitura mostra o que ficou.
      error: () => this.leituras.next(),
    });
  }

  private ler(): Observable<unknown> {
    const { cena } = this;
    if (!cena) return EMPTY;
    const { assistindo, campanhaId, cenaId } = cena;
    return (assistindo ? this.servico.listarDocumentosAssistindo(campanhaId, cenaId)
      : this.servico.listarDocumentos(cenaId)).pipe(
      tap((documentos) => {
        this._documentos.set(documentos);
        this._falhou.set(false);
      }),
      catchError(() => {
        if (this._documentos() === null) this._falhou.set(true);
        return EMPTY;
      }),
    );
  }

  private lerPalco(id: number | null): Observable<unknown> {
    const { cena } = this;
    this._palcoFalhou.set(false);
    if (this._palco()?.id !== id) this._palco.set(null);
    if (!cena || id === null) return of(null);
    return (cena.assistindo
      ? this.servico.recuperarDocumentoAssistindo(cena.campanhaId, cena.cenaId, id)
      : this.biblioteca.recuperar(id)).pipe(
      tap((documento) => this._palco.set(documento)),
      catchError((erro: unknown) => {
        const saiu = erro instanceof HttpErrorResponse && [403, 404].includes(erro.status);
        if (saiu) this._palco.set(null);
        // O documento deixou de estar à vista: a lista relida já vem sem ele.
        if (saiu) this.leituras.next();
        else if (!this._palco()) this._palcoFalhou.set(true);
        return EMPTY;
      }),
    );
  }
}
