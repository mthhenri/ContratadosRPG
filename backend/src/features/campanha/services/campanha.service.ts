import { randomBytes, randomUUID } from "node:crypto";
import { Injectable } from "@nestjs/common";
import type {
    CampanhaAlteradaDto,
    CampanhaConviteEspectadorInternoAlterarDto,
    CampanhaConviteEspectadorRegeneradoDto,
    CampanhaConviteEspectadorRegenerarDto,
    CampanhaConviteInternoAlterarDto,
    CampanhaConviteRecuperarDto,
    CampanhaConviteRegeneradoDto,
    CampanhaConviteRegenerarDto,
    CampanhaCriadaDto,
    CampanhaCriarDto,
    CampanhaEntradaDto,
    CampanhaEntrarDto,
    CampanhaEstadoAlteradaDto,
    CampanhaEstadoAlterarDto,
    CampanhaExcluirDto,
    CampanhaInternoAlterarDto,
    CampanhaInternoCriarDto,
    CampanhaInternoListarDto,
    CampanhaInternoResumoDto,
    CampanhaInventarioAlteradoDto,
    CampanhaInventarioDto,
    CampanhaInventarioInternoAlterarDto,
    CampanhaInventarioItemAdicionarDto,
    CampanhaInventarioItemAlterarDto,
    CampanhaInventarioItemDto,
    CampanhaInventarioItemQuantidadeAjustarDto,
    CampanhaInventarioItemRemoverDto,
    CampanhaInventarioRecuperarDto,
    CampanhaListarDto,
    CampanhaMembroEntradaDto,
    CampanhaMembroFichaResumoDto,
    CampanhaMembroInternoCriarDto,
    CampanhaMembroInternoRecuperadoDto,
    CampanhaMembroInternoRecuperarDto,
    CampanhaMembroInternoRemoverDto,
    CampanhaMembroPapelAlteradoDto,
    CampanhaMembroPapelAlterarDto,
    CampanhaMembroPapelInternoAlterarDto,
    CampanhaMembroRemoverDto,
    CampanhaMembroRemovidoDto,
    CampanhaMembroResumoDto,
    CampanhaMembroSalasRecalibrarDto,
    CampanhaMembrosAlvoListarDto,
    CampanhaMembrosInternoListarDto,
    CampanhaMembrosListarDto,
    CampanhaMestreInternoTransferirDto,
    CampanhaMestreTransferidoDto,
    CampanhaMestreTransferirDto,
    CampanhaPapelConferirDto,
    CampanhaRecuperadaDto,
    CampanhaRecuperarDto,
    CampanhaResumoDto,
} from "@contratados-rpg/shared/dtos/campanha";
import { ItemCategoriaEnum, TipoCampanhaMembroPapelEnum } from "@contratados-rpg/shared/enums";
import { BusinessException, ResourceNotFoundException, UnauthorizedAccessException } from "../../../core/exceptions";
import { CampanhaGateway } from "../../../core/gateway/campanha.gateway";
import { obterMotorDoRegistro, recuperarMotorDaRequisicao, validarMotorDoConvite } from "../../../core/motor";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { validarEstrutura } from "../../../core/generics";
import { TransactionService } from "../../../database/transaction.service";
import { Transactional } from "../../../database/transactional.decorator";
import { CampanhaRepository } from "../repositories/campanha.repository";

const NOME_CAMPANHA = "Campanha";
const NOME_MEMBRO = "Membro da campanha";
const NOME_ITEM_INVENTARIO = "Item do inventário de esquadrão";

/** Alfabeto do código de convite — sem caracteres ambíguos (0/O/1/I). */
const ALFABETO_CONVITE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Tamanho do código de convite gerado na criação da campanha. */
const TAMANHO_CONVITE = 8;

const CATEGORIAS_EMPILHAVEIS_INVENTARIO = new Set<ItemCategoriaEnum>([
    ItemCategoriaEnum.OPERACIONAL,
    ItemCategoriaEnum.MEDICINAL,
]);

/** Compara apenas a identidade descritiva; `id` e `quantidade` pertencem ao registro/stack. */
function itensInventarioSaoIdenticos(
    item: CampanhaInventarioItemDto,
    dto: CampanhaInventarioItemAdicionarDto,
): boolean {
    // As modificações se comparam pelo conteúdo.
    const modificacoes = JSON.stringify(item.modificacoes ?? []);
    const outrasModificacoes = JSON.stringify(dto.modificacoes ?? []);
    const identicos =
        item.nome === dto.nome &&
        item.categoria === dto.categoria &&
        item.custo === dto.custo &&
        item.peso === dto.peso &&
        item.descricao === dto.descricao &&
        item.dano === dto.dano &&
        item.informacao === dto.informacao &&
        item.resistencia === dto.resistencia &&
        item.bonus === dto.bonus &&
        modificacoes === outrasModificacoes;

    return identicos;
}

/** O stack em que o item novo entra: só Operacional e Medicinal se empilham. */
function localizarItemEmpilhavel(
    itens: readonly CampanhaInventarioItemDto[],
    dto: CampanhaInventarioItemAdicionarDto,
): CampanhaInventarioItemDto | null {
    // Nas outras categorias cada item é um registro próprio.
    if (!CATEGORIAS_EMPILHAVEIS_INVENTARIO.has(dto.categoria)) {
        return null;
    }

    // O primeiro item idêntico.
    for (const item of itens) {
        if (itensInventarioSaoIdenticos(item, dto)) {
            return item;
        }
    }

    return null;
}

/** O item com outra quantidade, campo por campo. */
function comQuantidade(item: CampanhaInventarioItemDto, quantidade: number): CampanhaInventarioItemDto {
    const itemAlterado: CampanhaInventarioItemDto = {
        id: item.id,
        nome: item.nome,
        categoria: item.categoria,
        custo: item.custo,
        peso: item.peso,
        quantidade: quantidade,
        descricao: item.descricao,
        dano: item.dano,
        informacao: item.informacao,
        resistencia: item.resistencia,
        bonus: item.bonus,
        modificacoes: item.modificacoes,
    };

    return itemAlterado;
}

