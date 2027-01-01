import { Injectable } from "@nestjs/common";
import type {
    CampanhaMembroInternoRecuperadoDto,
    CampanhaMembroInternoRecuperarDto,
} from "@contratados-rpg/shared/dtos/campanha";
import type {
    CenaAberturaGravadaDto,
    CenaAberturaGravarDto,
    CenaAbrirDto,
    CenaAlteracoesEmitirDto,
    CenaAlteradaDto,
    CenaAtivaRecuperarDto,
    CenaCampanhaCriarDto,
    CenaCampanhaListarDto,
    CenaCriadaDto,
    CenaDocumentoMarcasLimparDto,
    CenaEncerrarDto,
    CenaEncerramentoGravarDto,
    CenaEspectadorAtivaRecuperarDto,
    CenaGravadaDto,
    CenaGravarDto,
    CenaIniciativaValidarDto,
    CenaInternoCriarDto,
    CenaLinhaDto,
    CenaListarDto,
    CenaOrdemGravarDto,
    CenaOrdemInternoAlterarDto,
    CenaOrdemMaiorRecuperarDto,
    CenaRecuperadaDto,
    CenaRecuperarDto,
    CenaReordenarDto,
    CenaResumoDto,
    CenaStatusInternoAlterarDto,
    CenaTipoAlterarDto,
    CenaTipoGravadoDto,
    CenaTipoGravarDto,
    CenaTipoInternoAlterarDto,
    CenaTravarDto,
} from "@contratados-rpg/shared/dtos/cena";
import type {
    EncontroCampanhaCriarDto,
    EncontroCriadoDto,
    EncontroEncerrarDto,
    EncontroExcluirDto,
    EncontroInternoCriarDto,
    EncontroRecuperadoDto,
    EncontroRecuperarDto,
} from "@contratados-rpg/shared/dtos/encontro";
import {
    CenaStatusEnum,
    CenaTipoEnum,
    EncontroStatusEnum,
    TipoCampanhaMembroPapelEnum,
} from "@contratados-rpg/shared/enums";
import {
    BusinessException,
    ResourceNotFoundException,
    UnauthorizedAccessException,
} from "../../../core/exceptions";
import { CampanhaGateway } from "../../../core/gateway/campanha.gateway";
import { obterMotorDoRegistro } from "../../../core/motor";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { TransactionService } from "../../../database/transaction.service";
import { Transactional } from "../../../database/transactional.decorator";
import { recorteCenasDoPapel, validarCenaVisivelAoPapel } from "../../campanha/cena-visibilidade";
import { CampanhaRepository } from "../../campanha/repositories/campanha.repository";
import { EncontroRepository } from "../../encontro/repositories/encontro.repository";
import { EncontroService } from "../../encontro/services/encontro.service";
import { CenaRepository } from "../repositories/cena.repository";

const NOME_CENA = "Cena";
const NOME_ENCONTRO = "Encontro";

/**
 * Regras de `cena`, a raiz tipada da mesa: criar, abrir, encerrar, reordenar, listar e recuperar. O
 * `encontro` (iniciativa) é uma estrutura que a cena tem quando `cenaTemIniciativa(tipo)`.
 *
 * No máximo uma cena `ATIVA` por campanha: abrir ou criar já ativa encerra a atual na mesma transação.
 * Encerrar a cena encerra o encontro dela junto. Trocar o tipo encerra o encontro corrente e, se o
 * tipo novo tem iniciativa, abre outro em `MONTAGEM`.
 *
 * Cena `PLANEJADA` é só do mestre: a leitura recusa os demais, a listagem a omite e o `cena:alterada`
 * vai só à sala dele. A política vive em `cena-visibilidade.ts`. Os avisos saem depois do commit.
 */
@Injectable()
export class CenaService {
    constructor(
        private readonly cenaRepository: CenaRepository,
        private readonly encontroRepository: EncontroRepository,
        private readonly encontroService: EncontroService,
        private readonly campanhaRepository: CampanhaRepository,
        private readonly transactionService: TransactionService,
        private readonly campanhaGateway: CampanhaGateway,
    ) {}

