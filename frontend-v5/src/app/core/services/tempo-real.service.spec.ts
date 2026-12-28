import { TestBed } from '@angular/core/testing';
import type { Observable } from 'rxjs';

import { SessaoService } from './sessao.service';
import { SOCKET_FACTORY, TempoRealService } from './tempo-real.service';

/**
 * Fake do socket do `socket.io-client`: captura os handlers registrados por `on` e as chamadas de
 * `emit`, e deixa o teste **disparar** eventos (`connect`, `ficha:alterada`…) manualmente.
 */
class SocketFake {
  readonly handlers = new Map<string, (payload?: unknown) => void>();
  readonly emitidos: Array<{ evento: string; payload: unknown }> = [];
  readonly confirmacoes: Array<(resultado: { sucesso: boolean }) => void> = [];
  desconectado = false;

  on(evento: string, handler: (payload?: unknown) => void): this {
    this.handlers.set(evento, handler);
    return this;
  }

  emit(evento: string, payload: unknown, confirmar?: (resultado: { sucesso: boolean }) => void): this {
    this.emitidos.push({ evento, payload });
    if (confirmar) this.confirmacoes.push(confirmar);
    return this;
  }

  disconnect(): this {
    this.desconectado = true;
    return this;
  }

  disparar(evento: string, payload?: unknown): void {
    this.handlers.get(evento)?.(payload);
  }
}

/**
 * Prova o cliente Socket.IO do tempo real (m3-08): conecta com o JWT da sessão, entra nas salas,
 * repassa os eventos aos `Observable`s, **nunca emite mutação**, reconecta ao trocar de sessão e, ao
 * reconectar, reingressa nas salas conhecidas e bumpa o Signal de ressincronização (§9).
 *
 * A fábrica do socket é injetada pelo token `SOCKET_FACTORY` (seam de teste) — nada de `vi.mock` do
 * `socket.io-client`, que contaminaria os specs de página que importam o serviço real.
 */
