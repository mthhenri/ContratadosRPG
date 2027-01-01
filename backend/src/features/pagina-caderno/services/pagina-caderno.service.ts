import { Injectable } from "@nestjs/common";
import type { CalendarioPaginaInternoAnunciarDto } from "@contratados-rpg/shared/dtos/calendario";
import type { CampanhaMembroInternoRecuperarDto } from "@contratados-rpg/shared/dtos/campanha";
import type {
    BuscaCampanhaDto,
    BuscaCampanhaFontesListarDto,
    BuscaCampanhaInternoDto,
    BuscaCampanhaResultadoDto,
    PaginaCadernoAlterarDto,
    PaginaCadernoAtualizacaoDecodificarDto,
    PaginaCadernoAutoriaValidarDto,
    PaginaCadernoCompartilhamentoGravarDto,
    PaginaCadernoCompartilharDto,
    PaginaCadernoConteudoValidadoDto,
    PaginaCadernoConteudoValidarDto,
    PaginaCadernoCriarDto,
    PaginaCadernoDto,
    PaginaCadernoEsquadraoAlteradaDto,
    PaginaCadernoEsquadraoAlterarDto,
    PaginaCadernoEsquadraoCriarDto,
    PaginaCadernoEsquadraoEstadoDto,
    PaginaCadernoEsquadraoInternoAlterarDto,
    PaginaCadernoEsquadraoInternoCriarDto,
    PaginaCadernoEsquadraoRecuperarDto,
    PaginaCadernoEstadoMontarDto,
    PaginaCadernoExcluirDto,
    PaginaCadernoInternoAlterarDto,
    PaginaCadernoInternoCompartilharDto,
    PaginaCadernoInternoCriarDto,
    PaginaCadernoInternoListarDto,
    PaginaCadernoInternoPrivarDto,
    PaginaCadernoInternoRecuperadaDto,
    PaginaCadernoListarDto,
    PaginaCadernoMapearDto,
    PaginaCadernoMembroListarDto,
    PaginaCadernoPrivacidadeAlteradaDto,
    PaginaCadernoPrivacidadeAlterarDto,
    PaginaCadernoRecuperarDto,
    PaginaCadernoResumoDto,
    PaginaCadernoSemLugarCriarDto,
    PaginaCadernoVersaoValidarDto,
} from "@contratados-rpg/shared/dtos/pagina-caderno";
import type {
    QuadroItemInternoListarDto,
    QuadroPaginaAnunciarDto,
    QuadroPaginaCitacoesLimparDto,
    QuadroPaginaCompartilharDto,
    QuadroPaginaNovaPrenderDto,
    QuadroPaginaPrivarDto,
} from "@contratados-rpg/shared/dtos/quadro";
import {
    BuscaCampanhaFonteEnum,
    TipoCampanhaMembroPapelEnum,
    TipoPaginaCadernoEnum,
    TipoQuadroItemEnum,
} from "@contratados-rpg/shared/enums";
import { PaginatedResult } from "@contratados-rpg/shared/interfaces";
import {
    BUSCA_CAMPANHA_LIMITE_MAXIMO,
    BUSCA_CAMPANHA_TERMO_MAXIMO,
    PAGINA_CADERNO_CONTEUDO_MAXIMO,
    PAGINA_CADERNO_TITULO_MAXIMO,
} from "@contratados-rpg/shared/validators";
import * as Y from "yjs";
import {
    BusinessException,
    ResourceConflictException,
    ResourceNotFoundException,
    UnauthorizedAccessException,
} from "../../../core/exceptions";
import { CampanhaGateway } from "../../../core/gateway/campanha.gateway";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { validarEstrutura } from "../../../core/generics";
import { TransactionService } from "../../../database/transaction.service";
import { Transactional } from "../../../database/transactional.decorator";
import { CalendarioService } from "../../calendario/services/calendario.service";
import { CampanhaRepository } from "../../campanha/repositories/campanha.repository";
import { CampanhaService } from "../../campanha/services/campanha.service";
import { QuadroPropagacaoService } from "../../quadro-propagacao/services/quadro-propagacao.service";
import { PaginaCadernoRepository } from "../repositories/pagina-caderno.repository";

const NOME_PAGINA = "Página do caderno";
const NOME_PAGINA_ESQUADRAO = "Página do caderno do Esquadrão";
const NOME_CAMPANHA = "Campanha";
const MENSAGEM_CONFLITO = "A página foi alterada em outra sessão";
const MENSAGEM_ATUALIZACAO = "Atualização colaborativa inválida";

/** Os campos do documento Yjs que o editor dos sites usa. */
const CAMPO_TITULO = "titulo";
const FRAGMENTO_TEXTO = "prosemirror";

const CODIFICACAO_ESTADO = "base64";
const FORMATO_BASE64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
const LIMITE_ESTADO = 1_000_000;
const BUSCA_PAGINA_PADRAO = 1;
const BUSCA_LIMITE_PADRAO = 20;

const FONTES_MESTRE: readonly BuscaCampanhaFonteEnum[] = [
    BuscaCampanhaFonteEnum.MEU_CADERNO,
    BuscaCampanhaFonteEnum.CADERNOS_JOGADORES,
    BuscaCampanhaFonteEnum.CADERNO_ESQUADRAO,
    BuscaCampanhaFonteEnum.FICHAS_CAMPANHA,
];

const FONTES_JOGADOR: readonly BuscaCampanhaFonteEnum[] = [
    BuscaCampanhaFonteEnum.MEU_CADERNO,
    BuscaCampanhaFonteEnum.CADERNO_ESQUADRAO,
    BuscaCampanhaFonteEnum.MINHAS_FICHAS,
];

