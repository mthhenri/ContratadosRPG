import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { of } from "rxjs";

import { TempoRealService } from "../../../../core/services/tempo-real.service";
import { CenaService } from "../../../cena/cena.service";
import { criarTempoReal } from "../../testing/campanha-de-teste";
import { CampanhaIrPara } from "./campanha-ir-para.component";

describe("CampanhaIrPara", () => {
  const listar = vi.fn();
  const RESISTENCIA = { id: 3, tipo: "RESISTENCIA", status: "ATIVA", nome: "Porão" };

  function montar(entradas: Readonly<Record<string, unknown>>, cenas: readonly object[] = []) {
    listar.mockReset().mockReturnValue(of(cenas));
    TestBed.configureTestingModule({ providers: [
      provideRouter([]), { provide: CenaService, useValue: { listar } },
      { provide: TempoRealService, useValue: criarTempoReal() },
    ] });
    const tela = TestBed.createComponent(CampanhaIrPara);
    tela.componentRef.setInput("campanhaId", 8);
    Object.entries(entradas).forEach(([nome, valor]) => tela.componentRef.setInput(nome, valor));
    tela.detectChanges();
    const itens = [...(tela.nativeElement as HTMLElement)
      .querySelectorAll<HTMLElement>("[app-coluna-acoes-item]")];
    return {
      tela, itens,
      lugares: itens.map((item) => [item.textContent!.trim(), item.getAttribute("href")]),
    };
  }

  it("leva o Mestre e o jogador aos mesmos lugares e marca onde a pessoa está", () => {
    const { itens, lugares } = montar({ papel: "JOGADOR", atual: "calendario" });
    expect(lugares).toEqual([
      ["Campanha", "/campanhas/8"], ["Quadro", "/campanhas/8/quadro"],
      ["Biblioteca", "/campanhas/8/documentos"], ["Calendário", "/campanhas/8/calendario"],
    ]);
    expect(itens.map((item) => item.getAttribute("aria-current")))
      .toEqual([null, null, null, "page"]);
  });

  it("abre a Biblioteca ao lado quando a tela tem o painel dela", () => {
    const { itens, tela } = montar({ papel: "MESTRE", bibliotecaAberta: true });
    const alternou = vi.fn();
    tela.componentInstance.alternarBiblioteca.subscribe(alternou);
    expect(itens[3].getAttribute("aria-pressed")).toBe("true");
    itens[3].click();
    expect(alternou).toHaveBeenCalledOnce();
  });

  it("mantém o espectador nas telas dele", () => {
    const { lugares } = montar({ papel: "ESPECTADOR" });
    expect(lugares.map(([, rota]) => rota)).toEqual([
      "/campanhas/8/espectador", "/campanhas/8/espectador/quadro",
      "/campanhas/8/espectador/documentos", "/campanhas/8/espectador/calendario",
    ]);
  });

  it("na prévia de um jogador, só a campanha responde pelo que ele vê", () => {
    const { itens, lugares } = montar({
      papel: "JOGADOR", previa: { tipo: "jogador", usuarioAlvoId: 3 },
    });
    expect(lugares).toEqual([
      ["Sair da prévia", "/campanhas/8"], ["Campanha", "/campanhas/8/previa/3"],
      ["Quadro", null], ["Biblioteca", null], ["Calendário", null],
    ]);
    expect(itens.slice(2).every((item) => (item as HTMLButtonElement).disabled)).toBe(true);
  });

  it("na prévia do espectador, o quadro dele continua aberto", () => {
    const { lugares } = montar({ papel: "ESPECTADOR", previa: { tipo: "espectador" } });
    expect(lugares.slice(1)).toEqual([
      ["Campanha", "/campanhas/8/espectador"], ["Quadro", "/campanhas/8/espectador/quadro"],
      ["Biblioteca", null], ["Calendário", null],
    ]);
  });

  it("a cena em andamento ganha um lugar com o tipo dela, e a lista é só do Mestre", () => {
    const mestre = montar({ papel: "MESTRE", atual: "cenas" }, [RESISTENCIA]);
    expect(mestre.lugares.slice(0, 4)).toEqual([
      ["Campanha", "/campanhas/8"], ["Resistência", "/campanhas/8/cenas/3"],
      ["Cenas", "/campanhas/8/cenas"], ["Quadro", "/campanhas/8/quadro"],
    ]);
    TestBed.resetTestingModule();
    const jogador = montar({ papel: "JOGADOR" }, [RESISTENCIA]);
    expect(jogador.lugares.map(([nome]) => nome))
      .toEqual(["Campanha", "Resistência", "Quadro", "Biblioteca", "Calendário"]);
    TestBed.resetTestingModule();
    const previa = montar(
      { papel: "JOGADOR", previa: { tipo: "jogador", usuarioAlvoId: 3 } }, [RESISTENCIA],
    );
    expect(previa.lugares[2]).toEqual(["Resistência", "/campanhas/8/previa/3/cena"]);
    TestBed.resetTestingModule();
    montar({ papel: "ESPECTADOR" }, [RESISTENCIA]);
    expect(listar).not.toHaveBeenCalled();
  });
});
