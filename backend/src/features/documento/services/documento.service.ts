import { Inject, Injectable } from "@nestjs/common";
import type { CampanhaMembroInternoRecuperadoDto, CampanhaMembroInternoRecuperarDto, CampanhaRecuperarDto } from "@contratados-rpg/shared/dtos/campanha";
import type {
    DocumentoAlteradoDto,
    DocumentoAlterarDto,
    DocumentoBibliotecaAlteradaDto,
    DocumentoBuscaInternoDto,
    DocumentoBuscaResultadoDto,
    DocumentoBuscarDto,
    DocumentoCriadoDto,
    DocumentoCriarDto,
    DocumentoImagemAlteradaDto,
    DocumentoImagemAlterarDto,
    DocumentoImagemInternoAlterarDto,
    DocumentoInternoAlterarDto,
    DocumentoInternoCriarDto,
    DocumentoInternoListarDto,
    DocumentoLeituraDocumentoInternoRemoverDto,
    DocumentoLeituraInternoInformarDto,
    DocumentoLeituraInternoRegistrarDto,
    DocumentoListarDto,
    DocumentoOcultadoDto,
    DocumentoOcultarDto,
    DocumentoOrdemInternoAlterarDto,
    DocumentoPalcoLimparDto,
    DocumentoRecuperadoDto,
    DocumentoRecuperarDto,
    DocumentoRemoverDto,
    DocumentoReordenarDto,
    DocumentoResumoDto,
    DocumentoRevelacaoInternoAlterarDto,
    DocumentoReveladoDto,
    DocumentoReveladoInternoRecuperarDto,
    DocumentoRevelarDto,
    DocumentoVinculoJogadoresLimparDto,
    DocumentoVinculosLimparDto,
} from "@contratados-rpg/shared/dtos/documento";
import type {
    QuadroDocumentoOcultarDto,
    QuadroDocumentoReveladoAnunciarDto,
    QuadroItemInternoListarDto,
} from "@contratados-rpg/shared/dtos/quadro";
import { DocumentoAlteracaoEnum, TipoDocumentoEnum, TipoQuadroItemEnum } from "@contratados-rpg/shared/enums";
import { PaginatedResult } from "@contratados-rpg/shared/interfaces";
import {
    BUSCA_CAMPANHA_LIMITE_MAXIMO,
    BUSCA_CAMPANHA_TERMO_MAXIMO,
    DOCUMENTO_CONTEUDO_MAXIMO,
    DOCUMENTO_IMAGEM_MIMES_PERMITIDOS,
    DOCUMENTO_IMAGEM_TAMANHO_MAXIMO_BYTES,
    DOCUMENTO_TITULO_MAXIMO,
    IMAGEM_EXTENSAO_POR_MIME,
} from "@contratados-rpg/shared/validators";
import {
    BusinessException,
    ResourceConflictException,
    ResourceNotFoundException,
    UnauthorizedAccessException,
} from "../../../core/exceptions";
import { CampanhaGateway } from "../../../core/gateway/campanha.gateway";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import {
    ARMAZENAMENTO_PROVEDOR,
    StorageFolderEnum,
    type StorageImageDelete,
    type StorageImageSave,
    type StorageProvider,
} from "../../../core/storage";
import { TransactionService } from "../../../database/transaction.service";
import { Transactional } from "../../../database/transactional.decorator";
import { CampanhaRepository } from "../../campanha/repositories/campanha.repository";
import { CampanhaService } from "../../campanha/services/campanha.service";
import { QuadroPropagacaoService } from "../../quadro-propagacao/services/quadro-propagacao.service";
import { DocumentoRepository } from "../repositories/documento.repository";
import { DocumentoLeituraService } from "./documento-leitura.service";
import { DocumentoPastaService } from "./documento-pasta.service";

/** Mensagem da imagem acima do teto — a mesma na service e no interceptor do upload. */
export const MENSAGEM_IMAGEM_DOCUMENTO_GRANDE = `Imagem maior que o limite permitido (${
    DOCUMENTO_IMAGEM_TAMANHO_MAXIMO_BYTES / (1024 * 1024)
} MB)`;

const NOME_DOCUMENTO = "Documento";

