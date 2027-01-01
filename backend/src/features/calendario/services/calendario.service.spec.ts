import type { CalendarioEventoInternoRecuperadoDto } from '@contratados-rpg/shared/dtos/calendario';
import { TipoCalendarioAnexoEnum, TipoCampanhaMembroPapelEnum } from '@contratados-rpg/shared/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BusinessException,
  ResourceNotFoundException,
  UnauthorizedAccessException,
} from '../../../core/exceptions';
import type { JwtPayload } from '../../../core/session/jwt-payload.interface';
import { CALENDARIO_EVENTO } from '../entities/calendario-evento.entidade';
import { CalendarioEventoService } from './calendario-evento.service';
import { CalendarioService } from './calendario.service';

const campanhaId = 10;
const usuario = (sub: number) => ({ sub, login: `u${sub}`, tipo: 'USUARIO', tokenVersao: 1 }) as unknown as JwtPayload;
const MESTRE = usuario(1);
const AUTOR = usuario(2);
const OUTRO = usuario(3);
const ESPECTADOR = usuario(4);
const NAO_MEMBRO = usuario(99);

const PAPEIS: Record<number, TipoCampanhaMembroPapelEnum | undefined> = {
  1: TipoCampanhaMembroPapelEnum.MESTRE,
  2: TipoCampanhaMembroPapelEnum.JOGADOR,
  3: TipoCampanhaMembroPapelEnum.JOGADOR,
  4: TipoCampanhaMembroPapelEnum.ESPECTADOR,
};

function evento(sobrescrita: Partial<CalendarioEventoInternoRecuperadoDto> = {}): CalendarioEventoInternoRecuperadoDto {
  return {
    id: 5,
    campanhaId,
    usuarioAutorId: 2,
    titulo: 'Missão',
    descricao: null,
    inicioData: '2026-03-02',
    fimData: '2026-03-05',
    cor: '#aabbcc',
    oculto: false,
    ...sobrescrita,
  };
}

const CAMPOS = {
  campanhaId,
  titulo: ' Missão ',
  descricao: null,
  inicioData: '2026-03-02',
  fimData: null,
  cor: '#AABBCC',
  oculto: false,
};

