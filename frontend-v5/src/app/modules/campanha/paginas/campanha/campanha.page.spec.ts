import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";

import { SessaoService } from "../../../../core/services/sessao.service";
import { TempoRealService } from "../../../../core/services/tempo-real.service";
import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import {
  CAMPANHA, criarTempoReal, ESPERA, EU, ficha, membro, resumo, rolagem,
} from "../../testing/campanha-de-teste";
import { CampanhaPage } from "./campanha.page";

describe("CampanhaPage", () => {
  const confirmar = vi.fn(async ({ aoConfirmar }: { aoConfirmar: () => Promise<void> }) => {
    await aoConfirmar();
    return true;
  });
  const dorme = (ms = ESPERA) => new Promise((resolver) => setTimeout(resolver, ms));

  function montar(papel: "MESTRE" | "JOGADOR", minhas: object[] = [ficha(10, "Zeca")]) {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: TempoRealService, useValue: criarTempoReal() },
        { provide: SessaoService, useValue: { usuario: () => ({ id: EU }) } },
        { provide: ConfirmacaoService, useValue: { confirmar } },
      ],
    });
    const api = TestBed.inject(HttpTestingController);
    const tela = TestBed.createComponent(CampanhaPage);
    tela.componentRef.setInput("id", "7");
    tela.detectChanges();
    const raiz = tela.nativeElement as HTMLElement;
    const pedir = (final: string, metodo = "GET") => {
      const pedido = api.expectOne(({ url, method }) => url.endsWith(final) && method === metodo);
      return {
        corpo: pedido.request.body as unknown,
        responder: (dados: unknown = null) => {
          pedido.flush({ sucesso: true, dados });
          tela.detectChanges();
        },
      };
    };
    const outro = papel === "MESTRE" ? "JOGADOR" : "MESTRE";
    pedir("/campanha/7").responder(CAMPANHA);
    pedir("/campanha/7/membros").responder([
      membro(EU, "Eu", papel, minhas),
      membro(3, "Colega", outro, [ficha(30, "Ágata", { acessoCompleto: false })]),
      membro(4, "Visita", "ESPECTADOR"),
    ]);
    pedir("/ficha").responder(minhas.length ? [resumo(10, "Zeca", EU)] : []);
    pedir("/campanha/7/rolagem").responder([rolagem(1, 10)]);
    const botao = (rotulo: string) =>
      raiz.querySelector<HTMLButtonElement>(`button[aria-label="${rotulo}"]`)
      ?? [...raiz.querySelectorAll<HTMLButtonElement>("button")]
        .find(({ textContent }) => textContent!.trim() === rotulo) ?? null;
    const tocar = (rotulo: string) => {
      botao(rotulo)!.click();
      tela.detectChanges();
    };
    return { api, botao, pedir, raiz, tela, tocar };
  }

  beforeEach(() => vi.clearAllMocks());

  it("o jogador vê os agentes, abre a ficha a que tem acesso e não vê a gestão", () => {
    const { botao, raiz } = montar("JOGADOR");
    const cartao = raiz.querySelector("app-cartao-agente")!;
    expect(cartao.textContent).toContain("Zeca");
    expect(cartao.querySelector("a")!.getAttribute("href")).toBe("/fichas/10?campanha=7");
    const fechada = raiz.querySelector("app-carteirinha")!;
    expect([...fechada.querySelectorAll("span")].map(({ textContent }) => textContent))
      .toEqual(["Ágata", "Combatente, Guerreiro", "Colega"]);
    expect(fechada.querySelector("a")).toBeNull();
    expect(botao("Membros")).not.toBeNull();
    for (const rotulo of ["Convites", "Editar campanha", "Excluir campanha"]) {
      expect(botao(rotulo)).toBeNull();
    }
  });

  it("abre o histórico de rolagens e o Caderno pela coluna de ações", () => {
    const { botao, raiz, tocar } = montar("JOGADOR");
    tocar("Histórico de rolagens");
    expect(raiz.querySelector("app-historico-rolagens-sidebar aside")!.textContent)
      .toContain("Teste 1");
    expect(botao("Histórico de rolagens")!.getAttribute("aria-pressed")).toBe("true");
    expect(botao("Caderno")!.getAttribute("aria-pressed")).toBe("false");
  });

  it("liga uma ficha solta, e só as soltas aparecem", async () => {
    const { pedir, raiz, tela, tocar } = montar("JOGADOR", []);
    expect(raiz.textContent).toContain("Ágata");
    tocar("Ligar uma ficha");
    pedir("/ficha/minhas").responder([
      { ...resumo(11, "Solta", EU), campanhaId: null }, resumo(12, "Ocupada", EU),
    ]);
    expect(raiz.querySelectorAll(".ligar__item")).toHaveLength(1);
    tocar("Ligar Solta");
    const pedido = pedir("/ficha/11/campanha", "PUT");
    expect(pedido.corpo).toEqual({ campanhaId: 7 });
    pedido.responder();
    expect(raiz.querySelector("app-janela-ligar-ficha")).toBeNull();
    await dorme();
    pedir("/campanha/7/membros").responder([membro(EU, "Eu", "JOGADOR", [ficha(11, "Solta")])]);
    pedir("/ficha").responder([resumo(11, "Solta", EU)]);
    tela.detectChanges();
    expect(raiz.querySelector("app-cartao-agente")!.textContent).toContain("Solta");
  });

  it("sem ficha solta, leva à criação", () => {
    const { pedir, raiz, tocar } = montar("JOGADOR", []);
    tocar("Ligar uma ficha");
    pedir("/ficha/minhas").responder([]);
    expect(raiz.querySelector('app-janela-ligar-ficha a[href="/fichas/nova"]')).not.toBeNull();
  });

  it("tira a minha ficha da campanha pelo menu do cartão", async () => {
    const { pedir, tela, tocar } = montar("JOGADOR");
    tocar("Ações de Zeca");
    const tirar = tela.componentInstance["tirar"]();
    const pedido = pedir("/ficha/10/campanha", "PUT");
    expect(pedido.corpo).toEqual({ campanhaId: null });
    pedido.responder();
    await tirar;
    expect(confirmar).toHaveBeenCalledOnce();
  });

  it("o Mestre vê os convites, muda papéis e não gere a si mesmo", async () => {
    const { botao, pedir, raiz, tocar } = montar("MESTRE");
    tocar("Convites");
    const codigos = [...raiz.querySelectorAll("code")].map(({ textContent }) => textContent);
    expect(codigos).toEqual(["JOGADOR1", "ESPECTA1"]);
    tocar("Trocar o convite de espectador");
    pedir("/campanha/7/convite-espectador/regenerar", "POST").responder({});
    await dorme();
    pedir("/campanha/7").responder({ ...CAMPANHA, codigoConviteEspectador: "NOVO1234" });
    pedir("/campanha/7/membros").responder([
      membro(EU, "Eu", "MESTRE"), membro(3, "Colega", "JOGADOR"), membro(4, "Visita", "ESPECTADOR"),
    ]);
    pedir("/ficha").responder([]);
    expect(raiz.textContent).toContain("NOVO1234");

    tocar("Membros");
    expect(botao("Remover Eu")).toBeNull();
    expect(botao("Passar a campanha para Visita")).toBeNull();
    expect([...raiz.querySelectorAll("app-janela-membros a")].map((a) => a.getAttribute("href")))
      .toEqual(["/campanhas/7/previa/3", "/campanhas/7/espectador", "/campanhas/7/espectador"]);
    tocar("Tornar Colega espectador");
    const papel = pedir("/campanha/7/membro/3/papel", "PATCH");
    expect(papel.corpo).toEqual({ papel: "ESPECTADOR" });
    papel.responder();
    tocar("Passar a campanha para Colega");
    expect(pedir("/campanha/7/mestre/transferir", "POST").corpo).toEqual({ novoMestreUsuarioId: 3 });
  });

  it("edita o nome e a descrição a partir dos atuais", () => {
    const { pedir, raiz, tocar } = montar("MESTRE");
    tocar("Editar campanha");
    const [nome, descricao] = raiz.querySelectorAll<HTMLInputElement>("form .campo__controle");
    expect([nome.value, descricao.value]).toEqual(["Mesa de prova", "Uma descrição."]);
    descricao.value = "";
    descricao.dispatchEvent(new Event("input"));
    raiz.querySelector("form")!.dispatchEvent(new Event("submit"));
    expect(pedir("/campanha/7", "PUT").corpo).toEqual({ nome: "Mesa de prova", descricao: "" });
  });
});
