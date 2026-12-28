import { HttpErrorResponse } from "@angular/common/http";
import { TestBed } from "@angular/core/testing";
import { of, throwError, type Observable } from "rxjs";

import { TempoRealService } from "../../core/services/tempo-real.service";
import { criarTempoReal } from "../campanha/testing/campanha-de-teste";
import { DocumentoService } from "../documento/documento.service";
import { CenaService } from "./cena.service";
import { DocumentosDaCena } from "./documentos-da-cena";
import { documento } from "./testing/cena-de-teste";

describe("DocumentosDaCena", () => {
  const LAUDO = documento(1, "Laudo", { revelado: true, noPalco: true });
  const PLANTA = documento(2, "Planta");
  const falhar = (status: number) => throwError(() => new HttpErrorResponse({ status }));

  type Pedido = (...dados: unknown[]) => Observable<unknown>;

  function montar(assistindo: boolean, documentos: Observable<unknown> = of([LAUDO, PLANTA])) {
    const tempoReal = criarTempoReal();
    const lista = () => vi.fn<Pedido>(() => documentos);
    const abrirTexto = () => vi.fn<Pedido>(() => of({ id: 1, titulo: "Laudo" }));
    const servico = {
      listarDocumentos: lista(), listarDocumentosAssistindo: lista(),
      recuperarDocumentoAssistindo: abrirTexto(),
      ordenarDocumentos: vi.fn<Pedido>(() => of([PLANTA, LAUDO])),
      apresentarDocumento: vi.fn<Pedido>(() => falhar(409)),
    };
    const recuperar = abrirTexto();
    TestBed.configureTestingModule({ providers: [
      DocumentosDaCena, { provide: CenaService, useValue: servico },
      { provide: DocumentoService, useValue: { recuperar } },
      { provide: TempoRealService, useValue: tempoReal },
    ] });
    const estado = TestBed.inject(DocumentosDaCena);
    estado.abrir({ campanhaId: 7, cenaId: 3, assistindo });
    TestBed.tick();
    return { estado, recuperar, servico, tempoReal };
  }

  it("quem joga lê pela cena; quem só assiste, pelo caminho que não traz os ocultos", () => {
    const mesa = montar(false);
    expect(mesa.servico.listarDocumentos).toHaveBeenCalledExactlyOnceWith(3);
    expect(mesa.recuperar).toHaveBeenCalledExactlyOnceWith(1);
    expect(mesa.estado.palco()?.titulo).toBe("Laudo");
    TestBed.resetTestingModule();
    const assiste = montar(true);
    expect(assiste.servico.listarDocumentosAssistindo).toHaveBeenCalledExactlyOnceWith(7, 3);
    expect(assiste.servico.recuperarDocumentoAssistindo).toHaveBeenCalledExactlyOnceWith(7, 3, 1);
    expect(assiste.servico.listarDocumentos).not.toHaveBeenCalled();
    expect(assiste.recuperar).not.toHaveBeenCalled();
  });

  it("relê com os avisos desta cena, e o texto do palco quando ele muda", () => {
    const { recuperar, servico, tempoReal } = montar(false);
    tempoReal.cenaDocumentoAlterado$.next({ cenaId: 9 });
    expect(servico.listarDocumentos).toHaveBeenCalledTimes(1);
    tempoReal.cenaDocumentoAlterado$.next({ cenaId: 3 });
    expect(servico.listarDocumentos).toHaveBeenCalledTimes(2);
    expect(recuperar).toHaveBeenCalledTimes(1);
    tempoReal.documentoAlterado$.next({ campanhaId: 7, documentoId: 1 });
    expect(recuperar).toHaveBeenCalledTimes(2);
    tempoReal.reconexao$.next(undefined);
    expect(servico.listarDocumentos).toHaveBeenCalledTimes(4);
    expect(recuperar).toHaveBeenCalledTimes(3);
  });

  it("o palco esvazia quando o documento sai dele", () => {
    const { estado, servico, tempoReal } = montar(false);
    servico.listarDocumentos.mockReturnValue(of([{ ...LAUDO, noPalco: false }]));
    tempoReal.cenaDocumentoAlterado$.next({ cenaId: 3 });
    TestBed.tick();
    expect(estado.noPalco()).toBeNull();
    expect(estado.palco()).toBeNull();
  });

  it("muda a ordem com a resposta da API, e uma recusa relê o que ficou", () => {
    const { estado, servico } = montar(false);
    estado.mover(1, -1);
    expect(servico.ordenarDocumentos).not.toHaveBeenCalled();
    estado.mover(1, 1);
    expect(servico.ordenarDocumentos).toHaveBeenCalledWith(3, [2, 1]);
    expect(estado.documentos()?.map(({ titulo }) => titulo)).toEqual(["Planta", "Laudo"]);
    estado.apresentar(2);
    expect(servico.listarDocumentos).toHaveBeenCalledTimes(2);
    expect(estado.emOperacao()).toBe(false);
  });

  it("diz que falhou só quando não tem o que mostrar", () => {
    const { estado, servico, tempoReal } = montar(false, falhar(0));
    expect(estado.falhou()).toBe(true);
    servico.listarDocumentos.mockReturnValueOnce(of([PLANTA]));
    estado.reler();
    expect(estado.falhou()).toBe(false);
    tempoReal.reconexao$.next(undefined);
    expect(estado.falhou()).toBe(false);
    expect(estado.documentos()).toHaveLength(1);
  });
});
