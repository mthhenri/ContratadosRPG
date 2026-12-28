import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import type { CenaResumoDto } from "@contratados-rpg/shared/dtos/cena";
import { CenaTipoEnum } from "@contratados-rpg/shared/enums";
import { of } from "rxjs";

import { TempoRealService } from "../../../../core/services/tempo-real.service";
import { criarTempoReal } from "../../../campanha/testing/campanha-de-teste";
import { DocumentoService } from "../../../documento/documento.service";
import { montarTela } from "../../../ficha/testing/ficha-de-teste";
import { CenaService } from "../../cena.service";
import { CenasDaCampanha } from "../../cenas-da-campanha";
import { cena, documento } from "../../testing/cena-de-teste";
import { Roteiro } from "./roteiro.component";

describe("Roteiro", () => {
  function montar(
    { ativa = null as CenaResumoDto | null, planejadas = [] as readonly CenaResumoDto[] },
  ) {
    const estado = {
      cenas: signal([]), ativa: signal(ativa), planejadas: signal(planejadas),
      encerradas: signal([]), emOperacao: signal(false), abrirCena: vi.fn(async () => true),
    };
    const listarDocumentos = vi.fn(() => of([
      documento(1, "Laudo", { noPalco: true }), documento(2, "Planta"),
    ]));
    TestBed.configureTestingModule({ providers: [
      provideRouter([]), { provide: CenasDaCampanha, useValue: estado },
      { provide: CenaService, useValue: { listarDocumentos } },
      { provide: DocumentoService, useValue: { recuperar: () => of({ id: 1 }) } },
      { provide: TempoRealService, useValue: criarTempoReal() },
    ] });
    const navegar = vi.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true);
    return { ...montarTela(Roteiro, { campanhaId: 7 }), estado, listarDocumentos, navegar };
  }

  it("sem cena aberta, a primeira planejada é a próxima, e abrir leva até ela", async () => {
    const { clicar, estado, ler, listarDocumentos, navegar, raiz, tela } = montar(
      { planejadas: [cena(2, "Fuga"), cena(3, "Doca")] },
    );
    expect(ler(".roteiro__destaque-nome")).toBe("Próxima: Fuga");
    expect(raiz.querySelectorAll(".roteiro__cartao")).toHaveLength(1);
    clicar("Abrir cena");
    await tela.whenStable();
    expect(estado.abrirCena).toHaveBeenCalledWith(expect.objectContaining({ id: 2 }));
    expect(navegar).toHaveBeenCalledWith(["/campanhas", 7, "cenas", 2]);
    expect(listarDocumentos).not.toHaveBeenCalled();
  });

  it("na Investigação, diz quantos documentos há e o que está no palco", () => {
    const { ler, raiz, tela } = montar({
      ativa: cena(1, "Arquivo", { tipo: CenaTipoEnum.INVESTIGACAO }), planejadas: [cena(2, "Fuga")],
    });
    tela.detectChanges();
    expect(ler(".roteiro__destaque-apoio")).toBe("2 documentos · “Laudo” no palco");
    expect(raiz.querySelectorAll(".roteiro__cartao")).toHaveLength(1);
  });

  it("sem nada planejado, leva à criação", () => {
    const { ler, raiz } = montar({});
    expect(ler(".roteiro__destaque-nome")).toBe("Nenhuma cena planejada");
    expect(raiz.querySelector('a[href="/campanhas/7/cenas?nova=1"]')).not.toBeNull();
  });
});