describe('TempoRealService', () => {
  let socketFake: SocketFake;
  let ioMock: ReturnType<typeof vi.fn>;

  function criar(obterToken: () => string | null): { servico: TempoRealService } {
    const sessaoService = { obterToken, autenticado: () => obterToken() !== null };
    TestBed.configureTestingModule({
      providers: [
        { provide: SessaoService, useValue: sessaoService },
        { provide: SOCKET_FACTORY, useValue: ioMock },
      ],
    });
    return { servico: TestBed.inject(TempoRealService) };
  }

  beforeEach(() => {
    socketFake = new SocketFake();
    ioMock = vi.fn(() => socketFake);
  });

  it("ficha 5.0.0: entra na sala dela, avisa a cada reconexão e repassa a mudança (m13-06)", () => {
    const { servico } = criar(() => "jwt");
    const ingressos: number[] = [];
    const mudancas: unknown[] = [];
    servico.fichaAgenteIngressada$.subscribe((id) => ingressos.push(id));
    servico.fichaAgenteMudou$.subscribe((evento) => mudancas.push(evento));
    servico.conectar();
    servico.entrarSalaFichaAgente(7);
    expect(socketFake.emitidos).toEqual([]);
    socketFake.disparar("connect");
    expect(socketFake.emitidos).toEqual([{ evento: "ficha-agente:entrar", payload: { id: 7 } }]);
    expect(ingressos).toEqual([]);
    socketFake.confirmacoes[0]({ sucesso: true });
    socketFake.disparar("disconnect");
    socketFake.disparar("connect");
    socketFake.confirmacoes[1]({ sucesso: true });
    expect(ingressos).toEqual([7, 7]);
    const evento = { id: 7, revisao: 3, revisoes: [] };
    socketFake.disparar("ficha-agente:mudou", evento);
    expect(mudancas).toEqual([evento]);
    servico.sairSalaFichaAgente(7);
    expect(socketFake.emitidos.at(-1)).toEqual({
      evento: "ficha-agente:sair", payload: { id: 7 },
    });
    socketFake.confirmacoes[1]({ sucesso: true });
    expect(ingressos).toEqual([7, 7]);
  });

  it('confirma ingresso somente após autorização, inclusive no primeiro connect e na reconexão', () => {
    const { servico } = criar(() => 'jwt');
    const recortes: unknown[] = [];
    servico.rolagemRecortesAlterados$.subscribe(evento => recortes.push(evento));
    const ingressos: number[] = [];
    servico.campanhaIngressada$.subscribe(id => ingressos.push(id));
    servico.conectar();
    servico.entrarSalaCampanha(9);
    socketFake.disparar('connect');
    expect(ingressos).toEqual([]);
    socketFake.confirmacoes[0]({ sucesso: true });
    expect(ingressos).toEqual([9]);
    socketFake.disparar('disconnect');
    socketFake.disparar('connect');
    socketFake.confirmacoes[1]({ sucesso: false });
    expect(ingressos).toEqual([9]);
    socketFake.disparar('connect');
    socketFake.confirmacoes[2]({ sucesso: true });
    expect(ingressos).toEqual([9, 9]);
    servico.sairSalaCampanha(9);
    socketFake.confirmacoes[2]({ sucesso: true });
    expect(ingressos).toEqual([9, 9]);
    servico.entrarSalaCampanha(9);
    servico.desconectar();
    socketFake.confirmacoes[3]({ sucesso: true });
    expect(ingressos).toEqual([9, 9]);
    expect(recortes).toEqual([{ campanhaId: 9 }, { campanhaId: 9 }]);
  });

  it('não conecta sem sessão (o handshake do gateway exige o token)', () => {
    const { servico } = criar(() => null);
    servico.conectar();
    expect(ioMock).not.toHaveBeenCalled();
    expect(servico.conectado()).toBe(false);
    expect(servico.ativo()).toBe(false);
  });

  it('ativo fica true assim que conectar() é chamado com token, mesmo antes do connect (ui-21)', () => {
    const { servico } = criar(() => 'jwt');
    expect(servico.ativo()).toBe(false);
    servico.conectar();
    expect(servico.ativo()).toBe(true);
    expect(servico.conectado()).toBe(false);
  });

  it('desconectar() zera ativo — o selo global volta a ficar em silêncio', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();
    socketFake.disparar('connect');
    servico.desconectar();
    expect(servico.ativo()).toBe(false);
    expect(servico.conectado()).toBe(false);
  });

  it('conecta uma única vez com o token no auth do handshake (idempotente)', () => {
    const { servico } = criar(() => 'jwt-123');
    servico.conectar();
    servico.conectar();
    expect(ioMock).toHaveBeenCalledTimes(1);
    // `apiBase` vazio (dev) → `undefined` (mesma origem); `''` geraria URL inválida.
    expect(ioMock).toHaveBeenCalledWith(undefined, { auth: { token: 'jwt-123' } });

    socketFake.disparar('connect');
    expect(servico.conectado()).toBe(true);
  });

  it('reconecta quando a sessão troca de token (logout → login como outro usuário)', () => {
    let token = 'jwt-A';
    const fakeA = new SocketFake();
    const fakeB = new SocketFake();
    ioMock.mockReset();
    ioMock.mockReturnValueOnce(fakeA).mockReturnValueOnce(fakeB);

    const { servico } = criar(() => token);
    servico.conectar();
    expect(ioMock).toHaveBeenCalledTimes(1);

    token = 'jwt-B';
    servico.conectar();
    // O socket antigo foi encerrado e um novo aberto com o token novo — senão carregaria a
    // identidade anterior no gateway.
    expect(fakeA.desconectado).toBe(true);
    expect(ioMock).toHaveBeenCalledTimes(2);
    expect(ioMock).toHaveBeenLastCalledWith(undefined, { auth: { token: 'jwt-B' } });
  });

  it('desconecta quando a sessão some (logout)', () => {
    let token: string | null = 'jwt';
    const { servico } = criar(() => token);
    servico.conectar();
    socketFake.disparar('connect');
    expect(servico.conectado()).toBe(true);

    token = null;
    servico.conectar();
    expect(socketFake.desconectado).toBe(true);
    expect(servico.conectado()).toBe(false);
  });

  it('entra nas salas emitindo *:entrar (nunca uma mutação — proibição #25)', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();
    socketFake.disparar('connect');
    servico.entrarSalaFicha(42);
    servico.entrarSalaCampanha(9);

    expect(socketFake.emitidos).toEqual([
      { evento: 'ficha:entrar', payload: { id: 42 } },
      { evento: 'campanha:entrar', payload: { id: 9 } },
    ]);
    // Só há eventos de entrada — nada de escrita de ficha/campanha pelo socket.
    expect(socketFake.emitidos.every((e) => e.evento.endsWith(':entrar'))).toBe(true);
  });

  it('mantém uma sala de campanha até o último consumidor sair', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();
    socketFake.disparar('connect');

    servico.entrarSalaCampanha(9);
    servico.entrarSalaCampanha(9);
    servico.sairSalaCampanha(9);
    expect(socketFake.emitidos).toEqual([{ evento: 'campanha:entrar', payload: { id: 9 } }]);

    servico.sairSalaCampanha(9);
    expect(socketFake.emitidos).toEqual([
      { evento: 'campanha:entrar', payload: { id: 9 } },
      { evento: 'campanha:sair', payload: { id: 9 } },
    ]);
  });

  it('emite saída somente para a última referência de ficha e não reingressa depois', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();
    socketFake.disparar('connect');
    socketFake.emitidos.length = 0;

    servico.entrarSalaFicha(42);
    servico.entrarSalaFicha(42);
    servico.sairSalaFicha(42);
    servico.sairSalaFicha(42);
    servico.sairSalaFicha(42);
    socketFake.disparar('connect');

    expect(socketFake.emitidos).toEqual([
      { evento: 'ficha:entrar', payload: { id: 42 } },
      { evento: 'ficha:sair', payload: { id: 42 } },
    ]);
  });

  it('repassa ficha:alterada / ficha:criada / membro:entrou / ficha:acesso-revogado aos Observables', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();

    const recebidos: string[] = [];
    servico.fichaAlterada$.subscribe((f) => recebidos.push(`alterada:${f.id}`));
    servico.fichaCriada$.subscribe((r) => recebidos.push(`criada:${r.id}`));
    servico.membroEntrou$.subscribe((m) => recebidos.push(`membro:${m.usuarioId}`));
    servico.acessoRevogado$.subscribe((e) => recebidos.push(`revogado:${e.fichaId}:${e.usuarioId}`));

    socketFake.disparar('ficha:alterada', { id: 42 });
    socketFake.disparar('ficha:criada', { id: 7 });
    socketFake.disparar('membro:entrou', { campanhaId: 9, usuarioId: 3 });
    socketFake.disparar('ficha:acesso-revogado', { fichaId: 5, usuarioId: 42 });

    expect(recebidos).toEqual(['alterada:42', 'criada:7', 'membro:3', 'revogado:5:42']);
  });

  it('repassa ficha:visibilidade-alterada com o payload mínimo da campanha', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();
    const recebidos: unknown[] = [];
    servico.fichaVisibilidadeAlterada$.subscribe((evento) => recebidos.push(evento));

    socketFake.disparar('ficha:visibilidade-alterada', { fichaId: 5, campanhaId: 3 });

    expect(recebidos).toEqual([{ fichaId: 5, campanhaId: 3 }]);
  });

  it('invalida rolagens ao perder acesso à sala da campanha', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();
    const recebidos: unknown[] = [];
    servico.rolagemRecortesAlterados$.subscribe(evento => recebidos.push(evento));
    socketFake.disparar('campanha:acesso-alterado', { campanhaId: 3 });
    expect(recebidos).toEqual([{ campanhaId: 3 }]);
  });

  it('repassa invalidação de rolagens sem identidade da ficha', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();
    const recebidos: unknown[] = [];
    servico.rolagemRecortesAlterados$.subscribe((evento) => recebidos.push(evento));
    socketFake.disparar('rolagem:recortes-alterados', { campanhaId: 3 });
    expect(recebidos).toEqual([{ campanhaId: 3 }]);
  });

  it('repassa ficha:recortes-alterados com os invalidadores seletivos da campanha', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();
    const recebidos: unknown[] = [];
    servico.fichaRecortesAlterados$.subscribe((evento) => recebidos.push(evento));

    socketFake.disparar('ficha:recortes-alterados', { campanhaId: 3, fichas: true, membros: false });

    expect(recebidos).toEqual([{ campanhaId: 3, fichas: true, membros: false }]);
  });

  it('repassa ficha:removida-da-campanha com a campanha que a ficha deixou', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();
    const recebidos: unknown[] = [];
    servico.fichaRemovidaDaCampanha$.subscribe((evento) => recebidos.push(evento));

    socketFake.disparar('ficha:removida-da-campanha', { fichaId: 5, campanhaId: 3 });

    expect(recebidos).toEqual([{ fichaId: 5, campanhaId: 3 }]);
  });

  it('reingressa nas salas e bumpa a reconexão a cada reconexão (§9)', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();
    // Salas marcadas antes do connect: o reingresso as ingressa (sem join dobrado com o buffer).
    servico.entrarSalaFicha(42);
    servico.entrarSalaCampanha(9);
    expect(socketFake.emitidos).toEqual([]);

    // Primeira conexão: reingressa, mas NÃO conta como reconexão (a tela já carregou normal).
    socketFake.disparar('connect');
    expect(servico.reconexao()).toBe(0);
    expect(socketFake.emitidos).toEqual([
      { evento: 'ficha:entrar', payload: { id: 42 } },
      { evento: 'campanha:entrar', payload: { id: 9 } },
    ]);

    socketFake.emitidos.length = 0;
    // Reconexão: reingressa nas salas conhecidas e bumpa o Signal.
    socketFake.disparar('connect');
    expect(servico.reconexao()).toBe(1);
    expect(socketFake.emitidos).toEqual([
      { evento: 'ficha:entrar', payload: { id: 42 } },
      { evento: 'campanha:entrar', payload: { id: 9 } },
    ]);
  });

  // === P-083: `reconexao$` — mecanismo comum para telas ressincronizarem só em reconexões
  // FUTURAS à própria assinatura, nunca numa já ocorrida antes de montar (ver nota de classe).

  it('reconexao$ nunca emite na primeira conexão (só reconexões reais)', () => {
    const { servico } = criar(() => 'jwt');
    const recebidos: unknown[] = [];
    servico.reconexao$.subscribe(() => recebidos.push(undefined));

    servico.conectar();
    socketFake.disparar('connect');

    expect(recebidos).toEqual([]);
  });

  it('reconexao$ emite a cada reconexão real, na ordem, para quem já estava assinado', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();
    const recebidos: unknown[] = [];
    servico.reconexao$.subscribe(() => recebidos.push(undefined));

    socketFake.disparar('connect'); // primeira conexão — não é reconexão
    expect(recebidos).toHaveLength(0);

    socketFake.disparar('connect'); // 1ª reconexão real
    expect(recebidos).toHaveLength(1);

    socketFake.disparar('connect'); // 2ª reconexão real, sucessiva
    expect(recebidos).toHaveLength(2);
  });

  it('reconexao$ não reproduz pra quem assina DEPOIS de uma reconexão já ocorrida', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();
    socketFake.disparar('connect'); // primeira conexão
    socketFake.disparar('connect'); // reconexão — já aconteceu antes da assinatura abaixo

    // Um consumidor "montado" só agora (ex.: tela aberta depois da reconexão) não deve ver essa
    // reconexão antiga como se fosse um evento novo — é exatamente o achado da revisão de
    // 2026-09-26 (GET duplicado ao reabrir uma tela depois de reconectar).
    const recebidos: unknown[] = [];
    servico.reconexao$.subscribe(() => recebidos.push(undefined));
    expect(recebidos).toEqual([]);

    // Mas uma reconexão futura, depois dessa assinatura, continua chegando normalmente.
    socketFake.disparar('connect');
    expect(recebidos).toHaveLength(1);
  });

  it('esquece a sala ao sair — não reingressa nela numa reconexão', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();
    servico.entrarSalaFicha(42);
    servico.sairSalaFicha(42);

    socketFake.disparar('connect');
    expect(socketFake.emitidos).toEqual([]);
  });

  it('informa a leitura da Biblioteca pelo documento:leitura (m9-09), mesmo antes do connect', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();

    servico.informarLeitura(9, 70);
    socketFake.disparar('connect');
    servico.informarLeitura(9, null);

    expect(socketFake.emitidos).toEqual([
      { evento: 'documento:leitura', payload: { campanhaId: 9, documentoId: 70 } },
      { evento: 'documento:leitura', payload: { campanhaId: 9, documentoId: null } },
    ]);
  });

  it('sem socket (sem sessão), informar leitura é no-op', () => {
    const { servico } = criar(() => null);
    servico.conectar();

    expect(() => servico.informarLeitura(9, 70)).not.toThrow();
    expect(socketFake.emitidos).toEqual([]);
  });

  it('marca desconectado no disconnect e desliga tudo no desconectar()', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();
    socketFake.disparar('connect');
    expect(servico.conectado()).toBe(true);

    socketFake.disparar('disconnect');
    expect(servico.conectado()).toBe(false);

    servico.desconectar();
    expect(socketFake.desconectado).toBe(true);
    // Após desconectar, conecta de novo (novo socket) — prova que o estado foi limpo.
    servico.conectar();
    expect(ioMock).toHaveBeenCalledTimes(2);
  });

  it('repassa estado e inventário alterados da campanha', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();
    const recebidos: unknown[] = [];
    servico.estadoAlterado$.subscribe((evento) => recebidos.push(evento));
    servico.inventarioAlterado$.subscribe((evento) => recebidos.push(evento));

    socketFake.disparar('campanha:estado-alterado', { id: 9, naBase: false });
    socketFake.disparar('campanha:inventario-alterado', { campanhaId: 9 });
    expect(recebidos).toEqual([{ id: 9, naBase: false }, { campanhaId: 9 }]);
  });

  it('repassa a cena alterada (m7-22) com o resumo tal como chegou', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();
    const recebidos: unknown[] = [];
    servico.cenaAlterada$.subscribe((evento) => recebidos.push(evento));

    const evento = {
      campanhaId: 9,
      cena: { id: 3, nome: 'Galpão', tipo: 'COMBATE', status: 'ATIVA', temEncontro: true },
    };
    socketFake.disparar('cena:alterada', evento);
    expect(recebidos).toEqual([evento]);
  });

  it("repassa o aviso de alteração do próprio acesso sem conteúdo de gestão", () => {
    const { servico } = criar(() => "jwt");
    servico.conectar();
    const recebidos: unknown[] = [];
    servico.campanhaAcessoAlterado$.subscribe((evento) => recebidos.push(evento));
    socketFake.disparar("campanha:acesso-alterado", { campanhaId: 9 });
    expect(recebidos).toEqual([{ campanhaId: 9 }]);
  });

  it('repassa o retrato de leitores da Biblioteca (m9-10) tal como chegou', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();
    const recebidos: unknown[] = [];
    servico.documentoLeitores$.subscribe((retrato) => recebidos.push(retrato));

    const retrato = {
      campanhaId: 9,
      leitores: [{ documentoId: 70, usuarioId: 2, papel: 'JOGADOR' }],
    };
    socketFake.disparar('documento:leitores', retrato);
    expect(recebidos).toEqual([retrato]);
  });

  it('repassa a coluna Documentos alterada (m7-25) dataless, tal como chegou', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();
    const recebidos: unknown[] = [];
    servico.cenaDocumentoAlterado$.subscribe((evento) => recebidos.push(evento));

    const evento = { campanhaId: 9, cenaId: 3 };
    socketFake.disparar('cena:documento-alterado', evento);
    expect(recebidos).toEqual([evento]);
  });

  it('repassa a biblioteca alterada (m9-02) com o aviso tal como chegou', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();
    const recebidos: unknown[] = [];
    servico.documentoAlterado$.subscribe((evento) => recebidos.push(evento));

    const evento = { campanhaId: 9, documentoId: 4, alteracao: 'REVELADO' };
    socketFake.disparar('documento:alterado', evento);
    expect(recebidos).toEqual([evento]);
  });

  it('repassa a organização em pastas alterada, dataless, tal como chegou', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();
    const recebidos: unknown[] = [];
    servico.documentoOrganizacaoAlterada$.subscribe((evento) => recebidos.push(evento));

    const evento = { campanhaId: 9, organizacao: 'JOGADOR' };
    socketFake.disparar('documento:organizacao-alterada', evento);
    expect(recebidos).toEqual([evento]);
  });

  it('repassa o calendário alterado, dataless, tal como chegou', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();
    const recebidos: unknown[] = [];
    servico.calendarioAlterado$.subscribe((evento) => recebidos.push(evento));

    socketFake.disparar('calendario:alterado', { campanhaId: 9 });
    expect(recebidos).toEqual([{ campanhaId: 9 }]);
  });

  it('repassa os eventos do quadro de investigação (quadro-02) tal como chegaram', () => {
    const { servico } = criar(() => 'jwt');
    servico.conectar();
    const canais = [
      ['quadro:lugar-alterado', servico.quadroLugarAlterado$],
      ['quadro:item-alterado', servico.quadroItemAlterado$],
      ['quadro:fio-alterado', servico.quadroFioAlterado$],
      ['quadro:zona-alterada', servico.quadroZonaAlterada$],
      ['quadro:categoria-alterada', servico.quadroCategoriaAlterada$],
      ['quadro:removido', servico.quadroRemovido$],
    ] as readonly (readonly [string, Observable<unknown>])[];
    for (const [nome, fluxo] of canais) {
      const recebidos: unknown[] = [];
      fluxo.subscribe((evento) => recebidos.push(evento));
      const evento = { campanhaId: 9, quadro: 'JOGADOR', nome };
      socketFake.disparar(nome, evento);
      expect(recebidos).toEqual([evento]);
    }
  });
});
