import { Inject, Injectable } from "@nestjs/common";
import type {
    CampanhaInventarioAlteradoDto,
    CampanhaInventarioInternoAlterarDto,
    CampanhaInventarioRecuperarDto,
    CampanhaMembroInternoRecuperadoDto,
    CampanhaMembroInternoRecuperarDto,
} from "@contratados-rpg/shared/dtos/campanha";
import type {
    FichaAcervoInternoListarDto,
    FichaAcervoListarDto,
    FichaAcessoConcederDto,
    FichaAcessoConcedidoDto,
    FichaAcessoInternoRecuperarDto,
    FichaAcessoMotorConferirDto,
    FichaAcessoResumoDto,
    FichaAcessoRevogadoDto,
    FichaAcessoRevogarDto,
    FichaAcessosListarDto,
    FichaAlteradaDto,
    FichaAlvoListarDto,
    FichaCampanhaAtribuidaDto,
    FichaCampanhaInternoAtribuirDto,
    FichaCampanhaRecortesAlteradosDto,
    FichaCampanhaRemovidaDto,
    FichaComPermissaoRecuperadaDto,
    FichaCombateSincronizarDto,
    FichaCriadaDto,
    FichaCriarDto,
    FichaCriaturaAlteradaDto,
    FichaCriaturaCriadaDto,
    FichaCriaturaCriarDto,
    FichaCriaturaInternoAlterarDto,
    FichaCriaturaRecuperadaDto,
    FichaCriaturaRecuperarDto,
    FichaCriaturaVitalidadeInternoAlterarDto,
    FichaDuplicarDto,
    FichaEntradaCampanhaAvisarDto,
    FichaExcluirDto,
    FichaImagemAlteradaDto,
    FichaImagemAlterarDto,
    FichaImagemExcluirDto,
    FichaImagemInternoAlterarDto,
    FichaImportadaDto,
    FichaImportarDto,
    FichaInternoAlterarDto,
    FichaInternoCriarDto,
    FichaInventarioInternoAlterarDto,
    FichaInventarioItemMandarParaBaseDto,
    FichaInventarioItemPegarDto,
    FichaInventarioTransferenciaGravarDto,
    FichaJogadorDadosDto,
    FichaListarDto,
    FichaMediasEsquadraoCalcularDto,
    FichaMediasEsquadraoDto,
    FichaMembroAlvoConferirDto,
    FichaMembroListarDto,
    FichaMestreAlvoConferirDto,
    FichaMestreConferirDto,
    FichaMestreOriginalConferirDto,
    FichaMotorInternoAvaliarDto,
    FichaNpcAlteradaDto,
    FichaNpcCriadaDto,
    FichaNpcCriarDto,
    FichaNpcDadosDto,
    FichaNpcInternoAlterarDto,
    FichaNpcRecuperadaDto,
    FichaNpcRecuperarDto,
    FichaNpcVitalidadeInternoAlterarDto,
    FichaPreviaJogadorRecuperarDto,
    FichaRecortesEmitirDto,
    FichaRecuperadaDto,
    FichaRecuperarDto,
    FichaResumoDto,
    FichaRolagemIdentidadeAvaliarDto,
    FichaVisibilidadeAlteradaDto,
    FichaVisibilidadeAvaliarDto,
    FichaVisiveisInternoListarDto,
    FichaVitalidadeInternoAlterarDto,
} from "@contratados-rpg/shared/dtos/ficha";
import type { RolagemFichaRecortesInvalidarDto } from "@contratados-rpg/shared/dtos/rolagem";
import type { UsuarioRecuperarDto } from "@contratados-rpg/shared/dtos/usuario";
import {
    TipoCampanhaMembroPapelEnum,
    TipoFichaEnum,
    TipoMotorEnum,
    TipoUsuarioEnum,
} from "@contratados-rpg/shared/enums";
import type { MotorFicha } from "@contratados-rpg/shared/motores/motor";
import { IMAGEM_EXTENSAO_POR_MIME } from "@contratados-rpg/shared/validators";
import { BusinessException, ResourceNotFoundException, UnauthorizedAccessException } from "../../../core/exceptions";
import { CampanhaGateway } from "../../../core/gateway/campanha.gateway";
import {
    motorTemTrava,
    obterMotorDoRegistro,
    obterMotorParaCriarFicha,
    recuperarMotorDaRequisicao,
    validarDocumentoInteiro,
    validarMotorDaCampanha,
    validarMotorDaFicha,
} from "../../../core/motor";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import {
    ARMAZENAMENTO_PROVEDOR,
    StorageFolderEnum,
    type StorageImageDelete,
    type StorageImageSave,
    type StorageProvider,
} from "../../../core/storage";
import { copyWith } from "../../../core/utils/copy-with.util";
import { validarEstrutura } from "../../../core/generics";
import { TransactionService } from "../../../database/transaction.service";
import { Transactional } from "../../../database/transactional.decorator";
import { CampanhaRepository } from "../../campanha/repositories/campanha.repository";
import { CampanhaService } from "../../campanha/services/campanha.service";
import { FichaRepository } from "../repositories/ficha.repository";
import { omitirCamposPrivados, preservarCamposPrivados } from "../utils/ficha-campos-privados.util";
import {
    acharItemCampanha,
    retirarItemCampanha,
    retirarItemFicha,
    paraItemFicha,
    paraItemCampanha,
    trocarItensFicha,
} from "../utils/ficha-inventario.util";
import { validarDadosNpc, validarVitalidadeNpc } from "../utils/ficha-npc-validacao.util";
import { recorteListaMembros, recorteListaFichas } from "../utils/ficha-recorte.util";
import { paraResumoPublico } from "../utils/ficha-resumo.util";
import {
    aplicarSnapshotDeMaximos,
    aplicarPresetIniciativa,
    resolverCondicoesNpc,
    resolverMachucadoNaVitalidade,
} from "../utils/ficha-snapshot.util";
import {
    validarTipoFicha,
    validarDadosContraRegras,
    validarDadosCriaturaContraRegras,
    validarCor,
    validarImagemFoco,
    extrairVitalidade,
    validarVitalidade,
    validarImutabilidadeIdentidade,
    validarContratoSomenteMestre,
    concessaoSuspensaPorOcultacao,
} from "../utils/ficha-validacao.util";

/** Tamanho máximo do avatar da ficha (m3-62) — 2MB. */
const TAMANHO_MAXIMO_IMAGEM_BYTES = 2 * 1024 * 1024;

const FICHA = "Ficha";
const MEMBRO = "Membro";
const ITEM_ESQUADRAO = "Item do inventário de esquadrão";
const ITEM_FICHA = "Item do inventário da ficha";
const QUANTIDADE_INVALIDA = "Quantidade inválida para transferência";

/** A marca do arquivo de ficha exportada. */
const FORMATO_DO_ARQUIVO = "contratados-rpg.ficha";
const VERSAO_DO_ARQUIVO = 1;
const ARQUIVO_INVALIDO = "Arquivo de ficha inválido ou de versão não suportada";

/**
 * Regras da ficha de jogador (SYSTEM.SPEC §13/§14): CRUD com a **matriz de permissões** (§14) e a
 * **validação do documento de jogo contra o motor da ficha** (§11 camada 2) antes de persistir.
 * As contas são sempre as da versão marcada na ficha, ou na campanha para as médias (m12-07).
 * Toda a inteligência — permissões e validação — vive aqui; a service é o único árbitro (proibição
 * #28) e a controller apenas repassa (proibição #2). As queries de `ficha`/`usuario_ficha_acesso`
 * vêm do `FichaRepository` (módulo dono — proibição #23); o papel do usuário na campanha vem do
 * `CampanhaRepository` (módulo dono de `campanha_membro`), reusado sem duplicar a regra.
 *
 * Escopo m3-03: a ficha criada aqui é sempre do tipo `JOGADOR`, com dono = usuário autenticado
 * (`@ActiveUser().sub`) por padrão — **o mestre pode informar outro dono** (§14: "criar ficha de
 * jogador" é irrestrito para o mestre, só a própria para os demais). A concessão de visualização
 * a outro membro (`usuario_ficha_acesso`) é criada em m3-04; aqui só se **lê** essa concessão
 * para arbitrar a visualização. A criação e a alteração emitem, após persistir,
 * `ficha:criada`/`ficha:alterada` pelo `CampanhaGateway` (broadcast-only — m3-05).
 */
@Injectable()
export class FichaService {
    constructor(
        private readonly fichaRepository: FichaRepository,
        private readonly campanhaRepository: CampanhaRepository,
        private readonly campanhaService: CampanhaService,
        private readonly campanhaGateway: CampanhaGateway,
        @Inject(ARMAZENAMENTO_PROVEDOR)
        private readonly storageProvider: StorageProvider,
        private readonly transactionService: TransactionService,
    ) {}

    /**
     * Cria uma ficha de jogador — numa campanha de que o autenticado é membro (§14), ou **solta**
     * no acervo do dono (m3-28) quando `campanhaId` está ausente/`null`. Sem `usuarioId` no `dto`,
     * o dono é o próprio autenticado; **com** `usuarioId`, o dono é o membro indicado — só permitido
     * se o autenticado for o **mestre** da campanha (matriz §14: "criar ficha de jogador" é
     * irrestrito para o mestre, só a própria para os demais), e o alvo precisa ser membro
     * (`validarMembroAlvo`, mesma checagem da concessão de acesso — m3-04). O documento de jogo é
     * validado contra o motor da ficha antes de persistir; dados incoerentes → `BusinessException`.
     *
     * **Ficha solta (m3-28).** Sem `campanhaId`, `validarMembro` é pulada por completo — não há
     * campanha para validar o vínculo — e o dono é sempre o próprio autenticado (`usuarioId` do
     * `dto`, que só faz sentido para o mestre atribuir a outro membro, é ignorado). A ficha nasce
     * sem sala de campanha, então `emitirFichaCriada` não dispara (ninguém está esperando).
     *
     * **Versão das regras (m12-07).** A ficha nasce com as do site que a criou. Numa campanha, elas
     * têm de ser as mesmas da campanha; senão, `BusinessException`.
     */
    async criarFicha(dto: FichaCriarDto, usuarioAtivo: JwtPayload): Promise<FichaCriadaDto> {
        // O pedido veio com os campos.
        validarEstrutura<FichaCriarDto>(dto);

        // `== null` cobre `undefined` (corpo da requisição, DTO público) e `null` (repasse direto de
        // `duplicarFicha`, que lê `campanhaId` de uma `FichaRecuperadaDto` já tipada `number | null`).
        if (dto.campanhaId == null) {
            const fichaSolta = await this.criarFichaSolta(dto, usuarioAtivo);

            return fichaSolta;
        }

        // Só membro que não seja espectador cria ficha na campanha
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const membroAtivo = await this.campanhaRepository.recuperarMembro(campanhaMembroInternoRecuperarDto);

        if (!membroAtivo || this.campanhaService.ehEspectador(membroAtivo)) {
            throw new UnauthorizedAccessException();
        }

        // Criar para outro membro é só do mestre
        const donoId = dto.usuarioId ?? usuarioAtivo.sub;

        if (donoId !== usuarioAtivo.sub) {
            if (membroAtivo.papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
                throw new UnauthorizedAccessException();
            }

            const fichaMembroAlvoConferirDto: FichaMembroAlvoConferirDto = {
                campanhaId: dto.campanhaId,
                usuarioId: donoId,
            };

            await this.validarMembroAlvo(fichaMembroAlvoConferirDto);
        }

        // A ficha nasce nas regras do site, que têm de ser as da campanha
        const motor = obterMotorParaCriarFicha();

        const fichaDaRequisicao = {
            motor: motor.codigo,
        };

        validarMotorDaCampanha(membroAtivo, fichaDaRequisicao);
        validarDadosContraRegras(dto.dados, motor.ficha);
        validarCor(dto.cor);

        // Grava com o retrato dos máximos e a rolagem de Iniciativa
        const comSnapshot = aplicarSnapshotDeMaximos(dto.dados, motor.ficha);

        const fichaInternoCriarDto: FichaInternoCriarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: donoId,
            tipo: TipoFichaEnum.JOGADOR,
            motor: motor.codigo,
            nome: dto.nome,
            cor: dto.cor ?? null,
            dados: aplicarPresetIniciativa(comSnapshot),
        };

        const fichaCriada = await this.fichaRepository.criarFicha(fichaInternoCriarDto);

        // A ficha nasce sempre visível (`oculta` só muda por `alterarFicha`)
        const fichaEntradaCampanhaAvisarDto: FichaEntradaCampanhaAvisarDto = {
            ficha: fichaCriada,
            tipo: TipoFichaEnum.JOGADOR,
            oculta: false,
        };

        this.emitirFichaEntrouNaCampanha(fichaEntradaCampanhaAvisarDto);

