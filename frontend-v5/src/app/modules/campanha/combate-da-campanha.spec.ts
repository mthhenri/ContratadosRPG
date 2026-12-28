import { HttpErrorResponse } from "@angular/common/http";
import { TestBed } from "@angular/core/testing";
import type { EncontroRecuperadoDto } from "@contratados-rpg/shared/dtos/encontro";
import { EncontroStatusEnum } from "@contratados-rpg/shared/enums";
import { map, NEVER, of, Subject, throwError, type Observable } from "rxjs";

import { TempoRealService } from "../../core/services/tempo-real.service";
import { NotificacaoService } from "../../shared/ui/notificacao/notificacao.service";
import { CenaService } from "../cena/cena.service";
import { CombateDaCampanha } from "./combate-da-campanha";
import { CombateService } from "./combate.service";
import { criarTempoReal } from "./testing/campanha-de-teste";
import {
  acabou, agenteEmCombate, cenaDeTeste, combateDeTeste,
} from "./testing/combate-de-teste";

describe("CombateDaCampanha", () => {
  const combatentes = [agenteEmCombate(1, "Zeca", 15), agenteEmCombate(3, "Vera", null)];
  const noTurno = (rodadaAtual: number, mudanca: object = {}) =>
    combateDeTeste(combatentes, { rodadaAtual, ...mudanca });

  function montar(...leituras: readonly Observable<unknown>[]) {
    const tempoReal = criarTempoReal();
    const recuperarAtiva = vi.fn((): Observable<unknown> => NEVER);
    const recuperar = vi.fn((): Observable<unknown> => NEVER);
    leituras.forEach((leitura) => recuperarAtiva.mockReturnValueOnce(leitura.pipe(
      map((encontro) => cenaDeTeste(encontro as EncontroRecuperadoDto)),
    )));
    const servico = {
      avancar: vi.fn((): Observable<unknown> => of(noTurno(2))),
      dizerIniciativa: vi.fn(() => of(noTurno(1))),
    };
    const notificar = vi.fn();
    TestBed.configureTestingModule({ providers: [
      CombateDaCampanha,
      { provide: CenaService, useValue: { recuperar, recuperarAtiva } },
      { provide: CombateService, useValue: servico },
      { provide: TempoRealService, useValue: tempoReal },
      { provide: NotificacaoService, useValue: { notificar } },
    ] });
    const estado = TestBed.inject(CombateDaCampanha);
    estado.abrir(7);
    return { estado, notificar, recuperar, recuperarAtiva, servico, tempoReal };
  }

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("um aviso da campanha pede outra leitura, uma só para vários; o de outra não", () => {
    const { estado, recuperarAtiva, tempoReal } = montar(of(noTurno(1)), of(noTurno(3)));
    tempoReal.encontroAlterado$.next({ encontro: { campanhaId: 8 } });
    vi.advanceTimersByTime(500);
    expect(recuperarAtiva).toHaveBeenCalledTimes(1);
    tempoReal.encontroAlterado$.next({ encontro: noTurno(2, { nome: "do aviso" }) });
    tempoReal.cenaAlterada$.next({ campanhaId: 7 });
    vi.advanceTimersByTime(500);
    expect(recuperarAtiva).toHaveBeenCalledTimes(2);
    expect(estado.combate()).toMatchObject({ nome: "Combate", rodadaAtual: 3 });
  });

  it("quem volta da falta de internet lê o ponto em que a mesa está", () => {
    const { estado, tempoReal } = montar(of(noTurno(1)), of(noTurno(4)));
    tempoReal.reconexao$.next(undefined);
    vi.advanceTimersByTime(500);
    expect(estado.combate()?.rodadaAtual).toBe(4);
  });

  it("passa o turno que está na tela, e a leitura que saiu antes não desfaz a troca", () => {
    const atrasada = new Subject<unknown>();
    const { estado, servico, tempoReal } = montar(of(noTurno(1)), atrasada);
    tempoReal.reconexao$.next(undefined);
    vi.advanceTimersByTime(500);
    estado.passarVez();
    expect(servico.avancar).toHaveBeenCalledExactlyOnceWith(5, { rodada: 1, combatenteId: 1 });
    atrasada.next(noTurno(1));
    expect(estado.combate()?.rodadaAtual).toBe(2);
  });

  it("segura os botões até a resposta, e uma falha lê a mesa de novo", () => {
    const { estado, servico } = montar(of(noTurno(1)), of(noTurno(6)));
    const resposta = new Subject<unknown>();
    servico.avancar.mockReturnValueOnce(resposta);
    estado.passarVez();
    expect(estado.emOperacao()).toBe(true);
    resposta.error(new Error("sem rede"));
    expect(estado.emOperacao()).toBe(false);
    vi.advanceTimersByTime(500);
    expect(estado.combate()?.rodadaAtual).toBe(6);
  });

  it("avisa cada condição que acaba uma vez, e não as de antes de a pessoa chegar", () => {
    const antes = acabou(1, "Zeca saiu de Lento");
    const nova = acabou(2, "Vera saiu de Caído");
    const { notificar, tempoReal } = montar(
      of(noTurno(1, { eventos: [antes] })), of(noTurno(1, { eventos: [nova, antes] })),
      of(noTurno(1, { eventos: [nova, antes] })),
    );
    expect(notificar).not.toHaveBeenCalled();
    for (let vez = 0; vez < 2; vez++) {
      tempoReal.reconexao$.next(undefined);
      vi.advanceTimersByTime(500);
    }
    expect(notificar).toHaveBeenCalledExactlyOnceWith(
      { severidade: "informacao", resumo: "Vera saiu de Caído." },
    );
  });

  it("diz à ficha onde ela está, e manda a Iniciativa pelo combatente dela", () => {
    const { estado, servico } = montar(of(noTurno(1)));
    expect(estado.achar(10)).toEqual({ semIniciativa: false, emAndamento: true, ehAVez: true });
    expect(estado.achar(30)).toEqual({ semIniciativa: true, emAndamento: true, ehAVez: false });
    expect(estado.achar(99)).toBeNull();
    estado.dizerIniciativa(30, 11);
    expect(servico.dizerIniciativa).toHaveBeenCalledExactlyOnceWith(3, 11);
  });

  it("combate encerrado sai da tela, e falha de leitura deixa o que estava", () => {
    const { estado, tempoReal } = montar(
      of(noTurno(1)), throwError(() => new Error("sem rede")),
      of(noTurno(1, { status: EncontroStatusEnum.ENCERRADO })),
    );
    tempoReal.reconexao$.next(undefined);
    vi.advanceTimersByTime(500);
    expect(estado.combate()).not.toBeNull();
    tempoReal.reconexao$.next(undefined);
    vi.advanceTimersByTime(500);
    expect(estado.combate()).toBeNull();
  });

  it("a cena pedida continua à vista depois de encerrada, já sem combate", () => {
    const { estado, recuperar, tempoReal } = montar();
    recuperar.mockReturnValueOnce(of(cenaDeTeste(noTurno(1))))
      .mockReturnValueOnce(of(cenaDeTeste(noTurno(1, { status: EncontroStatusEnum.ENCERRADO }))));
    estado.abrir(7, 3);
    expect(recuperar).toHaveBeenCalledExactlyOnceWith(3);
    expect(estado.combate()).not.toBeNull();
    tempoReal.cenaAlterada$.next({ campanhaId: 7 });
    vi.advanceTimersByTime(500);
    expect(estado.combate()).toBeNull();
    expect(estado.cena()?.encontro?.combatentes).toHaveLength(2);
  });

  it("a cena recusada, ou de outra campanha, sai da tela; sem internet, dá para tentar", () => {
    const { estado, recuperar } = montar();
    const falhar = (status: number) => throwError(() => new HttpErrorResponse({ status }));
    const abrir = (leitura: Observable<unknown>) => {
      recuperar.mockReturnValueOnce(leitura);
      estado.abrir(7, 3);
      return estado.falha();
    };
    expect(abrir(falhar(403))).toBe("SEM_ACESSO");
    expect(abrir(of(cenaDeTeste(null, { campanhaId: 8 })))).toBe("SEM_ACESSO");
    expect(estado.cena()).toBeNull();
    expect(abrir(falhar(0))).toBe("SEM_CONEXAO");
    expect(abrir(of(cenaDeTeste(null)))).toBeNull();
  });
});
