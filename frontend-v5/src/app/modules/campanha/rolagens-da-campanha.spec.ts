import { TestBed } from "@angular/core/testing";
import { Subject } from "rxjs";

import { TempoRealService } from "../../core/services/tempo-real.service";
import { RolagemService } from "../ficha/rolagem.service";
import { RolagensDaCampanha } from "./rolagens-da-campanha";
import { criarTempoReal, rolagem } from "./testing/campanha-de-teste";

describe("RolagensDaCampanha", () => {
  function montar() {
    const tempoReal = criarTempoReal();
    const leituras: Subject<object[]>[] = [];
    const listarPorCampanha = vi.fn<(campanhaId: number, limite: number) => Subject<object[]>>(() => {
      leituras.push(new Subject());
      return leituras.at(-1)!;
    });
    TestBed.configureTestingModule({
      providers: [
        RolagensDaCampanha, { provide: TempoRealService, useValue: tempoReal },
        { provide: RolagemService, useValue: { listarPorCampanha } },
      ],
    });
    const rolagens = TestBed.inject(RolagensDaCampanha);
    rolagens.abrir(7);
    const pedidas = () => listarPorCampanha.mock.calls.map(([, limite]) => limite);
    return { ids: () => rolagens.itens().map(({ id }) => id), leituras, pedidas, rolagens, tempoReal };
  }

  /** O que a API devolve quando há `quantas` rolagens até o limite pedido. */
  const leva = (quantas: number) => Array.from({ length: quantas }, (_, indice) => rolagem(indice + 1, 10));

  it("lê o histórico e acompanha o que entra e o que sai", () => {
    const { ids, leituras, rolagens, tempoReal } = montar();
    expect(rolagens.carregando()).toBe(true);
    leituras[0].next([rolagem(2, 10), rolagem(3, 10)]);
    expect(rolagens.carregando()).toBe(false);
    tempoReal.rolagemRegistrada$.next(rolagem(1, 10));
    tempoReal.rolagemRegistrada$.next(rolagem(0, 10, { campanhaId: 8 }));
    expect(ids()).toEqual([1, 2, 3]);
    tempoReal.rolagemExcluida$.next({ campanhaId: 7, id: 2 });
    expect(ids()).toEqual([1, 3]);
  });

  it("na volta da conexão lê de novo, sem trazer de volta a que foi excluída no meio", () => {
    const { ids, leituras, tempoReal } = montar();
    leituras[0].next([rolagem(2, 10), rolagem(3, 10)]);
    tempoReal.reconexao$.next(undefined);
    tempoReal.rolagemExcluida$.next({ campanhaId: 7, id: 3 });
    leituras[1].next([rolagem(1, 10), rolagem(2, 10), rolagem(3, 10)]);
    expect(ids()).toEqual([1, 2]);
  });

  it("quando muda quem pode ver, esquece a lista e descarta a leitura antiga", () => {
    const { ids, leituras, rolagens, tempoReal } = montar();
    tempoReal.rolagemRecortesAlterados$.next({ campanhaId: 7 });
    leituras[0].next([rolagem(9, 10)]);
    expect(ids()).toEqual([]);
    expect(rolagens.carregando()).toBe(true);
    leituras[1].next([rolagem(2, 10)]);
    expect(ids()).toEqual([2]);
  });

  it("pede uma a mais do que mostra, para saber se há mais", () => {
    const { ids, leituras, pedidas, rolagens } = montar();
    leituras[0].next(leva(51));
    expect(pedidas()).toEqual([51]);
    expect(ids()).toHaveLength(50);
    expect(rolagens.temMais()).toBe(true);
  });

  it("carregar mais traz a leva seguinte e avisa enquanto ela não chega", () => {
    const { ids, leituras, pedidas, rolagens } = montar();
    leituras[0].next(leva(51));
    rolagens.carregarMais();
    expect(pedidas()).toEqual([51, 101]);
    expect(rolagens.carregandoMais()).toBe(true);
    expect(rolagens.carregando()).toBe(false);
    leituras[1].next(leva(80));
    expect(ids()).toHaveLength(80);
    expect(rolagens.carregandoMais()).toBe(false);
    expect(rolagens.temMais()).toBe(false);
  });

  it("não pede mais do que a API aceita", () => {
    const { leituras, pedidas, rolagens } = montar();
    for (let vez = 0; vez < 12; vez++) rolagens.carregarMais();
    leituras.at(-1)!.next(leva(500));
    expect(pedidas().at(-1)).toBe(500);
    expect(rolagens.temMais()).toBe(false);
  });

  it("uma leitura que falha não tira o que a tela mostrava nem o botão", () => {
    const { ids, leituras, rolagens } = montar();
    leituras[0].next(leva(51));
    rolagens.carregarMais();
    leituras[1].error(new Error("sem internet"));
    expect(ids()).toHaveLength(50);
    expect(rolagens.temMais()).toBe(true);
    expect(rolagens.carregandoMais()).toBe(false);
  });

  it("quando muda quem pode ver, lê de novo a mesma quantidade", () => {
    const { leituras, pedidas, rolagens, tempoReal } = montar();
    leituras[0].next(leva(51));
    rolagens.carregarMais();
    tempoReal.rolagemRecortesAlterados$.next({ campanhaId: 7 });
    expect(pedidas().at(-1)).toBe(101);
    rolagens.abrir(7);
    expect(pedidas().at(-1)).toBe(51);
  });

  it("uma leitura que falha não esvazia a lista nem impede a próxima", () => {
    const { ids, leituras, tempoReal } = montar();
    leituras[0].next([rolagem(2, 10)]);
    tempoReal.campanhaIngressada$.next(7);
    leituras[1].error(new Error("sem internet"));
    expect(ids()).toEqual([2]);
    tempoReal.reconexao$.next(undefined);
    leituras[2].next([rolagem(1, 10), rolagem(2, 10)]);
    expect(ids()).toEqual([1, 2]);
  });
});
