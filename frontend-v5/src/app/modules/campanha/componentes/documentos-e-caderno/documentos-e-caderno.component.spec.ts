import { TestBed } from "@angular/core/testing";
import { of, Subject, throwError } from "rxjs";

import { TempoRealService } from "../../../../core/services/tempo-real.service";
import { DocumentoService } from "../../../documento/documento.service";
import { PaginaCadernoService } from "../../../pagina-caderno/pagina-caderno.service";
import { DocumentosECaderno } from "./documentos-e-caderno.component";

describe("DocumentosECaderno", () => {
  const data = (dia: number) => `2026-12-${String(dia).padStart(2, "0")}T12:00:00.000Z`;
  const documento = (dia: number, revelado = true) =>
    ({ id: dia, titulo: `Documento ${dia}`, revelado, updatedDate: data(dia) });

  function montar(servicos: { listar?: unknown; listarPaginas?: unknown } = {}) {
    const documentoAlterado$ = new Subject();
    const documentos = { listar: vi.fn(() => of([1, 2, 3, 4, 5, 6].map((dia) => documento(dia))
      .concat(documento(9, false)))) , ...servicos };
    const paginas = {
      listarPaginas: vi.fn(() => of([
        { id: 1, titulo: "Velha", updatedDate: data(1) }, { id: 2, titulo: "", updatedDate: data(2) },
      ])),
      recuperarPagina: vi.fn(() => of({ conteudoMarkdown: "# Pistas\n\nO **galpão**." })),
      ...servicos,
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: DocumentoService, useValue: documentos },
        { provide: PaginaCadernoService, useValue: paginas },
        {
          provide: TempoRealService,
          useValue: { documentoAlterado$, reconexao$: new Subject() },
        },
      ],
    });
    const tela = TestBed.createComponent(DocumentosECaderno);
    tela.componentRef.setInput("campanhaId", 7);
    tela.detectChanges();
    tela.detectChanges();
    return { documentoAlterado$, documentos, paginas, raiz: tela.nativeElement as HTMLElement, tela };
  }

  it("mostra os cinco últimos revelados e a última página mexida, com um trecho", () => {
    const { paginas, raiz, tela } = montar();
    expect([...raiz.querySelectorAll("li")].map(({ textContent }) => textContent))
      .toEqual([6, 5, 4, 3, 2].map((dia) => `Documento ${dia}`));
    const abertas: number[] = [];
    tela.componentInstance.pediuPagina.subscribe((id) => abertas.push(id));
    raiz.querySelector<HTMLButtonElement>('[aria-label="Abrir a página Página sem título"]')!.click();
    expect(abertas).toEqual([2]);
    expect(paginas.recuperarPagina).toHaveBeenCalledWith(2);
    expect(raiz.querySelector(".retomar__trecho")!.textContent).toBe("Pistas O galpão.");
  });

  it("relê os documentos no aviso desta campanha e o Caderno quando ele fecha", () => {
    const { documentoAlterado$, documentos, paginas, tela } = montar();
    const antes = [documentos.listar, paginas.listarPaginas].map((f) =>
      (f as ReturnType<typeof vi.fn>).mock.calls.length);
    documentoAlterado$.next({ campanhaId: 8 });
    documentoAlterado$.next({ campanhaId: 7 });
    tela.componentRef.setInput("cadernoAberto", true);
    tela.detectChanges();
    tela.componentRef.setInput("cadernoAberto", false);
    tela.detectChanges();
    expect([documentos.listar, paginas.listarPaginas].map((f) =>
      (f as ReturnType<typeof vi.fn>).mock.calls.length)).toEqual([antes[0] + 1, antes[1] + 1]);
  });

  it("diz quando não há nada, e quando não deu para ler", () => {
    const { raiz } = montar({ listar: () => of([]), listarPaginas: () => of([]) });
    expect(raiz.textContent).toContain("Nada revelado aos jogadores ainda.");
    expect(raiz.textContent).toContain("Nova página");
    TestBed.resetTestingModule();
    const falha = () => throwError(() => new Error("sem rede"));
    const { raiz: outra } = montar({ listar: falha, listarPaginas: falha });
    expect(outra.textContent).toContain("Os documentos não abriram.");
    expect(outra.textContent).toContain("O Caderno não abriu.");
  });
});
