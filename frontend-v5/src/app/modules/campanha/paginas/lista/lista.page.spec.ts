import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";

import { ListaCampanhasPage } from "./lista.page";

const campanha = (id: number, nome: string, mudanca: object = {}) => ({
  id, nome, descricao: null, papel: "JOGADOR", totalMembros: 1, totalFichas: 2,
  temFichaCritica: false, fichaCriticaNome: null, minhaFichaResumo: null, codigoConvite: null,
  codigoConviteEspectador: null, alteradoEm: new Date().toISOString(), ...mudanca,
});

describe("ListaCampanhasPage", () => {
  function montar() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const api = TestBed.inject(HttpTestingController);
    const navegar = vi.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true);
    const tela = TestBed.createComponent(ListaCampanhasPage);
    const raiz = tela.nativeElement as HTMLElement;
    const texto = () => raiz.textContent!.replace(/\s+/g, " ");
    const responder = (dados: unknown) => {
      api.expectOne(({ url, method }) => url.endsWith("/campanha") && method === "GET")
        .flush({ sucesso: true, dados });
      tela.detectChanges();
    };
    const tocar = (rotulo: string) => {
      [...raiz.querySelectorAll<HTMLElement>("button")]
        .find(({ textContent }) => textContent!.includes(rotulo))!.click();
      tela.detectChanges();
    };
    const escrever = (campo: string, valor: string) => {
      const controle = raiz.querySelector<HTMLInputElement>(`[formControlName="${campo}"]`)!;
      controle.value = valor;
      controle.dispatchEvent(new Event("input"));
    };
    tela.detectChanges();
    return { api, escrever, navegar, raiz, responder, tela, texto, tocar };
  }

  it("mostra papel, contagens, a minha ficha e o alerta de cada campanha", () => {
    const { raiz, responder, texto } = montar();
    responder([
      campanha(1, "Primeira", { papel: "MESTRE", codigoConvite: "ABC", totalMembros: 4 }),
      campanha(2, "Segunda", {
        minhaFichaResumo: { nome: "Zeca", vidaAtual: 10, vidaMaxima: 97 },
      }),
      campanha(3, "Terceira", { temFichaCritica: true, fichaCriticaNome: "Ágata" }),
    ]);
    const linhas = [...raiz.querySelectorAll("app-cartao-campanha")]
      .map(({ textContent }) => textContent!.replace(/\s+/g, " "));
    expect(linhas[0]).toContain("Mestre");
    expect(linhas[0]).toContain("4 membros, 2 fichas");
    expect(linhas[1]).toContain("Zeca · Vida 10/97");
    expect(linhas[1]).toContain("1 membro,");
    expect(linhas[2]).toContain("Ágata em estado crítico");
    expect(raiz.querySelector('[aria-label="Copiar o convite de Primeira"]')).not.toBeNull();
    expect(raiz.querySelectorAll(".campanha-cartao__convite")).toHaveLength(1);
    expect(texto()).toContain("Você mestra uma e joga em 2.");
    expect(raiz.querySelector("app-cartao-campanha a")!.getAttribute("href")).toBe("/campanhas/1");
  });

  it("mostra o esquadrão do Mestre e a ficha de quem joga, sem travar se não vierem", () => {
    const { api, raiz, responder, tela, texto } = montar();
    responder([
      campanha(1, "Mesa", { papel: "MESTRE" }),
      campanha(2, "Outra", { minhaFichaResumo: { nome: "Zeca", vidaAtual: 10, vidaMaxima: 97 } }),
    ]);
    const ficha = (id: number, nome: string, campanhaId: number) => ({
      id, nome, campanhaId, imagemUrl: null, nivel: 1, vidaAtual: 5, vidaMaxima: 9,
      energiaAtual: 3, energiaMaxima: 4, classe: "COMBATENTE", arquetipo: "GUERREIRO",
    });
    api.expectOne(({ url, params }) => url.endsWith("/ficha") && params.get("campanhaId") === "1")
      .flush({ sucesso: true, dados: [1, 2, 3, 4, 5].map((n) => ficha(n, `Agente ${n}`, 1)) });
    api.expectOne(({ url }) => url.endsWith("/ficha/minhas"))
      .flush({ sucesso: true, dados: [ficha(8, "Zeca", 2)] });
    tela.detectChanges();
    expect(raiz.querySelectorAll(".campanha-cartao__rostos li")).toHaveLength(4);
    expect(texto()).toContain("e mais 1");
    expect(texto()).toContain("Sua ficha");
    expect(raiz.querySelector('[aria-label="Abrir a ficha de Zeca"]')).not.toBeNull();
  });

  it("cria uma campanha e abre a página dela", () => {
    const { api, escrever, navegar, responder, tocar, raiz } = montar();
    responder([]);
    tocar("Criar campanha");
    escrever("nome", "   ");
    raiz.querySelector("app-janela-campanha form")!.dispatchEvent(new Event("submit"));
    api.expectNone(({ method }) => method === "POST");
    escrever("nome", " Mesa nova ");
    raiz.querySelector("app-janela-campanha form")!.dispatchEvent(new Event("submit"));
    const pedido = api.expectOne(({ method }) => method === "POST");
    expect(pedido.request.body).toEqual({ nome: "Mesa nova", descricao: undefined });
    pedido.flush({ sucesso: true, dados: { id: 12 } });
    expect(navegar).toHaveBeenCalledWith(["/campanhas", 12]);
  });

  it("entra por código; se o código não vale, o campo fica com o que foi escrito", () => {
    const { api, escrever, navegar, raiz, responder, tela } = montar();
    responder([]);
    escrever("codigoConvite", " ABC123 ");
    const enviar = () => raiz.querySelector("app-entrar-por-codigo form")!.dispatchEvent(new Event("submit"));
    enviar();
    const primeiro = api.expectOne(({ url }) => url.endsWith("/campanha/entrar"));
    expect(primeiro.request.body).toEqual({ codigoConvite: "ABC123" });
    primeiro.flush(null, { status: 404, statusText: "Not Found" });
    tela.detectChanges();
    expect(raiz.querySelector<HTMLInputElement>("app-entrar-por-codigo input")!.value).toBe(" ABC123 ");
    expect(navegar).not.toHaveBeenCalled();
    enviar();
    api.expectOne(({ url }) => url.endsWith("/campanha/entrar"))
      .flush({ sucesso: true, dados: { id: 5, nome: "Mesa", papel: "JOGADOR" } });
    expect(navegar).toHaveBeenCalledWith(["/campanhas", 5]);
  });

  it("vazia, diz onde estão as da 4.1.4; sem internet, deixa tentar de novo", () => {
    const vazia = montar();
    vazia.responder([]);
    expect(vazia.texto()).toContain("Nenhuma campanha ainda.");
    expect(vazia.texto()).toContain("As suas campanhas da 4.1.4 continuam no site de sempre.");
    TestBed.resetTestingModule();

    const { api, responder, tela, texto, tocar } = montar();
    api.expectOne(({ url }) => url.endsWith("/campanha")).error(new ProgressEvent("x"));
    tela.detectChanges();
    expect(texto()).toContain("As campanhas não abriram.");
    tocar("Tentar de novo");
    responder([campanha(1, "Voltou")]);
    expect(texto()).toContain("Voltou");
  });
});
