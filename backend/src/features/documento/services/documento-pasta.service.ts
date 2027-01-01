import { Injectable } from "@nestjs/common";
import type { CampanhaMembroInternoRecuperarDto } from "@contratados-rpg/shared/dtos/campanha";
import type {
    DocumentoOrganizacaoAlteradaDto,
    DocumentoOrganizacaoInternoListarDto,
    DocumentoOrganizacaoRecuperadaDto,
    DocumentoOrganizacaoRecuperarDto,
    DocumentoPastaAlteradaDto,
    DocumentoPastaAlterarDto,
    DocumentoPastaAlturaRecuperarDto,
    DocumentoPastaCriadaDto,
    DocumentoPastaCriarDto,
    DocumentoPastaDocumentosListarDto,
    DocumentoPastaDto,
    DocumentoPastaInternoAlterarDto,
    DocumentoPastaInternoCriarDto,
    DocumentoPastaInternoRecuperadaDto,
    DocumentoPastaInternoRemoverDto,
    DocumentoPastaIrmasListarDto,
    DocumentoPastaMovidaDto,
    DocumentoPastaMoverDto,
    DocumentoPastaNivelRecuperarDto,
    DocumentoPastaOrganizacaoRecuperarDto,
    DocumentoPastaPosicaoGravarDto,
    DocumentoPastaPosicaoInternoAlterarDto,
    DocumentoPastaRecuperarDto,
    DocumentoPastaRemoverDto,
    DocumentoPastaSubarvoreListarDto,
    DocumentoPastaVinculoAlteradoDto,
    DocumentoPastaVinculoAlterarDto,
    DocumentoPastaVinculosListarDto,
    DocumentoRecuperarDto,
    DocumentoVinculoInternoAlterarDto,
    DocumentoVinculoInternoRemoverDto,
    DocumentoVinculoJogadoresLimparDto,
    DocumentoVinculoJogadoresRemoverDto,
    DocumentoVinculoPosicaoGravarDto,
    DocumentoVinculosInternoRemoverDto,
    DocumentoVinculosLimparDto,
} from "@contratados-rpg/shared/dtos/documento";
import { TipoCampanhaMembroPapelEnum, TipoDocumentoOrganizacaoEnum } from "@contratados-rpg/shared/enums";
import { DOCUMENTO_PASTA_NOME_MAXIMO, DOCUMENTO_PASTA_PROFUNDIDADE_MAXIMA } from "@contratados-rpg/shared/validators";
import { BusinessException, ResourceNotFoundException, UnauthorizedAccessException } from "../../../core/exceptions";
import { CampanhaGateway } from "../../../core/gateway/campanha.gateway";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { TransactionService } from "../../../database/transaction.service";
import { Transactional } from "../../../database/transactional.decorator";
import { CampanhaRepository } from "../../campanha/repositories/campanha.repository";
import { DocumentoPastaRepository } from "../repositories/documento-pasta.repository";
import { DocumentoRepository } from "../repositories/documento.repository";

const NOME_DOCUMENTO = "Documento";
const NOME_PASTA = "Pasta";

/** Quem escreve, em qual organização, e se pode escrever. */
interface ContextoOrganizacao {
    readonly organizacao: TipoDocumentoOrganizacaoEnum;
    readonly editavel: boolean;
}

/** A pasta de uma mutação e o cargo de quem a faz. */
interface PastaEmEdicao {
    readonly pasta: DocumentoPastaInternoRecuperadaDto;
    readonly contexto: ContextoOrganizacao;
}

function exigirEdicao(contexto: ContextoOrganizacao): void {
    if (!contexto.editavel) {
        throw new UnauthorizedAccessException();
    }
}

function validarNome(nome: unknown): string {
    const nomeAparado = typeof nome === "string" ? nome.trim() : "";

    if (!nomeAparado) {
        throw new BusinessException("A pasta precisa de um nome");
    }

    if (nomeAparado.length > DOCUMENTO_PASTA_NOME_MAXIMO) {
        throw new BusinessException(`O nome da pasta tem no máximo ${DOCUMENTO_PASTA_NOME_MAXIMO} caracteres`);
    }

    return nomeAparado;
}