    /**
     * Cria a cena no fim da fila ou, com `ativarImediatamente`, já ativa. Tipo com iniciativa nasce com
     * o encontro em `MONTAGEM`, na mesma transação.
     */
    async criarCena(dto: CenaCampanhaCriarDto, usuarioAtivo: JwtPayload): Promise<CenaCriadaDto> {
        // Só o mestre cria.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const mestre = await this.validarMestre(campanhaMembroInternoRecuperarDto);

        // O nome e o tipo.
        const nome = dto.nome?.trim();

        if (!nome) {
            throw new BusinessException("A cena precisa de um nome");
        }

        if (!Object.values(CenaTipoEnum).includes(dto.tipo)) {
            throw new BusinessException("Tipo de cena inválido");
        }

        // A gravação e o aviso.
        const cenaGravarDto: CenaGravarDto = {
            campanhaId: dto.campanhaId,
            nome: nome,
            tipo: dto.tipo,
            ativarImediatamente: dto.ativarImediatamente === true,
            motor: mestre.motor,
        };

        const gravada = await this.gravarCena(cenaGravarDto, usuarioAtivo);
        const cenaAlteracoesEmitirDto: CenaAlteracoesEmitirDto = {
            cenas: [gravada.cenaEncerrada, gravada.cenaCriada],
        };

        await this.emitirAlteracoes(cenaAlteracoesEmitirDto);

        const cenaCriadaDto: CenaCriadaDto = {
            id: gravada.cenaCriada.id,
            campanhaId: gravada.cenaCriada.campanhaId,
            nome: gravada.cenaCriada.nome,
            tipo: gravada.cenaCriada.tipo,
            status: gravada.cenaCriada.status,
        };

        return cenaCriadaDto;
    }

    /**
     * A rota de criação de encontro, anterior às cenas: cria uma cena `COMBATE` já ativa e devolve o
     * encontro. Com uma cena em andamento ela recusa em vez de encerrá-la.
     */
    async criarEncontro(dto: EncontroCampanhaCriarDto, usuarioAtivo: JwtPayload): Promise<EncontroCriadoDto> {
        // Só o mestre cria.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarMestre(campanhaMembroInternoRecuperarDto);

        // Sem cena em andamento.
        const cenaAtivaRecuperarDto: CenaAtivaRecuperarDto = {
            campanhaId: dto.campanhaId,
        };

        const cenaAtiva = await this.cenaRepository.recuperarAtivaPorCampanha(cenaAtivaRecuperarDto);

        if (cenaAtiva) {
            throw new BusinessException("A campanha já tem uma cena em andamento — encerre-a antes de abrir outra");
        }

        // A cena de combate.
        const cenaCampanhaCriarDto: CenaCampanhaCriarDto = {
            campanhaId: dto.campanhaId,
            nome: dto.nome,
            tipo: CenaTipoEnum.COMBATE,
            ativarImediatamente: true,
        };

        const cenaCriada = await this.criarCena(cenaCampanhaCriarDto, usuarioAtivo);
        const cenaRecuperarDto: CenaRecuperarDto = {
            id: cenaCriada.id,
        };

        const cena = await this.recuperarCenaObrigatoria(cenaRecuperarDto);

        // O encontro dela.
        const encontroRecuperarDto: EncontroRecuperarDto = {
            id: cena.encontroId as number,
        };

        const encontro = await this.encontroRepository.recuperarPorId(encontroRecuperarDto);

        if (!encontro) {
            throw new ResourceNotFoundException(NOME_ENCONTRO);
        }

        const encontroCriadoDto: EncontroCriadoDto = {
            id: encontro.id,
            campanhaId: encontro.campanhaId,
            nome: encontro.nome,
            status: encontro.status,
        };

        return encontroCriadoDto;
    }

