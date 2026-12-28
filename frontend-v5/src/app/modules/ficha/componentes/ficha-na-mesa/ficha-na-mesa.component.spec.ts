import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";

import { FichaAgenteStore } from "../../ficha-agente.store";
import { RegistroRolagens } from "../../registro-rolagens";
import { montarTela } from "../../testing/ficha-de-teste";
import { PartesFicha } from "../partes-ficha/partes-ficha.component";
import { FichaNaMesa } from "./ficha-na-mesa.component";

describe("FichaNaMesa", () => {
  function montar(entradas: Readonly<Record<string, unknown>> = {}) {
    const store = {
      ficha: signal<{ nome: string } | null>(null), falha: signal<string | null>(null),
      podeEditar: signal(true), situacao: signal("SALVA"), abrir: vi.fn(async () => undefined),
    };
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    TestBed.overrideComponent(FichaNaMesa, {
      set: { providers: [
        { provide: FichaAgenteStore, useValue: store }, { provide: RegistroRolagens, useValue: {} },
      ] },
    });
    // As partes têm os testes delas.
    TestBed.overrideComponent(PartesFicha, { set: { imports: [], template: "partes" } });
    return { ...montarTela(FichaNaMesa, { id: 10, campanhaId: 7, ...entradas }), store };
  }

  it("abre a ficha com o nome, a gravação e o caminho para a página dela", () => {
    const { ler, raiz, store, tela } = montar();
    const nomes: string[] = [];
    tela.componentInstance.abriu.subscribe((nome) => nomes.push(nome));
    expect(store.abrir).toHaveBeenCalledExactlyOnceWith(10, false);
    expect(raiz.querySelector('[aria-label="Carregando ficha"]')).not.toBeNull();
    store.ficha.set({ nome: "Zeca" });
    tela.detectChanges();
    expect(ler(".na-mesa__nome")).toBe("Zeca");
    expect(ler("app-situacao-ficha")).toBe("Salvo");
    expect(raiz.querySelector("a")!.getAttribute("href")).toBe("/fichas/10?campanha=7");
    expect(nomes).toEqual(["Zeca"]);
  });

  it("só para ler, não leva à página da ficha", () => {
    const { raiz, store, tela } = montar({ soLeitura: true, comNome: false });
    expect(store.abrir).toHaveBeenCalledWith(10, true);
    store.ficha.set({ nome: "Zeca" });
    tela.detectChanges();
    expect(raiz.querySelector("a, .na-mesa__nome")).toBeNull();
  });

  it("diz por que não abriu e tenta de novo", () => {
    const { clicar, raiz, store, tela } = montar();
    store.falha.set("Sem conexão.");
    tela.detectChanges();
    expect(raiz.textContent).toContain("Sem conexão.");
    clicar("Tentar de novo");
    expect(store.abrir).toHaveBeenCalledTimes(2);
  });
});
