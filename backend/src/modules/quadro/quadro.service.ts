import { forwardRef, Inject, Injectable } from '@nestjs/common';
import type {
  QuadroAcaoDto,
  QuadroAncoraPontoDto,
  QuadroAncoraTrechoDto,
  QuadroCategoriaAlteradaDto,
  QuadroCategoriaAlterarDto,
  QuadroCategoriaCriadaDto,
  QuadroCategoriaCriarDto,
  QuadroCategoriaExcluirDto,
  QuadroCategoriaInternoRecuperadaDto,
  QuadroDocumentoReveladoDto,
  QuadroDocumentoRevelarDto,
  QuadroDto,
  QuadroFioAlteradoDto,
  QuadroFioAlterarDto,
  QuadroFioCriadoDto,
  QuadroFioCriarDto,
  QuadroFioExcluirDto,
  QuadroFioInternoRecuperadoDto,
  QuadroJogadoresPreviaRecuperarDto,
  QuadroLugarCategoriaAlteradaDto,
  QuadroLugarCategoriaAlterarDto,
  QuadroLugarCriadoDto,
  QuadroLugarCriarDto,
  QuadroLugarDto,
  QuadroLugarInternoRecuperadoDto,
  QuadroLugarMestreCriadoDto,
  QuadroLugarMestreCriarDto,
  QuadroLugarPosicaoAlteradaDto,
  QuadroLugarPosicaoAlterarDto,
  QuadroLugarQuandoAlteradoDto,
  QuadroLugarQuandoAlterarDto,
  QuadroLugarRemoverDto,
  QuadroNotaAlteradaDto,
  QuadroNotaAlterarDto,
  QuadroNotaCriadaDto,
  QuadroNotaCriarDto,
  QuadroNotaExcluirDto,
  QuadroNotaInternoRecuperadaDto,
  QuadroPaginaCriadaDto,
  QuadroPaginaCriarDto,
  QuadroRecuperarDto,
  QuadroZonaAlteradaDto,
  QuadroZonaAlterarDto,
  QuadroZonaCriadaDto,
  QuadroZonaCriarDto,
  QuadroZonaExcluirDto,
  QuadroZonaInternoRecuperadaDto,
} from '@contratados-rpg/shared/dtos/quadro';
import {
  QuadroAcaoEnum,
  QuadroAncoraTipoEnum,
  TipoCampanhaMembroPapelEnum,
  TipoDocumentoEnum,
  TipoPaginaCadernoEnum,
  TipoQuadroCategoriaCorEnum,
  TipoQuadroEnum,
  TipoQuadroItemEnum,
  TipoQuadroZonaEnum,
} from '@contratados-rpg/shared/enums';
import {
  QUADRO_CATEGORIA_NOME_MAXIMO,
  QUADRO_CATEGORIAS_MAXIMO,
  QUADRO_FIO_ROTULO_MAXIMO,
  QUADRO_FIOS_MAXIMO,
  QUADRO_LUGAR_LARGURAS,
  QUADRO_LUGARES_MAXIMO,
  QUADRO_NOTA_CONTEUDO_MAXIMO,
  QUADRO_NOTA_TITULO_MAXIMO,
  QUADRO_POSICAO_LIMITE,
  QUADRO_ROTACAO_MAXIMA,
  QUADRO_ZONA_LARGURA_MAXIMA,
  QUADRO_ZONA_LARGURA_MINIMA,
  QUADRO_ZONA_NOME_MAXIMO,
  QUADRO_ZONAS_MAXIMO,
  citacaoPresenteNoMarkdown,
  normalizarTrecho,
  quadroHoraEmMinutos,
  quadroPartesDaData,
  validarQuadroAncora,
  validarQuadroQuando,
} from '@contratados-rpg/shared/validators';
import {
  BusinessException,
  ResourceNotFoundException,
  UnauthorizedAccessException,
} from '../../core/exceptions';
import { TransacaoService } from '../../database/transacao.service';
import type { JwtPayload } from '../../core/sessao/jwt-payload.interface';
import { CampanhaRepository } from '../campanha/campanha.repository';
import { DocumentoService } from '../documento/documento.service';
import { PaginaCadernoService } from '../pagina-caderno/pagina-caderno.service';
import {
  QUADRO_ZONA_DO_MESTRE,
  escolherAreaLivre,
  escolherCasaDaGrade,
  posicionarZonaDoCaderno,
} from '../quadro-propagacao/quadro-pagina-grade';
import { QuadroPropagacaoService } from '../quadro-propagacao/quadro-propagacao.service';
import {
  type LeitorQuadro,
  podeVerLugar,
  podeVerNota,
  podeVerPagina,
  projetarFio,
  projetarLugar,
  projetarNota,
  projetarPagina,
} from '../quadro-propagacao/quadro-visibilidade';
import { QuadroRepository, type QuadroRecursoContado } from '../quadro-propagacao/quadro.repository';

/** Quem pede, em que quadro escreve e se escreve. */
interface ContextoQuadro extends LeitorQuadro {
  readonly campanhaId: number;
  /** O quadro do cargo: o do mestre para o mestre, o dos jogadores para os demais. */
  readonly quadroProprio: TipoQuadroEnum;
  /** `false` para o espectador. */
  readonly escreve: boolean;
}

/** A data do "Quando" nas colunas do lugar. */
function partesDaData(data: string | null) {
  const partes = data === null ? null : quadroPartesDaData(data);
  return {
    quandoAno: partes?.ano ?? null,
    quandoMes: partes?.mes ?? null,
    quandoDia: partes?.dia ?? null,
  };
}

/** Quem fez, para o evento de gravação (linha "No quadro"). */
function acaoDe(usuarioAtivo: JwtPayload, tipo: QuadroAcaoEnum): QuadroAcaoDto {
  return { usuarioId: usuarioAtivo.sub, tipo };
}

/**
 * Regras do quadro de investigação — o único árbitro de quem vê e quem altera.
 *
 * Há **dois quadros por campanha**. O papel do usuário escolhe em qual ele cria: o mestre no dele, o
 * jogador no dos jogadores; o espectador não escreve. O mestre **lê** o quadro dos jogadores. O que
 * não se pode ver responde 404, como um id inexistente (o quadro do mestre para os outros; o item
 * "Só eu vejo" de outro jogador; o documento ocultado no quadro dos jogadores); o que se vê e não se
 * pode alterar responde 403.
 *
 * Edição simultânea: vence a última gravação. Emissão sempre depois de persistir (§9), fora de
 * transação, pela `QuadroPropagacaoService`.
 */
@Injectable()
export class QuadroService {
  constructor(
    private readonly quadroRepositorio: QuadroRepository,
    private readonly quadroPropagacaoService: QuadroPropagacaoService,
    private readonly campanhaRepositorio: CampanhaRepository,
    private readonly transacaoService: TransacaoService,
    @Inject(forwardRef(() => DocumentoService))
    private readonly documentoService: DocumentoService,
    @Inject(forwardRef(() => PaginaCadernoService))
    private readonly paginaCadernoService: PaginaCadernoService,
  ) {}

  // ── Leitura ────────────────────────────────────────────────────────────────

  /** O quadro do cargo de quem pede. */
  async recuperarQuadro(dto: QuadroRecuperarDto, usuarioAtivo: JwtPayload): Promise<QuadroDto> {
    const contexto = await this.resolverContexto(dto.campanhaId, usuarioAtivo);
    return this.montarQuadro(contexto, contexto.quadroProprio);
  }

