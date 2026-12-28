import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";

import { CampanhaIrPara } from "./campanha-ir-para.component";

describe("CampanhaIrPara", () => {
  function montar(entradas: Readonly<Record<string, unknown>>) {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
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
    expect(itens[2].getAttribute("aria-pressed")).toBe("true");
    itens[2].click();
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
});