function validarPosicao(posicao: unknown): number | undefined {
    if (posicao === undefined || posicao === null) {
        return undefined;
    }

    if (typeof posicao !== "number" || !Number.isInteger(posicao) || posicao < 0) {
        throw new BusinessException("Posição inválida");
    }

    return posicao;
}

function validarProfundidade(nivel: number): void {
    if (nivel > DOCUMENTO_PASTA_PROFUNDIDADE_MAXIMA) {
        throw new BusinessException(`As pastas têm no máximo ${DOCUMENTO_PASTA_PROFUNDIDADE_MAXIMA} níveis`);
    }
}

function projetarPasta(pasta: DocumentoPastaInternoRecuperadaDto): DocumentoPastaCriadaDto {
    const pastaProjetada: DocumentoPastaCriadaDto = {
        id: pasta.id,
        campanhaId: pasta.campanhaId,
        nome: pasta.nome,
        pastaMaeId: pasta.pastaMaeId,
        ordem: pasta.ordem,
    };

    return pastaProjetada;
}

/** Os ids sem o que está sendo movido, com ele na posição pedida (sem posição, no fim). */
function reposicionar(ids: readonly number[], movido: number, posicao: number | undefined): number[] {
    const reordenados: number[] = [];

    for (const id of ids) {
        if (id !== movido) {
            reordenados.push(id);
        }
    }

    const destino = Math.min(posicao ?? reordenados.length, reordenados.length);

    reordenados.splice(destino, 0, movido);

    return reordenados;
}

/**
 * Regras das pastas da Biblioteca. Há **duas organizações independentes**, uma por cargo: o mestre
 * tem a sua (só ele a vê e edita); jogadores e espectadores compartilham **uma** (jogadores a
 * editam; espectadores só a veem). O papel do usuário na campanha escolhe a organização — nunca
 * vem do cliente — e a do outro cargo não existe para ele: pasta de outra organização responde 404,
 * a mesma resposta de um id inexistente.
 *
 * O documento não ganha coluna de pasta: o vínculo mora em `documento_pasta_vinculo`. Documento
 * sem vínculo está na raiz. Na organização dos jogadores só entra documento **revelado**; ocultar
 * ou excluir o documento limpa o vínculo, e ele volta à raiz ao ser revelado de novo.
 *
 * Edição simultânea: vence a última gravação. A reordenação lê as irmãs e renumera dentro de uma
 * transação; no pior caso duas gravações empatam numa posição e o desempate por id mantém a
 * ordem estável, sem estado corrompido. Emissão em tempo real só depois de persistir.
 */
@Injectable()
export class DocumentoPastaService {
    constructor(
        private readonly documentoPastaRepository: DocumentoPastaRepository,
        private readonly documentoRepository: DocumentoRepository,
        private readonly campanhaRepository: CampanhaRepository,
        private readonly transactionService: TransactionService,
        private readonly campanhaGateway: CampanhaGateway,
    ) {}