  /** O quadro dos jogadores — o caminho do mestre até ele, em só leitura. */
  async recuperarQuadroJogadores(
    dto: QuadroRecuperarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<QuadroDto> {
    const contexto = await this.resolverContexto(dto.campanhaId, usuarioAtivo);
    return this.montarQuadro(contexto, TipoQuadroEnum.JOGADOR);
  }

  /**
   * Prévia do mestre: o quadro dos jogadores exatamente como o jogador-alvo o vê, com os itens "Só
   * eu vejo" dele. Só o mestre pede (403 senão); o alvo precisa ser jogador ativo da campanha (404
   * senão). Sempre só leitura, e sem a informação do quadro do mestre.
   */
  async recuperarQuadroJogadoresPrevia(
    dto: QuadroJogadoresPreviaRecuperarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<QuadroDto> {
    const contextoMestre = await this.resolverContexto(dto.campanhaId, usuarioAtivo);
    if (contextoMestre.papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
      throw new UnauthorizedAccessException();
    }
    const alvo = await this.campanhaRepositorio.recuperarMembro({
      campanhaId: dto.campanhaId,
      usuarioId: dto.usuarioAlvoId,
    });
    if (!alvo || alvo.papel !== TipoCampanhaMembroPapelEnum.JOGADOR) {
      throw new ResourceNotFoundException('Jogador');
    }
    const contextoAlvo: ContextoQuadro = {
      campanhaId: dto.campanhaId,
      usuarioId: dto.usuarioAlvoId,
      papel: TipoCampanhaMembroPapelEnum.JOGADOR,
      quadroProprio: TipoQuadroEnum.JOGADOR,
      escreve: false,
    };
    return this.montarQuadro(contextoAlvo, TipoQuadroEnum.JOGADOR);
  }

  // ── Notas ──────────────────────────────────────────────────────────────────

  /** A nota nasce presa no quadro de quem a cria. */
  async criarNota(
    dto: QuadroNotaCriarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<QuadroNotaCriadaDto> {
    const contexto = await this.resolverContexto(dto.campanhaId, usuarioAtivo);
    this.exigirEscrita(contexto);
    const quadro = contexto.quadroProprio;
    const titulo = this.validarTexto(dto.titulo, QUADRO_NOTA_TITULO_MAXIMO, 'título da nota');
    const conteudoMarkdown = this.validarConteudo(dto.conteudoMarkdown);
    const privado = this.validarPrivado(dto.privado, quadro);
    const posicao = this.validarPosicao(dto.posicaoX, dto.posicaoY);
    const rotacao = this.validarRotacao(dto.rotacao);
    const categoriaId = await this.validarCategoriaDoQuadro(dto.categoriaId, contexto, quadro);
    await this.validarLimite('quadro_lugar', contexto.campanhaId, quadro);

    const lugarId = await this.transacaoService.executar(async () => {
      const notaId = await this.quadroRepositorio.criarNota({
        campanhaId: contexto.campanhaId,
        quadroOrigem: quadro,
        usuarioAutorId: contexto.usuarioId,
        titulo,
        conteudoMarkdown,
        privado,
      });
      return this.quadroRepositorio.criarLugar({
        campanhaId: contexto.campanhaId,
        quadro,
        tipoItem: TipoQuadroItemEnum.NOTA,
        itemId: notaId,
        ...posicao,
        largura: QUADRO_LUGAR_LARGURAS.NOTA,
        rotacao,
        categoriaId,
        usuarioAutorId: contexto.usuarioId,
      });
    });

    const lugar = await this.recuperarLugarPersistido(lugarId as number);
    this.quadroPropagacaoService.emitirLugar(lugar, acaoDe(usuarioAtivo, QuadroAcaoEnum.CRIOU));
    return { lugar: this.responderLugar(contexto, lugar) };
  }

  /**
   * Altera o conteúdo. Nota do mestre: só o mestre. Nota de jogador: o autor, ou qualquer jogador
   * quando compartilhada; marcar e desmarcar "Só eu vejo" é só do autor.
   */
  async alterarNota(
    dto: QuadroNotaAlterarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<QuadroNotaAlteradaDto> {
    const { nota, contexto } = await this.recuperarNotaParaEdicao(dto.id, usuarioAtivo);
    const titulo = this.validarTexto(dto.titulo, QUADRO_NOTA_TITULO_MAXIMO, 'título da nota');
    const conteudoMarkdown = this.validarConteudo(dto.conteudoMarkdown);
    const privado = this.validarPrivado(dto.privado, nota.quadroOrigem);
    if (privado !== nota.privado && nota.usuarioAutorId !== contexto.usuarioId) {
      throw new UnauthorizedAccessException('Só o autor muda o "Só eu vejo" da nota');
    }

    const gravou = await this.quadroRepositorio.alterarNota({
      id: nota.id,
      titulo,
      conteudoMarkdown,
      privado,
      usuarioEditorId: contexto.usuarioId,
    });
    const notaAlterada = gravou ? await this.quadroRepositorio.recuperarNota(nota.id) : null;
    if (!notaAlterada) {
      throw new ResourceNotFoundException('Nota');
    }
    await this.propagarNota(nota, notaAlterada, acaoDe(usuarioAtivo, QuadroAcaoEnum.ALTEROU));
    // O autor pode ter marcado "Só eu vejo" entre a gravação e esta releitura.
    if (!podeVerNota(contexto, notaAlterada)) {
      throw new ResourceNotFoundException('Nota');
    }
    return { nota: projetarNota(notaAlterada) };
  }

  /** Exclui a nota, com os lugares e os fios dela nos dois quadros. */
  async excluirNota(dto: QuadroNotaExcluirDto, usuarioAtivo: JwtPayload): Promise<void> {
    const { nota } = await this.recuperarNotaParaEdicao(dto.id, usuarioAtivo);
    const removerDosQuadros = await this.quadroPropagacaoService.prepararRemocaoItem({
      tipoItem: TipoQuadroItemEnum.NOTA,
      itemId: nota.id,
    });
    await this.quadroRepositorio.excluirNota(nota.id);
    await removerDosQuadros(acaoDe(usuarioAtivo, QuadroAcaoEnum.TIROU));
    this.quadroPropagacaoService.emitirRemocao(
      nota.campanhaId,
      nota.quadroOrigem,
      { notaIds: [nota.id] },
      nota.privado ? { alvo: 'PRIVADO', usuarioAutorId: nota.usuarioAutorId } : undefined,
    );
  }

  // ── Páginas ────────────────────────────────────────────────────────────────

  /**
   * "+ Página": no quadro dos jogadores nasce do esquadrão; no do mestre, privada dele. A página é
   * da `PaginaCadernoService`; aqui ela só ganha o lugar, no ponto pedido.
   */
  async criarPagina(
    dto: QuadroPaginaCriarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<QuadroPaginaCriadaDto> {
    const contexto = await this.resolverContexto(dto.campanhaId, usuarioAtivo);
    this.exigirEscrita(contexto);
    const quadro = contexto.quadroProprio;
    const posicao = this.validarPosicao(dto.posicaoX, dto.posicaoY);
    const categoriaId = await this.validarCategoriaDoQuadro(dto.categoriaId, contexto, quadro);
    await this.validarLimite('quadro_lugar', contexto.campanhaId, quadro);

    const pagina = await this.paginaCadernoService.criarPaginaSemLugar(
      {
        campanhaId: contexto.campanhaId,
        titulo: dto.titulo,
        compartilhada: quadro === TipoQuadroEnum.JOGADOR,
      },
      usuarioAtivo,
    );
    const lugarId = await this.quadroRepositorio.criarLugar({
      campanhaId: contexto.campanhaId,
      quadro,
      tipoItem: TipoQuadroItemEnum.PAGINA,
      itemId: pagina.id,
      ...posicao,
      largura: QUADRO_LUGAR_LARGURAS.PAGINA,
      rotacao: 0,
      categoriaId,
      usuarioAutorId: contexto.usuarioId,
    });
    const lugar = await this.recuperarLugarPersistido(lugarId as number);
    this.quadroPropagacaoService.emitirLugar(lugar, acaoDe(usuarioAtivo, QuadroAcaoEnum.CRIOU));
    return { lugar: this.responderLugar(contexto, lugar) };
  }

  // ── Lugares ────────────────────────────────────────────────────────────────

  /** "Prender no quadro" um item que já existe. Se já está preso, devolve o lugar. */
  async criarLugar(
    dto: QuadroLugarCriarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<QuadroLugarCriadoDto> {
    const contexto = await this.resolverContexto(dto.campanhaId, usuarioAtivo);
    this.exigirEscrita(contexto);
    const quadro = contexto.quadroProprio;
    const largura = await this.validarItem(dto, contexto, usuarioAtivo);
    const consulta = {
      campanhaId: contexto.campanhaId,
      quadro,
      tipoItem: dto.tipoItem,
      itemId: dto.itemId,
    };
    const lugarExistente = await this.quadroRepositorio.recuperarLugarPorItem(consulta);
    if (lugarExistente) {
      return { lugar: this.responderLugar(contexto, lugarExistente) };
    }
    const posicao = this.validarPosicao(dto.posicaoX, dto.posicaoY);
    // A folha da página não gira.
    const rotacao =
      dto.tipoItem === TipoQuadroItemEnum.PAGINA ? 0 : this.validarRotacao(dto.rotacao);
    const categoriaId = await this.validarCategoriaDoQuadro(dto.categoriaId, contexto, quadro);
    await this.validarLimite('quadro_lugar', contexto.campanhaId, quadro);

    const lugarId = await this.quadroRepositorio.criarLugar({
      ...consulta,
      ...posicao,
      largura,
      rotacao,
      categoriaId,
      usuarioAutorId: contexto.usuarioId,
    });
    if (lugarId === null) {
      // Outro pedido prendeu o mesmo item entre a consulta e a gravação.
      const lugarConcorrente = await this.quadroRepositorio.recuperarLugarPorItem(consulta);
      return {
        lugar: this.responderLugar(
          contexto,
          lugarConcorrente as QuadroLugarInternoRecuperadoDto,
        ),
      };
    }
    const lugar = await this.recuperarLugarPersistido(lugarId);
    this.quadroPropagacaoService.emitirLugar(lugar, acaoDe(usuarioAtivo, QuadroAcaoEnum.PRENDEU));
    return { lugar: this.responderLugar(contexto, lugar) };
  }

  /** "Levar para o meu quadro": o mestre prende no dele o mesmo item dos jogadores. */
  async criarLugarMestre(
    dto: QuadroLugarMestreCriarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<QuadroLugarMestreCriadoDto> {
    const { lugar: origem, contexto } = await this.recuperarLugarVisivel(dto.id, usuarioAtivo);
    if (contexto.papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
      throw new UnauthorizedAccessException();
    }
    if (origem.quadro !== TipoQuadroEnum.JOGADOR) {
      throw new BusinessException('Esse item já está no seu quadro');
    }
    const consulta = {
      campanhaId: origem.campanhaId,
      quadro: TipoQuadroEnum.MESTRE,
      tipoItem: origem.tipoItem,
      itemId: origem.itemId,
    };
    const lugarExistente = await this.quadroRepositorio.recuperarLugarPorItem(consulta);
    if (lugarExistente) {
      return { lugar: projetarLugar(lugarExistente) };
    }
    const posicao = this.validarPosicao(dto.posicaoX, dto.posicaoY);
    await this.validarLimite('quadro_lugar', origem.campanhaId, TipoQuadroEnum.MESTRE);

    const lugarId = await this.quadroRepositorio.criarLugar({
      ...consulta,
      ...posicao,
      largura: origem.largura,
      rotacao: origem.rotacao,
      categoriaId: null,
      usuarioAutorId: contexto.usuarioId,
    });
    if (lugarId === null) {
      const lugarConcorrente = await this.quadroRepositorio.recuperarLugarPorItem(consulta);
      return { lugar: projetarLugar(lugarConcorrente as QuadroLugarInternoRecuperadoDto) };
    }
    const lugar = await this.recuperarLugarPersistido(lugarId);
    this.quadroPropagacaoService.emitirLugar(lugar, acaoDe(usuarioAtivo, QuadroAcaoEnum.PRENDEU));
    return { lugar: projetarLugar(lugar) };
  }

  /**
   * "Revelar no quadro" (`quadro-08`): revela o documento, se preciso, e o prende no quadro dos
   * jogadores. É a **única** escrita do mestre nesse quadro. O lugar é dos jogadores: eles movem e
   * tiram. Se o documento já está lá, fica onde está.
   */
  async revelarDocumentoNoQuadro(
    dto: QuadroDocumentoRevelarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<QuadroDocumentoReveladoDto> {
    this.validarId(dto.documentoId);
    const documento = await this.documentoService.recuperarDocumento(
      { id: dto.documentoId },
      usuarioAtivo,
    );
    const contexto = await this.resolverContexto(documento.campanhaId, usuarioAtivo);
    if (contexto.papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
      throw new UnauthorizedAccessException();
    }
    const consulta = {
      campanhaId: documento.campanhaId,
      quadro: TipoQuadroEnum.JOGADOR,
      tipoItem: TipoQuadroItemEnum.DOCUMENTO,
      itemId: documento.id,
    };
    // Limite conferido antes de revelar: quadro cheio não pode deixar o documento revelado.
    if (!(await this.quadroRepositorio.recuperarLugarPorItem(consulta))) {
      await this.validarLimite('quadro_lugar', documento.campanhaId, TipoQuadroEnum.JOGADOR);
    }
    await this.documentoService.revelarDocumento({ id: documento.id }, usuarioAtivo);

    // Trava o quadro: dois pedidos não escolhem o mesmo espaço nem criam duas zonas "Do mestre".
    const { existenteId, zonaId, lugarId } = await this.transacaoService.executar(async () => {
      await this.quadroRepositorio.travarQuadro(consulta);
      const existente = await this.quadroRepositorio.recuperarLugarPorItem(consulta);
      if (existente) {
        return { existenteId: existente.id, zonaId: null, lugarId: null };
      }
      const { posicao, zonaId: zonaCriadaId } = await this.escolherPosicaoDoMestre(
        documento.campanhaId,
      );
      const novoId = await this.quadroRepositorio.criarLugar({
        ...consulta,
        ...posicao,
        largura:
          documento.tipo === TipoDocumentoEnum.IMAGEM
            ? QUADRO_LUGAR_LARGURAS.FOTO
            : QUADRO_LUGAR_LARGURAS.DOCUMENTO,
        rotacao: 0,
        categoriaId: null,
        usuarioAutorId: contexto.usuarioId,
      });
      return { existenteId: null, zonaId: zonaCriadaId, lugarId: novoId };
    });

    if (zonaId !== null) {
      this.quadroPropagacaoService.emitirZona(await this.recuperarZonaPersistida(zonaId));
    }
    const lugar = await this.recuperarLugarPersistido((existenteId ?? lugarId) as number);
    // O que o mestre já tinha prendido e voltou à vista também é uma chegada. O que um jogador
    // prendeu só reaparece, pela própria revelação, sem virar ato do mestre.
    if (lugarId !== null || (!documento.revelado && lugar.presoPeloMestre)) {
      this.quadroPropagacaoService.emitirLugar(lugar, acaoDe(usuarioAtivo, QuadroAcaoEnum.PRENDEU));
    }
    return { lugar: projetarLugar(lugar) };
  }

  /**
   * Um espaço livre; sem ele, a próxima casa da zona "Do mestre", criada na primeira vez. No limite
   * de zonas, a casa sai sem etiqueta. `zonaId` é o da zona criada agora, para anunciar.
   */
  private async escolherPosicaoDoMestre(
    campanhaId: number,
  ): Promise<{ posicao: { posicaoX: number; posicaoY: number }; zonaId: number | null }> {
    const consulta = { campanhaId, quadro: TipoQuadroEnum.JOGADOR };
    const lugares = await this.quadroRepositorio.listarLugares(consulta);
    const zonas = await this.quadroRepositorio.listarZonas(consulta);
    const livre = escolherAreaLivre([
      ...lugares.map((lugar) => ({
        ...lugar,
        // A folha da página não tem teto; os demais papéis, sim.
        altura: lugar.tipoItem === TipoQuadroItemEnum.PAGINA ? 900 : 340,
      })),
      ...zonas.map((zona) =>
        zona.tipo === TipoQuadroZonaEnum.LINHA_DO_TEMPO
          ? { ...zona, largura: zona.largura ?? 600, altura: 900 }
          : { ...zona, largura: zona.largura ?? 250, altura: 60 },
      ),
    ]);
    if (livre) {
      return { posicao: livre, zonaId: null };
    }
    const zona = zonas.find(
      (candidata) =>
        candidata.tipo === TipoQuadroZonaEnum.REGIAO && candidata.nome === QUADRO_ZONA_DO_MESTRE,
    );
    if (zona) {
      return { posicao: escolherCasaDaGrade(zona, lugares), zonaId: null };
    }
    const origem = posicionarZonaDoCaderno([...lugares, ...zonas]);
    const cabeZona =
      (await this.quadroRepositorio.contar('quadro_zona', consulta)) < QUADRO_ZONAS_MAXIMO;
    const zonaId = cabeZona
      ? await this.quadroRepositorio.criarZona({
          ...consulta,
          tipo: TipoQuadroZonaEnum.REGIAO,
          nome: QUADRO_ZONA_DO_MESTRE,
          ...origem,
          largura: null,
        })
      : null;
    return { posicao: escolherCasaDaGrade(origem, lugares), zonaId };
  }

  async alterarPosicaoLugar(
    dto: QuadroLugarPosicaoAlterarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<QuadroLugarPosicaoAlteradaDto> {
    const { contexto } = await this.recuperarLugarParaEdicao(dto.id, usuarioAtivo);
    const posicao = this.validarPosicao(dto.posicaoX, dto.posicaoY);
    await this.quadroRepositorio.alterarPosicaoLugar({ id: dto.id, ...posicao });
    const lugar = await this.recuperarLugarPersistido(dto.id);
    this.quadroPropagacaoService.emitirLugar(lugar, acaoDe(usuarioAtivo, QuadroAcaoEnum.MOVEU));
    return { lugar: this.responderLugar(contexto, lugar) };
  }

  /**
   * "Quando" e linha do tempo (`quadro-09`). Quem edita o quadro grava; a hora é do lugar, então o
   * mesmo item pode ter outra no outro quadro.
   */
  async alterarQuandoLugar(
    dto: QuadroLugarQuandoAlterarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<QuadroLugarQuandoAlteradoDto> {
    const { lugar: atual, contexto } = await this.recuperarLugarParaEdicao(dto.id, usuarioAtivo);
    const quando = dto.quando ?? null;
    if (quando !== null && !validarQuadroQuando(quando)) {
      throw new BusinessException('Informe o "Quando" com a data (dia e mês, ou dia, mês e ano), a hora, ou as duas');
    }
    const linhaZonaId = await this.validarLinhaDoLugar(dto.linhaZonaId, atual);
    if (linhaZonaId !== null && quando === null) {
      throw new BusinessException('Para entrar na linha do tempo, o item precisa de um "Quando"');
    }
    const posicao =
      dto.posicaoX === undefined && dto.posicaoY === undefined
        ? null
        : this.validarPosicao(dto.posicaoX, dto.posicaoY);

    await this.transacaoService.executar(async () => {
      await this.quadroRepositorio.alterarQuandoLugar({
        id: dto.id,
        ...partesDaData(quando?.data ?? null),
        quandoMinuto: quando?.hora ? quadroHoraEmMinutos(quando.hora) : null,
        linhaZonaId,
      });
      if (posicao) {
        await this.quadroRepositorio.alterarPosicaoLugar({ id: dto.id, ...posicao });
      }
    });
    const lugar = await this.recuperarLugarPersistido(dto.id);
    this.quadroPropagacaoService.emitirLugar(lugar, acaoDe(usuarioAtivo, QuadroAcaoEnum.DATOU));
    return { lugar: this.responderLugar(contexto, lugar) };
  }

  /** A faixa é uma zona de linha do tempo do mesmo quadro do lugar. */
  private async validarLinhaDoLugar(
    linhaZonaId: number | null | undefined,
    lugar: QuadroLugarInternoRecuperadoDto,
  ): Promise<number | null> {
    if (linhaZonaId === null || linhaZonaId === undefined) {
      return null;
    }
    this.validarId(linhaZonaId);
    const zona = await this.quadroRepositorio.recuperarZona(linhaZonaId);
    if (
      !zona ||
      zona.campanhaId !== lugar.campanhaId ||
      zona.quadro !== lugar.quadro ||
      zona.tipo !== TipoQuadroZonaEnum.LINHA_DO_TEMPO
    ) {
      throw new BusinessException('Essa linha do tempo não é deste quadro');
    }
    return zona.id;
  }

  async alterarCategoriaLugar(
    dto: QuadroLugarCategoriaAlterarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<QuadroLugarCategoriaAlteradaDto> {
    const { lugar: atual, contexto } = await this.recuperarLugarParaEdicao(dto.id, usuarioAtivo);
    const categoriaId = await this.validarCategoriaDoQuadro(
      dto.categoriaId,
      contexto,
      atual.quadro,
    );
    await this.quadroRepositorio.alterarCategoriaLugar({ id: dto.id, categoriaId });
    const lugar = await this.recuperarLugarPersistido(dto.id);
    this.quadroPropagacaoService.emitirLugar(lugar, acaoDe(usuarioAtivo, QuadroAcaoEnum.ALTEROU));
    return { lugar: this.responderLugar(contexto, lugar) };
  }

  /** "Tirar do quadro": apaga o lugar e os fios dele, nunca o item. */
  async removerLugar(dto: QuadroLugarRemoverDto, usuarioAtivo: JwtPayload): Promise<void> {
    const { lugar } = await this.recuperarLugarParaEdicao(dto.id, usuarioAtivo);
    const removidos = await this.quadroPropagacaoService.recolher([lugar]);
    await this.transacaoService.executar(async () => {
      await this.quadroRepositorio.excluirFiosDoLugar(lugar.id);
      await this.quadroRepositorio.removerLugar(lugar.id);
    });
    this.quadroPropagacaoService.emitirRemovidos(removidos, new Set(), acaoDe(usuarioAtivo, QuadroAcaoEnum.TIROU));
    // A nota que saiu do quadro de origem passa a ser uma nota solta.
    if (lugar.nota && lugar.nota.quadroOrigem === lugar.quadro) {
      const nota = await this.quadroRepositorio.recuperarNota(lugar.nota.id);
      if (nota) {
        this.quadroPropagacaoService.emitirNota(nota, lugar.quadro);
      }
    }
    // O mesmo vale para a página tirada do quadro onde mora.
    if (lugar.pagina) {
      const pagina = await this.quadroRepositorio.recuperarPagina({ id: lugar.pagina.id });
      if (pagina && pagina.quadroOrigem === lugar.quadro) {
        this.quadroPropagacaoService.emitirPagina(pagina);
      }
    }
  }

  // ── Fios ───────────────────────────────────────────────────────────────────

  async criarFio(
    dto: QuadroFioCriarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<QuadroFioCriadoDto> {
    const contexto = await this.resolverContexto(dto.campanhaId, usuarioAtivo);
    const origem = await this.recuperarPonta(dto.lugarOrigemId, contexto);
    const destino = await this.recuperarPonta(dto.lugarDestinoId, contexto);
    if (origem.id === destino.id) {
      throw new BusinessException('Um fio liga dois itens diferentes');
    }
    if (origem.quadro !== destino.quadro) {
      throw new BusinessException('Um fio liga itens do mesmo quadro');
    }
    this.exigirEscritaNoQuadro(contexto, origem.quadro);
    const rotulo = this.validarRotulo(dto.rotulo);
    const ancoraOrigem = this.validarAncoraOrigem(dto.ancoraOrigem, origem);
    await this.validarLimite('quadro_fio', contexto.campanhaId, origem.quadro);

    const fioId = await this.quadroRepositorio.criarFio({
      campanhaId: contexto.campanhaId,
      quadro: origem.quadro,
      lugarOrigemId: origem.id,
      lugarDestinoId: destino.id,
      rotulo,
      duvida: dto.duvida === true,
      ancoraOrigem,
    });
    const fio = await this.recuperarFioPersistido(fioId);
    this.quadroPropagacaoService.emitirFio(fio, acaoDe(usuarioAtivo, QuadroAcaoEnum.LIGOU));
    return { fio: projetarFio(fio) };
  }

  /** De onde o fio sai: trecho numa página, ponto numa foto, sempre só com os campos do contrato. */
  private validarAncoraOrigem(
    ancora: QuadroAncoraTrechoDto | QuadroAncoraPontoDto | null | undefined,
    origem: QuadroLugarInternoRecuperadoDto,
  ): QuadroAncoraTrechoDto | QuadroAncoraPontoDto | null {
    if (ancora === null || ancora === undefined) return null;
    if (ancora.tipo === QuadroAncoraTipoEnum.PONTO) {
      if (origem.documento?.tipo !== TipoDocumentoEnum.IMAGEM) {
        throw new BusinessException('Só o fio que sai de uma foto parte de um ponto');
      }
      return this.validarPonto(ancora);
    }
    if (origem.tipoItem !== TipoQuadroItemEnum.PAGINA) {
      throw new BusinessException('Só o fio que sai de uma página parte de um trecho');
    }
    if (ancora.tipo !== QuadroAncoraTipoEnum.TRECHO || !validarQuadroAncora(ancora)) {
      throw new BusinessException('Trecho inválido');
    }
    // Também barra a aba antiga, que citaria um texto já apagado.
    if (!citacaoPresenteNoMarkdown(ancora.citacao, origem.pagina?.conteudoMarkdown ?? '')) {
      throw new BusinessException('Esse trecho não está mais na página');
    }
    return {
      tipo: QuadroAncoraTipoEnum.TRECHO,
      citacao: normalizarTrecho(ancora.citacao),
      indiceBloco: ancora.indiceBloco,
    };
  }

  private validarPonto(ancora: QuadroAncoraPontoDto): QuadroAncoraPontoDto {
    if (!validarQuadroAncora(ancora)) {
      throw new BusinessException('Ponto inválido');
    }
    return {
      tipo: QuadroAncoraTipoEnum.PONTO,
      x: ancora.x,
      y: ancora.y,
      rotulo: ancora.rotulo?.trim() || null,
    };
  }

  async alterarFio(
    dto: QuadroFioAlterarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<QuadroFioAlteradoDto> {
    const atual = await this.recuperarFioParaEdicao(dto.id, usuarioAtivo);
    const rotulo = this.validarRotulo(dto.rotulo);
    const ponto = dto.ancoraOrigem ? this.validarPontoNovo(dto.ancoraOrigem, atual) : null;
    await this.quadroRepositorio.alterarFio({
      id: dto.id,
      rotulo,
      duvida: dto.duvida === true,
      ancoraOrigem: ponto,
    });
    const fio = await this.recuperarFioPersistido(dto.id);
    this.quadroPropagacaoService.emitirFio(fio, acaoDe(usuarioAtivo, QuadroAcaoEnum.ALTEROU));
    return { fio: projetarFio(fio) };
  }

  /** Remarcar e renomear o ponto: só num fio que já sai de um, para não trocar o tipo da âncora. */
  private validarPontoNovo(
    ancora: QuadroAncoraPontoDto,
    fio: QuadroFioInternoRecuperadoDto,
  ): QuadroAncoraPontoDto {
    if (
      fio.ancoraOrigem?.tipo !== QuadroAncoraTipoEnum.PONTO ||
      ancora.tipo !== QuadroAncoraTipoEnum.PONTO
    ) {
      throw new BusinessException('Esse fio não sai de um ponto');
    }
    return this.validarPonto(ancora);
  }

  async excluirFio(dto: QuadroFioExcluirDto, usuarioAtivo: JwtPayload): Promise<void> {
    const fio = await this.recuperarFioParaEdicao(dto.id, usuarioAtivo);
    await this.quadroRepositorio.excluirFio(fio.id);
    this.quadroPropagacaoService.emitirRemovidos({ lugares: [], fios: [fio] }, new Set(), acaoDe(usuarioAtivo, QuadroAcaoEnum.CORTOU));
  }

  // ── Zonas ──────────────────────────────────────────────────────────────────

  async criarZona(
    dto: QuadroZonaCriarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<QuadroZonaCriadaDto> {
    const contexto = await this.resolverContexto(dto.campanhaId, usuarioAtivo);
    this.exigirEscrita(contexto);
    const quadro = contexto.quadroProprio;
    if (!(Object.values(TipoQuadroZonaEnum) as string[]).includes(dto.tipo)) {
      throw new BusinessException('Tipo de zona inválido');
    }
    const nome = this.validarTexto(dto.nome, QUADRO_ZONA_NOME_MAXIMO, 'nome da zona');
    const posicao = this.validarPosicao(dto.posicaoX, dto.posicaoY);
    const largura = this.validarLarguraZona(dto.largura);
    await this.validarLimite('quadro_zona', contexto.campanhaId, quadro);

    const zonaId = await this.quadroRepositorio.criarZona({
      campanhaId: contexto.campanhaId,
      quadro,
      tipo: dto.tipo,
      nome,
      ...posicao,
      largura,
    });
    const zona = await this.recuperarZonaPersistida(zonaId);
    this.quadroPropagacaoService.emitirZona(zona, acaoDe(usuarioAtivo, QuadroAcaoEnum.CRIOU));
    return { zona: this.projetarZona(zona) };
  }

  async alterarZona(
    dto: QuadroZonaAlterarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<QuadroZonaAlteradaDto> {
    const anterior = await this.recuperarZonaParaEdicao(dto.id, usuarioAtivo);
    const nome = this.validarTexto(dto.nome, QUADRO_ZONA_NOME_MAXIMO, 'nome da zona');
    const posicao = this.validarPosicao(dto.posicaoX, dto.posicaoY);
    const largura = this.validarLarguraZona(dto.largura);
    await this.quadroRepositorio.alterarZona({ id: dto.id, nome, ...posicao, largura });
    const zona = await this.recuperarZonaPersistida(dto.id);
    const moveu = anterior.posicaoX !== zona.posicaoX || anterior.posicaoY !== zona.posicaoY;
    this.quadroPropagacaoService.emitirZona(zona, {
      usuarioId: usuarioAtivo.sub,
      tipo: moveu ? QuadroAcaoEnum.MOVEU : QuadroAcaoEnum.ALTEROU,
    });
    return { zona: this.projetarZona(zona) };
  }

  async excluirZona(dto: QuadroZonaExcluirDto, usuarioAtivo: JwtPayload): Promise<void> {
    const zona = await this.recuperarZonaParaEdicao(dto.id, usuarioAtivo);
    await this.transacaoService.executar(() => this.quadroRepositorio.excluirZona(zona.id));
    this.quadroPropagacaoService.emitirRemocao(
      zona.campanhaId,
      zona.quadro,
      { zonaIds: [zona.id] },
      undefined,
      acaoDe(usuarioAtivo, QuadroAcaoEnum.TIROU),
    );
  }

  // ── Categorias ─────────────────────────────────────────────────────────────

  async criarCategoria(
    dto: QuadroCategoriaCriarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<QuadroCategoriaCriadaDto> {
    const contexto = await this.resolverContexto(dto.campanhaId, usuarioAtivo);
    this.exigirEscrita(contexto);
    const quadro = contexto.quadroProprio;
    const nome = this.validarTexto(dto.nome, QUADRO_CATEGORIA_NOME_MAXIMO, 'nome da categoria');
    this.validarCor(dto.cor);
    await this.validarLimite('quadro_categoria', contexto.campanhaId, quadro);

    const categoriaId = await this.quadroRepositorio.criarCategoria({
      campanhaId: contexto.campanhaId,
      quadro,
      nome,
      cor: dto.cor,
    });
    const categoria = await this.recuperarCategoriaPersistida(categoriaId);
    this.quadroPropagacaoService.emitirCategoria(categoria);
    return { categoria: this.projetarCategoria(categoria) };
  }

  async alterarCategoria(
    dto: QuadroCategoriaAlterarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<QuadroCategoriaAlteradaDto> {
    await this.recuperarCategoriaParaEdicao(dto.id, usuarioAtivo);
    const nome = this.validarTexto(dto.nome, QUADRO_CATEGORIA_NOME_MAXIMO, 'nome da categoria');
    this.validarCor(dto.cor);
    await this.quadroRepositorio.alterarCategoria({ id: dto.id, nome, cor: dto.cor });
    const categoria = await this.recuperarCategoriaPersistida(dto.id);
    this.quadroPropagacaoService.emitirCategoria(categoria);
    return { categoria: this.projetarCategoria(categoria) };
  }

  /** Os lugares da categoria excluída ficam sem categoria. */
  async excluirCategoria(
    dto: QuadroCategoriaExcluirDto,
    usuarioAtivo: JwtPayload,
  ): Promise<void> {
    const categoria = await this.recuperarCategoriaParaEdicao(dto.id, usuarioAtivo);
    await this.transacaoService.executar(() =>
      this.quadroRepositorio.excluirCategoria(categoria.id),
    );
    this.quadroPropagacaoService.emitirRemocao(categoria.campanhaId, categoria.quadro, {
      categoriaIds: [categoria.id],
    });
  }

  // ── Contexto e recuperação ─────────────────────────────────────────────────

  private async resolverContexto(
    campanhaId: number,
    usuarioAtivo: JwtPayload,
  ): Promise<ContextoQuadro> {
    const membro = await this.campanhaRepositorio.recuperarMembro({
      campanhaId,
      usuarioId: usuarioAtivo.sub,
    });
    if (!membro) {
      throw new UnauthorizedAccessException();
    }
    return {
      campanhaId,
      usuarioId: usuarioAtivo.sub,
      papel: membro.papel,
      quadroProprio:
        membro.papel === TipoCampanhaMembroPapelEnum.MESTRE
          ? TipoQuadroEnum.MESTRE
          : TipoQuadroEnum.JOGADOR,
      escreve: membro.papel !== TipoCampanhaMembroPapelEnum.ESPECTADOR,
    };
  }

  private async montarQuadro(
    contexto: ContextoQuadro,
    quadro: TipoQuadroEnum,
  ): Promise<QuadroDto> {
    const consulta = { campanhaId: contexto.campanhaId, quadro };
    const [lugares, fios, zonas, categorias, notasSoltas, paginasSoltas] = await Promise.all([
      this.quadroRepositorio.listarLugares(consulta),
      this.quadroRepositorio.listarFios(consulta),
      this.quadroRepositorio.listarZonas(consulta),
      this.quadroRepositorio.listarCategorias(consulta),
      this.quadroRepositorio.listarNotasSoltas(consulta),
      this.quadroRepositorio.listarPaginasSoltas(consulta),
    ]);
    const lugaresVisiveis = lugares.filter((lugar) => podeVerLugar(contexto, lugar));
    const idsVisiveis = new Set(lugaresVisiveis.map((lugar) => lugar.id));

    const mestreLendoJogadores =
      contexto.papel === TipoCampanhaMembroPapelEnum.MESTRE && quadro === TipoQuadroEnum.JOGADOR;
    const lugaresDoMestre = mestreLendoJogadores
      ? await this.quadroRepositorio.listarLugares({
          campanhaId: contexto.campanhaId,
          quadro: TipoQuadroEnum.MESTRE,
        })
      : [];

    return {
      campanhaId: contexto.campanhaId,
      tipo: quadro,
      editavel: contexto.escreve && quadro === contexto.quadroProprio,
      lugares: lugaresVisiveis.map(projetarLugar),
      fios: fios
        .filter((fio) => idsVisiveis.has(fio.lugarOrigemId) && idsVisiveis.has(fio.lugarDestinoId))
        .map(projetarFio),
      zonas: zonas.map((zona) => this.projetarZona(zona)),
      categorias: categorias.map((categoria) => this.projetarCategoria(categoria)),
      notasSoltas: notasSoltas.filter((nota) => podeVerNota(contexto, nota)).map(projetarNota),
      paginasSoltas: paginasSoltas
        .filter((pagina) => podeVerPagina(contexto, pagina))
        .map(projetarPagina),
      itensNoQuadroMestre: lugaresDoMestre.map((lugar) => ({
        tipoItem: lugar.tipoItem,
        itemId: lugar.itemId,
      })),
    };
  }

  /** O lugar, se quem pede o pode ver; senão a mesma 404 de um id inexistente. */
  private async recuperarLugarVisivel(
    id: number,
    usuarioAtivo: JwtPayload,
  ): Promise<{ lugar: QuadroLugarInternoRecuperadoDto; contexto: ContextoQuadro }> {
    const lugar = await this.quadroRepositorio.recuperarLugar(id);
    if (!lugar) {
      throw new ResourceNotFoundException('Item do quadro');
    }
    const contexto = await this.resolverContexto(lugar.campanhaId, usuarioAtivo);
    if (!podeVerLugar(contexto, lugar)) {
      throw new ResourceNotFoundException('Item do quadro');
    }
    return { lugar, contexto };
  }

  private async recuperarLugarParaEdicao(
    id: number,
    usuarioAtivo: JwtPayload,
  ): Promise<{ lugar: QuadroLugarInternoRecuperadoDto; contexto: ContextoQuadro }> {
    const encontrado = await this.recuperarLugarVisivel(id, usuarioAtivo);
    this.exigirEscritaNoQuadro(encontrado.contexto, encontrado.lugar.quadro);
    return encontrado;
  }

  private async recuperarPonta(
    lugarId: number,
    contexto: ContextoQuadro,
  ): Promise<QuadroLugarInternoRecuperadoDto> {
    const lugar = await this.quadroRepositorio.recuperarLugar(lugarId);
    if (!lugar || lugar.campanhaId !== contexto.campanhaId || !podeVerLugar(contexto, lugar)) {
      throw new ResourceNotFoundException('Item do quadro');
    }
    return lugar;
  }

  private async recuperarFioParaEdicao(
    id: number,
    usuarioAtivo: JwtPayload,
  ): Promise<QuadroFioInternoRecuperadoDto> {
    const fio = await this.quadroRepositorio.recuperarFio(id);
    if (!fio) {
      throw new ResourceNotFoundException('Fio do quadro');
    }
    const contexto = await this.resolverContexto(fio.campanhaId, usuarioAtivo);
    await this.recuperarPonta(fio.lugarOrigemId, contexto);
    await this.recuperarPonta(fio.lugarDestinoId, contexto);
    this.exigirEscritaNoQuadro(contexto, fio.quadro);
    return fio;
  }

  /** Nota visível a quem pede e que ele pode alterar. */
  private async recuperarNotaParaEdicao(
    id: number,
    usuarioAtivo: JwtPayload,
  ): Promise<{ nota: QuadroNotaInternoRecuperadaDto; contexto: ContextoQuadro }> {
    const nota = await this.quadroRepositorio.recuperarNota(id);
    if (!nota) {
      throw new ResourceNotFoundException('Nota');
    }
    const contexto = await this.resolverContexto(nota.campanhaId, usuarioAtivo);
    if (!podeVerNota(contexto, nota)) {
      throw new ResourceNotFoundException('Nota');
    }
    // O cargo de origem decide: o mestre não altera nota dos jogadores, mesmo levada ao quadro dele.
    this.exigirEscritaNoQuadro(contexto, nota.quadroOrigem);
    return { nota, contexto };
  }

  private async recuperarZonaParaEdicao(
    id: number,
    usuarioAtivo: JwtPayload,
  ): Promise<QuadroZonaInternoRecuperadaDto> {
    const zona = await this.quadroRepositorio.recuperarZona(id);
    if (!zona) {
      throw new ResourceNotFoundException('Zona');
    }
    await this.validarRecursoDoQuadro(zona, usuarioAtivo, 'Zona');
    return zona;
  }

  private async recuperarCategoriaParaEdicao(
    id: number,
    usuarioAtivo: JwtPayload,
  ): Promise<QuadroCategoriaInternoRecuperadaDto> {
    const categoria = await this.quadroRepositorio.recuperarCategoria(id);
    if (!categoria) {
      throw new ResourceNotFoundException('Categoria');
    }
    await this.validarRecursoDoQuadro(categoria, usuarioAtivo, 'Categoria');
    return categoria;
  }

  private async validarRecursoDoQuadro(
    recurso: { readonly campanhaId: number; readonly quadro: TipoQuadroEnum },
    usuarioAtivo: JwtPayload,
    nome: string,
  ): Promise<void> {
    const contexto = await this.resolverContexto(recurso.campanhaId, usuarioAtivo);
    if (
      recurso.quadro === TipoQuadroEnum.MESTRE &&
      contexto.papel !== TipoCampanhaMembroPapelEnum.MESTRE
    ) {
      throw new ResourceNotFoundException(nome);
    }
    this.exigirEscritaNoQuadro(contexto, recurso.quadro);
  }

  private async recuperarLugarPersistido(id: number): Promise<QuadroLugarInternoRecuperadoDto> {
    return (await this.quadroRepositorio.recuperarLugar(id)) as QuadroLugarInternoRecuperadoDto;
  }

  /**
   * O lugar como resposta: entre a checagem e a releitura o item pode ter virado "Só eu vejo" ou o
   * documento ter sido ocultado, e a resposta não pode levar o que o usuário deixou de ver.
   */
  private responderLugar(
    contexto: ContextoQuadro,
    lugar: QuadroLugarInternoRecuperadoDto,
  ): QuadroLugarDto {
    if (!podeVerLugar(contexto, lugar)) {
      throw new ResourceNotFoundException('Item do quadro');
    }
    return projetarLugar(lugar);
  }

  private async recuperarFioPersistido(id: number): Promise<QuadroFioInternoRecuperadoDto> {
    return (await this.quadroRepositorio.recuperarFio(id)) as QuadroFioInternoRecuperadoDto;
  }

  private async recuperarZonaPersistida(id: number): Promise<QuadroZonaInternoRecuperadaDto> {
    return (await this.quadroRepositorio.recuperarZona(id)) as QuadroZonaInternoRecuperadaDto;
  }

  private async recuperarCategoriaPersistida(
    id: number,
  ): Promise<QuadroCategoriaInternoRecuperadaDto> {
    return (await this.quadroRepositorio.recuperarCategoria(
      id,
    )) as QuadroCategoriaInternoRecuperadaDto;
  }

  /**
   * Depois de alterar uma nota: quem deixou de vê-la recebe só os ids; quem passou a ver recebe os
   * lugares e os fios; e o conteúdo vai a cada quadro em que ela aparece.
   */
  private async propagarNota(
    anterior: QuadroNotaInternoRecuperadaDto,
    atual: QuadroNotaInternoRecuperadaDto,
    acao: QuadroAcaoDto,
  ): Promise<void> {
    const lugares = await this.quadroRepositorio.listarLugaresDoItem({
      tipoItem: TipoQuadroItemEnum.NOTA,
      itemId: atual.id,
    });
    const dosJogadores = lugares.filter((lugar) => lugar.quadro === TipoQuadroEnum.JOGADOR);

    if (!anterior.privado && atual.privado) {
      await this.quadroPropagacaoService.avisarItemPrivado(
        atual.campanhaId,
        atual.usuarioAutorId,
        dosJogadores,
        { notaIds: [atual.id] },
      );
    }
    if (anterior.privado && !atual.privado) {
      for (const lugar of dosJogadores) {
        this.quadroPropagacaoService.emitirLugar(lugar);
        await this.quadroPropagacaoService.emitirFiosDoLugar(lugar.id);
      }
    }

    const quadros = new Set([atual.quadroOrigem, ...lugares.map((lugar) => lugar.quadro)]);
    for (const quadro of quadros) {
      this.quadroPropagacaoService.emitirNota(atual, quadro, acao);
    }
  }

  // ── Permissão e validação ──────────────────────────────────────────────────

  private exigirEscrita(contexto: ContextoQuadro): void {
    if (!contexto.escreve) {
      throw new UnauthorizedAccessException();
    }
  }

  private exigirEscritaNoQuadro(contexto: ContextoQuadro, quadro: TipoQuadroEnum): void {
    if (!contexto.escreve || contexto.quadroProprio !== quadro) {
      throw new UnauthorizedAccessException();
    }
  }

  /**
   * O item existe, é desta campanha e quem pede pode prendê-lo no quadro dele. Devolve a largura do
   * papel. Documento e página são validados pelas services donas.
   */
  private async validarItem(
    dto: QuadroLugarCriarDto,
    contexto: ContextoQuadro,
    usuarioAtivo: JwtPayload,
  ): Promise<number> {
    const ehQuadroJogadores = contexto.quadroProprio === TipoQuadroEnum.JOGADOR;
    this.validarId(dto.itemId);

    if (dto.tipoItem === TipoQuadroItemEnum.NOTA) {
      const nota = await this.quadroRepositorio.recuperarNota(dto.itemId);
      if (
        !nota ||
        nota.campanhaId !== contexto.campanhaId ||
        !podeVerNota(contexto, nota) ||
        (ehQuadroJogadores && nota.quadroOrigem !== TipoQuadroEnum.JOGADOR)
      ) {
        throw new ResourceNotFoundException('Nota');
      }
      return QUADRO_LUGAR_LARGURAS.NOTA;
    }

    if (dto.tipoItem === TipoQuadroItemEnum.DOCUMENTO) {
      const documento = await this.documentoService.recuperarDocumento(
        { id: dto.itemId },
        usuarioAtivo,
      );
      if (
        documento.campanhaId !== contexto.campanhaId ||
        (ehQuadroJogadores && !documento.revelado)
      ) {
        throw new ResourceNotFoundException('Documento');
      }
      return documento.tipo === TipoDocumentoEnum.IMAGEM
        ? QUADRO_LUGAR_LARGURAS.FOTO
        : QUADRO_LUGAR_LARGURAS.DOCUMENTO;
    }

    if (dto.tipoItem === TipoQuadroItemEnum.PAGINA) {
      const pagina = await this.paginaCadernoService.recuperarPaginaDoQuadro(
        { id: dto.itemId },
        usuarioAtivo,
      );
      if (
        pagina.campanhaId !== contexto.campanhaId ||
        (ehQuadroJogadores &&
          pagina.tipo === TipoPaginaCadernoEnum.PRIVADA &&
          pagina.usuarioAutorId !== contexto.usuarioId)
      ) {
        throw new ResourceNotFoundException('Página do caderno');
      }
      return QUADRO_LUGAR_LARGURAS.PAGINA;
    }

    throw new BusinessException('Tipo de item inválido');
  }

  private async validarCategoriaDoQuadro(
    categoriaId: number | null | undefined,
    contexto: ContextoQuadro,
    quadro: TipoQuadroEnum,
  ): Promise<number | null> {
    if (categoriaId === null || categoriaId === undefined) {
      return null;
    }
    this.validarId(categoriaId);
    const categoria = await this.quadroRepositorio.recuperarCategoria(categoriaId);
    if (!categoria || categoria.campanhaId !== contexto.campanhaId || categoria.quadro !== quadro) {
      throw new BusinessException('A categoria não é deste quadro');
    }
    return categoria.id;
  }

  private async validarLimite(
    recurso: QuadroRecursoContado,
    campanhaId: number,
    quadro: TipoQuadroEnum,
  ): Promise<void> {
    const limites: Readonly<Record<QuadroRecursoContado, [number, string]>> = {
      quadro_lugar: [QUADRO_LUGARES_MAXIMO, 'itens'],
      quadro_fio: [QUADRO_FIOS_MAXIMO, 'fios'],
      quadro_zona: [QUADRO_ZONAS_MAXIMO, 'zonas'],
      quadro_categoria: [QUADRO_CATEGORIAS_MAXIMO, 'categorias'],
    };
    const [maximo, nome] = limites[recurso];
    if ((await this.quadroRepositorio.contar(recurso, { campanhaId, quadro })) >= maximo) {
      throw new BusinessException(`O quadro chegou ao limite de ${maximo} ${nome}`);
    }
  }

  private validarId(id: unknown): void {
    if (!Number.isInteger(id) || (id as number) < 1) {
      throw new BusinessException('Identificador inválido');
    }
  }

  private validarTexto(valor: unknown, maximo: number, campo: string): string {
    const aparado = typeof valor === 'string' ? valor.trim() : '';
    if (!aparado) {
      throw new BusinessException(`Informe o ${campo}`);
    }
    if (aparado.length > maximo) {
      throw new BusinessException(`O ${campo} tem no máximo ${maximo} caracteres`);
    }
    return aparado;
  }

  private validarConteudo(valor: unknown): string {
    if (typeof valor !== 'string') {
      throw new BusinessException('Texto da nota inválido');
    }
    if (valor.length > QUADRO_NOTA_CONTEUDO_MAXIMO) {
      throw new BusinessException(
        `O texto da nota tem no máximo ${
          QUADRO_NOTA_CONTEUDO_MAXIMO.toLocaleString('pt-BR')
        } caracteres`,
      );
    }
    return valor;
  }

  private validarPrivado(valor: unknown, quadro: TipoQuadroEnum): boolean {
    if (typeof valor !== 'boolean') {
      throw new BusinessException('Informe se a nota é "Só eu vejo"');
    }
    if (valor && quadro === TipoQuadroEnum.MESTRE) {
      throw new BusinessException('A nota do mestre já é só dele');
    }
    return valor;
  }

  private validarPosicao(
    posicaoX: unknown,
    posicaoY: unknown,
  ): { posicaoX: number; posicaoY: number } {
    const validar = (valor: unknown): number => {
      if (typeof valor !== 'number' || !Number.isFinite(valor)) {
        throw new BusinessException('Posição inválida');
      }
      if (Math.abs(valor) > QUADRO_POSICAO_LIMITE) {
        throw new BusinessException('Posição fora do quadro');
      }
      return Math.round(valor);
    };
    return { posicaoX: validar(posicaoX), posicaoY: validar(posicaoY) };
  }

  private validarRotacao(valor: unknown): number {
    if (valor === undefined || valor === null) {
      return 0;
    }
    if (
      typeof valor !== 'number' ||
      !Number.isFinite(valor) ||
      Math.abs(valor) > QUADRO_ROTACAO_MAXIMA
    ) {
      throw new BusinessException('Rotação inválida');
    }
    return valor;
  }

  /** Rótulo aparado; vazio vira `null`. */
  private validarRotulo(valor: unknown): string | null {
    if (valor === undefined || valor === null) {
      return null;
    }
    if (typeof valor !== 'string') {
      throw new BusinessException('Rótulo do fio inválido');
    }
    const aparado = valor.trim();
    if (aparado.length > QUADRO_FIO_ROTULO_MAXIMO) {
      throw new BusinessException(
        `O rótulo do fio tem no máximo ${QUADRO_FIO_ROTULO_MAXIMO} caracteres`,
      );
    }
    return aparado || null;
  }

  private validarLarguraZona(valor: unknown): number | null {
    if (valor === undefined || valor === null) {
      return null;
    }
    if (
      !Number.isInteger(valor) ||
      (valor as number) < QUADRO_ZONA_LARGURA_MINIMA ||
      (valor as number) > QUADRO_ZONA_LARGURA_MAXIMA
    ) {
      throw new BusinessException('Largura da zona inválida');
    }
    return valor as number;
  }

  private validarCor(cor: unknown): void {
    if (!(Object.values(TipoQuadroCategoriaCorEnum) as unknown[]).includes(cor)) {
      throw new BusinessException('Cor de categoria inválida');
    }
  }

  private projetarZona(zona: QuadroZonaInternoRecuperadaDto) {
    return {
      id: zona.id,
      tipo: zona.tipo,
      nome: zona.nome,
      posicaoX: zona.posicaoX,
      posicaoY: zona.posicaoY,
      largura: zona.largura,
    };
  }

  private projetarCategoria(categoria: QuadroCategoriaInternoRecuperadaDto) {
    return {
      id: categoria.id,
      nome: categoria.nome,
      cor: categoria.cor,
      ordem: categoria.ordem,
    };
  }
}