describe('CalendarioService', () => {
  let calendario: Record<string, ReturnType<typeof vi.fn>>;
  let anexos: Record<string, ReturnType<typeof vi.fn>>;
  let campanha: Record<string, ReturnType<typeof vi.fn>>;
  let gateway: { emitirCalendarioAlterado: ReturnType<typeof vi.fn> };
  let service: CalendarioService;
  let eventos: CalendarioEventoService;

  beforeEach(() => {
    const lerGravado = () => (calendario.recuperar as () => Promise<object>)();

    // O repositório de mentira dos acontecimentos, com o que a genérica usa dele.
    calendario = {
      listar: vi.fn().mockResolvedValue([]),
      recuperar: vi.fn().mockResolvedValue(evento()),
      criar: vi.fn((dados: object) => Promise.resolve({ id: 5, ...dados })),
      alterar: vi.fn(async (dados: object) => ({ ...(await lerGravado()), ...dados })),
      excluir: vi.fn().mockResolvedValue(undefined),
    };
    anexos = {
      excluirAnexosDoEvento: vi.fn().mockResolvedValue(undefined),
      listarAnexos: vi.fn().mockResolvedValue([]),
      recuperarAnexo: vi.fn(),
      criarAnexo: vi.fn().mockResolvedValue(8),
      excluirAnexo: vi.fn().mockResolvedValue(undefined),
      recuperarVisibilidadeDaPagina: vi.fn().mockResolvedValue({ publico: false, oculto: false }),
      contarAnexosDoLugar: vi.fn().mockResolvedValue(0),
      existeAnexoDoLugar: vi.fn().mockResolvedValue(false),
      recuperarAlvo: vi.fn().mockResolvedValue({
        campanhaId,
        documentoId: 7,
        paginaCadernoId: null,
        alvoTitulo: 'Doc',
        documentoRevelado: true,
        paginaTipo: null,
        paginaAutorId: null,
        paginaAutorNome: null,
      }),
    };
    campanha = {
      recuperarCalendarioHoje: vi.fn().mockResolvedValue('2026-03-08'),
      alterarCalendarioHoje: vi.fn().mockResolvedValue(undefined),
      recuperarMembro: vi.fn(({ usuarioId }: { usuarioId: number }) =>
        Promise.resolve(PAPEIS[usuarioId] ? { papel: PAPEIS[usuarioId] } : null),
      ),
    };
    gateway = { emitirCalendarioAlterado: vi.fn() };
    const repositorioEventos = Object.assign(calendario, {
      entidade: CALENDARIO_EVENTO,
      transactionService: {
        execute: (acao: () => unknown) => acao(),
        afterCommit: (acao: () => void) => acao(),
      },
    });
    service = new CalendarioService(
      repositorioEventos as never,
      anexos as never,
      campanha as never,
      gateway as never,
    );
    eventos = new CalendarioEventoService(repositorioEventos as never, anexos as never, service, gateway as never);
  });

  describe('leitura', () => {
    const janela = { campanhaId, inicioData: '2026-03-01', fimData: '2026-04-04' };

    it('não membro é recusado', async () => {
      await expect(service.recuperarCalendario(janela, NAO_MEMBRO)).rejects.toBeInstanceOf(
        UnauthorizedAccessException,
      );
    });

    it('só o mestre pede os ocultos ao repositório; o anexo de oculto nunca é lido para outros', async () => {
      await service.recuperarCalendario(janela, OUTRO);
      expect(calendario.listar).toHaveBeenLastCalledWith(
        expect.objectContaining({ incluiOcultos: false }),
      );
      await service.recuperarCalendario(janela, ESPECTADOR);
      expect(calendario.listar).toHaveBeenLastCalledWith(
        expect.objectContaining({ incluiOcultos: false }),
      );
      await service.recuperarCalendario(janela, MESTRE);
      expect(calendario.listar).toHaveBeenLastCalledWith(
        expect.objectContaining({ incluiOcultos: true }),
      );
    });

    it('anexos só são pedidos para os acontecimentos que o usuário pode ver', async () => {
      calendario.listar.mockResolvedValue([evento({ id: 5 }), evento({ id: 6 })]);
      await service.recuperarCalendario(janela, OUTRO);
      expect(anexos.listarAnexos).toHaveBeenCalledWith(
        expect.objectContaining({ eventoIds: [5, 6] }),
      );
    });

    it('marca editável só para autor e mestre, e flags por papel', async () => {
      calendario.listar.mockResolvedValue([evento({ usuarioAutorId: 2 })]);
      const doAutor = await service.recuperarCalendario(janela, AUTOR);
      const doOutro = await service.recuperarCalendario(janela, OUTRO);
      const doMestre = await service.recuperarCalendario(janela, MESTRE);
      const doEspectador = await service.recuperarCalendario(janela, ESPECTADOR);
      expect(doAutor.eventos[0].editavel).toBe(true);
      expect(doOutro.eventos[0].editavel).toBe(false);
      expect(doMestre.eventos[0].editavel).toBe(true);
      expect(doEspectador.eventos[0].editavel).toBe(false);
      expect([doMestre.podeAlterarHoje, doAutor.podeAlterarHoje]).toEqual([true, false]);
      expect([doAutor.podeCriar, doEspectador.podeCriar]).toEqual([true, false]);
      expect(doOutro.hojeData).toBe('2026-03-08');
    });

    it('recusa janela sem o fim (dá 400, não 500)', async () => {
      await expect(
        service.recuperarCalendario({ campanhaId, inicioData: '2026-03-01' } as never, MESTRE),
      ).rejects.toBeInstanceOf(BusinessException);
      expect(calendario.listar).not.toHaveBeenCalled();
    });

    it('recusa janela inválida ou maior que o limite', async () => {
      await expect(
        service.recuperarCalendario({ ...janela, fimData: '2026-02-01' }, MESTRE),
      ).rejects.toBeInstanceOf(BusinessException);
      await expect(
        service.recuperarCalendario({ ...janela, fimData: '2028-01-01' }, MESTRE),
      ).rejects.toBeInstanceOf(BusinessException);
      await expect(
        service.recuperarCalendario({ ...janela, inicioData: 'lixo' }, MESTRE),
      ).rejects.toBeInstanceOf(BusinessException);
    });
  });

  describe('hoje', () => {
    it('só o mestre muda', async () => {
      await service.alterarHoje({ campanhaId, hojeData: '2026-03-09' }, MESTRE);
      expect(campanha.alterarCalendarioHoje).toHaveBeenCalledWith({ campanhaId, hojeData: '2026-03-09' });
      for (const quem of [AUTOR, ESPECTADOR]) {
        await expect(
          service.alterarHoje({ campanhaId, hojeData: '2026-03-09' }, quem),
        ).rejects.toBeInstanceOf(UnauthorizedAccessException);
      }
      expect(campanha.alterarCalendarioHoje).toHaveBeenCalledTimes(1);
    });

    it('recusa data inexistente e aceita limpar', async () => {
      await expect(
        service.alterarHoje({ campanhaId, hojeData: '2027-02-29' }, MESTRE),
      ).rejects.toBeInstanceOf(BusinessException);
      await expect(service.alterarHoje({ campanhaId, hojeData: null }, MESTRE)).resolves.toBeDefined();
    });
  });

  describe('acontecimentos', () => {
    it('jogador cria; espectador e não membro não', async () => {
      await expect(eventos.criar(CAMPOS, AUTOR)).resolves.toEqual({ id: 5, campanhaId });
      expect(calendario.criar).toHaveBeenCalledWith(
        expect.objectContaining({ titulo: 'Missão', cor: '#aabbcc', usuarioAutorId: 2 }),
        expect.anything(),
      );
      await expect(eventos.criar(CAMPOS, ESPECTADOR)).rejects.toBeInstanceOf(UnauthorizedAccessException);
      await expect(eventos.criar(CAMPOS, NAO_MEMBRO)).rejects.toBeInstanceOf(UnauthorizedAccessException);
    });

    it('só o mestre cria oculto, e o oculto emite só para a sala do mestre', async () => {
      await expect(eventos.criar({ ...CAMPOS, oculto: true }, AUTOR)).rejects.toBeInstanceOf(
        UnauthorizedAccessException,
      );
      await eventos.criar({ ...CAMPOS, oculto: true }, MESTRE);
      expect(gateway.emitirCalendarioAlterado).toHaveBeenLastCalledWith({ campanhaId }, false);
      await eventos.criar(CAMPOS, AUTOR);
      expect(gateway.emitirCalendarioAlterado).toHaveBeenLastCalledWith({ campanhaId }, true);
    });

    it.each([
      ['título vazio', { titulo: '   ' }],
      ['título longo', { titulo: 'x'.repeat(121) }],
      ['descrição longa', { descricao: 'x'.repeat(2001) }],
      ['cor fora do formato', { cor: 'azul' }],
      ['fim antes do início', { fimData: '2026-03-01' }],
      ['data inexistente', { inicioData: '2026-02-30' }],
    ])('recusa %s e não grava', async (_nome, parcial) => {
      await expect(eventos.criar({ ...CAMPOS, ...parcial }, MESTRE)).rejects.toBeInstanceOf(
        BusinessException,
      );
      expect(calendario.criar).not.toHaveBeenCalled();
    });

    it('jogador altera e remove só o próprio; mestre mexe em qualquer um', async () => {
      const alteracao = { id: 5, ...CAMPOS };
      await expect(eventos.alterar(alteracao, AUTOR)).resolves.toBeDefined();
      await expect(eventos.alterar(alteracao, OUTRO)).rejects.toBeInstanceOf(UnauthorizedAccessException);
      await expect(eventos.alterar(alteracao, ESPECTADOR)).rejects.toBeInstanceOf(
        UnauthorizedAccessException,
      );
      await expect(eventos.alterar(alteracao, MESTRE)).resolves.toBeDefined();
      await expect(eventos.excluir({ id: 5 }, OUTRO)).rejects.toBeInstanceOf(UnauthorizedAccessException);
      await expect(eventos.excluir({ id: 5 }, AUTOR)).resolves.toBeUndefined();
      expect(anexos.excluirAnexosDoEvento).toHaveBeenCalledWith({ eventoId: 5 });
    });

    it('acontecimento oculto responde 404 a quem não é mestre, até para o autor', async () => {
      calendario.recuperar.mockResolvedValue(evento({ oculto: true }));
      await expect(eventos.alterar({ id: 5, ...CAMPOS }, AUTOR)).rejects.toBeInstanceOf(
        ResourceNotFoundException,
      );
      await expect(eventos.excluir({ id: 5 }, AUTOR)).rejects.toBeInstanceOf(ResourceNotFoundException);
      await expect(
        eventos.alterarOculto({ id: 5, oculto: false }, AUTOR),
      ).rejects.toBeInstanceOf(ResourceNotFoundException);
      expect(calendario.alterar).not.toHaveBeenCalled();
    });

    it('oculto fora do formato booleano é recusado, na criação e no ocultar/revelar', async () => {
      await expect(
        eventos.criar({ ...CAMPOS, oculto: 'false' as never }, MESTRE),
      ).rejects.toBeInstanceOf(BusinessException);
      const semOculto: Partial<typeof CAMPOS> = { ...CAMPOS };
      delete semOculto.oculto;
      await expect(eventos.criar(semOculto as never, AUTOR)).rejects.toBeInstanceOf(BusinessException);
      await expect(eventos.alterarOculto({ id: 5 } as never, MESTRE)).rejects.toBeInstanceOf(
        BusinessException,
      );
      expect(calendario.criar).not.toHaveBeenCalled();
      expect(calendario.alterar).not.toHaveBeenCalled();
    });

    it('ocultar quem já está oculto (ou revelar quem já é público) não grava nem emite', async () => {
      calendario.recuperar.mockResolvedValue(evento({ oculto: true }));
      await eventos.alterarOculto({ id: 5, oculto: true }, MESTRE);
      expect(calendario.alterar).not.toHaveBeenCalled();
      expect(gateway.emitirCalendarioAlterado).not.toHaveBeenCalled();
    });

    it('fim omitido vale só o dia de início, e título fora de texto é recusado', async () => {
      const semFim: Partial<typeof CAMPOS> = { ...CAMPOS };
      delete semFim.fimData;
      await expect(eventos.criar(semFim as never, AUTOR)).resolves.toBeDefined();
      expect(calendario.criar).toHaveBeenCalledWith(
        expect.objectContaining({ fimData: null }),
        expect.anything(),
      );
      await expect(
        eventos.criar({ ...CAMPOS, titulo: 42 as never }, AUTOR),
      ).rejects.toBeInstanceOf(BusinessException);
    });

    it('só o mestre oculta ou revela, e a mudança vai para a sala cheia', async () => {
      await expect(
        eventos.alterarOculto({ id: 5, oculto: true }, AUTOR),
      ).rejects.toBeInstanceOf(UnauthorizedAccessException);
      await expect(eventos.alterarOculto({ id: 5, oculto: true }, MESTRE)).resolves.toEqual({
        id: 5,
        campanhaId,
        oculto: true,
      });
      expect(gateway.emitirCalendarioAlterado).toHaveBeenLastCalledWith({ campanhaId }, true);
    });

    it('alterar ou excluir um oculto emite só para a sala do mestre', async () => {
      calendario.recuperar.mockResolvedValue(evento({ oculto: true }));
      await eventos.alterar({ id: 5, ...CAMPOS }, MESTRE);
      expect(gateway.emitirCalendarioAlterado).toHaveBeenLastCalledWith({ campanhaId }, false);
      await eventos.excluir({ id: 5 }, MESTRE);
      expect(gateway.emitirCalendarioAlterado).toHaveBeenLastCalledWith({ campanhaId }, false);
    });

    it('não emite quando a validação recusa', async () => {
      await expect(eventos.criar({ ...CAMPOS, titulo: '' }, MESTRE)).rejects.toBeDefined();
      expect(gateway.emitirCalendarioAlterado).not.toHaveBeenCalled();
    });
  });

  describe('anexos', () => {
    const NO_DIA = {
      campanhaId,
      tipo: TipoCalendarioAnexoEnum.DOCUMENTO,
      eventoId: null,
      anexoData: '2026-03-02',
      documentoId: 7,
      paginaCadernoId: null,
    };
    const NO_EVENTO = { ...NO_DIA, eventoId: 5, anexoData: null };

    it('jogador atrela ao dia e ao acontecimento; espectador não', async () => {
      await expect(service.criarAnexo(NO_DIA, AUTOR)).resolves.toEqual({ id: 8, campanhaId });
      await expect(service.criarAnexo(NO_EVENTO, AUTOR)).resolves.toEqual({ id: 8, campanhaId });
      await expect(service.criarAnexo(NO_DIA, ESPECTADOR)).rejects.toBeInstanceOf(UnauthorizedAccessException);
    });

    it('recusa forma inválida: dois lugares, nenhum, dois alvos, tipo incoerente', async () => {
      const invalidos = [
        { ...NO_DIA, eventoId: 5 },
        { ...NO_DIA, anexoData: null },
        { ...NO_DIA, paginaCadernoId: 3 },
        { ...NO_DIA, documentoId: null },
        { ...NO_DIA, tipo: TipoCalendarioAnexoEnum.PAGINA_CADERNO },
        { ...NO_DIA, anexoData: '2026-02-30' },
      ];
      for (const dto of invalidos) {
        await expect(service.criarAnexo(dto, AUTOR)).rejects.toBeInstanceOf(BusinessException);
      }
      expect(anexos.criarAnexo).not.toHaveBeenCalled();
    });

    it('atrelar um alvo que não se pode abrir é recusado como inexistente', async () => {
      anexos.recuperarAlvo.mockResolvedValue({
        campanhaId,
        documentoId: 7,
        paginaCadernoId: null,
        alvoTitulo: 'Segredo',
        documentoRevelado: false,
        paginaTipo: null,
        paginaAutorId: null,
        paginaAutorNome: null,
      });
      await expect(service.criarAnexo(NO_DIA, AUTOR)).rejects.toBeInstanceOf(ResourceNotFoundException);
      await expect(service.criarAnexo(NO_DIA, MESTRE)).resolves.toBeDefined();
      anexos.recuperarAlvo.mockResolvedValue(null);
      await expect(service.criarAnexo(NO_DIA, MESTRE)).rejects.toBeInstanceOf(ResourceNotFoundException);
    });

    it('não atrela a acontecimento oculto nem de outra campanha para quem não o vê', async () => {
      calendario.recuperar.mockResolvedValue(evento({ oculto: true }));
      await expect(service.criarAnexo(NO_EVENTO, AUTOR)).rejects.toBeInstanceOf(ResourceNotFoundException);
      await expect(service.criarAnexo(NO_EVENTO, MESTRE)).resolves.toBeDefined();
      expect(gateway.emitirCalendarioAlterado).toHaveBeenLastCalledWith({ campanhaId }, false);
      calendario.recuperar.mockResolvedValue(evento({ campanhaId: 11 }));
      await expect(service.criarAnexo(NO_EVENTO, MESTRE)).rejects.toBeInstanceOf(ResourceNotFoundException);
    });

    it('recusa duplicado e o 21º anexo do lugar', async () => {
      anexos.existeAnexoDoLugar.mockResolvedValue(true);
      await expect(service.criarAnexo(NO_DIA, AUTOR)).rejects.toBeInstanceOf(BusinessException);
      anexos.existeAnexoDoLugar.mockResolvedValue(false);
      anexos.contarAnexosDoLugar.mockResolvedValue(20);
      await expect(service.criarAnexo(NO_DIA, AUTOR)).rejects.toBeInstanceOf(BusinessException);
      expect(anexos.criarAnexo).not.toHaveBeenCalled();
    });

    it('jogador rebaixado a espectador não remove nem o que atrelou antes', async () => {
      anexos.recuperarAnexo.mockResolvedValue({ id: 8, campanhaId, usuarioAutorId: 4, eventoId: null });
      await expect(service.excluirAnexo({ id: 8 }, ESPECTADOR)).rejects.toBeInstanceOf(
        UnauthorizedAccessException,
      );
      expect(anexos.excluirAnexo).not.toHaveBeenCalled();
    });

    it('anexo sem lugar informado (campos omitidos) é recusado com 400', async () => {
      await expect(
        service.criarAnexo({ campanhaId, tipo: TipoCalendarioAnexoEnum.DOCUMENTO, documentoId: 7 } as never, AUTOR),
      ).rejects.toBeInstanceOf(BusinessException);
    });

    it('jogador remove só o próprio anexo; mestre qualquer; oculto é 404 para jogador', async () => {
      anexos.recuperarAnexo.mockResolvedValue({
        id: 8,
        campanhaId,
        usuarioAutorId: 2,
        eventoId: null,
      });
      await expect(service.excluirAnexo({ id: 8 }, AUTOR)).resolves.toBeUndefined();
      await expect(service.excluirAnexo({ id: 8 }, OUTRO)).rejects.toBeInstanceOf(UnauthorizedAccessException);
      await expect(service.excluirAnexo({ id: 8 }, ESPECTADOR)).rejects.toBeInstanceOf(
        UnauthorizedAccessException,
      );
      await expect(service.excluirAnexo({ id: 8 }, MESTRE)).resolves.toBeUndefined();

      anexos.recuperarAnexo.mockResolvedValue({ id: 8, campanhaId, usuarioAutorId: 2, eventoId: 5 });
      calendario.recuperar.mockResolvedValue(evento({ oculto: true }));
      await expect(service.excluirAnexo({ id: 8 }, AUTOR)).rejects.toBeInstanceOf(ResourceNotFoundException);
      anexos.recuperarAnexo.mockResolvedValue(null);
      await expect(service.excluirAnexo({ id: 8 }, MESTRE)).rejects.toBeInstanceOf(ResourceNotFoundException);
    });
  });

  describe('anunciarMudancaDePagina (o Caderno avisa)', () => {
    const dto = { campanhaId, paginaCadernoId: 9 };

    it('sem anexo ativo para a página, ninguém é avisado', async () => {
      await service.anunciarMudancaDePagina(dto);
      expect(anexos.recuperarVisibilidadeDaPagina).toHaveBeenCalledWith({ paginaCadernoId: 9 });
      expect(gateway.emitirCalendarioAlterado).not.toHaveBeenCalled();
    });

    it('anexo preso a um dia ou a acontecimento visível avisa a mesa inteira', async () => {
      anexos.recuperarVisibilidadeDaPagina.mockResolvedValue({ publico: true, oculto: false });
      await service.anunciarMudancaDePagina(dto);
      expect(gateway.emitirCalendarioAlterado).toHaveBeenCalledWith({ campanhaId }, true);
    });

    it('anexo só de acontecimento oculto avisa apenas o mestre (nunca vaza que existe)', async () => {
      anexos.recuperarVisibilidadeDaPagina.mockResolvedValue({ publico: false, oculto: true });
      await service.anunciarMudancaDePagina(dto);
      expect(gateway.emitirCalendarioAlterado).toHaveBeenCalledTimes(1);
      expect(gateway.emitirCalendarioAlterado).toHaveBeenCalledWith({ campanhaId }, false);
    });
  });
});
