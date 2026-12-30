import { forwardRef, Inject, Injectable } from '@nestjs/common';
import type {
  RolagemCampanhaListarDto,
  RolagemExcluidaDto,
  RolagemExcluirDto,
  RolagemAvulsoRegistrarDto,
  RolagemCampanhaAvulsaRegistrarDto,
  RolagemListarDto,
  RolagemRegistrarDto,
  RolagemResumoDto,
  RolagemFichaRecortesInvalidarDto,
} from '@contratados-rpg/shared/dtos/rolagem';
import { TipoCampanhaMembroPapelEnum, TipoUsuarioEnum, TipoFichaEnum, RolagemVisibilidadeEnum } from '@contratados-rpg/shared/enums';
import type { FichaRecuperadaDto } from '@contratados-rpg/shared/dtos/ficha';
import type { CampanhaMembroInternoRecuperarDto } from '@contratados-rpg/shared/dtos/campanha';
import type { PaginatedResult } from '@contratados-rpg/shared/interfaces';
import { ResourceNotFoundException, UnauthorizedAccessException } from '../../core/exceptions';
import { CampanhaGateway } from '../../core/gateway/campanha.gateway';
import type { JwtPayload } from '../../core/sessao/jwt-payload.interface';
import { CampanhaRepository } from '../campanha/campanha.repository';
import { FichaService } from '../ficha/ficha.service';
import { EncontroRepository } from '../encontro/encontro.repository';
import { RolagemRepository } from './rolagem.repository';
import { RolagemIdentidadeService } from './rolagem-identidade.service';

/**
 * Regras do módulo `rolagem` (m3-27): persistência das rolagens disparadas a partir de uma ficha
 * — histórico por ficha + feed em tempo real na campanha. A service é o único árbitro de
 * permissão (proibição #28); as queries de `rolagem` vêm do `RolagemRepository`.
 *
 * **Permissão de registrar/ver o histórico**: reusa `FichaService.recuperarFicha` — quem pode
 * **ver** a ficha pode rolar e ver o histórico dela. NPC exige também dono ou mestre da campanha;
 * concessão em `usuario_ficha_acesso` permanece somente leitura, sem histórico privado.
 *
 * **Permissão do feed da campanha**: mesmo gate de `FichaService.listarFichas` — exige ser membro
 * da campanha (`CampanhaRepository.recuperarMembro`); o papel (`MESTRE` ou não) decide se
 * rolagens `PRIVADA` de terceiros aparecem.
 */
@Injectable()
export class RolagemService {
  constructor(
    private readonly rolagemRepositorio: RolagemRepository,
    @Inject(forwardRef(() => FichaService))
    private readonly fichaService: FichaService,
    private readonly campanhaRepositorio: CampanhaRepository,
    @Inject(forwardRef(() => CampanhaGateway))
    private readonly campanhaGateway: CampanhaGateway,
    private readonly encontroRepositorio: EncontroRepository,
    private readonly identidadeService: RolagemIdentidadeService,
  ) {}

  /**
   * Registra uma rolagem disparada a partir de uma ficha. `fichaId` vem do `@Param` (montado pela
   * controller); `campanhaId`/o dono da ficha são resolvidos por `recuperarFicha`, que já garante
   * a permissão de **visualização** (§14). NPC exige gestão e força visibilidade privada. O **autor** é sempre
   * quem disparou a rolagem (`usuarioAtivo.sub`), não necessariamente o dono da ficha. Após
   * persistir, sempre chama `emitirRolagemRegistrada` — é o gateway que decide a sala pela
   * visibilidade (`PUBLICA` vai à sala cheia/espectador; `PRIVADA` só à sala do mestre, m3-27
   * correção); a service não decide mais se emite ou não.
   */
  async registrarRolagem(
    dto: RolagemRegistrarDto & { fichaId: number },
    usuarioAtivo: JwtPayload,
  ): Promise<RolagemResumoDto> {
    const ficha = await this.fichaService.recuperarFicha({ id: dto.fichaId }, usuarioAtivo);
    if (ficha.tipo === TipoFichaEnum.NPC) await this.validarGestaoNpc(ficha, usuarioAtivo);

    const rolagemRegistrada = await this.rolagemRepositorio.registrarRolagem({
      fichaId: ficha.id,
      encontroCombatenteId: null,
      campanhaId: ficha.campanhaId,
      usuarioId: usuarioAtivo.sub,
      rotulo: dto.rotulo,
      formula: dto.formula,
      visibilidade: ficha.tipo === TipoFichaEnum.NPC ? RolagemVisibilidadeEnum.PRIVADA : dto.visibilidade,
      resultado: dto.resultado,
    });

    await this.emitirRolagemRegistrada(rolagemRegistrada);
    const [recorte] = await this.identidadeService.recortarRolagens({
      rolagens: [rolagemRegistrada], usuarioId: usuarioAtivo.sub,
    });
    return recorte;
  }

