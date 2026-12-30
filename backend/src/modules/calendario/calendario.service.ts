import type {
  CalendarioAlteradoDto,
  CalendarioAnexoCriadoDto,
  CalendarioAnexoCriarDto,
  CalendarioAnexoExcluirDto,
  CalendarioPaginaInternoAnunciarDto,
  CalendarioEventoAlteradoDto,
  CalendarioEventoAlterarDto,
  CalendarioEventoCriadoDto,
  CalendarioEventoCriarDto,
  CalendarioEventoDto,
  CalendarioEventoExcluirDto,
  CalendarioEventoInternoRecuperadoDto,
  CalendarioEventoOcultoAlteradoDto,
  CalendarioEventoOcultoAlterarDto,
  CalendarioHojeAlteradoDto,
  CalendarioHojeAlterarDto,
  CalendarioRecuperadoDto,
  CalendarioRecuperarDto,
} from '@contratados-rpg/shared/dtos/calendario';
import { TipoCalendarioAnexoEnum } from '@contratados-rpg/shared/enums';
import {
  CALENDARIO_JANELA_MAXIMA_DIAS,
  CALENDARIO_TITULO_MAXIMO,
  CALENDARIO_DESCRICAO_MAXIMA,
  CALENDARIO_ANEXOS_MAXIMO_POR_LUGAR,
  duracaoCalendarioDias,
  normalizarCalendarioCor,
  validarCalendarioData,
  validarCalendarioIntervalo,
} from '@contratados-rpg/shared/validators';
import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { CampanhaGateway } from '../../core/gateway/campanha.gateway';
import {
  BusinessException,
  ResourceNotFoundException,
  UnauthorizedAccessException,
} from '../../core/exceptions';
import { TransacaoService } from '../../database/transacao.service';
import type { JwtPayload } from '../../core/sessao/jwt-payload.interface';
import { CampanhaRepository } from '../campanha/campanha.repository';
import { CalendarioAnexoRepository } from './calendario-anexo.repository';
import {
  type ContextoCalendario,
  ehMestre,
  podeAbrirAlvo,
  podeEscrever,
  projetarAnexo,
} from './calendario-visibilidade';
import { CalendarioRepository } from './calendario.repository';

/**
 * Calendário do mundo do jogo. Permissão e visibilidade vivem aqui (valem para REST e socket):
 * mestre mexe em tudo e muda o "hoje"; jogador cria e mexe só no que é seu; espectador só lê.
 * Acontecimento oculto e seus anexos nunca chegam a jogador ou espectador — nem na resposta, nem
 * como "existe algo aqui", nem por evento (vai só para a sala do mestre). O que o usuário não pode
 * ver responde 404, como um id inexistente; o que vê e não pode alterar responde 403.
 *
 * Emissão sempre depois de persistir, fora de transação. Edição concorrente: vence a última gravação.
 */
@Injectable()
export class CalendarioService {
  constructor(
    private readonly calendarioRepositorio: CalendarioRepository,
    private readonly calendarioAnexoRepositorio: CalendarioAnexoRepository,
    private readonly campanhaRepositorio: CampanhaRepository,
    private readonly transacaoService: TransacaoService,
    @Inject(forwardRef(() => CampanhaGateway))
    private readonly campanhaGateway: CampanhaGateway,
  ) {}

  // ── Leitura ────────────────────────────────────────────────────────────────