    /** Abre uma cena planejada, encerrando a ativa na mesma transação. */
    async abrirCena(dto: CenaAbrirDto, usuarioAtivo: JwtPayload): Promise<CenaRecuperadaDto> {
        // A cena, pelo mestre.
        const cenaRecuperarDto: CenaRecuperarDto = {
            id: dto.id,
        };

        const cena = await this.recuperarCenaObrigatoria(cenaRecuperarDto);
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: cena.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarMestre(campanhaMembroInternoRecuperarDto);

        if (cena.status !== CenaStatusEnum.PLANEJADA) {
            throw new BusinessException("Só uma cena planejada pode ser aberta");
        }

        // A gravação e o aviso.
        const cenaAberturaGravarDto: CenaAberturaGravarDto = {
            id: cena.id,
            campanhaId: cena.campanhaId,
        };

        const abertura = await this.gravarAbertura(cenaAberturaGravarDto, usuarioAtivo);
        const cenaAlteracoesEmitirDto: CenaAlteracoesEmitirDto = {
            cenas: [abertura.cenaEncerrada, abertura.cenaAberta],
        };

        await this.emitirAlteracoes(cenaAlteracoesEmitirDto);

        const cenaAbertaRecuperarDto: CenaRecuperarDto = {
            id: abertura.cenaAberta.id,
        };

        const cenaAberta = await this.recuperarCena(cenaAbertaRecuperarDto, usuarioAtivo);

        return cenaAberta;
    }

    /**
     * Encerra a cena ativa e, na mesma transação, o encontro dela. Só a ativa encerra: uma `ENCERRADA`
     * é sempre uma cena que a mesa já viu.
     */
    async encerrarCena(dto: CenaEncerrarDto, usuarioAtivo: JwtPayload): Promise<CenaRecuperadaDto> {
        // A cena, pelo mestre.
        const cenaRecuperarDto: CenaRecuperarDto = {
            id: dto.id,
        };

        const cena = await this.recuperarCenaObrigatoria(cenaRecuperarDto);
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: cena.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarMestre(campanhaMembroInternoRecuperarDto);

        if (cena.status !== CenaStatusEnum.ATIVA) {
            throw new BusinessException("Só a cena em andamento pode ser encerrada");
        }

        // A gravação e o aviso.
        const cenaEncerramentoGravarDto: CenaEncerramentoGravarDto = {
            id: cena.id,
        };

        const cenaEncerrada = await this.gravarEncerramento(cenaEncerramentoGravarDto, usuarioAtivo);
        const cenaAlteracoesEmitirDto: CenaAlteracoesEmitirDto = {
            cenas: [cenaEncerrada],
        };

        await this.emitirAlteracoes(cenaAlteracoesEmitirDto);

        const cenaEncerradaRecuperarDto: CenaRecuperarDto = {
            id: cenaEncerrada.id,
        };

        const encerrada = await this.recuperarCena(cenaEncerradaRecuperarDto, usuarioAtivo);

        return encerrada;
    }

    /**
     * Troca o tipo da cena planejada ou ativa: encerra o encontro corrente, altera o tipo e, se o novo
     * tem iniciativa, abre outro em `MONTAGEM`. Em cena planejada a montagem descartada é excluída, não
     * encerrada: a mesa nunca a viu. Os documentos ficam; ao sair da Investigação o palco e o foco são
     * zerados.
     */
    async alterarTipo(dto: CenaTipoAlterarDto, usuarioAtivo: JwtPayload): Promise<CenaRecuperadaDto> {
        // A cena, pelo mestre.
        const cenaRecuperarDto: CenaRecuperarDto = {
            id: dto.id,
        };

        const cena = await this.recuperarCenaObrigatoria(cenaRecuperarDto);
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: cena.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarMestre(campanhaMembroInternoRecuperarDto);

        if (cena.status === CenaStatusEnum.ENCERRADA) {
            throw new BusinessException("Uma cena encerrada não troca de tipo");
        }

        if (!Object.values(CenaTipoEnum).includes(dto.tipo)) {
            throw new BusinessException("Tipo de cena inválido");
        }

        if (dto.tipo === cena.tipo) {
            throw new BusinessException("A cena já é desse tipo");
        }

        // A gravação e os avisos.
        const cenaTipoGravarDto: CenaTipoGravarDto = {
            id: cena.id,
            tipo: dto.tipo,
        };

        const troca = await this.gravarTipo(cenaTipoGravarDto, usuarioAtivo);

        if (troca.encontroEncerradoId !== null) {
            const encontroRecuperarDto: EncontroRecuperarDto = {
                id: troca.encontroEncerradoId,
            };

            await this.encontroService.emitirEncontroAlterado(encontroRecuperarDto);
        }

        const cenaAlteracoesEmitirDto: CenaAlteracoesEmitirDto = {
            cenas: [troca.cenaAlterada],
        };

        await this.emitirAlteracoes(cenaAlteracoesEmitirDto);

        const cenaAlteradaRecuperarDto: CenaRecuperarDto = {
            id: troca.cenaAlterada.id,
        };

        const alterada = await this.recuperarCena(cenaAlteradaRecuperarDto, usuarioAtivo);

        return alterada;
    }