  /** Registra uma rolagem livre em nome de um avulso; somente o mestre da campanha pode fazê-la. */
  async registrarRolagemAvulso(
    dto: RolagemAvulsoRegistrarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<RolagemResumoDto> {
    const combatente = await this.encontroRepositorio.recuperarCombatentePorId({ id: dto.combatenteId });
    if (!combatente || combatente.encontroId !== dto.encontroId || combatente.fichaId !== null) {
      throw new UnauthorizedAccessException();
    }
    const encontro = await this.encontroRepositorio.recuperarPorId({ id: dto.encontroId });
    if (!encontro) {
      throw new UnauthorizedAccessException();
    }
    const membro = await this.campanhaRepositorio.recuperarMembro({
      campanhaId: encontro.campanhaId,
      usuarioId: usuarioAtivo.sub,
    });
    if (membro?.papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
      throw new UnauthorizedAccessException();
    }

    const registrada = await this.rolagemRepositorio.registrarRolagem({
      fichaId: null,
      encontroCombatenteId: combatente.id,
      campanhaId: encontro.campanhaId,
      usuarioId: usuarioAtivo.sub,
      rotulo: dto.rotulo,
      formula: dto.formula,
      visibilidade: dto.visibilidade,
      resultado: dto.resultado,
    });
    await this.emitirRolagemRegistrada(registrada);
    return registrada;
  }

  /** Rolagem livre do mestre no feed da campanha, sem ficha ou combatente. */
  async registrarRolagemAvulsaDaCampanha(
    dto: RolagemCampanhaAvulsaRegistrarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<RolagemResumoDto> {
    const membro = await this.campanhaRepositorio.recuperarMembro({
      campanhaId: dto.campanhaId,
      usuarioId: usuarioAtivo.sub,
    });
    if (membro?.papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
      throw new UnauthorizedAccessException();
    }
    const registrada = await this.rolagemRepositorio.registrarRolagem({
      fichaId: null,
      encontroCombatenteId: null,
      campanhaId: dto.campanhaId,
      usuarioId: usuarioAtivo.sub,
      rotulo: dto.rotulo,
      formula: dto.formula,
      visibilidade: dto.visibilidade,
      resultado: dto.resultado,
    });
    await this.emitirRolagemRegistrada(registrada);
    return registrada;
  }

  /**
   * Exclui (soft delete) uma rolagem — só o `ADMIN` global pode. Confere o papel aqui, além do
   * `@TiposPermitidos` da rota, porque a service é a árbitra de permissão (proibição #28).
   * `ResourceNotFoundException` se a rolagem não existe ou já foi excluída. Emite
   * `rolagem:excluida` só depois do soft delete persistir; o gateway escolhe a sala pela
   * visibilidade, como no registro.
   */
  async excluirRolagem(dto: RolagemExcluirDto, usuarioAtivo: JwtPayload): Promise<RolagemExcluidaDto> {
    if (usuarioAtivo.tipo !== TipoUsuarioEnum.ADMIN) {
      throw new UnauthorizedAccessException();
    }
    const rolagem = await this.rolagemRepositorio.recuperarParaExclusao(dto.id);
    if (!rolagem) {
      throw new ResourceNotFoundException('Rolagem');
    }
    await this.rolagemRepositorio.excluirRolagem(rolagem.id);
    await this.campanhaGateway.emitirRolagemExcluida(rolagem, async usuario => {
      if (rolagem.campanhaId !== null) {
        await this.validarMembroEvento({ campanhaId: rolagem.campanhaId, usuarioId: usuario.sub });
      }
      return this.identidadeService.recortarExclusao({ rolagem, usuarioId: usuario.sub });
    });
    return this.identidadeService.recortarExclusao({ rolagem, usuarioId: usuarioAtivo.sub });
  }

  /**
   * Histórico paginado de uma ficha (§10.5), mais recente primeiro. Exige a mesma permissão de
   * **visualização** de `recuperarFicha` (§14); para NPC exige também gestão.
   */
  async listarPorFicha(
    dto: RolagemListarDto & { pagina: number; itensPorPagina: number },
    usuarioAtivo: JwtPayload,
  ): Promise<PaginatedResult<RolagemResumoDto>> {
    const ficha = await this.fichaService.recuperarFicha({ id: dto.fichaId }, usuarioAtivo);
    if (ficha.tipo === TipoFichaEnum.NPC) await this.validarGestaoNpc(ficha, usuarioAtivo);
    const pagina = await this.rolagemRepositorio.listarPorFicha(dto);
    return {
      ...pagina,
      itens: await this.identidadeService.recortarRolagens({
        rolagens: pagina.itens, usuarioId: usuarioAtivo.sub,
      }),
    };
  }

  /** Concessão de leitura do NPC não autoriza registrar nem acessar seu histórico privado. */
  private async validarGestaoNpc(ficha: FichaRecuperadaDto, usuarioAtivo: JwtPayload): Promise<void> {
    if (ficha.usuarioId === usuarioAtivo.sub) return;
    const membro = ficha.campanhaId === null ? null : await this.campanhaRepositorio.recuperarMembro({
      campanhaId: ficha.campanhaId, usuarioId: usuarioAtivo.sub,
    });
    if (membro?.papel !== TipoCampanhaMembroPapelEnum.MESTRE) throw new UnauthorizedAccessException();
  }

  /**
   * Feed de uma campanha, mais recente primeiro. Exige ser **membro** da campanha (mesmo gate de
   * `FichaService.listarFichas`); rolagens `PRIVADA` de terceiros só aparecem para o **mestre**.
   */
  async listarPorCampanha(
    dto: RolagemCampanhaListarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<RolagemResumoDto[]> {
    const membroEncontrado = await this.campanhaRepositorio.recuperarMembro({
      campanhaId: dto.campanhaId,
      usuarioId: usuarioAtivo.sub,
    });
    if (!membroEncontrado) {
      throw new UnauthorizedAccessException();
    }

    const rolagens = await this.rolagemRepositorio.listarPorCampanha({
      campanhaId: dto.campanhaId,
      usuarioId: usuarioAtivo.sub,
      ehMestre: membroEncontrado.papel === TipoCampanhaMembroPapelEnum.MESTRE,
    });
    return this.identidadeService.recortarRolagens({ rolagens, usuarioId: usuarioAtivo.sub });
  }

  private async emitirRolagemRegistrada(rolagem: RolagemResumoDto): Promise<void> {
    await this.campanhaGateway.emitirRolagemRegistrada(rolagem, async usuario => {
      if (rolagem.campanhaId !== null) {
        await this.validarMembroEvento({ campanhaId: rolagem.campanhaId, usuarioId: usuario.sub });
      }
      const [recorte] = await this.identidadeService.recortarRolagens({
        rolagens: [rolagem], usuarioId: usuario.sub,
      });
      return recorte;
    });
  }

  /** A identidade depende da ficha atual mesmo nos feeds das campanhas que ela já deixou. */
  async invalidarRecortesDaFicha(dto: RolagemFichaRecortesInvalidarDto): Promise<void> {
    const historicas = await this.rolagemRepositorio.listarCampanhasPorFicha({ fichaId: dto.fichaId });
    const campanhas = new Set([
      ...historicas.map(campanha => campanha.campanhaId), ...(dto.campanhaIds ?? []),
    ]);
    for (const campanhaId of campanhas) this.campanhaGateway.emitirRolagemRecortesAlterados({ campanhaId });
  }

  /** Revalida o mesmo vínculo exigido pelo feed antes de entregar a um socket antigo. */
  private async validarMembroEvento(dto: CampanhaMembroInternoRecuperarDto): Promise<void> {
    const membro = await this.campanhaRepositorio.recuperarMembro(dto);
    if (!membro) throw new UnauthorizedAccessException();
  }
}
