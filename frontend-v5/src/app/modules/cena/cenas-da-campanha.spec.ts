import { TestBed } from "@angular/core/testing";
import { CenaStatusEnum } from "@contratados-rpg/shared/enums";
import { of, throwError, type Observable } from "rxjs";

import { TempoRealService } from "../../core/services/tempo-real.service";
import { ConfirmacaoService } from "../../shared/ui/confirmacao/confirmacao.service";
import { criarTempoReal } from "../campanha/testing/campanha-de-teste";
import { CenaService } from "./cena.service";
import { CenasDaCampanha } from "./cenas-da-campanha";
import { cena } from "./testing/cena-de-teste";

describe("CenasDaCampanha", () => {
  const ATIVA = cena(1, "Porão", { status: CenaStatusEnum.ATIVA });
  const PLANEJADAS = [cena(2, "Fuga"), cena(3, "Arquivo"), cena(4, "Doca")];
  const nomes = (cenas: readonly { nome: string }[]) => cenas.map(({ nome }) => nome).join();

  function montar(cenas: readonly object[], aceita = true) {
    const tempoReal = criarTempoReal();
    const servico = {
      listar: vi.fn((): Observable<readonly object[]> => of(cenas)),
      ordenar: vi.fn((_: number, ordem: readonly number[]): Observable<readonly object[]> =>
        of(ordem.map((id) => PLANEJADAS.find((uma) => uma.id === id)!))),
      abrir: vi.fn((): Observable<unknown> => of({})),
      encerrar: vi.fn(() => of({})),
      trocarTipo: vi.fn((): Observable<unknown> => of({})),
    };
    const confirmar = vi.fn(async ({ aoConfirmar }: { aoConfirmar: () => Promise<void> }) => {
      if (aceita) await aoConfirmar();
      return aceita;
    });
    TestBed.configureTestingModule({ providers: [
      CenasDaCampanha, { provide: CenaService, useValue: servico },
      { provide: TempoRealService, useValue: tempoReal },
      { provide: ConfirmacaoService, useValue: { confirmar } },
    ] });
    const estado = TestBed.inject(CenasDaCampanha);
    estado.abrir(7);
    return { confirmar, estado, servico, tempoReal };
  }

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("separa a que está em andamento, as planejadas e as encerradas", () => {
    const { estado } = montar(
      [ATIVA, ...PLANEJADAS, cena(5, "Antiga", { status: CenaStatusEnum.ENCERRADA })],
    );
    expect(estado.ativa()?.nome).toBe("Porão");
    expect(nomes(estado.planejadas())).toBe("Fuga,Arquivo,Doca");
    expect(nomes(estado.encerradas())).toBe("Antiga");
  });

  it("os avisos da campanha e a volta da internet pedem uma leitura só; sem rede, fica", () => {
    const { estado, servico, tempoReal } = montar(PLANEJADAS);
    servico.listar.mockReturnValueOnce(throwError(() => new Error("sem rede")));
    tempoReal.cenaAlterada$.next({ campanhaId: 8 });
    vi.advanceTimersByTime(500);
    expect(servico.listar).toHaveBeenCalledTimes(1);
    tempoReal.cenaAlterada$.next({ campanhaId: 7 });
    tempoReal.reconexao$.next(undefined);
    vi.advanceTimersByTime(500);
    expect(servico.listar).toHaveBeenCalledTimes(2);
    expect(estado.planejadas()).toHaveLength(3);
  });

  it("muda uma planejada de lugar, sem passar das pontas", () => {
    const { estado, servico } = montar(PLANEJADAS);
    estado.mover(PLANEJADAS[0], -1);
    estado.mover(PLANEJADAS[2], 1);
    expect(servico.ordenar).not.toHaveBeenCalled();
    estado.mover(PLANEJADAS[0], 1);
    expect(servico.ordenar).toHaveBeenCalledExactlyOnceWith(7, [3, 2, 4]);
    expect(nomes(estado.planejadas())).toBe("Arquivo,Fuga,Doca");
  });

  it("só pergunta antes de abrir quando outra cena está em andamento", async () => {
    const livre = montar(PLANEJADAS);
    expect(await livre.estado.abrirCena(PLANEJADAS[0])).toBe(true);
    expect(livre.confirmar).not.toHaveBeenCalled();
    TestBed.resetTestingModule();
    const ocupada = montar([ATIVA, ...PLANEJADAS], false);
    expect(await ocupada.estado.abrirCena(PLANEJADAS[0])).toBe(false);
    expect(ocupada.confirmar.mock.lastCall![0]).toMatchObject({
      mensagem: "Abrir Fuga encerra a cena em andamento, Porão.",
    });
    expect(ocupada.servico.abrir).not.toHaveBeenCalled();
  });

  it("encerrar pede confirmação, e uma recusa da API não vira sucesso", async () => {
    const { confirmar, estado, servico } = montar([ATIVA]);
    expect(await estado.encerrarCena(ATIVA)).toBe(true);
    expect(confirmar).toHaveBeenCalledOnce();
    expect(servico.encerrar).toHaveBeenCalledWith(1);
    servico.trocarTipo.mockReturnValueOnce(throwError(() => new Error("409")));
    expect(await estado.trocarTipo(1, ATIVA.tipo)).toBe(false);
    expect(estado.emOperacao()).toBe(false);
  });
});