/** Regras de autoria, leitura do mestre, validação e concorrência das páginas de caderno. */
@Injectable()
export class PaginaCadernoService {
    constructor(
        private readonly paginaCadernoRepository: PaginaCadernoRepository,
        private readonly campanhaRepository: CampanhaRepository,
        private readonly campanhaService: CampanhaService,
        private readonly campanhaGateway: CampanhaGateway,
        private readonly quadroPropagacaoService: QuadroPropagacaoService,
        private readonly transactionService: TransactionService,
        private readonly calendarioService: CalendarioService,
    ) {}

    /** Cria a página privada e a prende na zona "Do Caderno" do quadro onde mora. */
    async criarPagina(dto: PaginaCadernoCriarDto, usuarioAtivo: JwtPayload): Promise<PaginaCadernoDto> {
        // O pedido veio com os campos.
        validarEstrutura<PaginaCadernoCriarDto>(dto);

        // A página nasce.
        const pagina = await this.inserirPagina(dto, usuarioAtivo);

        // E ganha lugar no quadro.
        const quadroPaginaNovaPrenderDto: QuadroPaginaNovaPrenderDto = {
            paginaId: pagina.id,
            usuarioId: usuarioAtivo.sub,
        };

        await this.quadroPropagacaoService.prenderPaginaNova(quadroPaginaNovaPrenderDto);

        return pagina;
    }

