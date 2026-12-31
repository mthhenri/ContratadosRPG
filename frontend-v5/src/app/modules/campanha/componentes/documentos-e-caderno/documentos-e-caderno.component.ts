import {
  Component, computed, effect, inject, input, output, signal, untracked,
} from "@angular/core";
import { takeUntilDestroyed, toObservable } from "@angular/core/rxjs-interop";
import type { DocumentoResumoDto } from "@contratados-rpg/shared/dtos/documento";
import type { PaginaCadernoResumoDto } from "@contratados-rpg/shared/dtos/pagina-caderno";
import {
  catchError, filter, map, merge, of, Subject, switchMap, type Observable,
} from "rxjs";

import { TempoRealService } from "../../../../core/services/tempo-real.service";
import { Icone } from "../../../../shared/icone/icone.component";
import { Botao } from "../../../../shared/ui/botao/botao.component";
import { Cartao } from "../../../../shared/ui/cartao/cartao.component";
import { Esqueleto } from "../../../../shared/ui/esqueleto/esqueleto.component";
import { EstadoVazio } from "../../../../shared/ui/estado-vazio/estado-vazio.component";
import { DocumentoService } from "../../../documento/documento.service";
import { PaginaCadernoService } from "../../../pagina-caderno/pagina-caderno.service";
import { dizerHaQuantoTempo } from "../../ha-quanto-tempo";
import { tirarMarcacao } from "../../tirar-marcacao";

const DOCUMENTOS_A_VISTA = 5;
const LETRAS_DO_TRECHO = 280;

interface PaginaRecente {
  readonly id: number;
  readonly titulo: string;
  readonly quando: string;
  readonly trecho: string;
}

function lerDataDe({ updatedDate }: { readonly updatedDate: string }): number {
  return Date.parse(updatedDate);
}

/** O que o Mestre retoma ao sentar: os últimos documentos revelados e a última página que mexeu. */
@Component({
  selector: "app-documentos-e-caderno",
  imports: [Botao, Cartao, Esqueleto, EstadoVazio, Icone],
  templateUrl: "./documentos-e-caderno.component.html",
  styleUrl: "./documentos-e-caderno.component.scss",
})
export class DocumentosECaderno {
  private readonly servicoDocumentos = inject(DocumentoService);
  private readonly servicoPaginas = inject(PaginaCadernoService);

  readonly campanhaId = input.required<number>();
  /** O Caderno particular não gera aviso: ao fechar, a página recente é lida de novo. */
  readonly cadernoAberto = input(false);
  readonly mostrar = input<"DOCUMENTOS" | "CADERNO" | "AMBOS">("AMBOS");
  readonly pediuCaderno = output<void>();
  readonly pediuBiblioteca = output<void>();
  readonly pediuPagina = output<number>();
  readonly pediuPaginaNova = output<void>();

  /** `undefined` enquanto não chega; `null` quando não deu para ler. */
  protected readonly documentos = signal<readonly DocumentoResumoDto[] | null | undefined>(undefined);
  protected readonly paginas = signal<readonly PaginaCadernoResumoDto[] | null | undefined>(undefined);
  private readonly conteudo = signal<{ readonly id: number; readonly texto: string } | null>(null);
  private readonly releituraPaginas = new Subject<void>();

  protected readonly pagina = computed<PaginaRecente | null>(() => {
    const [recente] = [...(this.paginas() ?? [])].sort((uma, outra) =>
      lerDataDe(outra) - lerDataDe(uma));
    if (!recente) return null;
    const conteudo = this.conteudo();
    return {
      id: recente.id,
      titulo: recente.titulo || "Página sem título",
      quando: dizerHaQuantoTempo(lerDataDe(recente), Date.now()),
      trecho: conteudo?.id === recente.id
        ? tirarMarcacao(conteudo.texto).slice(0, LETRAS_DO_TRECHO) : "",
    };
  });

  constructor() {
    const { documentoAlterado$, reconexao$ } = inject(TempoRealService);
    const id$ = toObservable(this.campanhaId);
    merge(
      id$, documentoAlterado$.pipe(filter(({ campanhaId }) => campanhaId === this.campanhaId())),
      reconexao$,
    ).pipe(filter(() => this.mostrar() !== "CADERNO"), switchMap(() => this.lerDocumentos()), takeUntilDestroyed())
      .subscribe((lidos) => this.documentos.update((antes) => lidos ?? antes ?? null));
    merge(id$, this.releituraPaginas, reconexao$)
      .pipe(filter(() => this.mostrar() !== "DOCUMENTOS"), switchMap(() => this.lerPaginas()), takeUntilDestroyed())
      .subscribe((lidas) => this.paginas.update((antes) => lidas ?? antes ?? null));
    toObservable(computed(() => this.pagina()?.id ?? null)).pipe(
      switchMap((id) => (id === null ? of(null) : merge(of(null), this.releituraPaginas).pipe(
        switchMap(() => this.servicoPaginas.recuperarPagina(id).pipe(
          map(({ conteudoMarkdown }) => ({ id, texto: conteudoMarkdown })),
          // Sem o trecho, o título e a data já bastam para achar a página.
          catchError(() => of(null)),
        )),
      ))),
      takeUntilDestroyed(),
    ).subscribe((conteudo) => this.conteudo.set(conteudo));
    effect(() => {
      if (!this.cadernoAberto()) untracked(() => this.releituraPaginas.next());
    });
  }

  private lerDocumentos(): Observable<readonly DocumentoResumoDto[] | null> {
    return this.servicoDocumentos.listar(this.campanhaId()).pipe(
      map((documentos) => documentos.filter(({ revelado }) => revelado)
        .sort((um, outro) => lerDataDe(outro) - lerDataDe(um)).slice(0, DOCUMENTOS_A_VISTA)),
      catchError(() => of(null)),
    );
  }

  private lerPaginas(): Observable<readonly PaginaCadernoResumoDto[] | null> {
    return this.servicoPaginas.listarPaginas(this.campanhaId()).pipe(catchError(() => of(null)));
  }
}
