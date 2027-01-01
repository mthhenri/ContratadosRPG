import { Injectable } from "@nestjs/common";
import type { CampanhaMembroInternoRecuperarDto } from "@contratados-rpg/shared/dtos/campanha";
import type { DocumentoRecuperarDto, DocumentoRevelarDto } from "@contratados-rpg/shared/dtos/documento";
import type {
    PaginaCadernoRecuperarDto,
    PaginaCadernoSemLugarCriarDto,
} from "@contratados-rpg/shared/dtos/pagina-caderno";
import type {
    QuadroAcaoDto,
    QuadroAncoraOrigemValidarDto,
    QuadroAncoraPontoDto,
    QuadroAncoraTrechoDto,
    QuadroAudienciaInternoDto,
    QuadroCategoriaAlteradaDto,
    QuadroCategoriaAlterarDto,
    QuadroCategoriaCriadaDto,
    QuadroCategoriaCriarDto,
    QuadroCategoriaDto,
    QuadroCategoriaEdicaoRecuperarDto,
    QuadroCategoriaEmitirDto,
    QuadroCategoriaExcluirDto,
    QuadroCategoriaInternoCriarDto,
    QuadroCategoriaInternoRecuperadaDto,
    QuadroCategoriaLugarValidarDto,
    QuadroCategoriaRecuperarDto,
    QuadroContextoDto,
    QuadroContextoResolverDto,
    QuadroCoordenadaValidarDto,
    QuadroCorValidarDto,
    QuadroDocumentoReveladoDto,
    QuadroDocumentoRevelarDto,
    QuadroDto,
    QuadroEscritaExigirDto,
    QuadroFioAlteradoDto,
    QuadroFioAlterarDto,
    QuadroFioCriadoDto,
    QuadroFioCriarDto,
    QuadroFioDto,
    QuadroFioEdicaoRecuperarDto,
    QuadroFioEmitirDto,
    QuadroFioExcluirDto,
    QuadroFioInternoAlterarDto,
    QuadroFioInternoCriarDto,
    QuadroFioInternoRecuperadoDto,
    QuadroFioRecuperarDto,
    QuadroIdValidarDto,
    QuadroInternoListarDto,
    QuadroItemDto,
    QuadroItemInternoListarDto,
    QuadroItemPrivadoAvisarDto,
    QuadroItemValidarDto,
    QuadroJogadoresPreviaRecuperarDto,
    QuadroLimiteValidarDto,
    QuadroLinhaLugarValidarDto,
    QuadroLugarCategoriaAlteradaDto,
    QuadroLugarCategoriaAlterarDto,
    QuadroLugarComContextoDto,
    QuadroLugarCriadoDto,
    QuadroLugarCriarDto,
    QuadroLugarDto,
    QuadroLugarEdicaoRecuperarDto,
    QuadroLugarEmitirDto,
    QuadroLugarFiosEmitirDto,
    QuadroLugarFiosExcluirDto,
    QuadroLugarInternoCriarDto,
    QuadroLugarInternoPorItemRecuperarDto,
    QuadroLugarInternoQuandoAlterarDto,
    QuadroLugarInternoRecuperadoDto,
    QuadroLugarMestreCriadoDto,
    QuadroLugarMestreCriarDto,
    QuadroLugarPosicaoAlteradaDto,
    QuadroLugarPosicaoAlterarDto,
    QuadroLugarQuandoAlteradoDto,
    QuadroLugarQuandoAlterarDto,
    QuadroLugarRecuperarDto,
    QuadroLugarRemoverDto,
    QuadroLugarResponderDto,
    QuadroLugarReveladoGravadoDto,
    QuadroLugarReveladoGravarDto,
    QuadroLugarVisivelRecuperarDto,
    QuadroLugaresRecolherDto,
    QuadroMontarDto,
    QuadroNotaAlteradaDto,
    QuadroNotaAlterarDto,
    QuadroNotaComContextoDto,
    QuadroNotaConteudoValidarDto,
    QuadroNotaCriadaDto,
    QuadroNotaCriarDto,
    QuadroNotaDto,
    QuadroNotaEdicaoRecuperarDto,
    QuadroNotaEmitirDto,
    QuadroNotaExcluirDto,
    QuadroNotaGravarDto,
    QuadroNotaInternoAlterarDto,
    QuadroNotaInternoCriarDto,
    QuadroNotaPrivadoValidarDto,
    QuadroNotaPropagarDto,
    QuadroNotaRecuperarDto,
    QuadroPaginaCriadaDto,
    QuadroPaginaCriarDto,
    QuadroPaginaDto,
    QuadroPaginaEmitirDto,
    QuadroPaginaInternoRecuperarDto,
    QuadroPartesDataDto,
    QuadroPontaRecuperarDto,
    QuadroPontoNovoValidarDto,
    QuadroPontoValidarDto,
    QuadroPosicaoDto,
    QuadroPosicaoMestreDto,
    QuadroPosicaoMestreEscolherDto,
    QuadroPosicaoValidarDto,
    QuadroQuandoGravarDto,
    QuadroRecuperarDto,
    QuadroRecursoContarDto,
    QuadroRecursoValidarDto,
    QuadroRemocaoEmitirDto,
    QuadroRemovidosEmitirDto,
    QuadroRotacaoValidarDto,
    QuadroRotuloValidarDto,
    QuadroTextoValidarDto,
    QuadroTravarDto,
    QuadroZonaAlteradaDto,
    QuadroZonaAlterarDto,
    QuadroZonaCriadaDto,
    QuadroZonaCriarDto,
    QuadroZonaDto,
    QuadroZonaEdicaoRecuperarDto,
    QuadroZonaEmitirDto,
    QuadroZonaExcluirDto,
    QuadroZonaInternoCriarDto,
    QuadroZonaInternoRecuperadaDto,
    QuadroZonaLarguraValidarDto,
    QuadroZonaRecuperarDto,
} from "@contratados-rpg/shared/dtos/quadro";
import {
    QuadroAcaoEnum,
    QuadroAncoraTipoEnum,
    QuadroRecursoContadoEnum,
    TipoCampanhaMembroPapelEnum,
    TipoDocumentoEnum,
    TipoPaginaCadernoEnum,
    TipoQuadroCategoriaCorEnum,
    TipoQuadroEnum,
    TipoQuadroItemEnum,
    TipoQuadroZonaEnum,
} from "@contratados-rpg/shared/enums";
import {
    citacaoPresenteNoMarkdown,
    normalizarTrecho,
    QUADRO_CATEGORIA_NOME_MAXIMO,
    QUADRO_CATEGORIAS_MAXIMO,
    QUADRO_FIO_ROTULO_MAXIMO,
    QUADRO_FIOS_MAXIMO,
    QUADRO_LUGAR_LARGURAS,
    QUADRO_LUGARES_MAXIMO,
    QUADRO_NOTA_CONTEUDO_MAXIMO,
    QUADRO_NOTA_TITULO_MAXIMO,
    QUADRO_POSICAO_LIMITE,
    QUADRO_ROTACAO_MAXIMA,
    QUADRO_ZONA_LARGURA_MAXIMA,
    QUADRO_ZONA_LARGURA_MINIMA,
    QUADRO_ZONA_NOME_MAXIMO,
    QUADRO_ZONAS_MAXIMO,
    quadroHoraEmMinutos,
    quadroPartesDaData,
    validarQuadroAncora,
    validarQuadroQuando,
} from "@contratados-rpg/shared/validators";
import { BusinessException, ResourceNotFoundException, UnauthorizedAccessException } from "../../../core/exceptions";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { validarEstrutura } from "../../../core/generics";
import { TransactionService } from "../../../database/transaction.service";
import { Transactional } from "../../../database/transactional.decorator";
import { CampanhaRepository } from "../../campanha/repositories/campanha.repository";
import { DocumentoService } from "../../documento/services/documento.service";
import { PaginaCadernoService } from "../../pagina-caderno/services/pagina-caderno.service";
import {
    type AreaOcupada,
    escolherAreaLivre,
    escolherCasaDaGrade,
    posicionarZonaDoCaderno,
    QUADRO_ZONA_DO_MESTRE,
} from "../../quadro-propagacao/quadro-pagina-grade";
import {
    podeVerLugar,
    podeVerNota,
    podeVerPagina,
    projetarFio,
    projetarLugar,
    projetarNota,
    projetarPagina,
} from "../../quadro-propagacao/quadro-visibilidade";
import { QuadroRepository } from "../../quadro-propagacao/repositories/quadro.repository";
import { QuadroPropagacaoService } from "../../quadro-propagacao/services/quadro-propagacao.service";

const NOME_ITEM = "Item do quadro";
const NOME_NOTA = "Nota";
const NOME_FIO = "Fio do quadro";
const NOME_ZONA = "Zona";
const NOME_CATEGORIA = "Categoria";
const NOME_JOGADOR = "Jogador";
const NOME_DOCUMENTO = "Documento";
const NOME_PAGINA = "Página do caderno";

const CAMPO_TITULO_NOTA = "título da nota";
const CAMPO_NOME_ZONA = "nome da zona";
const CAMPO_NOME_CATEGORIA = "nome da categoria";

/** O máximo de cada recurso por quadro e o nome dele na mensagem. */
const LIMITES: Readonly<Record<QuadroRecursoContadoEnum, [number, string]>> = {
    [QuadroRecursoContadoEnum.LUGAR]: [QUADRO_LUGARES_MAXIMO, "itens"],
    [QuadroRecursoContadoEnum.FIO]: [QUADRO_FIOS_MAXIMO, "fios"],
    [QuadroRecursoContadoEnum.ZONA]: [QUADRO_ZONAS_MAXIMO, "zonas"],
    [QuadroRecursoContadoEnum.CATEGORIA]: [QUADRO_CATEGORIAS_MAXIMO, "categorias"],
};

/** Altura estimada do que ocupa espaço no quadro: o servidor não mede o papel desenhado. */
const ALTURA_PAGINA = 900;
const ALTURA_PAPEL = 340;
const ALTURA_LINHA_DO_TEMPO = 900;
const LARGURA_LINHA_DO_TEMPO = 600;
const ALTURA_ETIQUETA = 60;
const LARGURA_ETIQUETA = 250;

/** Quem fez, para o evento de gravação (linha "No quadro"). */
function montarAcao(usuarioAtivo: JwtPayload, tipo: QuadroAcaoEnum): QuadroAcaoDto {
    const acao: QuadroAcaoDto = {
        usuarioId: usuarioAtivo.sub,
        tipo: tipo,
    };

    return acao;
}

/** A data do "Quando" nas colunas do lugar. */
function separarData(data: string | null): QuadroPartesDataDto {
    const partes = data === null ? null : quadroPartesDaData(data);
    const quadroPartesDataDto: QuadroPartesDataDto = {
        quandoAno: partes?.ano ?? null,
        quandoMes: partes?.mes ?? null,
        quandoDia: partes?.dia ?? null,
    };

    return quadroPartesDataDto;
}

/** O que cada lugar e cada zona cobrem no quadro. */
function montarAreasOcupadas(
    lugares: readonly QuadroLugarInternoRecuperadoDto[],
    zonas: readonly QuadroZonaInternoRecuperadaDto[],
): AreaOcupada[] {
    const areas: AreaOcupada[] = [];

    for (const lugar of lugares) {
        // A folha da página não tem teto; os demais papéis, sim.
        const area: AreaOcupada = {
            posicaoX: lugar.posicaoX,
            posicaoY: lugar.posicaoY,
            largura: lugar.largura,
            altura: lugar.tipoItem === TipoQuadroItemEnum.PAGINA ? ALTURA_PAGINA : ALTURA_PAPEL,
        };

        areas.push(area);
    }

    for (const zona of zonas) {
        const ehLinha = zona.tipo === TipoQuadroZonaEnum.LINHA_DO_TEMPO;
        const larguraPadrao = ehLinha ? LARGURA_LINHA_DO_TEMPO : LARGURA_ETIQUETA;
        const area: AreaOcupada = {
            posicaoX: zona.posicaoX,
            posicaoY: zona.posicaoY,
            largura: zona.largura ?? larguraPadrao,
            altura: ehLinha ? ALTURA_LINHA_DO_TEMPO : ALTURA_ETIQUETA,
        };

        areas.push(area);
    }

    return areas;
}

function ehZonaDoMestre(zona: QuadroZonaInternoRecuperadaDto): boolean {
    const ehDoMestre = zona.tipo === TipoQuadroZonaEnum.REGIAO && zona.nome === QUADRO_ZONA_DO_MESTRE;

    return ehDoMestre;
}

/**
 * Regras do quadro de investigação — o único árbitro de quem vê e quem altera.
 *
 * Há **dois quadros por campanha**. O papel do usuário escolhe em qual ele cria: o mestre no dele, o
 * jogador no dos jogadores; o espectador não escreve. O mestre **lê** o quadro dos jogadores. O que
 * não se pode ver responde 404, como um id inexistente (o quadro do mestre para os outros; o item
 * "Só eu vejo" de outro jogador; o documento ocultado no quadro dos jogadores); o que se vê e não se
 * pode alterar responde 403.
 *
 * Edição simultânea: vence a última gravação. Emissão sempre depois de persistir (§9), fora de
 * transação, pela `QuadroPropagacaoService`.
 */
@Injectable()
export class QuadroService {
    constructor(
        private readonly quadroRepository: QuadroRepository,
        private readonly quadroPropagacaoService: QuadroPropagacaoService,
        private readonly campanhaRepository: CampanhaRepository,
        private readonly transactionService: TransactionService,
        private readonly documentoService: DocumentoService,
        private readonly paginaCadernoService: PaginaCadernoService,
    ) {}