        return fichaCriada;
    }

    /** Ficha sem campanha: o dono é quem pediu, e não há sala a avisar (m3-28). */
    private async criarFichaSolta(dto: FichaCriarDto, usuarioAtivo: JwtPayload): Promise<FichaCriadaDto> {
        // Confere o documento contra as regras do site que criou
        const motor = obterMotorParaCriarFicha();

        validarDadosContraRegras(dto.dados, motor.ficha);
        validarCor(dto.cor);

        // Grava com o retrato dos máximos e a rolagem de Iniciativa
        const comSnapshot = aplicarSnapshotDeMaximos(dto.dados, motor.ficha);

        const fichaInternoCriarDto: FichaInternoCriarDto = {
            campanhaId: null,
            usuarioId: usuarioAtivo.sub,
            tipo: TipoFichaEnum.JOGADOR,
            motor: motor.codigo,
            nome: dto.nome,
            cor: dto.cor ?? null,
            dados: aplicarPresetIniciativa(comSnapshot),
        };

        const fichaCriada = await this.fichaRepository.criarFicha(fichaInternoCriarDto);

        return fichaCriada;
    }

    /**
     * Lista as fichas de uma campanha respeitando a matriz de permissões (§14): o mestre vê todas; um
     * membro comum vê só as próprias e as concedidas (`usuario_ficha_acesso`). Exige que o autor seja
     * `MESTRE` ou `JOGADOR` da campanha — **m8-02**: `ESPECTADOR` é sempre rejeitado
     * (`UnauthorizedAccessException`), mesmo sendo membro (decisão de produto #4 —
     * `m8-espectadores-campanha`: espectador nunca vê ficha).
     */
    async listarFichas(dto: FichaListarDto, usuarioAtivo: JwtPayload): Promise<FichaResumoDto[]> {
        // Confere o vínculo de quem pede
        const membroEncontrado = await this.recuperarMembroLeitor(dto, usuarioAtivo);

        // Lista o que o papel dele enxerga
        const fichaMembroListarDto: FichaMembroListarDto = {
            campanhaId: dto.campanhaId,
            membro: membroEncontrado,
        };

        const fichas = await this.listarFichasDoMembro(fichaMembroListarDto, usuarioAtivo);

        return fichas;
    }

    /** Vínculo de quem pode listar as fichas da campanha: `MESTRE` ou `JOGADOR`, nunca espectador. */
    private async recuperarMembroLeitor(
        dto: FichaListarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CampanhaMembroInternoRecuperadoDto> {
        // Busca o vínculo com a campanha
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const membroEncontrado = await this.campanhaRepository.recuperarMembro(campanhaMembroInternoRecuperarDto);

        // Espectador nunca lista ficha
        if (!membroEncontrado || this.campanhaService.ehEspectador(membroEncontrado)) {
            throw new UnauthorizedAccessException();
        }

        return membroEncontrado;
    }

    /** As fichas que o membro, já conferido, enxerga: o mestre todas; o jogador as dele e as concedidas. */
    private async listarFichasDoMembro(dto: FichaMembroListarDto, usuarioAtivo: JwtPayload): Promise<FichaResumoDto[]> {
        // O mestre vê todas as fichas da campanha
        if (dto.membro.papel === TipoCampanhaMembroPapelEnum.MESTRE) {
            const fichaListarDto: FichaListarDto = {
                campanhaId: dto.campanhaId,
            };

            const todas = await this.fichaRepository.listarPorCampanha(fichaListarDto);
            const resumosDeTodas = todas.map(paraResumoPublico);

            return resumosDeTodas;
        }

        // Os demais, as próprias e as concedidas
        const fichaVisiveisInternoListarDto: FichaVisiveisInternoListarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const visiveis = await this.fichaRepository.listarVisiveisParaUsuario(fichaVisiveisInternoListarDto);
        const resumos = visiveis.map(paraResumoPublico);

        return resumos;
    }

    /**
     * Lista as fichas de uma campanha visíveis a um **alvo** específico (m8-02, prévia de jogador
     * — `CampanhaProjecaoService`) — a mesma regra de `listarFichas` no ramo não-mestre
     * (`listarVisiveisParaUsuario`), mas calculada com a identidade do `usuarioAlvoId`, nunca do
     * mestre que pede a prévia (decisão de produto #6: "a service calcula... exatamente com a
     * identidade do alvo"). Quem pode pedir a prévia de quem já foi decidido pelo chamador; aqui
     * só se confirma que o alvo é `JOGADOR` ativo da campanha — a mesma consulta que qualquer outro
     * método deste service já faz, não uma regra nova. `UnauthorizedAccessException` se o alvo não
     * for `JOGADOR` da campanha.
     */
    async listarFichasParaAlvo(dto: FichaAlvoListarDto): Promise<FichaResumoDto[]> {
        // O alvo precisa ser jogador ativo da campanha
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: dto.usuarioAlvoId,
        };

        const membroAlvo = await this.campanhaRepository.recuperarMembro(campanhaMembroInternoRecuperarDto);

        if (!membroAlvo || !this.campanhaService.ehJogador(membroAlvo)) {
            throw new UnauthorizedAccessException();
        }

        // Lista com a identidade do alvo, nunca a de quem pede
        const fichaVisiveisInternoListarDto: FichaVisiveisInternoListarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: dto.usuarioAlvoId,
        };

        const fichas = await this.fichaRepository.listarVisiveisParaUsuario(fichaVisiveisInternoListarDto);
        const resumos = fichas.map(paraResumoPublico);

        return resumos;
    }

    /**
     * Lista os agentes (`JOGADOR`) não ocultos de uma campanha inteira (m8-07, Painel do
     * espectador) — diferente de `listarFichas`/`listarFichasParaAlvo`, aqui não há "dono" de
     * referência: o espectador não possui ficha nenhuma na campanha, então a matriz de visibilidade
     * por dono (§14) não se aplica. O único corte é a ocultação da própria ficha (m3-65, "Continua
     * valendo" da spec da task): nenhuma ficha `oculta` aparece, sem exceção — nem para o mestre em
     * prévia (`CampanhaProjecaoService` chama este método pros dois casos). Reusa `listarPorCampanha`
     * (mesma consulta do mestre) e filtra tipo/ocultação em memória, sem SQL novo. Nunca chamado
     * direto pela controller de ficha — só pela projeção do painel de espectador.
     */
    async listarFichasParaEspectador(dto: FichaListarDto): Promise<FichaResumoDto[]> {
        // Parte da lista inteira da campanha
        const fichas = await this.fichaRepository.listarPorCampanha(dto);

        // Fica só o agente que não está oculto
        const resumos: FichaResumoDto[] = [];

        for (const ficha of fichas) {
            if ((ficha.tipo ?? TipoFichaEnum.JOGADOR) === TipoFichaEnum.JOGADOR && !ficha.oculta) {
                const resumo = paraResumoPublico(ficha);

                resumos.push(resumo);
            }
        }

        return resumos;
    }

    /**
     * Ficha completa (com `dados`) calculada com a identidade do **alvo** (m8-04, `m8-espectadores-
     * campanha`) — igual a `recuperarFicha`, mas a visibilidade/redação nunca usa `usuarioAtivo`, e
     * sim `dto.usuarioAlvoId` (`avaliarVisibilidadePara`, a mesma regra de `recuperarFicha` — nunca
     * reimplementada, só avaliada para outro usuário). Só o **mestre** da campanha da ficha pode
     * requisitar; o alvo precisa ser `JOGADOR` ativo dessa campanha. Alimenta a Prévia de jogador
     * (`CampanhaProjecaoService.recuperarFichaPreviaJogador`) — nunca chamado direto pela controller
     * de ficha (proibido pedir a ficha de outra pessoa "por fora"; só via a projeção de prévia, que
     * já valida mestre+alvo antes de chegar aqui). `ResourceNotFoundException` se a ficha não
     * existir ou não tiver campanha (m3-28: prévia não se aplica a ficha solta);
     * `UnauthorizedAccessException` se o requisitante não for mestre da campanha, o alvo não for
     * `JOGADOR`, ou o alvo não tiver nenhuma visibilidade sobre a ficha.
     */
    async recuperarFichaParaAlvo(
        dto: FichaPreviaJogadorRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<FichaRecuperadaDto> {
        // A prévia só existe para ficha que está numa campanha
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.fichaId,
        };

        const fichaEncontrada = await this.fichaRepository.recuperarPorId(fichaRecuperarDto);

        if (!fichaEncontrada || fichaEncontrada.campanhaId === null) {
            throw new ResourceNotFoundException(FICHA);
        }

        // Só o mestre da campanha pede a prévia
        const campanhaMembroAtivoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: fichaEncontrada.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const membroAtivo = await this.campanhaRepository.recuperarMembro(campanhaMembroAtivoRecuperarDto);

        if (!membroAtivo || !this.campanhaService.ehMestre(membroAtivo)) {
            throw new UnauthorizedAccessException();
        }

        // O alvo é um jogador dela
        const campanhaMembroAlvoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: fichaEncontrada.campanhaId,
            usuarioId: dto.usuarioAlvoId,
        };

        const membroAlvo = await this.campanhaRepository.recuperarMembro(campanhaMembroAlvoRecuperarDto);

        if (!membroAlvo || !this.campanhaService.ehJogador(membroAlvo)) {
            throw new UnauthorizedAccessException();
        }

        // A ficha sai como o alvo a veria
        const fichaVisibilidadeAvaliarDto: FichaVisibilidadeAvaliarDto = {
            ficha: fichaEncontrada,
            usuarioId: dto.usuarioAlvoId,
        };

        const ehSoVisualizador = await this.avaliarVisibilidadePara(fichaVisibilidadeAvaliarDto);

        if (ehSoVisualizador) {
            const semPrivados = this.semCamposPrivados(fichaEncontrada);

            return semPrivados;
        }

        return fichaEncontrada;
    }

    /** A mesma ficha sem o que só o dono e o mestre leem. */
    private semCamposPrivados(ficha: FichaRecuperadaDto): FichaRecuperadaDto {
        const alteracoes = {
            dados: omitirCamposPrivados(ficha.dados),
        };

        const semPrivados = copyWith(ficha, alteracoes);

        return semPrivados;
    }

    /**
     * Agrega apenas os agentes autorizados por `listarFichas`, preservando dono, mestre e
     * concessão suspensa. O motor da campanha calcula médias sem arredondamento antecipado.
     * Fonte: sistema-v4.1.5.md, “Iniciando um Novo Agente”.
     */
    async calcularMediasEsquadrao(dto: FichaListarDto, usuarioAtivo: JwtPayload): Promise<FichaMediasEsquadraoDto> {
        // Parte do que quem pede enxerga
        const membro = await this.recuperarMembroLeitor(dto, usuarioAtivo);

        // O motor 5.0.0 ainda não tem esta conta
        const motor = obterMotorDoRegistro(membro);

        if (motor.codigo === TipoMotorEnum.V5) {
            throw new BusinessException("As médias do esquadrão ainda não existem nas regras 5.0.0");
        }

        const fichaMembroListarDto: FichaMembroListarDto = {
            campanhaId: dto.campanhaId,
            membro: membro,
        };

        const fichas = await this.listarFichasDoMembro(fichaMembroListarDto, usuarioAtivo);

        // Só os agentes entram na média
        const agentes: FichaResumoDto[] = [];

        for (const ficha of fichas) {
            if ((ficha.tipo ?? TipoFichaEnum.JOGADOR) === TipoFichaEnum.JOGADOR) {
                agentes.push(ficha);
            }
        }

        const fichaMediasEsquadraoCalcularDto: FichaMediasEsquadraoCalcularDto = {
            fichas: agentes,
        };

        const medias = motor.ficha.calcularMediasEsquadrao(fichaMediasEsquadraoCalcularDto);

        return medias;
    }

    /**
     * Lista **todas** as fichas ativas do dono — com e sem campanha (m3-28, o acervo `/fichas`).
     * Sem checagem de permissão além do JWT: cada usuário só enxerga o próprio acervo (`usuarioId`
     * vem do autenticado, montado pela controller). Cada site lista só as fichas da sua versão das
     * regras (m13-03).
     */
    async listarAcervo(dto: FichaAcervoListarDto): Promise<FichaResumoDto[]> {
        // Cada site lista só as fichas da versão das regras dele
        const fichaAcervoInternoListarDto: FichaAcervoInternoListarDto = {
            usuarioId: dto.usuarioId,
            motor: recuperarMotorDaRequisicao(),
        };

        const fichas = await this.fichaRepository.listarPorUsuario(fichaAcervoInternoListarDto);
        const resumos = fichas.map(paraResumoPublico);

        return resumos;
    }

    /** As cópias 5.0.0 que o usuário edita por ser Mestre da campanha da original (m14-02). */
    async listarCopiasParaMestre(usuarioAtivo: JwtPayload): Promise<FichaResumoDto[]> {
        // As cópias das fichas que estão numa campanha dele
        const fichaCopiasInternoListarDto: Parameters<FichaRepository["listarCopiasParaMestre"]>[0] = {
            usuarioId: usuarioAtivo.sub,
        };

        const copias = await this.fichaRepository.listarCopiasParaMestre(fichaCopiasInternoListarDto);
        const resumos = copias.map(paraResumoPublico);

        return resumos;
    }

    /**
     * Recupera uma ficha pelo `id`, exigindo permissão de **visualização** (§14): dono, mestre da
     * campanha ou membro com concessão em `usuario_ficha_acesso`. `ResourceNotFoundException` se a
     * ficha não existir; `UnauthorizedAccessException` se o autor não puder vê-la. Um visualizador
     * só-acesso (nem dono, nem mestre) nunca recebe `CAMPOS_PRIVADOS_FICHA` (m3-50 — `historia`) — o
     * dado nem trafega, não é só ocultado no front.
     */
    async recuperarFicha(dto: FichaRecuperarDto, usuarioAtivo: JwtPayload): Promise<FichaRecuperadaDto> {
        // Confere a permissão de ver
        const { ficha, podeEditar } = await this.recuperarFichaComPermissao(dto, usuarioAtivo);

        if (podeEditar) {
            return ficha;
        }

        // Quem só vê não recebe os campos privados
        const semPrivados = this.semCamposPrivados(ficha);

        return semPrivados;
    }

    /** A ficha inteira para a tela da 4.1.4, que não entende o documento de outra versão (m13-05). */
    async recuperarFichaInteira(dto: FichaRecuperarDto, usuarioAtivo: JwtPayload): Promise<FichaRecuperadaDto> {
        // Busca com a permissão de sempre
        const ficha = await this.recuperarFicha(dto, usuarioAtivo);

        // A tela da 4.1.4 não lê o documento de outra versão
        validarDocumentoInteiro(ficha);

        return ficha;
    }

    /** A ficha e se quem pediu a edita, com as permissões de `recuperarFicha` (m13-05). */
    async recuperarFichaComPermissao(
        dto: FichaRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<FichaComPermissaoRecuperadaDto> {
        // A ficha precisa existir
        const ficha = await this.recuperarFichaExistente(dto);

        // E quem pede precisa poder vê-la
        const ehSoVisualizador = await this.validarPermissaoVisualizacao(ficha, usuarioAtivo);

        const resultado: FichaComPermissaoRecuperadaDto = {
            ficha: ficha,
            podeEditar: !ehSoVisualizador,
        };

        return resultado;
    }

    /** A ficha, ou a recusa de que ela não existe. */
    private async recuperarFichaExistente(dto: FichaRecuperarDto): Promise<FichaRecuperadaDto> {
        const ficha = await this.fichaRepository.recuperarPorId(dto);

        if (!ficha) {
            throw new ResourceNotFoundException(FICHA);
        }

        return ficha;
    }

    /**
     * Altera `nome` e o documento de jogo de uma ficha, exigindo permissão de **edição** (§14): só o
     * dono ou o mestre da campanha. O `id` vem no DTO (montado pela controller com o `@Param`). O
     * documento é validado contra o motor da ficha antes de persistir. Para o **dono**, a Identidade
     * já definida (Personalidade/Origem) é travada (m3-24 — `validarImutabilidadeIdentidade`); o
     * mestre altera as duas livremente. O Contrato (m3-40) segue a mesma lógica — o dono nunca o
     * altera, só o mestre (`validarContratoSomenteMestre`). `ResourceNotFoundException` se a ficha
     * não existir; `UnauthorizedAccessException` se o autor não puder editá-la; `BusinessException`
     * se os dados forem incoerentes, a Identidade travada for alterada pelo dono, ou o dono tentar
     * alterar o Contrato. `CAMPOS_PRIVADOS_FICHA` ausentes no documento enviado são mantidos como
     * estão gravados (`preservarCamposPrivados`, P-080).
     */
    async alterarFicha(dto: FichaInternoAlterarDto, usuarioAtivo: JwtPayload): Promise<FichaAlteradaDto> {
        // O pedido veio com os campos.
        validarEstrutura<FichaInternoAlterarDto>(dto);

        // A ficha precisa existir e ser editável por quem pede
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.id,
        };

        const fichaEncontrada = await this.recuperarFichaExistente(fichaRecuperarDto);

        await this.validarPermissaoEdicao(fichaEncontrada, usuarioAtivo);

        // Confere o documento contra as regras dela
        validarMotorDaFicha(fichaEncontrada);
        validarDocumentoInteiro(fichaEncontrada);
        validarTipoFicha(fichaEncontrada, TipoFichaEnum.JOGADOR);
        validarDadosContraRegras(dto.dados, obterMotorDoRegistro(fichaEncontrada).ficha);
        validarCor(dto.cor);
        validarImagemFoco(dto.imagemFoco);

        // O dono não troca a Identidade já definida nem o Contrato
        if (fichaEncontrada.usuarioId === usuarioAtivo.sub) {
            validarImutabilidadeIdentidade(fichaEncontrada.dados.identidade, dto.dados.identidade);
            validarContratoSomenteMestre(fichaEncontrada.dados.contrato, dto.dados.contrato);
        }

        // Grava sem perder os campos privados que não vieram
        const alteracoes = {
            dados: preservarCamposPrivados(fichaEncontrada.dados, dto.dados),
        };

        const fichaInternoAlterarDto: FichaInternoAlterarDto = copyWith(dto, alteracoes);

        const fichaAlterada = await this.fichaRepository.alterarFicha(fichaInternoAlterarDto);

        // Quem só lia por concessão perde a leitura ao ocultar
        if (!fichaEncontrada.oculta && fichaAlterada.oculta) {
            // O retorno de `alterarFicha` não traz `tipo` (sem o `JOIN`); ele não muda nesta rota.
            const comTipo = {
                tipo: fichaEncontrada.tipo,
            };

            const fichaOcultada = copyWith(fichaAlterada, comTipo);

            await this.expulsarConcessionariosSuspensos(fichaOcultada);
        }

        // Avisa a sala da ficha e as listas
        this.emitirFichaAlterada(fichaAlterada);

        const fichaRecortesEmitirDto: FichaRecortesEmitirDto = {
            anterior: fichaEncontrada,
            posterior: fichaAlterada,
        };

        this.emitirRecortesAlterados(fichaRecortesEmitirDto);

        // Ocultar ou exibir muda quem enxerga
        if (fichaAlterada.campanhaId !== null && fichaEncontrada.oculta !== fichaAlterada.oculta) {
            const fichaVisibilidadeAlteradaDto: FichaVisibilidadeAlteradaDto = {
                campanhaId: fichaAlterada.campanhaId,
            };

            this.campanhaGateway.emitirFichaVisibilidadeAlterada(fichaVisibilidadeAlteradaDto);

            const rolagemFichaRecortesInvalidarDto: RolagemFichaRecortesInvalidarDto = {
                fichaId: fichaAlterada.id,
                campanhaIds: [fichaAlterada.campanhaId],
            };

            await this.campanhaGateway.avisarFichaMudouDeRecorte(rolagemFichaRecortesInvalidarDto);
        }

        return fichaAlterada;
    }

    /**
     * "Pegar" um item do inventário de esquadrão pra própria ficha (§ inventário de esquadrão) —
     * só o dono da ficha pode (não o mestre em nome de outro jogador: quem recebe o item decide).
     * Reusa o gate único de acesso ao inventário (`CampanhaService.validarAcessoInventario` —
     * proibição #28). Sem `quantidade`, transfere o item inteiro; com `quantidade`, subtrai do lado
     * da campanha e soma só essa parte à ficha. `ResourceNotFoundException` se a ficha ou o item da
     * campanha não existirem; `UnauthorizedAccessException` se a ficha não for do autenticado ou
     * ele não tiver acesso ao inventário (gate); `BusinessException` se a ficha não tiver campanha
     * ou a quantidade pedida for inválida.
     */
    async pegarItemInventario(dto: FichaInventarioItemPegarDto, usuarioAtivo: JwtPayload): Promise<FichaRecuperadaDto> {
        // Só o dono de um agente numa campanha pega item da base
        const fichaEncontrada = await this.recuperarFichaInventario(dto, usuarioAtivo);
        const campanhaId = fichaEncontrada.campanhaId!;

        // O item precisa estar na base
        const campanhaInventarioRecuperarDto: CampanhaInventarioRecuperarDto = {
            campanhaId: campanhaId,
        };

        const itensCampanha = await this.campanhaRepository.recuperarInventario(campanhaInventarioRecuperarDto);
        const itemCampanha = acharItemCampanha(itensCampanha, dto.campanhaItemId);

        if (!itemCampanha) {
            throw new ResourceNotFoundException(ITEM_ESQUADRAO);
        }

        // A quantidade não passa do que há
        const quantidadeTransferida = dto.quantidade ?? itemCampanha.quantidade;

        if (quantidadeTransferida <= 0 || quantidadeTransferida > itemCampanha.quantidade) {
            throw new BusinessException(QUANTIDADE_INVALIDA);
        }

        // Tira da base e põe na ficha
        const itensCampanhaAlterados = retirarItemCampanha(itensCampanha, itemCampanha, quantidadeTransferida);
        const itemParaFicha = paraItemFicha(itemCampanha, quantidadeTransferida);

        const fichaInventarioTransferenciaGravarDto: FichaInventarioTransferenciaGravarDto = {
            id: dto.fichaId,
            dados: trocarItensFicha(
                fichaEncontrada.dados,
                fichaEncontrada.dados.inventario.itens.concat(itemParaFicha),
            ),
            campanhaId: campanhaId,
            itens: itensCampanhaAlterados,
        };

        const fichaAlterada = await this.gravarTransferencia(fichaInventarioTransferenciaGravarDto);

        // Avisa a ficha, as listas e o inventário do esquadrão
        this.emitirInventarioTransferido(fichaEncontrada, fichaAlterada, campanhaId);

        return fichaAlterada;
    }

    /** A ficha e o inventário de esquadrão mudam juntos, ou nenhum dos dois. */
    @Transactional()
    private async gravarTransferencia(dto: FichaInventarioTransferenciaGravarDto): Promise<FichaRecuperadaDto> {
        // Grava o inventário da ficha
        const fichaInventarioInternoAlterarDto: FichaInventarioInternoAlterarDto = {
            id: dto.id,
            dados: dto.dados,
        };

        const fichaAlterada = await this.fichaRepository.alterarInventario(fichaInventarioInternoAlterarDto);

        // E o do esquadrão
        const campanhaInventarioInternoAlterarDto: CampanhaInventarioInternoAlterarDto = {
            campanhaId: dto.campanhaId,
            itens: dto.itens,
        };

        await this.campanhaRepository.alterarInventario(campanhaInventarioInternoAlterarDto);

        return fichaAlterada;
    }

    /** A ficha de quem pede, se ela pode trocar itens com o inventário de esquadrão. */
    private async recuperarFichaInventario(
        dto: FichaInventarioItemPegarDto | FichaInventarioItemMandarParaBaseDto,
        usuarioAtivo: JwtPayload,
    ): Promise<FichaRecuperadaDto> {
        // Só o dono movimenta a própria ficha
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.fichaId,
        };

        const fichaEncontrada = await this.recuperarFichaExistente(fichaRecuperarDto);

        if (fichaEncontrada.usuarioId !== usuarioAtivo.sub) {
            throw new UnauthorizedAccessException();
        }

        // Só agente de uma campanha tem inventário de esquadrão
        validarMotorDaFicha(fichaEncontrada);
        validarDocumentoInteiro(fichaEncontrada);
        validarTipoFicha(fichaEncontrada, TipoFichaEnum.JOGADOR);

        if (fichaEncontrada.campanhaId === null) {
            throw new BusinessException("Ficha sem campanha não tem inventário de esquadrão");
        }

        // E quem pede precisa ter acesso a ele
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: fichaEncontrada.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.campanhaService.validarAcessoInventario(campanhaMembroInternoRecuperarDto);

        return fichaEncontrada;
    }

    private emitirInventarioTransferido(
        anterior: FichaRecuperadaDto,
        posterior: FichaRecuperadaDto,
        campanhaId: number,
    ): void {
        this.emitirFichaAlterada(posterior);

        const fichaRecortesEmitirDto: FichaRecortesEmitirDto = {
            anterior: anterior,
            posterior: posterior,
        };

        this.emitirRecortesAlterados(fichaRecortesEmitirDto);

        const campanhaInventarioAlteradoDto: CampanhaInventarioAlteradoDto = {
            campanhaId: campanhaId,
        };

        this.campanhaGateway.emitirInventarioAlterado(campanhaInventarioAlteradoDto);
    }

    /**
     * "Mandar pra base" um item do inventário da própria ficha (§ inventário de esquadrão) — o
     * `indice` endereça a posição em `dados.inventario.itens` (mesmo endereçamento por posição do
     * `ficha-inventario.component.ts`, já que `CarrinhoItemDto.id` só existe em containers de
     * sub-inventário). Bloqueado se o item estiver `equipado: true` (precisa desequipar primeiro).
     * Mesmas exceptions de `pegarItemInventario`; `ResourceNotFoundException` também para índice
     * fora dos limites do array atual.
     */
    async mandarItemInventarioParaBase(
        dto: FichaInventarioItemMandarParaBaseDto,
        usuarioAtivo: JwtPayload,
    ): Promise<FichaRecuperadaDto> {
        // Só o dono de um agente numa campanha manda item para a base
        const fichaEncontrada = await this.recuperarFichaInventario(dto, usuarioAtivo);
        const campanhaId = fichaEncontrada.campanhaId!;

        // O item existe e está desequipado
        const itensFicha = fichaEncontrada.dados.inventario.itens;
        const itemOrigem = itensFicha[dto.indice];

        if (!itemOrigem) {
            throw new ResourceNotFoundException(ITEM_FICHA);
        }

        if (itemOrigem.equipado) {
            throw new BusinessException("Desequipe o item antes de mandá-lo para a base");
        }

        // A quantidade não passa do que há
        const quantidadeTransferida = dto.quantidade ?? itemOrigem.quantidade;

        if (quantidadeTransferida <= 0 || quantidadeTransferida > itemOrigem.quantidade) {
            throw new BusinessException(QUANTIDADE_INVALIDA);
        }

        // Tira da ficha e põe na base
        const itensFichaAlterados = retirarItemFicha(itensFicha, dto.indice, quantidadeTransferida);

        const campanhaInventarioRecuperarDto: CampanhaInventarioRecuperarDto = {
            campanhaId: campanhaId,
        };

        const itensCampanha = await this.campanhaRepository.recuperarInventario(campanhaInventarioRecuperarDto);
        const itemNovoCampanha = paraItemCampanha(itemOrigem, quantidadeTransferida);

        const fichaInventarioTransferenciaGravarDto: FichaInventarioTransferenciaGravarDto = {
            id: dto.fichaId,
            dados: trocarItensFicha(fichaEncontrada.dados, itensFichaAlterados),
            campanhaId: campanhaId,
            itens: itensCampanha.concat(itemNovoCampanha),
        };

        const fichaAlterada = await this.gravarTransferencia(fichaInventarioTransferenciaGravarDto);

        // Avisa a ficha, as listas e o inventário do esquadrão
        this.emitirInventarioTransferido(fichaEncontrada, fichaAlterada, campanhaId);

        return fichaAlterada;
    }

    /** Altera somente Vida/Energia atual, sem expor o `PUT` completo aos cards da campanha. */
    async alterarVitalidade(
        dto: FichaVitalidadeInternoAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<FichaAlteradaDto> {
        // A ficha precisa existir e ser editável por quem pede
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.id,
        };

        const fichaEncontrada = await this.recuperarFichaExistente(fichaRecuperarDto);

        await this.validarPermissaoEdicao(fichaEncontrada, usuarioAtivo);

        // Só Vida e Energia de um agente
        validarMotorDaFicha(fichaEncontrada);
        validarDocumentoInteiro(fichaEncontrada);
        validarTipoFicha(fichaEncontrada, TipoFichaEnum.JOGADOR);

        const estado = extrairVitalidade(dto.estado);

        validarVitalidade(estado);

        // Grava com o Machucado derivado da Vida
        const fichaVitalidadeInternoAlterarDto: FichaVitalidadeInternoAlterarDto = {
            id: dto.id,
            estado: resolverMachucadoNaVitalidade(fichaEncontrada, estado),
        };

        const fichaAlterada = await this.fichaRepository.alterarVitalidade(fichaVitalidadeInternoAlterarDto);

        // Avisa a sala da ficha e as listas
        this.emitirFichaAlterada(fichaAlterada);

        const fichaRecortesEmitirDto: FichaRecortesEmitirDto = {
            anterior: fichaEncontrada,
            posterior: fichaAlterada,
        };

        this.emitirRecortesAlterados(fichaRecortesEmitirDto);

        return fichaAlterada;
    }

    /**
     * Altera só a Vida corrente de uma **criatura** — o equivalente de `alterarVitalidade` para o
     * documento de criatura, cujo `vidaAtual` mora no topo (criatura não tem Energia). Existe para o
     * Encontro de Combate aplicar dano/cura **na ficha**, mantendo aqui — no módulo dono da regra —
     * a permissão de edição (§14) e a emissão de `ficha:alterada`.
     */
    async alterarVitalidadeCriatura(
        dto: FichaCriaturaVitalidadeInternoAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<FichaAlteradaDto> {
        // A criatura precisa existir e ser editável por quem pede
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.id,
        };

        const fichaEncontrada = await this.recuperarFichaExistente(fichaRecuperarDto);

        await this.validarPermissaoEdicao(fichaEncontrada, usuarioAtivo);

        // A Vida é um inteiro
        validarMotorDaFicha(fichaEncontrada);
        validarTipoFicha(fichaEncontrada, TipoFichaEnum.CRIATURA);

        if (!Number.isInteger(dto.vidaAtual)) {
            throw new BusinessException("Vida atual deve ser um número inteiro");
        }

        const fichaAlterada = await this.fichaRepository.alterarVitalidadeCriatura(dto);

        // Avisa a sala da ficha e as listas
        this.emitirFichaAlterada(fichaAlterada);

        const fichaRecortesEmitirDto: FichaRecortesEmitirDto = {
            anterior: fichaEncontrada,
            posterior: fichaAlterada,
            tipoForcado: TipoFichaEnum.CRIATURA,
        };

        this.emitirRecortesAlterados(fichaRecortesEmitirDto);

        return fichaAlterada;
    }

    /** Troca o avatar da ficha sem alterar os demais campos. */
    async alterarImagem(dto: FichaImagemAlterarDto, usuarioAtivo: JwtPayload): Promise<FichaImagemAlteradaDto> {
        // A ficha precisa existir e ser editável por quem pede
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.id,
        };

        const fichaEncontrada = await this.recuperarFichaExistente(fichaRecuperarDto);

        await this.validarPermissaoEdicao(fichaEncontrada, usuarioAtivo);
        validarMotorDaFicha(fichaEncontrada);

        // O arquivo é uma imagem aceita e dentro do limite
        if (dto.arquivo.tamanho === 0) {
            throw new BusinessException("Envie um arquivo de imagem");
        }

        const extensao = IMAGEM_EXTENSAO_POR_MIME[dto.arquivo.mimetype];

        if (!extensao) {
            throw new BusinessException("Formato de imagem inválido: use JPEG, PNG ou WEBP");
        }

        if (dto.arquivo.tamanho > TAMANHO_MAXIMO_IMAGEM_BYTES) {
            throw new BusinessException("Imagem maior que o limite permitido (2MB)");
        }

        // Guarda o arquivo novo e apaga o antigo
        const storageImageSave: StorageImageSave = {
            pasta: StorageFolderEnum.AGENTES,
            conteudo: dto.arquivo.conteudo,
            mimetype: dto.arquivo.mimetype,
            extensao: extensao,
        };

        const imagemSalva = await this.storageProvider.saveImage(storageImageSave);

        await this.apagarImagem(fichaEncontrada);

        // Grava o caminho novo
        const fichaImagemInternoAlterarDto: FichaImagemInternoAlterarDto = {
            id: dto.id,
            imagemUrl: imagemSalva.caminho,
        };

        const imagemAlterada = await this.fichaRepository.alterarImagem(fichaImagemInternoAlterarDto);

        // Avisa a sala da ficha e as listas
        this.emitirImagemAlterada(fichaEncontrada, imagemAlterada.imagemUrl);

        return imagemAlterada;
    }

    /** Tira do armazenamento o avatar que a ficha tinha, se tinha. */
    private async apagarImagem(ficha: FichaRecuperadaDto): Promise<void> {
        if (!ficha.imagemUrl) {
            return;
        }

        const storageImageDelete: StorageImageDelete = {
            caminho: ficha.imagemUrl,
        };

        await this.storageProvider.deleteImage(storageImageDelete);
    }

    private emitirImagemAlterada(anterior: FichaRecuperadaDto, imagemUrl: string | null): void {
        const alteracoes = {
            imagemUrl: imagemUrl,
        };

        const posterior = copyWith(anterior, alteracoes);

        this.emitirFichaAlterada(posterior);

        const fichaRecortesEmitirDto: FichaRecortesEmitirDto = {
            anterior: anterior,
            posterior: posterior,
        };

        this.emitirRecortesAlterados(fichaRecortesEmitirDto);
    }

    /**
     * Remove o avatar da ficha (m3-62): exclui o arquivo do armazenamento e limpa `imagemUrl`, exigindo
     * permissão de **edição** (§14). No-op no armazenamento se a ficha já não tinha avatar.
     * `ResourceNotFoundException` se a ficha não existir; `UnauthorizedAccessException` se o autor
     * não puder editá-la. Emite `ficha:alterada` após persistir, mesmo racional de `alterarImagem`.
     */
    async excluirImagem(dto: FichaImagemExcluirDto, usuarioAtivo: JwtPayload): Promise<FichaImagemAlteradaDto> {
        // A ficha precisa existir e ser editável por quem pede
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.id,
        };

        const fichaEncontrada = await this.recuperarFichaExistente(fichaRecuperarDto);

        await this.validarPermissaoEdicao(fichaEncontrada, usuarioAtivo);
        validarMotorDaFicha(fichaEncontrada);

        // Apaga o arquivo e limpa o caminho
        await this.apagarImagem(fichaEncontrada);

        const fichaImagemInternoAlterarDto: FichaImagemInternoAlterarDto = {
            id: dto.id,
            imagemUrl: null,
        };

        const imagemAlterada = await this.fichaRepository.alterarImagem(fichaImagemInternoAlterarDto);

        // Avisa a sala da ficha e as listas
        this.emitirImagemAlterada(fichaEncontrada, null);

        return imagemAlterada;
    }

    /**
     * Exclui uma ficha (soft delete), exigindo permissão de **edição** (§14): só o dono ou o mestre
     * da campanha. `ResourceNotFoundException` se a ficha não existir; `UnauthorizedAccessException`
     * se o autor não puder editá-la.
     */
    async excluirFicha(dto: FichaExcluirDto, usuarioAtivo: JwtPayload): Promise<void> {
        // A ficha precisa existir e ser editável por quem pede
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.id,
        };

        const fichaEncontrada = await this.recuperarFichaExistente(fichaRecuperarDto);

        await this.validarPermissaoEdicao(fichaEncontrada, usuarioAtivo);
        validarMotorDaFicha(fichaEncontrada);

        // Marca como excluída
        await this.fichaRepository.excluirFicha(dto);

        // Avisa a campanha onde ela estava
        const rolagemFichaRecortesInvalidarDto: RolagemFichaRecortesInvalidarDto = {
            fichaId: fichaEncontrada.id,
            campanhaIds: fichaEncontrada.campanhaId === null ? [] : [fichaEncontrada.campanhaId],
        };

        await this.campanhaGateway.avisarFichaMudouDeRecorte(rolagemFichaRecortesInvalidarDto);
    }

    /**
     * ── Ficha de criatura (M4, `m4-03`) ──────────────────────────────────────────────────────
     * Ferramenta do mestre para ameaças (`docs/core/guia_de_mestre-v4.2.0.md` — "Guia de Criação
     * de Ameaças"). Só o **mestre** cria (§14 — "criar criatura/NPC": mestre irrestrito, demais
     * nunca; sem delegação de dono, diferente de jogador); dono é sempre o próprio mestre — dentro
     * de uma campanha (mestre daquela campanha) ou solto no acervo (m4-11: mestre de **alguma**
     * campanha, já que VD/NA continuam calibrados a um grupo que só existe dentro de uma campanha).
     *
     * **Contratos de operação próprios** (`FichaCriatura*Dto`, decisão de abertura da task — ver
     * `shared/src/dtos/ficha/ficha-criatura-operacao.dtos.ts`), não uma união em cima dos contratos
     * de jogador. O `FichaRepository` continua único e sem duplicação (`criarFicha`/
     * `recuperarPorId`/`alterarFicha` já são SQL agnóstico da forma do JSONB — só `colunasResumo()`,
     * não usada aqui, é jogador-específica): a ponte entre os dois contratos de tipo acontece só
     * aqui, num cast documentado — o `dados` armazenado sempre foi JSONB, o tipo do repositório
     * sempre foi uma promessa de forma no lado do TypeScript, nunca uma garantia de runtime (mesmo
     * para jogador).
     *
     * **Sem regra de negócio duplicada** (§16 proibição — "nenhuma regra de criação duplicada fora
     * do motor"): a única validação de domínio é `validarFichaCriatura`
     * (`m4-02`) — mesmo padrão de `validarDadosContraRegras`, mas sem as camadas extras que só
     * fazem sentido para o formato de jogador (Maestria, Identidade, Contrato, munição).
     *
     * **Visibilidade oculta por padrão, sem mudança de mecanismo** (§14 — "Regras fundamentais":
     * "invisíveis aos jogadores por padrão; reveláveis via `usuario_ficha_acesso`. Sem caso
     * especial."): dono = mestre e nenhum jogador ganha acesso automático — o mesmo
     * `validarPermissaoVisualizacao`/`validarPermissaoEdicao` já usados por `recuperarFicha`/
     * `alterarFicha` (só olham `usuarioId`/`campanhaId`, nunca a forma de `dados`) bastam, reusados
     * tal como estão. Exclusão (`excluirFicha`) e acesso (`concederAcesso`/`revogarAcesso`/
     * `listarAcessos`) já são 100% agnósticos de tipo — reusa as mesmas rotas, sem DTO próprio.
     *
     * **Tempo real — `ficha:criada` não é emitido na criação.** `CampanhaGateway.emitirFichaCriada`
     * monta o resumo direto de `ficha.dados.classe`/`.estado.vidaAtual` (forma de jogador) e
     * transmite pra sala `campanha:<id>` **inteira** — qualquer membro, sem checar permissão
     * (§14: a visualização do documento é mais restrita que a sala). Chamá-lo aqui vazaria
     * nome/vida da criatura recém-criada a todo jogador da campanha antes de qualquer revelação
     * deliberada, contradizendo a regra de "invisível por padrão" acima — por isso a criação de
     * criatura **não** transmite `ficha:criada` (mesma lógica do `if (campanhaId === null) return`
     * já existente ali, aplicada por tipo em vez de por ausência de campanha). `emitirFichaAlterada`
     * já é seguro de reusar sem essa ressalva: ele só atinge a sala `ficha:<id>`, cuja entrada
     * (`FichaGateway.entrar`) já exige a mesma permissão de visualização via
     * `recuperarFicha` — quem está na sala já podia ver a ficha.
     */
    async criarFichaCriatura(dto: FichaCriaturaCriarDto, usuarioAtivo: JwtPayload): Promise<FichaCriaturaCriadaDto> {
        // O pedido veio com os campos.
        validarEstrutura<FichaCriaturaCriarDto>(dto);

        // Só o mestre cria ameaça
        const fichaMestreConferirDto: FichaMestreConferirDto = {
            campanhaId: dto.campanhaId,
        };

        const membroAtivo = await this.exigirMestre(fichaMestreConferirDto, usuarioAtivo);

        // A criatura nasce nas regras do site, que têm de ser as da campanha
        const motor = obterMotorParaCriarFicha();

        if (membroAtivo) {
            const fichaDaRequisicao = {
                motor: motor.codigo,
            };

            validarMotorDaCampanha(membroAtivo, fichaDaRequisicao);
        }

        // Confere o documento e a distribuição de atributos da criação
        validarDadosCriaturaContraRegras(dto.dados, motor.ficha);

        const distribuicao: Parameters<MotorFicha["validarRealocacaoAtributos"]>[0] = {
            vd: dto.dados.vd,
            atributosFinal: dto.dados.atributos,
        };

        const violacoesDistribuicao = motor.ficha.validarRealocacaoAtributos(distribuicao);

        if (violacoesDistribuicao.length > 0) {
            throw new BusinessException(`Ficha de criatura inválida: ${violacoesDistribuicao.join("; ")}`);
        }

        validarCor(dto.cor);

        // Grava a ficha de criatura do mestre
        const fichaInternoCriarDto: FichaInternoCriarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
            tipo: TipoFichaEnum.CRIATURA,
            motor: motor.codigo,
            nome: dto.nome,
            cor: dto.cor ?? null,
            dados: dto.dados as unknown as FichaJogadorDadosDto,
        };

        const fichaCriada = await this.fichaRepository.criarFicha(fichaInternoCriarDto);
        const criatura = fichaCriada as unknown as FichaCriaturaCriadaDto;

        return criatura;
    }

    /**
     * Quem cria ameaça é mestre: da campanha informada ou, sem campanha, de alguma (m4-11). Devolve o
     * vínculo, ou `null` quando não há campanha.
     */
    private async exigirMestre(
        dto: FichaMestreConferirDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CampanhaMembroInternoRecuperadoDto | null> {
        if (dto.campanhaId === null) {
            const usuarioRecuperarDto: UsuarioRecuperarDto = {
                id: usuarioAtivo.sub,
            };

            const totalComoMestre = await this.campanhaRepository.contarCampanhasComoMestre(usuarioRecuperarDto);

            if (totalComoMestre === 0) {
                throw new UnauthorizedAccessException();
            }

            return null;
        }

        const fichaMestreAlvoConferirDto: FichaMestreAlvoConferirDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const mestre = await this.validarMestreAlvo(fichaMestreAlvoConferirDto);

        return mestre;
    }

    /** Recupera uma ficha de criatura pelo `id` — mesma permissão de visualização de `recuperarFicha` (§14). */
    async recuperarFichaCriatura(
        dto: FichaCriaturaRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<FichaCriaturaRecuperadaDto> {
        // A ficha precisa existir e quem pede precisa poder vê-la
        const fichaEncontrada = await this.recuperarFichaExistente(dto);
        const ehSoVisualizador = await this.validarPermissaoVisualizacao(fichaEncontrada, usuarioAtivo);

        validarTipoFicha(fichaEncontrada, TipoFichaEnum.CRIATURA);

        // Quem só vê não recebe os campos privados
        const visivel = ehSoVisualizador ? this.semCamposPrivados(fichaEncontrada) : fichaEncontrada;
        const criatura = visivel as unknown as FichaCriaturaRecuperadaDto;

        return criatura;
    }

    /**
     * Altera `nome` e o documento de jogo de uma ficha de criatura — mesma permissão de edição de
     * `alterarFicha` (§14: só o dono, que é sempre o mestre). O `id` vem no DTO (montado pela
     * controller com o `@Param`).
     */
    async alterarFichaCriatura(
        dto: FichaCriaturaInternoAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<FichaCriaturaAlteradaDto> {
        // O pedido veio com os campos.
        validarEstrutura<FichaCriaturaInternoAlterarDto>(dto);

        // A criatura precisa existir e ser editável por quem pede
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.id,
        };

        const fichaEncontrada = await this.recuperarFichaExistente(fichaRecuperarDto);

        await this.validarPermissaoEdicao(fichaEncontrada, usuarioAtivo);

        // Confere o documento contra as regras dela
        validarMotorDaFicha(fichaEncontrada);
        validarTipoFicha(fichaEncontrada, TipoFichaEnum.CRIATURA);
        validarDadosCriaturaContraRegras(dto.dados, obterMotorDoRegistro(fichaEncontrada).ficha);
        validarCor(dto.cor);
        validarImagemFoco(dto.imagemFoco);

        // Grava sem perder os campos privados que não vieram
        const dadosRecebidos = dto.dados as unknown as FichaJogadorDadosDto;

        const fichaInternoAlterarDto: FichaInternoAlterarDto = {
            id: dto.id,
            nome: dto.nome,
            cor: dto.cor,
            imagemFoco: dto.imagemFoco,
            oculta: dto.oculta,
            dados: preservarCamposPrivados(fichaEncontrada.dados, dadosRecebidos),
        };

        const fichaAlterada = await this.fichaRepository.alterarFicha(fichaInternoAlterarDto);

        // Avisa a sala da ficha e as listas
        this.emitirFichaAlterada(fichaAlterada);

        const fichaRecortesEmitirDto: FichaRecortesEmitirDto = {
            anterior: fichaEncontrada,
            posterior: fichaAlterada,
            tipoForcado: TipoFichaEnum.CRIATURA,
        };

        this.emitirRecortesAlterados(fichaRecortesEmitirDto);

        // Ocultar ou exibir muda quem enxerga
        if (fichaEncontrada.oculta !== fichaAlterada.oculta) {
            const fichaVisibilidadeAlteradaDto: FichaVisibilidadeAlteradaDto = {
                // Criatura sempre pertence a uma campanha (sem "avulsa" — entregável 2); `campanhaId`
                // chega `number | null` no tipo do repositório (agnóstico de tipo de ficha), mas nunca
                // é `null` em runtime aqui.
                campanhaId: fichaAlterada.campanhaId!,
            };

            this.campanhaGateway.emitirFichaVisibilidadeAlterada(fichaVisibilidadeAlteradaDto);
        }

        const criatura = fichaAlterada as unknown as FichaCriaturaAlteradaDto;

        return criatura;
    }

    /** Cria NPC para o mestre da campanha ou, solto, para mestre de alguma campanha. */
    async criarFichaNpc(dto: FichaNpcCriarDto, usuarioAtivo: JwtPayload): Promise<FichaNpcCriadaDto> {
        // O pedido veio com os campos.
        validarEstrutura<FichaNpcCriarDto>(dto);

        // Só o mestre cria NPC
        const fichaMestreConferirDto: FichaMestreConferirDto = {
            campanhaId: dto.campanhaId,
        };

        const mestre = await this.exigirMestre(fichaMestreConferirDto, usuarioAtivo);

        // O NPC nasce nas regras do site, que têm de ser as da campanha
        const motor = obterMotorParaCriarFicha();

        if (mestre) {
            const fichaDaRequisicao = {
                motor: motor.codigo,
            };

            validarMotorDaCampanha(mestre, fichaDaRequisicao);
        }

        // Confere o documento
        validarDadosNpc(dto.dados, true, motor.ficha);
        validarCor(dto.cor);

        // Grava a ficha; a fronteira com o JSONB é a mesma da criatura (m4-03)
        const dados = resolverCondicoesNpc(dto.dados, motor.ficha);

        const fichaInternoCriarDto: FichaInternoCriarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
            tipo: TipoFichaEnum.NPC,
            motor: motor.codigo,
            nome: dto.nome,
            cor: dto.cor ?? null,
            dados: dados as unknown as FichaJogadorDadosDto,
        };

        const ficha = await this.fichaRepository.criarFicha(fichaInternoCriarDto);

        // Avisa a campanha de que entrou uma ficha
        const fichaEntradaCampanhaAvisarDto: FichaEntradaCampanhaAvisarDto = {
            ficha: ficha,
            tipo: TipoFichaEnum.NPC,
            oculta: false,
        };

        this.emitirFichaEntrouNaCampanha(fichaEntradaCampanhaAvisarDto);

        const npc = this.marcarNpc(ficha) as unknown as FichaNpcCriadaDto;

        return npc;
    }

    /** A mesma ficha marcada como NPC, na forma do contrato de NPC. */
    private marcarNpc(ficha: FichaCriadaDto | FichaRecuperadaDto): object {
        const alteracoes = {
            tipo: TipoFichaEnum.NPC,
        };

        const npc = copyWith<object, typeof alteracoes>(ficha, alteracoes);

        return npc;
    }

    /** Recupera NPC usando a mesma autorização de leitura e privacidade das demais fichas. */
    async recuperarFichaNpc(dto: FichaNpcRecuperarDto, usuarioAtivo: JwtPayload): Promise<FichaNpcRecuperadaDto> {
        // Busca com a mesma permissão das demais fichas
        const ficha = await this.recuperarFicha(dto, usuarioAtivo);

        validarTipoFicha(ficha, TipoFichaEnum.NPC);

        const npc = this.marcarNpc(ficha) as unknown as FichaNpcRecuperadaDto;

        return npc;
    }

    /** Altera o documento de NPC sem recalcular máximos; leitor nunca ganha edição. */
    async alterarFichaNpc(dto: FichaNpcInternoAlterarDto, usuarioAtivo: JwtPayload): Promise<FichaNpcAlteradaDto> {
        // O NPC precisa existir e ser editável por quem pede
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.id,
        };

        const ficha = await this.recuperarFichaExistente(fichaRecuperarDto);

        await this.validarPermissaoEdicao(ficha, usuarioAtivo);

        // Confere o documento; competências só são exigidas de quem já as tem
        validarMotorDaFicha(ficha);
        validarTipoFicha(ficha, TipoFichaEnum.NPC);

        const anteriores = ficha.dados as unknown as FichaNpcDadosDto;
        const motor = obterMotorDoRegistro(ficha).ficha;

        validarDadosNpc(dto.dados, anteriores.competencias !== undefined, motor);
        validarCor(dto.cor);
        validarImagemFoco(dto.imagemFoco);

        // Grava sem recalcular máximos nem perder os campos privados
        const comPrivados = preservarCamposPrivados(anteriores, dto.dados);
        const dados = resolverCondicoesNpc(comPrivados, motor, anteriores);

        const fichaInternoAlterarDto: FichaInternoAlterarDto = {
            id: dto.id,
            nome: dto.nome,
            cor: dto.cor === undefined ? ficha.cor : dto.cor,
            imagemFoco: dto.imagemFoco === undefined ? ficha.imagemFoco : dto.imagemFoco,
            oculta: dto.oculta ?? ficha.oculta,
            dados: dados as unknown as FichaJogadorDadosDto,
        };

        const alterada = await this.fichaRepository.alterarFicha(fichaInternoAlterarDto);

        // Avisa a sala da ficha e as listas
        this.emitirFichaAlterada(alterada);

        const fichaRecortesEmitirDto: FichaRecortesEmitirDto = {
            anterior: ficha,
            posterior: alterada,
            tipoForcado: TipoFichaEnum.NPC,
        };

        this.emitirRecortesAlterados(fichaRecortesEmitirDto);

        // Ocultar ou exibir muda quem enxerga
        if (alterada.campanhaId !== null && ficha.oculta !== alterada.oculta) {
            const fichaVisibilidadeAlteradaDto: FichaVisibilidadeAlteradaDto = {
                campanhaId: alterada.campanhaId,
            };

            this.campanhaGateway.emitirFichaVisibilidadeAlterada(fichaVisibilidadeAlteradaDto);
        }

        const npc = this.marcarNpc(alterada) as unknown as FichaNpcAlteradaDto;

        return npc;
    }

    /** Ajusta Vida/Energia na fonte da ficha; máximos, recarga e demais campos ficam intactos. */
    async alterarVitalidadeNpc(
        dto: FichaNpcVitalidadeInternoAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<FichaNpcAlteradaDto> {
        // O NPC precisa existir e ser editável por quem pede
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.id,
        };

        const ficha = await this.recuperarFichaExistente(fichaRecuperarDto);

        await this.validarPermissaoEdicao(ficha, usuarioAtivo);

        // Algum recurso foi informado, e com o tipo certo
        validarMotorDaFicha(ficha);
        validarTipoFicha(ficha, TipoFichaEnum.NPC);
        validarVitalidadeNpc(dto);

        // Grava com o Morrendo resolvido pela Vida
        const dados = ficha.dados as unknown as FichaNpcDadosDto;

        const vitalidade: Parameters<MotorFicha["resolverMorrendo"]>[0] = {
            vidaAtual: dto.vidaAtual ?? dados.vidaAtual,
            morrendo: dto.morrendo ?? dados.condicoes?.morrendo ?? false,
        };

        const fichaNpcVitalidadeInternoAlterarDto: FichaNpcVitalidadeInternoAlterarDto = {
            id: dto.id,
            vidaAtual: dto.vidaAtual,
            energiaAtual: dto.energiaAtual,
            morrendo: obterMotorDoRegistro(ficha).ficha.resolverMorrendo(vitalidade),
        };

        const alterada = await this.fichaRepository.alterarVitalidadeNpc(fichaNpcVitalidadeInternoAlterarDto);

        // Avisa a sala da ficha e as listas
        this.emitirFichaAlterada(alterada);

        const fichaRecortesEmitirDto: FichaRecortesEmitirDto = {
            anterior: ficha,
            posterior: alterada,
            tipoForcado: TipoFichaEnum.NPC,
        };

        this.emitirRecortesAlterados(fichaRecortesEmitirDto);

        const npc = this.marcarNpc(alterada) as unknown as FichaNpcAlteradaDto;

        return npc;
    }

    /**
     * Avisa a sala ampla `campanha:<id>` que uma ficha passou a pertencer à campanha (criação ou
     * atribuição). A decisão de **o que** trafega é daqui, não do gateway
     * (fix-ficha-oculta-eventos-campanha): só uma ficha de JOGADOR **não oculta** — a que todo membro
     * já vê no Esquadrão — vai como resumo em `ficha:criada`. Ficha oculta e criatura/NPC (invisível
     * por padrão, §14) viram só o invalidador sem identidade `ficha:recortes-alterados`: mestre e
     * dono refazem o GET e a encontram no próprio recorte, e o terceiro refaz e não acha nada. Resta
     * a inferência de que "alguma ficha mudou" — mesma já aceita para as flags desse evento.
     */
    private emitirFichaEntrouNaCampanha(dto: FichaEntradaCampanhaAvisarDto): void {
        const campanhaId = dto.ficha.campanhaId;

        if (campanhaId === null) {
            return;
        }

        const ehJogador = dto.tipo === TipoFichaEnum.JOGADOR;

        // Só o agente visível vai como resumo para a sala inteira
        if (ehJogador && !dto.oculta) {
            this.campanhaGateway.emitirFichaCriada(dto.ficha);
            return;
        }

        const fichaCampanhaRecortesAlteradosDto: FichaCampanhaRecortesAlteradosDto = {
            campanhaId: campanhaId,
            fichas: true,
            membros: ehJogador,
        };

        this.campanhaGateway.emitirFichaRecortesAlterados(fichaCampanhaRecortesAlteradosDto);
    }

    /**
     * Compara somente os campos materializados nas duas projeções de campanha. Assim dinheiro,
     * anotações e demais conteúdo do documento continuam em `ficha:alterada`, mas não provocam GET
     * de listas. Ausência e `false` das condições são normalizados para o mesmo valor.
     * A ficha 5.0.0 grava na `FichaAgenteService`, que chama este aviso depois de confirmar (m15-01).
     */
    emitirRecortesAlterados(dto: FichaRecortesEmitirDto): void {
        const { anterior, posterior } = dto;

        if (posterior.campanhaId === null) {
            return;
        }

        // Compara o que cada lista mostra, antes e depois
        const tipo = dto.tipoForcado ?? anterior.tipo ?? TipoFichaEnum.JOGADOR;
        const listaAntes = JSON.stringify(recorteListaFichas(anterior, tipo));
        const listaDepois = JSON.stringify(recorteListaFichas(posterior, tipo));
        const fichas = listaAntes !== listaDepois;

        const membros =
            tipo === TipoFichaEnum.JOGADOR &&
            JSON.stringify(recorteListaMembros(anterior)) !== JSON.stringify(recorteListaMembros(posterior));

        // Só avisa o que mudou
        if (fichas || membros) {
            const fichaCampanhaRecortesAlteradosDto: FichaCampanhaRecortesAlteradosDto = {
                campanhaId: posterior.campanhaId,
                fichas: fichas,
                membros: membros,
            };

            this.campanhaGateway.emitirFichaRecortesAlterados(fichaCampanhaRecortesAlteradosDto);
        }
    }

    /** O aviso vai igual para todos na sala da ficha, então sai sem os campos privados (m3-50). */
    private emitirFichaAlterada(ficha: FichaAlteradaDto): void {
        const alteracoes = {
            dados: omitirCamposPrivados(ficha.dados),
        };

        const fichaAlteradaDto: FichaAlteradaDto = copyWith(ficha, alteracoes);

        this.campanhaGateway.emitirFichaAlterada(fichaAlteradaDto);
    }

    /** Um agente 5.0.0 mudou: o combate aberto que o tem mostra os números novos (m15-05). */
    sincronizarCombate(dto: FichaCombateSincronizarDto): void {
        this.campanhaGateway.avisarFichaMudou(dto);
    }

    /**
     * Importação administrativa de ficha (`ficha-json-exportar-importar-admin`): recebe o arquivo
     * exportado pelo acervo e cria a ficha **solta** no acervo do administrador. Valida como a edição
     * de cada tipo (`alterarFichaCriatura`/`alterarFichaNpc`), não como a criação: as regras do jogo
     * valem, mas a distribuição de atributos da criação de criatura não — uma criatura ajustada depois
     * de criada precisa voltar igual. Sem campanha, nenhum evento de sala é emitido.
     */
    async importarFicha(dto: FichaImportarDto, usuarioAtivo: JwtPayload): Promise<FichaImportadaDto> {
        // Só o administrador importa
        if (usuarioAtivo.tipo !== TipoUsuarioEnum.ADMIN) {
            throw new UnauthorizedAccessException();
        }

        // O arquivo precisa ser uma ficha exportada, com nome
        const ficha = dto?.ficha;

        if (!ficha || ficha.formato !== FORMATO_DO_ARQUIVO || ficha.versao !== VERSAO_DO_ARQUIVO) {
            throw new BusinessException(ARQUIVO_INVALIDO);
        }

        if (typeof ficha.nome !== "string" || !ficha.nome.trim()) {
            throw new BusinessException("A ficha importada não tem nome");
        }

        // E das regras do site que importa; o da 4.1.4 exporta sem a marca (m12-06)
        const motorDoArquivo = ficha.motor ?? TipoMotorEnum.V4;

        if (!Object.values(TipoMotorEnum).includes(motorDoArquivo)) {
            throw new BusinessException(ARQUIVO_INVALIDO);
        }

        if (motorDoArquivo !== recuperarMotorDaRequisicao()) {
            const registroDoArquivo = {
                motor: motorDoArquivo,
            };

            const { versaoRegras } = obterMotorDoRegistro(registroDoArquivo);

            throw new BusinessException(
                `Este arquivo é de uma ficha das regras ${versaoRegras}. Abra o site dessa versão para importá-lo.`,
            );
        }

        // Confere o documento como na edição do tipo
        const motor = obterMotorParaCriarFicha();

        validarCor(ficha.cor);

        let dados: FichaJogadorDadosDto;

        if (ficha.tipo === TipoFichaEnum.CRIATURA) {
            validarDadosCriaturaContraRegras(ficha.dados, motor.ficha);
            dados = ficha.dados as unknown as FichaJogadorDadosDto;
        } else if (ficha.tipo === TipoFichaEnum.NPC) {
            // Mesmo critério de `alterarFichaNpc`: competências só são exigidas de NPC que já as tem.
            validarDadosNpc(ficha.dados, ficha.dados?.competencias !== undefined, motor.ficha);
            dados = resolverCondicoesNpc(ficha.dados, motor.ficha) as unknown as FichaJogadorDadosDto;
        } else {
            throw new BusinessException("Só é possível importar ficha de Criatura ou de NPC");
        }

        // Cria a ficha solta no acervo de quem importou
        const fichaInternoCriarDto: FichaInternoCriarDto = {
            campanhaId: null,
            usuarioId: usuarioAtivo.sub,
            tipo: ficha.tipo,
            motor: motor.codigo,
            nome: ficha.nome.trim(),
            cor: ficha.cor ?? null,
            dados: dados,
        };

        const criada = await this.fichaRepository.criarFicha(fichaInternoCriarDto);

        const fichaImportadaDto: FichaImportadaDto = {
            id: criada.id,
            tipo: ficha.tipo,
        };

        return fichaImportadaDto;
    }

    /**
     * Duplica uma ficha (m3-52, item 26): clona o documento de jogo (`dados`) e cria uma ficha nova
     * com nome `"<nome> (cópia)"`, dono = quem duplicou (nunca o dono original) e sem herdar acessos
     * de visualização (`usuario_ficha_acesso`) — o clone nasce sem nenhuma concessão, já que
     * `criarFicha` nunca as toca. Exige permissão de **edição** da ficha original (§14: só dono ou
     * mestre). Reusa `criarFicha` por inteiro (mesmo snapshot de máximas/preset de Iniciativa/
     * validação contra o motor da ficha), então o retorno é o próprio `FichaCriadaDto` — a duplicação
     * **é** uma criação, sem DTO de saída dedicado. `ResourceNotFoundException` se a ficha original
     * não existir; `UnauthorizedAccessException` se o autor não puder editá-la.
     *
     * **Adaptação de escopo (m3-52, a pedido do autor).** A spec original previa o clone nascendo
     * **solto** (sem campanha) — hoje possível (`campanha_id` nullable, m3-28), mas a superfície de
     * duplicar segue restrita ao **painel da campanha** (`CampanhaDetalhe`), como decidido em m3-52:
     * duplicar uma ficha **em campanha** clona **na mesma campanha** (`campanhaId` repassado
     * intacto); duplicar uma ficha **solta** (hipotético — sem affordance no acervo ainda) clonaria
     * solta também, pela mesma passagem direta. Trazer "duplicar" para o acervo é um passo futuro,
     * não coberto por esta task.
     */
    async duplicarFicha(dto: FichaDuplicarDto, usuarioAtivo: JwtPayload): Promise<FichaCriadaDto> {
        // A original precisa existir e ser editável por quem duplica
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.id,
        };

        const fichaOriginal = await this.recuperarFichaExistente(fichaRecuperarDto);

        await this.validarPermissaoEdicao(fichaOriginal, usuarioAtivo);
        validarMotorDaFicha(fichaOriginal);

        const motor = obterMotorParaCriarFicha();

        // Criatura e NPC vão direto ao repositório, sem o retrato e a rolagem do agente (m4-11)
        if (fichaOriginal.tipo !== undefined && fichaOriginal.tipo !== TipoFichaEnum.JOGADOR) {
            const fichaInternoCriarDto: FichaInternoCriarDto = {
                campanhaId: fichaOriginal.campanhaId,
                usuarioId: usuarioAtivo.sub,
                tipo: fichaOriginal.tipo,
                motor: motor.codigo,
                nome: `${fichaOriginal.nome} (cópia)`,
                cor: fichaOriginal.cor,
                dados: fichaOriginal.dados,
            };

            const copia = await this.fichaRepository.criarFicha(fichaInternoCriarDto);

            return copia;
        }

        // O agente passa pela criação inteira
        const fichaCriarDto: FichaCriarDto = {
            campanhaId: fichaOriginal.campanhaId ?? undefined,
            nome: `${fichaOriginal.nome} (cópia)`,
            cor: fichaOriginal.cor,
            dados: fichaOriginal.dados,
        };

        const clone = await this.criarFicha(fichaCriarDto, usuarioAtivo);

        return clone;
    }

    /**
     * Move a ficha entre o acervo solto e uma campanha (m3-28) — cardinalidade 1:N (no máximo uma
     * campanha por vez; reatribuir **move**). Só o **dono ou o mestre atual** da ficha atribuem/
     * desatribuem (`validarPermissaoEdicao`, mesma regra de edição — §14); atribuir a uma campanha
     * (`campanhaId !== null`) exige que o **dono da ficha** seja membro dela (`validarMembroAlvo`,
     * mesma checagem da concessão de acesso — m3-04); `campanhaId: null` desatribui sem checagem
     * extra. Ao entrar numa campanha nova, avisa a sala dela por `emitirFichaEntrouNaCampanha` — o
     * mesmo caminho de `criarFicha` (m3-05): resumo em `ficha:criada` só para JOGADOR visível,
     * invalidador sem identidade para oculta/criatura/NPC; ao sair de uma
     * campanha (desatribuir ou mover para outra), emite `ficha:removida-da-campanha` (só o
     * `campanhaId`, sem `fichaId`) na sala que ela deixou, para qualquer tipo de ficha — os membros
     * conectados refazem o recorte e a ficha some do Esquadrão sem recarregar.
     * `ResourceNotFoundException` se a ficha não existir; `UnauthorizedAccessException` se o autor não puder
     * editá-la ou o dono não for membro (JOGADOR) ou mestre (CRIATURA/NPC) da campanha-alvo.
     *
     * **CRIATURA/NPC — mestre, não só membro (m4-11).** Quem cria criatura/NPC é sempre mestre
     * (§14); atribuí-la exige a mesma trava, senão um jogador membro-comum bastaria para "adotar"
     * uma Ameaça alheia. **Sem emitir `ficha:criada`** para os dois tipos: o evento monta o resumo
     * na forma de jogador e transmite para a sala `campanha:<id>` inteira sem checar permissão — a
     * mesma razão já documentada em `criarFichaCriatura` (invisível por padrão, §14); vai só o
     * invalidador `ficha:recortes-alterados`.
     */
    async atribuirCampanha(
        dto: FichaCampanhaInternoAtribuirDto,
        usuarioAtivo: JwtPayload,
    ): Promise<FichaCampanhaAtribuidaDto> {
        // O pedido veio com os campos.
        validarEstrutura<FichaCampanhaInternoAtribuirDto>(dto);

        // A ficha precisa existir e ser editável por quem pede
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.id,
        };

        const fichaEncontrada = await this.recuperarFichaExistente(fichaRecuperarDto);

        await this.validarPermissaoEdicao(fichaEncontrada, usuarioAtivo);
        validarMotorDaFicha(fichaEncontrada);

        const tipo = fichaEncontrada.tipo ?? TipoFichaEnum.JOGADOR;
        const ehJogador = tipo === TipoFichaEnum.JOGADOR;

        // Para entrar, o dono precisa ter lugar na campanha de destino
        if (dto.campanhaId !== null) {
            this.validarDonoAoEntrar(fichaEncontrada, usuarioAtivo);

            const alvo = {
                campanhaId: dto.campanhaId,
                usuarioId: fichaEncontrada.usuarioId,
            };

            const membroAlvo = ehJogador ? await this.validarMembroAlvo(alvo) : await this.validarMestreAlvo(alvo);

            validarMotorDaCampanha(membroAlvo, fichaEncontrada);
        }

        // Move a ficha
        const fichaAtribuida = await this.fichaRepository.atribuirCampanha(dto);
        const mudouDeCampanha = dto.campanhaId !== fichaEncontrada.campanhaId;

        // As rolagens do agente mudam de recorte nas duas campanhas
        if (ehJogador && mudouDeCampanha) {
            const rolagemFichaRecortesInvalidarDto: RolagemFichaRecortesInvalidarDto = {
                fichaId: fichaEncontrada.id,
                campanhaIds: this.juntarCampanhaIds(fichaEncontrada.campanhaId, dto.campanhaId),
            };

            await this.campanhaGateway.avisarFichaMudouDeRecorte(rolagemFichaRecortesInvalidarDto);
        }

        // Avisa a campanha que recebeu e a que perdeu
        if (dto.campanhaId !== null && mudouDeCampanha) {
            // Atribuir não muda tipo nem ocultação: a decisão usa o estado lido antes da mutação.
            const fichaEntradaCampanhaAvisarDto: FichaEntradaCampanhaAvisarDto = {
                ficha: fichaAtribuida,
                tipo: tipo,
                oculta: fichaEncontrada.oculta,
            };

            this.emitirFichaEntrouNaCampanha(fichaEntradaCampanhaAvisarDto);
        }

        if (fichaEncontrada.campanhaId !== null && mudouDeCampanha) {
            const fichaCampanhaRemovidaDto: FichaCampanhaRemovidaDto = {
                campanhaId: fichaEncontrada.campanhaId,
            };

            this.campanhaGateway.emitirFichaRemovidaDaCampanha(fichaCampanhaRemovidaDto);
        }

        const fichaCampanhaAtribuidaDto: FichaCampanhaAtribuidaDto = {
            id: fichaAtribuida.id,
            campanhaId: fichaAtribuida.campanhaId,
        };

        return fichaCampanhaAtribuidaDto;
    }

    /**
     * Na 5.0.0, só o dono põe a ficha numa campanha (m15-01). O Mestre da campanha da original edita a
     * cópia enquanto ela está solta, e essa permissão não chega a escolher onde o agente joga.
     */
    private validarDonoAoEntrar(ficha: FichaRecuperadaDto, usuarioAtivo: JwtPayload): void {
        if (ficha.motor === TipoMotorEnum.V5 && ficha.usuarioId !== usuarioAtivo.sub) {
            throw new UnauthorizedAccessException();
        }
    }

    /**
     * Concede acesso de **visualização** de uma ficha a outro membro da campanha
     * (`usuario_ficha_acesso`, §14) — m3-04. Só o **dono** ou o **mestre** concedem
     * (`validarPermissaoEdicao`, reusando a mesma regra de permissão — proibição #28); o alvo precisa
     * ser membro da campanha (`ResourceNotFoundException('Membro')` caso contrário). Idempotente: se já
     * houver concessão ativa, devolve a existente sem inserir de novo (a unicidade do par é garantida
     * pelo índice `uix_usuario_ficha_acesso_ficha_usuario_ativo`). `ResourceNotFoundException` se a
     * ficha não existir; `UnauthorizedAccessException` se o autor não puder conceder.
     */
    async concederAcesso(dto: FichaAcessoConcederDto, usuarioAtivo: JwtPayload): Promise<FichaAcessoConcedidoDto> {
        // O pedido veio com os campos.
        validarEstrutura<FichaAcessoConcederDto>(dto);

        // A ficha precisa existir e ser editável por quem concede
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.fichaId,
        };

        const fichaEncontrada = await this.recuperarFichaExistente(fichaRecuperarDto);

        await this.validarPermissaoEdicao(fichaEncontrada, usuarioAtivo);

        // O alvo é membro da campanha
        const fichaMembroAlvoConferirDto: FichaMembroAlvoConferirDto = {
            campanhaId: fichaEncontrada.campanhaId,
            usuarioId: dto.usuarioId,
        };

        await this.validarMembroAlvo(fichaMembroAlvoConferirDto);

        // Concessão repetida devolve a que já existe
        const fichaAcessoInternoRecuperarDto: FichaAcessoInternoRecuperarDto = {
            fichaId: dto.fichaId,
            usuarioId: dto.usuarioId,
        };

        const acessoExistente = await this.fichaRepository.recuperarAcesso(fichaAcessoInternoRecuperarDto);

        if (acessoExistente) {
            const fichaAcessoConcedidoDto: FichaAcessoConcedidoDto = {
                id: acessoExistente.id,
                fichaId: dto.fichaId,
                usuarioId: dto.usuarioId,
            };

            return fichaAcessoConcedidoDto;
        }

        // Concede e avisa que a visibilidade mudou
        const acessoConcedido = await this.fichaRepository.concederAcesso(dto);

        this.emitirVisibilidadeDaFicha(fichaEncontrada);

        return acessoConcedido;
    }

    private emitirVisibilidadeDaFicha(ficha: FichaRecuperadaDto): void {
        if (ficha.campanhaId === null) {
            return;
        }

        const fichaVisibilidadeAlteradaDto: FichaVisibilidadeAlteradaDto = {
            campanhaId: ficha.campanhaId,
        };

        this.campanhaGateway.emitirFichaVisibilidadeAlterada(fichaVisibilidadeAlteradaDto);
    }

    /**
     * Revoga o acesso de visualização de uma ficha a um membro (soft delete de `usuario_ficha_acesso`,
     * §14) — m3-04. Só o **dono** ou o **mestre** revogam (`validarPermissaoEdicao` — proibição #28).
     * Idempotente: revogar uma concessão inexistente é um no-op. `ResourceNotFoundException` se a ficha
     * não existir; `UnauthorizedAccessException` se o autor não puder revogar.
     *
     * **Expulsão em tempo real (m3-51, item 27).** Após persistir, emite `ficha:acesso-revogado` na
     * sala `ficha:<id>` (`CampanhaGateway.emitirAcessoRevogado`) — se o alvo estiver com a ficha aberta,
     * o front o redireciona para fora da tela; o revogado nunca deveria continuar vendo um documento
     * que o REST já negaria num próximo `recuperarFicha`.
     */
    async revogarAcesso(dto: FichaAcessoRevogarDto, usuarioAtivo: JwtPayload): Promise<FichaAcessoRevogadoDto> {
        // A ficha precisa existir e ser editável por quem revoga
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.fichaId,
        };

        const fichaEncontrada = await this.recuperarFichaExistente(fichaRecuperarDto);

        await this.validarPermissaoEdicao(fichaEncontrada, usuarioAtivo);

        // Revoga a concessão
        await this.fichaRepository.revogarAcesso(dto);

        // Avisa, muda as listas e tira o revogado da sala
        const acessoRevogado: FichaAcessoRevogadoDto = {
            fichaId: dto.fichaId,
            usuarioId: dto.usuarioId,
        };

        this.campanhaGateway.emitirAcessoRevogado(acessoRevogado);
        this.emitirVisibilidadeDaFicha(fichaEncontrada);
        await this.campanhaGateway.expulsarUsuarioDaFicha(acessoRevogado);

        return acessoRevogado;
    }

    /**
     * Lista as concessões de visualização ativas de uma ficha (§14) — m3-04. Só o **dono** ou o
     * **mestre** enxergam a lista de acessos (`validarPermissaoEdicao` — quem gere as concessões).
     * `ResourceNotFoundException` se a ficha não existir; `UnauthorizedAccessException` caso contrário.
     */
    async listarAcessos(dto: FichaAcessosListarDto, usuarioAtivo: JwtPayload): Promise<FichaAcessoResumoDto[]> {
        // Só quem gere os acessos vê a lista
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.fichaId,
        };

        const fichaEncontrada = await this.recuperarFichaExistente(fichaRecuperarDto);

        await this.validarPermissaoEdicao(fichaEncontrada, usuarioAtivo);

        const acessos = await this.fichaRepository.listarAcessos(dto);

        return acessos;
    }

    /**
     * Garante permissão de **visualização** da ficha (§14): dono (posse), mestre da campanha (papel)
     * ou membro com concessão ativa em `usuario_ficha_acesso` — suspensa enquanto a ficha de
     * `JOGADOR` da campanha estiver oculta (`concessaoSuspensaPorOcultacao`). Do contrário lança
     * `UnauthorizedAccessException`. Devolve `true` quando quem pediu é **só-visualizador**
     * (nem dono, nem mestre) — usado por `recuperarFicha` para decidir se omite
     * `CAMPOS_PRIVADOS_FICHA` (m3-50).
     *
     * **Ficha solta (m3-28).** Sem `campanhaId`, não há campanha nem mestre a consultar — o ramo
     * de mestre fica atrás de `ficha.campanhaId !== null` (nunca chama `recuperarMembro` com
     * `null`); a visualização vira dono-ou-concessão explícita.
     */
    private async validarPermissaoVisualizacao(ficha: FichaRecuperadaDto, usuarioAtivo: JwtPayload): Promise<boolean> {
        const fichaVisibilidadeAvaliarDto: FichaVisibilidadeAvaliarDto = {
            ficha: ficha,
            usuarioId: usuarioAtivo.sub,
        };

        const ehSoVisualizador = await this.avaliarVisibilidadePara(fichaVisibilidadeAvaliarDto);

        return ehSoVisualizador;
    }

    /** A identidade pública só é reservada pela ocultação vigente de jogador em campanha. */
    async avaliarIdentidadeRolagem(dto: FichaRolagemIdentidadeAvaliarDto): Promise<boolean> {
        // Sem a ficha, a identidade fica reservada
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: dto.fichaId,
        };

        const ficha = await this.fichaRepository.recuperarPorId(fichaRecuperarDto);

        if (!ficha) {
            return true;
        }

        // Só a ocultação vigente reserva
        if (!concessaoSuspensaPorOcultacao(ficha)) {
            return false;
        }

        if (dto.usuarioId === null) {
            return true;
        }

        // Quem ainda enxerga a ficha vê a identidade
        const fichaVisibilidadeAvaliarDto: FichaVisibilidadeAvaliarDto = {
            ficha: ficha,
            usuarioId: dto.usuarioId,
        };

        const enxerga = await this.alcancaFicha(fichaVisibilidadeAvaliarDto);

        const reservada = !enxerga;

        return reservada;
    }

    /** A mesma decisão do REST, como sim ou não. */
    private async alcancaFicha(dto: FichaVisibilidadeAvaliarDto): Promise<boolean> {
        try {
            await this.avaliarVisibilidadePara(dto);

            return true;
        } catch (erro: unknown) {
            if (erro instanceof UnauthorizedAccessException) {
                return false;
            }

            throw erro;
        }
    }

    /**
     * Núcleo de `validarPermissaoVisualizacao` (§14), parametrizado por `usuarioId` em vez de
     * `JwtPayload` — permite avaliar a visibilidade de uma ficha para **outro** usuário que não o
     * requisitante (m8-04: `recuperarFichaParaAlvo` avalia para `usuarioAlvoId`, nunca para
     * `usuarioAtivo.sub`). A regra em si é a mesma, uma única vez (proibição #28); só quem chama
     * decide de qual identidade.
     */
    private async avaliarVisibilidadePara(dto: FichaVisibilidadeAvaliarDto): Promise<boolean> {
        const { ficha, usuarioId } = dto;

        // A trava da versão vale antes de qualquer permissão
        const fichaAcessoMotorConferirDto: FichaAcessoMotorConferirDto = {
            ficha: ficha,
            usuarioId: usuarioId,
        };

        await this.validarAcessoMotor(fichaAcessoMotorConferirDto);

        // Na campanha, o papel decide antes da posse
        if (ficha.campanhaId !== null) {
            const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
                campanhaId: ficha.campanhaId,
                usuarioId: usuarioId,
            };

            const membroEncontrado = await this.campanhaRepository.recuperarMembro(campanhaMembroInternoRecuperarDto);

            // m8-02: um espectador nunca vê ficha — nem a própria, se o mestre o rebaixou de JOGADOR
            // depois de ele já possuir uma (`CampanhaService.alterarPapelMembro`), nem por concessão
            // (decisão de produto #4: "uma concessão em usuario_ficha_acesso não amplia este papel").
            // Checado antes da posse para não deixar a ficha antiga do ex-jogador escapar pelo `return`
            // logo abaixo.
            if (membroEncontrado && this.campanhaService.ehEspectador(membroEncontrado)) {
                throw new UnauthorizedAccessException();
            }

            if (ficha.usuarioId === usuarioId) {
                return false;
            }

            if (membroEncontrado?.papel === TipoCampanhaMembroPapelEnum.MESTRE) {
                return false;
            }

            if (concessaoSuspensaPorOcultacao(ficha)) {
                throw new UnauthorizedAccessException();
            }
        } else {
            // Solta, é do dono e, na cópia, do mestre da original
            const fichaMestreOriginalConferirDto: FichaMestreOriginalConferirDto = {
                ficha: ficha,
                usuarioId: usuarioId,
            };

            if (ficha.usuarioId === usuarioId || (await this.ehMestreDaOriginal(fichaMestreOriginalConferirDto))) {
                return false;
            }
        }

        // Sobra a concessão de visualização
        const fichaAcessoInternoRecuperarDto: FichaAcessoInternoRecuperarDto = {
            fichaId: ficha.id,
            usuarioId: usuarioId,
        };

        const acessoConcedido = await this.fichaRepository.recuperarAcesso(fichaAcessoInternoRecuperarDto);

        if (!acessoConcedido) {
            throw new UnauthorizedAccessException();
        }

        return true;
    }

    /**
     * Ficha de uma versão ainda em teste só abre para testers e admins (m13-03); nem o dono escapa. Vale
     * antes de qualquer outra permissão e lê o tipo do usuário no banco, a cada vez.
     */
    private async validarAcessoMotor(dto: FichaAcessoMotorConferirDto): Promise<void> {
        if (!motorTemTrava(obterMotorDoRegistro(dto.ficha).codigo)) {
            return;
        }

        const fichaMotorInternoAvaliarDto: FichaMotorInternoAvaliarDto = {
            fichaId: dto.ficha.id,
            usuarioId: dto.usuarioId,
        };

        const alcanca = await this.fichaRepository.avaliarAcessoMotor(fichaMotorInternoAvaliarDto);

        if (!alcanca) {
            throw new UnauthorizedAccessException();
        }
    }

    /**
     * Ao ocultar, quem só lia pela concessão perde a leitura na hora: mesmo caminho de
     * `revogarAcesso` (`ficha:acesso-revogado` + saída da sala `ficha:<id>`), sem apagar a concessão.
     * Cada concessionário é reavaliado por `avaliarVisibilidadePara` sobre o estado já gravado — a
     * mesma decisão do REST, nunca uma lista paralela de quem perde. Roda **antes** de
     * `emitirFichaAlterada`, para o documento recém-ocultado não chegar a quem acabou de perdê-lo.
     */
    private async expulsarConcessionariosSuspensos(ficha: FichaRecuperadaDto): Promise<void> {
        if (!concessaoSuspensaPorOcultacao(ficha)) {
            return;
        }

        // Reavalia cada concessionário sobre o estado já gravado
        const fichaAcessosListarDto: FichaAcessosListarDto = {
            fichaId: ficha.id,
        };

        const acessos = await this.fichaRepository.listarAcessos(fichaAcessosListarDto);

        for (const acesso of acessos) {
            const fichaVisibilidadeAvaliarDto: FichaVisibilidadeAvaliarDto = {
                ficha: ficha,
                usuarioId: acesso.usuarioId,
            };

            const mantemLeitura = await this.alcancaFicha(fichaVisibilidadeAvaliarDto);

            if (mantemLeitura) {
                continue;
            }

            // Quem perdeu a leitura sai da sala, sem perder a concessão
            const acessoSuspenso: FichaAcessoRevogadoDto = {
                fichaId: ficha.id,
                usuarioId: acesso.usuarioId,
            };

            this.campanhaGateway.emitirAcessoRevogado(acessoSuspenso);
            await this.campanhaGateway.expulsarUsuarioDaFicha(acessoSuspenso);
        }
    }

    /**
     * Garante permissão de **edição** da ficha (§14): só o dono (posse) ou o mestre da campanha
     * (papel). Um membro com concessão de visualização **nunca** edita. Do contrário lança
     * `UnauthorizedAccessException`.
     *
     * **Ficha solta (m3-28).** Sem `campanhaId`, não há mestre — vira dono-apenas (mesmo racional
     * de `validarPermissaoVisualizacao`, sem chamar `recuperarMembro` com `null`).
     */
    private async validarPermissaoEdicao(ficha: FichaRecuperadaDto, usuarioAtivo: JwtPayload): Promise<void> {
        // A trava da versão vale antes de qualquer permissão
        const fichaAcessoMotorConferirDto: FichaAcessoMotorConferirDto = {
            ficha: ficha,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarAcessoMotor(fichaAcessoMotorConferirDto);

        // Na campanha, edita o dono ou o mestre
        if (ficha.campanhaId !== null) {
            const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
                campanhaId: ficha.campanhaId,
                usuarioId: usuarioAtivo.sub,
            };

            const membroEncontrado = await this.campanhaRepository.recuperarMembro(campanhaMembroInternoRecuperarDto);

            // m8-02: mesmo racional de `validarPermissaoVisualizacao` — espectador nunca edita ficha,
            // nem a própria, checado antes da posse.
            if (membroEncontrado && this.campanhaService.ehEspectador(membroEncontrado)) {
                throw new UnauthorizedAccessException();
            }

            if (ficha.usuarioId === usuarioAtivo.sub) {
                return;
            }

            if (membroEncontrado?.papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
                throw new UnauthorizedAccessException();
            }

            return;
        }

        // Solta, edita o dono e, na cópia, o mestre da original
        const fichaMestreOriginalConferirDto: FichaMestreOriginalConferirDto = {
            ficha: ficha,
            usuarioId: usuarioAtivo.sub,
        };

        if (ficha.usuarioId !== usuarioAtivo.sub && !(await this.ehMestreDaOriginal(fichaMestreOriginalConferirDto))) {
            throw new UnauthorizedAccessException();
        }
    }

    /**
     * A cópia 5.0.0 de uma ficha da 4.1.4 fica fora da campanha, mas o Mestre de onde a original está
     * agora a vê e edita como o dono (m14-02). Só a 5.0.0 tem cópia: nas outras, nada é consultado.
     */
    private async ehMestreDaOriginal(dto: FichaMestreOriginalConferirDto): Promise<boolean> {
        const { ficha, usuarioId } = dto;

        if (ficha.campanhaId !== null || ficha.motor !== TipoMotorEnum.V5) {
            return false;
        }

        // Em que campanha a original está agora
        const fichaRecuperarDto: FichaRecuperarDto = {
            id: ficha.id,
        };

        const origem = await this.fichaRepository.recuperarOrigem(fichaRecuperarDto);

        if (!origem || origem.campanhaId === null) {
            return false;
        }

        // E se o usuário é o mestre dela
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: origem.campanhaId,
            usuarioId: usuarioId,
        };

        const membro = await this.campanhaRepository.recuperarMembro(campanhaMembroInternoRecuperarDto);
        const ehMestre = membro?.papel === TipoCampanhaMembroPapelEnum.MESTRE;

        return ehMestre;
    }

    /**
     * Garante que o **alvo** de uma concessão de acesso (ou de uma atribuição de ficha de jogador a
     * uma campanha) é membro `MESTRE`/`JOGADOR` da campanha (§14 — a concessão revela a ficha a
     * "outro membro da campanha"). Alvo não-membro, ou alvo `ESPECTADOR` (m8-02, decisão de produto
     * #4: "uma concessão em usuario_ficha_acesso não amplia este papel") →
     * `ResourceNotFoundException('Membro')` (mesmo tratamento da transferência de mestre em m2-10).
     */
    private async validarMembroAlvo(dto: FichaMembroAlvoConferirDto): Promise<CampanhaMembroInternoRecuperadoDto> {
        // Ficha solta (m3-28): sem campanha não existe "membro" a validar — o alvo nunca qualifica.
        if (dto.campanhaId === null) {
            throw new ResourceNotFoundException(MEMBRO);
        }

        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: dto.usuarioId,
        };

        const membroEncontrado = await this.campanhaRepository.recuperarMembro(campanhaMembroInternoRecuperarDto);

        if (!membroEncontrado || this.campanhaService.ehEspectador(membroEncontrado)) {
            throw new ResourceNotFoundException(MEMBRO);
        }

        return membroEncontrado;
    }

    /**
     * Garante que o **alvo** de uma atribuição de criatura/NPC é **mestre** da campanha-alvo, não
     * só membro (m4-11 — quem cria criatura/NPC é sempre mestre, §14; atribuir exige a mesma
     * trava). `UnauthorizedAccessException` para não-mestre (membro comum ou não-membro) — mesmo
     * tratamento de permissão negada que `criarFichaCriatura` já usa, diferente do
     * `ResourceNotFoundException('Membro')` de `validarMembroAlvo` (ali "não é membro" é o único
     * jeito de recusar; aqui "é membro mas não mestre" também recusa).
     */
    private async validarMestreAlvo(dto: FichaMestreAlvoConferirDto): Promise<CampanhaMembroInternoRecuperadoDto> {
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: dto.usuarioId,
        };

        const membroEncontrado = await this.campanhaRepository.recuperarMembro(campanhaMembroInternoRecuperarDto);

        if (membroEncontrado?.papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
            throw new UnauthorizedAccessException();
        }

        return membroEncontrado;
    }

    /** As campanhas tocadas por uma mudança, sem o "nenhuma". */
    private juntarCampanhaIds(anterior: number | null, nova: number | null): number[] {
        const campanhaIds: number[] = [];

        for (const campanhaId of [anterior, nova]) {
            if (campanhaId !== null) {
                campanhaIds.push(campanhaId);
            }
        }

        return campanhaIds;
    }
}
