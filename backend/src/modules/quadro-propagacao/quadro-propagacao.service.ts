import { citacaoPresenteNoMarkdown } from '@contratados-rpg/shared/validators';
import { forwardRef, Inject, Injectable } from '@nestjs/common';
import type {
  QuadroAcaoDto,
  QuadroAudienciaInternoDto,
  QuadroCategoriaInternoRecuperadaDto,
  QuadroFioInternoRecuperadoDto,
  QuadroItemInternoListarDto,
  QuadroLugarInternoRecuperadoDto,
  QuadroNotaInternoRecuperadaDto,
  QuadroPaginaInternoRecuperadaDto,
  QuadroRemocaoEventoDto,
  QuadroZonaInternoRecuperadaDto,
} from '@contratados-rpg/shared/dtos/quadro';
import {
  QuadroAncoraTipoEnum,
  TipoQuadroEnum,
  TipoQuadroItemEnum,
  TipoQuadroZonaEnum,
} from '@contratados-rpg/shared/enums';
import { QUADRO_LUGAR_LARGURAS } from '@contratados-rpg/shared/validators';
import { CampanhaGateway } from '../../core/gateway/campanha.gateway';
import { TransacaoService } from '../../database/transacao.service';
import {
  audienciaDaNota,
  audienciaDaPagina,
  audienciaDoFio,
  audienciaDoLugar,
  projetarFio,
  projetarLugar,
  projetarNota,
  projetarPagina,
} from './quadro-visibilidade';
import {
  escolherCasaDaGrade,
  posicionarZonaDoCaderno,
  QUADRO_ZONA_DO_CADERNO,
} from './quadro-pagina-grade';
import { QuadroRepository } from './quadro.repository';

/** O que saiu de um quadro, antes de ser agrupado por quem recebe. */
interface Removidos {
  readonly lugares: readonly QuadroLugarInternoRecuperadoDto[];
  readonly fios: readonly QuadroFioInternoRecuperadoDto[];
}

type IdsRemovidos = Partial<
  Pick<
    QuadroRemocaoEventoDto,
    'lugarIds' | 'fioIds' | 'zonaIds' | 'categoriaIds' | 'notaIds' | 'paginaIds'
  >
>;

/**
 * Eventos do quadro e os ganchos de quem muda um item fora dele. Fica separado da `QuadroService`
 * para a `DocumentoService` e a `PaginaCadernoService` o chamarem sem dependência circular: este
 * serviço não conhece nenhuma das duas.
 *
 * Todo evento sai **depois** da gravação, para a audiência que a privacidade permite. A `acao`, quando
 * vem, diz quem fez o quê (linha "No quadro"); o que muda por privacidade ou por fora sai sem ela. A remoção de um
 * item é em duas fases (`prepararRemocaoItem`): lê antes, enquanto a privacidade do item ainda se
 * sabe, e apaga e emite depois que o dono do item o excluiu.
 */
@Injectable()
export class QuadroPropagacaoService {
  constructor(
    private readonly quadroRepositorio: QuadroRepository,
    private readonly transacaoService: TransacaoService,
    @Inject(forwardRef(() => CampanhaGateway))
    private readonly campanhaGateway: CampanhaGateway,
  ) {}

  // ── Ganchos ────────────────────────────────────────────────────────────────

  /** Documento ocultado: os lugares dele somem do quadro dos jogadores, só com ids. */
  async ocultarDocumento(documentoId: number): Promise<void> {
    const removidos = await this.recolher(await this.listarLugaresDosJogadores(documentoId));
    // Estes acabaram de ser ocultados: quem os via precisa saber que saíram.
    this.emitirRemovidos(removidos, new Set(removidos.lugares.map((lugar) => lugar.id)));
  }

  /** Documento revelado de novo: os lugares voltam, na mesma posição, com os fios visíveis. */
  async revelarDocumento(documentoId: number): Promise<void> {
    const lugares = await this.listarLugaresDosJogadores(documentoId);
    for (const lugar of lugares) {
      this.emitirLugar(lugar);
      await this.emitirFiosDoLugar(lugar.id);
    }
  }

