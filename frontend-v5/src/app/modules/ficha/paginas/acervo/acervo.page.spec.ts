import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";

import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import { criarRascunho, gravarRascunho } from "../../rascunho-agente";
import { AcervoPage } from "./acervo.page";

const resumo = (id: number, nome: string) => ({
  id, nome, imagemUrl: null, cor: null, nivel: 3, classe: "COMBATENTE", arquetipo: "GUERREIRO",
  vidaAtual: 10, vidaMaxima: 40, energiaAtual: 5, energiaMaxima: 20,
});

describe("AcervoPage", () => {
  const confirmar = vi.fn(async ({ aoConfirmar }: { aoConfirmar: () => Promise<void> }) => {
    await aoConfirmar();
    return true;
  });
  const respirar = () => new Promise((resolver) => setTimeout(resolver));

  function montar() {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: ConfirmacaoService, useValue: { confirmar } },
      ],
    });
    const api = TestBed.inject(HttpTestingController);
    const tela = TestBed.createComponent(AcervoPage);
    const raiz = tela.nativeElement as HTMLElement;
    const responder = (final: string, dados: unknown) => {
      api.expectOne(({ url }) => url.endsWith(final)).flush({ sucesso: true, dados });
      tela.detectChanges();
    };
    tela.detectChanges();
    return { api, tela, raiz, responder };
  }

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("lista em ordem alfabética, com a classe, o Nível e as duas barras", () => {
    const { raiz, responder } = montar();
    expect(raiz.querySelectorAll(".acervo__esqueleto")).toHaveLength(3);
    responder("/ficha/minhas", [resumo(2, "Zeca"), resumo(1, "Ágata")]);
    const nomes = [...raiz.querySelectorAll(".cartao-agente__nome")];
    expect(nomes.map(({ textContent }) => textContent)).toEqual(["Ágata", "Zeca"]);
    const cartao = raiz.querySelector("app-cartao-agente")!.textContent!.replace(/\s+/g, " ");
    expect(cartao).toContain("Combatente, Guerreiro, nível 3");
    expect(cartao).toMatch(/Vida 10\s*de\s*40/);
    expect(cartao).toMatch(/Energia 5\s*de\s*20/);
    expect(raiz.querySelector("app-cartao-agente a")!.getAttribute("href")).toBe("/fichas/1");
  });

  it("leva à criação, e diz quando há uma pela metade neste aparelho", () => {
    const primeira = montar();
    primeira.responder("/ficha/minhas", []);
    expect(primeira.raiz.textContent).toContain("Nenhuma ficha ainda.");
    const acao = primeira.raiz.querySelector(".acervo__acao")!;
    expect(acao.getAttribute("href")).toBe("/fichas/nova");
    expect(acao.textContent).toContain("Criar agente");
    TestBed.resetTestingModule();

    gravarRascunho(0, criarRascunho());
    expect(montar().raiz.querySelector(".acervo__acao")!.textContent)
      .toContain("Continuar a criação");
  });

  it("exclui depois de confirmar e tira da lista", async () => {
    const { api, raiz, responder, tela } = montar();
    responder("/ficha/minhas", [resumo(1, "Ágata"), resumo(2, "Zeca")]);
    raiz.querySelector<HTMLButtonElement>('[aria-label="Ações de Zeca"]')!.click();
    tela.componentInstance["executar"]("excluir");
    const pedido = api.expectOne(({ url }) => url.endsWith("/ficha/2"));
    expect(pedido.request.method).toBe("DELETE");
    pedido.flush({ sucesso: true, dados: null });
    await respirar();
    tela.detectChanges();
    expect(raiz.querySelectorAll("app-cartao-agente")).toHaveLength(1);
  });

  const original = (id: number, nome: string, mudanca: object = {}) => ({
    id, nome, cor: null, imagemUrl: null, campanhaNome: "Campanha", nivel: 4, copia: null,
    formacao: { classe: "COMBATENTE", arquetipo: "GUERREIRO" }, ...mudanca,
  });
  const ANTIGAS = [
    original(12, "Zilda", { copia: { id: 1, data: "2026-12-28T15:00:00.000Z" } }),
    original(11, "Breno"),
    original(13, "Caio", { formacao: null }),
  ];
  function montarComAntigas() {
    const montada = montar();
    montada.responder("/ficha/minhas", [resumo(1, "Zilda"), resumo(2, "Outra")]);
    montada.responder("/ficha/agente/originais", ANTIGAS);
    montada.responder("/ficha/agente/copias", []);
    const itens = [...montada.raiz.querySelectorAll<HTMLElement>(".fichas-antigas__item")];
    return { ...montada, itens };
  }

  it("sem ficha da 4.1.4, não mostra as seções das cópias", () => {
    const { raiz, responder } = montar();
    responder("/ficha/minhas", []);
    responder("/ficha/agente/originais", []);
    responder("/ficha/agente/copias", []);
    expect(raiz.querySelector("app-fichas-antigas")).toBeNull();
    expect(raiz.textContent).not.toContain("Cópias dos seus jogadores");
    expect(raiz.textContent).toContain("continuam no site de sempre");
  });

  it("mostra as fichas da 4.1.4, a cópia que já existe e quem não pode vir", () => {
    const { itens, raiz } = montarComAntigas();
    const textos = itens.map(({ textContent }) => textContent!.replace(/\s+/g, " "));
    expect(textos[0]).toContain("Combatente, Guerreiro, nível 4");
    expect(textos[0]).toContain("Campanha");
    expect(textos[0]).toContain("Trazer para o Contratados 5");
    expect(textos[1]).toContain("Civil, nível 4");
    expect(textos[1]).toContain("O Civil ainda não existe no Contratados 5.");
    expect(itens[1].querySelector("button")).toBeNull();
    expect(textos[2]).toContain("Cópia de 28/12/2026");
    expect(itens[2].querySelector("a")!.getAttribute("href")).toBe("/fichas/1");
    expect(itens[2].textContent).not.toContain("Trazer");
    // Só a cópia leva o selo na lista de cima.
    expect([...raiz.querySelectorAll("app-cartao-agente")]
      .map(({ textContent }) => textContent!.includes("Cópia de teste"))).toEqual([false, true]);
  });

  it("traz depois de confirmar e abre a cópia", async () => {
    const { api, itens } = montarComAntigas();
    const navegar = vi.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true);
    itens[0].querySelector("button")!.click();
    const { mensagem } = confirmar.mock.calls[0][0] as unknown as { mensagem: string };
    expect(mensagem).toContain("A ficha da 4.1.4 não muda.");
    const pedido = api.expectOne(({ method }) => method === "POST");
    expect(pedido.request.url).toMatch(/\/ficha\/agente\/copias$/);
    expect(pedido.request.body).toEqual({ fichaId: 11 });
    pedido.flush({ sucesso: true, dados: { id: 30 } });
    await respirar();
    expect(navegar).toHaveBeenCalledWith(["/fichas", 30]);
  });

  it("apaga a cópia, nunca a original, e mostra o botão de novo", async () => {
    const { api, itens, raiz, responder } = montarComAntigas();
    itens[2].querySelector("button")!.click();
    const pedido = api.expectOne(({ method }) => method === "DELETE");
    expect(pedido.request.url).toMatch(/\/ficha\/1$/);
    pedido.flush({ sucesso: true, dados: null });
    await respirar();
    responder("/ficha/minhas", [resumo(2, "Outra")]);
    responder("/ficha/agente/originais", [original(12, "Zilda")]);
    responder("/ficha/agente/copias", []);
    expect(raiz.querySelector(".fichas-antigas__item")!.textContent).toContain("Trazer para o");
  });

  it("o Mestre vê as cópias dos jogadores à parte", () => {
    const { raiz, responder } = montar();
    responder("/ficha/minhas", []);
    responder("/ficha/agente/originais", []);
    responder("/ficha/agente/copias", [resumo(40, "Dalva")]);
    expect(raiz.textContent).toContain("Cópias dos seus jogadores");
    expect(raiz.querySelector("app-cartao-agente a")!.getAttribute("href")).toBe("/fichas/40");
  });

  it("diz a campanha de cada ficha e busca por nome, classe ou campanha", () => {
    const { raiz, responder, tela } = montar();
    responder("/ficha/minhas", [{ ...resumo(1, "Ágata"), campanhaId: 7 }, resumo(2, "Zeca")]);
    responder("/campanha", [{ id: 7, nome: "Turno da Noite" }]);
    expect(raiz.querySelector(".acervo__apoio")!.textContent).toBe("2 suas, em uma campanha.");
    expect([...raiz.querySelectorAll(".cartao-agente__campanha")]
      .map(({ textContent }) => textContent)).toEqual(["Turno da Noite", "sem campanha"]);

    const buscar = (texto: string) => {
      const campo = raiz.querySelector<HTMLInputElement>(".acervo__busca input")!;
      campo.value = texto;
      campo.dispatchEvent(new Event("input"));
      tela.detectChanges();
      return [...raiz.querySelectorAll(".cartao-agente__nome")].map((nome) => nome.textContent);
    };
    expect(buscar("agata")).toEqual(["Ágata"]);
    expect(buscar("noite")).toEqual(["Ágata"]);
    expect(buscar("guerreiro")).toEqual(["Ágata", "Zeca"]);
    expect(buscar("ninguém")).toEqual([]);
    expect(raiz.textContent).toContain("Nenhuma ficha com isso.");
  });

  it("oferece tentar de novo quando a lista não abre", () => {
    const { api, raiz, responder, tela } = montar();
    api.expectOne(({ url }) => url.endsWith("/ficha/minhas"))
      .flush(null, { status: 500, statusText: "erro" });
    tela.detectChanges();
    expect(raiz.textContent).toContain("As fichas não abriram.");
    raiz.querySelector<HTMLButtonElement>("[estadoVazioAcao]")!.click();
    responder("/ficha/minhas", []);
    expect(raiz.textContent).toContain("Nenhuma ficha ainda.");
  });
});
