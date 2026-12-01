import type {
  CalendarioEventoInternoAlterarDto,
  CalendarioEventoInternoCriarDto,
  CalendarioEventoInternoListarDto,
  CalendarioEventoInternoRecuperadoDto,
  CalendarioEventoOcultoInternoAlterarDto,
  CalendarioHojeInternoAlterarDto,
} from '@contratados-rpg/shared/dtos/calendario';
import { Inject, Injectable } from '@nestjs/common';
import type { Knex } from 'knex';
import { BaseRepository } from '../../core/base/base.repository';
import { KNEX_CONNECTION } from '../../database/database.provider';

/** Colunas de `calendario_evento` no formato do DTO interno. DATE sai como texto `AAAA-MM-DD`. */
const COLUNAS_EVENTO = `calendario_evento.id,
              calendario_evento.campanha_id AS "campanhaId",
              calendario_evento.usuario_autor_id AS "usuarioAutorId",
              calendario_evento.titulo,
              calendario_evento.descricao,
              to_char(calendario_evento.inicio_data, 'YYYY-MM-DD') AS "inicioData",
              to_char(calendario_evento.fim_data, 'YYYY-MM-DD') AS "fimData",
              calendario_evento.cor,
              calendario_evento.oculto`;

/**
 * Repositório dos acontecimentos do calendário e do "hoje" da campanha — SQL bruto only. Permissão,
 * visibilidade e validação de datas são arbitradas na `CalendarioService`.
 */
@Injectable()
export class CalendarioRepository extends BaseRepository {
  constructor(@Inject(KNEX_CONNECTION) conexao: Knex) {
    super(conexao, 'calendario_evento');
  }

  async recuperarHoje(campanhaId: number): Promise<string | null> {
    const [linha] = await this.executarConsulta<{ hojeData: string | null }>(
      `SELECT to_char(campanha.calendario_hoje_data, 'YYYY-MM-DD') AS "hojeData"
       FROM campanha
       WHERE campanha.id = :campanhaId AND campanha.is_deleted = false`,
      { campanhaId },
    );
    return linha?.hojeData ?? null;
  }

  async alterarHoje(dto: CalendarioHojeInternoAlterarDto): Promise<void> {
    await this.executarComando(
      `UPDATE campanha
       SET calendario_hoje_data = CAST(:hojeData AS DATE), updated_date = NOW()
       WHERE campanha.id = :campanhaId AND campanha.is_deleted = false`,
      { campanhaId: dto.campanhaId, hojeData: dto.hojeData },
    );
  }

  /** Acontecimentos que tocam a janela `[inicioData, fimData]` (inclusiva). */
  async listarEventos(
    dto: CalendarioEventoInternoListarDto,
  ): Promise<CalendarioEventoInternoRecuperadoDto[]> {
    return this.executarConsulta<CalendarioEventoInternoRecuperadoDto>(
      `SELECT ${COLUNAS_EVENTO}
       FROM calendario_evento
       WHERE calendario_evento.campanha_id = :campanhaId
         AND calendario_evento.is_deleted = false
         AND calendario_evento.inicio_data <= CAST(:fimData AS DATE)
         AND COALESCE(calendario_evento.fim_data, calendario_evento.inicio_data)
               >= CAST(:inicioData AS DATE)
         AND (:incluiOcultos = true OR calendario_evento.oculto = false)
       ORDER BY calendario_evento.inicio_data, calendario_evento.id`,
      {
        campanhaId: dto.campanhaId,
        inicioData: dto.inicioData,
        fimData: dto.fimData,
        incluiOcultos: dto.incluiOcultos,
      },
    );
  }

  async recuperarEvento(id: number): Promise<CalendarioEventoInternoRecuperadoDto | null> {
    const [evento] = await this.executarConsulta<CalendarioEventoInternoRecuperadoDto>(
      `SELECT ${COLUNAS_EVENTO}
       FROM calendario_evento
       WHERE calendario_evento.id = :id AND calendario_evento.is_deleted = false`,
      { id },
    );
    return evento ?? null;
  }

  async criarEvento(dto: CalendarioEventoInternoCriarDto): Promise<number> {
    const [evento] = await this.executarConsulta<{ id: number }>(
      `INSERT INTO calendario_evento
         (campanha_id, usuario_autor_id, titulo, descricao, inicio_data, fim_data, cor, oculto,
          created_date, updated_date, is_deleted)
       SELECT :campanhaId, :usuarioAutorId, :titulo, :descricao,
              CAST(:inicioData AS DATE), CAST(:fimData AS DATE), :cor, :oculto,
              NOW(), NOW(), false
       RETURNING id`,
      {
        campanhaId: dto.campanhaId,
        usuarioAutorId: dto.usuarioAutorId,
        titulo: dto.titulo,
        descricao: dto.descricao,
        inicioData: dto.inicioData,
        fimData: dto.fimData,
        cor: dto.cor,
        oculto: dto.oculto,
      },
    );
    return evento.id;
  }

  async alterarEvento(dto: CalendarioEventoInternoAlterarDto): Promise<void> {
    await this.executarComando(
      `UPDATE calendario_evento
       SET titulo = :titulo,
           descricao = :descricao,
           inicio_data = CAST(:inicioData AS DATE),
           fim_data = CAST(:fimData AS DATE),
           cor = :cor,
           updated_date = NOW()
       WHERE calendario_evento.id = :id AND calendario_evento.is_deleted = false`,
      {
        id: dto.id,
        titulo: dto.titulo,
        descricao: dto.descricao,
        inicioData: dto.inicioData,
        fimData: dto.fimData,
        cor: dto.cor,
      },
    );
  }

  async alterarOculto(dto: CalendarioEventoOcultoInternoAlterarDto): Promise<void> {
    await this.executarComando(
      `UPDATE calendario_evento
       SET oculto = :oculto, updated_date = NOW()
       WHERE calendario_evento.id = :id AND calendario_evento.is_deleted = false`,
      { id: dto.id, oculto: dto.oculto },
    );
  }

  async excluirEvento(id: number): Promise<void> {
    await this.executarSoftDelete(id);
  }

  /** Remove (soft) os anexos presos ao acontecimento excluído. */
  async excluirAnexosDoEvento(eventoId: number): Promise<void> {
    await this.executarComando(
      `UPDATE calendario_anexo
       SET is_deleted = true, deleted_date = NOW(), updated_date = NOW()
       WHERE calendario_anexo.calendario_evento_id = :eventoId
         AND calendario_anexo.is_deleted = false`,
      { eventoId },
    );
  }
}