  /**
   * Chame **antes** de excluir o item e execute o retorno **depois**: apaga os lugares e os fios
   * nos dois quadros e avisa quem os via.
   */
  async prepararRemocaoItem(
    dto: QuadroItemInternoListarDto,
  ): Promise<(acao?: QuadroAcaoDto) => Promise<void>> {
    const removidos = await this.recolher(await this.quadroRepositorio.listarLugaresDoItem(dto));
    // A página pode estar solta: o quadro onde mora precisa saber que ela deixou de existir.
    const pagina =
      dto.tipoItem === TipoQuadroItemEnum.PAGINA
        ? await this.quadroRepositorio.recuperarPagina({ id: dto.itemId })
        : null;
    return async (acao) => {
      await this.transacaoService.executar(() =>
        this.quadroRepositorio.excluirLugaresDoItem(dto),
      );
      this.emitirRemovidos(removidos, new Set(), acao);
      if (pagina) {
        this.emitirRemocao(
          pagina.campanhaId,
          pagina.quadroOrigem,
          { paginaIds: [pagina.id] },
          audienciaDaPagina(pagina),
        );
      }
    };
  }

  /**
   * Página criada fora do quadro (pelo Caderno): ganha lugar na zona "Do Caderno" do quadro onde
   * mora. O limite de lugares não vale aqui — a página já existe. A zona só nasce por uma página que
   * o quadro inteiro vê: criada por uma "Só eu vejo", denunciaria a existência dela.
   */
  async prenderPaginaNova(paginaId: number, usuarioId: number): Promise<void> {
    const pagina = await this.quadroRepositorio.recuperarPagina({ id: paginaId });
    if (!pagina) return;
    const consulta = { campanhaId: pagina.campanhaId, quadro: pagina.quadroOrigem };
    const podeCriarZona = pagina.quadroOrigem === TipoQuadroEnum.MESTRE || !pagina.privado;

    const { zonaId, lugarId } = await this.transacaoService.executar(async () => {
      await this.quadroRepositorio.travarQuadro(consulta);
      const lugares = await this.quadroRepositorio.listarLugares(consulta);
      const zonas = await this.quadroRepositorio.listarZonas(consulta);
      const existente = zonas.find((zona) => zona.nome === QUADRO_ZONA_DO_CADERNO);
      const posicaoZona = existente ?? posicionarZonaDoCaderno([...lugares, ...zonas]);
      const zonaCriadaId =
        existente || !podeCriarZona
          ? null
          : await this.quadroRepositorio.criarZona({
              ...consulta,
              tipo: TipoQuadroZonaEnum.REGIAO,
              nome: QUADRO_ZONA_DO_CADERNO,
              posicaoX: posicaoZona.posicaoX,
              posicaoY: posicaoZona.posicaoY,
              largura: null,
            });
      return {
        zonaId: zonaCriadaId,
        lugarId: await this.quadroRepositorio.criarLugar({
          ...consulta,
          tipoItem: TipoQuadroItemEnum.PAGINA,
          itemId: pagina.id,
          ...escolherCasaDaGrade(posicaoZona, lugares),
          largura: QUADRO_LUGAR_LARGURAS.PAGINA,
          rotacao: 0,
          categoriaId: null,
          usuarioAutorId: usuarioId,
        }),
      };
    });

    if (zonaId !== null) {
      const zona = await this.quadroRepositorio.recuperarZona(zonaId);
      if (zona) this.emitirZona(zona);
    }
    if (lugarId === null) return;
    const lugar = await this.quadroRepositorio.recuperarLugar(lugarId);
    if (lugar) this.emitirLugar(lugar);
  }

