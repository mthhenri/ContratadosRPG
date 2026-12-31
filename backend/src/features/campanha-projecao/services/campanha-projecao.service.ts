import { Injectable } from '@nestjs/common';
import type {
  CampanhaIdentidadeSeguraDto,
  CampanhaPainelEspectadorDto,
  CampanhaPainelEspectadorRecuperarDto,
  CampanhaPreviaJogadorDto,
  CampanhaPreviaJogadorFichaRecuperarDto,
  CampanhaPreviaJogadorRecuperarDto,
  CampanhaRecuperadaDto,
} from '@contratados-rpg/shared/dtos/campanha';
import type { FichaRecuperadaDto } from '@contratados-rpg/shared/dtos/ficha';
import type { EncontroRecuperadoDto } from '@contratados-rpg/shared/dtos/encontro';
import type {
  CenaRecuperadaDto,
  CenaEspectadorAtivaRecuperarDto,
  CenaEspectadorDocumentosListarDto,
  CenaEspectadorDocumentoRecuperarDto,
  CenaDocumentoResumoDto,
} from "@contratados-rpg/shared/dtos/cena";
import type { DocumentoRecuperadoDto } from "@contratados-rpg/shared/dtos/documento";
import { CenaService } from "../../cena/services/cena.service";
import { CenaDocumentoService } from "../../cena/services/cena-documento.service";
import { ResourceNotFoundException, UnauthorizedAccessException } from '../../../core/exceptions';
import type { JwtPayload } from '../../../core/session/jwt-payload.interface';
import { CampanhaRepository } from '../../campanha/repositories/campanha.repository';
import { CampanhaService } from '../../campanha/services/campanha.service';
import { EncontroService } from '../../encontro/services/encontro.service';
import { FichaService } from '../../ficha/services/ficha.service';
import { RolagemRepository } from '../../rolagem/repositories/rolagem.repository';
import { RolagemIdentidadeService } from '../../rolagem/services/rolagem-identidade.service';

/**
 * Projeções de leitura do módulo `m8-espectadores-campanha` (m8-02/m8-05, entregáveis 5/6): o
 * painel do espectador e a prévia de jogador. As duas cruzam quatro domínios — identidade de
 * campanha (`campanha`), fichas visíveis (`ficha`), feed de rolagens (`rolagem`) e o encontro
 * ativo (`encontro`) — por isso vivem num módulo próprio em vez de em qualquer um deles:
 * `CampanhaModule` não pode importar `EncontroModule`/`FichaModule`/`RolagemModule` sem criar um
 * ciclo (os três já importam `CampanhaModule`), e este módulo, importando os quatro em vez de ser
 * importado por eles, evita o ciclo por completo.
 *
 * Nenhuma regra de permissão é reimplementada aqui (proibição #28): a identidade segura reusa
 * `CampanhaRepository.recuperarPorId` (dono da tabela `campanha`), a checagem de papel reusa os
 * predicados de `CampanhaService`, as fichas visíveis reusam `FichaService.listarFichasParaAlvo`
 * (prévia de jogador) / `listarFichasParaEspectador` (painel de espectador, m8-07), o feed reusa
 * `RolagemRepository` e o encontro ativo reusa
 * `EncontroService.recuperarEncontroAtivoParaEspectador`/`recuperarEncontroAtivoParaAlvo` — cada
 * um já dono da própria regra.
 */
@Injectable()
export class CampanhaProjecaoService {
  constructor(
    private readonly campanhaRepositorio: CampanhaRepository,
    private readonly campanhaService: CampanhaService,
    private readonly encontroService: EncontroService,
    private readonly fichaService: FichaService,
    private readonly rolagemRepositorio: RolagemRepository,
    private readonly cenaService: CenaService,
    private readonly cenaDocumentoService: CenaDocumentoService,
    private readonly identidadeRolagemService: RolagemIdentidadeService,
  ) {}

