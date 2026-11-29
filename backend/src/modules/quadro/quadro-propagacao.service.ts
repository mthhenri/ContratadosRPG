import { forwardRef, Inject, Injectable } from '@nestjs/common';
import type {
  QuadroAudienciaInternoDto,
  QuadroCategoriaInternoRecuperadaDto,
  QuadroFioInternoRecuperadoDto,
  QuadroItemInternoListarDto,
  QuadroLugarInternoRecuperadoDto,
  QuadroNotaInternoRecuperadaDto,
  QuadroRemocaoEventoDto,
  QuadroZonaInternoRecuperadaDto,
} from '@contratados-rpg/shared/dtos/quadro';
import { TipoQuadroEnum, TipoQuadroItemEnum } from '@contratados-rpg/shared/enums';
import { CampanhaGateway } from '../../core/gateway/campanha.gateway';
import { TransacaoService } from '../../database/transacao.service';
import {
  audienciaDaNota,
  audienciaDoFio,
  audienciaDoLugar,
  projetarFio,
  projetarLugar,
  projetarNota,
} from './quadro-visibilidade';
import { QuadroRepository } from './quadro.repository';

/** O que saiu de um quadro, antes de ser agrupado por quem recebe. */
interface Removidos {
  readonly lugares: readonly QuadroLugarInternoRecuperadoDto[];
  readonly fios: readonly QuadroFioInternoRecuperadoDto[];
}

type IdsRemovidos = Partial<
  Pick<QuadroRemocaoEventoDto, 'lugarIds' | 'fioIds' | 'zonaIds' | 'categoriaIds' | 'notaIds'>
>;

/**
 * Eventos do quadro e os ganchos de quem muda um item fora dele. Fica separado da `QuadroService`
 * para a `DocumentoService` e a `PaginaCadernoService` o chamarem sem dependência circular: este
 * serviço não conhece nenhuma das duas.
 *
 * Todo evento sai **depois** da gravação, para a audiência que a privacidade permite. A remoção de um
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
  async prepararRemocaoItem(dto: QuadroItemInternoListarDto): Promise<() => Promise<void>> {
    const removidos = await this.recolher(await this.quadroRepositorio.listarLugaresDoItem(dto));
    return async () => {
      await this.transacaoService.executar(() =>
        this.quadroRepositorio.excluirLugaresDoItem(dto),
      );
      this.emitirRemovidos(removidos);
    };
  }

  // ── Emissões ───────────────────────────────────────────────────────────────

  emitirLugar(lugar: QuadroLugarInternoRecuperadoDto): void {
    // Documento oculto não é anunciado no quadro dos jogadores.
    if (lugar.quadro === TipoQuadroEnum.JOGADOR && lugar.documento?.revelado === false) {
      return;
    }
    this.campanhaGateway.emitirQuadro(
      'quadro:lugar-alterado',
      { campanhaId: lugar.campanhaId, quadro: lugar.quadro, lugar: projetarLugar(lugar) },
      audienciaDoLugar(lugar),
    );
  }

  emitirFio(fio: QuadroFioInternoRecuperadoDto): void {
    this.campanhaGateway.emitirQuadro(
      'quadro:fio-alterado',
      { campanhaId: fio.campanhaId, quadro: fio.quadro, fio: projetarFio(fio) },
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

  emitirNota(nota: QuadroNotaInternoRecuperadaDto, quadro: TipoQuadroEnum): void {
    this.campanhaGateway.emitirQuadro(
      'quadro:item-alterado',
      { campanhaId: nota.campanhaId, quadro, nota: projetarNota(nota) },
      audienciaDaNota(nota, quadro),
    );
  }

  emitirZona(zona: QuadroZonaInternoRecuperadaDto): void {
    const { campanhaId, quadro, ...resto } = zona;
    this.campanhaGateway.emitirQuadro(
      'quadro:zona-alterada',
      { campanhaId, quadro, zona: resto },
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
  emitirRemovidos(removidos: Removidos, recemOcultados: ReadonlySet<number> = new Set()): void {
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
      this.emitirRemocao(campanhaId, quadro, { lugarIds, fioIds }, audiencia);
    }
  }

  private audienciaDoQuadro(quadro: TipoQuadroEnum): QuadroAudienciaInternoDto {
    return quadro === TipoQuadroEnum.MESTRE ? { alvo: 'MESTRE' } : { alvo: 'JOGADORES' };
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