  /** O conteúdo (ou quem a vê) mudou: vai a cada lugar dela, e ao quadro onde mora se está solta. */
  async anunciarPagina(paginaId: number): Promise<void> {
    const pagina = await this.quadroRepositorio.recuperarPagina({ id: paginaId });
    if (!pagina) return;
    const lugares = await this.listarLugaresDaPagina(paginaId);
    for (const lugar of lugares) {
      this.emitirLugar(lugar);
    }
    if (!lugares.some((lugar) => lugar.quadro === pagina.quadroOrigem)) {
      this.emitirPagina(pagina);
    }
  }

  /** A página do esquadrão acabou de virar "Só eu vejo" de `autorId`. */
  async privarPagina(paginaId: number, autorId: number): Promise<void> {
    const pagina = await this.quadroRepositorio.recuperarPagina({ id: paginaId });
    if (!pagina) return;
    const dosJogadores = (await this.listarLugaresDaPagina(paginaId)).filter(
      (lugar) => lugar.quadro === TipoQuadroEnum.JOGADOR,
    );
    await this.avisarItemPrivado(pagina.campanhaId, autorId, dosJogadores, {
      paginaIds: [paginaId],
    });
    await this.anunciarPagina(paginaId);
  }

  /**
   * Antes de uma página privada passar ao esquadrão: a citação que já não está escrita nela sai do
   * fio, para não levar a outros um texto que o autor apagou enquanto só ele via.
   */
  async limparCitacoesAusentes(paginaId: number, conteudoMarkdown: string): Promise<void> {
    for (const lugar of await this.listarLugaresDaPagina(paginaId)) {
      for (const fio of await this.quadroRepositorio.listarFiosDoLugar(lugar.id)) {
        const ancora = fio.ancoraOrigem;
        if (fio.lugarOrigemId !== lugar.id || ancora?.tipo !== QuadroAncoraTipoEnum.TRECHO) continue;
        if (ancora.citacao === '') continue;
        if (citacaoPresenteNoMarkdown(ancora.citacao, conteudoMarkdown)) continue;
        await this.quadroRepositorio.alterarAncoraDoFio({
          id: fio.id,
          ancoraOrigem: { ...ancora, citacao: '' },
        });
      }
    }
  }

  /** A página privada passou ao esquadrão: volta a quem não a via, com os fios. */
  async compartilharPagina(paginaId: number): Promise<void> {
    await this.anunciarPagina(paginaId);
    // No quadro do mestre também: a citação apagada precisa sumir de lá sem recarregar.
    for (const lugar of await this.listarLugaresDaPagina(paginaId)) {
      await this.emitirFiosDoLugar(lugar.id);
    }
  }

  /**
   * Um item acabou de virar "Só eu vejo": os demais perdem o lugar. Cada fio vai só a quem o via — o
   * que já tocava o item privado de outro jogador era só dele (e do mestre, que continua vendo).
   */
  async avisarItemPrivado(
    campanhaId: number,
    autorId: number,
    lugares: readonly QuadroLugarInternoRecuperadoDto[],
    ids: Pick<IdsRemovidos, 'notaIds' | 'paginaIds'>,
  ): Promise<void> {
    const { fios } = await this.recolher(lugares);
    const visiveis = fios.filter((fio) => !fio.origemOculta && !fio.destinoOculta);
    const outroAutor = (fio: QuadroFioInternoRecuperadoDto): number | null =>
      [fio.origemPrivadoAutorId, fio.destinoPrivadoAutorId].find(
        (autor) => autor !== null && autor !== autorId,
      ) ?? null;

    this.emitirRemocao(
      campanhaId,
      TipoQuadroEnum.JOGADOR,
      {
        lugarIds: lugares.map((lugar) => lugar.id),
        fioIds: visiveis.filter((fio) => outroAutor(fio) === null).map((fio) => fio.id),
        ...ids,
      },
      { alvo: 'JOGADORES_EXCETO_AUTOR', usuarioAutorId: autorId },
    );
    for (const fio of visiveis) {
      const usuarioId = outroAutor(fio);
      if (usuarioId === null) continue;
      this.emitirRemocao(
        campanhaId,
        TipoQuadroEnum.JOGADOR,
        { fioIds: [fio.id] },
        { alvo: 'USUARIO', usuarioId },
      );
    }
  }

