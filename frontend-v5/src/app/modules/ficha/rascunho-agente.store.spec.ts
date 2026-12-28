import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { ComecoAgenteEnum, PassoCriacaoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import type { AgenteFichaDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import { SessaoService } from "../../core/services/sessao.service";
import { NotificacaoService } from "../../shared/ui/notificacao/notificacao.service";
import { criarRascunho, gravarRascunho, lerRascunho } from "./rascunho-agente";
import { RascunhoAgenteStore } from "./rascunho-agente.store";

describe("RascunhoAgenteStore", () => {
  const notificar = vi.fn();

  function montar(id = 1) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), provideHttpClientTesting(), RascunhoAgenteStore,
        { provide: SessaoService, useValue: { usuario: () => ({ id }) } },
        { provide: NotificacaoService, useValue: { notificar } },
      ],
    });
    return {
      store: TestBed.inject(RascunhoAgenteStore),
      api: TestBed.inject(HttpTestingController),
    };
  }

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    vi.stubGlobal("URL", { createObjectURL: () => "blob:imagem", revokeObjectURL: vi.fn() });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("não guarda nada só por abrir, e devolve na outra visita o que a pessoa mudou", () => {
    const { store } = montar();
    TestBed.tick();
    expect(store.retomado()).toBe(false);
    expect(lerRascunho(1)).toBeNull();

    store.mudarNome("Agente");
    store.irPara(PassoCriacaoEnum.ATRIBUTOS);
    TestBed.tick();
    const { store: outra } = montar();
    expect(outra.retomado()).toBe(true);
    expect(outra.passo()).toBe(PassoCriacaoEnum.ATRIBUTOS);
    expect(outra.ficha()?.nome).toBe("Agente");
    outra.irPara(PassoCriacaoEnum.ORIGEM);
    expect(outra.retomado()).toBe(false);

    expect(montar(2).store.ficha()?.nome).toBe("");
  });

  it("não abre um rascunho estragado", () => {
    gravarRascunho(1, { ...criarRascunho(), ficha: { nome: "Agente" } as AgenteFichaDto });
    expect(montar().store.retomado()).toBe(false);
  });

  it("refaz a ficha a cada escolha da criação e guarda o que já foi gasto", () => {
    const { store } = montar();
    store.mudarCriacao({ dadosDinheiro: 10 });
    expect(store.ficha()?.estado.dinheiro).toBe(3500);
    store.mudar({ tipo: "SOMAR", parte: "estado.dinheiro", diferenca: -500 });
    store.mudarCriacao({ dadosDinheiro: 12 });
    expect(store.ficha()?.estado.dinheiro).toBe(3500);
    store.mudarCriacao({
      comeco: ComecoAgenteEnum.ESCOLHIDO, escolhido: { nivel: 3, prestigio: 12 },
    });
    expect(store.ficha()?.escolhas.nivel).toBe(3);
    expect(store.agente().vidaMaxima.total).toBeGreaterThan(0);
  });

  it("avisa quando uma mudança não vale, e a ficha fica como estava", () => {
    const { store } = montar();
    const antes = store.ficha();
    store.mudar({ tipo: "TIRAR", lista: "inexistente", id: "x" } as never);
    expect(notificar).toHaveBeenCalledWith(expect.objectContaining({ severidade: "erro" }));
    expect(store.ficha()).toBe(antes);
  });

  it("cria com a Vida e a Energia cheias, sobe a imagem e apaga o rascunho", async () => {
    const { api, store } = montar();
    store.mudarNome(" Agente ");
    await store.trocarImagem(new File(["x"], "a.png", { type: "image/png" }));
    expect(store.imagemUrl()).toBe("blob:imagem");
    TestBed.tick();
    const criando = store.criar();
    expect(store.enviando()).toBe(true);
    const pedido = api.expectOne(({ url }) => url.endsWith("/ficha/agente"));
    const { ficha } = pedido.request.body as { ficha: AgenteFichaDto };
    expect(ficha.nome).toBe("Agente");
    expect(ficha.estado.vidaAtual).toBe(store.agente().vidaMaxima.total);
    expect(ficha.estado.energiaAtual).toBe(store.agente().energiaMaxima.total);
    pedido.flush({ sucesso: true, dados: { id: 9 } });
    await new Promise((resolver) => setTimeout(resolver));
    // A imagem que não sobe não desfaz a ficha.
    api.expectOne(({ url }) => url.includes("/ficha/9/"))
      .flush(null, { status: 500, statusText: "erro" });
    expect(await criando).toBe(9);
    TestBed.tick();
    expect(lerRascunho(1)).toBeNull();
  });

  it("continua com o rascunho quando a API não cria", async () => {
    const { api, store } = montar();
    store.mudarNome("Agente");
    TestBed.tick();
    const criando = store.criar();
    api.expectOne(({ url }) => url.endsWith("/ficha/agente"))
      .flush(null, { status: 500, statusText: "erro" });
    expect(await criando).toBeNull();
    expect(store.enviando()).toBe(false);
    expect(lerRascunho(1)?.ficha.nome).toBe("Agente");
    store.recomecar();
    TestBed.tick();
    expect(store.ficha()?.nome).toBe("");
    expect(lerRascunho(1)).toBeNull();
  });
});
