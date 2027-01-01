import { Injectable } from "@nestjs/common";
import type { CampanhaMembroInternoRecuperarDto } from "@contratados-rpg/shared/dtos/campanha";
import type {
    CenaDocumentoAlteradoDto,
    CenaDocumentoApresentacaoGravarDto,
    CenaDocumentoCenaListarDto,
    CenaDocumentoColunaListarDto,
    CenaDocumentoFocoInternoDefinirDto,
    CenaDocumentoFocoLimparDto,
    CenaDocumentoInternoCriarDto,
    CenaDocumentoLinhaDto,
    CenaDocumentoListarDto,
    CenaDocumentoOrdemGravarDto,
    CenaDocumentoOrdemInternoAlterarDto,
    CenaDocumentoOrdemMaiorRecuperarDto,
    CenaDocumentoPalcoInternoDefinirDto,
    CenaDocumentoPalcoRecuperarDto,
    CenaDocumentoResumoDto,
    CenaDocumentoVinculoAnexarDto,
    CenaDocumentoVinculoApresentarDto,
    CenaDocumentoVinculoExcluirDto,
    CenaDocumentoVinculoFocarDto,
    CenaDocumentoVinculoRecuperarDto,
    CenaDocumentoVinculoRemoverDto,
    CenaDocumentoVinculoReordenarDto,
    CenaEspectadorDocumentoRecuperarDto,
    CenaEspectadorDocumentosListarDto,
    CenaLinhaDto,
    CenaRecuperarDto,
} from "@contratados-rpg/shared/dtos/cena";
import type {
    DocumentoRecuperadoDto,
    DocumentoRecuperarDto,
    DocumentoReveladoInternoRecuperarDto,
    DocumentoRevelarDto,
} from "@contratados-rpg/shared/dtos/documento";
import { CenaStatusEnum, CenaTipoEnum, TipoCampanhaMembroPapelEnum } from "@contratados-rpg/shared/enums";
import {
    BusinessException,
    ResourceNotFoundException,
    UnauthorizedAccessException,
} from "../../../core/exceptions";
import { CampanhaGateway } from "../../../core/gateway/campanha.gateway";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { validarEstrutura } from "../../../core/generics";
import { TransactionService } from "../../../database/transaction.service";
import { Transactional } from "../../../database/transactional.decorator";
import { validarCenaVisivelAoPapel } from "../../campanha/cena-visibilidade";
import { CampanhaRepository } from "../../campanha/repositories/campanha.repository";
import { DocumentoService } from "../../documento/services/documento.service";
import { CenaDocumentoRepository } from "../repositories/cena-documento.repository";
import { CenaRepository } from "../repositories/cena.repository";

const NOME_CENA = "Cena";
const NOME_DOCUMENTO = "Documento";
const NOME_VINCULO = "Documento da cena";

/**
 * A coluna Documentos do painel de Investigação: anexar, remover, reordenar, focar e apresentar.
 * "Apresentar" chama a `DocumentoService`, nunca o repositório dela: a visibilidade do documento não é
 * um segundo estado aqui.
 *
 * Toda mutação é do mestre, e uma cena `ENCERRADA` é somente leitura. "Focar" é navegação do mestre,
 * que a mesa não vê, e por isso não emite; as demais emitem depois de gravar, sem dados: quem recebe
 * refaz o `GET` no próprio recorte.
 */
@Injectable()
export class CenaDocumentoService {
    constructor(
        private readonly cenaDocumentoRepository: CenaDocumentoRepository,
        private readonly cenaRepository: CenaRepository,
        private readonly campanhaRepository: CampanhaRepository,
        private readonly documentoService: DocumentoService,
        private readonly transactionService: TransactionService,
        private readonly campanhaGateway: CampanhaGateway,
    ) {}