  /**
   * Painel do espectador (decisão de produto #5, `fichas`/`membros` estendidos na m8-07):
   * identidade segura + feed paginado de rolagens `PUBLICA` + encontro ativo redigido (m8-05) +
   * painel de jogadores (m8-07). Legível por `ESPECTADOR` e por `MESTRE` em modo de prévia — o
   * payload é idêntico nos dois casos, nunca vaza privilégio de mestre.
   * `UnauthorizedAccessException` para `JOGADOR` ou não-membro.
   */
  async recuperarPainelEspectador(
    dto: CampanhaPainelEspectadorRecuperarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<CampanhaPainelEspectadorDto> {
    const campanha = await this.recuperarCampanha(dto.campanhaId);

    const membroEncontrado = await this.campanhaService.validarMembro({
      campanhaId: dto.campanhaId,
      usuarioId: usuarioAtivo.sub,
    });
    if (
      !this.campanhaService.ehEspectador(membroEncontrado.papel)
      && !this.campanhaService.ehMestre(membroEncontrado.papel)
    ) {
      throw new UnauthorizedAccessException();
    }

    // m8-07: nunca `listarFichas`/`listarFichasParaAlvo` (matriz de visibilidade por dono) — o
    // espectador não possui ficha nenhuma na campanha, então o recorte é sempre "todo agente não
    // oculto", independente de quem pede (espectador real ou mestre em prévia).
    const [fichas, membros, rolagens, cenaAtiva] = await Promise.all([
      this.fichaService.listarFichasParaEspectador({ campanhaId: dto.campanhaId }),
      this.campanhaService.listarMembrosComoAlvo({
        campanhaId: dto.campanhaId,
        usuarioAtivoId: usuarioAtivo.sub,
        usuarioAtivoEhMestre: false,
      }, campanha),
      this.rolagemRepositorio.listarPublicasPorCampanha({
        campanhaId: dto.campanhaId,
        pagina: dto.pagina,
        itensPorPagina: dto.itensPorPagina,
      }),
      this.cenaService.recuperarCenaAtivaParaEspectador({ campanhaId: dto.campanhaId }),
    ]);

    // `membros` só resolve o nome do dono de cada ficha acima (`usuarioId`) — mesma consulta que
    // `recuperarPreviaJogador` já usa pra Equipe, `usuarioAtivoEhMestre: false` sempre (nunca
    // amplia `acessoCompleto`, campo que este painel nem consome).
    return {
      campanha: this.paraIdentidadeSegura(campanha), fichas, membros,
      rolagens: {
        ...rolagens,
        itens: await this.identidadeRolagemService.recortarRolagens({
          rolagens: rolagens.itens, usuarioId: null,
        }),
      },
      cenaAtiva,
      encontroAtivo: cenaAtiva?.encontro ?? null,
    };
  }

  /** Cena atual para espectador real e prévia do mestre, com o mesmo recorte. */
  async recuperarCenaAtivaPainelEspectador(
    dto: CenaEspectadorAtivaRecuperarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<CenaRecuperadaDto | null> {
    await this.validarAcessoPainelEspectador(dto, usuarioAtivo);
    return this.cenaService.recuperarCenaAtivaParaEspectador(dto);
  }

  /** Lista somente os vínculos revelados da Investigação ativa. */
  async listarDocumentosCenaPainelEspectador(
    dto: CenaEspectadorDocumentosListarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<CenaDocumentoResumoDto[]> {
    await this.validarAcessoPainelEspectador(dto, usuarioAtivo);
    return this.cenaDocumentoService.listarDocumentosParaEspectador(dto);
  }

  /** Leitura direta com vínculo e revelação conferidos pelos donos dos respectivos domínios. */
  async recuperarDocumentoCenaPainelEspectador(
    dto: CenaEspectadorDocumentoRecuperarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<DocumentoRecuperadoDto> {
    await this.validarAcessoPainelEspectador(dto, usuarioAtivo);
    return this.cenaDocumentoService.recuperarDocumentoParaEspectador(dto);
  }

  /** Papel autorizado da projeção, sempre pelo árbitro de campanha. */
  private async validarAcessoPainelEspectador(
    dto: CenaEspectadorAtivaRecuperarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<void> {
    await this.recuperarCampanha(dto.campanhaId);
    const membro = await this.campanhaService.validarMembro({
      campanhaId: dto.campanhaId, usuarioId: usuarioAtivo.sub,
    });
    if (!this.campanhaService.ehEspectador(membro.papel) && !this.campanhaService.ehMestre(membro.papel)) {
      throw new UnauthorizedAccessException();
    }
  }

  /**
   * Prévia de jogador (decisão de produto #6, `membros` estendido na m8-04): fichas visíveis,
   * membros/Equipe, feed e capacidade de acessar o inventário de esquadrão calculados com a
   * identidade do `usuarioAlvoId`, nunca do mestre que requisita. Só o mestre da campanha pode
   * pedir; o alvo precisa ser `JOGADOR` ativo (validado por `FichaService.listarFichasParaAlvo`).
   * `UnauthorizedAccessException` se o requisitante não for mestre, ou se o alvo não for
   * `JOGADOR` da campanha.
   */
  async recuperarPreviaJogador(
    dto: CampanhaPreviaJogadorRecuperarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<CampanhaPreviaJogadorDto> {
    const campanha = await this.recuperarCampanha(dto.campanhaId);

    const membroEncontrado = await this.campanhaService.validarMembro({
      campanhaId: dto.campanhaId,
      usuarioId: usuarioAtivo.sub,
    });
    if (!this.campanhaService.ehMestre(membroEncontrado.papel)) {
      throw new UnauthorizedAccessException();
    }

    // `listarFichasParaAlvo` já valida que `usuarioAlvoId` é `JOGADOR` ativo da campanha — os dois
    // acessos abaixo (membros, ficha completa) reusam essa validação em vez de repeti-la.
    const fichas = await this.fichaService.listarFichasParaAlvo({
      campanhaId: dto.campanhaId,
      usuarioAlvoId: dto.usuarioAlvoId,
    });

    // Coluna "Equipe" da visão de jogador (m8-04): mesma consulta que `CampanhaService.listarMembros`
    // usa pro mestre, mas com a identidade do **alvo** — `acessoCompleto` por ficha e a visibilidade
    // de ficha `oculta` de terceiro saem calculados como o alvo veria, nunca como o mestre vê.
    const [membros, rolagens, encontroAtivo] = await Promise.all([
      this.campanhaService.listarMembrosComoAlvo({
        campanhaId: dto.campanhaId,
        usuarioAtivoId: dto.usuarioAlvoId,
        usuarioAtivoEhMestre: false,
      }, campanha),
      this.rolagemRepositorio.listarPorCampanha({ campanhaId: dto.campanhaId, usuarioId: dto.usuarioAlvoId, ehMestre: false }),
      this.encontroService.recuperarEncontroAtivoParaAlvo({ campanhaId: dto.campanhaId, usuarioAlvoId: dto.usuarioAlvoId }),
    ]);

    return {
      campanha: this.paraIdentidadeSegura(campanha),
      fichas,
      membros,
      rolagens: await this.identidadeRolagemService.recortarRolagens({
        rolagens, usuarioId: dto.usuarioAlvoId,
      }),
      podeAcessarInventarioEsquadrao: campanha.naBase,
      encontroAtivo,
    };
  }

  async recuperarEncontroAtivoPainelEspectador(
    dto: CampanhaPainelEspectadorRecuperarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto | null> {
    await this.recuperarCampanha(dto.campanhaId);
    const membro = await this.campanhaService.validarMembro({
      campanhaId: dto.campanhaId,
      usuarioId: usuarioAtivo.sub,
    });
    if (!this.campanhaService.ehEspectador(membro.papel) && !this.campanhaService.ehMestre(membro.papel)) {
      throw new UnauthorizedAccessException();
    }
    return this.encontroService.recuperarEncontroAtivoParaEspectador({ campanhaId: dto.campanhaId });
  }

  async recuperarEncontroAtivoPreviaJogador(
    dto: CampanhaPreviaJogadorRecuperarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<EncontroRecuperadoDto | null> {
    await this.recuperarCampanha(dto.campanhaId);
    const membro = await this.campanhaService.validarMembro({
      campanhaId: dto.campanhaId,
      usuarioId: usuarioAtivo.sub,
    });
    if (!this.campanhaService.ehMestre(membro.papel)) {
      throw new UnauthorizedAccessException();
    }
    await this.fichaService.listarFichasParaAlvo({
      campanhaId: dto.campanhaId,
      usuarioAlvoId: dto.usuarioAlvoId,
    });
    return this.encontroService.recuperarEncontroAtivoParaAlvo({ campanhaId: dto.campanhaId, usuarioAlvoId: dto.usuarioAlvoId });
  }

  /**
   * Ficha completa (com `dados`) dentro da prévia de jogador (m8-04, decisão de produto #6
   * estendida): delega inteiramente a `FichaService.recuperarFichaParaAlvo`, que já checa mestre
   * requisitante + alvo `JOGADOR` + visibilidade da ficha para o alvo (proibição #28 — nenhuma
   * regra de permissão duplicada aqui). `campanhaId` do `@Param` é conferido contra a campanha
   * real da ficha só como defesa em profundidade; a autorização de fato não depende dele.
   * `ResourceNotFoundException` se a ficha não existir, não tiver campanha, ou pertencer a uma
   * campanha diferente da do `@Param`.
   */
  async recuperarFichaPreviaJogador(
    dto: CampanhaPreviaJogadorFichaRecuperarDto,
    usuarioAtivo: JwtPayload,
  ): Promise<FichaRecuperadaDto> {
    const fichaEncontrada = await this.fichaService.recuperarFichaParaAlvo(
      { fichaId: dto.fichaId, usuarioAlvoId: dto.usuarioAlvoId },
      usuarioAtivo,
    );
    if (fichaEncontrada.campanhaId !== dto.campanhaId) {
      throw new ResourceNotFoundException('Ficha');
    }
    return fichaEncontrada;
  }

  /** A campanha pedida, para conferir que existe e saber a versão das regras dela. */
  private async recuperarCampanha(campanhaId: number): Promise<CampanhaRecuperadaDto> {
    const campanhaEncontrada = await this.campanhaRepositorio.recuperarPorId({ id: campanhaId });
    if (!campanhaEncontrada) {
      throw new ResourceNotFoundException('Campanha');
    }
    return campanhaEncontrada;
  }

  /**
   * Identidade segura de campanha (sem código de convite nem membros) — base compartilhada das
   * duas projeções acima.
   */
  private paraIdentidadeSegura(campanha: CampanhaRecuperadaDto): CampanhaIdentidadeSeguraDto {
    return {
      id: campanha.id,
      nome: campanha.nome,
      descricao: campanha.descricao,
      naBase: campanha.naBase,
    };
  }
}
