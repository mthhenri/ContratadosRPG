import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";

import { SessaoService } from "../../core/services/sessao.service";
import { TempoRealService } from "../../core/services/tempo-real.service";
import { CampanhaAberta } from "./campanha-aberta";
import {
  CAMPANHA, criarTempoReal, ESPERA, EU, ficha, membro, resumo,
} from "./testing/campanha-de-teste";

describe("CampanhaAberta", () => {
  const dorme = (ms = ESPERA) => new Promise((resolver) => setTimeout(resolver, ms));
  const MEMBROS = [
    membro(2, "Mestre", "MESTRE"),
    membro(3, "Colega", "JOGADOR", [ficha(30, "Ágata", { acessoCompleto: false })]),
    membro(EU, "Eu", "JOGADOR", [ficha(10, "Zeca")]),
  ];

  function montar() {
    const tempoReal = criarTempoReal();
    vi.spyOn(tempoReal, "conectar");
    vi.spyOn(tempoReal, "entrarSalaCampanha");
    vi.spyOn(tempoReal, "sairSalaCampanha");
    TestBed.configureTestingModule({
      providers: [
        CampanhaAberta, provideHttpClient(), provideHttpClientTesting(),
        { provide: TempoRealService, useValue: tempoReal },
        { provide: SessaoService, useValue: { usuario: () => ({ id: EU }) } },
      ],
    });
    const aberta = TestBed.inject(CampanhaAberta);
    const api = TestBed.inject(HttpTestingController);
    const responder = (final: string, dados: unknown) =>
      api.expectOne(({ url }) => url.endsWith(final)).flush({ sucesso: true, dados });
    return { aberta, api, responder, tempoReal };
  }

  function montarPronta() {
    const montada = montar();
    montada.aberta.abrir(7);
    montada.responder("/campanha/7", CAMPANHA);
    montada.responder("/campanha/7/membros", MEMBROS);
    montada.responder("/ficha", [resumo(10, "Zeca", EU)]);
    return montada;
  }

  it("abre com o papel, os meus agentes primeiro e a ficha fechada só com o resumo", () => {
    const { aberta, tempoReal } = montarPronta();
    expect(tempoReal.conectar).toHaveBeenCalled();
    expect(tempoReal.entrarSalaCampanha).toHaveBeenCalledWith(7);
    expect(aberta.campanha()?.nome).toBe("Mesa de prova");
    expect(aberta.ehMestre()).toBe(false);
    expect(aberta.agentes().map(({ resumo: { nome }, aberto }) => [nome, aberto?.nivel ?? null]))
      .toEqual([["Zeca", 3], ["Ágata", null]]);
    expect(aberta.agentes().map((agente) => aberta.ehMeu(agente))).toEqual([true, false]);
  });

  it("junta os avisos próximos e relê só a parte que mudou", async () => {
    const { api, responder, tempoReal } = montarPronta();
    tempoReal.fichaRecortesAlterados$.next({ campanhaId: 7, fichas: true, membros: false });
    tempoReal.fichaRecortesAlterados$.next({ campanhaId: 7, fichas: true, membros: false });
    await dorme();
    responder("/ficha", []);
    api.verify();
    tempoReal.membroEntrou$.next({ campanhaId: 7, usuarioId: 9 });
    await dorme();
    responder("/campanha/7/membros", MEMBROS);
    api.verify();
  });

  it("não perde a leitura dos membros quando chega um aviso de ficha no meio dela", async () => {
    const { aberta, api, responder, tempoReal } = montarPronta();
    tempoReal.membroEntrou$.next({ campanhaId: 7, usuarioId: 9 });
    await dorme();
    const membros = api.expectOne(({ url }) => url.endsWith("/campanha/7/membros"));
    tempoReal.fichaRecortesAlterados$.next({ campanhaId: 7, fichas: true, membros: false });
    await dorme();
    membros.flush({ sucesso: true, dados: [...MEMBROS, membro(9, "Novo", "JOGADOR")] });
    responder("/ficha", [resumo(10, "Zeca", EU)]);
    expect(aberta.membros()).toHaveLength(4);
  });

  it("ignora avisos de outra campanha e relê tudo quando a conexão volta", async () => {
    const { api, responder, tempoReal } = montarPronta();
    tempoReal.membroEntrou$.next({ campanhaId: 8, usuarioId: 9 });
    tempoReal.campanhaIngressada$.next(8);
    await dorme();
    api.verify();
    tempoReal.reconexao$.next(undefined);
    await dorme();
    responder("/campanha/7", CAMPANHA);
    responder("/campanha/7/membros", MEMBROS);
    responder("/ficha", []);
  });

  it("diz quando não há acesso, e a queda de uma leitura não apaga o que está na tela", async () => {
    const { aberta, api, responder, tempoReal } = montarPronta();
    tempoReal.membroEntrou$.next({ campanhaId: 7, usuarioId: 9 });
    await dorme();
    api.expectOne(({ url }) => url.endsWith("/campanha/7/membros")).error(new ProgressEvent("x"));
    expect(aberta.campanha()).not.toBeNull();
    expect(aberta.falha()).toBeNull();

    tempoReal.campanhaAcessoAlterado$.next({ campanhaId: 7 });
    await dorme();
    api.expectOne(({ url }) => url.endsWith("/campanha/7"))
      .flush(null, { status: 403, statusText: "Forbidden" });
    expect(aberta.campanha()).toBeNull();
    responder("/campanha", []);
    expect(aberta.falha()).toBe("SEM_ACESSO");
    expect(aberta.soAssiste()).toBe(false);
  });

  it("reconhece quem só assiste em vez de dizer que não há acesso", () => {
    const { aberta, api, responder } = montar();
    aberta.abrir(7);
    api.expectOne(({ url }) => url.endsWith("/campanha/7"))
      .flush(null, { status: 403, statusText: "Forbidden" });
    responder("/campanha", [{ id: 8, papel: "JOGADOR" }, { id: 7, papel: "ESPECTADOR" }]);
    expect(aberta.soAssiste()).toBe(true);
    expect(aberta.falha()).toBeNull();
  });

  it("reconhece uma campanha da outra versão das regras (m15-02)", async () => {
    const { aberta, api, tempoReal } = montarPronta();
    tempoReal.campanhaAcessoAlterado$.next({ campanhaId: 7 });
    await dorme();
    api.expectOne(({ url }) => url.endsWith("/campanha/7"))
      .flush(null, { status: 409, statusText: "Conflict" });
    expect(aberta.falha()).toBe("OUTRA_VERSAO");
  });

  it("troca de campanha sai da sala antiga e descarta a resposta atrasada", () => {
    const { aberta, api, responder, tempoReal } = montar();
    aberta.abrir(7);
    const atrasadas = ["/campanha/7", "/campanha/7/membros", "/ficha"].map((final) =>
      api.expectOne(({ url }) => url.endsWith(final)));
    aberta.abrir(8);
    expect(tempoReal.sairSalaCampanha).toHaveBeenCalledWith(7);
    atrasadas[0].flush({ dados: CAMPANHA });
    atrasadas[1].flush({ dados: MEMBROS });
    atrasadas[2].flush({ dados: [] });
    expect(aberta.campanha()).toBeNull();
    responder("/campanha/8", { ...CAMPANHA, id: 8 });
    responder("/campanha/8/membros", MEMBROS);
    responder("/ficha", []);
    expect(aberta.campanha()?.id).toBe(8);
  });
});
