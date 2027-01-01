import { Injectable } from "@nestjs/common";
import type { CampanhaMembroInternoRecuperarDto } from "@contratados-rpg/shared/dtos/campanha";
import type { EncontroCombatenteRecuperarDto, EncontroRecuperarDto } from "@contratados-rpg/shared/dtos/encontro";
import type { FichaRecuperadaDto, FichaRecuperarDto } from "@contratados-rpg/shared/dtos/ficha";
import type {
    RolagemAvulsoRegistrarDto,
    RolagemCampanhaAvulsaRegistrarDto,
    RolagemFeedMembroListarDto,
    RolagemFeedListarDto,
    RolagemExcluidaDto,
    RolagemExcluirDto,
    RolagemExclusaoRecuperarDto,
    RolagemExclusaoIdentidadeRecortarDto,
    RolagemFichaCampanhasListarDto,
    RolagemFichaRecortesInvalidarDto,
    RolagemFichaRegistrarDto,
    RolagemIdentidadeRecortarDto,
    RolagemInternoRegistrarDto,
    RolagemMembroEventoValidarDto,
    RolagemMestreValidarDto,
    RolagemHistoricoListarDto,
    RolagemRecortesAlteradosDto,
    RolagemResumoDto,
} from "@contratados-rpg/shared/dtos/rolagem";
import {
    RolagemVisibilidadeEnum,
    TipoCampanhaMembroPapelEnum,
    TipoFichaEnum,
    TipoUsuarioEnum,
} from "@contratados-rpg/shared/enums";
import type { PaginatedResult } from "@contratados-rpg/shared/interfaces";
import { ROLAGEM_FEED_LIMITE_MAXIMO } from "@contratados-rpg/shared/validators";
import { BusinessException, ResourceNotFoundException, UnauthorizedAccessException } from "../../../core/exceptions";
import { CampanhaGateway } from "../../../core/gateway/campanha.gateway";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { validarEstrutura } from "../../../core/generics";
import { CampanhaRepository } from "../../campanha/repositories/campanha.repository";
import { EncontroRepository } from "../../encontro/repositories/encontro.repository";
import { FichaService } from "../../ficha/services/ficha.service";
import { RolagemRepository } from "../repositories/rolagem.repository";
import { RolagemIdentidadeService } from "./rolagem-identidade.service";

const NOME_ENTIDADE = "Rolagem";