/** O documento que o usuário pode ler, com o vínculo dele na campanha. */
interface DocumentoLegivel {
    readonly documento: DocumentoRecuperadoDto;
    readonly membro: CampanhaMembroInternoRecuperadoDto;
}

/** Título aparado, de 1 a `DOCUMENTO_TITULO_MAXIMO` caracteres. */
function validarTitulo(titulo: unknown): string {
    const tituloAparado = typeof titulo === "string" ? titulo.trim() : "";

    if (!tituloAparado) {
        throw new BusinessException("O documento precisa de um título");
    }

    if (tituloAparado.length > DOCUMENTO_TITULO_MAXIMO) {
        throw new BusinessException(`O título do documento tem no máximo ${DOCUMENTO_TITULO_MAXIMO} caracteres`);
    }

    return tituloAparado;
}

/** Markdown de um `TEXTO`: texto (vazio vale), até `DOCUMENTO_CONTEUDO_MAXIMO` caracteres. */
function validarMarkdown(conteudoMarkdown: unknown): string {
    if (typeof conteudoMarkdown !== "string") {
        throw new BusinessException("Conteúdo do documento inválido");
    }

    if (conteudoMarkdown.length > DOCUMENTO_CONTEUDO_MAXIMO) {
        const limite = DOCUMENTO_CONTEUDO_MAXIMO.toLocaleString("pt-BR");

        throw new BusinessException(`O conteúdo do documento tem no máximo ${limite} caracteres`);
    }

    return conteudoMarkdown;
}

/** Um `IMAGEM` nunca carrega markdown — informar um é erro, não algo a descartar em silêncio. */
function validarSemMarkdown(conteudoMarkdown: unknown): null {
    if (conteudoMarkdown !== undefined && conteudoMarkdown !== null) {
        throw new BusinessException("Um documento de imagem não tem conteúdo em texto");
    }

    return null;
}

/**
 * Regras do módulo `documento` (m9-02) — a biblioteca de documentos da campanha: o mestre cria,
 * edita, ordena e revela; a mesa lê o que foi revelado.
 *
 * **Recorte único.** Só o mestre lê um documento oculto (`campanhaService.ehMestre`), em todos os
 * métodos. Jogador e espectador leem o revelado (o espectador por revisão explícita da decisão #4 do
 * `m8` — ver `m9-02`, "Decisões assumidas").
 *
 * **Trava anti-vazamento.** Para quem não pode lê-lo, um documento oculto não existe: `GET`, e
 * também qualquer mutação, respondem 404 — a mesma resposta de um id inexistente —, a listagem
 * o filtra no SQL e o `documento:alterado` dele só vai à sala do mestre. Uma mutação sobre um
 * documento revelado, por quem não é mestre, é 403.
 *
 * **Emissão depois de persistir (§9)**, sempre fora de transação.
 */
@Injectable()
export class DocumentoService {
    constructor(
        private readonly documentoRepository: DocumentoRepository,
        private readonly campanhaRepository: CampanhaRepository,
        private readonly campanhaService: CampanhaService,
        private readonly transactionService: TransactionService,
        private readonly documentoLeituraService: DocumentoLeituraService,
        private readonly documentoPastaService: DocumentoPastaService,
        @Inject(ARMAZENAMENTO_PROVEDOR)
        private readonly storageProvider: StorageProvider,
        private readonly campanhaGateway: CampanhaGateway,
        private readonly quadroPropagacaoService: QuadroPropagacaoService,
    ) {}

