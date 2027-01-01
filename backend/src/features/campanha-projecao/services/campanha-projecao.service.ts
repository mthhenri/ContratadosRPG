import { Injectable } from "@nestjs/common";
import type {
    CampanhaEncontroEspectadorRecuperarDto,
    CampanhaIdentidadeSeguraDto,
    CampanhaMembroInternoRecuperarDto,
    CampanhaMembrosAlvoListarDto,
    CampanhaMestrePreviaValidarDto,
    CampanhaPainelAcessoValidarDto,
    CampanhaPainelEspectadorDto,
    CampanhaPainelEspectadorRecuperarDto,
    CampanhaPreviaJogadorDto,
    CampanhaPreviaJogadorFichaRecuperarDto,
    CampanhaPreviaJogadorRecuperarDto,
    CampanhaRecuperadaDto,
    CampanhaRecuperarDto,
} from "@contratados-rpg/shared/dtos/campanha";
import type {
    CenaDocumentoResumoDto,
    CenaEspectadorAtivaRecuperarDto,
    CenaEspectadorDocumentoRecuperarDto,
    CenaEspectadorDocumentosListarDto,
    CenaRecuperadaDto,
} from "@contratados-rpg/shared/dtos/cena";
import type { DocumentoRecuperadoDto } from "@contratados-rpg/shared/dtos/documento";
import type { EncontroRecuperadoDto } from "@contratados-rpg/shared/dtos/encontro";
import type {
    FichaListarDto,
    FichaPreviaJogadorRecuperarDto,
    FichaRecuperadaDto,
} from "@contratados-rpg/shared/dtos/ficha";
import type {
    RolagemFeedMembroListarDto,
    RolagemFeedPublicoListarDto,
    RolagemIdentidadeRecortarDto,
    RolagemResumoDto,
} from "@contratados-rpg/shared/dtos/rolagem";
import type { PaginatedResult } from "@contratados-rpg/shared/interfaces";
import { ROLAGEM_FEED_LIMITE_PADRAO } from "@contratados-rpg/shared/validators";
import { ResourceNotFoundException, UnauthorizedAccessException } from "../../../core/exceptions";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { CampanhaRepository } from "../../campanha/repositories/campanha.repository";
import { CampanhaService } from "../../campanha/services/campanha.service";
import { CenaDocumentoService } from "../../cena/services/cena-documento.service";
import { CenaService } from "../../cena/services/cena.service";
import { EncontroService } from "../../encontro/services/encontro.service";
import { FichaService } from "../../ficha/services/ficha.service";
import { RolagemRepository } from "../../rolagem/repositories/rolagem.repository";
import { RolagemIdentidadeService } from "../../rolagem/services/rolagem-identidade.service";