  // ── Emissões ───────────────────────────────────────────────────────────────

  emitirLugar(lugar: QuadroLugarInternoRecuperadoDto, acao?: QuadroAcaoDto): void {
    // Documento oculto não é anunciado no quadro dos jogadores.
    if (lugar.quadro === TipoQuadroEnum.JOGADOR && lugar.documento?.revelado === false) {
      return;
    }
    this.campanhaGateway.emitirQuadro(
      'quadro:lugar-alterado',
      { campanhaId: lugar.campanhaId, quadro: lugar.quadro, lugar: projetarLugar(lugar), acao },
      audienciaDoLugar(lugar),
    );
  }

  emitirFio(fio: QuadroFioInternoRecuperadoDto, acao?: QuadroAcaoDto): void {
    this.campanhaGateway.emitirQuadro(
      'quadro:fio-alterado',
      { campanhaId: fio.campanhaId, quadro: fio.quadro, fio: projetarFio(fio), acao },
      audienciaDoFio(fio),
    );
  }

  /** Os fios de um lugar cujas duas pontas aparecem (nenhuma num documento oculto). */
  async emitirFiosDoLugar(lugarId: number): Promise<void> {
    for (const fio of await this.quadroRepositorio.listarFiosDoLugar(lugarId)) {
      if (fio.origemOculta || fio.destinoOculta) continue;
      this.emitirFio(fio);
    }
  }

  emitirNota(
    nota: QuadroNotaInternoRecuperadaDto,
    quadro: TipoQuadroEnum,
    acao?: QuadroAcaoDto,
  ): void {
    this.campanhaGateway.emitirQuadro(
      'quadro:item-alterado',
      { campanhaId: nota.campanhaId, quadro, nota: projetarNota(nota), pagina: null, acao },
      audienciaDaNota(nota, quadro),
    );
  }

  /** Página no quadro onde mora. */
  emitirPagina(pagina: QuadroPaginaInternoRecuperadaDto): void {
    this.campanhaGateway.emitirQuadro(
      'quadro:item-alterado',
      {
        campanhaId: pagina.campanhaId,
        quadro: pagina.quadroOrigem,
        nota: null,
        pagina: projetarPagina(pagina),
      },
      audienciaDaPagina(pagina),
    );
  }

  emitirZona(zona: QuadroZonaInternoRecuperadaDto, acao?: QuadroAcaoDto): void {
    const { campanhaId, quadro, ...resto } = zona;
    this.campanhaGateway.emitirQuadro(
      'quadro:zona-alterada',
      { campanhaId, quadro, zona: resto, acao },
      this.audienciaDoQuadro(quadro),
    );
  }

  emitirCategoria(categoria: QuadroCategoriaInternoRecuperadaDto): void {
    const { campanhaId, quadro, ...resto } = categoria;
    this.campanhaGateway.emitirQuadro(
      'quadro:categoria-alterada',
      { campanhaId, quadro, categoria: resto },
      this.audienciaDoQuadro(quadro),
    );
  }

  /** `quadro:removido` — só ids. Sem `audiencia`, é a do quadro inteiro. */
  emitirRemocao(
    campanhaId: number,
    quadro: TipoQuadroEnum,
    ids: IdsRemovidos,
    audiencia: QuadroAudienciaInternoDto = this.audienciaDoQuadro(quadro),
    acao?: QuadroAcaoDto,
  ): void {
    this.campanhaGateway.emitirQuadro(
      'quadro:removido',
      {
        campanhaId,
        quadro,
        lugarIds: ids.lugarIds ?? [],
        fioIds: ids.fioIds ?? [],
        zonaIds: ids.zonaIds ?? [],
        categoriaIds: ids.categoriaIds ?? [],
        notaIds: ids.notaIds ?? [],
        paginaIds: ids.paginaIds ?? [],
        acao,
      },
      audiencia,
    );
  }