    // ── Leitura ────────────────────────────────────────────────────────────────

    /** O quadro do cargo de quem pede. */
    async recuperarQuadro(dto: QuadroRecuperarDto, usuarioAtivo: JwtPayload): Promise<QuadroDto> {
        const quadroContextoResolverDto: QuadroContextoResolverDto = {
            campanhaId: dto.campanhaId,
        };

        const contexto = await this.resolverContexto(quadroContextoResolverDto, usuarioAtivo);
        const quadroMontarDto: QuadroMontarDto = {
            contexto: contexto,
            quadro: contexto.quadroProprio,
        };

        const quadro = await this.montarQuadro(quadroMontarDto);

        return quadro;
    }

    /** O quadro dos jogadores — o caminho do mestre até ele, em só leitura. */
    async recuperarQuadroJogadores(dto: QuadroRecuperarDto, usuarioAtivo: JwtPayload): Promise<QuadroDto> {
        const quadroContextoResolverDto: QuadroContextoResolverDto = {
            campanhaId: dto.campanhaId,
        };

        const contexto = await this.resolverContexto(quadroContextoResolverDto, usuarioAtivo);
        const quadroMontarDto: QuadroMontarDto = {
            contexto: contexto,
            quadro: TipoQuadroEnum.JOGADOR,
        };

        const quadro = await this.montarQuadro(quadroMontarDto);

        return quadro;
    }

    /**
     * Prévia do mestre: o quadro dos jogadores exatamente como o jogador-alvo o vê, com os itens "Só
     * eu vejo" dele. Só o mestre pede (403 senão); o alvo precisa ser jogador ativo da campanha (404
     * senão). Sempre só leitura, e sem a informação do quadro do mestre.
     */
    async recuperarQuadroJogadoresPrevia(
        dto: QuadroJogadoresPreviaRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<QuadroDto> {
        // Só o mestre pede.
        const quadroContextoResolverDto: QuadroContextoResolverDto = {
            campanhaId: dto.campanhaId,
        };

        const contextoMestre = await this.resolverContexto(quadroContextoResolverDto, usuarioAtivo);

        if (contextoMestre.papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
            throw new UnauthorizedAccessException();
        }

        // O alvo é um jogador da campanha.
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: dto.usuarioAlvoId,
        };

        const alvo = await this.campanhaRepository.recuperarMembro(campanhaMembroInternoRecuperarDto);

        if (!alvo || alvo.papel !== TipoCampanhaMembroPapelEnum.JOGADOR) {
            throw new ResourceNotFoundException(NOME_JOGADOR);
        }

        // O quadro como o alvo o vê.
        const contextoAlvo: QuadroContextoDto = {
            campanhaId: dto.campanhaId,
            usuarioId: dto.usuarioAlvoId,
            papel: TipoCampanhaMembroPapelEnum.JOGADOR,
            quadroProprio: TipoQuadroEnum.JOGADOR,
            escreve: false,
        };

        const quadroMontarDto: QuadroMontarDto = {
            contexto: contextoAlvo,
            quadro: TipoQuadroEnum.JOGADOR,
        };

        const quadro = await this.montarQuadro(quadroMontarDto);

        return quadro;
    }

    // ── Notas ──────────────────────────────────────────────────────────────────

    /** A nota nasce presa no quadro de quem a cria. */
    async criarNota(dto: QuadroNotaCriarDto, usuarioAtivo: JwtPayload): Promise<QuadroNotaCriadaDto> {
        // Quem escreve, e em que quadro.
        const quadroContextoResolverDto: QuadroContextoResolverDto = {
            campanhaId: dto.campanhaId,
        };

        const contexto = await this.resolverContexto(quadroContextoResolverDto, usuarioAtivo);

        this.exigirEscrita(contexto);

        // O que veio.
        const quadroTextoValidarDto: QuadroTextoValidarDto = {
            texto: dto.titulo,
            maximo: QUADRO_NOTA_TITULO_MAXIMO,
            campo: CAMPO_TITULO_NOTA,
        };

        const titulo = this.validarTexto(quadroTextoValidarDto);
        const quadroNotaConteudoValidarDto: QuadroNotaConteudoValidarDto = {
            conteudoMarkdown: dto.conteudoMarkdown,
        };

        const conteudoMarkdown = this.validarConteudo(quadroNotaConteudoValidarDto);
        const quadroNotaPrivadoValidarDto: QuadroNotaPrivadoValidarDto = {
            privado: dto.privado,
            quadro: contexto.quadroProprio,
        };

        const privado = this.validarPrivado(quadroNotaPrivadoValidarDto);
        const quadroPosicaoValidarDto: QuadroPosicaoValidarDto = {
            posicaoX: dto.posicaoX,
            posicaoY: dto.posicaoY,
        };

        const posicao = this.validarPosicao(quadroPosicaoValidarDto);
        const quadroRotacaoValidarDto: QuadroRotacaoValidarDto = {
            rotacao: dto.rotacao,
        };

        const rotacao = this.validarRotacao(quadroRotacaoValidarDto);
        const quadroCategoriaLugarValidarDto: QuadroCategoriaLugarValidarDto = {
            categoriaId: dto.categoriaId,
            campanhaId: contexto.campanhaId,
            quadro: contexto.quadroProprio,
        };

        const categoriaId = await this.validarCategoriaDoQuadro(quadroCategoriaLugarValidarDto);
        const quadroLimiteValidarDto: QuadroLimiteValidarDto = {
            recurso: QuadroRecursoContadoEnum.LUGAR,
            campanhaId: contexto.campanhaId,
            quadro: contexto.quadroProprio,
        };

        await this.validarLimite(quadroLimiteValidarDto);

        // A nota e o lugar dela.
        const quadroNotaInternoCriarDto: QuadroNotaInternoCriarDto = {
            campanhaId: contexto.campanhaId,
            quadroOrigem: contexto.quadroProprio,
            usuarioAutorId: contexto.usuarioId,
            titulo: titulo,
            conteudoMarkdown: conteudoMarkdown,
            privado: privado,
        };

        const quadroNotaGravarDto: QuadroNotaGravarDto = {
            nota: quadroNotaInternoCriarDto,
            posicao: posicao,
            rotacao: rotacao,
            categoriaId: categoriaId,
        };

        const lugarId = await this.gravarNota(quadroNotaGravarDto);

        // Quem pode ver fica sabendo.
        const quadroLugarRecuperarDto: QuadroLugarRecuperarDto = {
            id: lugarId as number,
        };

        const lugar = await this.recuperarLugarPersistido(quadroLugarRecuperarDto);
        const acao = montarAcao(usuarioAtivo, QuadroAcaoEnum.CRIOU);
        const quadroLugarEmitirDto: QuadroLugarEmitirDto = {
            lugar: lugar,
            acao: acao,
        };

        this.quadroPropagacaoService.emitirLugar(quadroLugarEmitirDto);

        const quadroLugarResponderDto: QuadroLugarResponderDto = {
            contexto: contexto,
            lugar: lugar,
        };

        const resposta = this.responderLugar(quadroLugarResponderDto);
        const quadroNotaCriadaDto: QuadroNotaCriadaDto = {
            lugar: resposta,
        };

        return quadroNotaCriadaDto;
    }

    /**
     * Altera o conteúdo. Nota do mestre: só o mestre. Nota de jogador: o autor, ou qualquer jogador
     * quando compartilhada; marcar e desmarcar "Só eu vejo" é só do autor.
     */
    async alterarNota(dto: QuadroNotaAlterarDto, usuarioAtivo: JwtPayload): Promise<QuadroNotaAlteradaDto> {
        // A nota que quem pede pode alterar.
        const quadroNotaEdicaoRecuperarDto: QuadroNotaEdicaoRecuperarDto = {
            id: dto.id,
        };

        const encontrada = await this.recuperarNotaParaEdicao(quadroNotaEdicaoRecuperarDto, usuarioAtivo);
        const nota = encontrada.nota;
        const contexto = encontrada.contexto;

        // O que veio.
        const quadroTextoValidarDto: QuadroTextoValidarDto = {
            texto: dto.titulo,
            maximo: QUADRO_NOTA_TITULO_MAXIMO,
            campo: CAMPO_TITULO_NOTA,
        };

        const titulo = this.validarTexto(quadroTextoValidarDto);
        const quadroNotaConteudoValidarDto: QuadroNotaConteudoValidarDto = {
            conteudoMarkdown: dto.conteudoMarkdown,
        };

        const conteudoMarkdown = this.validarConteudo(quadroNotaConteudoValidarDto);
        const quadroNotaPrivadoValidarDto: QuadroNotaPrivadoValidarDto = {
            privado: dto.privado,
            quadro: nota.quadroOrigem,
        };

        const privado = this.validarPrivado(quadroNotaPrivadoValidarDto);

        if (privado !== nota.privado && nota.usuarioAutorId !== contexto.usuarioId) {
            throw new UnauthorizedAccessException('Só o autor muda o "Só eu vejo" da nota');
        }

        // A gravação, e a nota como ficou.
        const quadroNotaInternoAlterarDto: QuadroNotaInternoAlterarDto = {
            id: nota.id,
            titulo: titulo,
            conteudoMarkdown: conteudoMarkdown,
            privado: privado,
            usuarioEditorId: contexto.usuarioId,
        };

        const gravou = await this.quadroRepository.alterarNota(quadroNotaInternoAlterarDto);
        const quadroNotaRecuperarDto: QuadroNotaRecuperarDto = {
            id: nota.id,
        };

        const notaAlterada = gravou ? await this.quadroRepository.recuperarNota(quadroNotaRecuperarDto) : null;

        if (!notaAlterada) {
            throw new ResourceNotFoundException(NOME_NOTA);
        }

        // Os quadros ficam sabendo.
        const acao = montarAcao(usuarioAtivo, QuadroAcaoEnum.ALTEROU);
        const quadroNotaPropagarDto: QuadroNotaPropagarDto = {
            anterior: nota,
            atual: notaAlterada,
            acao: acao,
        };

        await this.propagarNota(quadroNotaPropagarDto);

        // O autor pode ter marcado "Só eu vejo" entre a gravação e esta releitura.
        if (!podeVerNota(contexto, notaAlterada)) {
            throw new ResourceNotFoundException(NOME_NOTA);
        }

        const projetada = projetarNota(notaAlterada);
        const quadroNotaAlteradaDto: QuadroNotaAlteradaDto = {
            nota: projetada,
        };

        return quadroNotaAlteradaDto;
    }

    /** Exclui a nota, com os lugares e os fios dela nos dois quadros. */
    async excluirNota(dto: QuadroNotaExcluirDto, usuarioAtivo: JwtPayload): Promise<void> {
        // A nota que quem pede pode alterar.
        const quadroNotaEdicaoRecuperarDto: QuadroNotaEdicaoRecuperarDto = {
            id: dto.id,
        };

        const encontrada = await this.recuperarNotaParaEdicao(quadroNotaEdicaoRecuperarDto, usuarioAtivo);
        const nota = encontrada.nota;

        // Os lugares são lidos antes de excluir; os quadros, avisados depois.
        const quadroItemInternoListarDto: QuadroItemInternoListarDto = {
            tipoItem: TipoQuadroItemEnum.NOTA,
            itemId: nota.id,
        };

        const removerDosQuadros = await this.quadroPropagacaoService.prepararRemocaoItem(quadroItemInternoListarDto);
        const quadroNotaExcluirDto: QuadroNotaExcluirDto = {
            id: nota.id,
        };

        await this.quadroRepository.excluirNota(quadroNotaExcluirDto);

        const acao = montarAcao(usuarioAtivo, QuadroAcaoEnum.TIROU);

        await removerDosQuadros(acao);

        // A nota solta também sai de onde nasceu.
        let audiencia: QuadroAudienciaInternoDto | undefined;

        if (nota.privado) {
            audiencia = {
                alvo: "PRIVADO",
                usuarioAutorId: nota.usuarioAutorId,
            };
        }

        const quadroRemocaoEmitirDto: QuadroRemocaoEmitirDto = {
            campanhaId: nota.campanhaId,
            quadro: nota.quadroOrigem,
            notaIds: [nota.id],
            audiencia: audiencia,
        };

        this.quadroPropagacaoService.emitirRemocao(quadroRemocaoEmitirDto);
    }

    // ── Páginas ────────────────────────────────────────────────────────────────