    /**
     * O "Encerrar" do painel de Iniciativa: encerra a cena-mãe do encontro, e com ela o encontro.
     * Devolve o estado do encontro, como a rota sempre devolveu.
     */
    async encerrarCenaDoEncontro(
        dto: EncontroEncerrarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<EncontroRecuperadoDto> {
        // O encontro diz qual é a cena.
        const encontroRecuperarDto: EncontroRecuperarDto = {
            id: dto.id,
        };

        const encontro = await this.encontroRepository.recuperarPorId(encontroRecuperarDto);

        if (!encontro) {
            throw new ResourceNotFoundException(NOME_ENCONTRO);
        }

        const cenaEncerrarDto: CenaEncerrarDto = {
            id: encontro.cenaId,
        };

        await this.encerrarCena(cenaEncerrarDto, usuarioAtivo);

        const estado = await this.encontroService.recuperarEncontro(encontroRecuperarDto, usuarioAtivo);

        return estado;
    }

    /** Reordena as planejadas. `ordem` precisa listar exatamente elas, cada uma uma vez. */
    async reordenarCenas(dto: CenaReordenarDto, usuarioAtivo: JwtPayload): Promise<CenaResumoDto[]> {
        // Só o mestre reordena.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const mestre = await this.validarMestre(campanhaMembroInternoRecuperarDto);

        // As planejadas de hoje.
        const cenaCampanhaListarDto: CenaCampanhaListarDto = {
            campanhaId: dto.campanhaId,
            incluirPlanejadas: true,
            incluirEncerradas: true,
        };

        const cenas = await this.cenaRepository.listarPorCampanha(cenaCampanhaListarDto);
        const idsPlanejados = new Set<number>();

        for (const cena of cenas) {
            if (cena.status === CenaStatusEnum.PLANEJADA) {
                idsPlanejados.add(cena.id);
            }
        }

        // A nova ordem cita cada uma uma vez.
        const ordem = dto.ordem ?? [];

        if (ordem.length !== idsPlanejados.size || new Set(ordem).size !== ordem.length) {
            throw new BusinessException("A nova ordem precisa listar exatamente as cenas planejadas da campanha");
        }

        for (const id of ordem) {
            if (!idsPlanejados.has(id)) {
                throw new BusinessException("A nova ordem precisa listar exatamente as cenas planejadas da campanha");
            }
        }

        const cenaOrdemGravarDto: CenaOrdemGravarDto = {
            ordem: ordem,
        };

        await this.gravarOrdem(cenaOrdemGravarDto);

        // A fila como ficou, avisando cada planejada.
        const reordenadas = await this.cenaRepository.listarPorCampanha(cenaCampanhaListarDto);
        const resumos: CenaResumoDto[] = [];

        for (const cena of reordenadas) {
            const resumo = this.resumoNoTipo(cena, mestre);

            resumos.push(resumo);
        }

        for (const cena of resumos) {
            if (idsPlanejados.has(cena.id)) {
                const cenaAlteradaDto: CenaAlteradaDto = {
                    campanhaId: dto.campanhaId,
                    cena: cena,
                };

                this.campanhaGateway.emitirCenaAlterada(cenaAlteradaDto);
            }
        }

        return resumos;
    }

    /**
     * Estado completo da cena, com o encontro dela no recorte de quem pediu. Planejada é só do mestre e
     * o jogador só lê a ativa; a recusa é 403, nunca um payload vazio.
     */
    async recuperarCena(dto: CenaRecuperarDto, usuarioAtivo: JwtPayload): Promise<CenaRecuperadaDto> {
        // A cena e o papel de quem pede.
        const cena = await this.recuperarCenaObrigatoria(dto);
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: cena.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const membro = await this.validarMembro(campanhaMembroInternoRecuperarDto);

        validarCenaVisivelAoPapel(membro.papel, cena.status);

        // O encontro dela, se houver.
        let encontro: EncontroRecuperadoDto | null = null;

        if (cena.encontroId !== null) {
            const encontroRecuperarDto: EncontroRecuperarDto = {
                id: cena.encontroId,
            };

            encontro = await this.encontroService.recuperarEncontro(encontroRecuperarDto, usuarioAtivo);
        }

        const cenaRecuperadaDto: CenaRecuperadaDto = {
            id: cena.id,
            campanhaId: cena.campanhaId,
            nome: cena.nome,
            tipo: cena.tipo,
            status: cena.status,
            encontro: encontro,
        };

        return cenaRecuperadaDto;
    }

    /** O mestre recebe todas; o jogador, só a ativa; o espectador, a ativa e as encerradas. */
    async listarPorCampanha(dto: CenaListarDto, usuarioAtivo: JwtPayload): Promise<CenaResumoDto[]> {
        // O papel decide o recorte.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const membro = await this.validarMembro(campanhaMembroInternoRecuperarDto);
        const recorte = recorteCenasDoPapel(membro.papel);
        const cenaCampanhaListarDto: CenaCampanhaListarDto = {
            campanhaId: dto.campanhaId,
            incluirPlanejadas: recorte.incluirPlanejadas,
            incluirEncerradas: recorte.incluirEncerradas,
        };

        const cenas = await this.cenaRepository.listarPorCampanha(cenaCampanhaListarDto);
        const resumos: CenaResumoDto[] = [];

        for (const cena of cenas) {
            const resumo = this.resumoNoTipo(cena, membro);

            resumos.push(resumo);
        }

        return resumos;
    }

    /** Cena ativa no recorte espectador; quem chama já autorizou o papel na campanha. */
    async recuperarCenaAtivaParaEspectador(
        dto: CenaEspectadorAtivaRecuperarDto,
    ): Promise<CenaRecuperadaDto | null> {
        // A cena em andamento.
        const cenaAtivaRecuperarDto: CenaAtivaRecuperarDto = {
            campanhaId: dto.campanhaId,
        };

        const cena = await this.cenaRepository.recuperarAtivaPorCampanha(cenaAtivaRecuperarDto);

        if (!cena || cena.status !== CenaStatusEnum.ATIVA || cena.campanhaId !== dto.campanhaId) {
            return null;
        }

        // O encontro só acompanha se for o dela.
        const cenaIniciativaValidarDto: CenaIniciativaValidarDto = {
            tipo: cena.tipo,
            motor: cena.motor,
        };

        let encontro: EncontroRecuperadoDto | null = null;

        if (this.temIniciativa(cenaIniciativaValidarDto) && cena.encontroId !== null) {
            const aberto = await this.encontroService.recuperarEncontroAtivoParaEspectador(dto);

            if (aberto?.id === cena.encontroId && aberto?.cenaId === cena.id) {
                encontro = aberto;
            }
        }

        const cenaRecuperadaDto: CenaRecuperadaDto = {
            id: cena.id,
            campanhaId: cena.campanhaId,
            nome: cena.nome,
            tipo: cena.tipo,
            status: cena.status,
            encontro: encontro,
        };

        return cenaRecuperadaDto;
    }

    // ── Gravações ──────────────────────────────────────────────────────────────

    @Transactional()
    private async gravarCena(dto: CenaGravarDto, usuarioAtivo: JwtPayload): Promise<CenaGravadaDto> {
        // A ativa sai antes, se a nova já nasce ativa.
        let cenaEncerrada: CenaLinhaDto | null = null;

        if (dto.ativarImediatamente) {
            const cenaAtivaRecuperarDto: CenaAtivaRecuperarDto = {
                campanhaId: dto.campanhaId,
            };

            cenaEncerrada = await this.encerrarCenaAtivaDaCampanha(cenaAtivaRecuperarDto, usuarioAtivo);
        }

        // A nova entra no fim da fila.
        const cenaOrdemMaiorRecuperarDto: CenaOrdemMaiorRecuperarDto = {
            campanhaId: dto.campanhaId,
        };

        const maiorOrdem = await this.cenaRepository.recuperarMaiorOrdem(cenaOrdemMaiorRecuperarDto);
        const cenaInternoCriarDto: CenaInternoCriarDto = {
            campanhaId: dto.campanhaId,
            nome: dto.nome,
            tipo: dto.tipo,
            status: dto.ativarImediatamente ? CenaStatusEnum.ATIVA : CenaStatusEnum.PLANEJADA,
            ordem: maiorOrdem + 1,
        };

        const cenaInserida = await this.cenaRepository.criarCena(cenaInternoCriarDto);

        // Com o encontro, se o tipo tem iniciativa.
        const cenaIniciativaValidarDto: CenaIniciativaValidarDto = {
            tipo: dto.tipo,
            motor: dto.motor,
        };

        if (this.temIniciativa(cenaIniciativaValidarDto)) {
            await this.criarEncontroDaCena(cenaInserida);
        }

        const cenaRecuperarDto: CenaRecuperarDto = {
            id: cenaInserida.id,
        };

        const cenaCriada = await this.recuperarCenaObrigatoria(cenaRecuperarDto);
        const cenaGravadaDto: CenaGravadaDto = {
            cenaCriada: cenaCriada,
            cenaEncerrada: cenaEncerrada,
        };

        return cenaGravadaDto;
    }

    @Transactional()
    private async gravarAbertura(
        dto: CenaAberturaGravarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CenaAberturaGravadaDto> {
        // A ativa sai.
        const cenaAtivaRecuperarDto: CenaAtivaRecuperarDto = {
            campanhaId: dto.campanhaId,
        };

        const cenaEncerrada = await this.encerrarCenaAtivaDaCampanha(cenaAtivaRecuperarDto, usuarioAtivo);

        // E a planejada entra.
        const cenaStatusInternoAlterarDto: CenaStatusInternoAlterarDto = {
            id: dto.id,
            status: CenaStatusEnum.ATIVA,
        };

        const alterada = await this.cenaRepository.alterarStatus(cenaStatusInternoAlterarDto);
        const cenaAberta = this.linhaNoTipo(alterada);
        const cenaAberturaGravadaDto: CenaAberturaGravadaDto = {
            cenaAberta: cenaAberta,
            cenaEncerrada: cenaEncerrada,
        };

        return cenaAberturaGravadaDto;
    }

    @Transactional()
    private async gravarEncerramento(
        dto: CenaEncerramentoGravarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CenaLinhaDto> {
        // Relida sob trava: uma troca de tipo concorrente pode ter aberto outro encontro.
        const cenaTravarDto: CenaTravarDto = {
            id: dto.id,
        };

        const cenaTravada = await this.travarERecuperarCena(cenaTravarDto);

        if (cenaTravada.status !== CenaStatusEnum.ATIVA) {
            throw new BusinessException("Só a cena em andamento pode ser encerrada");
        }

        const cenaEncerrada = await this.encerrarCenaComEncontro(cenaTravada, usuarioAtivo);

        return cenaEncerrada;
    }

    @Transactional()
    private async gravarTipo(dto: CenaTipoGravarDto, usuarioAtivo: JwtPayload): Promise<CenaTipoGravadoDto> {
        // Relida sob trava: duas trocas, ou uma troca e um encerramento, da mesma cena em paralelo não
        // deixam dois encontros abertos nem um encontro aberto em cena encerrada.
        const cenaTravarDto: CenaTravarDto = {
            id: dto.id,
        };

        const cenaTravada = await this.travarERecuperarCena(cenaTravarDto);

        if (cenaTravada.status === CenaStatusEnum.ENCERRADA) {
            throw new BusinessException("Uma cena encerrada não troca de tipo");
        }

        if (dto.tipo === cenaTravada.tipo) {
            throw new BusinessException("A cena já é desse tipo");
        }

        // Cena planejada: a mesa nunca viu a montagem, que é descartada em vez de ir ao histórico.
        // Cena ativa: o encontro é encerrado e fica.
        const encontroAbertoId = cenaTravada.encontroId;
        const descartarMontagem = cenaTravada.status === CenaStatusEnum.PLANEJADA;

        if (encontroAbertoId !== null && descartarMontagem) {
            const encontroExcluirDto: EncontroExcluirDto = {
                id: encontroAbertoId,
            };

            await this.encontroRepository.excluirEncontro(encontroExcluirDto);
        }

        if (encontroAbertoId !== null && !descartarMontagem) {
            const encontroEncerrarDto: EncontroEncerrarDto = {
                id: encontroAbertoId,
            };

            await this.encontroService.encerrarEncontroDaCena(encontroEncerrarDto, usuarioAtivo);
        }

        const cenaTipoInternoAlterarDto: CenaTipoInternoAlterarDto = {
            id: dto.id,
            tipo: dto.tipo,
        };

        const cenaComTipoNovo = await this.cenaRepository.alterarTipo(cenaTipoInternoAlterarDto);

        // O palco e o foco são da Investigação; não sobrevivem à saída do tipo.
        if (dto.tipo !== CenaTipoEnum.INVESTIGACAO) {
            const cenaDocumentoMarcasLimparDto: CenaDocumentoMarcasLimparDto = {
                cenaId: dto.id,
            };

            await this.cenaRepository.limparMarcasDocumentos(cenaDocumentoMarcasLimparDto);
        }

        const cenaIniciativaValidarDto: CenaIniciativaValidarDto = {
            tipo: dto.tipo,
            motor: cenaTravada.motor,
        };

        if (this.temIniciativa(cenaIniciativaValidarDto)) {
            await this.criarEncontroDaCena(cenaComTipoNovo);
        }

        const cenaRecuperarDto: CenaRecuperarDto = {
            id: dto.id,
        };

        const cenaAlterada = await this.recuperarCenaObrigatoria(cenaRecuperarDto);
        const cenaTipoGravadoDto: CenaTipoGravadoDto = {
            cenaAlterada: cenaAlterada,
            encontroEncerradoId: descartarMontagem ? null : encontroAbertoId,
        };

        return cenaTipoGravadoDto;
    }

    @Transactional()
    private async gravarOrdem(dto: CenaOrdemGravarDto): Promise<void> {
        for (const [indice, id] of dto.ordem.entries()) {
            const cenaOrdemInternoAlterarDto: CenaOrdemInternoAlterarDto = {
                id: id,
                ordem: indice + 1,
            };

            await this.cenaRepository.alterarOrdem(cenaOrdemInternoAlterarDto);
        }
    }

    // ── Apoio ──────────────────────────────────────────────────────────────────

    /** Encerra a ativa da campanha, se houver, com o encontro. Só dentro de uma transação. */
    private async encerrarCenaAtivaDaCampanha(
        dto: CenaAtivaRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CenaLinhaDto | null> {
        const cenaAtiva = await this.cenaRepository.recuperarAtivaPorCampanha(dto);

        if (!cenaAtiva) {
            return null;
        }

        const cenaTravarDto: CenaTravarDto = {
            id: cenaAtiva.id,
        };

        const cenaTravada = await this.travarERecuperarCena(cenaTravarDto);
        const cenaEncerrada = await this.encerrarCenaComEncontro(cenaTravada, usuarioAtivo);

        return cenaEncerrada;
    }

    private async encerrarCenaComEncontro(cena: CenaLinhaDto, usuarioAtivo: JwtPayload): Promise<CenaLinhaDto> {
        // O encontro segue a regra de encerramento dele.
        if (cena.encontroId !== null) {
            const encontroEncerrarDto: EncontroEncerrarDto = {
                id: cena.encontroId,
            };

            await this.encontroService.encerrarEncontroDaCena(encontroEncerrarDto, usuarioAtivo);
        }

        const cenaStatusInternoAlterarDto: CenaStatusInternoAlterarDto = {
            id: cena.id,
            status: CenaStatusEnum.ENCERRADA,
        };

        const alterada = await this.cenaRepository.alterarStatus(cenaStatusInternoAlterarDto);
        const cenaEncerrada = this.linhaNoTipo(alterada);

        return cenaEncerrada;
    }

    /** Abre o encontro da cena em `MONTAGEM`, com o nome dela. Só dentro de uma transação. */
    private async criarEncontroDaCena(cena: CenaLinhaDto): Promise<void> {
        const encontroInternoCriarDto: EncontroInternoCriarDto = {
            campanhaId: cena.campanhaId,
            cenaId: cena.id,
            nome: cena.nome,
            status: EncontroStatusEnum.MONTAGEM,
        };

        await this.encontroRepository.criarEncontro(encontroInternoCriarDto);
    }

    /**
     * O repositório devolve o encontro mais recente; ele só vale quando o tipo atual tem iniciativa.
     * Trocar Combate por Investigação deixa o encontro no histórico, e a cena sem ele.
     */
    private linhaNoTipo(cena: CenaLinhaDto): CenaLinhaDto {
        const cenaIniciativaValidarDto: CenaIniciativaValidarDto = {
            tipo: cena.tipo,
            motor: cena.motor,
        };

        if (this.temIniciativa(cenaIniciativaValidarDto)) {
            return cena;
        }

        const semEncontro: CenaLinhaDto = {
            id: cena.id,
            campanhaId: cena.campanhaId,
            nome: cena.nome,
            tipo: cena.tipo,
            status: cena.status,
            ordem: cena.ordem,
            encontroId: null,
            motor: cena.motor,
        };

        return semEncontro;
    }

    /** O mesmo recorte para o item de listagem. */
    private resumoNoTipo(cena: CenaResumoDto, membro: CampanhaMembroInternoRecuperadoDto): CenaResumoDto {
        const cenaIniciativaValidarDto: CenaIniciativaValidarDto = {
            tipo: cena.tipo,
            motor: membro.motor,
        };

        if (!cena.temEncontro || this.temIniciativa(cenaIniciativaValidarDto)) {
            return cena;
        }

        const semEncontro: CenaResumoDto = {
            id: cena.id,
            nome: cena.nome,
            tipo: cena.tipo,
            status: cena.status,
            temEncontro: false,
        };

        return semEncontro;
    }

    /** Se o tipo de cena tem iniciativa nas regras da campanha. */
    private temIniciativa(dto: CenaIniciativaValidarDto): boolean {
        const temIniciativa = obterMotorDoRegistro(dto).cena.cenaTemIniciativa(dto.tipo);

        return temIniciativa;
    }

    /** Depois do commit: cada cena alterada e o encontro dela, no recorte por usuário. */
    private async emitirAlteracoes(dto: CenaAlteracoesEmitirDto): Promise<void> {
        for (const cena of dto.cenas) {
            if (!cena) {
                continue;
            }

            const resumo: CenaResumoDto = {
                id: cena.id,
                nome: cena.nome,
                tipo: cena.tipo,
                status: cena.status,
                temEncontro: cena.encontroId !== null,
            };

            const cenaAlteradaDto: CenaAlteradaDto = {
                campanhaId: cena.campanhaId,
                cena: resumo,
            };

            this.campanhaGateway.emitirCenaAlterada(cenaAlteradaDto);

            if (cena.encontroId !== null) {
                const encontroRecuperarDto: EncontroRecuperarDto = {
                    id: cena.encontroId,
                };

                await this.encontroService.emitirEncontroAlterado(encontroRecuperarDto);
            }
        }
    }

    private async travarERecuperarCena(dto: CenaTravarDto): Promise<CenaLinhaDto> {
        await this.cenaRepository.travarPorId(dto);

        const cenaRecuperarDto: CenaRecuperarDto = {
            id: dto.id,
        };

        const cena = await this.recuperarCenaObrigatoria(cenaRecuperarDto);

        return cena;
    }

    private async recuperarCenaObrigatoria(dto: CenaRecuperarDto): Promise<CenaLinhaDto> {
        const encontrada = await this.cenaRepository.recuperarPorId(dto);

        if (!encontrada) {
            throw new ResourceNotFoundException(NOME_CENA);
        }

        const cena = this.linhaNoTipo(encontrada);

        return cena;
    }

    /** Exige ser membro da campanha; devolve o vínculo, com o papel e o motor dela. */
    private async validarMembro(
        dto: CampanhaMembroInternoRecuperarDto,
    ): Promise<CampanhaMembroInternoRecuperadoDto> {
        const membro = await this.campanhaRepository.recuperarMembro(dto);

        if (!membro) {
            throw new UnauthorizedAccessException();
        }

        return membro;
    }

    private async validarMestre(
        dto: CampanhaMembroInternoRecuperarDto,
    ): Promise<CampanhaMembroInternoRecuperadoDto> {
        const membro = await this.validarMembro(dto);

        if (membro.papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
            throw new UnauthorizedAccessException();
        }

        return membro;
    }
}