    /** O mestre vê tudo; jogador e espectador, só o revelado, e só de uma cena que o papel lê. */
    async listar(dto: CenaDocumentoListarDto, usuarioAtivo: JwtPayload): Promise<CenaDocumentoResumoDto[]> {
        // A cena e o papel de quem pede.
        const cenaRecuperarDto: CenaRecuperarDto = {
            id: dto.cenaId,
        };

        const cena = await this.recuperarCenaObrigatoria(cenaRecuperarDto);
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: cena.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const papel = await this.recuperarPapel(campanhaMembroInternoRecuperarDto);

        validarCenaVisivelAoPapel(papel, cena.status);

        // Cada um no seu recorte.
        const ehMestre = papel === TipoCampanhaMembroPapelEnum.MESTRE;
        const cenaDocumentoCenaListarDto: CenaDocumentoCenaListarDto = {
            cenaId: dto.cenaId,
            apenasRevelados: !ehMestre,
        };

        const linhas = await this.cenaDocumentoRepository.listarPorCena(cenaDocumentoCenaListarDto);
        const documentos: CenaDocumentoResumoDto[] = [];

        for (const linha of linhas) {
            const documento = ehMestre ? this.paraResumo(linha) : this.paraResumoPublico(linha);

            documentos.push(documento);
        }

        return documentos;
    }

    /** Documentos revelados da Investigação ativa; quem chama já autorizou espectador ou prévia. */
    async listarDocumentosParaEspectador(dto: CenaEspectadorDocumentosListarDto): Promise<CenaDocumentoResumoDto[]> {
        await this.validarInvestigacaoAtiva(dto);

        // Só o revelado.
        const cenaDocumentoCenaListarDto: CenaDocumentoCenaListarDto = {
            cenaId: dto.cenaId,
            apenasRevelados: true,
        };

        const linhas = await this.cenaDocumentoRepository.listarPorCena(cenaDocumentoCenaListarDto);
        const documentos: CenaDocumentoResumoDto[] = [];

        for (const linha of linhas) {
            if (linha.revelado) {
                const documento = this.paraResumoPublico(linha);

                documentos.push(documento);
            }
        }

        return documentos;
    }

    /** Exige vínculo ativo e documento ainda revelado, também na prévia do mestre. */
    async recuperarDocumentoParaEspectador(
        dto: CenaEspectadorDocumentoRecuperarDto,
    ): Promise<DocumentoRecuperadoDto> {
        // A Investigação em andamento.
        const cenaEspectadorDocumentosListarDto: CenaEspectadorDocumentosListarDto = {
            campanhaId: dto.campanhaId,
            cenaId: dto.cenaId,
        };

        await this.validarInvestigacaoAtiva(cenaEspectadorDocumentosListarDto);

        // O vínculo revelado.
        const cenaDocumentoVinculoRecuperarDto: CenaDocumentoVinculoRecuperarDto = {
            cenaId: dto.cenaId,
            documentoId: dto.documentoId,
        };

        const vinculo = await this.cenaDocumentoRepository.recuperarPorCenaEDocumento(
            cenaDocumentoVinculoRecuperarDto,
        );

        if (!vinculo || !vinculo.revelado) {
            throw new ResourceNotFoundException(NOME_DOCUMENTO);
        }

        const documentoReveladoInternoRecuperarDto: DocumentoReveladoInternoRecuperarDto = {
            id: dto.documentoId,
            campanhaId: dto.campanhaId,
        };

        const documento = await this.documentoService.recuperarDocumentoRevelado(documentoReveladoInternoRecuperarDto);

        return documento;
    }