    /**
     * "+ Página": no quadro dos jogadores nasce do esquadrão; no do mestre, privada dele. A página é
     * da `PaginaCadernoService`; aqui ela só ganha o lugar, no ponto pedido.
     */
    async criarPagina(dto: QuadroPaginaCriarDto, usuarioAtivo: JwtPayload): Promise<QuadroPaginaCriadaDto> {
        // Quem escreve, em que quadro e onde.
        const quadroContextoResolverDto: QuadroContextoResolverDto = {
            campanhaId: dto.campanhaId,
        };

        const contexto = await this.resolverContexto(quadroContextoResolverDto, usuarioAtivo);

        this.exigirEscrita(contexto);

        const quadroPosicaoValidarDto: QuadroPosicaoValidarDto = {
            posicaoX: dto.posicaoX,
            posicaoY: dto.posicaoY,
        };

        const posicao = this.validarPosicao(quadroPosicaoValidarDto);
        const quadroCategoriaLugarValidarDto: QuadroCategoriaLugarValidarDto = {
            categoriaId: dto.categoriaId,
            campanhaId: contexto.campanhaId,
            quadro: contexto.quadroProprio,
        };

        const categoriaId = await this.validarCategoriaDoQuadro(quadroCategoriaLugarValidarDto);
        const quadroLimiteValidarDto: QuadroLimiteValidarDto = {
            recurso: QuadroRecursoContadoEnum.LUGAR,
            campanhaId: contexto.campanhaId,
            quadro: contexto.quadroProprio,
        };

        await this.validarLimite(quadroLimiteValidarDto);

        // A página nasce no Caderno.
        const paginaCadernoSemLugarCriarDto: PaginaCadernoSemLugarCriarDto = {
            campanhaId: contexto.campanhaId,
            titulo: dto.titulo,
            compartilhada: contexto.quadroProprio === TipoQuadroEnum.JOGADOR,
        };

        const pagina = await this.paginaCadernoService.criarPaginaSemLugar(
            paginaCadernoSemLugarCriarDto,
            usuarioAtivo,
        );

        // E ganha o lugar.
        const quadroLugarInternoCriarDto: QuadroLugarInternoCriarDto = {
            campanhaId: contexto.campanhaId,
            quadro: contexto.quadroProprio,
            tipoItem: TipoQuadroItemEnum.PAGINA,
            itemId: pagina.id,
            posicaoX: posicao.posicaoX,
            posicaoY: posicao.posicaoY,
            largura: QUADRO_LUGAR_LARGURAS.PAGINA,
            rotacao: 0,
            categoriaId: categoriaId,
            usuarioAutorId: contexto.usuarioId,
        };

        const lugarId = await this.quadroRepository.criarLugar(quadroLugarInternoCriarDto);
        const quadroLugarRecuperarDto: QuadroLugarRecuperarDto = {
            id: lugarId as number,
        };

        const lugar = await this.recuperarLugarPersistido(quadroLugarRecuperarDto);
        const acao = montarAcao(usuarioAtivo, QuadroAcaoEnum.CRIOU);
        const quadroLugarEmitirDto: QuadroLugarEmitirDto = {
            lugar: lugar,
            acao: acao,
        };

        this.quadroPropagacaoService.emitirLugar(quadroLugarEmitirDto);

        const quadroLugarResponderDto: QuadroLugarResponderDto = {
            contexto: contexto,
            lugar: lugar,
        };

        const resposta = this.responderLugar(quadroLugarResponderDto);
        const quadroPaginaCriadaDto: QuadroPaginaCriadaDto = {
            lugar: resposta,
        };

        return quadroPaginaCriadaDto;
    }

    // ── Lugares ────────────────────────────────────────────────────────────────

    /** "Prender no quadro" um item que já existe. Se já está preso, devolve o lugar. */
    async criarLugar(dto: QuadroLugarCriarDto, usuarioAtivo: JwtPayload): Promise<QuadroLugarCriadoDto> {
        // Quem escreve, e se o item pode ir para o quadro dele.
        const quadroContextoResolverDto: QuadroContextoResolverDto = {
            campanhaId: dto.campanhaId,
        };

        const contexto = await this.resolverContexto(quadroContextoResolverDto, usuarioAtivo);

        this.exigirEscrita(contexto);

        const quadroItemValidarDto: QuadroItemValidarDto = {
            tipoItem: dto.tipoItem,
            itemId: dto.itemId,
            contexto: contexto,
        };

        const largura = await this.validarItem(quadroItemValidarDto, usuarioAtivo);

        // Se já está preso, é esse o lugar.
        const quadroLugarInternoPorItemRecuperarDto: QuadroLugarInternoPorItemRecuperarDto = {
            campanhaId: contexto.campanhaId,
            quadro: contexto.quadroProprio,
            tipoItem: dto.tipoItem,
            itemId: dto.itemId,
        };

        const lugarExistente = await this.quadroRepository.recuperarLugarPorItem(
            quadroLugarInternoPorItemRecuperarDto,
        );

        if (lugarExistente) {
            const quadroLugarResponderDto: QuadroLugarResponderDto = {
                contexto: contexto,
                lugar: lugarExistente,
            };

            const existente = this.responderLugar(quadroLugarResponderDto);
            const quadroLugarCriadoDto: QuadroLugarCriadoDto = {
                lugar: existente,
            };

            return quadroLugarCriadoDto;
        }

        // Onde e como o papel cai.
        const quadroPosicaoValidarDto: QuadroPosicaoValidarDto = {
            posicaoX: dto.posicaoX,
            posicaoY: dto.posicaoY,
        };

        const posicao = this.validarPosicao(quadroPosicaoValidarDto);
        const quadroRotacaoValidarDto: QuadroRotacaoValidarDto = {
            rotacao: dto.rotacao,
        };

        // A folha da página não gira.
        const rotacao =
            dto.tipoItem === TipoQuadroItemEnum.PAGINA ? 0 : this.validarRotacao(quadroRotacaoValidarDto);
        const quadroCategoriaLugarValidarDto: QuadroCategoriaLugarValidarDto = {
            categoriaId: dto.categoriaId,
            campanhaId: contexto.campanhaId,
            quadro: contexto.quadroProprio,
        };

        const categoriaId = await this.validarCategoriaDoQuadro(quadroCategoriaLugarValidarDto);
        const quadroLimiteValidarDto: QuadroLimiteValidarDto = {
            recurso: QuadroRecursoContadoEnum.LUGAR,
            campanhaId: contexto.campanhaId,
            quadro: contexto.quadroProprio,
        };

        await this.validarLimite(quadroLimiteValidarDto);

        // A gravação.
        const quadroLugarInternoCriarDto: QuadroLugarInternoCriarDto = {
            campanhaId: contexto.campanhaId,
            quadro: contexto.quadroProprio,
            tipoItem: dto.tipoItem,
            itemId: dto.itemId,
            posicaoX: posicao.posicaoX,
            posicaoY: posicao.posicaoY,
            largura: largura,
            rotacao: rotacao,
            categoriaId: categoriaId,
            usuarioAutorId: contexto.usuarioId,
        };

        const lugarId = await this.quadroRepository.criarLugar(quadroLugarInternoCriarDto);

        if (lugarId === null) {
            // Outro pedido prendeu o mesmo item entre a consulta e a gravação.
            const lugarConcorrente = await this.quadroRepository.recuperarLugarPorItem(
                quadroLugarInternoPorItemRecuperarDto,
            );
            const quadroLugarResponderDto: QuadroLugarResponderDto = {
                contexto: contexto,
                lugar: lugarConcorrente as QuadroLugarInternoRecuperadoDto,
            };

            const concorrente = this.responderLugar(quadroLugarResponderDto);
            const quadroLugarCriadoDto: QuadroLugarCriadoDto = {
                lugar: concorrente,
            };

            return quadroLugarCriadoDto;
        }

        const quadroLugarRecuperarDto: QuadroLugarRecuperarDto = {
            id: lugarId,
        };

        const lugar = await this.recuperarLugarPersistido(quadroLugarRecuperarDto);
        const acao = montarAcao(usuarioAtivo, QuadroAcaoEnum.PRENDEU);
        const quadroLugarEmitirDto: QuadroLugarEmitirDto = {
            lugar: lugar,
            acao: acao,
        };

        this.quadroPropagacaoService.emitirLugar(quadroLugarEmitirDto);

        const quadroLugarResponderDto: QuadroLugarResponderDto = {
            contexto: contexto,
            lugar: lugar,
        };

        const resposta = this.responderLugar(quadroLugarResponderDto);
        const quadroLugarCriadoDto: QuadroLugarCriadoDto = {
            lugar: resposta,
        };

        return quadroLugarCriadoDto;
    }