    /** A organização do cargo do usuário: pastas e em que pasta está cada documento. */
    async recuperarOrganizacao(
        dto: DocumentoOrganizacaoRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<DocumentoOrganizacaoRecuperadaDto> {
        // A organização sai do cargo de quem pede.
        const contexto = await this.resolverContexto(dto, usuarioAtivo);

        // As pastas e os vínculos daquela organização.
        const documentoOrganizacaoInternoListarDto: DocumentoOrganizacaoInternoListarDto = {
            campanhaId: dto.campanhaId,
            organizacao: contexto.organizacao,
        };
        const documentoPastaVinculosListarDto: DocumentoPastaVinculosListarDto = {
            campanhaId: dto.campanhaId,
            organizacao: contexto.organizacao,
            apenasRevelados: contexto.organizacao === TipoDocumentoOrganizacaoEnum.JOGADOR,
        };

        const [pastas, vinculos] = await Promise.all([
            this.documentoPastaRepository.listarPastas(documentoOrganizacaoInternoListarDto),
            this.documentoPastaRepository.listarVinculos(documentoPastaVinculosListarDto),
        ]);

        // A organização e a campanha não se repetem em cada pasta.
        const pastasDaOrganizacao: DocumentoPastaDto[] = [];

        for (const pasta of pastas) {
            const documentoPastaDto: DocumentoPastaDto = {
                id: pasta.id,
                nome: pasta.nome,
                pastaMaeId: pasta.pastaMaeId,
                ordem: pasta.ordem,
            };

            pastasDaOrganizacao.push(documentoPastaDto);
        }

        const organizacaoRecuperada: DocumentoOrganizacaoRecuperadaDto = {
            campanhaId: dto.campanhaId,
            organizacao: contexto.organizacao,
            editavel: contexto.editavel,
            pastas: pastasDaOrganizacao,
            vinculos: vinculos,
        };

        return organizacaoRecuperada;
    }

    /** Cria a pasta no fim das irmãs. O destino respeita o teto de profundidade. */
    async criarPasta(dto: DocumentoPastaCriarDto, usuarioAtivo: JwtPayload): Promise<DocumentoPastaCriadaDto> {
        // Só quem edita a organização do cargo cria pasta.
        const documentoOrganizacaoRecuperarDto: DocumentoOrganizacaoRecuperarDto = {
            campanhaId: dto.campanhaId,
        };

        const contexto = await this.resolverContexto(documentoOrganizacaoRecuperarDto, usuarioAtivo);

        exigirEdicao(contexto);

        // O nome e a mãe pedida.
        const nome = validarNome(dto.nome);
        const pastaMaeId = dto.pastaMaeId ?? null;

        // A mãe é da mesma organização, e ainda há nível abaixo dela.
        if (pastaMaeId !== null) {
            const documentoPastaOrganizacaoRecuperarDto: DocumentoPastaOrganizacaoRecuperarDto = {
                id: pastaMaeId,
                campanhaId: dto.campanhaId,
                organizacao: contexto.organizacao,
            };

            await this.recuperarPastaDaOrganizacao(documentoPastaOrganizacaoRecuperarDto);

            const documentoPastaNivelRecuperarDto: DocumentoPastaNivelRecuperarDto = {
                id: pastaMaeId,
            };

            const nivelMae = await this.documentoPastaRepository.recuperarNivel(documentoPastaNivelRecuperarDto);

            validarProfundidade(nivelMae + 1);
        }

        // A gravação.
        const documentoPastaInternoCriarDto: DocumentoPastaInternoCriarDto = {
            campanhaId: dto.campanhaId,
            organizacao: contexto.organizacao,
            nome: nome,
            pastaMaeId: pastaMaeId,
        };

        const pastaCriada = await this.documentoPastaRepository.criarPasta(documentoPastaInternoCriarDto);

        // O aviso de que a organização mudou.
        const documentoOrganizacaoAlteradaDto: DocumentoOrganizacaoAlteradaDto = {
            campanhaId: dto.campanhaId,
            organizacao: contexto.organizacao,
        };

        this.campanhaGateway.emitirDocumentoOrganizacaoAlterada(documentoOrganizacaoAlteradaDto);

        // A pasta como vai para fora.
        const pastaProjetada = projetarPasta(pastaCriada);

        return pastaProjetada;
    }

    /** Renomeia a pasta. */
    async alterarPasta(
        dto: DocumentoPastaAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<DocumentoPastaAlteradaDto> {
        // A pasta, que tem de ser editável por quem pede.
        const documentoPastaRecuperarDto: DocumentoPastaRecuperarDto = {
            id: dto.id,
        };

        const emEdicao = await this.recuperarPastaParaEdicao(documentoPastaRecuperarDto, usuarioAtivo);

        // O nome novo, gravado.
        const nome = validarNome(dto.nome);
        const documentoPastaInternoAlterarDto: DocumentoPastaInternoAlterarDto = {
            id: emEdicao.pasta.id,
            nome: nome,
        };

        await this.documentoPastaRepository.alterarPasta(documentoPastaInternoAlterarDto);

        // O aviso de que a organização mudou.
        const documentoOrganizacaoAlteradaDto: DocumentoOrganizacaoAlteradaDto = {
            campanhaId: emEdicao.pasta.campanhaId,
            organizacao: emEdicao.contexto.organizacao,
        };

        this.campanhaGateway.emitirDocumentoOrganizacaoAlterada(documentoOrganizacaoAlteradaDto);

        // A pasta já com o nome novo, sem reler o banco.
        const pastaRenomeada: DocumentoPastaInternoRecuperadaDto = {
            id: emEdicao.pasta.id,
            campanhaId: emEdicao.pasta.campanhaId,
            organizacao: emEdicao.pasta.organizacao,
            nome: nome,
            pastaMaeId: emEdicao.pasta.pastaMaeId,
            ordem: emEdicao.pasta.ordem,
        };
        const pastaProjetada = projetarPasta(pastaRenomeada);

        return pastaProjetada;
    }

    /**
     * Move a pasta para outra mãe (ou a raiz) e/ou outra posição entre as irmãs. Recusa mover para
     * dentro de si mesma ou de uma descendente e estourar o teto de profundidade.
     */
    async moverPasta(dto: DocumentoPastaMoverDto, usuarioAtivo: JwtPayload): Promise<DocumentoPastaMovidaDto> {
        // A pasta, que tem de ser editável por quem pede.
        const documentoPastaRecuperarDto: DocumentoPastaRecuperarDto = {
            id: dto.id,
        };

        const emEdicao = await this.recuperarPastaParaEdicao(documentoPastaRecuperarDto, usuarioAtivo);

        // O destino e a posição pedidos.
        const pastaMaeId = dto.pastaMaeId ?? null;
        const posicao = validarPosicao(dto.posicao);

        // A mãe nova não é a própria pasta nem uma descendente, e a árvore ainda cabe no teto.
        if (pastaMaeId !== null) {
            const documentoPastaOrganizacaoRecuperarDto: DocumentoPastaOrganizacaoRecuperarDto = {
                id: pastaMaeId,
                campanhaId: emEdicao.pasta.campanhaId,
                organizacao: emEdicao.contexto.organizacao,
            };

            await this.recuperarPastaDaOrganizacao(documentoPastaOrganizacaoRecuperarDto);

            const documentoPastaSubarvoreListarDto: DocumentoPastaSubarvoreListarDto = {
                id: emEdicao.pasta.id,
            };

            const subarvore = await this.documentoPastaRepository.listarIdsSubarvore(documentoPastaSubarvoreListarDto);

            if (subarvore.includes(pastaMaeId)) {
                throw new BusinessException("Uma pasta não pode ser movida para dentro de si mesma");
            }

            const documentoPastaNivelRecuperarDto: DocumentoPastaNivelRecuperarDto = {
                id: pastaMaeId,
            };
            const documentoPastaAlturaRecuperarDto: DocumentoPastaAlturaRecuperarDto = {
                id: emEdicao.pasta.id,
            };

            const [nivelDestino, alturaPasta] = await Promise.all([
                this.documentoPastaRepository.recuperarNivel(documentoPastaNivelRecuperarDto),
                this.documentoPastaRepository.recuperarAlturaSubarvore(documentoPastaAlturaRecuperarDto),
            ]);

            validarProfundidade(nivelDestino + alturaPasta);
        }

        // A nova posição entre as irmãs, e o aviso.
        const documentoPastaPosicaoGravarDto: DocumentoPastaPosicaoGravarDto = {
            id: emEdicao.pasta.id,
            campanhaId: emEdicao.pasta.campanhaId,
            organizacao: emEdicao.contexto.organizacao,
            pastaMaeId: pastaMaeId,
            posicao: posicao,
        };

        await this.gravarPosicaoPasta(documentoPastaPosicaoGravarDto);

        // O aviso de que a organização mudou.
        const documentoOrganizacaoAlteradaDto: DocumentoOrganizacaoAlteradaDto = {
            campanhaId: emEdicao.pasta.campanhaId,
            organizacao: emEdicao.contexto.organizacao,
        };

        this.campanhaGateway.emitirDocumentoOrganizacaoAlterada(documentoOrganizacaoAlteradaDto);

        // A pasta relida, já no lugar novo.
        const documentoPastaMovidaRecuperarDto: DocumentoPastaRecuperarDto = {
            id: emEdicao.pasta.id,
        };
        const pastaMovida = (await this.documentoPastaRepository.recuperarPasta(
            documentoPastaMovidaRecuperarDto,
        )) as DocumentoPastaInternoRecuperadaDto;
        const pastaProjetada = projetarPasta(pastaMovida);

        return pastaProjetada;
    }

    /**
     * Exclui a pasta e as descendentes (exclusão lógica). Documentos e subpastas voltam à raiz da
     * mesma organização — nunca é bloqueada, nem exige confirmação.
     */
    async removerPasta(dto: DocumentoPastaRemoverDto, usuarioAtivo: JwtPayload): Promise<void> {
        // A pasta, que tem de ser editável por quem pede.
        const documentoPastaRecuperarDto: DocumentoPastaRecuperarDto = {
            id: dto.id,
        };

        const emEdicao = await this.recuperarPastaParaEdicao(documentoPastaRecuperarDto, usuarioAtivo);

        // A exclusão da pasta e do que está abaixo dela.
        const documentoPastaInternoRemoverDto: DocumentoPastaInternoRemoverDto = {
            id: emEdicao.pasta.id,
        };

        await this.removerSubarvore(documentoPastaInternoRemoverDto);

        // O aviso de que a organização mudou.
        const documentoOrganizacaoAlteradaDto: DocumentoOrganizacaoAlteradaDto = {
            campanhaId: emEdicao.pasta.campanhaId,
            organizacao: emEdicao.contexto.organizacao,
        };

        this.campanhaGateway.emitirDocumentoOrganizacaoAlterada(documentoOrganizacaoAlteradaDto);
    }

    /**
     * Coloca o documento numa pasta (ou devolve à raiz, com `pastaId` `null`). Na organização dos
     * jogadores só documento revelado: um oculto responde 404 como em qualquer leitura.
     */
    async alterarVinculo(
        dto: DocumentoPastaVinculoAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<DocumentoPastaVinculoAlteradoDto> {
        // O documento, como o cargo de quem pede o enxerga.
        const documentoRecuperarDto: DocumentoRecuperarDto = {
            id: dto.id,
        };

        const documento = await this.documentoRepository.recuperarPorId(documentoRecuperarDto);

        if (!documento) {
            throw new ResourceNotFoundException(NOME_DOCUMENTO);
        }

        // O cargo na campanha do documento; documento oculto não existe para os jogadores.
        const documentoOrganizacaoRecuperarDto: DocumentoOrganizacaoRecuperarDto = {
            campanhaId: documento.campanhaId,
        };

        const contexto = await this.resolverContexto(documentoOrganizacaoRecuperarDto, usuarioAtivo);

        if (!documento.revelado && contexto.organizacao === TipoDocumentoOrganizacaoEnum.JOGADOR) {
            throw new ResourceNotFoundException(NOME_DOCUMENTO);
        }

        exigirEdicao(contexto);

        // A pasta e a posição pedidas.
        const pastaId = dto.pastaId ?? null;
        const posicao = validarPosicao(dto.posicao);
        const documentoOrganizacaoAlteradaDto: DocumentoOrganizacaoAlteradaDto = {
            campanhaId: documento.campanhaId,
            organizacao: contexto.organizacao,
        };

        // De volta à raiz.
        if (pastaId === null) {
            const documentoVinculoInternoRemoverDto: DocumentoVinculoInternoRemoverDto = {
                documentoId: documento.id,
                organizacao: contexto.organizacao,
            };

            await this.documentoPastaRepository.removerVinculo(documentoVinculoInternoRemoverDto);
            this.campanhaGateway.emitirDocumentoOrganizacaoAlterada(documentoOrganizacaoAlteradaDto);

            const vinculoNaRaiz: DocumentoPastaVinculoAlteradoDto = {
                documentoId: documento.id,
                pastaId: null,
                ordem: null,
            };

            return vinculoNaRaiz;
        }

        // Na pasta, na posição pedida.
        const documentoPastaOrganizacaoRecuperarDto: DocumentoPastaOrganizacaoRecuperarDto = {
            id: pastaId,
            campanhaId: documento.campanhaId,
            organizacao: contexto.organizacao,
        };

        // A pasta tem de ser da organização do cargo.
        await this.recuperarPastaDaOrganizacao(documentoPastaOrganizacaoRecuperarDto);

        // A posição entre os documentos da pasta.
        const documentoVinculoPosicaoGravarDto: DocumentoVinculoPosicaoGravarDto = {
            documentoId: documento.id,
            organizacao: contexto.organizacao,
            pastaId: pastaId,
            posicao: posicao,
        };

        const ordem = await this.gravarPosicaoVinculo(documentoVinculoPosicaoGravarDto);

        // O aviso de que a organização mudou.
        this.campanhaGateway.emitirDocumentoOrganizacaoAlterada(documentoOrganizacaoAlteradaDto);

        const vinculoAlterado: DocumentoPastaVinculoAlteradoDto = {
            documentoId: documento.id,
            pastaId: pastaId,
            ordem: ordem,
        };

        return vinculoAlterado;
    }

    /**
     * Chamado pela `DocumentoService` ao **ocultar** um documento: ele sai das pastas dos jogadores e
     * volta à raiz quando for revelado de novo. Só emite se algo mudou.
     */
    async limparVinculoJogadores(dto: DocumentoVinculoJogadoresLimparDto): Promise<void> {
        // O vínculo do documento na organização dos jogadores sai.
        const documentoVinculoJogadoresRemoverDto: DocumentoVinculoJogadoresRemoverDto = {
            documentoId: dto.documentoId,
        };

        const removidos = await this.documentoPastaRepository.removerVinculoJogadores(
            documentoVinculoJogadoresRemoverDto,
        );

        // O aviso, só se havia vínculo.
        if (removidos > 0) {
            const documentoOrganizacaoAlteradaDto: DocumentoOrganizacaoAlteradaDto = {
                campanhaId: dto.campanhaId,
                organizacao: TipoDocumentoOrganizacaoEnum.JOGADOR,
            };

            this.campanhaGateway.emitirDocumentoOrganizacaoAlterada(documentoOrganizacaoAlteradaDto);
        }
    }

    /** Chamado pela `DocumentoService` ao **excluir** um documento: sai de todas as pastas. */
    async limparVinculosDocumento(dto: DocumentoVinculosLimparDto): Promise<void> {
        // O documento sai das pastas das duas organizações.
        const documentoVinculosInternoRemoverDto: DocumentoVinculosInternoRemoverDto = {
            documentoId: dto.documentoId,
        };

        await this.documentoPastaRepository.removerVinculosDocumento(documentoVinculosInternoRemoverDto);

        // As duas organizações são avisadas.
        const organizacaoDoMestreAlteradaDto: DocumentoOrganizacaoAlteradaDto = {
            campanhaId: dto.campanhaId,
            organizacao: TipoDocumentoOrganizacaoEnum.MESTRE,
        };
        const organizacaoDosJogadoresAlteradaDto: DocumentoOrganizacaoAlteradaDto = {
            campanhaId: dto.campanhaId,
            organizacao: TipoDocumentoOrganizacaoEnum.JOGADOR,
        };

        this.campanhaGateway.emitirDocumentoOrganizacaoAlterada(organizacaoDoMestreAlteradaDto);
        this.campanhaGateway.emitirDocumentoOrganizacaoAlterada(organizacaoDosJogadoresAlteradaDto);
    }

    /** As irmãs renumeradas são uma gravação só. */
    @Transactional()
    private async gravarPosicaoPasta(dto: DocumentoPastaPosicaoGravarDto): Promise<void> {
        // As irmãs como estão.
        const documentoPastaIrmasListarDto: DocumentoPastaIrmasListarDto = {
            campanhaId: dto.campanhaId,
            organizacao: dto.organizacao,
            pastaMaeId: dto.pastaMaeId,
        };

        const irmas = await this.documentoPastaRepository.listarIdsIrmas(documentoPastaIrmasListarDto);

        // Renumera todas com a movida na posição pedida.
        for (const [indice, id] of reposicionar(irmas, dto.id, dto.posicao).entries()) {
            const documentoPastaPosicaoInternoAlterarDto: DocumentoPastaPosicaoInternoAlterarDto = {
                id: id,
                pastaMaeId: dto.pastaMaeId,
                ordem: indice + 1,
            };

            await this.documentoPastaRepository.alterarPosicaoPasta(documentoPastaPosicaoInternoAlterarDto);
        }
    }

    /** Os documentos da pasta renumerados são uma gravação só. Devolve a posição do que entrou. */
    @Transactional()
    private async gravarPosicaoVinculo(dto: DocumentoVinculoPosicaoGravarDto): Promise<number> {
        // Os documentos que a pasta já tem, com o movido na posição pedida.
        const documentoPastaDocumentosListarDto: DocumentoPastaDocumentosListarDto = {
            pastaId: dto.pastaId,
        };

        const documentos = await this.documentoPastaRepository.listarIdsDocumentosPasta(
            documentoPastaDocumentosListarDto,
        );
        const reordenados = reposicionar(documentos, dto.documentoId, dto.posicao);

        // Grava o vínculo de cada um com a ordem nova.
        for (const [indice, id] of reordenados.entries()) {
            const documentoVinculoInternoAlterarDto: DocumentoVinculoInternoAlterarDto = {
                documentoId: id,
                organizacao: dto.organizacao,
                pastaId: dto.pastaId,
                ordem: indice + 1,
            };

            await this.documentoPastaRepository.gravarVinculo(documentoVinculoInternoAlterarDto);
        }

        // A posição em que o documento ficou.
        const ordem = reordenados.indexOf(dto.documentoId) + 1;

        return ordem;
    }

    /** A subárvore e os vínculos dela saem juntos. */
    @Transactional()
    private async removerSubarvore(dto: DocumentoPastaInternoRemoverDto): Promise<void> {
        await this.documentoPastaRepository.removerSubarvore(dto);
    }

    /**
     * O papel do usuário na campanha escolhe a organização: mestre → a sua; jogador → a dos
     * jogadores, editável; espectador → a dos jogadores, só leitura. Quem não é membro → 403.
     */
    private async resolverContexto(
        dto: DocumentoOrganizacaoRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<ContextoOrganizacao> {
        // O vínculo do usuário com a campanha.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const membro = await this.campanhaRepository.recuperarMembro(campanhaMembroInternoRecuperarDto);

        if (!membro) {
            throw new UnauthorizedAccessException();
        }

        // O mestre tem a organização dele.
        if (membro.papel === TipoCampanhaMembroPapelEnum.MESTRE) {
            const contextoDoMestre: ContextoOrganizacao = {
                organizacao: TipoDocumentoOrganizacaoEnum.MESTRE,
                editavel: true,
            };

            return contextoDoMestre;
        }

        // Os demais dividem a dos jogadores, e só o jogador edita.
        const contextoDosJogadores: ContextoOrganizacao = {
            organizacao: TipoDocumentoOrganizacaoEnum.JOGADOR,
            editavel: membro.papel === TipoCampanhaMembroPapelEnum.JOGADOR,
        };

        return contextoDosJogadores;
    }

    /**
     * A pasta, desde que seja da organização do usuário na própria campanha — a de outro cargo (ou
     * de outra campanha) responde 404, como um id inexistente.
     */
    private async recuperarPastaDaOrganizacao(
        dto: DocumentoPastaOrganizacaoRecuperarDto,
    ): Promise<DocumentoPastaInternoRecuperadaDto> {
        // A pasta procurada.
        const documentoPastaRecuperarDto: DocumentoPastaRecuperarDto = {
            id: dto.id,
        };

        const pasta = await this.documentoPastaRepository.recuperarPasta(documentoPastaRecuperarDto);

        // De outro cargo ou de outra campanha é como se não existisse.
        if (!pasta || pasta.campanhaId !== dto.campanhaId || pasta.organizacao !== dto.organizacao) {
            throw new ResourceNotFoundException(NOME_PASTA);
        }

        return pasta;
    }

    /** A pasta de um `:id` de rota, para uma mutação: da organização do usuário e editável. */
    private async recuperarPastaParaEdicao(
        dto: DocumentoPastaRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<PastaEmEdicao> {
        // A pasta existe.
        const pastaEncontrada = await this.documentoPastaRepository.recuperarPasta(dto);

        if (!pastaEncontrada) {
            throw new ResourceNotFoundException(NOME_PASTA);
        }

        // O cargo de quem pede na campanha dela.
        const documentoOrganizacaoRecuperarDto: DocumentoOrganizacaoRecuperarDto = {
            campanhaId: pastaEncontrada.campanhaId,
        };

        const contexto = await this.resolverContexto(documentoOrganizacaoRecuperarDto, usuarioAtivo);

        // Ela é da organização do cargo, e ele pode editar.
        const documentoPastaOrganizacaoRecuperarDto: DocumentoPastaOrganizacaoRecuperarDto = {
            id: dto.id,
            campanhaId: pastaEncontrada.campanhaId,
            organizacao: contexto.organizacao,
        };

        const pasta = await this.recuperarPastaDaOrganizacao(documentoPastaOrganizacaoRecuperarDto);

        exigirEdicao(contexto);

        // A pasta junto com o cargo.
        const emEdicao: PastaEmEdicao = {
            pasta: pasta,
            contexto: contexto,
        };

        return emEdicao;
    }
}