    /**
     * Cria o documento **oculto**, no fim da biblioteca. `TEXTO` nasce com o markdown informado (ou
     * vazio); `IMAGEM` nasce sem imagem — ela chega por upload — e recusa markdown.
     */
    async criarDocumento(dto: DocumentoCriarDto, usuarioAtivo: JwtPayload): Promise<DocumentoCriadoDto> {
        // Só o mestre cria.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarMestre(campanhaMembroInternoRecuperarDto);

        // O conteúdo de acordo com o tipo.
        if (!(Object.values(TipoDocumentoEnum) as string[]).includes(dto.tipo)) {
            throw new BusinessException("Tipo de documento inválido");
        }

        const titulo = validarTitulo(dto.titulo);
        const conteudoMarkdown =
            dto.tipo === TipoDocumentoEnum.TEXTO
                ? validarMarkdown(dto.conteudoMarkdown ?? "")
                : validarSemMarkdown(dto.conteudoMarkdown);

        // A gravação e o aviso, só para o mestre.
        const documentoInternoCriarDto: DocumentoInternoCriarDto = {
            campanhaId: dto.campanhaId,
            titulo: titulo,
            tipo: dto.tipo,
            conteudoMarkdown: conteudoMarkdown,
        };

        const documentoCriado = await this.documentoRepository.criarDocumento(documentoInternoCriarDto);
        const documentoBibliotecaAlteradaDto: DocumentoBibliotecaAlteradaDto = {
            campanhaId: documentoCriado.campanhaId,
            documentoId: documentoCriado.id,
            alteracao: DocumentoAlteracaoEnum.CRIADO,
        };

        this.campanhaGateway.emitirDocumentoAlterado(documentoBibliotecaAlteradaDto, false);

        return documentoCriado;
    }

    /** Biblioteca da campanha: o mestre recebe todos; jogador e espectador, só os revelados. */
    async listarDocumentos(dto: DocumentoListarDto, usuarioAtivo: JwtPayload): Promise<DocumentoResumoDto[]> {
        // Só membro da campanha lista.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const membro = await this.validarMembro(campanhaMembroInternoRecuperarDto);

        // Quem não é mestre só vê o revelado.
        const documentoInternoListarDto: DocumentoInternoListarDto = {
            campanhaId: dto.campanhaId,
            apenasRevelados: !this.campanhaService.ehMestre(membro),
        };

        const documentos = await this.documentoRepository.listarPorCampanha(documentoInternoListarDto);

        return documentos;
    }

