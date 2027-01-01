import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import type { CenaRecuperadaDto } from "@contratados-rpg/shared/dtos/cena";
import { EncontroStatusEnum } from "@contratados-rpg/shared/enums";

import { SessaoService } from "../../../../core/services/sessao.service";
import { TempoRealService } from "../../../../core/services/tempo-real.service";
import { ConfirmacaoService } from "../../../../shared/ui/confirmacao/confirmacao.service";
import { NotificacaoService } from "../../../../shared/ui/notificacao/notificacao.service";
import {
  FichaFlutuante,
} from "../../../ficha/componentes/ficha-flutuante/ficha-flutuante.component";
import {
  CAMPANHA, criarTempoReal, ESPERA, EU, ficha, membro, resumo, rolagem,
} from "../../testing/campanha-de-teste";
import { agenteEmCombate, cenaDeTeste, combateDeTeste } from "../../testing/combate-de-teste";
import { usarFichaFalsa } from "../../../ficha/testing/ficha-na-mesa-falsa";
import { CampanhaPage } from "./campanha.page";

describe("CampanhaPage", () => {
  const confirmar = vi.fn(async ({ aoConfirmar }: { aoConfirmar: () => Promise<void> }) => {
    await aoConfirmar();
    return true;
  });
  const dorme = (ms = ESPERA) => new Promise((resolver) => setTimeout(resolver, ms));

  function montar(
    papel: "MESTRE" | "JOGADOR", minhas: object[] = [ficha(10, "Zeca")],
    cena: CenaRecuperadaDto | null = null, historico: object[] = [rolagem(1, 10)],
  ) {
    const tempoReal = criarTempoReal();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: TempoRealService, useValue: tempoReal },
        { provide: SessaoService, useValue: { usuario: () => ({ id: EU }) } },
        { provide: ConfirmacaoService, useValue: { confirmar } },
      ],
    });
    usarFichaFalsa(FichaFlutuante);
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
    // O roteiro e o combate da ficha leem a lista cada um por si.
    const responderCenas = (cenas: readonly object[]) => {
      for (const pedido of api.match(({ url }) => url.endsWith("/campanha/7/cena"))) {
        pedido.flush({ sucesso: true, dados: cenas });
      }
      tela.detectChanges();
    };
    const outro = papel === "MESTRE" ? "JOGADOR" : "MESTRE";
    pedir("/campanha/7").responder(CAMPANHA);
    pedir("/campanha/7/membros").responder([
      membro(EU, "Eu", papel, minhas),
      membro(3, "Colega", outro, [ficha(30, "Ágata", { acessoCompleto: false })]),
      membro(4, "Visita", "ESPECTADOR"),
    ]);
    pedir("/ficha").responder(minhas.length ? [resumo(10, "Zeca", EU)] : []);
    pedir("/campanha/7/rolagem").responder(historico);
    responderCenas(cena ? [cena] : []);
    if (cena) pedir(`/cena/${cena.id}`).responder(cena);
    pedir("/campanha/7/documento").responder([]);
    for (const pedido of api.match(({ url }) => url.endsWith("/caderno/paginas"))) {
      if (!pedido.cancelled) pedido.flush({ sucesso: true, dados: [] });
    }
    tela.detectChanges();
    const botao = (rotulo: string) =>
      raiz.querySelector<HTMLButtonElement>(`button[aria-label="${rotulo}"]`)
      ?? [...raiz.querySelectorAll<HTMLButtonElement>("button")]
        .find(({ textContent }) => textContent!.trim() === rotulo) ?? null;
    const tocar = (rotulo: string) => {
      botao(rotulo)!.click();
      tela.detectChanges();
    };
    return { api, botao, pedir, raiz, tela, tempoReal, tocar };
  }

  beforeEach(() => vi.clearAllMocks());

  it.each(["MESTRE", "JOGADOR"] as const)("o %s carrega o resto do histórico na própria tela", (papel) => {
    const leva = (quantas: number) => Array.from({ length: quantas }, (_, i) => rolagem(i + 1, 10));
    const { api, botao, raiz, tela, tocar } = montar(papel, undefined, null, leva(51));
    const linhas = () => raiz.querySelectorAll("app-historico-rolagens-sidebar li[app-cartao-rolagem]");
    expect(linhas()).toHaveLength(50);
    tocar("Carregar mais");
    expect(botao("Carregando…")!.disabled).toBe(true);
    const pedido = api.expectOne(({ url }) => url.endsWith("/campanha/7/rolagem"));
    expect(pedido.request.params.get("limite")).toBe("101");
    pedido.flush({ sucesso: true, dados: leva(60) });
    tela.detectChanges();
    expect(linhas()).toHaveLength(60);
    expect(botao("Carregar mais")).toBeNull();
  });

  it("o jogador tem a própria ficha em destaque, as quatro partes e não vê a gestão", () => {
    const { botao, raiz, tocar } = montar("JOGADOR");
    const abas = [...raiz.querySelectorAll('[role="tab"]')].map((aba) => aba.textContent!.trim());
    expect(abas).toEqual(["Mesa", "Esquadrão", "Rolagens", "Membros"]);
    expect(raiz.querySelector("app-coluna-acoes")).toBeNull();
    expect(raiz.querySelector(".topo__linha")!.textContent).toContain("Você joga com Zeca.");
    expect(raiz.querySelector(".cartao-mesa--destaque")!.textContent).toContain("Zeca");
    expect(raiz.querySelector("app-historico-rolagens-sidebar")!.textContent).toContain("Teste 1");
    const fechada = raiz.querySelector("app-carteirinha")!;
    expect([...fechada.querySelectorAll("span")].map(({ textContent }) => textContent))
      .toEqual(["Ágata", "Combatente, Guerreiro", "Colega"]);
    expect(fechada.querySelector("a, button")).toBeNull();
    for (const rotulo of ["Editar campanha", "Ações da campanha", "Rolar dados"]) {
      expect(botao(rotulo)).toBeNull();
    }
    tocar("Membros");
    expect(raiz.querySelector("app-convites")).toBeNull();
    expect(raiz.querySelector("app-lista-membros button")).toBeNull();
  });

  it("o jogador abre a ficha dele numa janela, sem sair da campanha", () => {
    const { raiz, tocar } = montar("JOGADOR");
    expect(raiz.querySelector("app-ficha-na-mesa")).toBeNull();
    tocar("Abrir ficha");
    expect(raiz.querySelector("app-ficha-flutuante app-ficha-na-mesa")!.textContent)
      .toContain("ficha 10");
  });

  it("o Mestre abre a ficha numa janela, que fecha se ele perder o acesso", async () => {
    const { pedir, raiz, tela, tocar } = montar("MESTRE");
    expect(raiz.querySelector("app-ficha-na-mesa")).toBeNull();
    tocar("Abrir a ficha de Zeca");
    expect(raiz.querySelector("app-ficha-flutuante app-ficha-na-mesa")!.textContent)
      .toContain("ficha 10");
    const janela = raiz.querySelector<HTMLElement>("app-ficha-flutuante section")!;
    tocar("Minimizar Agente");
    expect(janela.hidden).toBe(true);
    tocar("Abrir a ficha de Zeca");
    expect(janela.hidden).toBe(false);
    tela.componentInstance["reler"]();
    await dorme();
    pedir("/campanha/7").responder(CAMPANHA);
    pedir("/campanha/7/membros").responder([membro(EU, "Eu", "MESTRE")]);
    pedir("/ficha").responder([]);
    expect(raiz.querySelector("app-ficha-flutuante")).toBeNull();
  });

  it("liga uma ficha solta, e só as soltas aparecem", async () => {
    const { pedir, raiz, tela, tocar } = montar("JOGADOR", []);
    expect(raiz.textContent).toContain("Nenhuma ficha nesta campanha.");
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
    expect(raiz.querySelector(".cartao-mesa--destaque")!.textContent).toContain("Solta");
  });

  it("sem ficha solta, leva à criação", () => {
    const { pedir, raiz, tocar } = montar("JOGADOR", []);
    tocar("Ligar uma ficha");
    pedir("/ficha/minhas").responder([]);
    expect(raiz.querySelector('app-janela-ligar-ficha a[href="/fichas/nova?campanha=7"]'))
      .not.toBeNull();
  });

  it("tira a minha ficha da campanha pelo menu do cartão", async () => {
    const { pedir, raiz, tela, tocar } = montar("JOGADOR");
    tocar("Ações de Zeca");
    const itens = [...raiz.querySelectorAll<HTMLElement>('[role="menuitem"]')];
    expect(itens.map(({ textContent }) => textContent!.trim())).toEqual([
      "Abrir a ficha completa", "Quem pode ver", "Duplicar ficha", "Tirar da campanha",
      "Excluir ficha",
    ]);
    itens[3].click();
    const pedido = pedir("/ficha/10/campanha", "PUT");
    expect(pedido.corpo).toEqual({ campanhaId: null });
    pedido.responder();
    await tela.whenStable();
    expect(confirmar).toHaveBeenCalledOnce();
  });

  it("o Mestre vê os convites, muda papéis e não gere a si mesmo", async () => {
    const { botao, pedir, raiz, tocar } = montar("MESTRE");
    tocar("Membros");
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

    expect(botao("Remover Eu")).toBeNull();
    expect(botao("Passar a campanha para Visita")).toBeNull();
    expect([...raiz.querySelectorAll("app-lista-membros a")].map((a) => a.getAttribute("href")))
      .toEqual(["/campanhas/7/previa/3", "/campanhas/7/espectador", "/campanhas/7/espectador"]);
    tocar("Tornar Colega espectador");
    const papel = pedir("/campanha/7/membro/3/papel", "PATCH");
    expect(papel.corpo).toEqual({ papel: "ESPECTADOR" });
    papel.responder();
    tocar("Passar a campanha para Colega");
    expect(pedir("/campanha/7/mestre/transferir", "POST").corpo).toEqual({ novoMestreUsuarioId: 3 });
  });

  it("o Mestre conduz a cena na página dela, e aqui só vê o roteiro", () => {
    const { botao, raiz } = montar("MESTRE", undefined, cenaDeTeste(combateDeTeste([])));
    expect(raiz.querySelector(".roteiro__destaque")!.textContent).toContain("Porão alagado");
    expect(raiz.querySelector(".roteiro__destaque-acao")!.getAttribute("href"))
      .toBe("/campanhas/7/cenas/3");
    expect(raiz.querySelector("app-combate-mestre")).toBeNull();
    expect(botao("Começar combate")).toBeNull();
  });

  it("o jogador recebe o pedido da Iniciativa só enquanto falta a dele", () => {
    const montando = { status: EncontroStatusEnum.MONTAGEM };
    const { raiz, tempoReal } = montar(
      "JOGADOR", undefined,
      cenaDeTeste(combateDeTeste([agenteEmCombate(1, "Zeca", null)], montando)),
    );
    const notificar = vi.spyOn(TestBed.inject(NotificacaoService), "notificar");
    tempoReal.encontroIniciativaPedido$.next({ campanhaId: 8 });
    expect(notificar).not.toHaveBeenCalled();
    tempoReal.encontroIniciativaPedido$.next({ campanhaId: 7 });
    expect(notificar).toHaveBeenCalledOnce();
    expect(raiz.querySelector("app-roteiro")).toBeNull();
    expect(raiz.querySelector('.jogador__cena a[href="/campanhas/7/cenas/3"]'))
      .not.toBeNull();
  });

  it("quem já rolou não é chamado de novo", () => {
    const { tempoReal } = montar(
      "JOGADOR", undefined, cenaDeTeste(combateDeTeste([agenteEmCombate(1, "Zeca", 9)])),
    );
    const notificar = vi.spyOn(TestBed.inject(NotificacaoService), "notificar");
    tempoReal.encontroIniciativaPedido$.next({ campanhaId: 7 });
    expect(notificar).not.toHaveBeenCalled();
  });

  it("o Mestre tem as quatro partes e não tem a coluna de ações", () => {
    const { botao, raiz, tocar } = montar("MESTRE");
    const abas = [...raiz.querySelectorAll('[role="tab"]')].map((aba) => aba.textContent!.trim());
    expect(abas).toEqual(["Mesa", "Esquadrão", "Rolagens", "Membros"]);
    expect(raiz.querySelector("app-coluna-acoes")).toBeNull();
    expect(botao("Rolar dados")).not.toBeNull();
    tocar("Esquadrão");
    expect(botao("Ligar uma ficha")).not.toBeNull();
    expect(raiz.querySelector('a[href="/fichas/nova?campanha=7"]')).not.toBeNull();
  });

  it("edita o nome e a descrição a partir dos atuais", () => {
    const { pedir, raiz, tela, tocar } = montar("MESTRE");
    tocar("Ações da campanha");
    raiz.querySelector<HTMLElement>('[role="menuitem"]')!.click();
    tela.detectChanges();
    const [nome, descricao] = raiz.querySelectorAll<HTMLInputElement>("form .campo__controle");
    expect([nome.value, descricao.value]).toEqual(["Mesa de prova", "Uma descrição."]);
    descricao.value = "";
    descricao.dispatchEvent(new Event("input"));
    raiz.querySelector("form")!.dispatchEvent(new Event("submit"));
    expect(pedir("/campanha/7", "PUT").corpo).toEqual({ nome: "Mesa de prova", descricao: "" });
  });
});