    /** "Levar para o meu quadro": o mestre prende no dele o mesmo item dos jogadores. */
    async criarLugarMestre(
        dto: QuadroLugarMestreCriarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<QuadroLugarMestreCriadoDto> {
        // O lugar de origem, que só o mestre leva, e só do quadro dos jogadores.
        const quadroLugarVisivelRecuperarDto: QuadroLugarVisivelRecuperarDto = {
            id: dto.id,
        };

        const encontrado = await this.recuperarLugarVisivel(quadroLugarVisivelRecuperarDto, usuarioAtivo);
        const origem = encontrado.lugar;
        const contexto = encontrado.contexto;

        if (contexto.papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
            throw new UnauthorizedAccessException();
        }

        if (origem.quadro !== TipoQuadroEnum.JOGADOR) {
            throw new BusinessException("Esse item já está no seu quadro");
        }

        // Se o mestre já o tem, é esse o lugar.
        const quadroLugarInternoPorItemRecuperarDto: QuadroLugarInternoPorItemRecuperarDto = {
            campanhaId: origem.campanhaId,
            quadro: TipoQuadroEnum.MESTRE,
            tipoItem: origem.tipoItem,
            itemId: origem.itemId,
        };

        const lugarExistente = await this.quadroRepository.recuperarLugarPorItem(
            quadroLugarInternoPorItemRecuperarDto,
        );

        if (lugarExistente) {
            const existente = projetarLugar(lugarExistente);
            const quadroLugarMestreCriadoDto: QuadroLugarMestreCriadoDto = {
                lugar: existente,
            };

            return quadroLugarMestreCriadoDto;
        }

        const quadroPosicaoValidarDto: QuadroPosicaoValidarDto = {
            posicaoX: dto.posicaoX,
            posicaoY: dto.posicaoY,
        };

        const posicao = this.validarPosicao(quadroPosicaoValidarDto);
        const quadroLimiteValidarDto: QuadroLimiteValidarDto = {
            recurso: QuadroRecursoContadoEnum.LUGAR,
            campanhaId: origem.campanhaId,
            quadro: TipoQuadroEnum.MESTRE,
        };

        await this.validarLimite(quadroLimiteValidarDto);

        // A gravação.
        const quadroLugarInternoCriarDto: QuadroLugarInternoCriarDto = {
            campanhaId: origem.campanhaId,
            quadro: TipoQuadroEnum.MESTRE,
            tipoItem: origem.tipoItem,
            itemId: origem.itemId,
            posicaoX: posicao.posicaoX,
            posicaoY: posicao.posicaoY,
            largura: origem.largura,
            rotacao: origem.rotacao,
            categoriaId: null,
            usuarioAutorId: contexto.usuarioId,
        };

        const lugarId = await this.quadroRepository.criarLugar(quadroLugarInternoCriarDto);

        if (lugarId === null) {
            const lugarConcorrente = await this.quadroRepository.recuperarLugarPorItem(
                quadroLugarInternoPorItemRecuperarDto,
            );
            const concorrente = projetarLugar(lugarConcorrente as QuadroLugarInternoRecuperadoDto);
            const quadroLugarMestreCriadoDto: QuadroLugarMestreCriadoDto = {
                lugar: concorrente,
            };

            return quadroLugarMestreCriadoDto;
        }

        const quadroLugarRecuperarDto: QuadroLugarRecuperarDto = {
            id: lugarId,
        };

        const lugar = await this.recuperarLugarPersistido(quadroLugarRecuperarDto);
        const acao = montarAcao(usuarioAtivo, QuadroAcaoEnum.PRENDEU);
        const quadroLugarEmitirDto: QuadroLugarEmitirDto = {
            lugar: lugar,
            acao: acao,
        };

        this.quadroPropagacaoService.emitirLugar(quadroLugarEmitirDto);

        const resposta = projetarLugar(lugar);
        const quadroLugarMestreCriadoDto: QuadroLugarMestreCriadoDto = {
            lugar: resposta,
        };

        return quadroLugarMestreCriadoDto;
    }

    /**
     * "Revelar no quadro" (`quadro-08`): revela o documento, se preciso, e o prende no quadro dos
     * jogadores. É a **única** escrita do mestre nesse quadro. O lugar é dos jogadores: eles movem e
     * tiram. Se o documento já está lá, fica onde está.
     */
    async revelarDocumentoNoQuadro(
        dto: QuadroDocumentoRevelarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<QuadroDocumentoReveladoDto> {
        // O documento, que só o mestre revela.
        const quadroIdValidarDto: QuadroIdValidarDto = {
            id: dto.documentoId,
        };

        this.validarId(quadroIdValidarDto);

        const documentoRecuperarDto: DocumentoRecuperarDto = {
            id: dto.documentoId,
        };

        const documento = await this.documentoService.recuperarDocumento(documentoRecuperarDto, usuarioAtivo);
        const quadroContextoResolverDto: QuadroContextoResolverDto = {
            campanhaId: documento.campanhaId,
        };

        const contexto = await this.resolverContexto(quadroContextoResolverDto, usuarioAtivo);

        if (contexto.papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
            throw new UnauthorizedAccessException();
        }

        // Limite conferido antes de revelar: quadro cheio não pode deixar o documento revelado.
        const quadroLugarInternoPorItemRecuperarDto: QuadroLugarInternoPorItemRecuperarDto = {
            campanhaId: documento.campanhaId,
            quadro: TipoQuadroEnum.JOGADOR,
            tipoItem: TipoQuadroItemEnum.DOCUMENTO,
            itemId: documento.id,
        };

        if (!(await this.quadroRepository.recuperarLugarPorItem(quadroLugarInternoPorItemRecuperarDto))) {
            const quadroLimiteValidarDto: QuadroLimiteValidarDto = {
                recurso: QuadroRecursoContadoEnum.LUGAR,
                campanhaId: documento.campanhaId,
                quadro: TipoQuadroEnum.JOGADOR,
            };

            await this.validarLimite(quadroLimiteValidarDto);
        }

        const documentoRevelarDto: DocumentoRevelarDto = {
            id: documento.id,
        };

        await this.documentoService.revelarDocumento(documentoRevelarDto, usuarioAtivo);

        // O lugar nos jogadores.
        const quadroLugarReveladoGravarDto: QuadroLugarReveladoGravarDto = {
            campanhaId: documento.campanhaId,
            documentoId: documento.id,
            tipoDocumento: documento.tipo,
            usuarioId: contexto.usuarioId,
        };

        const gravado = await this.gravarLugarRevelado(quadroLugarReveladoGravarDto);

        if (gravado.zonaId !== null) {
            const quadroZonaRecuperarDto: QuadroZonaRecuperarDto = {
                id: gravado.zonaId,
            };

            const zona = await this.recuperarZonaPersistida(quadroZonaRecuperarDto);
            const quadroZonaEmitirDto: QuadroZonaEmitirDto = {
                zona: zona,
            };

            this.quadroPropagacaoService.emitirZona(quadroZonaEmitirDto);
        }

        const quadroLugarRecuperarDto: QuadroLugarRecuperarDto = {
            id: (gravado.existenteId ?? gravado.lugarId) as number,
        };

        const lugar = await this.recuperarLugarPersistido(quadroLugarRecuperarDto);

        // O que o mestre já tinha prendido e voltou à vista também é uma chegada. O que um jogador
        // prendeu só reaparece, pela própria revelação, sem virar ato do mestre.
        if (gravado.lugarId !== null || (!documento.revelado && lugar.presoPeloMestre)) {
            const acao = montarAcao(usuarioAtivo, QuadroAcaoEnum.PRENDEU);
            const quadroLugarEmitirDto: QuadroLugarEmitirDto = {
                lugar: lugar,
                acao: acao,
            };

            this.quadroPropagacaoService.emitirLugar(quadroLugarEmitirDto);
        }

        const resposta = projetarLugar(lugar);
        const quadroDocumentoReveladoDto: QuadroDocumentoReveladoDto = {
            lugar: resposta,
        };

        return quadroDocumentoReveladoDto;
    }

    async alterarPosicaoLugar(
        dto: QuadroLugarPosicaoAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<QuadroLugarPosicaoAlteradaDto> {
        // O lugar que quem pede pode mover.
        const quadroLugarEdicaoRecuperarDto: QuadroLugarEdicaoRecuperarDto = {
            id: dto.id,
        };

        const encontrado = await this.recuperarLugarParaEdicao(quadroLugarEdicaoRecuperarDto, usuarioAtivo);
        const quadroPosicaoValidarDto: QuadroPosicaoValidarDto = {
            posicaoX: dto.posicaoX,
            posicaoY: dto.posicaoY,
        };

        const posicao = this.validarPosicao(quadroPosicaoValidarDto);

        // A gravação.
        const quadroLugarPosicaoAlterarDto: QuadroLugarPosicaoAlterarDto = {
            id: dto.id,
            posicaoX: posicao.posicaoX,
            posicaoY: posicao.posicaoY,
        };

        await this.quadroRepository.alterarPosicaoLugar(quadroLugarPosicaoAlterarDto);

        const quadroLugarRecuperarDto: QuadroLugarRecuperarDto = {
            id: dto.id,
        };

        const lugar = await this.recuperarLugarPersistido(quadroLugarRecuperarDto);
        const acao = montarAcao(usuarioAtivo, QuadroAcaoEnum.MOVEU);
        const quadroLugarEmitirDto: QuadroLugarEmitirDto = {
            lugar: lugar,
            acao: acao,
        };

        this.quadroPropagacaoService.emitirLugar(quadroLugarEmitirDto);

        const quadroLugarResponderDto: QuadroLugarResponderDto = {
            contexto: encontrado.contexto,
            lugar: lugar,
        };

        const resposta = this.responderLugar(quadroLugarResponderDto);
        const quadroLugarPosicaoAlteradaDto: QuadroLugarPosicaoAlteradaDto = {
            lugar: resposta,
        };

        return quadroLugarPosicaoAlteradaDto;
    }

    /**
     * "Quando" e linha do tempo (`quadro-09`). Quem edita o quadro grava; a hora é do lugar, então o
     * mesmo item pode ter outra no outro quadro.
     */
    async alterarQuandoLugar(
        dto: QuadroLugarQuandoAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<QuadroLugarQuandoAlteradoDto> {
        // O lugar que quem pede pode datar.
        const quadroLugarEdicaoRecuperarDto: QuadroLugarEdicaoRecuperarDto = {
            id: dto.id,
        };

        const encontrado = await this.recuperarLugarParaEdicao(quadroLugarEdicaoRecuperarDto, usuarioAtivo);
        const quando = dto.quando ?? null;

        if (quando !== null && !validarQuadroQuando(quando)) {
            throw new BusinessException(
                'Informe o "Quando" com a data (dia e mês, ou dia, mês e ano), a hora, ou as duas',
            );
        }

        // A linha do tempo e a posição, se vieram.
        const quadroLinhaLugarValidarDto: QuadroLinhaLugarValidarDto = {
            linhaZonaId: dto.linhaZonaId,
            lugar: encontrado.lugar,
        };

        const linhaZonaId = await this.validarLinhaDoLugar(quadroLinhaLugarValidarDto);

        if (linhaZonaId !== null && quando === null) {
            throw new BusinessException('Para entrar na linha do tempo, o item precisa de um "Quando"');
        }

        let posicao: QuadroPosicaoDto | null = null;

        if (dto.posicaoX !== undefined || dto.posicaoY !== undefined) {
            const quadroPosicaoValidarDto: QuadroPosicaoValidarDto = {
                posicaoX: dto.posicaoX,
                posicaoY: dto.posicaoY,
            };

            posicao = this.validarPosicao(quadroPosicaoValidarDto);
        }

        // A gravação.
        const partes = separarData(quando?.data ?? null);
        const quadroLugarInternoQuandoAlterarDto: QuadroLugarInternoQuandoAlterarDto = {
            id: dto.id,
            quandoAno: partes.quandoAno,
            quandoMes: partes.quandoMes,
            quandoDia: partes.quandoDia,
            quandoMinuto: quando?.hora ? quadroHoraEmMinutos(quando.hora) : null,
            linhaZonaId: linhaZonaId,
        };

        const quadroQuandoGravarDto: QuadroQuandoGravarDto = {
            quando: quadroLugarInternoQuandoAlterarDto,
            posicao: posicao,
        };

        await this.gravarQuando(quadroQuandoGravarDto);

        const quadroLugarRecuperarDto: QuadroLugarRecuperarDto = {
            id: dto.id,
        };

        const lugar = await this.recuperarLugarPersistido(quadroLugarRecuperarDto);
        const acao = montarAcao(usuarioAtivo, QuadroAcaoEnum.DATOU);
        const quadroLugarEmitirDto: QuadroLugarEmitirDto = {
            lugar: lugar,
            acao: acao,
        };

        this.quadroPropagacaoService.emitirLugar(quadroLugarEmitirDto);

        const quadroLugarResponderDto: QuadroLugarResponderDto = {
            contexto: encontrado.contexto,
            lugar: lugar,
        };

        const resposta = this.responderLugar(quadroLugarResponderDto);
        const quadroLugarQuandoAlteradoDto: QuadroLugarQuandoAlteradoDto = {
            lugar: resposta,
        };

        return quadroLugarQuandoAlteradoDto;
    }

    async alterarCategoriaLugar(
        dto: QuadroLugarCategoriaAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<QuadroLugarCategoriaAlteradaDto> {
        // O lugar e a categoria, do mesmo quadro.
        const quadroLugarEdicaoRecuperarDto: QuadroLugarEdicaoRecuperarDto = {
            id: dto.id,
        };

        const encontrado = await this.recuperarLugarParaEdicao(quadroLugarEdicaoRecuperarDto, usuarioAtivo);
        const quadroCategoriaLugarValidarDto: QuadroCategoriaLugarValidarDto = {
            categoriaId: dto.categoriaId,
            campanhaId: encontrado.contexto.campanhaId,
            quadro: encontrado.lugar.quadro,
        };

        const categoriaId = await this.validarCategoriaDoQuadro(quadroCategoriaLugarValidarDto);

        // A gravação.
        const quadroLugarCategoriaAlterarDto: QuadroLugarCategoriaAlterarDto = {
            id: dto.id,
            categoriaId: categoriaId,
        };

        await this.quadroRepository.alterarCategoriaLugar(quadroLugarCategoriaAlterarDto);

        const quadroLugarRecuperarDto: QuadroLugarRecuperarDto = {
            id: dto.id,
        };

        const lugar = await this.recuperarLugarPersistido(quadroLugarRecuperarDto);
        const acao = montarAcao(usuarioAtivo, QuadroAcaoEnum.ALTEROU);
        const quadroLugarEmitirDto: QuadroLugarEmitirDto = {
            lugar: lugar,
            acao: acao,
        };

        this.quadroPropagacaoService.emitirLugar(quadroLugarEmitirDto);

        const quadroLugarResponderDto: QuadroLugarResponderDto = {
            contexto: encontrado.contexto,
            lugar: lugar,
        };

        const resposta = this.responderLugar(quadroLugarResponderDto);
        const quadroLugarCategoriaAlteradaDto: QuadroLugarCategoriaAlteradaDto = {
            lugar: resposta,
        };

        return quadroLugarCategoriaAlteradaDto;
    }

    /** "Tirar do quadro": apaga o lugar e os fios dele, nunca o item. */
    async removerLugar(dto: QuadroLugarRemoverDto, usuarioAtivo: JwtPayload): Promise<void> {
        // O lugar, e os fios que vão junto.
        const quadroLugarEdicaoRecuperarDto: QuadroLugarEdicaoRecuperarDto = {
            id: dto.id,
        };

        const encontrado = await this.recuperarLugarParaEdicao(quadroLugarEdicaoRecuperarDto, usuarioAtivo);
        const lugar = encontrado.lugar;
        const quadroLugaresRecolherDto: QuadroLugaresRecolherDto = {
            lugares: [lugar],
        };

        const removidos = await this.quadroPropagacaoService.recolher(quadroLugaresRecolherDto);
        const quadroLugarRemoverDto: QuadroLugarRemoverDto = {
            id: lugar.id,
        };

        await this.gravarRemocaoLugar(quadroLugarRemoverDto);

        const acao = montarAcao(usuarioAtivo, QuadroAcaoEnum.TIROU);
        const quadroRemovidosEmitirDto: QuadroRemovidosEmitirDto = {
            lugares: removidos.lugares,
            fios: removidos.fios,
            acao: acao,
        };

        this.quadroPropagacaoService.emitirRemovidos(quadroRemovidosEmitirDto);

        // A nota que saiu do quadro de origem passa a ser uma nota solta.
        if (lugar.nota && lugar.nota.quadroOrigem === lugar.quadro) {
            const quadroNotaRecuperarDto: QuadroNotaRecuperarDto = {
                id: lugar.nota.id,
            };

            const nota = await this.quadroRepository.recuperarNota(quadroNotaRecuperarDto);

            if (nota) {
                const quadroNotaEmitirDto: QuadroNotaEmitirDto = {
                    nota: nota,
                    quadro: lugar.quadro,
                };

                this.quadroPropagacaoService.emitirNota(quadroNotaEmitirDto);
            }
        }

        // O mesmo vale para a página tirada do quadro onde mora.
        if (lugar.pagina) {
            const quadroPaginaInternoRecuperarDto: QuadroPaginaInternoRecuperarDto = {
                id: lugar.pagina.id,
            };

            const pagina = await this.quadroRepository.recuperarPagina(quadroPaginaInternoRecuperarDto);

            if (pagina && pagina.quadroOrigem === lugar.quadro) {
                const quadroPaginaEmitirDto: QuadroPaginaEmitirDto = {
                    pagina: pagina,
                };

                this.quadroPropagacaoService.emitirPagina(quadroPaginaEmitirDto);
            }
        }
    }

    // ── Fios ───────────────────────────────────────────────────────────────────

    async criarFio(dto: QuadroFioCriarDto, usuarioAtivo: JwtPayload): Promise<QuadroFioCriadoDto> {
        // O pedido veio com os campos.
        validarEstrutura<QuadroFioCriarDto>(dto);

        // As duas pontas, visíveis a quem pede.
        const quadroContextoResolverDto: QuadroContextoResolverDto = {
            campanhaId: dto.campanhaId,
        };

        const contexto = await this.resolverContexto(quadroContextoResolverDto, usuarioAtivo);
        const quadroPontaOrigemRecuperarDto: QuadroPontaRecuperarDto = {
            lugarId: dto.lugarOrigemId,
            contexto: contexto,
        };

        const origem = await this.recuperarPonta(quadroPontaOrigemRecuperarDto);
        const quadroPontaDestinoRecuperarDto: QuadroPontaRecuperarDto = {
            lugarId: dto.lugarDestinoId,
            contexto: contexto,
        };

        const destino = await this.recuperarPonta(quadroPontaDestinoRecuperarDto);

        if (origem.id === destino.id) {
            throw new BusinessException("Um fio liga dois itens diferentes");
        }

        if (origem.quadro !== destino.quadro) {
            throw new BusinessException("Um fio liga itens do mesmo quadro");
        }

        const quadroEscritaExigirDto: QuadroEscritaExigirDto = {
            contexto: contexto,
            quadro: origem.quadro,
        };

        this.exigirEscritaNoQuadro(quadroEscritaExigirDto);

        // O que veio.
        const quadroRotuloValidarDto: QuadroRotuloValidarDto = {
            rotulo: dto.rotulo,
        };

        const rotulo = this.validarRotulo(quadroRotuloValidarDto);
        const quadroAncoraOrigemValidarDto: QuadroAncoraOrigemValidarDto = {
            ancora: dto.ancoraOrigem,
            origem: origem,
        };

        const ancoraOrigem = this.validarAncoraOrigem(quadroAncoraOrigemValidarDto);
        const quadroLimiteValidarDto: QuadroLimiteValidarDto = {
            recurso: QuadroRecursoContadoEnum.FIO,
            campanhaId: contexto.campanhaId,
            quadro: origem.quadro,
        };

        await this.validarLimite(quadroLimiteValidarDto);

        // A gravação.
        const quadroFioInternoCriarDto: QuadroFioInternoCriarDto = {
            campanhaId: contexto.campanhaId,
            quadro: origem.quadro,
            lugarOrigemId: origem.id,
            lugarDestinoId: destino.id,
            rotulo: rotulo,
            duvida: dto.duvida === true,
            ancoraOrigem: ancoraOrigem,
        };

        const fioId = await this.quadroRepository.criarFio(quadroFioInternoCriarDto);
        const quadroFioRecuperarDto: QuadroFioRecuperarDto = {
            id: fioId,
        };

        const fio = await this.recuperarFioPersistido(quadroFioRecuperarDto);
        const acao = montarAcao(usuarioAtivo, QuadroAcaoEnum.LIGOU);
        const quadroFioEmitirDto: QuadroFioEmitirDto = {
            fio: fio,
            acao: acao,
        };

        this.quadroPropagacaoService.emitirFio(quadroFioEmitirDto);

        const projetado = projetarFio(fio);
        const quadroFioCriadoDto: QuadroFioCriadoDto = {
            fio: projetado,
        };

        return quadroFioCriadoDto;
    }

    async alterarFio(dto: QuadroFioAlterarDto, usuarioAtivo: JwtPayload): Promise<QuadroFioAlteradoDto> {
        // O fio que quem pede pode alterar.
        const quadroFioEdicaoRecuperarDto: QuadroFioEdicaoRecuperarDto = {
            id: dto.id,
        };

        const atual = await this.recuperarFioParaEdicao(quadroFioEdicaoRecuperarDto, usuarioAtivo);
        const quadroRotuloValidarDto: QuadroRotuloValidarDto = {
            rotulo: dto.rotulo,
        };

        const rotulo = this.validarRotulo(quadroRotuloValidarDto);
        let ponto: QuadroAncoraPontoDto | null = null;

        if (dto.ancoraOrigem) {
            const quadroPontoNovoValidarDto: QuadroPontoNovoValidarDto = {
                ancora: dto.ancoraOrigem,
                fio: atual,
            };

            ponto = this.validarPontoNovo(quadroPontoNovoValidarDto);
        }

        // A gravação.
        const quadroFioInternoAlterarDto: QuadroFioInternoAlterarDto = {
            id: dto.id,
            rotulo: rotulo,
            duvida: dto.duvida === true,
            ancoraOrigem: ponto,
        };

        await this.quadroRepository.alterarFio(quadroFioInternoAlterarDto);

        const quadroFioRecuperarDto: QuadroFioRecuperarDto = {
            id: dto.id,
        };

        const fio = await this.recuperarFioPersistido(quadroFioRecuperarDto);
        const acao = montarAcao(usuarioAtivo, QuadroAcaoEnum.ALTEROU);
        const quadroFioEmitirDto: QuadroFioEmitirDto = {
            fio: fio,
            acao: acao,
        };

        this.quadroPropagacaoService.emitirFio(quadroFioEmitirDto);

        const projetado = projetarFio(fio);
        const quadroFioAlteradoDto: QuadroFioAlteradoDto = {
            fio: projetado,
        };

        return quadroFioAlteradoDto;
    }

    async excluirFio(dto: QuadroFioExcluirDto, usuarioAtivo: JwtPayload): Promise<void> {
        // O fio que quem pede pode cortar.
        const quadroFioEdicaoRecuperarDto: QuadroFioEdicaoRecuperarDto = {
            id: dto.id,
        };

        const fio = await this.recuperarFioParaEdicao(quadroFioEdicaoRecuperarDto, usuarioAtivo);
        const quadroFioExcluirDto: QuadroFioExcluirDto = {
            id: fio.id,
        };

        await this.quadroRepository.excluirFio(quadroFioExcluirDto);

        const acao = montarAcao(usuarioAtivo, QuadroAcaoEnum.CORTOU);
        const quadroRemovidosEmitirDto: QuadroRemovidosEmitirDto = {
            lugares: [],
            fios: [fio],
            acao: acao,
        };

        this.quadroPropagacaoService.emitirRemovidos(quadroRemovidosEmitirDto);
    }

    // ── Zonas ──────────────────────────────────────────────────────────────────

    async criarZona(dto: QuadroZonaCriarDto, usuarioAtivo: JwtPayload): Promise<QuadroZonaCriadaDto> {
        // Quem escreve, e em que quadro.
        const quadroContextoResolverDto: QuadroContextoResolverDto = {
            campanhaId: dto.campanhaId,
        };

        const contexto = await this.resolverContexto(quadroContextoResolverDto, usuarioAtivo);

        this.exigirEscrita(contexto);

        // O que veio.
        const tipos = Object.values(TipoQuadroZonaEnum) as string[];

        if (!tipos.includes(dto.tipo)) {
            throw new BusinessException("Tipo de zona inválido");
        }

        const quadroTextoValidarDto: QuadroTextoValidarDto = {
            texto: dto.nome,
            maximo: QUADRO_ZONA_NOME_MAXIMO,
            campo: CAMPO_NOME_ZONA,
        };

        const nome = this.validarTexto(quadroTextoValidarDto);
        const quadroPosicaoValidarDto: QuadroPosicaoValidarDto = {
            posicaoX: dto.posicaoX,
            posicaoY: dto.posicaoY,
        };

        const posicao = this.validarPosicao(quadroPosicaoValidarDto);
        const quadroZonaLarguraValidarDto: QuadroZonaLarguraValidarDto = {
            largura: dto.largura,
        };

        const largura = this.validarLarguraZona(quadroZonaLarguraValidarDto);
        const quadroLimiteValidarDto: QuadroLimiteValidarDto = {
            recurso: QuadroRecursoContadoEnum.ZONA,
            campanhaId: contexto.campanhaId,
            quadro: contexto.quadroProprio,
        };

        await this.validarLimite(quadroLimiteValidarDto);

        // A gravação.
        const quadroZonaInternoCriarDto: QuadroZonaInternoCriarDto = {
            campanhaId: contexto.campanhaId,
            quadro: contexto.quadroProprio,
            tipo: dto.tipo,
            nome: nome,
            posicaoX: posicao.posicaoX,
            posicaoY: posicao.posicaoY,
            largura: largura,
        };

        const zonaId = await this.quadroRepository.criarZona(quadroZonaInternoCriarDto);
        const quadroZonaRecuperarDto: QuadroZonaRecuperarDto = {
            id: zonaId,
        };

        const zona = await this.recuperarZonaPersistida(quadroZonaRecuperarDto);
        const acao = montarAcao(usuarioAtivo, QuadroAcaoEnum.CRIOU);
        const quadroZonaEmitirDto: QuadroZonaEmitirDto = {
            zona: zona,
            acao: acao,
        };

        this.quadroPropagacaoService.emitirZona(quadroZonaEmitirDto);

        const projetada = this.projetarZona(zona);
        const quadroZonaCriadaDto: QuadroZonaCriadaDto = {
            zona: projetada,
        };

        return quadroZonaCriadaDto;
    }

    async alterarZona(dto: QuadroZonaAlterarDto, usuarioAtivo: JwtPayload): Promise<QuadroZonaAlteradaDto> {
        // A zona que quem pede pode alterar.
        const quadroZonaEdicaoRecuperarDto: QuadroZonaEdicaoRecuperarDto = {
            id: dto.id,
        };

        const anterior = await this.recuperarZonaParaEdicao(quadroZonaEdicaoRecuperarDto, usuarioAtivo);
        const quadroTextoValidarDto: QuadroTextoValidarDto = {
            texto: dto.nome,
            maximo: QUADRO_ZONA_NOME_MAXIMO,
            campo: CAMPO_NOME_ZONA,
        };

        const nome = this.validarTexto(quadroTextoValidarDto);
        const quadroPosicaoValidarDto: QuadroPosicaoValidarDto = {
            posicaoX: dto.posicaoX,
            posicaoY: dto.posicaoY,
        };

        const posicao = this.validarPosicao(quadroPosicaoValidarDto);
        const quadroZonaLarguraValidarDto: QuadroZonaLarguraValidarDto = {
            largura: dto.largura,
        };

        const largura = this.validarLarguraZona(quadroZonaLarguraValidarDto);

        // A gravação.
        const quadroZonaAlterarDto: QuadroZonaAlterarDto = {
            id: dto.id,
            nome: nome,
            posicaoX: posicao.posicaoX,
            posicaoY: posicao.posicaoY,
            largura: largura,
        };

        await this.quadroRepository.alterarZona(quadroZonaAlterarDto);

        const quadroZonaRecuperarDto: QuadroZonaRecuperarDto = {
            id: dto.id,
        };

        const zona = await this.recuperarZonaPersistida(quadroZonaRecuperarDto);
        const moveu = anterior.posicaoX !== zona.posicaoX || anterior.posicaoY !== zona.posicaoY;
        const acao = montarAcao(usuarioAtivo, moveu ? QuadroAcaoEnum.MOVEU : QuadroAcaoEnum.ALTEROU);
        const quadroZonaEmitirDto: QuadroZonaEmitirDto = {
            zona: zona,
            acao: acao,
        };

        this.quadroPropagacaoService.emitirZona(quadroZonaEmitirDto);

        const projetada = this.projetarZona(zona);
        const quadroZonaAlteradaDto: QuadroZonaAlteradaDto = {
            zona: projetada,
        };

        return quadroZonaAlteradaDto;
    }

    async excluirZona(dto: QuadroZonaExcluirDto, usuarioAtivo: JwtPayload): Promise<void> {
        // A zona que quem pede pode tirar.
        const quadroZonaEdicaoRecuperarDto: QuadroZonaEdicaoRecuperarDto = {
            id: dto.id,
        };

        const zona = await this.recuperarZonaParaEdicao(quadroZonaEdicaoRecuperarDto, usuarioAtivo);
        const quadroZonaExcluirDto: QuadroZonaExcluirDto = {
            id: zona.id,
        };

        await this.gravarExclusaoZona(quadroZonaExcluirDto);

        const acao = montarAcao(usuarioAtivo, QuadroAcaoEnum.TIROU);
        const quadroRemocaoEmitirDto: QuadroRemocaoEmitirDto = {
            campanhaId: zona.campanhaId,
            quadro: zona.quadro,
            zonaIds: [zona.id],
            acao: acao,
        };

        this.quadroPropagacaoService.emitirRemocao(quadroRemocaoEmitirDto);
    }

    // ── Categorias ─────────────────────────────────────────────────────────────

    async criarCategoria(
        dto: QuadroCategoriaCriarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<QuadroCategoriaCriadaDto> {
        // Quem escreve, e o que veio.
        const quadroContextoResolverDto: QuadroContextoResolverDto = {
            campanhaId: dto.campanhaId,
        };

        const contexto = await this.resolverContexto(quadroContextoResolverDto, usuarioAtivo);

        this.exigirEscrita(contexto);

        const quadroTextoValidarDto: QuadroTextoValidarDto = {
            texto: dto.nome,
            maximo: QUADRO_CATEGORIA_NOME_MAXIMO,
            campo: CAMPO_NOME_CATEGORIA,
        };

        const nome = this.validarTexto(quadroTextoValidarDto);
        const quadroCorValidarDto: QuadroCorValidarDto = {
            cor: dto.cor,
        };

        this.validarCor(quadroCorValidarDto);

        const quadroLimiteValidarDto: QuadroLimiteValidarDto = {
            recurso: QuadroRecursoContadoEnum.CATEGORIA,
            campanhaId: contexto.campanhaId,
            quadro: contexto.quadroProprio,
        };

        await this.validarLimite(quadroLimiteValidarDto);

        // A gravação.
        const quadroCategoriaInternoCriarDto: QuadroCategoriaInternoCriarDto = {
            campanhaId: contexto.campanhaId,
            quadro: contexto.quadroProprio,
            nome: nome,
            cor: dto.cor,
        };

        const categoriaId = await this.quadroRepository.criarCategoria(quadroCategoriaInternoCriarDto);
        const quadroCategoriaRecuperarDto: QuadroCategoriaRecuperarDto = {
            id: categoriaId,
        };

        const categoria = await this.recuperarCategoriaPersistida(quadroCategoriaRecuperarDto);
        const quadroCategoriaEmitirDto: QuadroCategoriaEmitirDto = {
            categoria: categoria,
        };

        this.quadroPropagacaoService.emitirCategoria(quadroCategoriaEmitirDto);

        const projetada = this.projetarCategoria(categoria);
        const quadroCategoriaCriadaDto: QuadroCategoriaCriadaDto = {
            categoria: projetada,
        };

        return quadroCategoriaCriadaDto;
    }

    async alterarCategoria(
        dto: QuadroCategoriaAlterarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<QuadroCategoriaAlteradaDto> {
        // A categoria que quem pede pode alterar.
        const quadroCategoriaEdicaoRecuperarDto: QuadroCategoriaEdicaoRecuperarDto = {
            id: dto.id,
        };

        await this.recuperarCategoriaParaEdicao(quadroCategoriaEdicaoRecuperarDto, usuarioAtivo);

        const quadroTextoValidarDto: QuadroTextoValidarDto = {
            texto: dto.nome,
            maximo: QUADRO_CATEGORIA_NOME_MAXIMO,
            campo: CAMPO_NOME_CATEGORIA,
        };

        const nome = this.validarTexto(quadroTextoValidarDto);
        const quadroCorValidarDto: QuadroCorValidarDto = {
            cor: dto.cor,
        };

        this.validarCor(quadroCorValidarDto);

        // A gravação.
        const quadroCategoriaAlterarDto: QuadroCategoriaAlterarDto = {
            id: dto.id,
            nome: nome,
            cor: dto.cor,
        };

        await this.quadroRepository.alterarCategoria(quadroCategoriaAlterarDto);

        const quadroCategoriaRecuperarDto: QuadroCategoriaRecuperarDto = {
            id: dto.id,
        };

        const categoria = await this.recuperarCategoriaPersistida(quadroCategoriaRecuperarDto);
        const quadroCategoriaEmitirDto: QuadroCategoriaEmitirDto = {
            categoria: categoria,
        };

        this.quadroPropagacaoService.emitirCategoria(quadroCategoriaEmitirDto);

        const projetada = this.projetarCategoria(categoria);
        const quadroCategoriaAlteradaDto: QuadroCategoriaAlteradaDto = {
            categoria: projetada,
        };

        return quadroCategoriaAlteradaDto;
    }

    /** Os lugares da categoria excluída ficam sem categoria. */
    async excluirCategoria(dto: QuadroCategoriaExcluirDto, usuarioAtivo: JwtPayload): Promise<void> {
        // A categoria que quem pede pode tirar.
        const quadroCategoriaEdicaoRecuperarDto: QuadroCategoriaEdicaoRecuperarDto = {
            id: dto.id,
        };

        const categoria = await this.recuperarCategoriaParaEdicao(quadroCategoriaEdicaoRecuperarDto, usuarioAtivo);
        const quadroCategoriaExcluirDto: QuadroCategoriaExcluirDto = {
            id: categoria.id,
        };

        await this.gravarExclusaoCategoria(quadroCategoriaExcluirDto);

        const quadroRemocaoEmitirDto: QuadroRemocaoEmitirDto = {
            campanhaId: categoria.campanhaId,
            quadro: categoria.quadro,
            categoriaIds: [categoria.id],
        };

        this.quadroPropagacaoService.emitirRemocao(quadroRemocaoEmitirDto);
    }

    // ── Gravações em transação ─────────────────────────────────────────────────

    @Transactional()
    private async gravarNota(dto: QuadroNotaGravarDto): Promise<number | null> {
        const notaId = await this.quadroRepository.criarNota(dto.nota);
        const quadroLugarInternoCriarDto: QuadroLugarInternoCriarDto = {
            campanhaId: dto.nota.campanhaId,
            quadro: dto.nota.quadroOrigem,
            tipoItem: TipoQuadroItemEnum.NOTA,
            itemId: notaId,
            posicaoX: dto.posicao.posicaoX,
            posicaoY: dto.posicao.posicaoY,
            largura: QUADRO_LUGAR_LARGURAS.NOTA,
            rotacao: dto.rotacao,
            categoriaId: dto.categoriaId,
            usuarioAutorId: dto.nota.usuarioAutorId,
        };

        const lugarId = await this.quadroRepository.criarLugar(quadroLugarInternoCriarDto);

        return lugarId;
    }

    /** Trava o quadro: dois pedidos não escolhem o mesmo espaço nem criam duas zonas "Do mestre". */
    @Transactional()
    private async gravarLugarRevelado(dto: QuadroLugarReveladoGravarDto): Promise<QuadroLugarReveladoGravadoDto> {
        const quadroTravarDto: QuadroTravarDto = {
            campanhaId: dto.campanhaId,
            quadro: TipoQuadroEnum.JOGADOR,
        };

        await this.quadroRepository.travarQuadro(quadroTravarDto);

        // Se chegou lá nesse meio tempo, fica onde está.
        const quadroLugarInternoPorItemRecuperarDto: QuadroLugarInternoPorItemRecuperarDto = {
            campanhaId: dto.campanhaId,
            quadro: TipoQuadroEnum.JOGADOR,
            tipoItem: TipoQuadroItemEnum.DOCUMENTO,
            itemId: dto.documentoId,
        };

        const existente = await this.quadroRepository.recuperarLugarPorItem(quadroLugarInternoPorItemRecuperarDto);

        if (existente) {
            const jaPreso: QuadroLugarReveladoGravadoDto = {
                existenteId: existente.id,
                zonaId: null,
                lugarId: null,
            };

            return jaPreso;
        }

        const quadroPosicaoMestreEscolherDto: QuadroPosicaoMestreEscolherDto = {
            campanhaId: dto.campanhaId,
        };

        const escolhida = await this.escolherPosicaoDoMestre(quadroPosicaoMestreEscolherDto);
        const ehImagem = dto.tipoDocumento === TipoDocumentoEnum.IMAGEM;
        const quadroLugarInternoCriarDto: QuadroLugarInternoCriarDto = {
            campanhaId: dto.campanhaId,
            quadro: TipoQuadroEnum.JOGADOR,
            tipoItem: TipoQuadroItemEnum.DOCUMENTO,
            itemId: dto.documentoId,
            posicaoX: escolhida.posicao.posicaoX,
            posicaoY: escolhida.posicao.posicaoY,
            largura: ehImagem ? QUADRO_LUGAR_LARGURAS.FOTO : QUADRO_LUGAR_LARGURAS.DOCUMENTO,
            rotacao: 0,
            categoriaId: null,
            usuarioAutorId: dto.usuarioId,
        };

        const lugarId = await this.quadroRepository.criarLugar(quadroLugarInternoCriarDto);
        const gravado: QuadroLugarReveladoGravadoDto = {
            existenteId: null,
            zonaId: escolhida.zonaId,
            lugarId: lugarId,
        };

        return gravado;
    }

    @Transactional()
    private async gravarQuando(dto: QuadroQuandoGravarDto): Promise<void> {
        await this.quadroRepository.alterarQuandoLugar(dto.quando);

        if (dto.posicao) {
            const quadroLugarPosicaoAlterarDto: QuadroLugarPosicaoAlterarDto = {
                id: dto.quando.id,
                posicaoX: dto.posicao.posicaoX,
                posicaoY: dto.posicao.posicaoY,
            };

            await this.quadroRepository.alterarPosicaoLugar(quadroLugarPosicaoAlterarDto);
        }
    }

    @Transactional()
    private async gravarRemocaoLugar(dto: QuadroLugarRemoverDto): Promise<void> {
        const quadroLugarFiosExcluirDto: QuadroLugarFiosExcluirDto = {
            lugarId: dto.id,
        };

        await this.quadroRepository.excluirFiosDoLugar(quadroLugarFiosExcluirDto);
        await this.quadroRepository.removerLugar(dto);
    }

    @Transactional()
    private async gravarExclusaoZona(dto: QuadroZonaExcluirDto): Promise<void> {
        await this.quadroRepository.excluirZona(dto);
    }

    @Transactional()
    private async gravarExclusaoCategoria(dto: QuadroCategoriaExcluirDto): Promise<void> {
        await this.quadroRepository.excluirCategoria(dto);
    }

    // ── Contexto e recuperação ─────────────────────────────────────────────────

    private async resolverContexto(
        dto: QuadroContextoResolverDto,
        usuarioAtivo: JwtPayload,
    ): Promise<QuadroContextoDto> {
        const campanhaMembroInternoRecuperarDto: CampanhaMembroInternoRecuperarDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
        };

        const membro = await this.campanhaRepository.recuperarMembro(campanhaMembroInternoRecuperarDto);

        if (!membro) {
            throw new UnauthorizedAccessException();
        }

        const ehMestre = membro.papel === TipoCampanhaMembroPapelEnum.MESTRE;
        const contexto: QuadroContextoDto = {
            campanhaId: dto.campanhaId,
            usuarioId: usuarioAtivo.sub,
            papel: membro.papel,
            quadroProprio: ehMestre ? TipoQuadroEnum.MESTRE : TipoQuadroEnum.JOGADOR,
            escreve: membro.papel !== TipoCampanhaMembroPapelEnum.ESPECTADOR,
        };

        return contexto;
    }

    private async montarQuadro(dto: QuadroMontarDto): Promise<QuadroDto> {
        // Tudo o que o quadro tem.
        const contexto = dto.contexto;
        const quadroInternoListarDto: QuadroInternoListarDto = {
            campanhaId: contexto.campanhaId,
            quadro: dto.quadro,
        };

        const [todosLugares, todosFios, todasZonas, todasCategorias, todasNotas, todasPaginas] = await Promise.all([
            this.quadroRepository.listarLugares(quadroInternoListarDto),
            this.quadroRepository.listarFios(quadroInternoListarDto),
            this.quadroRepository.listarZonas(quadroInternoListarDto),
            this.quadroRepository.listarCategorias(quadroInternoListarDto),
            this.quadroRepository.listarNotasSoltas(quadroInternoListarDto),
            this.quadroRepository.listarPaginasSoltas(quadroInternoListarDto),
        ]);

        // Só o que quem lê pode ver; fio só com as duas pontas à vista.
        const lugares: QuadroLugarDto[] = [];
        const idsVisiveis = new Set<number>();

        for (const lugar of todosLugares) {
            if (podeVerLugar(contexto, lugar)) {
                const projetado = projetarLugar(lugar);

                lugares.push(projetado);
                idsVisiveis.add(lugar.id);
            }
        }

        const fios: QuadroFioDto[] = [];

        for (const fio of todosFios) {
            if (idsVisiveis.has(fio.lugarOrigemId) && idsVisiveis.has(fio.lugarDestinoId)) {
                const projetado = projetarFio(fio);

                fios.push(projetado);
            }
        }

        const zonas: QuadroZonaDto[] = [];

        for (const zona of todasZonas) {
            const projetada = this.projetarZona(zona);

            zonas.push(projetada);
        }

        const categorias: QuadroCategoriaDto[] = [];

        for (const categoria of todasCategorias) {
            const projetada = this.projetarCategoria(categoria);

            categorias.push(projetada);
        }

        const notasSoltas: QuadroNotaDto[] = [];

        for (const nota of todasNotas) {
            if (podeVerNota(contexto, nota)) {
                const projetada = projetarNota(nota);

                notasSoltas.push(projetada);
            }
        }

        const paginasSoltas: QuadroPaginaDto[] = [];

        for (const pagina of todasPaginas) {
            if (podeVerPagina(contexto, pagina)) {
                const projetada = projetarPagina(pagina);

                paginasSoltas.push(projetada);
            }
        }

        // O mestre, lendo o dos jogadores, sabe o que já levou para o dele.
        const itensNoQuadroMestre: QuadroItemDto[] = [];
        const mestreLendoJogadores =
            contexto.papel === TipoCampanhaMembroPapelEnum.MESTRE && dto.quadro === TipoQuadroEnum.JOGADOR;

        if (mestreLendoJogadores) {
            const quadroMestreListarDto: QuadroInternoListarDto = {
                campanhaId: contexto.campanhaId,
                quadro: TipoQuadroEnum.MESTRE,
            };

            const lugaresDoMestre = await this.quadroRepository.listarLugares(quadroMestreListarDto);

            for (const lugar of lugaresDoMestre) {
                const item: QuadroItemDto = {
                    tipoItem: lugar.tipoItem,
                    itemId: lugar.itemId,
                };

                itensNoQuadroMestre.push(item);
            }
        }

        const quadroDto: QuadroDto = {
            campanhaId: contexto.campanhaId,
            tipo: dto.quadro,
            editavel: contexto.escreve && dto.quadro === contexto.quadroProprio,
            lugares: lugares,
            fios: fios,
            zonas: zonas,
            categorias: categorias,
            notasSoltas: notasSoltas,
            paginasSoltas: paginasSoltas,
            itensNoQuadroMestre: itensNoQuadroMestre,
        };

        return quadroDto;
    }

    /**
     * Um espaço livre; sem ele, a próxima casa da zona "Do mestre", criada na primeira vez. No limite
     * de zonas, a casa sai sem etiqueta. `zonaId` é o da zona criada agora, para anunciar.
     */
    private async escolherPosicaoDoMestre(dto: QuadroPosicaoMestreEscolherDto): Promise<QuadroPosicaoMestreDto> {
        const quadroInternoListarDto: QuadroInternoListarDto = {
            campanhaId: dto.campanhaId,
            quadro: TipoQuadroEnum.JOGADOR,
        };

        const lugares = await this.quadroRepository.listarLugares(quadroInternoListarDto);
        const zonas = await this.quadroRepository.listarZonas(quadroInternoListarDto);
        const areas = montarAreasOcupadas(lugares, zonas);
        const livre = escolherAreaLivre(areas);

        if (livre) {
            const vaga: QuadroPosicaoMestreDto = {
                posicao: livre,
                zonaId: null,
            };

            return vaga;
        }

        const zona = zonas.find(ehZonaDoMestre);

        if (zona) {
            const casaNaZona = escolherCasaDaGrade(zona, lugares);
            const naZona: QuadroPosicaoMestreDto = {
                posicao: casaNaZona,
                zonaId: null,
            };

            return naZona;
        }

        // A zona nasce, se ainda couber.
        const ocupados: QuadroPosicaoDto[] = [];

        for (const lugar of lugares) {
            ocupados.push(lugar);
        }

        for (const existente of zonas) {
            ocupados.push(existente);
        }

        const origem = posicionarZonaDoCaderno(ocupados);
        const quadroRecursoContarDto: QuadroRecursoContarDto = {
            recurso: QuadroRecursoContadoEnum.ZONA,
            campanhaId: dto.campanhaId,
            quadro: TipoQuadroEnum.JOGADOR,
        };

        const cabeZona = (await this.quadroRepository.contar(quadroRecursoContarDto)) < QUADRO_ZONAS_MAXIMO;
        let zonaId: number | null = null;

        if (cabeZona) {
            const quadroZonaInternoCriarDto: QuadroZonaInternoCriarDto = {
                campanhaId: dto.campanhaId,
                quadro: TipoQuadroEnum.JOGADOR,
                tipo: TipoQuadroZonaEnum.REGIAO,
                nome: QUADRO_ZONA_DO_MESTRE,
                posicaoX: origem.posicaoX,
                posicaoY: origem.posicaoY,
                largura: null,
            };

            zonaId = await this.quadroRepository.criarZona(quadroZonaInternoCriarDto);
        }

        const casa = escolherCasaDaGrade(origem, lugares);
        const novaZona: QuadroPosicaoMestreDto = {
            posicao: casa,
            zonaId: zonaId,
        };

        return novaZona;
    }

    /** O lugar, se quem pede o pode ver; senão a mesma 404 de um id inexistente. */
    private async recuperarLugarVisivel(
        dto: QuadroLugarVisivelRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<QuadroLugarComContextoDto> {
        const quadroLugarRecuperarDto: QuadroLugarRecuperarDto = {
            id: dto.id,
        };

        const lugar = await this.quadroRepository.recuperarLugar(quadroLugarRecuperarDto);

        if (!lugar) {
            throw new ResourceNotFoundException(NOME_ITEM);
        }

        const quadroContextoResolverDto: QuadroContextoResolverDto = {
            campanhaId: lugar.campanhaId,
        };

        const contexto = await this.resolverContexto(quadroContextoResolverDto, usuarioAtivo);

        if (!podeVerLugar(contexto, lugar)) {
            throw new ResourceNotFoundException(NOME_ITEM);
        }

        const encontrado: QuadroLugarComContextoDto = {
            lugar: lugar,
            contexto: contexto,
        };

        return encontrado;
    }

    private async recuperarLugarParaEdicao(
        dto: QuadroLugarEdicaoRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<QuadroLugarComContextoDto> {
        const quadroLugarVisivelRecuperarDto: QuadroLugarVisivelRecuperarDto = {
            id: dto.id,
        };

        const encontrado = await this.recuperarLugarVisivel(quadroLugarVisivelRecuperarDto, usuarioAtivo);
        const quadroEscritaExigirDto: QuadroEscritaExigirDto = {
            contexto: encontrado.contexto,
            quadro: encontrado.lugar.quadro,
        };

        this.exigirEscritaNoQuadro(quadroEscritaExigirDto);

        return encontrado;
    }

    private async recuperarPonta(dto: QuadroPontaRecuperarDto): Promise<QuadroLugarInternoRecuperadoDto> {
        const quadroLugarRecuperarDto: QuadroLugarRecuperarDto = {
            id: dto.lugarId,
        };

        const lugar = await this.quadroRepository.recuperarLugar(quadroLugarRecuperarDto);

        if (!lugar || lugar.campanhaId !== dto.contexto.campanhaId || !podeVerLugar(dto.contexto, lugar)) {
            throw new ResourceNotFoundException(NOME_ITEM);
        }

        return lugar;
    }

    private async recuperarFioParaEdicao(
        dto: QuadroFioEdicaoRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<QuadroFioInternoRecuperadoDto> {
        const quadroFioRecuperarDto: QuadroFioRecuperarDto = {
            id: dto.id,
        };

        const fio = await this.quadroRepository.recuperarFio(quadroFioRecuperarDto);

        if (!fio) {
            throw new ResourceNotFoundException(NOME_FIO);
        }

        // Quem altera o fio precisa ver as duas pontas.
        const quadroContextoResolverDto: QuadroContextoResolverDto = {
            campanhaId: fio.campanhaId,
        };

        const contexto = await this.resolverContexto(quadroContextoResolverDto, usuarioAtivo);
        const quadroPontaOrigemRecuperarDto: QuadroPontaRecuperarDto = {
            lugarId: fio.lugarOrigemId,
            contexto: contexto,
        };

        await this.recuperarPonta(quadroPontaOrigemRecuperarDto);

        const quadroPontaDestinoRecuperarDto: QuadroPontaRecuperarDto = {
            lugarId: fio.lugarDestinoId,
            contexto: contexto,
        };

        await this.recuperarPonta(quadroPontaDestinoRecuperarDto);

        const quadroEscritaExigirDto: QuadroEscritaExigirDto = {
            contexto: contexto,
            quadro: fio.quadro,
        };

        this.exigirEscritaNoQuadro(quadroEscritaExigirDto);

        return fio;
    }

    /** Nota visível a quem pede e que ele pode alterar. */
    private async recuperarNotaParaEdicao(
        dto: QuadroNotaEdicaoRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<QuadroNotaComContextoDto> {
        const quadroNotaRecuperarDto: QuadroNotaRecuperarDto = {
            id: dto.id,
        };

        const nota = await this.quadroRepository.recuperarNota(quadroNotaRecuperarDto);

        if (!nota) {
            throw new ResourceNotFoundException(NOME_NOTA);
        }

        const quadroContextoResolverDto: QuadroContextoResolverDto = {
            campanhaId: nota.campanhaId,
        };

        const contexto = await this.resolverContexto(quadroContextoResolverDto, usuarioAtivo);

        if (!podeVerNota(contexto, nota)) {
            throw new ResourceNotFoundException(NOME_NOTA);
        }

        // O cargo de origem decide: o mestre não altera nota dos jogadores, mesmo levada ao quadro dele.
        const quadroEscritaExigirDto: QuadroEscritaExigirDto = {
            contexto: contexto,
            quadro: nota.quadroOrigem,
        };

        this.exigirEscritaNoQuadro(quadroEscritaExigirDto);

        const encontrada: QuadroNotaComContextoDto = {
            nota: nota,
            contexto: contexto,
        };

        return encontrada;
    }

    private async recuperarZonaParaEdicao(
        dto: QuadroZonaEdicaoRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<QuadroZonaInternoRecuperadaDto> {
        const quadroZonaRecuperarDto: QuadroZonaRecuperarDto = {
            id: dto.id,
        };

        const zona = await this.quadroRepository.recuperarZona(quadroZonaRecuperarDto);

        if (!zona) {
            throw new ResourceNotFoundException(NOME_ZONA);
        }

        const quadroRecursoValidarDto: QuadroRecursoValidarDto = {
            campanhaId: zona.campanhaId,
            quadro: zona.quadro,
            nome: NOME_ZONA,
        };

        await this.validarRecursoDoQuadro(quadroRecursoValidarDto, usuarioAtivo);

        return zona;
    }

    private async recuperarCategoriaParaEdicao(
        dto: QuadroCategoriaEdicaoRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<QuadroCategoriaInternoRecuperadaDto> {
        const quadroCategoriaRecuperarDto: QuadroCategoriaRecuperarDto = {
            id: dto.id,
        };

        const categoria = await this.quadroRepository.recuperarCategoria(quadroCategoriaRecuperarDto);

        if (!categoria) {
            throw new ResourceNotFoundException(NOME_CATEGORIA);
        }

        const quadroRecursoValidarDto: QuadroRecursoValidarDto = {
            campanhaId: categoria.campanhaId,
            quadro: categoria.quadro,
            nome: NOME_CATEGORIA,
        };

        await this.validarRecursoDoQuadro(quadroRecursoValidarDto, usuarioAtivo);

        return categoria;
    }

    private async validarRecursoDoQuadro(dto: QuadroRecursoValidarDto, usuarioAtivo: JwtPayload): Promise<void> {
        const quadroContextoResolverDto: QuadroContextoResolverDto = {
            campanhaId: dto.campanhaId,
        };

        const contexto = await this.resolverContexto(quadroContextoResolverDto, usuarioAtivo);

        if (dto.quadro === TipoQuadroEnum.MESTRE && contexto.papel !== TipoCampanhaMembroPapelEnum.MESTRE) {
            throw new ResourceNotFoundException(dto.nome);
        }

        const quadroEscritaExigirDto: QuadroEscritaExigirDto = {
            contexto: contexto,
            quadro: dto.quadro,
        };

        this.exigirEscritaNoQuadro(quadroEscritaExigirDto);
    }

    private async recuperarLugarPersistido(dto: QuadroLugarRecuperarDto): Promise<QuadroLugarInternoRecuperadoDto> {
        const lugar = (await this.quadroRepository.recuperarLugar(dto)) as QuadroLugarInternoRecuperadoDto;

        return lugar;
    }

    private async recuperarFioPersistido(dto: QuadroFioRecuperarDto): Promise<QuadroFioInternoRecuperadoDto> {
        const fio = (await this.quadroRepository.recuperarFio(dto)) as QuadroFioInternoRecuperadoDto;

        return fio;
    }

    private async recuperarZonaPersistida(dto: QuadroZonaRecuperarDto): Promise<QuadroZonaInternoRecuperadaDto> {
        const zona = (await this.quadroRepository.recuperarZona(dto)) as QuadroZonaInternoRecuperadaDto;

        return zona;
    }

    private async recuperarCategoriaPersistida(
        dto: QuadroCategoriaRecuperarDto,
    ): Promise<QuadroCategoriaInternoRecuperadaDto> {
        const categoria = await this.quadroRepository.recuperarCategoria(dto);
        const persistida = categoria as QuadroCategoriaInternoRecuperadaDto;

        return persistida;
    }

    /**
     * O lugar como resposta: entre a checagem e a releitura o item pode ter virado "Só eu vejo" ou o
     * documento ter sido ocultado, e a resposta não pode levar o que o usuário deixou de ver.
     */
    private responderLugar(dto: QuadroLugarResponderDto): QuadroLugarDto {
        if (!podeVerLugar(dto.contexto, dto.lugar)) {
            throw new ResourceNotFoundException(NOME_ITEM);
        }

        const lugar = projetarLugar(dto.lugar);

        return lugar;
    }

    /**
     * Depois de alterar uma nota: quem deixou de vê-la recebe só os ids; quem passou a ver recebe os
     * lugares e os fios; e o conteúdo vai a cada quadro em que ela aparece.
     */
    private async propagarNota(dto: QuadroNotaPropagarDto): Promise<void> {
        const anterior = dto.anterior;
        const atual = dto.atual;
        const quadroItemInternoListarDto: QuadroItemInternoListarDto = {
            tipoItem: TipoQuadroItemEnum.NOTA,
            itemId: atual.id,
        };

        const lugares = await this.quadroRepository.listarLugaresDoItem(quadroItemInternoListarDto);
        const dosJogadores: QuadroLugarInternoRecuperadoDto[] = [];

        for (const lugar of lugares) {
            if (lugar.quadro === TipoQuadroEnum.JOGADOR) {
                dosJogadores.push(lugar);
            }
        }

        // Virou "Só eu vejo".
        if (!anterior.privado && atual.privado) {
            const quadroItemPrivadoAvisarDto: QuadroItemPrivadoAvisarDto = {
                campanhaId: atual.campanhaId,
                autorId: atual.usuarioAutorId,
                lugares: dosJogadores,
                notaIds: [atual.id],
            };

            await this.quadroPropagacaoService.avisarItemPrivado(quadroItemPrivadoAvisarDto);
        }

        // Deixou de ser.
        if (anterior.privado && !atual.privado) {
            for (const lugar of dosJogadores) {
                const quadroLugarEmitirDto: QuadroLugarEmitirDto = {
                    lugar: lugar,
                };

                this.quadroPropagacaoService.emitirLugar(quadroLugarEmitirDto);

                const quadroLugarFiosEmitirDto: QuadroLugarFiosEmitirDto = {
                    lugarId: lugar.id,
                };

                await this.quadroPropagacaoService.emitirFiosDoLugar(quadroLugarFiosEmitirDto);
            }
        }

        // O conteúdo, em cada quadro.
        const quadros = new Set<TipoQuadroEnum>();

        quadros.add(atual.quadroOrigem);

        for (const lugar of lugares) {
            quadros.add(lugar.quadro);
        }

        for (const quadro of quadros) {
            const quadroNotaEmitirDto: QuadroNotaEmitirDto = {
                nota: atual,
                quadro: quadro,
                acao: dto.acao,
            };

            this.quadroPropagacaoService.emitirNota(quadroNotaEmitirDto);
        }
    }

    // ── Permissão e validação ──────────────────────────────────────────────────

    private exigirEscrita(dto: QuadroContextoDto): void {
        if (!dto.escreve) {
            throw new UnauthorizedAccessException();
        }
    }

    private exigirEscritaNoQuadro(dto: QuadroEscritaExigirDto): void {
        if (!dto.contexto.escreve || dto.contexto.quadroProprio !== dto.quadro) {
            throw new UnauthorizedAccessException();
        }
    }

    /**
     * O item existe, é desta campanha e quem pede pode prendê-lo no quadro dele. Devolve a largura do
     * papel. Documento e página são validados pelas services donas.
     */
    private async validarItem(dto: QuadroItemValidarDto, usuarioAtivo: JwtPayload): Promise<number> {
        const contexto = dto.contexto;
        const ehQuadroJogadores = contexto.quadroProprio === TipoQuadroEnum.JOGADOR;
        const quadroIdValidarDto: QuadroIdValidarDto = {
            id: dto.itemId,
        };

        this.validarId(quadroIdValidarDto);

        if (dto.tipoItem === TipoQuadroItemEnum.NOTA) {
            const quadroNotaRecuperarDto: QuadroNotaRecuperarDto = {
                id: dto.itemId,
            };

            const nota = await this.quadroRepository.recuperarNota(quadroNotaRecuperarDto);

            if (
                !nota ||
                nota.campanhaId !== contexto.campanhaId ||
                !podeVerNota(contexto, nota) ||
                (ehQuadroJogadores && nota.quadroOrigem !== TipoQuadroEnum.JOGADOR)
            ) {
                throw new ResourceNotFoundException(NOME_NOTA);
            }

            const larguraNota = QUADRO_LUGAR_LARGURAS.NOTA;

            return larguraNota;
        }

        if (dto.tipoItem === TipoQuadroItemEnum.DOCUMENTO) {
            const documentoRecuperarDto: DocumentoRecuperarDto = {
                id: dto.itemId,
            };

            const documento = await this.documentoService.recuperarDocumento(documentoRecuperarDto, usuarioAtivo);

            if (documento.campanhaId !== contexto.campanhaId || (ehQuadroJogadores && !documento.revelado)) {
                throw new ResourceNotFoundException(NOME_DOCUMENTO);
            }

            const ehImagem = documento.tipo === TipoDocumentoEnum.IMAGEM;
            const larguraDocumento = ehImagem ? QUADRO_LUGAR_LARGURAS.FOTO : QUADRO_LUGAR_LARGURAS.DOCUMENTO;

            return larguraDocumento;
        }

        if (dto.tipoItem === TipoQuadroItemEnum.PAGINA) {
            const paginaCadernoRecuperarDto: PaginaCadernoRecuperarDto = {
                id: dto.itemId,
            };

            const pagina = await this.paginaCadernoService.recuperarPaginaDoQuadro(
                paginaCadernoRecuperarDto,
                usuarioAtivo,
            );
            const privadaDeOutro =
                pagina.tipo === TipoPaginaCadernoEnum.PRIVADA && pagina.usuarioAutorId !== contexto.usuarioId;

            if (pagina.campanhaId !== contexto.campanhaId || (ehQuadroJogadores && privadaDeOutro)) {
                throw new ResourceNotFoundException(NOME_PAGINA);
            }

            const larguraPagina = QUADRO_LUGAR_LARGURAS.PAGINA;

            return larguraPagina;
        }

        throw new BusinessException("Tipo de item inválido");
    }

    private async validarCategoriaDoQuadro(dto: QuadroCategoriaLugarValidarDto): Promise<number | null> {
        if (dto.categoriaId === null || dto.categoriaId === undefined) {
            return null;
        }

        const quadroIdValidarDto: QuadroIdValidarDto = {
            id: dto.categoriaId,
        };

        this.validarId(quadroIdValidarDto);

        const quadroCategoriaRecuperarDto: QuadroCategoriaRecuperarDto = {
            id: dto.categoriaId,
        };

        const categoria = await this.quadroRepository.recuperarCategoria(quadroCategoriaRecuperarDto);

        if (!categoria || categoria.campanhaId !== dto.campanhaId || categoria.quadro !== dto.quadro) {
            throw new BusinessException("A categoria não é deste quadro");
        }

        const categoriaId = categoria.id;

        return categoriaId;
    }

    /** A faixa é uma zona de linha do tempo do mesmo quadro do lugar. */
    private async validarLinhaDoLugar(dto: QuadroLinhaLugarValidarDto): Promise<number | null> {
        if (dto.linhaZonaId === null || dto.linhaZonaId === undefined) {
            return null;
        }

        const quadroIdValidarDto: QuadroIdValidarDto = {
            id: dto.linhaZonaId,
        };

        this.validarId(quadroIdValidarDto);

        const quadroZonaRecuperarDto: QuadroZonaRecuperarDto = {
            id: dto.linhaZonaId,
        };

        const zona = await this.quadroRepository.recuperarZona(quadroZonaRecuperarDto);

        if (
            !zona ||
            zona.campanhaId !== dto.lugar.campanhaId ||
            zona.quadro !== dto.lugar.quadro ||
            zona.tipo !== TipoQuadroZonaEnum.LINHA_DO_TEMPO
        ) {
            throw new BusinessException("Essa linha do tempo não é deste quadro");
        }

        const zonaId = zona.id;

        return zonaId;
    }

    private async validarLimite(dto: QuadroLimiteValidarDto): Promise<void> {
        const [maximo, nome] = LIMITES[dto.recurso];
        const quadroRecursoContarDto: QuadroRecursoContarDto = {
            recurso: dto.recurso,
            campanhaId: dto.campanhaId,
            quadro: dto.quadro,
        };

        if ((await this.quadroRepository.contar(quadroRecursoContarDto)) >= maximo) {
            throw new BusinessException(`O quadro chegou ao limite de ${maximo} ${nome}`);
        }
    }

    private validarId(dto: QuadroIdValidarDto): void {
        if (!Number.isInteger(dto.id) || (dto.id as number) < 1) {
            throw new BusinessException("Identificador inválido");
        }
    }

    private validarTexto(dto: QuadroTextoValidarDto): string {
        const aparado = typeof dto.texto === "string" ? dto.texto.trim() : "";

        if (!aparado) {
            throw new BusinessException(`Informe o ${dto.campo}`);
        }

        if (aparado.length > dto.maximo) {
            throw new BusinessException(`O ${dto.campo} tem no máximo ${dto.maximo} caracteres`);
        }

        return aparado;
    }

    private validarConteudo(dto: QuadroNotaConteudoValidarDto): string {
        const conteudo = dto.conteudoMarkdown;

        if (typeof conteudo !== "string") {
            throw new BusinessException("Texto da nota inválido");
        }

        if (conteudo.length > QUADRO_NOTA_CONTEUDO_MAXIMO) {
            const maximo = QUADRO_NOTA_CONTEUDO_MAXIMO.toLocaleString("pt-BR");

            throw new BusinessException(`O texto da nota tem no máximo ${maximo} caracteres`);
        }

        return conteudo;
    }

    private validarPrivado(dto: QuadroNotaPrivadoValidarDto): boolean {
        const privado = dto.privado;

        if (typeof privado !== "boolean") {
            throw new BusinessException('Informe se a nota é "Só eu vejo"');
        }

        if (privado && dto.quadro === TipoQuadroEnum.MESTRE) {
            throw new BusinessException("A nota do mestre já é só dele");
        }

        return privado;
    }

    private validarPosicao(dto: QuadroPosicaoValidarDto): QuadroPosicaoDto {
        const quadroCoordenadaXValidarDto: QuadroCoordenadaValidarDto = {
            valor: dto.posicaoX,
        };

        const posicaoX = this.validarCoordenada(quadroCoordenadaXValidarDto);
        const quadroCoordenadaYValidarDto: QuadroCoordenadaValidarDto = {
            valor: dto.posicaoY,
        };

        const posicaoY = this.validarCoordenada(quadroCoordenadaYValidarDto);
        const posicao: QuadroPosicaoDto = {
            posicaoX: posicaoX,
            posicaoY: posicaoY,
        };

        return posicao;
    }

    private validarCoordenada(dto: QuadroCoordenadaValidarDto): number {
        const valor = dto.valor;

        if (typeof valor !== "number" || !Number.isFinite(valor)) {
            throw new BusinessException("Posição inválida");
        }

        if (Math.abs(valor) > QUADRO_POSICAO_LIMITE) {
            throw new BusinessException("Posição fora do quadro");
        }

        const arredondado = Math.round(valor);

        return arredondado;
    }

    private validarRotacao(dto: QuadroRotacaoValidarDto): number {
        const valor = dto.rotacao;

        if (valor === undefined || valor === null) {
            return 0;
        }

        if (typeof valor !== "number" || !Number.isFinite(valor) || Math.abs(valor) > QUADRO_ROTACAO_MAXIMA) {
            throw new BusinessException("Rotação inválida");
        }

        return valor;
    }

    /** Rótulo aparado; vazio vira `null`. */
    private validarRotulo(dto: QuadroRotuloValidarDto): string | null {
        const valor = dto.rotulo;

        if (valor === undefined || valor === null) {
            return null;
        }

        if (typeof valor !== "string") {
            throw new BusinessException("Rótulo do fio inválido");
        }

        const aparado = valor.trim();

        if (aparado.length > QUADRO_FIO_ROTULO_MAXIMO) {
            throw new BusinessException(`O rótulo do fio tem no máximo ${QUADRO_FIO_ROTULO_MAXIMO} caracteres`);
        }

        const rotulo = aparado || null;

        return rotulo;
    }

    /** De onde o fio sai: trecho numa página, ponto numa foto, sempre só com os campos do contrato. */
    private validarAncoraOrigem(
        dto: QuadroAncoraOrigemValidarDto,
    ): QuadroAncoraTrechoDto | QuadroAncoraPontoDto | null {
        const ancora = dto.ancora;
        const origem = dto.origem;

        if (ancora === null || ancora === undefined) {
            return null;
        }

        if (ancora.tipo === QuadroAncoraTipoEnum.PONTO) {
            if (origem.documento?.tipo !== TipoDocumentoEnum.IMAGEM) {
                throw new BusinessException("Só o fio que sai de uma foto parte de um ponto");
            }

            const quadroPontoValidarDto: QuadroPontoValidarDto = {
                ancora: ancora,
            };

            const ponto = this.validarPonto(quadroPontoValidarDto);

            return ponto;
        }

        if (origem.tipoItem !== TipoQuadroItemEnum.PAGINA) {
            throw new BusinessException("Só o fio que sai de uma página parte de um trecho");
        }

        if (ancora.tipo !== QuadroAncoraTipoEnum.TRECHO || !validarQuadroAncora(ancora)) {
            throw new BusinessException("Trecho inválido");
        }

        // Também barra a aba antiga, que citaria um texto já apagado.
        if (!citacaoPresenteNoMarkdown(ancora.citacao, origem.pagina?.conteudoMarkdown ?? "")) {
            throw new BusinessException("Esse trecho não está mais na página");
        }

        const citacao = normalizarTrecho(ancora.citacao);
        const trecho: QuadroAncoraTrechoDto = {
            tipo: QuadroAncoraTipoEnum.TRECHO,
            citacao: citacao,
            indiceBloco: ancora.indiceBloco,
        };

        return trecho;
    }

    private validarPonto(dto: QuadroPontoValidarDto): QuadroAncoraPontoDto {
        const ancora = dto.ancora;

        if (!validarQuadroAncora(ancora)) {
            throw new BusinessException("Ponto inválido");
        }

        const ponto: QuadroAncoraPontoDto = {
            tipo: QuadroAncoraTipoEnum.PONTO,
            x: ancora.x,
            y: ancora.y,
            rotulo: ancora.rotulo?.trim() || null,
        };

        return ponto;
    }

    /** Remarcar e renomear o ponto: só num fio que já sai de um, para não trocar o tipo da âncora. */
    private validarPontoNovo(dto: QuadroPontoNovoValidarDto): QuadroAncoraPontoDto {
        const temPonto = dto.fio.ancoraOrigem?.tipo === QuadroAncoraTipoEnum.PONTO;

        if (!temPonto || dto.ancora.tipo !== QuadroAncoraTipoEnum.PONTO) {
            throw new BusinessException("Esse fio não sai de um ponto");
        }

        const quadroPontoValidarDto: QuadroPontoValidarDto = {
            ancora: dto.ancora,
        };

        const ponto = this.validarPonto(quadroPontoValidarDto);

        return ponto;
    }

    private validarLarguraZona(dto: QuadroZonaLarguraValidarDto): number | null {
        const valor = dto.largura;

        if (valor === undefined || valor === null) {
            return null;
        }

        if (
            !Number.isInteger(valor) ||
            (valor as number) < QUADRO_ZONA_LARGURA_MINIMA ||
            (valor as number) > QUADRO_ZONA_LARGURA_MAXIMA
        ) {
            throw new BusinessException("Largura da zona inválida");
        }

        const largura = valor as number;

        return largura;
    }

    private validarCor(dto: QuadroCorValidarDto): void {
        const cores = Object.values(TipoQuadroCategoriaCorEnum) as unknown[];

        if (!cores.includes(dto.cor)) {
            throw new BusinessException("Cor de categoria inválida");
        }
    }

    private projetarZona(zona: QuadroZonaInternoRecuperadaDto): QuadroZonaDto {
        const projetada: QuadroZonaDto = {
            id: zona.id,
            tipo: zona.tipo,
            nome: zona.nome,
            posicaoX: zona.posicaoX,
            posicaoY: zona.posicaoY,
            largura: zona.largura,
        };

        return projetada;
    }

    private projetarCategoria(categoria: QuadroCategoriaInternoRecuperadaDto): QuadroCategoriaDto {
        const projetada: QuadroCategoriaDto = {
            id: categoria.id,
            nome: categoria.nome,
            cor: categoria.cor,
            ordem: categoria.ordem,
        };

        return projetada;
    }
}