/**
 * Regras de campanha (SYSTEM.SPEC §13/§14): CRUD com o criador virando `MESTRE`, listagem
 * das campanhas de que o usuário é membro, gestão (alterar/excluir) restrita ao mestre,
 * entrada por código de convite (papel `JOGADOR`), regeneração do convite (só mestre) e
 * listagem de membros. Toda a inteligência — incluindo as **permissões** — vive aqui; a
 * service é o único árbitro (proibição #28) e a controller apenas repassa (proibição #2). As
 * queries vêm do `CampanhaRepository` (módulo dono — proibição #23).
 */
@Injectable()
export class CampanhaService {
    constructor(
        private readonly campanhaRepository: CampanhaRepository,
        private readonly campanhaGateway: CampanhaGateway,
        private readonly transactionService: TransactionService,
    ) {}

    /**
     * Cria uma campanha: gera os dois convites únicos (`codigoConvite` de `JOGADOR`,
     * `codigoConviteEspectador` de `ESPECTADOR` — m8-01), persiste a `campanha` e cria o
     * `campanha_membro` do criador com papel `MESTRE`. Uma campanha tem exatamente um mestre
     * no v1 (SYSTEM.SPEC §14). A campanha nasce com as regras do site que a criou, para sempre: quem
     * ainda não alcança a 5.0.0 nem chega aqui (m13-03).
     */
    async criarCampanha(dto: CampanhaCriarDto, usuarioAtivo: JwtPayload): Promise<CampanhaCriadaDto> {
        // O pedido veio com os campos.
        validarEstrutura<CampanhaCriarDto>(dto);

        // Os dois convites, o de jogador e o de espectador.
        const codigoConvite = this.gerarCodigoConvite();
        const codigoConviteEspectador = this.gerarCodigoConvite();

        // A campanha fica com as regras do site que a criou.
        const campanhaInternoCriarDto: CampanhaInternoCriarDto = {
            nome: dto.nome,
            descricao: dto.descricao,
            codigoConvite: codigoConvite,
            codigoConviteEspectador: codigoConviteEspectador,
            motor: recuperarMotorDaRequisicao(),
        };

        // A gravação, já com o criador como mestre.
        const campanhaCriada = await this.gravarCampanha(campanhaInternoCriarDto, usuarioAtivo);

        return campanhaCriada;
    }

    /**
     * Lista as campanhas de que o usuário autenticado é membro (o `usuarioId` vem do JWT via
     * `@ActiveUser()`), com o `papel` dele em cada uma.
     */
    async listarCampanhas(dto: CampanhaListarDto): Promise<CampanhaResumoDto[]> {
        // Só as campanhas da versão das regras do site.
        const campanhaInternoListarDto: CampanhaInternoListarDto = {
            usuarioId: dto.usuarioId,
            motor: recuperarMotorDaRequisicao(),
        };

        const campanhas = await this.campanhaRepository.listarPorUsuario(campanhaInternoListarDto);

        // A Vida máxima da ficha 5.0.0 sai do documento, que não vai para a tela.
        const resumos: CampanhaResumoDto[] = [];

        for (const campanha of campanhas) {
            const resumo = this.resumirCampanha(campanha);

            resumos.push(resumo);
        }

        return resumos;
    }

    /**
     * Recupera uma campanha pelo `id`. Exige que o usuário autenticado seja `MESTRE` ou `JOGADOR`
     * dela — **m8-02**: `ESPECTADOR` é rejeitado (`UnauthorizedAccessException`), porque este
     * recorte inclui código de convite e outros dados de gestão que o papel nunca deveria ver
     * (decisão de produto #4/#5 de `m8-espectadores-campanha`); o espectador usa a projeção
     * dedicada do painel (`CampanhaProjecaoService`). `ResourceNotFoundException` se a campanha
     * não existir. **`P-046`**: `codigoConvite`/`codigoConviteEspectador` só voltam preenchidos
     * para o `MESTRE` — `null` para `JOGADOR`, mesmo recorte de `CampanhaResumoDto`.
     */
    async recuperarCampanha(dto: CampanhaRecuperarDto, usuarioAtivo: JwtPayload): Promise<CampanhaRecuperadaDto> {
        // A campanha, que tem de existir, e o vínculo de quem pede.
        const campanha = await this.recuperarCampanhaExistente(dto);
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.id,
            usuarioId: usuarioAtivo.sub,
        };

        const membro = await this.validarMembro(campanhaMembroInternoRecuperarDto);

        // O espectador usa o painel dele: aqui há convite e dado de gestão.
        if (this.ehEspectador(membro)) {
            throw new UnauthorizedAccessException();
        }

        // O mestre vê tudo.
        if (this.ehMestre(membro)) {
            return campanha;
        }

        // O jogador não vê os convites.
        const campanhaRecuperadaDto: CampanhaRecuperadaDto = {
            id: campanha.id,
            nome: campanha.nome,
            descricao: campanha.descricao,
            codigoConvite: null,
            codigoConviteEspectador: null,
            naBase: campanha.naBase,
            motor: campanha.motor,
        };