    /**
     * Para o "+ Página" do quadro, que escolhe o ponto: cria sem lugar. `compartilhada` decide entre
     * página do esquadrão e privada.
     */
    async criarPaginaSemLugar(
        dto: PaginaCadernoSemLugarCriarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<PaginaCadernoDto> {
        // A privada nasce vazia.
        if (!dto.compartilhada) {
            const paginaCadernoCriarDto: PaginaCadernoCriarDto = {
                campanhaId: dto.campanhaId,
                titulo: dto.titulo,
                conteudoMarkdown: "",
            };

            const privada = await this.inserirPagina(paginaCadernoCriarDto, usuarioAtivo);

            return privada;
        }

        // A do esquadrão nasce com o documento colaborativo.
        const paginaCadernoEsquadraoCriarDto: PaginaCadernoEsquadraoCriarDto = {
            campanhaId: dto.campanhaId,
            titulo: dto.titulo,
        };

        const criada = await this.inserirPaginaEsquadrao(paginaCadernoEsquadraoCriarDto, usuarioAtivo);
        const pagina = criada.pagina;

        return pagina;
    }

    /**
     * "Só eu vejo". Qualquer jogador privatiza uma página do esquadrão e passa a ser o autor; só o
     * autor compartilha a privada, e a do mestre não se compartilha. Pedir o que já é não grava nada.
     */
    async alterarPrivacidade(
        dto: PaginaCadernoPrivacidadeAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<PaginaCadernoPrivacidadeAlteradaDto> {
        // A página, esteja ela no esquadrão ou privada.
        const paginaCadernoEsquadraoRecuperarDto: PaginaCadernoEsquadraoRecuperarDto = {
            id: dto.id,
        };

        const paginaEsquadrao = await this.paginaCadernoRepository.recuperarPaginaEsquadrao(
            paginaCadernoEsquadraoRecuperarDto,
        );
        const paginaCadernoRecuperarDto: PaginaCadernoRecuperarDto = {
            id: dto.id,
        };

        const pagina = paginaEsquadrao ?? (await this.recuperarPaginaPersistida(paginaCadernoRecuperarDto));

        // O papel de quem pede.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: pagina.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const papel = await this.recuperarPapelMembro(campanhaMembroInternoRecuperarDto);
        const ehDoEsquadrao = pagina.tipo === TipoPaginaCadernoEnum.ESQUADRAO;

        // O mestre lê a privada de um jogador, mas não decide quem a vê.
        if (!ehDoEsquadrao && pagina.usuarioAutorId !== usuarioAtivo.sub) {
            if (papel === TipoCampanhaMembroPapelEnum.MESTRE) {
                throw new UnauthorizedAccessException();
            }

            throw new ResourceNotFoundException(NOME_PAGINA);
        }

        if (typeof dto.privado !== "boolean") {
            throw new BusinessException('Informe se a página é "Só eu vejo"');
        }

        // Ela já está como foi pedida.
        if (dto.privado !== ehDoEsquadrao) {
            const paginaCadernoMapearDto: PaginaCadernoMapearDto = {
                pagina: pagina,
                somenteLeitura: false,
            };

            const paginaAtual = this.mapearPagina(paginaCadernoMapearDto);
            const paginaCadernoPrivacidadeAlteradaDto: PaginaCadernoPrivacidadeAlteradaDto = {
                pagina: paginaAtual,
            };

            return paginaCadernoPrivacidadeAlteradaDto;
        }

        if (papel !== TipoCampanhaMembroPapelEnum.JOGADOR) {
            if (ehDoEsquadrao) {
                throw new UnauthorizedAccessException();
            }

            throw new BusinessException("A página do mestre já é só dele");
        }

        // A gravação, num sentido ou no outro.
        if (dto.privado) {
            const paginaCadernoInternoPrivarDto: PaginaCadernoInternoPrivarDto = {
                id: pagina.id,
                usuarioAutorId: usuarioAtivo.sub,
            };

            const privou = await this.paginaCadernoRepository.privarPagina(paginaCadernoInternoPrivarDto);

            if (!privou) {
                throw new ResourceConflictException(MENSAGEM_CONFLITO);
            }
        } else {
            const paginaCadernoCompartilharDto: PaginaCadernoCompartilharDto = {
                id: pagina.id,
                titulo: pagina.titulo,
                conteudoMarkdown: pagina.conteudoMarkdown,
                estado: dto.estado,
                updatedDate: dto.updatedDate,
            };

            await this.compartilharComEsquadrao(paginaCadernoCompartilharDto);
        }

        // Como ela ficou.
        const alterada = dto.privado
            ? await this.recuperarPaginaPersistida(paginaCadernoRecuperarDto)
            : await this.recuperarPaginaEsquadraoPersistida(paginaCadernoEsquadraoRecuperarDto);

        // A mesa e o quadro ficam sabendo.
        if (dto.privado) {
            const paginaExcluida = {
                campanhaId: pagina.campanhaId,
                paginaId: pagina.id,
            };

            this.campanhaGateway.emitirPaginaEsquadraoExcluida(paginaExcluida);

            const quadroPaginaPrivarDto: QuadroPaginaPrivarDto = {
                paginaId: pagina.id,
                autorId: usuarioAtivo.sub,
            };

            await this.quadroPropagacaoService.privarPagina(quadroPaginaPrivarDto);
        } else {
            const resumo = this.mapearResumo(alterada);

            this.campanhaGateway.emitirPaginaEsquadraoCriada(resumo);

            const quadroPaginaCompartilharDto: QuadroPaginaCompartilharDto = {
                paginaId: pagina.id,
            };

            await this.quadroPropagacaoService.compartilharPagina(quadroPaginaCompartilharDto);
        }

        // Um anexo do calendário para esta página passa a mostrar (ou a bloquear) o título.
        const calendarioPaginaInternoAnunciarDto: CalendarioPaginaInternoAnunciarDto = {
            campanhaId: pagina.campanhaId,
            paginaCadernoId: pagina.id,
        };

        await this.calendarioService.anunciarMudancaDePagina(calendarioPaginaInternoAnunciarDto);

        const paginaCadernoMapearDto: PaginaCadernoMapearDto = {
            pagina: alterada,
            somenteLeitura: false,
        };

        const paginaDevolvida = this.mapearPagina(paginaCadernoMapearDto);
        const paginaCadernoPrivacidadeAlteradaDto: PaginaCadernoPrivacidadeAlteradaDto = {
            pagina: paginaDevolvida,
        };

        return paginaCadernoPrivacidadeAlteradaDto;
    }

    async listarPaginas(
        dto: PaginaCadernoListarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<PaginaCadernoResumoDto[]> {
        // Quem lista é membro da campanha.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.recuperarPapelMembro(campanhaMembroInternoRecuperarDto);

        // O caderno é o de quem pede.
        const paginaCadernoInternoListarDto: PaginaCadernoInternoListarDto = {
            campanhaId: dto.campanhaId,
            usuarioAutorId: usuarioAtivo.sub,
        };

        const paginas = await this.paginaCadernoRepository.listarPaginas(paginaCadernoInternoListarDto);

        return paginas;
    }

    async listarPaginasMembro(
        dto: PaginaCadernoMembroListarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<PaginaCadernoResumoDto[]> {
        // Só o mestre abre o caderno de outra pessoa.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const papelAtivo = await this.recuperarPapelMembro(campanhaMembroInternoRecuperarDto);

        if (papelAtivo !== TipoCampanhaMembroPapelEnum.MESTRE) {
            throw new UnauthorizedAccessException();
        }

        // E só o de um jogador.
        const membroAlvoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: dto.usuarioId,
        };

        const papelAlvo = await this.recuperarPapelMembro(membroAlvoRecuperarDto);

        if (papelAlvo !== TipoCampanhaMembroPapelEnum.JOGADOR) {
            throw new UnauthorizedAccessException();
        }

        const paginaCadernoInternoListarDto: PaginaCadernoInternoListarDto = {
            campanhaId: dto.campanhaId,
            usuarioAutorId: dto.usuarioId,
        };

        const paginas = await this.paginaCadernoRepository.listarPaginas(paginaCadernoInternoListarDto);

        return paginas;
    }

    async recuperarPagina(dto: PaginaCadernoRecuperarDto, usuarioAtivo: JwtPayload): Promise<PaginaCadernoDto> {
        // A página e o papel de quem pede.
        const pagina = await this.recuperarPaginaPersistida(dto);
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: pagina.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const papelAtivo = await this.recuperarPapelMembro(campanhaMembroInternoRecuperarDto);
        const ehAutor = pagina.usuarioAutorId === usuarioAtivo.sub;

        // A privada é do autor; o mestre só lê.
        if (!ehAutor && papelAtivo !== TipoCampanhaMembroPapelEnum.MESTRE) {
            throw new UnauthorizedAccessException();
        }

        const paginaCadernoMapearDto: PaginaCadernoMapearDto = {
            pagina: pagina,
            somenteLeitura: !ehAutor,
        };

        const paginaDevolvida = this.mapearPagina(paginaCadernoMapearDto);

        return paginaDevolvida;
    }

    /**
     * Página que o quadro de investigação pode prender: do esquadrão, para qualquer membro que acessa o
     * caderno; privada, só para o autor e o mestre. O que o usuário não pode ler responde 404.
     */
    async recuperarPaginaDoQuadro(
        dto: PaginaCadernoRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<PaginaCadernoDto> {
        // A página, esteja ela no esquadrão ou privada.
        const paginaCadernoEsquadraoRecuperarDto: PaginaCadernoEsquadraoRecuperarDto = {
            id: dto.id,
        };

        const paginaEsquadrao = await this.paginaCadernoRepository.recuperarPaginaEsquadrao(
            paginaCadernoEsquadraoRecuperarDto,
        );
        const pagina = paginaEsquadrao ?? (await this.recuperarPaginaPersistida(dto));

        // Quem pede é membro.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: pagina.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const papelAtivo = await this.recuperarPapelMembro(campanhaMembroInternoRecuperarDto);
        const ehAutor = pagina.usuarioAutorId === usuarioAtivo.sub;
        const ehPrivada = pagina.tipo !== TipoPaginaCadernoEnum.ESQUADRAO;

        if (ehPrivada && !ehAutor && papelAtivo !== TipoCampanhaMembroPapelEnum.MESTRE) {
            throw new ResourceNotFoundException(NOME_PAGINA);
        }

        const paginaCadernoMapearDto: PaginaCadernoMapearDto = {
            pagina: pagina,
            somenteLeitura: !ehAutor,
        };

        const paginaDevolvida = this.mapearPagina(paginaCadernoMapearDto);

        return paginaDevolvida;
    }

    async alterarPagina(dto: PaginaCadernoAlterarDto, usuarioAtivo: JwtPayload): Promise<PaginaCadernoDto> {
        // O pedido veio com os campos.
        validarEstrutura<PaginaCadernoAlterarDto>(dto);

        // A página, de quem é membro.
        const paginaCadernoRecuperarDto: PaginaCadernoRecuperarDto = {
            id: dto.id,
        };

        const pagina = await this.recuperarPaginaPersistida(paginaCadernoRecuperarDto);
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: pagina.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.recuperarPapelMembro(campanhaMembroInternoRecuperarDto);

        // Só o autor altera.
        const paginaCadernoAutoriaValidarDto: PaginaCadernoAutoriaValidarDto = {
            usuarioAutorId: pagina.usuarioAutorId,
        };

        this.validarAutoria(paginaCadernoAutoriaValidarDto, usuarioAtivo);

        // O conteúdo e a versão que foi editada.
        const paginaCadernoConteudoValidarDto: PaginaCadernoConteudoValidarDto = {
            titulo: dto.titulo,
            conteudoMarkdown: dto.conteudoMarkdown,
        };

        const conteudo = this.validarConteudo(paginaCadernoConteudoValidarDto);
        const paginaCadernoVersaoValidarDto: PaginaCadernoVersaoValidarDto = {
            updatedDate: dto.updatedDate,
        };

        const updatedDate = this.validarVersao(paginaCadernoVersaoValidarDto);

        const paginaCadernoInternoAlterarDto: PaginaCadernoInternoAlterarDto = {
            id: dto.id,
            titulo: conteudo.titulo,
            conteudoMarkdown: conteudo.conteudoMarkdown,
            updatedDate: updatedDate,
        };

        const paginaAlterada = await this.paginaCadernoRepository.alterarPagina(paginaCadernoInternoAlterarDto);

        if (!paginaAlterada) {
            throw new ResourceConflictException(MENSAGEM_CONFLITO);
        }

        const quadroPaginaAnunciarDto: QuadroPaginaAnunciarDto = {
            paginaId: paginaAlterada.id,
        };

        await this.quadroPropagacaoService.anunciarPagina(quadroPaginaAnunciarDto);

        const paginaCadernoMapearDto: PaginaCadernoMapearDto = {
            pagina: paginaAlterada,
            somenteLeitura: false,
        };

        const paginaDevolvida = this.mapearPagina(paginaCadernoMapearDto);

        return paginaDevolvida;
    }

    async excluirPagina(dto: PaginaCadernoExcluirDto, usuarioAtivo: JwtPayload): Promise<void> {
        // A página, de quem é membro.
        const paginaCadernoRecuperarDto: PaginaCadernoRecuperarDto = {
            id: dto.id,
        };

        const pagina = await this.recuperarPaginaPersistida(paginaCadernoRecuperarDto);
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: pagina.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.recuperarPapelMembro(campanhaMembroInternoRecuperarDto);

        // Só o autor exclui.
        const paginaCadernoAutoriaValidarDto: PaginaCadernoAutoriaValidarDto = {
            usuarioAutorId: pagina.usuarioAutorId,
        };

        this.validarAutoria(paginaCadernoAutoriaValidarDto, usuarioAtivo);

        // Os lugares no quadro são lidos antes e apagados depois.
        const removerDosQuadros = await this.prepararRemocaoDosQuadros(dto);

        await this.paginaCadernoRepository.excluirPagina(dto);
        await removerDosQuadros();

        // O anexo do calendário para uma página apagada some da resposta.
        const calendarioPaginaInternoAnunciarDto: CalendarioPaginaInternoAnunciarDto = {
            campanhaId: pagina.campanhaId,
            paginaCadernoId: pagina.id,
        };

        await this.calendarioService.anunciarMudancaDePagina(calendarioPaginaInternoAnunciarDto);
    }

    /** Cria a página do esquadrão e a prende na zona "Do Caderno" do quadro dos jogadores. */
    async criarPaginaEsquadrao(
        dto: PaginaCadernoEsquadraoCriarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<PaginaCadernoEsquadraoEstadoDto> {
        // O pedido veio com os campos.
        validarEstrutura<PaginaCadernoEsquadraoCriarDto>(dto);

        // A página nasce.
        const criada = await this.inserirPaginaEsquadrao(dto, usuarioAtivo);

        // E ganha lugar no quadro.
        const quadroPaginaNovaPrenderDto: QuadroPaginaNovaPrenderDto = {
            paginaId: criada.pagina.id,
            usuarioId: usuarioAtivo.sub,
        };

        await this.quadroPropagacaoService.prenderPaginaNova(quadroPaginaNovaPrenderDto);

        return criada;
    }

    async listarPaginasEsquadrao(
        dto: PaginaCadernoListarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<PaginaCadernoResumoDto[]> {
        // Quem lista é membro da campanha.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.recuperarPapelMembro(campanhaMembroInternoRecuperarDto);

        const paginas = await this.paginaCadernoRepository.listarPaginasEsquadrao(dto);

        return paginas;
    }

    async recuperarEstadoPaginaEsquadrao(
        dto: PaginaCadernoRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<PaginaCadernoEsquadraoEstadoDto> {
        // A página, de quem é membro.
        const paginaCadernoEsquadraoRecuperarDto: PaginaCadernoEsquadraoRecuperarDto = {
            id: dto.id,
        };

        const pagina = await this.recuperarPaginaEsquadraoPersistida(paginaCadernoEsquadraoRecuperarDto);
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: pagina.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.recuperarPapelMembro(campanhaMembroInternoRecuperarDto);

        // O estado vai em base64.
        const paginaCadernoMapearDto: PaginaCadernoMapearDto = {
            pagina: pagina,
            somenteLeitura: false,
        };

        const paginaDevolvida = this.mapearPagina(paginaCadernoMapearDto);
        const bytes = pagina.estadoColaborativo ?? new Uint8Array();
        const estado = Buffer.from(bytes).toString(CODIFICACAO_ESTADO);
        const paginaCadernoEsquadraoEstadoDto: PaginaCadernoEsquadraoEstadoDto = {
            pagina: paginaDevolvida,
            estado: estado,
        };

        return paginaCadernoEsquadraoEstadoDto;
    }

    async alterarPaginaEsquadrao(
        dto: PaginaCadernoEsquadraoAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<PaginaCadernoEsquadraoAlteradaDto> {
        // A página, de quem é membro.
        const paginaCadernoEsquadraoRecuperarDto: PaginaCadernoEsquadraoRecuperarDto = {
            id: dto.id,
        };

        const pagina = await this.recuperarPaginaEsquadraoPersistida(paginaCadernoEsquadraoRecuperarDto);
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: pagina.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.recuperarPapelMembro(campanhaMembroInternoRecuperarDto);

        // O que chegou.
        const paginaCadernoConteudoValidarDto: PaginaCadernoConteudoValidarDto = {
            titulo: dto.titulo,
            conteudoMarkdown: dto.conteudoMarkdown,
        };

        const conteudo = this.validarConteudo(paginaCadernoConteudoValidarDto);
        const paginaCadernoAtualizacaoDecodificarDto: PaginaCadernoAtualizacaoDecodificarDto = {
            atualizacao: dto.atualizacao,
        };

        const atualizacao = this.decodificarAtualizacao(paginaCadernoAtualizacaoDecodificarDto);

        // A atualização é somada ao documento gravado.
        const documento = new Y.Doc();
        const estadoGravado = pagina.estadoColaborativo ?? new Uint8Array();

        try {
            Y.applyUpdate(documento, estadoGravado);
            Y.applyUpdate(documento, atualizacao);
        } catch {
            throw new BusinessException(MENSAGEM_ATUALIZACAO);
        }

        const estadoColaborativo = Y.encodeStateAsUpdate(documento);

        if (estadoColaborativo.byteLength > LIMITE_ESTADO) {
            throw new BusinessException("Estado colaborativo excede o limite permitido");
        }

        const paginaCadernoEsquadraoInternoAlterarDto: PaginaCadernoEsquadraoInternoAlterarDto = {
            id: dto.id,
            titulo: conteudo.titulo,
            conteudoMarkdown: conteudo.conteudoMarkdown,
            estadoColaborativo: estadoColaborativo,
        };

        const paginaAlterada = await this.paginaCadernoRepository.alterarPaginaEsquadrao(
            paginaCadernoEsquadraoInternoAlterarDto,
        );

        if (!paginaAlterada) {
            throw new ResourceNotFoundException(NOME_PAGINA_ESQUADRAO);
        }

        // A mesa recebe a mesma atualização.
        const resumo = this.mapearResumo(paginaAlterada);
        const paginaCadernoEsquadraoAlteradaDto: PaginaCadernoEsquadraoAlteradaDto = {
            campanhaId: paginaAlterada.campanhaId,
            paginaId: paginaAlterada.id,
            atualizacao: dto.atualizacao,
            pagina: resumo,
        };

        this.campanhaGateway.emitirPaginaEsquadraoAlterada(paginaCadernoEsquadraoAlteradaDto);

        const quadroPaginaAnunciarDto: QuadroPaginaAnunciarDto = {
            paginaId: paginaAlterada.id,
        };

        await this.quadroPropagacaoService.anunciarPagina(quadroPaginaAnunciarDto);

        return paginaCadernoEsquadraoAlteradaDto;
    }

    async excluirPaginaEsquadrao(dto: PaginaCadernoExcluirDto, usuarioAtivo: JwtPayload): Promise<void> {
        // A página, de quem é membro.
        const paginaCadernoEsquadraoRecuperarDto: PaginaCadernoEsquadraoRecuperarDto = {
            id: dto.id,
        };

        const pagina = await this.recuperarPaginaEsquadraoPersistida(paginaCadernoEsquadraoRecuperarDto);
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: pagina.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const papel = await this.recuperarPapelMembro(campanhaMembroInternoRecuperarDto);

        // Só o mestre apaga a do esquadrão.
        if (papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
            throw new UnauthorizedAccessException();
        }

        const removerDosQuadros = await this.prepararRemocaoDosQuadros(dto);

        await this.paginaCadernoRepository.excluirPaginaEsquadrao(dto);
        await removerDosQuadros();

        const paginaExcluida = {
            campanhaId: pagina.campanhaId,
            paginaId: pagina.id,
        };

        this.campanhaGateway.emitirPaginaEsquadraoExcluida(paginaExcluida);
    }

    async buscarCampanha(
        dto: BuscaCampanhaDto,
        usuarioAtivo: JwtPayload,
    ): Promise<PaginatedResult<BuscaCampanhaResultadoDto>> {
        // Quem busca é membro da campanha.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const papelAtivo = await this.recuperarPapelMembro(campanhaMembroInternoRecuperarDto);

        // O termo, sem os espaços das pontas.
        let termo = "";

        if (typeof dto.termo === "string") {
            termo = dto.termo.trim();
        }

        if (termo.length > BUSCA_CAMPANHA_TERMO_MAXIMO) {
            throw new BusinessException(`Termo de busca deve ter no máximo ${BUSCA_CAMPANHA_TERMO_MAXIMO} caracteres`);
        }

        // A paginação.
        const pagina = dto.pagina ?? BUSCA_PAGINA_PADRAO;
        const limite = dto.limite ?? BUSCA_LIMITE_PADRAO;

        if (!Number.isInteger(pagina) || pagina < 1) {
            throw new BusinessException("Página da busca deve ser um inteiro maior que zero");
        }

        if (!Number.isInteger(limite) || limite < 1 || limite > BUSCA_CAMPANHA_LIMITE_MAXIMO) {
            throw new BusinessException(`Limite da busca deve estar entre 1 e ${BUSCA_CAMPANHA_LIMITE_MAXIMO}`);
        }

        // As fontes: as pedidas, que têm de existir e caber no papel, ou todas as do papel.
        const buscaCampanhaFontesListarDto: BuscaCampanhaFontesListarDto = {
            papel: papelAtivo,
        };

        const fontesLiberadas = this.fontesPermitidas(buscaCampanhaFontesListarDto);
        const fontes = dto.fontes ?? fontesLiberadas;
        const fontesConhecidas: readonly string[] = Object.values(BuscaCampanhaFonteEnum);

        for (const fonte of fontes) {
            if (!fontesConhecidas.includes(fonte)) {
                throw new BusinessException("Fonte de busca inválida");
            }
        }

        for (const fonte of fontes) {
            if (!fontesLiberadas.includes(fonte)) {
                throw new UnauthorizedAccessException("Fonte de busca não permitida");
            }
        }

        // Sem termo ou sem fonte não há o que procurar.
        if (!termo || fontes.length === 0) {
            const itens: BuscaCampanhaResultadoDto[] = [];
            const resultadoVazio = {
                itens: itens,
                totalItens: 0,
                paginaAtual: pagina,
                totalPaginas: 0,
            };

            const paginaVazia = new PaginatedResult<BuscaCampanhaResultadoDto>(resultadoVazio);

            return paginaVazia;
        }

        const buscaCampanhaInternoDto: BuscaCampanhaInternoDto = {
            campanhaId: dto.campanhaId,
            usuarioAtivoId: usuarioAtivo.sub,
            termo: termo,
            fontes: fontes,
            pagina: pagina,
            limite: limite,
        };

        const resultados = await this.paginaCadernoRepository.buscarCampanha(buscaCampanhaInternoDto);

        return resultados;
    }

    private async compartilharComEsquadrao(dto: PaginaCadernoCompartilharDto): Promise<void> {
        // A versão e o texto são conferidos antes de qualquer gravação.
        const paginaCadernoVersaoValidarDto: PaginaCadernoVersaoValidarDto = {
            updatedDate: dto.updatedDate,
        };

        const updatedDate = this.validarVersao(paginaCadernoVersaoValidarDto);
        const paginaCadernoEstadoMontarDto: PaginaCadernoEstadoMontarDto = {
            titulo: dto.titulo,
            conteudoMarkdown: dto.conteudoMarkdown,
            estado: dto.estado,
        };

        const estadoColaborativo = this.montarEstadoColaborativo(paginaCadernoEstadoMontarDto);
        const paginaCadernoCompartilhamentoGravarDto: PaginaCadernoCompartilhamentoGravarDto = {
            id: dto.id,
            conteudoMarkdown: dto.conteudoMarkdown,
            updatedDate: updatedDate,
            estadoColaborativo: estadoColaborativo,
        };

        await this.gravarCompartilhamento(paginaCadernoCompartilhamentoGravarDto);
    }

    /** Numa transação só: a citação que o fio perde não volta se a página não for compartilhada. */
    @Transactional()
    private async gravarCompartilhamento(dto: PaginaCadernoCompartilhamentoGravarDto): Promise<void> {
        // O fio que citava um trecho ausente perde a citação.
        const quadroPaginaCitacoesLimparDto: QuadroPaginaCitacoesLimparDto = {
            paginaId: dto.id,
            conteudoMarkdown: dto.conteudoMarkdown,
        };

        await this.quadroPropagacaoService.limparCitacoesAusentes(quadroPaginaCitacoesLimparDto);

        // A página passa ao esquadrão.
        const paginaCadernoInternoCompartilharDto: PaginaCadernoInternoCompartilharDto = {
            id: dto.id,
            updatedDate: dto.updatedDate,
            estadoColaborativo: dto.estadoColaborativo,
        };

        const gravou = await this.paginaCadernoRepository.compartilharPagina(paginaCadernoInternoCompartilharDto);

        if (!gravou) {
            throw new ResourceConflictException(MENSAGEM_CONFLITO);
        }
    }

    private async inserirPagina(dto: PaginaCadernoCriarDto, usuarioAtivo: JwtPayload): Promise<PaginaCadernoDto> {
        // O conteúdo, de quem é membro.
        const paginaCadernoConteudoValidarDto: PaginaCadernoConteudoValidarDto = {
            titulo: dto.titulo,
            conteudoMarkdown: dto.conteudoMarkdown,
        };

        const conteudo = this.validarConteudo(paginaCadernoConteudoValidarDto);
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.recuperarPapelMembro(campanhaMembroInternoRecuperarDto);

        // A gravação.
        const paginaCadernoInternoCriarDto: PaginaCadernoInternoCriarDto = {
            campanhaId: dto.campanhaId,
            usuarioAutorId: usuarioAtivo.sub,
            titulo: conteudo.titulo,
            conteudoMarkdown: conteudo.conteudoMarkdown,
        };

        const paginaCriada = await this.paginaCadernoRepository.criarPagina(paginaCadernoInternoCriarDto);
        const paginaCadernoMapearDto: PaginaCadernoMapearDto = {
            pagina: paginaCriada,
            somenteLeitura: false,
        };

        const pagina = this.mapearPagina(paginaCadernoMapearDto);

        return pagina;
    }

    private async inserirPaginaEsquadrao(
        dto: PaginaCadernoEsquadraoCriarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<PaginaCadernoEsquadraoEstadoDto> {
        // O título, de quem é membro.
        const paginaCadernoConteudoValidarDto: PaginaCadernoConteudoValidarDto = {
            titulo: dto.titulo,
            conteudoMarkdown: "",
        };

        const conteudo = this.validarConteudo(paginaCadernoConteudoValidarDto);
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.recuperarPapelMembro(campanhaMembroInternoRecuperarDto);

        // O documento colaborativo já nasce com o título.
        const documento = new Y.Doc();

        documento.getText(CAMPO_TITULO).insert(0, conteudo.titulo);

        const paginaCadernoEsquadraoInternoCriarDto: PaginaCadernoEsquadraoInternoCriarDto = {
            campanhaId: dto.campanhaId,
            titulo: conteudo.titulo,
            conteudoMarkdown: conteudo.conteudoMarkdown,
            estadoColaborativo: Y.encodeStateAsUpdate(documento),
        };

        const paginaCriada = await this.paginaCadernoRepository.criarPaginaEsquadrao(
            paginaCadernoEsquadraoInternoCriarDto,
        );

        if (!paginaCriada) {
            throw new ResourceNotFoundException(NOME_CAMPANHA);
        }

        // A mesa fica sabendo.
        const paginaCadernoMapearDto: PaginaCadernoMapearDto = {
            pagina: paginaCriada,
            somenteLeitura: false,
        };

        const pagina = this.mapearPagina(paginaCadernoMapearDto);
        const resumo = this.mapearResumo(paginaCriada);

        this.campanhaGateway.emitirPaginaEsquadraoCriada(resumo);

        const bytes = paginaCriada.estadoColaborativo ?? new Uint8Array();
        const estado = Buffer.from(bytes).toString(CODIFICACAO_ESTADO);
        const paginaCadernoEsquadraoEstadoDto: PaginaCadernoEsquadraoEstadoDto = {
            pagina: pagina,
            estado: estado,
        };

        return paginaCadernoEsquadraoEstadoDto;
    }

    /** Lê os lugares da página antes de excluí-la; o retorno apaga e avisa os quadros depois. */
    private async prepararRemocaoDosQuadros(dto: PaginaCadernoExcluirDto): Promise<() => Promise<void>> {
        const quadroItemInternoListarDto: QuadroItemInternoListarDto = {
            tipoItem: TipoQuadroItemEnum.PAGINA,
            itemId: dto.id,
        };

        const remover = await this.quadroPropagacaoService.prepararRemocaoItem(quadroItemInternoListarDto);

        return remover;
    }

    private validarConteudo(dto: PaginaCadernoConteudoValidarDto): PaginaCadernoConteudoValidadoDto {
        // O título, sem os espaços das pontas.
        const titulo = dto.titulo.trim();

        if (!titulo) {
            throw new BusinessException("Título da página é obrigatório");
        }

        if (titulo.length > PAGINA_CADERNO_TITULO_MAXIMO) {
            throw new BusinessException(
                `Título da página deve ter no máximo ${PAGINA_CADERNO_TITULO_MAXIMO} caracteres`,
            );
        }

        if (dto.conteudoMarkdown.length > PAGINA_CADERNO_CONTEUDO_MAXIMO) {
            throw new BusinessException(
                `Conteúdo da página deve ter no máximo ${PAGINA_CADERNO_CONTEUDO_MAXIMO} caracteres`,
            );
        }

        const paginaCadernoConteudoValidadoDto: PaginaCadernoConteudoValidadoDto = {
            titulo: titulo,
            conteudoMarkdown: dto.conteudoMarkdown,
        };

        return paginaCadernoConteudoValidadoDto;
    }

    private validarVersao(dto: PaginaCadernoVersaoValidarDto): string {
        const updatedDate = dto.updatedDate;

        if (!updatedDate || Number.isNaN(Date.parse(updatedDate))) {
            throw new BusinessException("Versão da página inválida");
        }

        return updatedDate;
    }

    private fontesPermitidas(dto: BuscaCampanhaFontesListarDto): readonly BuscaCampanhaFonteEnum[] {
        const fontes = dto.papel === TipoCampanhaMembroPapelEnum.MESTRE ? FONTES_MESTRE : FONTES_JOGADOR;

        return fontes;
    }

    /**
     * O papel de quem pede, a porta única de todo método daqui. `ESPECTADOR` é sempre recusado, mesmo
     * sendo membro: o caderno é conteúdo de jogo, fora do escopo do papel.
     */
    private async recuperarPapelMembro(dto: CampanhaMembroInternoRecuperarDto): Promise<TipoCampanhaMembroPapelEnum> {
        const membro = await this.campanhaRepository.recuperarMembro(dto);

        if (!membro || this.campanhaService.ehEspectador(membro)) {
            throw new UnauthorizedAccessException();
        }

        const papel = membro.papel;

        return papel;
    }

    private async recuperarPaginaPersistida(
        dto: PaginaCadernoRecuperarDto,
    ): Promise<PaginaCadernoInternoRecuperadaDto> {
        const pagina = await this.paginaCadernoRepository.recuperarPagina(dto);

        if (!pagina) {
            throw new ResourceNotFoundException(NOME_PAGINA);
        }

        return pagina;
    }

    private async recuperarPaginaEsquadraoPersistida(
        dto: PaginaCadernoEsquadraoRecuperarDto,
    ): Promise<PaginaCadernoInternoRecuperadaDto> {
        const pagina = await this.paginaCadernoRepository.recuperarPaginaEsquadrao(dto);

        if (!pagina) {
            throw new ResourceNotFoundException(NOME_PAGINA_ESQUADRAO);
        }

        return pagina;
    }

    /**
     * Documento Yjs de uma privada que vai ao esquadrão. O texto vive no fragmento que só o editor
     * sabe montar, então o cliente o envia; sem ele, uma página com texto chegaria vazia.
     */
    private montarEstadoColaborativo(dto: PaginaCadernoEstadoMontarDto): Uint8Array {
        // O documento que o cliente montou.
        const documento = new Y.Doc();

        if (dto.estado) {
            const paginaCadernoAtualizacaoDecodificarDto: PaginaCadernoAtualizacaoDecodificarDto = {
                atualizacao: dto.estado,
            };

            const atualizacao = this.decodificarAtualizacao(paginaCadernoAtualizacaoDecodificarDto);

            try {
                Y.applyUpdate(documento, atualizacao);
            } catch {
                throw new BusinessException(MENSAGEM_ATUALIZACAO);
            }
        }

        const semTexto = documento.getXmlFragment(FRAGMENTO_TEXTO).length === 0;

        if (dto.conteudoMarkdown.trim() && semTexto) {
            throw new BusinessException("Falta o texto da página para compartilhá-la");
        }

        // O título é o gravado.
        const titulo = documento.getText(CAMPO_TITULO);

        titulo.delete(0, titulo.length);
        titulo.insert(0, dto.titulo);

        const estado = Y.encodeStateAsUpdate(documento);

        return estado;
    }

    private decodificarAtualizacao(dto: PaginaCadernoAtualizacaoDecodificarDto): Uint8Array {
        if (!dto.atualizacao || !FORMATO_BASE64.test(dto.atualizacao)) {
            throw new BusinessException(MENSAGEM_ATUALIZACAO);
        }

        const atualizacao = Buffer.from(dto.atualizacao, CODIFICACAO_ESTADO);

        if (atualizacao.byteLength === 0 || atualizacao.byteLength > LIMITE_ESTADO) {
            throw new BusinessException(MENSAGEM_ATUALIZACAO);
        }

        return atualizacao;
    }

    private validarAutoria(dto: PaginaCadernoAutoriaValidarDto, usuarioAtivo: JwtPayload): void {
        if (dto.usuarioAutorId !== usuarioAtivo.sub) {
            throw new UnauthorizedAccessException();
        }
    }

    private mapearPagina(dto: PaginaCadernoMapearDto): PaginaCadernoDto {
        const paginaCadernoDto: PaginaCadernoDto = {
            id: dto.pagina.id,
            campanhaId: dto.pagina.campanhaId,
            usuarioAutorId: dto.pagina.usuarioAutorId,
            autorNome: dto.pagina.autorNome,
            tipo: dto.pagina.tipo,
            titulo: dto.pagina.titulo,
            conteudoMarkdown: dto.pagina.conteudoMarkdown,
            somenteLeitura: dto.somenteLeitura,
            createdDate: dto.pagina.createdDate,
            updatedDate: dto.pagina.updatedDate,
        };

        return paginaCadernoDto;
    }

    private mapearResumo(pagina: PaginaCadernoInternoRecuperadaDto): PaginaCadernoResumoDto {
        const paginaCadernoResumoDto: PaginaCadernoResumoDto = {
            id: pagina.id,
            campanhaId: pagina.campanhaId,
            usuarioAutorId: pagina.usuarioAutorId,
            autorNome: pagina.autorNome,
            tipo: pagina.tipo,
            titulo: pagina.titulo,
            updatedDate: pagina.updatedDate,
        };

        return paginaCadernoResumoDto;
    }
}