// O que o gateway chama para cada pessoa conectada.
type ProjetarRolagem = (usuario: JwtPayload) => Promise<RolagemResumoDto>;
type ProjetarExclusao = (usuario: JwtPayload) => Promise<RolagemExcluidaDto>;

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
        private readonly rolagemRepository: RolagemRepository,
        private readonly fichaService: FichaService,
        private readonly campanhaRepository: CampanhaRepository,
        private readonly campanhaGateway: CampanhaGateway,
        private readonly encontroRepository: EncontroRepository,
        private readonly rolagemIdentidadeService: RolagemIdentidadeService,
    ) {}

    // ── Registro ────────────────────────────────────────────────────────

    /**
     * Registra uma rolagem disparada a partir de uma ficha. `campanhaId`/o dono da ficha são
     * resolvidos por `recuperarFicha`, que já garante a permissão de **visualização** (§14). NPC
     * exige gestão e força visibilidade privada. O **autor** é sempre quem disparou a rolagem, não
     * necessariamente o dono da ficha. Após persistir, sempre avisa o gateway, que decide a sala
     * pela visibilidade (`PUBLICA` vai à sala cheia/espectador; `PRIVADA` só à sala do mestre).
     */
    async registrarRolagem(dto: RolagemFichaRegistrarDto, usuarioAtivo: JwtPayload): Promise<RolagemResumoDto> {
        // O pedido veio com os campos.
        validarEstrutura<RolagemFichaRegistrarDto>(dto);

        // A ficha, que a pessoa tem de poder ver.
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.fichaId,
        };

        const ficha = await this.fichaService.recuperarFicha(fichaRecuperarDto, usuarioAtivo);

        // NPC exige gestão, e a rolagem dele é sempre privada.
        let visibilidade = dto.visibilidade;
        if (ficha.tipo === TipoFichaEnum.NPC) {
            await this.validarGestaoNpc(ficha, usuarioAtivo);
            visibilidade = RolagemVisibilidadeEnum.PRIVADA;
        }

        // A gravação.
        const rolagemInternoRegistrarDto: RolagemInternoRegistrarDto = {
            fichaId: ficha.id,
            encontroCombatenteId: null,
            campanhaId: ficha.campanhaId,
            usuarioId: usuarioAtivo.sub,
            rotulo: dto.rotulo,
            formula: dto.formula,
            visibilidade: visibilidade,
            resultado: dto.resultado,
        };

        const rolagem = await this.rolagemRepository.registrarRolagem(rolagemInternoRegistrarDto);

        // A mesa fica sabendo.
        await this.emitirRolagemRegistrada(rolagem);

        // A resposta, com a identidade que a pessoa pode ver.
        const rolagemIdentidadeRecortarDto: RolagemIdentidadeRecortarDto = {
            rolagens: [rolagem],
            usuarioId: usuarioAtivo.sub,
        };

        const [recortada] = await this.rolagemIdentidadeService.recortarRolagens(rolagemIdentidadeRecortarDto);

        return recortada;
    }

    /** Registra uma rolagem livre em nome de um avulso; somente o mestre da campanha pode fazê-la. */
    async registrarRolagemAvulso(
        dto: RolagemAvulsoRegistrarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<RolagemResumoDto> {
        // O pedido veio com os campos.
        validarEstrutura<RolagemAvulsoRegistrarDto>(dto);

        // O combatente avulso, do encontro que veio na rota.
        const encontroCombatenteRecuperarDto: EncontroCombatenteRecuperarDto = {
            id: dto.combatenteId,
        };

        const combatente = await this.encontroRepository.recuperarCombatentePorId(encontroCombatenteRecuperarDto);
        if (!combatente || combatente.encontroId !== dto.encontroId || combatente.fichaId !== null) {
            throw new UnauthorizedAccessException();
        }

        const encontroRecuperarDto: EncontroRecuperarDto = {
            id: dto.encontroId,
        };

        const encontro = await this.encontroRepository.recuperarPorId(encontroRecuperarDto);
        if (!encontro) throw new UnauthorizedAccessException();

        // Só o mestre rola por um avulso.
        const rolagemMestreValidarDto: RolagemMestreValidarDto = {
            campanhaId: encontro.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarMestre(rolagemMestreValidarDto);

        // A gravação.
        const rolagemInternoRegistrarDto: RolagemInternoRegistrarDto = {
            fichaId: null,
            encontroCombatenteId: combatente.id,
            campanhaId: encontro.campanhaId,
            usuarioId: usuarioAtivo.sub,
            rotulo: dto.rotulo,
            formula: dto.formula,
            visibilidade: dto.visibilidade,
            resultado: dto.resultado,
        };

        const rolagem = await this.rolagemRepository.registrarRolagem(rolagemInternoRegistrarDto);

        // A mesa fica sabendo.
        await this.emitirRolagemRegistrada(rolagem);

        return rolagem;
    }

    /** Rolagem livre do mestre no feed da campanha, sem ficha ou combatente. */
    async registrarCampanhaAvulsa(
        dto: RolagemCampanhaAvulsaRegistrarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<RolagemResumoDto> {
        // O pedido veio com os campos.
        validarEstrutura<RolagemCampanhaAvulsaRegistrarDto>(dto);

        // Só o mestre rola sem ficha.
        const rolagemMestreValidarDto: RolagemMestreValidarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarMestre(rolagemMestreValidarDto);

        // A gravação.
        const rolagemInternoRegistrarDto: RolagemInternoRegistrarDto = {
            fichaId: null,
            encontroCombatenteId: null,
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
            rotulo: dto.rotulo,
            formula: dto.formula,
            visibilidade: dto.visibilidade,
            resultado: dto.resultado,
        };

        const rolagem = await this.rolagemRepository.registrarRolagem(rolagemInternoRegistrarDto);

        // A mesa fica sabendo.
        await this.emitirRolagemRegistrada(rolagem);

        return rolagem;
    }

    // ── Exclusão ────────────────────────────────────────────────────────

    /**
     * Exclui (soft delete) uma rolagem — só o `ADMIN` global pode. Confere o papel aqui, além do
     * `@TiposPermitidos` da rota, porque a service é a árbitra de permissão (proibição #28).
     * `ResourceNotFoundException` se a rolagem não existe ou já foi excluída. Emite
     * `rolagem:excluida` só depois do soft delete persistir; o gateway escolhe a sala pela
     * visibilidade, como no registro.
     */
    async excluirRolagem(dto: RolagemExcluirDto, usuarioAtivo: JwtPayload): Promise<RolagemExcluidaDto> {
        // Só o administrador exclui.
        if (usuarioAtivo.tipo !== TipoUsuarioEnum.ADMIN) throw new UnauthorizedAccessException();

        // A rolagem, que tem de existir.
        const rolagemExclusaoRecuperarDto: RolagemExclusaoRecuperarDto = {
            id: dto.id,
        };

        const rolagem = await this.rolagemRepository.recuperarExclusao(rolagemExclusaoRecuperarDto);
        if (!rolagem) throw new ResourceNotFoundException(NOME_ENTIDADE);

        // A gravação.
        await this.rolagemRepository.excluirRolagem(dto);

        // A mesa fica sabendo, cada um com o que pode ver.
        const projetar = this.projetarExclusao.bind(this, rolagem) as ProjetarExclusao;
        await this.campanhaGateway.emitirRolagemExcluida(rolagem, projetar);

        // A resposta.
        const rolagemExclusaoIdentidadeRecortarDto: RolagemExclusaoIdentidadeRecortarDto = {
            rolagem: rolagem,
            usuarioId: usuarioAtivo.sub,
        };

        const recortada =
            await this.rolagemIdentidadeService.recortarExclusao(rolagemExclusaoIdentidadeRecortarDto);

        return recortada;
    }

    // ── Listas ──────────────────────────────────────────────────────────

    /**
     * Histórico paginado de uma ficha (§10.5), mais recente primeiro. Exige a mesma permissão de
     * **visualização** de `recuperarFicha` (§14); para NPC exige também gestão.
     */
    async listarHistorico(
        dto: RolagemHistoricoListarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<PaginatedResult<RolagemResumoDto>> {
        // A ficha, que a pessoa tem de poder ver.
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.fichaId,
        };

        const ficha = await this.fichaService.recuperarFicha(fichaRecuperarDto, usuarioAtivo);
        if (ficha.tipo === TipoFichaEnum.NPC) await this.validarGestaoNpc(ficha, usuarioAtivo);

        // A página pedida.
        const pagina = await this.rolagemRepository.listarHistorico(dto);

        // Com a identidade que a pessoa pode ver.
        const rolagemIdentidadeRecortarDto: RolagemIdentidadeRecortarDto = {
            rolagens: pagina.itens,
            usuarioId: usuarioAtivo.sub,
        };

        const itens = await this.rolagemIdentidadeService.recortarRolagens(rolagemIdentidadeRecortarDto);
        const historico: PaginatedResult<RolagemResumoDto> = {
            itens: itens,
            totalItens: pagina.totalItens,
            paginaAtual: pagina.paginaAtual,
            totalPaginas: pagina.totalPaginas,
        };

        return historico;
    }

    /**
     * Feed de uma campanha, mais recente primeiro. Exige ser **membro** da campanha (mesmo gate de
     * `FichaService.listarFichas`); rolagens `PRIVADA` de terceiros só aparecem para o **mestre**.
     */
    async listarFeed(dto: RolagemFeedListarDto, usuarioAtivo: JwtPayload): Promise<RolagemResumoDto[]> {
        // Só quem é da campanha.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const membro = await this.campanhaRepository.recuperarMembro(campanhaMembroInternoRecuperarDto);
        if (!membro) throw new UnauthorizedAccessException();

        // Quantas foram pedidas, dentro do que se pode pedir.
        if (!Number.isInteger(dto.limite) || dto.limite < 1 || dto.limite > ROLAGEM_FEED_LIMITE_MAXIMO) {
            throw new BusinessException(`Limite do histórico deve estar entre 1 e ${ROLAGEM_FEED_LIMITE_MAXIMO}`);
        }

        // O feed que o papel permite.
        const rolagemFeedMembroListarDto: RolagemFeedMembroListarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
            ehMestre: membro.papel === TipoCampanhaMembroPapelEnum.MESTRE,
            limite: dto.limite,
        };

        const rolagens = await this.rolagemRepository.listarFeedMembro(rolagemFeedMembroListarDto);

        // Com a identidade que a pessoa pode ver.
        const rolagemIdentidadeRecortarDto: RolagemIdentidadeRecortarDto = {
            rolagens: rolagens,
            usuarioId: usuarioAtivo.sub,
        };

        const recortadas = await this.rolagemIdentidadeService.recortarRolagens(rolagemIdentidadeRecortarDto);

        return recortadas;
    }

    // ── Avisos em tempo real ────────────────────────────────────────────

    /** A identidade depende da ficha atual mesmo nos feeds das campanhas que ela já deixou. */
    async invalidarFichaRecortes(dto: RolagemFichaRecortesInvalidarDto): Promise<void> {
        // As campanhas onde a ficha já rolou.
        const rolagemFichaCampanhasListarDto: RolagemFichaCampanhasListarDto = {
            fichaId: dto.fichaId,
        };

        const historicas = await this.rolagemRepository.listarFichaCampanhas(rolagemFichaCampanhasListarDto);

        // Mais as que o aviso trouxe.
        const campanhas = new Set<number>();
        for (const historica of historicas) {
            campanhas.add(historica.campanhaId);
        }

        for (const campanhaId of dto.campanhaIds ?? []) {
            campanhas.add(campanhaId);
        }

        // Cada uma refaz o feed.
        for (const campanhaId of campanhas) {
            const rolagemRecortesAlteradosDto: RolagemRecortesAlteradosDto = {
                campanhaId: campanhaId,
            };

            this.campanhaGateway.emitirRolagemRecortesAlterados(rolagemRecortesAlteradosDto);
        }
    }

    private async emitirRolagemRegistrada(rolagem: RolagemResumoDto): Promise<void> {
        const projetar = this.projetarRolagem.bind(this, rolagem) as ProjetarRolagem;

        await this.campanhaGateway.emitirRolagemRegistrada(rolagem, projetar);
    }

    /** A rolagem como cada pessoa conectada pode vê-la. */
    private async projetarRolagem(rolagem: RolagemResumoDto, usuario: JwtPayload): Promise<RolagemResumoDto> {
        // Só quem continua na campanha recebe.
        const rolagemMembroEventoValidarDto: RolagemMembroEventoValidarDto = {
            campanhaId: rolagem.campanhaId,
            usuarioId: usuario.sub,
        };

        await this.validarMembroEvento(rolagemMembroEventoValidarDto);

        // Com a identidade que a pessoa pode ver.
        const rolagemIdentidadeRecortarDto: RolagemIdentidadeRecortarDto = {
            rolagens: [rolagem],
            usuarioId: usuario.sub,
        };

        const [recortada] = await this.rolagemIdentidadeService.recortarRolagens(rolagemIdentidadeRecortarDto);

        return recortada;
    }

    /** A exclusão como cada pessoa conectada pode vê-la. */
    private async projetarExclusao(rolagem: RolagemExcluidaDto, usuario: JwtPayload): Promise<RolagemExcluidaDto> {
        // Só quem continua na campanha recebe.
        const rolagemMembroEventoValidarDto: RolagemMembroEventoValidarDto = {
            campanhaId: rolagem.campanhaId,
            usuarioId: usuario.sub,
        };

        await this.validarMembroEvento(rolagemMembroEventoValidarDto);

        // Com a identidade que a pessoa pode ver.
        const rolagemExclusaoIdentidadeRecortarDto: RolagemExclusaoIdentidadeRecortarDto = {
            rolagem: rolagem,
            usuarioId: usuario.sub,
        };

        const recortada =
            await this.rolagemIdentidadeService.recortarExclusao(rolagemExclusaoIdentidadeRecortarDto);

        return recortada;
    }

    // ── Validações ──────────────────────────────────────────────────────

    /** Concessão de leitura do NPC não autoriza registrar nem acessar seu histórico privado. */
    private async validarGestaoNpc(ficha: FichaRecuperadaDto, usuarioAtivo: JwtPayload): Promise<void> {
        // O dono gere o próprio NPC.
        if (ficha.usuarioId === usuarioAtivo.sub) return;

        // Fora ele, só o mestre da campanha.
        if (ficha.campanhaId === null) throw new UnauthorizedAccessException();

        const rolagemMestreValidarDto: RolagemMestreValidarDto = {
            campanhaId: ficha.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarMestre(rolagemMestreValidarDto);
    }

    private async validarMestre(dto: RolagemMestreValidarDto): Promise<void> {
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: dto.usuarioId,
        };

        const membro = await this.campanhaRepository.recuperarMembro(campanhaMembroInternoRecuperarDto);
        if (membro?.papel !== TipoCampanhaMembroPapelEnum.MESTRE) throw new UnauthorizedAccessException();
    }

    /** Revalida o mesmo vínculo exigido pelo feed antes de entregar a um socket antigo. */
    private async validarMembroEvento(dto: RolagemMembroEventoValidarDto): Promise<void> {
        // Sem campanha não há vínculo a conferir.
        if (dto.campanhaId === null) return;

        // O vínculo de agora.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: dto.usuarioId,
        };

        const membro = await this.campanhaRepository.recuperarMembro(campanhaMembroInternoRecuperarDto);
        if (!membro) throw new UnauthorizedAccessException();
    }
}