    /**
     * Busca textual na biblioteca (m9-03): o mestre busca em todos; jogador e espectador, só nos
     * revelados — o mesmo recorte da listagem, aplicado **antes** da consulta. Termo, página e limite
     * seguem as regras da busca do caderno; termo vazio devolve página vazia sem consultar.
     */
    async buscarDocumentos(
        dto: DocumentoBuscarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<PaginatedResult<DocumentoBuscaResultadoDto>> {
        // Só membro da campanha busca.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const membro = await this.validarMembro(campanhaMembroInternoRecuperarDto);

        // O termo e a página pedidos.
        const termo = typeof dto.termo === "string" ? dto.termo.trim() : "";

        if (termo.length > BUSCA_CAMPANHA_TERMO_MAXIMO) {
            throw new BusinessException(`Termo de busca deve ter no máximo ${BUSCA_CAMPANHA_TERMO_MAXIMO} caracteres`);
        }

        // A página pedida, dentro dos limites.
        const pagina = dto.pagina ?? 1;
        const limite = dto.limite ?? 20;

        if (!Number.isInteger(pagina) || pagina < 1) {
            throw new BusinessException("Página da busca deve ser um inteiro maior que zero");
        }

        if (!Number.isInteger(limite) || limite < 1 || limite > BUSCA_CAMPANHA_LIMITE_MAXIMO) {
            throw new BusinessException(`Limite da busca deve estar entre 1 e ${BUSCA_CAMPANHA_LIMITE_MAXIMO}`);
        }

        // Sem termo, não há o que consultar.
        if (!termo) {
            const semItens: DocumentoBuscaResultadoDto[] = [];
            const conteudo = {
                itens: semItens,
                totalItens: 0,
                paginaAtual: pagina,
                totalPaginas: 0,
            };
            const paginaVazia = new PaginatedResult<DocumentoBuscaResultadoDto>(conteudo);

            return paginaVazia;
        }

        // A busca, com o mesmo recorte da listagem.
        const documentoBuscaInternoDto: DocumentoBuscaInternoDto = {
            campanhaId: dto.campanhaId,
            termo: termo,
            apenasRevelados: !this.campanhaService.ehMestre(membro),
            pagina: pagina,
            limite: limite,
        };

        const encontrados = await this.documentoRepository.buscarDocumentos(documentoBuscaInternoDto);

        return encontrados;
    }

    /** Documento completo, com o conteúdo para o leitor. Oculto para quem não é mestre → 404. */
    async recuperarDocumento(
        dto: DocumentoRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<DocumentoRecuperadoDto> {
        // Só o que o usuário pode ler.
        const legivel = await this.recuperarLegivel(dto, usuarioAtivo);
        const documento = legivel.documento;

        return documento;
    }

    /** Projeção interna após autorização: somente revelado na campanha, sem privilégio de mestre. */
    async recuperarDocumentoRevelado(dto: DocumentoReveladoInternoRecuperarDto): Promise<DocumentoRecuperadoDto> {
        // O documento pedido.
        const documentoRecuperarDto: DocumentoRecuperarDto = {
            id: dto.id,
        };

        const documento = await this.documentoRepository.recuperarPorId(documentoRecuperarDto);

        // Oculto ou de outra campanha é como se não existisse.
        if (!documento || !documento.revelado || documento.campanhaId !== dto.campanhaId) {
            throw new ResourceNotFoundException(NOME_DOCUMENTO);
        }

        return documento;
    }

    /**
     * Altera título e, para `TEXTO`, o markdown — o tipo nunca muda e a imagem troca por upload.
     * `updatedDate` defasado → 409, sem sobrescrever.
     */
    async alterarDocumento(dto: DocumentoAlterarDto, usuarioAtivo: JwtPayload): Promise<DocumentoAlteradoDto> {
        // Só o mestre altera.
        const documentoRecuperarDto: DocumentoRecuperarDto = {
            id: dto.id,
        };

        const documento = await this.recuperarParaMestre(documentoRecuperarDto, usuarioAtivo);

        // O que muda, e a versão sobre a qual muda.
        const titulo = validarTitulo(dto.titulo);
        const conteudoMarkdown =
            documento.tipo === TipoDocumentoEnum.TEXTO
                ? validarMarkdown(dto.conteudoMarkdown)
                : validarSemMarkdown(dto.conteudoMarkdown);

        if (!dto.updatedDate || Number.isNaN(Date.parse(dto.updatedDate))) {
            throw new BusinessException("Versão do documento inválida");
        }

        // A gravação, recusada se a versão estiver defasada.
        const documentoInternoAlterarDto: DocumentoInternoAlterarDto = {
            id: dto.id,
            titulo: titulo,
            conteudoMarkdown: conteudoMarkdown,
            updatedDate: dto.updatedDate,
        };

        const documentoAlterado = await this.documentoRepository.alterarDocumento(documentoInternoAlterarDto);

        if (!documentoAlterado) {
            throw new ResourceConflictException("O documento foi alterado em outra sessão");
        }

        // O aviso, à mesa só se o documento estiver revelado.
        const documentoBibliotecaAlteradaDto: DocumentoBibliotecaAlteradaDto = {
            campanhaId: documentoAlterado.campanhaId,
            documentoId: documentoAlterado.id,
            alteracao: DocumentoAlteracaoEnum.ALTERADO,
        };

        this.campanhaGateway.emitirDocumentoAlterado(documentoBibliotecaAlteradaDto, documentoAlterado.revelado);

        return documentoAlterado;
    }

    /**
     * Revela o documento à mesa. Idempotente: revelar um já revelado não grava nem emite. Um `IMAGEM`
     * ainda sem imagem não pode ser revelado.
     */
    async revelarDocumento(dto: DocumentoRevelarDto, usuarioAtivo: JwtPayload): Promise<DocumentoReveladoDto> {
        // Só o mestre revela.
        const documentoRecuperarDto: DocumentoRecuperarDto = {
            id: dto.id,
        };

        const documento = await this.recuperarParaMestre(documentoRecuperarDto, usuarioAtivo);

        // Já revelado: nada a gravar nem a avisar.
        if (documento.revelado) {
            const documentoJaReveladoDto: DocumentoReveladoDto = {
                id: documento.id,
                revelado: documento.revelado,
                updatedDate: documento.updatedDate,
            };

            return documentoJaReveladoDto;
        }

        // Imagem sem arquivo não é revelada.
        if (documento.tipo === TipoDocumentoEnum.IMAGEM && !documento.imagemUrl) {
            throw new BusinessException("Envie a imagem antes de revelar o documento");
        }

        // A revelação, e o aviso à mesa e aos quadros.
        const documentoRevelacaoInternoAlterarDto: DocumentoRevelacaoInternoAlterarDto = {
            id: dto.id,
            revelado: true,
        };

        const documentoRevelado = await this.documentoRepository.alterarRevelado(documentoRevelacaoInternoAlterarDto);
        const documentoBibliotecaAlteradaDto: DocumentoBibliotecaAlteradaDto = {
            campanhaId: documentoRevelado.campanhaId,
            documentoId: documentoRevelado.id,
            alteracao: DocumentoAlteracaoEnum.REVELADO,
        };

        this.campanhaGateway.emitirDocumentoAlterado(documentoBibliotecaAlteradaDto, true);

        const quadroDocumentoReveladoAnunciarDto: QuadroDocumentoReveladoAnunciarDto = {
            documentoId: documentoRevelado.id,
        };

        await this.quadroPropagacaoService.revelarDocumento(quadroDocumentoReveladoAnunciarDto);

        const documentoReveladoDto: DocumentoReveladoDto = {
            id: documentoRevelado.id,
            revelado: documentoRevelado.revelado,
            updatedDate: documentoRevelado.updatedDate,
        };

        return documentoReveladoDto;
    }

    /**
     * Oculta o documento da mesa. Idempotente como `revelarDocumento`. O evento vai à mesa, que
     * precisa retirar o documento da própria biblioteca.
     */
    async ocultarDocumento(dto: DocumentoOcultarDto, usuarioAtivo: JwtPayload): Promise<DocumentoOcultadoDto> {
        // Só o mestre oculta.
        const documentoRecuperarDto: DocumentoRecuperarDto = {
            id: dto.id,
        };

        const documento = await this.recuperarParaMestre(documentoRecuperarDto, usuarioAtivo);

        // Já oculto: nada a gravar nem a avisar.
        if (!documento.revelado) {
            const documentoJaOcultadoDto: DocumentoOcultadoDto = {
                id: documento.id,
                revelado: documento.revelado,
                updatedDate: documento.updatedDate,
            };

            return documentoJaOcultadoDto;
        }

        // A ocultação.
        const documentoRevelacaoInternoAlterarDto: DocumentoRevelacaoInternoAlterarDto = {
            id: dto.id,
            revelado: false,
        };

        const documentoOcultado = await this.documentoRepository.alterarRevelado(documentoRevelacaoInternoAlterarDto);

        // Antes do evento: o GET que ele dispara já lê o palco zerado.
        const documentoPalcoLimparDto: DocumentoPalcoLimparDto = {
            id: documentoOcultado.id,
        };

        await this.documentoRepository.limparPalcoDocumento(documentoPalcoLimparDto);

        // O aviso à mesa.
        const documentoBibliotecaAlteradaDto: DocumentoBibliotecaAlteradaDto = {
            campanhaId: documentoOcultado.campanhaId,
            documentoId: documentoOcultado.id,
            alteracao: DocumentoAlteracaoEnum.OCULTADO,
        };

        this.campanhaGateway.emitirDocumentoAlterado(documentoBibliotecaAlteradaDto, true);

        // Sai dos leitores, das pastas dos jogadores e dos quadros.
        const documentoLeituraDocumentoInternoRemoverDto: DocumentoLeituraDocumentoInternoRemoverDto = {
            campanhaId: documentoOcultado.campanhaId,
            documentoId: documentoOcultado.id,
        };

        this.documentoLeituraService.removerLeitoresDocumento(documentoLeituraDocumentoInternoRemoverDto);

        const documentoVinculoJogadoresLimparDto: DocumentoVinculoJogadoresLimparDto = {
            campanhaId: documentoOcultado.campanhaId,
            documentoId: documentoOcultado.id,
        };

        await this.documentoPastaService.limparVinculoJogadores(documentoVinculoJogadoresLimparDto);

        const quadroDocumentoOcultarDto: QuadroDocumentoOcultarDto = {
            documentoId: documentoOcultado.id,
        };

        await this.quadroPropagacaoService.ocultarDocumento(quadroDocumentoOcultarDto);

        const documentoOcultadoDto: DocumentoOcultadoDto = {
            id: documentoOcultado.id,
            revelado: documentoOcultado.revelado,
            updatedDate: documentoOcultado.updatedDate,
        };

        return documentoOcultadoDto;
    }

    /** Exclusão lógica, revelado ou não. O arquivo de imagem fica no armazenamento. */
    async removerDocumento(dto: DocumentoRemoverDto, usuarioAtivo: JwtPayload): Promise<void> {
        // Só o mestre exclui.
        const documentoRecuperarDto: DocumentoRecuperarDto = {
            id: dto.id,
        };

        const documento = await this.recuperarParaMestre(documentoRecuperarDto, usuarioAtivo);

        // Lê os lugares antes de excluir; apaga e avisa os quadros depois.
        const quadroItemInternoListarDto: QuadroItemInternoListarDto = {
            tipoItem: TipoQuadroItemEnum.DOCUMENTO,
            itemId: dto.id,
        };

        const removerDosQuadros = await this.quadroPropagacaoService.prepararRemocaoItem(quadroItemInternoListarDto);

        // A exclusão, e a saída dos quadros.
        const documentoRemoverDto: DocumentoRemoverDto = {
            id: dto.id,
        };

        await this.documentoRepository.removerDocumento(documentoRemoverDto);
        await removerDosQuadros();

        // O aviso, à mesa só se estava revelado.
        const documentoBibliotecaAlteradaDto: DocumentoBibliotecaAlteradaDto = {
            campanhaId: documento.campanhaId,
            documentoId: documento.id,
            alteracao: DocumentoAlteracaoEnum.REMOVIDO,
        };

        this.campanhaGateway.emitirDocumentoAlterado(documentoBibliotecaAlteradaDto, documento.revelado);

        // Sai dos leitores e das pastas.
        const documentoLeituraDocumentoInternoRemoverDto: DocumentoLeituraDocumentoInternoRemoverDto = {
            campanhaId: documento.campanhaId,
            documentoId: documento.id,
        };

        this.documentoLeituraService.removerLeitoresDocumento(documentoLeituraDocumentoInternoRemoverDto);

        const documentoVinculosLimparDto: DocumentoVinculosLimparDto = {
            campanhaId: documento.campanhaId,
            documentoId: documento.id,
        };

        await this.documentoPastaService.limparVinculosDocumento(documentoVinculosLimparDto);
    }

    /**
     * Reordena a biblioteca. `ordem` precisa listar **exatamente** os documentos ativos da campanha,
     * cada um uma vez — faltar, sobrar ou repetir deixaria posições ambíguas. Grava tudo numa
     * transação e devolve a biblioteca completa do mestre.
     */
    async reordenarDocumentos(dto: DocumentoReordenarDto, usuarioAtivo: JwtPayload): Promise<DocumentoResumoDto[]> {
        // Só o mestre reordena.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarMestre(campanhaMembroInternoRecuperarDto);

        // A nova ordem tem cada documento da campanha uma vez.
        const documentoListarDto: DocumentoListarDto = {
            campanhaId: dto.campanhaId,
        };

        const idsAtivos = new Set(await this.documentoRepository.listarIdsPorCampanha(documentoListarDto));
        const ordem: readonly number[] = Array.isArray(dto.ordem) ? dto.ordem : [];
        let completa = ordem.length === idsAtivos.size && new Set(ordem).size === ordem.length;

        for (const id of ordem) {
            completa = completa && idsAtivos.has(id);
        }

        if (!completa) {
            throw new BusinessException("A nova ordem precisa listar exatamente os documentos da campanha");
        }

        // A gravação, e a biblioteca como ficou.
        const documentoReordenarDto: DocumentoReordenarDto = {
            campanhaId: dto.campanhaId,
            ordem: ordem,
        };

        await this.gravarOrdem(documentoReordenarDto);

        const documentoInternoListarDto: DocumentoInternoListarDto = {
            campanhaId: dto.campanhaId,
            apenasRevelados: false,
        };

        const documentosReordenados = await this.documentoRepository.listarPorCampanha(documentoInternoListarDto);
        const documentoBibliotecaAlteradaDto: DocumentoBibliotecaAlteradaDto = {
            campanhaId: dto.campanhaId,
            documentoId: null,
            alteracao: DocumentoAlteracaoEnum.REORDENADO,
        };

        this.campanhaGateway.emitirDocumentoAlterado(documentoBibliotecaAlteradaDto, true);

        return documentosReordenados;
    }

    /**
     * Troca a imagem de um documento `IMAGEM`: valida formato e tamanho, grava em `documentos/`,
     * apaga a anterior e só então persiste — mesmo fluxo do avatar da ficha.
     */
    async alterarImagemDocumento(
        dto: DocumentoImagemAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<DocumentoImagemAlteradaDto> {
        // Só o mestre troca a imagem.
        const documentoRecuperarDto: DocumentoRecuperarDto = {
            id: dto.id,
        };

        const documento = await this.recuperarParaMestre(documentoRecuperarDto, usuarioAtivo);

        // O arquivo é de imagem, de um formato aceito e dentro do teto.
        if (documento.tipo !== TipoDocumentoEnum.IMAGEM) {
            throw new BusinessException("Só um documento de imagem recebe imagem");
        }

        if (dto.arquivo.tamanho === 0) {
            throw new BusinessException("Envie um arquivo de imagem");
        }

        // O formato e o tamanho.
        const extensao = DOCUMENTO_IMAGEM_MIMES_PERMITIDOS.includes(dto.arquivo.mimetype)
            ? IMAGEM_EXTENSAO_POR_MIME[dto.arquivo.mimetype]
            : undefined;

        if (!extensao) {
            throw new BusinessException("Formato de imagem inválido: use JPEG, PNG ou WEBP");
        }

        if (dto.arquivo.tamanho > DOCUMENTO_IMAGEM_TAMANHO_MAXIMO_BYTES) {
            throw new BusinessException(MENSAGEM_IMAGEM_DOCUMENTO_GRANDE);
        }

        // Grava a nova, apaga a anterior e aponta o documento.
        const storageImageSave: StorageImageSave = {
            pasta: StorageFolderEnum.DOCUMENTOS,
            conteudo: dto.arquivo.conteudo,
            mimetype: dto.arquivo.mimetype,
            extensao: extensao,
        };

        const imagemSalva = await this.storageProvider.saveImage(storageImageSave);

        if (documento.imagemUrl) {
            const storageImageDelete: StorageImageDelete = {
                caminho: documento.imagemUrl,
            };

            await this.storageProvider.deleteImage(storageImageDelete);
        }

        const documentoImagemInternoAlterarDto: DocumentoImagemInternoAlterarDto = {
            id: dto.id,
            imagemUrl: imagemSalva.caminho,
        };

        const documentoAlterado = await this.documentoRepository.alterarImagem(documentoImagemInternoAlterarDto);
        const documentoBibliotecaAlteradaDto: DocumentoBibliotecaAlteradaDto = {
            campanhaId: documentoAlterado.campanhaId,
            documentoId: documentoAlterado.id,
            alteracao: DocumentoAlteracaoEnum.ALTERADO,
        };

        this.campanhaGateway.emitirDocumentoAlterado(documentoBibliotecaAlteradaDto, documentoAlterado.revelado);

        const documentoImagemAlteradaDto: DocumentoImagemAlteradaDto = {
            id: documentoAlterado.id,
            imagemUrl: imagemSalva.caminho,
            updatedDate: documentoAlterado.updatedDate,
        };

        return documentoImagemAlteradaDto;
    }

    /**
     * Presença de leitura (`m9-09`): a conexão informa o documento que está lendo, ou `null`. Exige
     * ser membro da campanha (a mesma regra da entrada na sala, `validarAcessoSalaCampanha` —
     * proibição #28); quem não é → lança, e nada é registrado. Um `documentoId` que este usuário não
     * pode ler — oculto para quem não é mestre, inexistente ou de outra campanha — é tratado como
     * `null`: ninguém "lê" um documento que o `GET documento/:id` lhe negaria. O estado e a emissão
     * ficam com a `DocumentoLeituraService`.
     */
    async informarLeitura(dto: DocumentoLeituraInternoInformarDto, usuarioAtivo: JwtPayload): Promise<void> {
        // A campanha e o documento informados fazem sentido.
        if (!Number.isInteger(dto.campanhaId) || dto.campanhaId < 1) {
            throw new BusinessException("Campanha da leitura inválida");
        }

        const documentoInformado = dto.documentoId ?? null;

        if (documentoInformado !== null && (!Number.isInteger(documentoInformado) || documentoInformado < 1)) {
            throw new BusinessException("Documento da leitura inválido");
        }

        // Quem é da campanha, e o documento que ele pode mesmo ler.
        const campanhaRecuperarDto: CampanhaRecuperarDto = {
            id: dto.campanhaId,
        };

        const membroEncontrado = await this.campanhaService.validarAcessoSalaCampanha(
            campanhaRecuperarDto,
            usuarioAtivo,
        );
        let documentoId: number | null = null;

        if (documentoInformado !== null) {
            const documentoRecuperarDto: DocumentoRecuperarDto = {
                id: documentoInformado,
            };

            try {
                const legivel = await this.recuperarLegivel(documentoRecuperarDto, usuarioAtivo);

                documentoId = legivel.documento.campanhaId === dto.campanhaId ? legivel.documento.id : null;
            } catch {
                documentoId = null;
            }
        }

        // O estado e a emissão ficam com o serviço de leitura.
        const documentoLeituraInternoRegistrarDto: DocumentoLeituraInternoRegistrarDto = {
            conexaoId: dto.conexaoId,
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
            papel: membroEncontrado.papel,
            documentoId: documentoId,
        };

        this.documentoLeituraService.registrarLeitura(documentoLeituraInternoRegistrarDto);
    }

    /** A ordem nova é uma gravação só. */
    @Transactional()
    private async gravarOrdem(dto: DocumentoReordenarDto): Promise<void> {
        // Cada documento recebe a posição que tem na lista.
        for (const [indice, id] of dto.ordem.entries()) {
            const documentoOrdemInternoAlterarDto: DocumentoOrdemInternoAlterarDto = {
                id: id,
                ordem: indice + 1,
            };

            await this.documentoRepository.alterarOrdem(documentoOrdemInternoAlterarDto);
        }
    }

    /**
     * Recupera o documento que o usuário pode ler. Inexistente, ou oculto para quem não é mestre →
     * a mesma 404; quem não é membro da campanha → 403.
     */
    private async recuperarLegivel(
        dto: DocumentoRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<DocumentoLegivel> {
        // O documento existe.
        const documento = await this.documentoRepository.recuperarPorId(dto);

        if (!documento) {
            throw new ResourceNotFoundException(NOME_DOCUMENTO);
        }

        // Quem pede é membro da campanha dele.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: documento.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const membro = await this.validarMembro(campanhaMembroInternoRecuperarDto);

        // Oculto, só para o mestre.
        if (!documento.revelado && !this.campanhaService.ehMestre(membro)) {
            throw new ResourceNotFoundException(NOME_DOCUMENTO);
        }

        // O documento junto com o vínculo de quem lê.
        const legivel: DocumentoLegivel = {
            documento: documento,
            membro: membro,
        };

        return legivel;
    }

    /** O documento, para uma mutação: além de legível, exige ser o mestre (403). */
    private async recuperarParaMestre(
        dto: DocumentoRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<DocumentoRecuperadoDto> {
        // Legível para quem pede.
        const legivel = await this.recuperarLegivel(dto, usuarioAtivo);

        // E quem pede é o mestre.
        if (!this.campanhaService.ehMestre(legivel.membro)) {
            throw new UnauthorizedAccessException();
        }

        const documento = legivel.documento;

        return documento;
    }

    /** Exige ser membro da campanha; devolve o vínculo. */
    private async validarMembro(dto: CampanhaMembroInternoRecuperarDto): Promise<CampanhaMembroInternoRecuperadoDto> {
        const membroEncontrado = await this.campanhaRepository.recuperarMembro(dto);

        if (!membroEncontrado) {
            throw new UnauthorizedAccessException();
        }

        return membroEncontrado;
    }

    /** Exige ser o mestre da campanha — quem cria, edita, ordena e revela documentos. */
    private async validarMestre(dto: CampanhaMembroInternoRecuperarDto): Promise<void> {
        const membro = await this.validarMembro(dto);

        if (!this.campanhaService.ehMestre(membro)) {
            throw new UnauthorizedAccessException();
        }
    }
}