  /** Lugares e fios que vão sair, lidos enquanto a privacidade deles ainda se sabe. */
  async recolher(lugares: readonly QuadroLugarInternoRecuperadoDto[]): Promise<Removidos> {
    const fios = new Map<number, QuadroFioInternoRecuperadoDto>();
    for (const lugar of lugares) {
      for (const fio of await this.quadroRepositorio.listarFiosDoLugar(lugar.id)) {
        fios.set(fio.id, fio);
      }
    }
    return { lugares, fios: [...fios.values()] };
  }

  /**
   * Um `quadro:removido` por campanha, quadro e audiência — ninguém recebe id que não via. O que já
   * estava escondido por documento oculto não é anunciado, salvo os `recemOcultados`.
   */
  emitirRemovidos(
    removidos: Removidos,
    recemOcultados: ReadonlySet<number> = new Set(),
    acao?: QuadroAcaoDto,
  ): void {
    const escondido = (lugarId: number, oculto: boolean): boolean =>
      oculto && !recemOcultados.has(lugarId);
    const grupos = new Map<
      string,
      {
        campanhaId: number;
        quadro: TipoQuadroEnum;
        audiencia: QuadroAudienciaInternoDto;
        lugarIds: number[];
        fioIds: number[];
      }
    >();
    const grupo = (
      campanhaId: number,
      quadro: TipoQuadroEnum,
      audiencia: QuadroAudienciaInternoDto,
    ) => {
      const chave = JSON.stringify([campanhaId, quadro, audiencia]);
      let encontrado = grupos.get(chave);
      if (!encontrado) {
        encontrado = { campanhaId, quadro, audiencia, lugarIds: [], fioIds: [] };
        grupos.set(chave, encontrado);
      }
      return encontrado;
    };

    for (const lugar of removidos.lugares) {
      const oculto =
        lugar.quadro === TipoQuadroEnum.JOGADOR && lugar.documento?.revelado === false;
      if (escondido(lugar.id, oculto)) continue;
      grupo(lugar.campanhaId, lugar.quadro, audienciaDoLugar(lugar)).lugarIds.push(lugar.id);
    }
    for (const fio of removidos.fios) {
      if (
        escondido(fio.lugarOrigemId, fio.origemOculta) ||
        escondido(fio.lugarDestinoId, fio.destinoOculta)
      ) {
        continue;
      }
      grupo(fio.campanhaId, fio.quadro, audienciaDoFio(fio)).fioIds.push(fio.id);
    }
    for (const { campanhaId, quadro, audiencia, lugarIds, fioIds } of grupos.values()) {
      this.emitirRemocao(campanhaId, quadro, { lugarIds, fioIds }, audiencia, acao);
    }
  }

  private audienciaDoQuadro(quadro: TipoQuadroEnum): QuadroAudienciaInternoDto {
    return quadro === TipoQuadroEnum.MESTRE ? { alvo: 'MESTRE' } : { alvo: 'JOGADORES' };
  }

  private listarLugaresDaPagina(paginaId: number): Promise<QuadroLugarInternoRecuperadoDto[]> {
    return this.quadroRepositorio.listarLugaresDoItem({
      tipoItem: TipoQuadroItemEnum.PAGINA,
      itemId: paginaId,
    });
  }

  private async listarLugaresDosJogadores(
    documentoId: number,
  ): Promise<QuadroLugarInternoRecuperadoDto[]> {
    const lugares = await this.quadroRepositorio.listarLugaresDoItem({
      tipoItem: TipoQuadroItemEnum.DOCUMENTO,
      itemId: documentoId,
    });
    return lugares.filter((lugar) => lugar.quadro === TipoQuadroEnum.JOGADOR);
  }
}