    /** Anexa no fim da fila um documento da biblioteca da campanha. Idempotente. */
    async anexar(dto: CenaDocumentoVinculoAnexarDto, usuarioAtivo: JwtPayload): Promise<CenaDocumentoResumoDto[]> {
        // O pedido veio com os campos.
        validarEstrutura<CenaDocumentoVinculoAnexarDto>(dto);

        // A cena que o mestre ainda edita.
        const cenaRecuperarDto: CenaRecuperarDto = {
            id: dto.cenaId,
        };

        const cena = await this.validarMestreENaoEncerrada(cenaRecuperarDto, usuarioAtivo);

        // O documento é da mesma campanha.
        const documentoRecuperarDto: DocumentoRecuperarDto = {
            id: dto.documentoId,
        };

        const documento = await this.documentoService.recuperarDocumento(documentoRecuperarDto, usuarioAtivo);

        if (documento.campanhaId !== cena.campanhaId) {
            throw new BusinessException("O documento não pertence a esta campanha");
        }

        // Só entra se ainda não está.
        const cenaDocumentoVinculoRecuperarDto: CenaDocumentoVinculoRecuperarDto = {
            cenaId: dto.cenaId,
            documentoId: dto.documentoId,
        };

        const existente = await this.cenaDocumentoRepository.recuperarPorCenaEDocumento(
            cenaDocumentoVinculoRecuperarDto,
        );

        if (!existente) {
            const cenaDocumentoOrdemMaiorRecuperarDto: CenaDocumentoOrdemMaiorRecuperarDto = {
                cenaId: dto.cenaId,
            };

            const maiorOrdem = await this.cenaDocumentoRepository.recuperarMaiorOrdem(
                cenaDocumentoOrdemMaiorRecuperarDto,
            );
            const cenaDocumentoInternoCriarDto: CenaDocumentoInternoCriarDto = {
                cenaId: dto.cenaId,
                documentoId: dto.documentoId,
                ordem: maiorOrdem + 1,
            };

            await this.cenaDocumentoRepository.anexar(cenaDocumentoInternoCriarDto);
        }

        const documentos = await this.listarEEmitir(cena);

        return documentos;
    }

    /** Remove o vínculo com a cena; o documento na biblioteca não muda. */
    async remover(dto: CenaDocumentoVinculoRemoverDto, usuarioAtivo: JwtPayload): Promise<CenaDocumentoResumoDto[]> {
        // A cena que o mestre ainda edita.
        const cenaRecuperarDto: CenaRecuperarDto = {
            id: dto.cenaId,
        };

        const cena = await this.validarMestreENaoEncerrada(cenaRecuperarDto, usuarioAtivo);

        // O vínculo tem de existir.
        const cenaDocumentoVinculoRecuperarDto: CenaDocumentoVinculoRecuperarDto = {
            cenaId: dto.cenaId,
            documentoId: dto.documentoId,
        };

        const existente = await this.recuperarVinculoObrigatorio(cenaDocumentoVinculoRecuperarDto);
        const cenaDocumentoVinculoExcluirDto: CenaDocumentoVinculoExcluirDto = {
            id: existente.id,
        };

        await this.cenaDocumentoRepository.remover(cenaDocumentoVinculoExcluirDto);

        const documentos = await this.listarEEmitir(cena);

        return documentos;
    }

