import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import type { FichaLeituraDto, FichaLeituraItemDto } from "@contratados-rpg/shared/dtos/ficha";
import { FichaLeituraParteEnum } from "@contratados-rpg/shared/enums";

import { OriginalAgente } from "../../original-agente";
import { montarTela } from "../../testing/ficha-de-teste";
import { FichaOriginal } from "./ficha-original.component";

const { AGENTE, HABILIDADES, HISTORIA, INVENTARIO } = FichaLeituraParteEnum;
const item: FichaLeituraItemDto = {
  nome: "Faca", etiqueta: "Equipado", valor: "×2", resumo: "1D6 de Corte", texto: "Uma faca.",
  detalhes: ["Afiada: +2 de dano"],
};
const secao = (titulo: string, campos = {}) =>
  ({ titulo, numeros: [], itens: [], texto: "", ...campos });
const LEITURA: FichaLeituraDto = { id: 3, nome: "Agente", partes: [
  { parte: AGENTE, secoes: [secao("Carreira", { numeros: [{ nome: "Nível", valor: "4" }] })] },
  { parte: HABILIDADES, secoes: [] },
  { parte: INVENTARIO, secoes: [secao("Armas Brancas", { itens: [item] })] },
  { parte: HISTORIA, secoes: [secao("História", { texto: "Era uma vez.\nFim." })] },
] };

describe("FichaOriginal", () => {
  const montar = (situacao = "PRONTA") => {
    const original = {
      leitura: signal(situacao === "PRONTA" ? LEITURA : null), situacao: signal(situacao),
      parte: signal(AGENTE), rolagens: new Map<FichaLeituraParteEnum, number>(),
      carregar: vi.fn(() => Promise.resolve()),
    };
    TestBed.configureTestingModule({
      providers: [{ provide: OriginalAgente, useValue: original }],
    });
    return { original, ...montarTela(FichaOriginal) };
  };

  it("mostra cada parte em texto, sem nada para editar", () => {
    const { clicar, ler, original, raiz } = montar();
    expect(original.carregar).toHaveBeenCalledOnce();
    expect(ler("dl")).toBe("Nível4");
    clicar("Itens");
    for (const texto of [
      "Armas Brancas", "Equipado", "Faca", "×2", "1D6 de Corte", "Uma faca.", "Afiada: +2 de dano",
    ]) expect(ler("#painel-original")).toContain(texto);
    clicar("História");
    expect(raiz.querySelector(".original__texto")!.textContent).toBe("Era uma vez.\nFim.");
    clicar("Habilidades");
    expect(ler("#painel-original")).toContain("Nada escrito nesta parte.");
    expect(raiz.querySelectorAll("input, textarea, select")).toHaveLength(0);
    expect(raiz.querySelectorAll("button")).toHaveLength(4);
  });

  it("guarda até onde cada parte foi rolada e volta a ela", () => {
    const { clicar, original, raiz } = montar();
    const corpo = raiz.querySelector<HTMLElement>("#painel-original")!;
    corpo.scrollTop = 120;
    corpo.dispatchEvent(new Event("scroll"));
    expect(original.rolagens.get(AGENTE)).toBe(120);
    clicar("Itens");
    TestBed.tick();
    expect(corpo.scrollTop).toBe(0);
    clicar("Agente");
    TestBed.tick();
    expect(corpo.scrollTop).toBe(120);
  });

  it("diz quando a original foi apagada e oferece tentar de novo quando não abre", () => {
    const { clicar, ler, original, tela } = montar("APAGADA");
    expect(ler("app-estado-vazio")).toContain("A ficha da 4.1.4 foi apagada.");
    original.situacao.set("FALHOU");
    tela.detectChanges();
    clicar("Tentar de novo");
    expect(original.carregar).toHaveBeenCalledTimes(2);
  });
});