const NOME_CAMPANHA = "Campanha";
const NOME_FICHA = "Ficha";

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
        private readonly campanhaRepository: CampanhaRepository,
        private readonly campanhaService: CampanhaService,
        private readonly encontroService: EncontroService,
        private readonly fichaService: FichaService,
        private readonly rolagemRepository: RolagemRepository,
        private readonly cenaService: CenaService,
        private readonly cenaDocumentoService: CenaDocumentoService,
        private readonly rolagemIdentidadeService: RolagemIdentidadeService,
    ) {}

    // ── Painel do espectador ────────────────────────────────────────────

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
        // A campanha, que só o espectador e o mestre veem por aqui.
        const campanha = await this.validarAcessoPainelEspectador(dto, usuarioAtivo);

        // m8-07: o espectador não possui ficha nenhuma na campanha, então o recorte é sempre "todo
        // agente não oculto", independente de quem pede (espectador real ou mestre em prévia).
        const fichaListarDto: FichaListarDto = {
            campanhaId: dto.campanhaId,
        };

        // `membros` só resolve o nome do dono de cada ficha: nunca amplia `acessoCompleto`.
        const campanhaMembrosAlvoListarDto: CampanhaMembrosAlvoListarDto = {
            campanhaId: dto.campanhaId,
            usuarioAtivoId: usuarioAtivo.sub,
            usuarioAtivoEhMestre: false,
            motor: campanha.motor,
        };

        const rolagemFeedPublicoListarDto: RolagemFeedPublicoListarDto = {
            campanhaId: dto.campanhaId,
            pagina: dto.pagina,
            itensPorPagina: dto.itensPorPagina,
        };

        const cenaEspectadorAtivaRecuperarDto: CenaEspectadorAtivaRecuperarDto = {
            campanhaId: dto.campanhaId,
        };

        // As quatro leituras de uma vez.
        const [fichas, membros, pagina, cenaAtiva] = await Promise.all([
            this.fichaService.listarFichasParaEspectador(fichaListarDto),
            this.campanhaService.listarMembrosComoAlvo(campanhaMembrosAlvoListarDto),
            this.rolagemRepository.listarFeedPublico(rolagemFeedPublicoListarDto),
            this.cenaService.recuperarCenaAtivaParaEspectador(cenaEspectadorAtivaRecuperarDto),
        ]);

        // O feed com a identidade que o espectador pode ver.
        const rolagemIdentidadeRecortarDto: RolagemIdentidadeRecortarDto = {
            rolagens: pagina.itens,
            usuarioId: null,
        };

        const itens = await this.rolagemIdentidadeService.recortarRolagens(rolagemIdentidadeRecortarDto);
        const rolagens: PaginatedResult<RolagemResumoDto> = {
            itens: itens,
            totalItens: pagina.totalItens,
            paginaAtual: pagina.paginaAtual,
            totalPaginas: pagina.totalPaginas,
        };

        // O painel montado.
        const campanhaPainelEspectadorDto: CampanhaPainelEspectadorDto = {
            campanha: this.montarIdentidadeSegura(campanha),
            fichas: fichas,
            membros: membros,
            rolagens: rolagens,
            cenaAtiva: cenaAtiva,
            encontroAtivo: cenaAtiva?.encontro ?? null,
        };

        return campanhaPainelEspectadorDto;
    }

    /** Cena atual para espectador real e prévia do mestre, com o mesmo recorte. */
    async recuperarCenaAtivaPainelEspectador(
        dto: CenaEspectadorAtivaRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CenaRecuperadaDto | null> {
        // Só o espectador e o mestre.
        await this.validarAcessoPainelEspectador(dto, usuarioAtivo);

        const cena = await this.cenaService.recuperarCenaAtivaParaEspectador(dto);

        return cena;
    }

    /** Lista somente os vínculos revelados da Investigação ativa. */
    async listarDocumentosCenaPainelEspectador(
        dto: CenaEspectadorDocumentosListarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CenaDocumentoResumoDto[]> {
        // Só o espectador e o mestre.
        await this.validarAcessoPainelEspectador(dto, usuarioAtivo);

        const documentos = await this.cenaDocumentoService.listarDocumentosParaEspectador(dto);

        return documentos;
    }

    /** Leitura direta com vínculo e revelação conferidos pelos donos dos respectivos domínios. */
    async recuperarDocumentoCenaPainelEspectador(
        dto: CenaEspectadorDocumentoRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<DocumentoRecuperadoDto> {
        // Só o espectador e o mestre.
        await this.validarAcessoPainelEspectador(dto, usuarioAtivo);

        const documento = await this.cenaDocumentoService.recuperarDocumentoParaEspectador(dto);

        return documento;
    }

    async recuperarEncontroAtivoPainelEspectador(
        dto: CampanhaEncontroEspectadorRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto | null> {
        // Só o espectador e o mestre.
        await this.validarAcessoPainelEspectador(dto, usuarioAtivo);

        const encontro = await this.encontroService.recuperarEncontroAtivoParaEspectador(dto);

        return encontro;
    }

    // ── Prévia de jogador ───────────────────────────────────────────────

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
        // A campanha, que só o mestre pode ver como outra pessoa.
        const campanha = await this.validarMestrePrevia(dto, usuarioAtivo);

        // `listarFichasParaAlvo` já valida que o alvo é `JOGADOR` ativo da campanha: as leituras de
        // baixo reusam essa validação.
        const fichas = await this.fichaService.listarFichasParaAlvo(dto);

        // A mesma consulta de equipe do mestre, mas com a identidade do **alvo**.
        const campanhaMembrosAlvoListarDto: CampanhaMembrosAlvoListarDto = {
            campanhaId: dto.campanhaId,
            usuarioAtivoId: dto.usuarioAlvoId,
            usuarioAtivoEhMestre: false,
            motor: campanha.motor,
        };

        const rolagemFeedMembroListarDto: RolagemFeedMembroListarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: dto.usuarioAlvoId,
            ehMestre: false,
            limite: ROLAGEM_FEED_LIMITE_PADRAO,
        };

        // As três leituras de uma vez.
        const [membros, feed, encontroAtivo] = await Promise.all([
            this.campanhaService.listarMembrosComoAlvo(campanhaMembrosAlvoListarDto),
            this.rolagemRepository.listarFeedMembro(rolagemFeedMembroListarDto),
            this.encontroService.recuperarEncontroAtivoParaAlvo(dto),
        ]);

        // O feed com a identidade que o alvo pode ver.
        const rolagemIdentidadeRecortarDto: RolagemIdentidadeRecortarDto = {
            rolagens: feed,
            usuarioId: dto.usuarioAlvoId,
        };

        const rolagens = await this.rolagemIdentidadeService.recortarRolagens(rolagemIdentidadeRecortarDto);

        // A prévia montada.
        const campanhaPreviaJogadorDto: CampanhaPreviaJogadorDto = {
            campanha: this.montarIdentidadeSegura(campanha),
            fichas: fichas,
            membros: membros,
            rolagens: rolagens,
            podeAcessarInventarioEsquadrao: campanha.naBase,
            encontroAtivo: encontroAtivo,
        };

        return campanhaPreviaJogadorDto;
    }

    async recuperarEncontroAtivoPreviaJogador(
        dto: CampanhaPreviaJogadorRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto | null> {
        // Só o mestre vê a prévia.
        await this.validarMestrePrevia(dto, usuarioAtivo);

        // Só para recusar um alvo que não é jogador.
        await this.fichaService.listarFichasParaAlvo(dto);

        const encontro = await this.encontroService.recuperarEncontroAtivoParaAlvo(dto);

        return encontro;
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
        // A ficha como o alvo a veria, e só se for desta campanha.
        const fichaPreviaJogadorRecuperarDto: FichaPreviaJogadorRecuperarDto = {
            fichaId: dto.fichaId,
            usuarioAlvoId: dto.usuarioAlvoId,
        };

        const ficha = await this.fichaService.recuperarFichaParaAlvo(fichaPreviaJogadorRecuperarDto, usuarioAtivo);
        if (ficha.campanhaId !== dto.campanhaId) throw new ResourceNotFoundException(NOME_FICHA);

        return ficha;
    }

    // ── Validações ──────────────────────────────────────────────────────

    /** Papel autorizado da projeção, sempre pelo árbitro de campanha. Devolve a campanha. */
    private async validarAcessoPainelEspectador(
        dto: CampanhaPainelAcessoValidarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CampanhaRecuperadaDto> {
        // A campanha, que tem de existir.
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: dto.campanhaId,
        };

        const campanha = await this.recuperarCampanha(campanhaRecuperarDto);

        // E o papel de quem pede.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const membro = await this.campanhaService.validarMembro(campanhaMembroInternoRecuperarDto);
        if (!this.campanhaService.ehEspectador(membro) && !this.campanhaService.ehMestre(membro)) {
            throw new UnauthorizedAccessException();
        }

        return campanha;
    }

    /** A prévia é só do mestre. Devolve a campanha. */
    private async validarMestrePrevia(
        dto: CampanhaMestrePreviaValidarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CampanhaRecuperadaDto> {
        // A campanha, que tem de existir.
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: dto.campanhaId,
        };

        const campanha = await this.recuperarCampanha(campanhaRecuperarDto);

        // E o papel de quem pede.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const membro = await this.campanhaService.validarMembro(campanhaMembroInternoRecuperarDto);
        if (!this.campanhaService.ehMestre(membro)) throw new UnauthorizedAccessException();

        return campanha;
    }

    /** A campanha pedida, para conferir que existe e saber a versão das regras dela. */
    private async recuperarCampanha(dto: CampanhaRecuperarDto): Promise<CampanhaRecuperadaDto> {
        const campanha = await this.campanhaRepository.recuperarPorId(dto);
        if (!campanha) throw new ResourceNotFoundException(NOME_CAMPANHA);

        return campanha;
    }

    /** Identidade de campanha sem código de convite nem membros, a mesma das duas projeções. */
    private montarIdentidadeSegura(campanha: CampanhaRecuperadaDto): CampanhaIdentidadeSeguraDto {
        const campanhaIdentidadeSeguraDto: CampanhaIdentidadeSeguraDto = {
            id: campanha.id,
            nome: campanha.nome,
            descricao: campanha.descricao,
            naBase: campanha.naBase,
        };

        return campanhaIdentidadeSeguraDto;
    }
}
