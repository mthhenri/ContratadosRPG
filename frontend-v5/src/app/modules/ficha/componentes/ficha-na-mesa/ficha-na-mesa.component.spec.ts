import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";

import { CondicaoEnum } from "@contratados-rpg/shared/motores/v5/enums";

import { COMBATE_DA_FICHA, type PedidoAFicha } from "../../combate-da-ficha";
import { FichaAgenteStore } from "../../ficha-agente.store";
import { JogoAgente } from "../../jogo-agente";
import { RegistroRolagens } from "../../registro-rolagens";
import { montarTela } from "../../testing/ficha-de-teste";
import { PartesFicha } from "../partes-ficha/partes-ficha.component";
import { FichaNaMesa } from "./ficha-na-mesa.component";

describe("FichaNaMesa", () => {
  function montar(entradas: Readonly<Record<string, unknown>> = {}) {
    const store = {
      ficha: signal<{ nome: string; estado?: object } | null>(null), falha: signal<string | null>(null),
      podeEditar: signal(true), situacao: signal("SALVA"), abrir: vi.fn(async () => undefined),
    };
    const combate = {
      pedido: signal<PedidoAFicha | null>(null), atender: () => combate.pedido.set(null),
    };
    const abrirJanela = vi.fn();
    TestBed.configureTestingModule({ providers: [
      provideRouter([]), { provide: COMBATE_DA_FICHA, useValue: combate },
    ] });
    TestBed.overrideComponent(FichaNaMesa, {
      set: { providers: [
        { provide: FichaAgenteStore, useValue: store }, { provide: RegistroRolagens, useValue: {} },
        { provide: JogoAgente, useValue: { abrir: abrirJanela } },
      ] },
    });
    // As partes têm os testes delas.
    TestBed.overrideComponent(PartesFicha, { set: { imports: [], template: "partes" } });
    return { ...montarTela(FichaNaMesa, { id: 10, campanhaId: 7, ...entradas }), abrirJanela, combate, store };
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

  it("abre a janela que o combate pediu a esta ficha, assim que ela carrega", () => {
    const { abrirJanela, combate, store, tela } = montar();
    combate.pedido.set({ fichaId: 10, janela: "INICIATIVA" });
    tela.detectChanges();
    expect(abrirJanela).not.toHaveBeenCalled();
    store.ficha.set({
      nome: "Zeca", estado: { condicoes: [{ id: "c", condicao: CondicaoEnum.SANGRAMENTO }] },
    });
    tela.detectChanges();
    expect(abrirJanela).toHaveBeenLastCalledWith({ janela: "INICIATIVA" });
    expect(combate.pedido()).toBeNull();
    combate.pedido.set({ fichaId: 10, janela: "CONDICAO", condicao: CondicaoEnum.SANGRAMENTO });
    tela.detectChanges();
    expect(abrirJanela).toHaveBeenLastCalledWith({ janela: "CONDICAO", id: "c" });
    combate.pedido.set({ fichaId: 10, janela: "GOLPE" });
    tela.detectChanges();
    expect(abrirJanela).toHaveBeenLastCalledWith({ janela: "GOLPE" });
    combate.pedido.set({ fichaId: 11, janela: "INICIATIVA" });
    tela.detectChanges();
    expect(abrirJanela).toHaveBeenCalledTimes(3);
    expect(combate.pedido()).not.toBeNull();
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