    /** `ordem` precisa listar exatamente os documentos da cena. */
    async reordenar(
        dto: CenaDocumentoVinculoReordenarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CenaDocumentoResumoDto[]> {
        // A cena que o mestre ainda edita.
        const cenaRecuperarDto: CenaRecuperarDto = {
            id: dto.cenaId,
        };

        const cena = await this.validarMestreENaoEncerrada(cenaRecuperarDto, usuarioAtivo);

        // Os vínculos de hoje, pelo documento.
        const cenaDocumentoCenaListarDto: CenaDocumentoCenaListarDto = {
            cenaId: dto.cenaId,
            apenasRevelados: false,
        };

        const linhas = await this.cenaDocumentoRepository.listarPorCena(cenaDocumentoCenaListarDto);
        const idPorDocumento = new Map<number, number>();

        for (const linha of linhas) {
            idPorDocumento.set(linha.documentoId, linha.id);
        }

        // A nova ordem cita cada um uma vez.
        const ordem = dto.ordem ?? [];

        if (ordem.length !== idPorDocumento.size || new Set(ordem).size !== ordem.length) {
            throw new BusinessException("A nova ordem precisa listar exatamente os documentos da cena");
        }

        const ids: number[] = [];

        for (const documentoId of ordem) {
            const id = idPorDocumento.get(documentoId);

            if (id === undefined) {
                throw new BusinessException("A nova ordem precisa listar exatamente os documentos da cena");
            }

            ids.push(id);
        }

        const cenaDocumentoOrdemGravarDto: CenaDocumentoOrdemGravarDto = {
            ids: ids,
        };

        await this.gravarOrdem(cenaDocumentoOrdemGravarDto);

        const documentos = await this.listarEEmitir(cena);

        return documentos;
    }

    /** Abre o documento no palco do mestre: não revela, não emite. */
    async focar(dto: CenaDocumentoVinculoFocarDto, usuarioAtivo: JwtPayload): Promise<CenaDocumentoResumoDto[]> {
        // A cena que o mestre ainda edita.
        const cenaRecuperarDto: CenaRecuperarDto = {
            id: dto.cenaId,
        };

        const cena = await this.validarMestreENaoEncerrada(cenaRecuperarDto, usuarioAtivo);

        // O vínculo ganha o foco.
        const cenaDocumentoVinculoRecuperarDto: CenaDocumentoVinculoRecuperarDto = {
            cenaId: dto.cenaId,
            documentoId: dto.documentoId,
        };

        const existente = await this.recuperarVinculoObrigatorio(cenaDocumentoVinculoRecuperarDto);
        const cenaDocumentoFocoInternoDefinirDto: CenaDocumentoFocoInternoDefinirDto = {
            cenaId: cena.id,
            id: existente.id,
        };

        await this.definirFoco(cenaDocumentoFocoInternoDefinirDto);

        const cenaDocumentoColunaListarDto: CenaDocumentoColunaListarDto = {
            cenaId: cena.id,
        };

        const documentos = await this.listarColuna(cenaDocumentoColunaListarDto);

        return documentos;
    }

    /** Revela o documento à mesa e o marca em foco no palco: a ação "Apresentar". */
    async apresentar(
        dto: CenaDocumentoVinculoApresentarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<CenaDocumentoResumoDto[]> {
        // A cena que o mestre ainda edita.
        const cenaRecuperarDto: CenaRecuperarDto = {
            id: dto.cenaId,
        };

        const cena = await this.validarMestreENaoEncerrada(cenaRecuperarDto, usuarioAtivo);

        // O vínculo tem de existir.
        const cenaDocumentoVinculoRecuperarDto: CenaDocumentoVinculoRecuperarDto = {
            cenaId: dto.cenaId,
            documentoId: dto.documentoId,
        };

        const existente = await this.recuperarVinculoObrigatorio(cenaDocumentoVinculoRecuperarDto);

        // A revelação é da biblioteca.
        const documentoRevelarDto: DocumentoRevelarDto = {
            id: dto.documentoId,
        };

        await this.documentoService.revelarDocumento(documentoRevelarDto, usuarioAtivo);

        // Foco e palco juntos.
        const cenaDocumentoApresentacaoGravarDto: CenaDocumentoApresentacaoGravarDto = {
            cenaId: cena.id,
            id: existente.id,
        };

        await this.gravarApresentacao(cenaDocumentoApresentacaoGravarDto);

        const documentos = await this.listarEEmitir(cena);

        return documentos;
    }

    /**
     * Desseleciona o foco do mestre e retira o documento do palco, sem revelar nem remover. Emite só se
     * havia documento no palco; sem palco é navegação pura.
     */
    async limparFoco(dto: CenaDocumentoFocoLimparDto, usuarioAtivo: JwtPayload): Promise<CenaDocumentoResumoDto[]> {
        // A cena que o mestre ainda edita.
        const cenaRecuperarDto: CenaRecuperarDto = {
            id: dto.cenaId,
        };

        const cena = await this.validarMestreENaoEncerrada(cenaRecuperarDto, usuarioAtivo);

        // O que estava no palco, antes de limpar.
        const cenaDocumentoPalcoRecuperarDto: CenaDocumentoPalcoRecuperarDto = {
            cenaId: cena.id,
        };

        const haviaPalco = await this.cenaDocumentoRepository.recuperarPalcoMarcado(cenaDocumentoPalcoRecuperarDto);
        const cenaDocumentoApresentacaoGravarDto: CenaDocumentoApresentacaoGravarDto = {
            cenaId: cena.id,
            id: null,
        };

        await this.gravarApresentacao(cenaDocumentoApresentacaoGravarDto);

        if (haviaPalco) {
            const documentosAvisados = await this.listarEEmitir(cena);

            return documentosAvisados;
        }

        const cenaDocumentoColunaListarDto: CenaDocumentoColunaListarDto = {
            cenaId: cena.id,
        };

        const documentos = await this.listarColuna(cenaDocumentoColunaListarDto);

        return documentos;
    }

    // ── Apoio ──────────────────────────────────────────────────────────────────

    @Transactional()
    private async gravarOrdem(dto: CenaDocumentoOrdemGravarDto): Promise<void> {
        for (const [indice, id] of dto.ids.entries()) {
            const cenaDocumentoOrdemInternoAlterarDto: CenaDocumentoOrdemInternoAlterarDto = {
                id: id,
                ordem: indice + 1,
            };

            await this.cenaDocumentoRepository.alterarOrdem(cenaDocumentoOrdemInternoAlterarDto);
        }
    }

    @Transactional()
    private async definirFoco(dto: CenaDocumentoFocoInternoDefinirDto): Promise<void> {
        await this.cenaDocumentoRepository.definirFoco(dto);
    }

    @Transactional()
    private async gravarApresentacao(dto: CenaDocumentoApresentacaoGravarDto): Promise<void> {
        // O foco.
        const cenaDocumentoFocoInternoDefinirDto: CenaDocumentoFocoInternoDefinirDto = {
            cenaId: dto.cenaId,
            id: dto.id,
        };

        await this.cenaDocumentoRepository.definirFoco(cenaDocumentoFocoInternoDefinirDto);

        // E o palco.
        const cenaDocumentoPalcoInternoDefinirDto: CenaDocumentoPalcoInternoDefinirDto = {
            cenaId: dto.cenaId,
            id: dto.id,
        };

        await this.cenaDocumentoRepository.definirPalco(cenaDocumentoPalcoInternoDefinirDto);
    }

    /** Restringe a leitura à Investigação atual; não amplia o acesso ao histórico. */
    private async validarInvestigacaoAtiva(dto: CenaEspectadorDocumentosListarDto): Promise<void> {
        const cenaRecuperarDto: CenaRecuperarDto = {
            id: dto.cenaId,
        };

        const cena = await this.recuperarCenaObrigatoria(cenaRecuperarDto);
        const ehDaCampanha = cena.campanhaId === dto.campanhaId;
        const emAndamento = cena.status === CenaStatusEnum.ATIVA && cena.tipo === CenaTipoEnum.INVESTIGACAO;

        if (!ehDaCampanha || !emAndamento) {
            throw new ResourceNotFoundException(NOME_CENA);
        }
    }

    private async recuperarCenaObrigatoria(dto: CenaRecuperarDto): Promise<CenaLinhaDto> {
        const cena = await this.cenaRepository.recuperarPorId(dto);

        if (!cena) {
            throw new ResourceNotFoundException(NOME_CENA);
        }

        return cena;
    }

    private async recuperarVinculoObrigatorio(dto: CenaDocumentoVinculoRecuperarDto): Promise<CenaDocumentoLinhaDto> {
        const vinculo = await this.cenaDocumentoRepository.recuperarPorCenaEDocumento(dto);

        if (!vinculo) {
            throw new ResourceNotFoundException(NOME_VINCULO);
        }

        return vinculo;
    }

    private async validarMestreENaoEncerrada(dto: CenaRecuperarDto, usuarioAtivo: JwtPayload): Promise<CenaLinhaDto> {
        const cena = await this.recuperarCenaObrigatoria(dto);
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: cena.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        await this.validarMestre(campanhaMembroInternoRecuperarDto);

        if (cena.status === CenaStatusEnum.ENCERRADA) {
            throw new BusinessException("Uma cena encerrada é somente leitura");
        }

        return cena;
    }

    /** Exige ser membro da campanha; devolve o papel. */
    private async recuperarPapel(dto: CampanhaMembroInternoRecuperarDto): Promise<TipoCampanhaMembroPapelEnum> {
        const membro = await this.campanhaRepository.recuperarMembro(dto);

        if (!membro) {
            throw new UnauthorizedAccessException();
        }

        const papel = membro.papel;

        return papel;
    }

    private async validarMestre(dto: CampanhaMembroInternoRecuperarDto): Promise<void> {
        const papel = await this.recuperarPapel(dto);

        if (papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
            throw new UnauthorizedAccessException();
        }
    }

    private paraResumo(linha: CenaDocumentoLinhaDto): CenaDocumentoResumoDto {
        const cenaDocumentoResumoDto: CenaDocumentoResumoDto = {
            documentoId: linha.documentoId,
            titulo: linha.titulo,
            tipo: linha.tipo,
            revelado: linha.revelado,
            ordem: linha.ordem,
            emFoco: linha.emFoco,
            noPalco: linha.noPalco,
            imagemUrl: linha.imagemUrl,
        };

        return cenaDocumentoResumoDto;
    }

    /** Recorte de jogador e espectador: o foco do mestre nunca vaza; o palco só vale se revelado. */
    private paraResumoPublico(linha: CenaDocumentoLinhaDto): CenaDocumentoResumoDto {
        const cenaDocumentoResumoDto: CenaDocumentoResumoDto = {
            documentoId: linha.documentoId,
            titulo: linha.titulo,
            tipo: linha.tipo,
            revelado: linha.revelado,
            ordem: linha.ordem,
            emFoco: false,
            noPalco: linha.revelado && linha.noPalco,
            imagemUrl: linha.revelado ? linha.imagemUrl : null,
        };

        return cenaDocumentoResumoDto;
    }

    /** A coluna inteira, sem recorte: só depois de ação do mestre. */
    private async listarColuna(dto: CenaDocumentoColunaListarDto): Promise<CenaDocumentoResumoDto[]> {
        const cenaDocumentoCenaListarDto: CenaDocumentoCenaListarDto = {
            cenaId: dto.cenaId,
            apenasRevelados: false,
        };

        const linhas = await this.cenaDocumentoRepository.listarPorCena(cenaDocumentoCenaListarDto);
        const documentos: CenaDocumentoResumoDto[] = [];

        for (const linha of linhas) {
            const documento = this.paraResumo(linha);

            documentos.push(documento);
        }

        return documentos;
    }

    private async listarEEmitir(cena: CenaLinhaDto): Promise<CenaDocumentoResumoDto[]> {
        // A coluna como ficou.
        const cenaDocumentoColunaListarDto: CenaDocumentoColunaListarDto = {
            cenaId: cena.id,
        };

        const documentos = await this.listarColuna(cenaDocumentoColunaListarDto);

        // A mesa só recebe o aviso.
        const cenaDocumentoAlteradoDto: CenaDocumentoAlteradoDto = {
            campanhaId: cena.campanhaId,
            cenaId: cena.id,
        };

        this.campanhaGateway.emitirCenaDocumentoAlterado(cenaDocumentoAlteradoDto);

        return documentos;
    }
}