  async recuperarCalendario(
    dto: CalendarioRecuperarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<CalendarioRecuperadoDto> {
    const contexto = await this.resolverContexto(dto.campanhaId, usuarioAtivo);
    this.validarJanela(dto.inicioData, dto.fimData);

    const [hojeData, eventosPersistidos] = await Promise.all([
      this.campanhaRepositorio.recuperarCalendarioHoje({ campanhaId: dto.campanhaId }),
      this.calendarioRepositorio.listarEventos({
        campanhaId: dto.campanhaId,
        inicioData: dto.inicioData,
        fimData: dto.fimData,
        incluiOcultos: ehMestre(contexto),
      }),
    ]);
    // Só os acontecimentos já filtrados pelo papel entram aqui: o anexo de um oculto nunca é lido
    // para quem não o vê.
    const anexos = (
      await this.calendarioAnexoRepositorio.listarAnexos({
        campanhaId: dto.campanhaId,
        eventoIds: eventosPersistidos.map((evento) => evento.id),
        inicioData: dto.inicioData,
        fimData: dto.fimData,
      })
    ).map((anexo) => projetarAnexo(anexo, contexto));

    const eventos: CalendarioEventoDto[] = eventosPersistidos.map((evento) => ({
      id: evento.id,
      campanhaId: evento.campanhaId,
      usuarioAutorId: evento.usuarioAutorId,
      titulo: evento.titulo,
      descricao: evento.descricao,
      inicioData: evento.inicioData,
      fimData: evento.fimData,
      cor: evento.cor,
      oculto: evento.oculto,
      editavel: this.podeEditarEvento(contexto, evento),
      anexos: anexos.filter((anexo) => anexo.eventoId === evento.id),
    }));

    return {
      campanhaId: dto.campanhaId,
      hojeData,
      inicioData: dto.inicioData,
      fimData: dto.fimData,
      eventos,
      anexosDoDia: anexos.filter((anexo) => anexo.anexoData !== null),
      podeAlterarHoje: ehMestre(contexto),
      podeCriar: podeEscrever(contexto),
    };
  }

  // ── Hoje ───────────────────────────────────────────────────────────────────

  async alterarHoje(
    dto: CalendarioHojeAlterarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<CalendarioHojeAlteradoDto> {
    const contexto = await this.resolverContexto(dto.campanhaId, usuarioAtivo);
    if (!ehMestre(contexto)) {
      throw new UnauthorizedAccessException('Só o mestre muda o dia de hoje no jogo');
    }
    if (dto.hojeData !== null && !validarCalendarioData(dto.hojeData)) {
      throw new BusinessException('Data de hoje inválida');
    }
    await this.campanhaRepositorio.alterarCalendarioHoje({
      campanhaId: dto.campanhaId,
      hojeData: dto.hojeData,
    });
    this.emitir(dto.campanhaId, true);
    return { campanhaId: dto.campanhaId, hojeData: dto.hojeData };
  }

  // ── Acontecimentos ─────────────────────────────────────────────────────────

  async criarEvento(
    dto: CalendarioEventoCriarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<CalendarioEventoCriadoDto> {
    const contexto = await this.resolverContexto(dto.campanhaId, usuarioAtivo);
    this.exigirEscrita(contexto);
    if (typeof dto.oculto !== 'boolean') {
      throw new BusinessException('Informe se o acontecimento é oculto (verdadeiro ou falso)');
    }
    if (dto.oculto && !ehMestre(contexto)) {
      throw new UnauthorizedAccessException('Só o mestre oculta um acontecimento');
    }
    const campos = this.validarCamposEvento(dto);
    const id = await this.calendarioRepositorio.criarEvento({
      campanhaId: dto.campanhaId,
      usuarioAutorId: usuarioAtivo.sub,
      ...campos,
      oculto: dto.oculto,
    });
    this.emitir(dto.campanhaId, !dto.oculto);
    return { id, campanhaId: dto.campanhaId };
  }

  async alterarEvento(
    dto: CalendarioEventoAlterarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<CalendarioEventoAlteradoDto> {
    const { evento } = await this.recuperarEventoParaEdicao(dto.id, usuarioAtivo);
    const campos = this.validarCamposEvento(dto);
    await this.calendarioRepositorio.alterarEvento({ id: dto.id, ...campos });
    this.emitir(evento.campanhaId, !evento.oculto);
    return { id: dto.id, campanhaId: evento.campanhaId };
  }

  async alterarOcultoEvento(
    dto: CalendarioEventoOcultoAlterarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<CalendarioEventoOcultoAlteradoDto> {
    const evento = await this.recuperarEventoPersistido(dto.id);
    const contexto = await this.resolverContexto(evento.campanhaId, usuarioAtivo);
    if (!ehMestre(contexto)) {
      // Quem não é mestre nem sabe se o oculto existe.
      if (evento.oculto) {
        throw new ResourceNotFoundException('Acontecimento');
      }
      throw new UnauthorizedAccessException('Só o mestre oculta ou revela um acontecimento');
    }
    if (typeof dto.oculto !== 'boolean') {
      throw new BusinessException('Informe se o acontecimento é oculto (verdadeiro ou falso)');
    }
    if (evento.oculto === dto.oculto) {
      return { id: dto.id, campanhaId: evento.campanhaId, oculto: dto.oculto };
    }
    await this.calendarioRepositorio.alterarOculto({ id: dto.id, oculto: dto.oculto });
    // Ocultar e revelar mudam o que a mesa vê: vai à sala cheia.
    this.emitir(evento.campanhaId, true);
    return { id: dto.id, campanhaId: evento.campanhaId, oculto: dto.oculto };
  }

  async excluirEvento(dto: CalendarioEventoExcluirDto, usuarioAtivo: JwtPayload): Promise<void> {
    const { evento } = await this.recuperarEventoParaEdicao(dto.id, usuarioAtivo);
    await this.transacaoService.executar(async () => {
      await this.calendarioAnexoRepositorio.excluirAnexosDoEvento({ eventoId: dto.id });
      await this.calendarioRepositorio.excluirEvento({ id: dto.id });
    });
    this.emitir(evento.campanhaId, !evento.oculto);
  }

  // ── Anexos ─────────────────────────────────────────────────────────────────

  async criarAnexo(
    dto: CalendarioAnexoCriarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<CalendarioAnexoCriadoDto> {
    const contexto = await this.resolverContexto(dto.campanhaId, usuarioAtivo);
    this.exigirEscrita(contexto);
    dto = {
      ...dto,
      eventoId: dto.eventoId ?? null,
      anexoData: dto.anexoData ?? null,
      documentoId: dto.documentoId ?? null,
      paginaCadernoId: dto.paginaCadernoId ?? null,
    };
    this.validarFormaDoAnexo(dto);

    // Lugar: um acontecimento visível a quem atrela, ou um dia válido.
    let eventoOculto = false;
    if (dto.eventoId !== null) {
      const evento = await this.calendarioRepositorio.recuperarEvento({ id: dto.eventoId });
      if (
        !evento ||
        evento.campanhaId !== dto.campanhaId ||
        (evento.oculto && !ehMestre(contexto))
      ) {
        throw new ResourceNotFoundException('Acontecimento');
      }
      eventoOculto = evento.oculto;
    } else if (dto.anexoData === null || !validarCalendarioData(dto.anexoData)) {
      throw new BusinessException('Dia do anexo inválido');
    }

    // Alvo: só se pode atrelar o que quem atrela pode abrir; o resto responde como inexistente.
    const alvo = await this.calendarioAnexoRepositorio.recuperarAlvo({
      campanhaId: dto.campanhaId,
      documentoId: dto.documentoId,
      paginaCadernoId: dto.paginaCadernoId,
    });
    if (!alvo || !podeAbrirAlvo(contexto, alvo)) {
      throw new ResourceNotFoundException(
        dto.tipo === TipoCalendarioAnexoEnum.DOCUMENTO ? 'Documento' : 'Página do caderno',
      );
    }

    const lugar = {
      campanhaId: dto.campanhaId,
      eventoId: dto.eventoId,
      anexoData: dto.anexoData,
    };
    if (
      await this.calendarioAnexoRepositorio.existeAnexoDoLugar({
        ...lugar,
        documentoId: dto.documentoId,
        paginaCadernoId: dto.paginaCadernoId,
      })
    ) {
      throw new BusinessException('Este item já está atrelado aqui');
    }
    if (
      (await this.calendarioAnexoRepositorio.contarAnexosDoLugar(lugar)) >=
      CALENDARIO_ANEXOS_MAXIMO_POR_LUGAR
    ) {
      throw new BusinessException(
        `Cada dia ou acontecimento aceita no máximo ${CALENDARIO_ANEXOS_MAXIMO_POR_LUGAR} anexos`,
      );
    }

    const id = await this.calendarioAnexoRepositorio.criarAnexo({
      campanhaId: dto.campanhaId,
      usuarioAutorId: usuarioAtivo.sub,
      tipo: dto.tipo,
      eventoId: dto.eventoId,
      anexoData: dto.anexoData,
      documentoId: dto.documentoId,
      paginaCadernoId: dto.paginaCadernoId,
    });
    this.emitir(dto.campanhaId, !eventoOculto);
    return { id, campanhaId: dto.campanhaId };
  }

  async excluirAnexo(dto: CalendarioAnexoExcluirDto, usuarioAtivo: JwtPayload): Promise<void> {
    const anexo = await this.calendarioAnexoRepositorio.recuperarAnexo({ id: dto.id });
    if (!anexo) {
      throw new ResourceNotFoundException('Anexo');
    }
    const contexto = await this.resolverContexto(anexo.campanhaId, usuarioAtivo);
    this.exigirEscrita(contexto);
    let eventoOculto = false;
    if (anexo.eventoId !== null) {
      const evento = await this.calendarioRepositorio.recuperarEvento({ id: anexo.eventoId });
      eventoOculto = evento?.oculto ?? false;
      if (eventoOculto && !ehMestre(contexto)) {
        throw new ResourceNotFoundException('Anexo');
      }
    }
    if (!ehMestre(contexto) && anexo.usuarioAutorId !== usuarioAtivo.sub) {
      throw new UnauthorizedAccessException('Só o autor do anexo ou o mestre o remove');
    }
    await this.calendarioAnexoRepositorio.excluirAnexo({ id: dto.id });
    this.emitir(anexo.campanhaId, !eventoOculto);
  }

  /**
   * Chamada pelo Caderno quando uma página muda de privacidade ou é apagada: o que um anexo dela mostra
   * (título, bloqueado, ausente) muda para a mesa inteira. Só avisa se há anexo ativo e só a quem pode
   * ver o lugar dele — anexo de acontecimento oculto avisa só o mestre. O evento segue sem dados.
   */
  async anunciarMudancaDePagina(dto: CalendarioPaginaInternoAnunciarDto): Promise<void> {
    const onde = await this.calendarioAnexoRepositorio.recuperarVisibilidadeDaPagina({
      paginaCadernoId: dto.paginaCadernoId,
    });
    if (onde.publico) {
      this.emitir(dto.campanhaId, true);
    } else if (onde.oculto) {
      this.emitir(dto.campanhaId, false);
    }
  }

  // ── Apoio ──────────────────────────────────────────────────────────────────

  private async resolverContexto(
    campanhaId: number,
    usuarioAtivo: JwtPayload,
  ): Promise<ContextoCalendario> {
    const membro = await this.campanhaRepositorio.recuperarMembro({
      campanhaId,
      usuarioId: usuarioAtivo.sub,
    });
    if (!membro) {
      throw new UnauthorizedAccessException();
    }
    return { usuarioId: usuarioAtivo.sub, papel: membro.papel };
  }

  private exigirEscrita(contexto: ContextoCalendario): void {
    if (!podeEscrever(contexto)) {
      throw new UnauthorizedAccessException('O espectador só lê o calendário');
    }
  }

  private podeEditarEvento(
    contexto: ContextoCalendario,
    evento: CalendarioEventoInternoRecuperadoDto,
  ): boolean {
    return ehMestre(contexto) || (podeEscrever(contexto) && evento.usuarioAutorId === contexto.usuarioId);
  }

  private async recuperarEventoPersistido(id: number): Promise<CalendarioEventoInternoRecuperadoDto> {
    const evento = await this.calendarioRepositorio.recuperarEvento({ id });
    if (!evento) {
      throw new ResourceNotFoundException('Acontecimento');
    }
    return evento;
  }

  /** Visível ao usuário e editável por ele; oculto de outro responde 404, alheio visível 403. */
  private async recuperarEventoParaEdicao(
    id: number,
    usuarioAtivo: JwtPayload,
  ): Promise<{ evento: CalendarioEventoInternoRecuperadoDto; contexto: ContextoCalendario }> {
    const evento = await this.recuperarEventoPersistido(id);
    const contexto = await this.resolverContexto(evento.campanhaId, usuarioAtivo);
    if (evento.oculto && !ehMestre(contexto)) {
      throw new ResourceNotFoundException('Acontecimento');
    }
    if (!this.podeEditarEvento(contexto, evento)) {
      throw new UnauthorizedAccessException('Só o autor do acontecimento ou o mestre o altera');
    }
    return { evento, contexto };
  }

  private validarCamposEvento(
    dto: Pick<CalendarioEventoCriarDto, 'titulo' | 'descricao' | 'inicioData' | 'fimData' | 'cor'>,
  ): {
    titulo: string;
    descricao: string | null;
    inicioData: string;
    fimData: string | null;
    cor: string;
  } {
    if (typeof dto.titulo !== 'string' || (dto.descricao != null && typeof dto.descricao !== 'string')) {
      throw new BusinessException('Título e descrição devem ser texto');
    }
    const fimData = dto.fimData ?? null;
    const titulo = dto.titulo.trim();
    if (titulo.length < 1 || titulo.length > CALENDARIO_TITULO_MAXIMO) {
      throw new BusinessException(`O título tem de 1 a ${CALENDARIO_TITULO_MAXIMO} caracteres`);
    }
    const descricao = dto.descricao?.trim() ? dto.descricao.trim() : null;
    if (descricao !== null && descricao.length > CALENDARIO_DESCRICAO_MAXIMA) {
      throw new BusinessException(
        `A descrição tem no máximo ${CALENDARIO_DESCRICAO_MAXIMA} caracteres`,
      );
    }
    const motivo = validarCalendarioIntervalo(dto.inicioData, fimData);
    if (motivo) {
      throw new BusinessException(motivo);
    }
    const cor = normalizarCalendarioCor(dto.cor);
    if (cor === null) {
      throw new BusinessException('Cor inválida: use o formato #rrggbb');
    }
    return { titulo, descricao, inicioData: dto.inicioData, fimData, cor };
  }

  private validarFormaDoAnexo(dto: CalendarioAnexoCriarDto): void {
    if ((dto.eventoId !== null) === (dto.anexoData !== null)) {
      throw new BusinessException('Atrele a um dia ou a um acontecimento, não aos dois');
    }
    const ehDocumento = dto.tipo === TipoCalendarioAnexoEnum.DOCUMENTO;
    const ehPagina = dto.tipo === TipoCalendarioAnexoEnum.PAGINA_CADERNO;
    if (
      (!ehDocumento && !ehPagina) ||
      (ehDocumento && (dto.documentoId === null || dto.paginaCadernoId !== null)) ||
      (ehPagina && (dto.paginaCadernoId === null || dto.documentoId !== null))
    ) {
      throw new BusinessException('O alvo do anexo não confere com o tipo');
    }
  }

  private validarJanela(inicioData: string, fimData: string): void {
    if (typeof inicioData !== 'string' || typeof fimData !== 'string') {
      throw new BusinessException('Janela do calendário inválida');
    }
    const motivo = validarCalendarioIntervalo(inicioData, fimData);
    if (motivo || duracaoCalendarioDias(inicioData, fimData) > CALENDARIO_JANELA_MAXIMA_DIAS) {
      throw new BusinessException('Janela do calendário inválida');
    }
  }

  private emitir(campanhaId: number, visivelParaMesa: boolean): void {
    const evento: CalendarioAlteradoDto = { campanhaId };
    this.campanhaGateway.emitirCalendarioAlterado(evento, visivelParaMesa);
  }
}
