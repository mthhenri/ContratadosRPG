import { Injectable } from "@nestjs/common";
import type { CampanhaMembroInternoRecuperarDto } from "@contratados-rpg/shared/dtos/campanha";
import type { FichaRecuperadaDto, FichaRecuperarDto } from "@contratados-rpg/shared/dtos/ficha";
import type {
    RolagemAvulsoRegistrarDto,
    RolagemCampanhaAvulsaRegistrarDto,
    RolagemCampanhaInternoListarDto,
    RolagemCampanhaListarDto,
    RolagemExcluidaDto,
    RolagemExcluirDto,
    RolagemExclusaoIdentidadeRecortarDto,
    RolagemFichaCampanhasListarDto,
    RolagemFichaRecortesInvalidarDto,
    RolagemFichaRegistrarDto,
    RolagemIdentidadeRecortarDto,
    RolagemInternoListarDto,
    RolagemInternoRegistrarDto,
    RolagemListarDto,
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
import { ResourceNotFoundException, UnauthorizedAccessException } from "../../../core/exceptions";
import { CampanhaGateway } from "../../../core/gateway/campanha.gateway";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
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
        // O combatente avulso, do encontro que veio na rota.
        const combatenteRecuperarDto = {
            id: dto.combatenteId,
        };

        const combatente = await this.encontroRepository.recuperarCombatentePorId(combatenteRecuperarDto);
        if (!combatente || combatente.encontroId !== dto.encontroId || combatente.fichaId !== null) {
            throw new UnauthorizedAccessException();
        }

        const encontroRecuperarDto = {
            id: dto.encontroId,
        };

        const encontro = await this.encontroRepository.recuperarPorId(encontroRecuperarDto);
        if (!encontro) throw new UnauthorizedAccessException();

        // Só o mestre rola por um avulso.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: encontro.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarMestre(campanhaMembroInternoRecuperarDto);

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

        await this.emitirRolagemRegistrada(rolagem);

        return rolagem;
    }

    /** Rolagem livre do mestre no feed da campanha, sem ficha ou combatente. */
    async registrarRolagemAvulsaCampanha(
        dto: RolagemCampanhaAvulsaRegistrarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<RolagemResumoDto> {
        // Só o mestre rola sem ficha.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarMestre(campanhaMembroInternoRecuperarDto);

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
        if (usuarioAtivo.tipo !== TipoUsuarioEnum.ADMIN) throw new UnauthorizedAccessException();

        // A rolagem, que tem de existir.
        const rolagem = await this.rolagemRepository.recuperarExclusao(dto);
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
        dto: RolagemListarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<PaginatedResult<RolagemResumoDto>> {
        // A ficha, que a pessoa tem de poder ver.
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.fichaId,
        };

        const ficha = await this.fichaService.recuperarFicha(fichaRecuperarDto, usuarioAtivo);
        if (ficha.tipo === TipoFichaEnum.NPC) await this.validarGestaoNpc(ficha, usuarioAtivo);

        // A página pedida.
        const rolagemInternoListarDto: RolagemInternoListarDto = {
            fichaId: dto.fichaId,
            pagina: dto.pagina,
            itensPorPagina: dto.itensPorPagina,
        };

        const pagina = await this.rolagemRepository.listarHistorico(rolagemInternoListarDto);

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
    async listarFeed(dto: RolagemCampanhaListarDto, usuarioAtivo: JwtPayload): Promise<RolagemResumoDto[]> {
        // Só quem é da campanha.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const membro = await this.campanhaRepository.recuperarMembro(campanhaMembroInternoRecuperarDto);
        if (!membro) throw new UnauthorizedAccessException();

        // O feed que o papel permite.
        const rolagemCampanhaInternoListarDto: RolagemCampanhaInternoListarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
            ehMestre: membro.papel === TipoCampanhaMembroPapelEnum.MESTRE,
        };

        const rolagens = await this.rolagemRepository.listarFeed(rolagemCampanhaInternoListarDto);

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
    async invalidarRecortesFicha(dto: RolagemFichaRecortesInvalidarDto): Promise<void> {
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
        await this.validarMembroEvento(rolagem.campanhaId, usuario);

        const rolagemIdentidadeRecortarDto: RolagemIdentidadeRecortarDto = {
            rolagens: [rolagem],
            usuarioId: usuario.sub,
        };

        const [recortada] = await this.rolagemIdentidadeService.recortarRolagens(rolagemIdentidadeRecortarDto);

        return recortada;
    }

    /** A exclusão como cada pessoa conectada pode vê-la. */
    private async projetarExclusao(rolagem: RolagemExcluidaDto, usuario: JwtPayload): Promise<RolagemExcluidaDto> {
        await this.validarMembroEvento(rolagem.campanhaId, usuario);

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
        if (ficha.usuarioId === usuarioAtivo.sub) return;
        if (ficha.campanhaId === null) throw new UnauthorizedAccessException();

        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: ficha.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarMestre(campanhaMembroInternoRecuperarDto);
    }

    private async validarMestre(dto: CampanhaMembroInternoRecuperarDto): Promise<void> {
        const membro = await this.campanhaRepository.recuperarMembro(dto);
        if (membro?.papel !== TipoCampanhaMembroPapelEnum.MESTRE) throw new UnauthorizedAccessException();
    }

    /** Revalida o mesmo vínculo exigido pelo feed antes de entregar a um socket antigo. */
    private async validarMembroEvento(campanhaId: number | null, usuario: JwtPayload): Promise<void> {
        if (campanhaId === null) return;

        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: campanhaId,
            usuarioId: usuario.sub,
        };

        const membro = await this.campanhaRepository.recuperarMembro(campanhaMembroInternoRecuperarDto);
        if (!membro) throw new UnauthorizedAccessException();
    }
}