        return campanhaRecuperadaDto;
    }

    /**
     * Garante que o usuário é membro ativo da campanha, **qualquer papel** (m8-02) — usado pelo
     * `CampanhaSalaGateway` para autorizar a entrada na sala `campanha:<id>`. Diferente de
     * `recuperarCampanha` (REST, nega `ESPECTADOR` e devolve dados de gestão), aqui o espectador
     * também entra: ele só recebe os broadcasts que o gateway deliberadamente lhe envia (rolagem
     * `PUBLICA`), nunca dados privados — a sala em si não é o gate de conteúdo.
     * `ResourceNotFoundException` se a campanha não existir; `UnauthorizedAccessException` se não
     * for membro.
     */
    async validarAcessoSalaCampanha(
        dto: CampanhaRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CampanhaMembroInternoRecuperadoDto> {
        // A campanha tem de existir.
        await this.recuperarCampanhaExistente(dto);

        // Quem pede é membro, em qualquer papel.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.id,
            usuarioId: usuarioAtivo.sub,
        };

        const membro = await this.validarMembro(campanhaMembroInternoRecuperarDto);

        return membro;
    }

    /**
     * Altera `nome`/`descricao` da campanha — só o mestre pode (SYSTEM.SPEC §14). O `id` vem no
     * DTO (montado pela controller com o `@Param`). `ResourceNotFoundException` se a campanha
     * não existir; `UnauthorizedAccessException` se o autor não for o mestre.
     */
    async alterarCampanha(dto: CampanhaInternoAlterarDto, usuarioAtivo: JwtPayload): Promise<CampanhaAlteradaDto> {
        // O pedido veio com os campos.
        validarEstrutura<CampanhaInternoAlterarDto>(dto);

        // A campanha tem de existir.
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: dto.id,
        };

        await this.recuperarCampanhaExistente(campanhaRecuperarDto);

        // Só o mestre altera.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.id,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarMestre(campanhaMembroInternoRecuperarDto);

        // A gravação.
        const campanhaAlterada = await this.campanhaRepository.alterarCampanha(dto);

        return campanhaAlterada;
    }

    /**
     * Exclui a campanha (soft delete) — só o mestre pode (SYSTEM.SPEC §14).
     * `ResourceNotFoundException` se a campanha não existir; `UnauthorizedAccessException` se o
     * autor não for o mestre.
     */
    async excluirCampanha(dto: CampanhaExcluirDto, usuarioAtivo: JwtPayload): Promise<void> {
        // A campanha tem de existir.
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: dto.id,
        };

        await this.recuperarCampanhaExistente(campanhaRecuperarDto);

        // Só o mestre exclui.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.id,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarMestre(campanhaMembroInternoRecuperarDto);

        // A exclusão, por soft delete.
        await this.campanhaRepository.excluirCampanha(dto);
    }

    /**
     * Faz o usuário autenticado ingressar numa campanha informando um `codigoConvite` — **m8-02**:
     * o mesmo campo aceita tanto o convite de `JOGADOR` quanto o de `ESPECTADOR`; o repositório
     * resolve qual dos dois bateu e devolve o papel correspondente
     * (`recuperarPorCodigoConviteOuEspectador`), nunca o cliente. Código inexistente/inválido →
     * `ResourceNotFoundException`; usuário que já é membro (com **qualquer** papel, inclusive
     * quando o código informado corresponderia a um papel diferente do atual — sem autoelevação
     * nem autorrebaixamento por convite, decisão de produto #3) → `BusinessException`, respeitando
     * o índice único `uix_campanha_membro_campanha_usuario_ativo`.
     */
    async entrarCampanha(dto: CampanhaEntrarDto, usuarioAtivo: JwtPayload): Promise<CampanhaEntradaDto> {
        // O pedido veio com os campos.
        validarEstrutura<CampanhaEntrarDto>(dto);

        // O convite leva a uma campanha deste site.
        const campanhaConviteRecuperarDto: CampanhaConviteRecuperarDto = {
            codigoConvite: dto.codigoConvite,
        };

        const campanha = await this.campanhaRepository.recuperarPorCodigoConviteOuEspectador(
            campanhaConviteRecuperarDto,
        );

        if (!campanha) {
            throw new ResourceNotFoundException(NOME_CAMPANHA);
        }

        validarMotorDoConvite(campanha);

        // Quem já é membro não entra de novo.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: campanha.id,
            usuarioId: usuarioAtivo.sub,
        };

        const membroExistente = await this.campanhaRepository.recuperarMembro(campanhaMembroInternoRecuperarDto);

        if (membroExistente) {
            throw new BusinessException("Você já é membro desta campanha");
        }

        // O vínculo, e o aviso à sala.
        const campanhaMembroInternoCriarDto: CampanhaMembroInternoCriarDto = {
            campanhaId: campanha.id,
            usuarioId: usuarioAtivo.sub,
            papel: campanha.papel,
        };

        await this.campanhaRepository.criarMembro(campanhaMembroInternoCriarDto);

        const campanhaMembroEntradaDto: CampanhaMembroEntradaDto = {
            campanhaId: campanha.id,
            usuarioId: usuarioAtivo.sub,
        };

        this.campanhaGateway.emitirMembroEntrou(campanhaMembroEntradaDto);

        const campanhaEntradaDto: CampanhaEntradaDto = {
            id: campanha.id,
            nome: campanha.nome,
            descricao: campanha.descricao,
            papel: campanha.papel,
        };

        return campanhaEntradaDto;
    }

    /**
     * Regenera o `codigoConvite` da campanha — só o mestre pode (SYSTEM.SPEC §14). Gera um novo
     * código único e invalida o anterior (o antigo deixa de resolver para a campanha). O `id`
     * vem no DTO (montado pela controller com o `@Param`). `ResourceNotFoundException` se a
     * campanha não existir; `UnauthorizedAccessException` se o autor não for o mestre.
     */
    async regenerarConvite(
        dto: CampanhaConviteRegenerarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CampanhaConviteRegeneradoDto> {
        // A campanha tem de existir.
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: dto.id,
        };

        await this.recuperarCampanhaExistente(campanhaRecuperarDto);

        // Só o mestre troca o convite.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.id,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarMestre(campanhaMembroInternoRecuperarDto);

        // O código novo invalida o anterior.
        const codigoConvite = this.gerarCodigoConvite();
        const campanhaConviteInternoAlterarDto: CampanhaConviteInternoAlterarDto = {
            id: dto.id,
            codigoConvite: codigoConvite,
        };

        const conviteRegenerado = await this.campanhaRepository.alterarConvite(campanhaConviteInternoAlterarDto);

        return conviteRegenerado;
    }

    /**
     * Regenera o `codigoConviteEspectador` da campanha (m8-02) — mesma regra de `regenerarConvite`,
     * para o segundo convite: só o mestre pode, gera um código novo e invalida o anterior, sem
     * afetar o convite de `JOGADOR`. `ResourceNotFoundException` se a campanha não existir;
     * `UnauthorizedAccessException` se o autor não for o mestre.
     */
    async regenerarConviteEspectador(
        dto: CampanhaConviteEspectadorRegenerarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CampanhaConviteEspectadorRegeneradoDto> {
        // A campanha tem de existir.
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: dto.id,
        };

        await this.recuperarCampanhaExistente(campanhaRecuperarDto);

        // Só o mestre troca o convite.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.id,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarMestre(campanhaMembroInternoRecuperarDto);

        // O código novo invalida o anterior, e o convite de jogador continua valendo.
        const codigoConvite = this.gerarCodigoConvite();
        const campanhaConviteEspectadorInternoAlterarDto: CampanhaConviteEspectadorInternoAlterarDto = {
            id: dto.id,
            codigoConviteEspectador: codigoConvite,
        };

        const conviteRegenerado = await this.campanhaRepository.alterarConviteEspectador(
            campanhaConviteEspectadorInternoAlterarDto,
        );

        return conviteRegenerado;
    }

    /**
     * Altera o papel de um membro entre `JOGADOR` e `ESPECTADOR` (m8-02, decisão de produto #3) —
     * só o mestre pode (gate `validarMestre`, único árbitro — proibição #28). Não pode alterar a si
     * mesmo (o único mestre da campanha — `BusinessException`); o alvo não pode ser o mestre
     * (defensivo: por invariante, só o próprio requisitante poderia ser, já barrado acima). Para
     * promover um espectador a mestre, o mestre primeiro o torna `JOGADOR` por aqui e só depois usa
     * `transferirMestre` (que rejeita alvo `ESPECTADOR`). `ResourceNotFoundException` se a campanha
     * ou o membro-alvo não existirem. Emite `campanha:membro-papel-alterado` após persistir, para os
     * clientes recarregarem os dados de membro.
     */
    async alterarPapelMembro(
        dto: CampanhaMembroPapelAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CampanhaMembroPapelAlteradoDto> {
        // O pedido veio com os campos.
        validarEstrutura<CampanhaMembroPapelAlterarDto>(dto);

        // Só o mestre, numa campanha que existe.
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: dto.id,
        };

        await this.recuperarCampanhaExistente(campanhaRecuperarDto);

        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.id,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarMestre(campanhaMembroInternoRecuperarDto);

        // O alvo é outro membro, que não é o mestre.
        if (dto.usuarioId === usuarioAtivo.sub) {
            throw new BusinessException(
                "O mestre não pode alterar o próprio papel; transfira o papel de mestre ou exclua a campanha",
            );
        }

        const campanhaMembroAlvoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.id,
            usuarioId: dto.usuarioId,
        };

        const membroAlvo = await this.campanhaRepository.recuperarMembro(campanhaMembroAlvoRecuperarDto);

        if (!membroAlvo) {
            throw new ResourceNotFoundException(NOME_MEMBRO);
        }

        if (this.ehMestre(membroAlvo)) {
            throw new BusinessException("O mestre da campanha não tem o papel alterado por esta ação");
        }

        // A gravação, o aviso e as salas do alvo.
        const campanhaMembroPapelInternoAlterarDto: CampanhaMembroPapelInternoAlterarDto = {
            campanhaId: dto.id,
            usuarioId: dto.usuarioId,
            papel: dto.papel,
        };

        const papelAlterado = await this.campanhaRepository.alterarPapelMembro(campanhaMembroPapelInternoAlterarDto);

        this.campanhaGateway.emitirPapelMembroAlterado(papelAlterado);

        const campanhaMembroSalasRecalibrarDto: CampanhaMembroSalasRecalibrarDto = {
            campanhaId: papelAlterado.campanhaId,
            usuarioId: papelAlterado.usuarioId,
            papel: papelAlterado.papel,
        };

        await this.campanhaGateway.recalibrarSalasCampanhaUsuario(campanhaMembroSalasRecalibrarDto);

        return papelAlterado;
    }

    /**
     * Lista os membros da campanha (nome/papel/fichas — m3-65). Visível a `MESTRE`/`JOGADOR` — m8-02:
     * `ESPECTADOR` é rejeitado (`UnauthorizedAccessException`), pela mesma decisão de produto #4 de
     * `recuperarCampanha` ("nunca vê... membros"). Resolve o papel do requisitante via
     * `recuperarMembro` (precisa dele de qualquer forma, pra decidir `acessoCompleto`/carteirinha no
     * repositório). `ResourceNotFoundException` se a campanha não existir;
     * `UnauthorizedAccessException` se o autor não for membro ou for `ESPECTADOR`.
     */
    async listarMembros(
        dto: CampanhaMembrosListarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CampanhaMembroResumoDto[]> {
        // A campanha, que tem de existir, e o vínculo de quem pede.
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: dto.campanhaId,
        };

        const campanha = await this.recuperarCampanhaExistente(campanhaRecuperarDto);
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const membroAtivo = await this.campanhaRepository.recuperarMembro(campanhaMembroInternoRecuperarDto);

        if (!membroAtivo || this.ehEspectador(membroAtivo)) {
            throw new UnauthorizedAccessException();
        }

        // Os membros como ele os vê.
        const campanhaMembrosAlvoListarDto: CampanhaMembrosAlvoListarDto = {
            campanhaId: dto.campanhaId,
            usuarioAtivoId: usuarioAtivo.sub,
            usuarioAtivoEhMestre: this.ehMestre(membroAtivo),
            motor: campanha.motor,
        };

        const membros = await this.listarMembrosComoAlvo(campanhaMembrosAlvoListarDto);

        return membros;
    }

    /**
     * Os membros como alguém os vê, sem conferir permissão: quem chama já decidiu o recorte (a prévia de
     * jogador e o painel do espectador, em `campanha-projecao`). O documento da ficha 5.0.0, que o
     * repositório traz para o motor ler, nunca sai daqui.
     */
    async listarMembrosComoAlvo(dto: CampanhaMembrosAlvoListarDto): Promise<CampanhaMembroResumoDto[]> {
        // Os membros e as fichas, no recorte que o banco faz.
        const campanhaMembrosInternoListarDto: CampanhaMembrosInternoListarDto = {
            campanhaId: dto.campanhaId,
            usuarioAtivoId: dto.usuarioAtivoId,
            usuarioAtivoEhMestre: dto.usuarioAtivoEhMestre,
        };

        const membros = await this.campanhaRepository.listarMembros(campanhaMembrosInternoListarDto);

        // O motor da campanha, que sabe ler o documento da ficha.
        const motorRegras = obterMotorDoRegistro(dto);

        // Cada membro com as fichas resumidas, sem levar o documento.
        const resumos: CampanhaMembroResumoDto[] = [];

        for (const membro of membros) {
            const fichas: CampanhaMembroFichaResumoDto[] = [];

            for (const ficha of membro.fichas) {
                // Da ficha 5.0.0, a classe e as condições saem do documento.
                const doDocumento =
                    ficha.dadosMotor && motorRegras.resumirAgenteEmJogo
                        ? motorRegras.resumirAgenteEmJogo(ficha.dadosMotor)
                        : null;
                const campanhaMembroFichaResumoDto: CampanhaMembroFichaResumoDto = {
                    id: ficha.id,
                    updatedDate: ficha.updatedDate,
                    nome: ficha.nome,
                    classe: doDocumento ? doDocumento.classe : ficha.classe,
                    arquetipo: doDocumento ? doDocumento.arquetipo : ficha.arquetipo,
                    imagemUrl: ficha.imagemUrl,
                    cor: ficha.cor,
                    acessoCompleto: ficha.acessoCompleto,
                    morrendo: doDocumento ? doDocumento.morrendo : ficha.morrendo,
                    machucado: doDocumento ? doDocumento.machucado : ficha.machucado,
                    inconsciente: doDocumento ? doDocumento.inconsciente : ficha.inconsciente,
                };

                fichas.push(campanhaMembroFichaResumoDto);
            }

            const campanhaMembroResumoDto: CampanhaMembroResumoDto = {
                usuarioId: membro.usuarioId,
                nome: membro.nome,
                papel: membro.papel,
                fichas: fichas,
            };

            resumos.push(campanhaMembroResumoDto);
        }

        return resumos;
    }

    /**
     * Gate único do inventário de esquadrão (proibição #28 — árbitro único desta regra, chamado
     * também pelo módulo `ficha` nas rotas de transferência): exige que o usuário seja `MESTRE` ou
     * `JOGADOR` da campanha — **m8-02**: `ESPECTADOR` é sempre rejeitado, mesmo sendo membro (o
     * inventário de esquadrão é conteúdo de jogo, fora do escopo do papel — decisão de produto #4).
     * `JOGADOR` exige `naBase = true` (o Mestre sempre acessa, mesmo Em Missão). Devolve a campanha
     * (quem chama já precisa dela, evita reconsultar). `ResourceNotFoundException` se a campanha não
     * existir; `UnauthorizedAccessException` se não for membro, se for espectador, ou se for jogador
     * com a campanha Em Missão.
     */
    async validarAcessoInventario(dto: CampanhaMembroInternoRecuperarDto): Promise<CampanhaRecuperadaDto> {
        // A campanha tem de existir.
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: dto.campanhaId,
        };

        const campanha = await this.recuperarCampanhaExistente(campanhaRecuperarDto);

        // O espectador não alcança o inventário, que é conteúdo de jogo.
        const membro = await this.campanhaRepository.recuperarMembro(dto);

        if (!membro || this.ehEspectador(membro)) {
            throw new UnauthorizedAccessException();
        }

        // O jogador só mexe com o esquadrão na Base.
        if (this.ehJogador(membro) && !campanha.naBase) {
            throw new UnauthorizedAccessException(
                "Inventário de esquadrão só pode ser acessado enquanto a campanha está na Base da Fundação",
            );
        }

        return campanha;
    }

    /**
     * Valida somente a leitura do inventário de esquadrão: `MESTRE`/`JOGADOR` podem consultá-lo —
     * `ESPECTADOR` é rejeitado (m8-02, mesma decisão de produto #4 de `validarAcessoInventario`).
     */
    async validarLeituraInventario(dto: CampanhaMembroInternoRecuperarDto): Promise<CampanhaRecuperadaDto> {
        // A campanha tem de existir.
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: dto.campanhaId,
        };

        const campanha = await this.recuperarCampanhaExistente(campanhaRecuperarDto);

        // Mestre e jogador leem, mesmo Em Missão.
        const membro = await this.campanhaRepository.recuperarMembro(dto);

        if (!membro || this.ehEspectador(membro)) {
            throw new UnauthorizedAccessException();
        }

        return campanha;
    }

    /** Lista os itens do inventário de esquadrão para qualquer membro, inclusive Em Missão. */
    async listarInventario(
        dto: CampanhaInventarioRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CampanhaInventarioDto> {
        // Quem pede pode ler o inventário.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarLeituraInventario(campanhaMembroInternoRecuperarDto);

        // Os itens de hoje.
        const itens = await this.campanhaRepository.recuperarInventario(dto);
        const campanhaInventarioDto: CampanhaInventarioDto = {
            itens: itens,
        };

        return campanhaInventarioDto;
    }

    /** Adiciona item; Operacional/Medicinal idêntico incrementa o stack existente. */
    async adicionarItemInventario(
        dto: CampanhaInventarioItemAdicionarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CampanhaInventarioDto> {
        // O pedido veio com os campos.
        validarEstrutura<CampanhaInventarioItemAdicionarDto>(dto);

        // Os itens de hoje, para quem pode mexer neles.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarAcessoInventario(campanhaMembroInternoRecuperarDto);

        const campanhaInventarioRecuperarDto: CampanhaInventarioRecuperarDto = {
            campanhaId: dto.campanhaId,
        };

        const itensAtuais = await this.campanhaRepository.recuperarInventario(campanhaInventarioRecuperarDto);

        // Entra no stack idêntico, ou como item novo.
        const itemEmpilhavel = localizarItemEmpilhavel(itensAtuais, dto);
        const itensNovos: CampanhaInventarioItemDto[] = [];

        for (const item of itensAtuais) {
            const ehOStack = itemEmpilhavel !== null && item.id === itemEmpilhavel.id;
            const itemGravado = ehOStack ? comQuantidade(item, item.quantidade + dto.quantidade) : item;

            itensNovos.push(itemGravado);
        }

        // Sem stack idêntico, o item entra com id próprio.
        if (!itemEmpilhavel) {
            const campanhaInventarioItemDto: CampanhaInventarioItemDto = {
                id: randomUUID(),
                nome: dto.nome,
                categoria: dto.categoria,
                custo: dto.custo,
                peso: dto.peso,
                quantidade: dto.quantidade,
                descricao: dto.descricao,
                dano: dto.dano,
                informacao: dto.informacao,
                resistencia: dto.resistencia,
                bonus: dto.bonus,
                modificacoes: dto.modificacoes?.length ? dto.modificacoes : undefined,
            };

            itensNovos.push(campanhaInventarioItemDto);
        }

        // A lista inteira é regravada.
        const campanhaInventarioInternoAlterarDto: CampanhaInventarioInternoAlterarDto = {
            campanhaId: dto.campanhaId,
            itens: itensNovos,
        };

        const inventarioAlterado = await this.gravarInventario(campanhaInventarioInternoAlterarDto);

        return inventarioAlterado;
    }

    /**
     * Altera nome/custo/peso/descrição de um item existente — respeita o gate. Campos mecânicos
     * (categoria, dano, informação, resistência, bônus), quantidade e modificações permanecem
     * intocados, mesmo recorte do editor análogo na ficha (`FichaInventario.confirmarEdicaoItem`).
     */
    async alterarItemInventario(
        dto: CampanhaInventarioItemAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CampanhaInventarioDto> {
        // O pedido veio com os campos.
        validarEstrutura<CampanhaInventarioItemAlterarDto>(dto);

        // Os itens de hoje, e o item pedido entre eles.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarAcessoInventario(campanhaMembroInternoRecuperarDto);

        const campanhaInventarioRecuperarDto: CampanhaInventarioRecuperarDto = {
            campanhaId: dto.campanhaId,
        };

        const itensAtuais = await this.campanhaRepository.recuperarInventario(campanhaInventarioRecuperarDto);

        // No item pedido mudam nome, custo, peso e descrição; a mecânica e a quantidade ficam.
        const itensNovos: CampanhaInventarioItemDto[] = [];
        let encontrado = false;

        for (const item of itensAtuais) {
            if (item.id !== dto.itemId) {
                itensNovos.push(item);
                continue;
            }

            const campanhaInventarioItemDto: CampanhaInventarioItemDto = {
                id: item.id,
                nome: dto.nome,
                categoria: item.categoria,
                custo: dto.custo,
                peso: dto.peso,
                quantidade: item.quantidade,
                descricao: dto.descricao ? dto.descricao : undefined,
                dano: item.dano,
                informacao: item.informacao,
                resistencia: item.resistencia,
                bonus: item.bonus,
                modificacoes: item.modificacoes,
            };

            itensNovos.push(campanhaInventarioItemDto);
            encontrado = true;
        }

        // O item tem de estar no inventário.
        if (!encontrado) {
            throw new ResourceNotFoundException(NOME_ITEM_INVENTARIO);
        }

        // A lista inteira é regravada.
        const campanhaInventarioInternoAlterarDto: CampanhaInventarioInternoAlterarDto = {
            campanhaId: dto.campanhaId,
            itens: itensNovos,
        };

        const inventarioAlterado = await this.gravarInventario(campanhaInventarioInternoAlterarDto);

        return inventarioAlterado;
    }

    /** Remove um item inteiro do inventário de esquadrão — respeita o gate. */
    async removerItemInventario(
        dto: CampanhaInventarioItemRemoverDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CampanhaInventarioDto> {
        // Os itens de hoje, para quem pode mexer neles.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarAcessoInventario(campanhaMembroInternoRecuperarDto);

        const campanhaInventarioRecuperarDto: CampanhaInventarioRecuperarDto = {
            campanhaId: dto.campanhaId,
        };

        const itensAtuais = await this.campanhaRepository.recuperarInventario(campanhaInventarioRecuperarDto);

        // Ficam todos, menos o pedido.
        const itensNovos: CampanhaInventarioItemDto[] = [];

        for (const item of itensAtuais) {
            if (item.id !== dto.itemId) {
                itensNovos.push(item);
            }
        }

        // O item tem de estar no inventário.
        if (itensNovos.length === itensAtuais.length) {
            throw new ResourceNotFoundException(NOME_ITEM_INVENTARIO);
        }

        // A lista inteira é regravada.
        const campanhaInventarioInternoAlterarDto: CampanhaInventarioInternoAlterarDto = {
            campanhaId: dto.campanhaId,
            itens: itensNovos,
        };

        const inventarioAlterado = await this.gravarInventario(campanhaInventarioInternoAlterarDto);

        return inventarioAlterado;
    }

    /**
     * Ajusta a quantidade de um item por delta (stepper +/-1, mesmo padrão de Vida/Energia da
     * ficha) — respeita o gate. Quantidade que chega a `<= 0` remove o item.
     */
    async ajustarQuantidadeItemInventario(
        dto: CampanhaInventarioItemQuantidadeAjustarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CampanhaInventarioDto> {
        // O pedido veio com os campos.
        validarEstrutura<CampanhaInventarioItemQuantidadeAjustarDto>(dto);

        // Os itens de hoje, para quem pode mexer neles.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarAcessoInventario(campanhaMembroInternoRecuperarDto);

        const campanhaInventarioRecuperarDto: CampanhaInventarioRecuperarDto = {
            campanhaId: dto.campanhaId,
        };

        const itensAtuais = await this.campanhaRepository.recuperarInventario(campanhaInventarioRecuperarDto);

        // O delta entra no item pedido, e o que chega a zero sai da lista.
        const itensNovos: CampanhaInventarioItemDto[] = [];
        let encontrado = false;

        for (const item of itensAtuais) {
            if (item.id !== dto.itemId) {
                itensNovos.push(item);
                continue;
            }

            const novaQuantidade = item.quantidade + dto.delta;
            encontrado = true;

            if (!(novaQuantidade <= 0)) {
                const itemAjustado = comQuantidade(item, novaQuantidade);

                itensNovos.push(itemAjustado);
            }
        }

        // O item tem de estar no inventário.
        if (!encontrado) {
            throw new ResourceNotFoundException(NOME_ITEM_INVENTARIO);
        }

        // A lista inteira é regravada.
        const campanhaInventarioInternoAlterarDto: CampanhaInventarioInternoAlterarDto = {
            campanhaId: dto.campanhaId,
            itens: itensNovos,
        };

        const inventarioAlterado = await this.gravarInventario(campanhaInventarioInternoAlterarDto);

        return inventarioAlterado;
    }

    /**
     * Remove um jogador da campanha (soft delete do `campanha_membro`) — só o mestre pode (§14,
     * gate `validarMestre`, único árbitro — proibição #28). O mestre **não** pode remover a si
     * mesmo (deixaria a campanha sem mestre) → `BusinessException` (transfira o papel ou exclua a
     * campanha). Campanha inexistente ou membro-alvo inexistente → `ResourceNotFoundException`.
     */
    async removerMembro(
        dto: CampanhaMembroRemoverDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CampanhaMembroRemovidoDto> {
        // Só o mestre, numa campanha que existe.
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: dto.id,
        };

        await this.recuperarCampanhaExistente(campanhaRecuperarDto);

        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.id,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarMestre(campanhaMembroInternoRecuperarDto);

        // O alvo é outro membro.
        if (dto.usuarioId === usuarioAtivo.sub) {
            throw new BusinessException(
                "O mestre não pode remover a si mesmo; transfira o papel de mestre ou exclua a campanha",
            );
        }

        const campanhaMembroAlvoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.id,
            usuarioId: dto.usuarioId,
        };

        const membroAlvo = await this.campanhaRepository.recuperarMembro(campanhaMembroAlvoRecuperarDto);

        if (!membroAlvo) {
            throw new ResourceNotFoundException(NOME_MEMBRO);
        }

        // A remoção, e as salas que ele perde.
        const campanhaMembroInternoRemoverDto: CampanhaMembroInternoRemoverDto = {
            campanhaId: dto.id,
            usuarioId: dto.usuarioId,
        };

        await this.campanhaRepository.removerMembro(campanhaMembroInternoRemoverDto);

        const campanhaMembroSalasRecalibrarDto: CampanhaMembroSalasRecalibrarDto = {
            campanhaId: dto.id,
            usuarioId: dto.usuarioId,
            papel: null,
        };

        await this.campanhaGateway.recalibrarSalasCampanhaUsuario(campanhaMembroSalasRecalibrarDto);

        const campanhaMembroRemovidoDto: CampanhaMembroRemovidoDto = {
            campanhaId: dto.id,
            usuarioId: dto.usuarioId,
        };

        return campanhaMembroRemovidoDto;
    }

    /**
     * Transfere o papel de mestre para outro membro — só o mestre atual pode (§14, gate
     * `validarMestre`). Promove o `novoMestreUsuarioId` (que deve ser membro `JOGADOR`) a
     * `MESTRE` e rebaixa o mestre atual a `JOGADOR`, **atomicamente**, mantendo exatamente um
     * mestre. **m8-02**: um `ESPECTADOR` nunca vira mestre por aqui — o mestre precisa primeiro
     * usar `alterarPapelMembro` pra torná-lo `JOGADOR` (decisão de produto #3: "para promover
     * alguém a mestre, primeiro o torna jogador"). Campanha inexistente / alvo não-membro →
     * `ResourceNotFoundException`; alvo = o próprio mestre, alvo já `MESTRE` ou alvo `ESPECTADOR` →
     * `BusinessException`.
     */
    async transferirMestre(
        dto: CampanhaMestreTransferirDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CampanhaMestreTransferidoDto> {
        // O pedido veio com os campos.
        validarEstrutura<CampanhaMestreTransferirDto>(dto);

        // Só o mestre, numa campanha que existe.
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: dto.id,
        };

        await this.recuperarCampanhaExistente(campanhaRecuperarDto);

        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.id,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarMestre(campanhaMembroInternoRecuperarDto);

        // O alvo é um jogador da campanha.
        if (dto.novoMestreUsuarioId === usuarioAtivo.sub) {
            throw new BusinessException("Você já é o mestre desta campanha");
        }

        const campanhaMembroAlvoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.id,
            usuarioId: dto.novoMestreUsuarioId,
        };

        const membroAlvo = await this.campanhaRepository.recuperarMembro(campanhaMembroAlvoRecuperarDto);

        if (!membroAlvo) {
            throw new ResourceNotFoundException(NOME_MEMBRO);
        }

        if (this.ehMestre(membroAlvo)) {
            throw new BusinessException("O usuário indicado já é o mestre desta campanha");
        }

        if (!this.ehJogador(membroAlvo)) {
            throw new BusinessException(
                "Só um jogador pode ser promovido a mestre; torne o espectador jogador primeiro",
            );
        }

        // A troca, e as salas dos dois.
        const campanhaMestreInternoTransferirDto: CampanhaMestreInternoTransferirDto = {
            campanhaId: dto.id,
            mestreAtualUsuarioId: usuarioAtivo.sub,
            novoMestreUsuarioId: dto.novoMestreUsuarioId,
        };

        await this.campanhaRepository.transferirMestre(campanhaMestreInternoTransferirDto);

        const salasDoAnteriorRecalibrarDto: CampanhaMembroSalasRecalibrarDto = {
            campanhaId: dto.id,
            usuarioId: usuarioAtivo.sub,
            papel: TipoCampanhaMembroPapelEnum.JOGADOR,
        };
        const salasDoNovoRecalibrarDto: CampanhaMembroSalasRecalibrarDto = {
            campanhaId: dto.id,
            usuarioId: dto.novoMestreUsuarioId,
            papel: TipoCampanhaMembroPapelEnum.MESTRE,
        };

        await Promise.all([
            this.campanhaGateway.recalibrarSalasCampanhaUsuario(salasDoAnteriorRecalibrarDto),
            this.campanhaGateway.recalibrarSalasCampanhaUsuario(salasDoNovoRecalibrarDto),
        ]);

        const campanhaMestreTransferidoDto: CampanhaMestreTransferidoDto = {
            campanhaId: dto.id,
            mestreAnteriorUsuarioId: usuarioAtivo.sub,
            novoMestreUsuarioId: dto.novoMestreUsuarioId,
        };

        return campanhaMestreTransferidoDto;
    }

    /**
     * Altera o estado "Na Base"/"Em Missão" da campanha — só o mestre pode (gate `validarMestre`,
     * único árbitro — proibição #28). Gateia o acesso ao inventário de esquadrão: `naBase = false`
     * bloqueia jogadores em todas as rotas de `§ inventário`, o mestre sempre acessa.
     * `ResourceNotFoundException` se a campanha não existir; `UnauthorizedAccessException` se o
     * autor não for o mestre.
     */
    async alterarEstado(
        dto: CampanhaEstadoAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CampanhaEstadoAlteradaDto> {
        // O pedido veio com os campos.
        validarEstrutura<CampanhaEstadoAlterarDto>(dto);

        // A campanha tem de existir.
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: dto.id,
        };

        await this.recuperarCampanhaExistente(campanhaRecuperarDto);

        // Só o mestre muda entre Base e Missão.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.id,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarMestre(campanhaMembroInternoRecuperarDto);

        // A gravação, e o aviso à sala.
        const estadoAlterado = await this.campanhaRepository.alterarEstado(dto);

        this.campanhaGateway.emitirEstadoAlterado(estadoAlterado);

        return estadoAlterado;
    }

    /**
     * Garante que o usuário é membro da campanha, **qualquer papel** (mestre, jogador ou
     * espectador) — do contrário lança `UnauthorizedAccessException`. Devolve o vínculo (com o
     * `papel`) porque toda chamada precisa dele de qualquer forma para decidir a permissão
     * específica (m8-02 — é a base dos predicados `ehMestre`/`ehJogador`/`ehEspectador`).
     */
    async validarMembro(dto: CampanhaMembroInternoRecuperarDto): Promise<CampanhaMembroInternoRecuperadoDto> {
        // O vínculo de quem pede.
        const membro = await this.campanhaRepository.recuperarMembro(dto);

        // Sem vínculo, sem acesso.
        if (!membro) {
            throw new UnauthorizedAccessException();
        }

        return membro;
    }

    /**
     * Predicados de papel de campanha (m8-02) — centralizados aqui para que `ficha`, `rolagem` e
     * `pagina-caderno` nunca comparem `papel === TipoCampanhaMembroPapelEnum.X` por conta própria;
     * todos reusam estes três métodos (injetando `CampanhaService`), evitando `if` equivalente
     * espalhado pelos outros módulos (entregável 3 de `m8-02-backend-permissoes-projecoes`).
     */
    ehMestre(dto: CampanhaPapelConferirDto): boolean {
        const ehMestre = dto.papel === TipoCampanhaMembroPapelEnum.MESTRE;

        return ehMestre;
    }

    /** V. `ehMestre`. */
    ehJogador(dto: CampanhaPapelConferirDto): boolean {
        const ehJogador = dto.papel === TipoCampanhaMembroPapelEnum.JOGADOR;

        return ehJogador;
    }

    /** V. `ehMestre`. */
    ehEspectador(dto: CampanhaPapelConferirDto): boolean {
        const ehEspectador = dto.papel === TipoCampanhaMembroPapelEnum.ESPECTADOR;

        return ehEspectador;
    }

    /** A campanha e o vínculo do criador como mestre nascem juntos. */
    @Transactional()
    private async gravarCampanha(
        dto: CampanhaInternoCriarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CampanhaCriadaDto> {
        // A campanha.
        const campanhaCriada = await this.campanhaRepository.criarCampanha(dto);

        // O criador entra como o mestre dela.
        const campanhaMembroInternoCriarDto: CampanhaMembroInternoCriarDto = {
            campanhaId: campanhaCriada.id,
            usuarioId: usuarioAtivo.sub,
            papel: TipoCampanhaMembroPapelEnum.MESTRE,
        };

        await this.campanhaRepository.criarMembro(campanhaMembroInternoCriarDto);

        return campanhaCriada;
    }

    private async gravarInventario(dto: CampanhaInventarioInternoAlterarDto): Promise<CampanhaInventarioDto> {
        // A gravação.
        const inventarioAlterado = await this.campanhaRepository.alterarInventario(dto);

        // O aviso à sala.
        const campanhaInventarioAlteradoDto: CampanhaInventarioAlteradoDto = {
            campanhaId: dto.campanhaId,
        };

        this.campanhaGateway.emitirInventarioAlterado(campanhaInventarioAlteradoDto);

        return inventarioAlterado;
    }

    private async recuperarCampanhaExistente(dto: CampanhaRecuperarDto): Promise<CampanhaRecuperadaDto> {
        // A campanha, que tem de existir.
        const campanha = await this.campanhaRepository.recuperarPorId(dto);

        if (!campanha) {
            throw new ResourceNotFoundException(NOME_CAMPANHA);
        }

        return campanha;
    }

    /** A campanha da listagem, com a Vida máxima calculada quando ela vem do documento. */
    private resumirCampanha(campanha: CampanhaInternoResumoDto): CampanhaResumoDto {
        // A ficha 5.0.0 não guarda a Vida máxima: o motor a calcula do documento.
        let minhaFichaResumo = campanha.minhaFichaResumo;

        if (minhaFichaResumo && campanha.minhaFichaDadosMotor) {
            const motorRegras = obterMotorDoRegistro(campanha);
            const vidaMaxima =
                motorRegras.resumirAgenteEmJogo?.(campanha.minhaFichaDadosMotor).vidaMaxima ?? null;

            minhaFichaResumo = {
                nome: minhaFichaResumo.nome,
                vidaAtual: minhaFichaResumo.vidaAtual,
                vidaMaxima: vidaMaxima,
            };
        }

        // O documento fica de fora do que vai para a tela.
        const campanhaResumoDto: CampanhaResumoDto = {
            id: campanha.id,
            nome: campanha.nome,
            descricao: campanha.descricao,
            motor: campanha.motor,
            papel: campanha.papel,
            totalMembros: campanha.totalMembros,
            totalFichas: campanha.totalFichas,
            temFichaCritica: campanha.temFichaCritica,
            fichaCriticaNome: campanha.fichaCriticaNome,
            minhaFichaResumo: minhaFichaResumo,
            codigoConvite: campanha.codigoConvite,
            codigoConviteEspectador: campanha.codigoConviteEspectador,
            alteradoEm: campanha.alteradoEm,
        };

        return campanhaResumoDto;
    }

    /**
     * Gera um código de convite aleatório (alfabeto sem caracteres ambíguos). A unicidade entre
     * campanhas ativas é garantida pelo índice único parcial `uix_campanha_codigo_convite_ativo`.
     */
    private gerarCodigoConvite(): string {
        // Um byte aleatório escolhe cada caractere do alfabeto.
        const bytes = randomBytes(TAMANHO_CONVITE);
        let codigo = "";

        for (let indice = 0; indice < TAMANHO_CONVITE; indice += 1) {
            codigo += ALFABETO_CONVITE[bytes[indice] % ALFABETO_CONVITE.length];
        }

        return codigo;
    }

    /**
     * Garante que o usuário é o mestre da campanha — do contrário lança
     * `UnauthorizedAccessException`. Gate da gestão de campanha (alterar/excluir — §14).
     */
    private async validarMestre(dto: CampanhaMembroInternoRecuperarDto): Promise<void> {
        // O vínculo tem de existir e ser de mestre.
        const membro = await this.campanhaRepository.recuperarMembro(dto);

        if (!membro || !this.ehMestre(membro)) {
            throw new UnauthorizedAccessException();
        }
    }
}
