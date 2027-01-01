import { Injectable } from "@nestjs/common";
import type {
    QuadroAcaoDto,
    QuadroAudienciaInternoDto,
    QuadroCategoriaDto,
    QuadroCategoriaEmitirDto,
    QuadroCategoriaEventoDto,
    QuadroDocumentoLugaresListarDto,
    QuadroDocumentoOcultarDto,
    QuadroDocumentoReveladoAnunciarDto,
    QuadroFioAncoraInternoAlterarDto,
    QuadroFioEmitirDto,
    QuadroFioEventoDto,
    QuadroFioInternoRecuperadoDto,
    QuadroInternoListarDto,
    QuadroItemEventoDto,
    QuadroItemInternoListarDto,
    QuadroItemPrivadoAvisarDto,
    QuadroLugarEmitirDto,
    QuadroLugarEventoDto,
    QuadroLugarFiosEmitirDto,
    QuadroLugarFiosListarDto,
    QuadroLugarInternoCriarDto,
    QuadroLugarInternoRecuperadoDto,
    QuadroLugarRecuperarDto,
    QuadroLugaresRecolherDto,
    QuadroNotaEmitirDto,
    QuadroPaginaAnunciarDto,
    QuadroPaginaCitacoesLimparDto,
    QuadroPaginaCompartilharDto,
    QuadroPaginaEmitirDto,
    QuadroPaginaInternoRecuperadaDto,
    QuadroPaginaInternoRecuperarDto,
    QuadroPaginaLugaresListarDto,
    QuadroPaginaNovaGravadaDto,
    QuadroPaginaNovaGravarDto,
    QuadroPaginaNovaPrenderDto,
    QuadroPaginaPrivarDto,
    QuadroRemocaoEmitirDto,
    QuadroRemocaoEventoDto,
    QuadroRemocaoPreparadaDto,
    QuadroRemovidosDto,
    QuadroRemovidosEmitirDto,
    QuadroRemovidosGrupoDto,
    QuadroRemovidosGrupoRecuperarDto,
    QuadroTravarDto,
    QuadroZonaDto,
    QuadroZonaEmitirDto,
    QuadroZonaEventoDto,
    QuadroZonaInternoCriarDto,
    QuadroZonaRecuperarDto,
} from "@contratados-rpg/shared/dtos/quadro";
import { QuadroAncoraTipoEnum, TipoQuadroEnum, TipoQuadroItemEnum, TipoQuadroZonaEnum } from "@contratados-rpg/shared/enums";
import { citacaoPresenteNoMarkdown, QUADRO_LUGAR_LARGURAS } from "@contratados-rpg/shared/validators";
import { CampanhaGateway } from "../../../core/gateway/campanha.gateway";
import { TransactionService } from "../../../database/transaction.service";
import { Transactional } from "../../../database/transactional.decorator";
import { escolherCasaDaGrade, posicionarZonaDoCaderno, QUADRO_ZONA_DO_CADERNO } from "../quadro-pagina-grade";
import {
    audienciaDaNota,
    audienciaDaPagina,
    audienciaDoFio,
    audienciaDoLugar,
    audienciaDoQuadro,
    projetarFio,
    projetarLugar,
    projetarNota,
    projetarPagina,
} from "../quadro-visibilidade";
import { QuadroRepository } from "../repositories/quadro.repository";

/** A segunda fase da remoção de um item, que quem o excluiu executa depois. */
type ConclusaoRemocao = (acao?: QuadroAcaoDto) => Promise<void>;

/** O autor da ponta privada que não é `autorId`, se houver. */
function recuperarOutroAutor(fio: QuadroFioInternoRecuperadoDto, autorId: number): number | null {
    for (const autor of [fio.origemPrivadoAutorId, fio.destinoPrivadoAutorId]) {
        if (autor !== null && autor !== autorId) {
            return autor;
        }
    }

    return null;
}

function ehZonaDoCaderno(zona: { nome: string }): boolean {
    const ehDoCaderno = zona.nome === QUADRO_ZONA_DO_CADERNO;

    return ehDoCaderno;
}

/**
 * Eventos do quadro e os ganchos de quem muda um item fora dele. Fica separado da `QuadroService` para
 * a `DocumentoService` e a `PaginaCadernoService` o chamarem sem dependência circular: este serviço
 * não conhece nenhuma das duas.
 *
 * Todo evento sai depois da gravação, para a audiência que a privacidade permite. A `acao`, quando
 * vem, diz quem fez o quê (linha "No quadro"); o que muda por privacidade ou por fora sai sem ela. A
 * remoção de um item é em duas fases (`prepararRemocaoItem`): lê antes, enquanto a privacidade do item
 * ainda se sabe, e apaga e emite depois que o dono do item o excluiu.
 */
@Injectable()
export class QuadroPropagacaoService {
    constructor(
        private readonly quadroRepository: QuadroRepository,
        private readonly transactionService: TransactionService,
        private readonly campanhaGateway: CampanhaGateway,
    ) {}

    // ── Ganchos ────────────────────────────────────────────────────────────────

    /** Documento ocultado: os lugares dele somem do quadro dos jogadores, só com ids. */
    async ocultarDocumento(dto: QuadroDocumentoOcultarDto): Promise<void> {
        // Os lugares que a mesa via.
        const quadroDocumentoLugaresListarDto: QuadroDocumentoLugaresListarDto = {
            documentoId: dto.documentoId,
        };

        const lugares = await this.listarLugaresDosJogadores(quadroDocumentoLugaresListarDto);
        const quadroLugaresRecolherDto: QuadroLugaresRecolherDto = {
            lugares: lugares,
        };

        const removidos = await this.recolher(quadroLugaresRecolherDto);

        // Estes acabaram de ser ocultados: quem os via precisa saber que saíram.
        const recemOcultados = new Set<number>();

        for (const lugar of removidos.lugares) {
            recemOcultados.add(lugar.id);
        }

        const quadroRemovidosEmitirDto: QuadroRemovidosEmitirDto = {
            lugares: removidos.lugares,
            fios: removidos.fios,
            recemOcultados: recemOcultados,
        };

        this.emitirRemovidos(quadroRemovidosEmitirDto);
    }

    /** Documento revelado de novo: os lugares voltam, na mesma posição, com os fios visíveis. */
    async revelarDocumento(dto: QuadroDocumentoReveladoAnunciarDto): Promise<void> {
        const quadroDocumentoLugaresListarDto: QuadroDocumentoLugaresListarDto = {
            documentoId: dto.documentoId,
        };

        const lugares = await this.listarLugaresDosJogadores(quadroDocumentoLugaresListarDto);

        for (const lugar of lugares) {
            const quadroLugarEmitirDto: QuadroLugarEmitirDto = {
                lugar: lugar,
            };

            this.emitirLugar(quadroLugarEmitirDto);

            const quadroLugarFiosEmitirDto: QuadroLugarFiosEmitirDto = {
                lugarId: lugar.id,
            };

            await this.emitirFiosDoLugar(quadroLugarFiosEmitirDto);
        }
    }

    /** Chame antes de excluir o item e execute o retorno depois: apaga e avisa quem via. */
    async prepararRemocaoItem(dto: QuadroItemInternoListarDto): Promise<ConclusaoRemocao> {
        // O que o item tem nos dois quadros.
        const lugares = await this.quadroRepository.listarLugaresDoItem(dto);
        const quadroLugaresRecolherDto: QuadroLugaresRecolherDto = {
            lugares: lugares,
        };

        const removidos = await this.recolher(quadroLugaresRecolherDto);

        // A página pode estar solta: o quadro onde mora precisa saber que ela deixou de existir.
        let pagina: QuadroPaginaInternoRecuperadaDto | null = null;

        if (dto.tipoItem === TipoQuadroItemEnum.PAGINA) {
            const quadroPaginaInternoRecuperarDto: QuadroPaginaInternoRecuperarDto = {
                id: dto.itemId,
            };

            pagina = await this.quadroRepository.recuperarPagina(quadroPaginaInternoRecuperarDto);
        }

        const quadroRemocaoPreparadaDto: QuadroRemocaoPreparadaDto = {
            tipoItem: dto.tipoItem,
            itemId: dto.itemId,
            lugares: removidos.lugares,
            fios: removidos.fios,
            pagina: pagina,
        };

        const concluir = this.concluirRemocaoItem.bind(this, quadroRemocaoPreparadaDto) as ConclusaoRemocao;

        return concluir;
    }

    /**
     * Página criada fora do quadro, pelo Caderno: ganha lugar na zona "Do Caderno" do quadro onde
     * mora. O limite de lugares não vale aqui, porque a página já existe. A zona só nasce por uma
     * página que o quadro inteiro vê: criada por uma "Só eu vejo", denunciaria a existência dela.
     */
    async prenderPaginaNova(dto: QuadroPaginaNovaPrenderDto): Promise<void> {
        const quadroPaginaInternoRecuperarDto: QuadroPaginaInternoRecuperarDto = {
            id: dto.paginaId,
        };

        const pagina = await this.quadroRepository.recuperarPagina(quadroPaginaInternoRecuperarDto);

        if (!pagina) {
            return;
        }

        const quadroPaginaNovaGravarDto: QuadroPaginaNovaGravarDto = {
            campanhaId: pagina.campanhaId,
            quadro: pagina.quadroOrigem,
            paginaId: pagina.id,
            privado: pagina.privado,
            usuarioId: dto.usuarioId,
        };

        const gravada = await this.gravarPaginaNova(quadroPaginaNovaGravarDto);

        // A zona primeiro, se nasceu agora.
        if (gravada.zonaId !== null) {
            const quadroZonaRecuperarDto: QuadroZonaRecuperarDto = {
                id: gravada.zonaId,
            };

            const zona = await this.quadroRepository.recuperarZona(quadroZonaRecuperarDto);

            if (zona) {
                const quadroZonaEmitirDto: QuadroZonaEmitirDto = {
                    zona: zona,
                };

                this.emitirZona(quadroZonaEmitirDto);
            }
        }

        if (gravada.lugarId === null) {
            return;
        }

        const quadroLugarRecuperarDto: QuadroLugarRecuperarDto = {
            id: gravada.lugarId,
        };

        const lugar = await this.quadroRepository.recuperarLugar(quadroLugarRecuperarDto);

        if (lugar) {
            const quadroLugarEmitirDto: QuadroLugarEmitirDto = {
                lugar: lugar,
            };

            this.emitirLugar(quadroLugarEmitirDto);
        }
    }

    /** O conteúdo, ou quem a vê, mudou: vai a cada lugar dela, e ao quadro onde mora se está solta. */
    async anunciarPagina(dto: QuadroPaginaAnunciarDto): Promise<void> {
        const quadroPaginaInternoRecuperarDto: QuadroPaginaInternoRecuperarDto = {
            id: dto.paginaId,
        };

        const pagina = await this.quadroRepository.recuperarPagina(quadroPaginaInternoRecuperarDto);

        if (!pagina) {
            return;
        }

        const quadroPaginaLugaresListarDto: QuadroPaginaLugaresListarDto = {
            paginaId: dto.paginaId,
        };

        const lugares = await this.listarLugaresDaPagina(quadroPaginaLugaresListarDto);
        let presaOndeMora = false;

        for (const lugar of lugares) {
            const quadroLugarEmitirDto: QuadroLugarEmitirDto = {
                lugar: lugar,
            };

            this.emitirLugar(quadroLugarEmitirDto);
            presaOndeMora = presaOndeMora || lugar.quadro === pagina.quadroOrigem;
        }

        if (!presaOndeMora) {
            const quadroPaginaEmitirDto: QuadroPaginaEmitirDto = {
                pagina: pagina,
            };

            this.emitirPagina(quadroPaginaEmitirDto);
        }
    }

    /** A página do esquadrão acabou de virar "Só eu vejo" de `autorId`. */
    async privarPagina(dto: QuadroPaginaPrivarDto): Promise<void> {
        const quadroPaginaInternoRecuperarDto: QuadroPaginaInternoRecuperarDto = {
            id: dto.paginaId,
        };

        const pagina = await this.quadroRepository.recuperarPagina(quadroPaginaInternoRecuperarDto);

        if (!pagina) {
            return;
        }

        // Os demais jogadores perdem o lugar.
        const quadroPaginaLugaresListarDto: QuadroPaginaLugaresListarDto = {
            paginaId: dto.paginaId,
        };

        const lugares = await this.listarLugaresDaPagina(quadroPaginaLugaresListarDto);
        const dosJogadores: QuadroLugarInternoRecuperadoDto[] = [];

        for (const lugar of lugares) {
            if (lugar.quadro === TipoQuadroEnum.JOGADOR) {
                dosJogadores.push(lugar);
            }
        }

        const quadroItemPrivadoAvisarDto: QuadroItemPrivadoAvisarDto = {
            campanhaId: pagina.campanhaId,
            autorId: dto.autorId,
            lugares: dosJogadores,
            paginaIds: [dto.paginaId],
        };

        await this.avisarItemPrivado(quadroItemPrivadoAvisarDto);

        // Autor e mestre continuam com ela.
        const quadroPaginaAnunciarDto: QuadroPaginaAnunciarDto = {
            paginaId: dto.paginaId,
        };

        await this.anunciarPagina(quadroPaginaAnunciarDto);
    }

    /**
     * Antes de uma página privada passar ao esquadrão: a citação que já não está escrita nela sai do
     * fio, para não levar a outros um texto que o autor apagou enquanto só ele via.
     */
    async limparCitacoesAusentes(dto: QuadroPaginaCitacoesLimparDto): Promise<void> {
        const quadroPaginaLugaresListarDto: QuadroPaginaLugaresListarDto = {
            paginaId: dto.paginaId,
        };

        const lugares = await this.listarLugaresDaPagina(quadroPaginaLugaresListarDto);

        for (const lugar of lugares) {
            const quadroLugarFiosListarDto: QuadroLugarFiosListarDto = {
                lugarId: lugar.id,
            };

            const fios = await this.quadroRepository.listarFiosDoLugar(quadroLugarFiosListarDto);

            for (const fio of fios) {
                const ancora = fio.ancoraOrigem;

                if (fio.lugarOrigemId !== lugar.id || ancora?.tipo !== QuadroAncoraTipoEnum.TRECHO) {
                    continue;
                }

                if (!ancora.citacao || citacaoPresenteNoMarkdown(ancora.citacao, dto.conteudoMarkdown)) {
                    continue;
                }

                const ancoraSemCitacao = {
                    tipo: ancora.tipo,
                    citacao: "",
                    indiceBloco: ancora.indiceBloco,
                };

                const quadroFioAncoraInternoAlterarDto: QuadroFioAncoraInternoAlterarDto = {
                    id: fio.id,
                    ancoraOrigem: ancoraSemCitacao,
                };

                await this.quadroRepository.alterarAncoraDoFio(quadroFioAncoraInternoAlterarDto);
            }
        }
    }

    /** A página privada passou ao esquadrão: volta a quem não a via, com os fios. */
    async compartilharPagina(dto: QuadroPaginaCompartilharDto): Promise<void> {
        const quadroPaginaAnunciarDto: QuadroPaginaAnunciarDto = {
            paginaId: dto.paginaId,
        };

        await this.anunciarPagina(quadroPaginaAnunciarDto);

        // No quadro do mestre também: a citação apagada precisa sumir de lá sem recarregar.
        const quadroPaginaLugaresListarDto: QuadroPaginaLugaresListarDto = {
            paginaId: dto.paginaId,
        };

        const lugares = await this.listarLugaresDaPagina(quadroPaginaLugaresListarDto);

        for (const lugar of lugares) {
            const quadroLugarFiosEmitirDto: QuadroLugarFiosEmitirDto = {
                lugarId: lugar.id,
            };

            await this.emitirFiosDoLugar(quadroLugarFiosEmitirDto);
        }
    }

    /**
     * Um item acabou de virar "Só eu vejo": os demais perdem o lugar. Cada fio vai só a quem o via: o
     * que já tocava o item privado de outro jogador era só dele, e do mestre, que continua vendo.
     */
    async avisarItemPrivado(dto: QuadroItemPrivadoAvisarDto): Promise<void> {
        const quadroLugaresRecolherDto: QuadroLugaresRecolherDto = {
            lugares: dto.lugares,
        };

        const removidos = await this.recolher(quadroLugaresRecolherDto);
        const visiveis: QuadroFioInternoRecuperadoDto[] = [];
        const semOutroAutor: number[] = [];

        for (const fio of removidos.fios) {
            if (fio.origemOculta || fio.destinoOculta) {
                continue;
            }

            visiveis.push(fio);

            if (recuperarOutroAutor(fio, dto.autorId) === null) {
                semOutroAutor.push(fio.id);
            }
        }

        // A mesa perde os lugares e os fios que só dependiam deste item.
        const lugarIds: number[] = [];

        for (const lugar of dto.lugares) {
            lugarIds.push(lugar.id);
        }

        const audiencia: QuadroAudienciaInternoDto = {
            alvo: "JOGADORES_EXCETO_AUTOR",
            usuarioAutorId: dto.autorId,
        };

        const quadroRemocaoEmitirDto: QuadroRemocaoEmitirDto = {
            campanhaId: dto.campanhaId,
            quadro: TipoQuadroEnum.JOGADOR,
            lugarIds: lugarIds,
            fioIds: semOutroAutor,
            notaIds: dto.notaIds,
            paginaIds: dto.paginaIds,
            audiencia: audiencia,
        };

        this.emitirRemocao(quadroRemocaoEmitirDto);

        // O fio que tocava o item privado de outro jogador sai só para ele.
        for (const fio of visiveis) {
            const usuarioId = recuperarOutroAutor(fio, dto.autorId);

            if (usuarioId === null) {
                continue;
            }

            const audienciaDoOutro: QuadroAudienciaInternoDto = {
                alvo: "USUARIO",
                usuarioId: usuarioId,
            };

            const quadroFioRemocaoEmitirDto: QuadroRemocaoEmitirDto = {
                campanhaId: dto.campanhaId,
                quadro: TipoQuadroEnum.JOGADOR,
                fioIds: [fio.id],
                audiencia: audienciaDoOutro,
            };

            this.emitirRemocao(quadroFioRemocaoEmitirDto);
        }
    }

    // ── Emissões ───────────────────────────────────────────────────────────────

    emitirLugar(dto: QuadroLugarEmitirDto): void {
        // Documento oculto não é anunciado no quadro dos jogadores.
        const lugar = dto.lugar;

        if (lugar.quadro === TipoQuadroEnum.JOGADOR && lugar.documento?.revelado === false) {
            return;
        }

        const projetado = projetarLugar(lugar);
        const quadroLugarEventoDto: QuadroLugarEventoDto = {
            campanhaId: lugar.campanhaId,
            quadro: lugar.quadro,
            lugar: projetado,
            acao: dto.acao,
        };

        const audiencia = audienciaDoLugar(lugar);

        this.campanhaGateway.emitirQuadro("quadro:lugar-alterado", quadroLugarEventoDto, audiencia);
    }

    emitirFio(dto: QuadroFioEmitirDto): void {
        const projetado = projetarFio(dto.fio);
        const quadroFioEventoDto: QuadroFioEventoDto = {
            campanhaId: dto.fio.campanhaId,
            quadro: dto.fio.quadro,
            fio: projetado,
            acao: dto.acao,
        };

        const audiencia = audienciaDoFio(dto.fio);

        this.campanhaGateway.emitirQuadro("quadro:fio-alterado", quadroFioEventoDto, audiencia);
    }

    /** Os fios de um lugar cujas duas pontas aparecem. */
    async emitirFiosDoLugar(dto: QuadroLugarFiosEmitirDto): Promise<void> {
        const quadroLugarFiosListarDto: QuadroLugarFiosListarDto = {
            lugarId: dto.lugarId,
        };

        const fios = await this.quadroRepository.listarFiosDoLugar(quadroLugarFiosListarDto);

        for (const fio of fios) {
            if (fio.origemOculta || fio.destinoOculta) {
                continue;
            }

            const quadroFioEmitirDto: QuadroFioEmitirDto = {
                fio: fio,
            };

            this.emitirFio(quadroFioEmitirDto);
        }
    }

    emitirNota(dto: QuadroNotaEmitirDto): void {
        const projetada = projetarNota(dto.nota);
        const quadroItemEventoDto: QuadroItemEventoDto = {
            campanhaId: dto.nota.campanhaId,
            quadro: dto.quadro,
            nota: projetada,
            pagina: null,
            acao: dto.acao,
        };

        const audiencia = audienciaDaNota(dto.nota, dto.quadro);

        this.campanhaGateway.emitirQuadro("quadro:item-alterado", quadroItemEventoDto, audiencia);
    }

    /** Página no quadro onde mora. */
    emitirPagina(dto: QuadroPaginaEmitirDto): void {
        const projetada = projetarPagina(dto.pagina);
        const quadroItemEventoDto: QuadroItemEventoDto = {
            campanhaId: dto.pagina.campanhaId,
            quadro: dto.pagina.quadroOrigem,
            nota: null,
            pagina: projetada,
        };

        const audiencia = audienciaDaPagina(dto.pagina);

        this.campanhaGateway.emitirQuadro("quadro:item-alterado", quadroItemEventoDto, audiencia);
    }

    emitirZona(dto: QuadroZonaEmitirDto): void {
        const zona: QuadroZonaDto = {
            id: dto.zona.id,
            tipo: dto.zona.tipo,
            nome: dto.zona.nome,
            posicaoX: dto.zona.posicaoX,
            posicaoY: dto.zona.posicaoY,
            largura: dto.zona.largura,
        };

        const quadroZonaEventoDto: QuadroZonaEventoDto = {
            campanhaId: dto.zona.campanhaId,
            quadro: dto.zona.quadro,
            zona: zona,
            acao: dto.acao,
        };

        const audiencia = audienciaDoQuadro(dto.zona.quadro);

        this.campanhaGateway.emitirQuadro("quadro:zona-alterada", quadroZonaEventoDto, audiencia);
    }

    emitirCategoria(dto: QuadroCategoriaEmitirDto): void {
        const categoria: QuadroCategoriaDto = {
            id: dto.categoria.id,
            nome: dto.categoria.nome,
            cor: dto.categoria.cor,
            ordem: dto.categoria.ordem,
        };

        const quadroCategoriaEventoDto: QuadroCategoriaEventoDto = {
            campanhaId: dto.categoria.campanhaId,
            quadro: dto.categoria.quadro,
            categoria: categoria,
        };

        const audiencia = audienciaDoQuadro(dto.categoria.quadro);

        this.campanhaGateway.emitirQuadro("quadro:categoria-alterada", quadroCategoriaEventoDto, audiencia);
    }

    emitirRemocao(dto: QuadroRemocaoEmitirDto): void {
        const quadroRemocaoEventoDto: QuadroRemocaoEventoDto = {
            campanhaId: dto.campanhaId,
            quadro: dto.quadro,
            lugarIds: dto.lugarIds ?? [],
            fioIds: dto.fioIds ?? [],
            zonaIds: dto.zonaIds ?? [],
            categoriaIds: dto.categoriaIds ?? [],
            notaIds: dto.notaIds ?? [],
            paginaIds: dto.paginaIds ?? [],
            acao: dto.acao,
        };

        const audiencia = dto.audiencia ?? audienciaDoQuadro(dto.quadro);

        this.campanhaGateway.emitirQuadro("quadro:removido", quadroRemocaoEventoDto, audiencia);
    }

    /** Lugares e fios que vão sair, lidos enquanto a privacidade deles ainda se sabe. */
    async recolher(dto: QuadroLugaresRecolherDto): Promise<QuadroRemovidosDto> {
        const fios = new Map<number, QuadroFioInternoRecuperadoDto>();

        for (const lugar of dto.lugares) {
            const quadroLugarFiosListarDto: QuadroLugarFiosListarDto = {
                lugarId: lugar.id,
            };

            const doLugar = await this.quadroRepository.listarFiosDoLugar(quadroLugarFiosListarDto);

            for (const fio of doLugar) {
                fios.set(fio.id, fio);
            }
        }

        const quadroRemovidosDto: QuadroRemovidosDto = {
            lugares: dto.lugares,
            fios: Array.from(fios.values()),
        };

        return quadroRemovidosDto;
    }

    /**
     * Um `quadro:removido` por campanha, quadro e audiência: ninguém recebe id que não via. O que já
     * estava escondido por documento oculto não é anunciado, salvo os `recemOcultados`.
     */
    emitirRemovidos(dto: QuadroRemovidosEmitirDto): void {
        const recemOcultados = dto.recemOcultados ?? new Set<number>();
        const grupos = new Map<string, QuadroRemovidosGrupoDto>();

        // Os lugares.
        for (const lugar of dto.lugares) {
            const oculto = lugar.quadro === TipoQuadroEnum.JOGADOR && lugar.documento?.revelado === false;

            if (oculto && !recemOcultados.has(lugar.id)) {
                continue;
            }

            const audiencia = audienciaDoLugar(lugar);
            const quadroRemovidosGrupoRecuperarDto: QuadroRemovidosGrupoRecuperarDto = {
                campanhaId: lugar.campanhaId,
                quadro: lugar.quadro,
                audiencia: audiencia,
            };

            const grupo = this.recuperarGrupo(grupos, quadroRemovidosGrupoRecuperarDto);

            grupo.lugarIds.push(lugar.id);
        }

        // Os fios.
        for (const fio of dto.fios) {
            const origemEscondida = fio.origemOculta && !recemOcultados.has(fio.lugarOrigemId);
            const destinoEscondido = fio.destinoOculta && !recemOcultados.has(fio.lugarDestinoId);

            if (origemEscondida || destinoEscondido) {
                continue;
            }

            const audiencia = audienciaDoFio(fio);
            const quadroRemovidosGrupoRecuperarDto: QuadroRemovidosGrupoRecuperarDto = {
                campanhaId: fio.campanhaId,
                quadro: fio.quadro,
                audiencia: audiencia,
            };

            const grupo = this.recuperarGrupo(grupos, quadroRemovidosGrupoRecuperarDto);

            grupo.fioIds.push(fio.id);
        }

        // Um aviso por grupo.
        for (const grupo of grupos.values()) {
            const quadroRemocaoEmitirDto: QuadroRemocaoEmitirDto = {
                campanhaId: grupo.campanhaId,
                quadro: grupo.quadro,
                lugarIds: grupo.lugarIds,
                fioIds: grupo.fioIds,
                audiencia: grupo.audiencia,
                acao: dto.acao,
            };

            this.emitirRemocao(quadroRemocaoEmitirDto);
        }
    }

    // ── Apoio ──────────────────────────────────────────────────────────────────

    /** A segunda fase da remoção: apaga lugares e fios nos dois quadros e avisa quem os via. */
    private async concluirRemocaoItem(dto: QuadroRemocaoPreparadaDto, acao?: QuadroAcaoDto): Promise<void> {
        const quadroItemInternoListarDto: QuadroItemInternoListarDto = {
            tipoItem: dto.tipoItem,
            itemId: dto.itemId,
        };

        await this.excluirLugaresDoItem(quadroItemInternoListarDto);

        const quadroRemovidosEmitirDto: QuadroRemovidosEmitirDto = {
            lugares: dto.lugares,
            fios: dto.fios,
            acao: acao,
        };

        this.emitirRemovidos(quadroRemovidosEmitirDto);

        if (dto.pagina) {
            const audiencia = audienciaDaPagina(dto.pagina);
            const quadroRemocaoEmitirDto: QuadroRemocaoEmitirDto = {
                campanhaId: dto.pagina.campanhaId,
                quadro: dto.pagina.quadroOrigem,
                paginaIds: [dto.pagina.id],
                audiencia: audiencia,
            };

            this.emitirRemocao(quadroRemocaoEmitirDto);
        }
    }

    @Transactional()
    private async excluirLugaresDoItem(dto: QuadroItemInternoListarDto): Promise<void> {
        await this.quadroRepository.excluirLugaresDoItem(dto);
    }

    @Transactional()
    private async gravarPaginaNova(dto: QuadroPaginaNovaGravarDto): Promise<QuadroPaginaNovaGravadaDto> {
        // O quadro travado, com o que ele já tem.
        const quadroTravarDto: QuadroTravarDto = {
            campanhaId: dto.campanhaId,
            quadro: dto.quadro,
        };

        await this.quadroRepository.travarQuadro(quadroTravarDto);

        const quadroInternoListarDto: QuadroInternoListarDto = {
            campanhaId: dto.campanhaId,
            quadro: dto.quadro,
        };

        const lugares = await this.quadroRepository.listarLugares(quadroInternoListarDto);
        const zonas = await this.quadroRepository.listarZonas(quadroInternoListarDto);
        const existente = zonas.find(ehZonaDoCaderno);
        const ocupados: { posicaoX: number; posicaoY: number }[] = [];

        for (const lugar of lugares) {
            ocupados.push(lugar);
        }

        for (const zona of zonas) {
            ocupados.push(zona);
        }

        // A zona "Do Caderno", se ainda não há e a página pode criá-la.
        const posicaoZona = existente ?? posicionarZonaDoCaderno(ocupados);
        const podeCriarZona = dto.quadro === TipoQuadroEnum.MESTRE || !dto.privado;
        let zonaId: number | null = null;

        if (!existente && podeCriarZona) {
            const quadroZonaInternoCriarDto: QuadroZonaInternoCriarDto = {
                campanhaId: dto.campanhaId,
                quadro: dto.quadro,
                tipo: TipoQuadroZonaEnum.REGIAO,
                nome: QUADRO_ZONA_DO_CADERNO,
                posicaoX: posicaoZona.posicaoX,
                posicaoY: posicaoZona.posicaoY,
                largura: null,
            };

            zonaId = await this.quadroRepository.criarZona(quadroZonaInternoCriarDto);
        }

        // E o lugar na primeira casa livre.
        const casa = escolherCasaDaGrade(posicaoZona, lugares);
        const quadroLugarInternoCriarDto: QuadroLugarInternoCriarDto = {
            campanhaId: dto.campanhaId,
            quadro: dto.quadro,
            tipoItem: TipoQuadroItemEnum.PAGINA,
            itemId: dto.paginaId,
            posicaoX: casa.posicaoX,
            posicaoY: casa.posicaoY,
            largura: QUADRO_LUGAR_LARGURAS.PAGINA,
            rotacao: 0,
            categoriaId: null,
            usuarioAutorId: dto.usuarioId,
        };

        const lugarId = await this.quadroRepository.criarLugar(quadroLugarInternoCriarDto);
        const quadroPaginaNovaGravadaDto: QuadroPaginaNovaGravadaDto = {
            zonaId: zonaId,
            lugarId: lugarId,
        };

        return quadroPaginaNovaGravadaDto;
    }

    private recuperarGrupo(
        grupos: Map<string, QuadroRemovidosGrupoDto>,
        dto: QuadroRemovidosGrupoRecuperarDto,
    ): QuadroRemovidosGrupoDto {
        const chave = JSON.stringify([dto.campanhaId, dto.quadro, dto.audiencia]);
        const existente = grupos.get(chave);

        if (existente) {
            return existente;
        }

        const grupo: QuadroRemovidosGrupoDto = {
            campanhaId: dto.campanhaId,
            quadro: dto.quadro,
            audiencia: dto.audiencia,
            lugarIds: [],
            fioIds: [],
        };

        grupos.set(chave, grupo);

        return grupo;
    }

    private listarLugaresDaPagina(dto: QuadroPaginaLugaresListarDto): Promise<QuadroLugarInternoRecuperadoDto[]> {
        const quadroItemInternoListarDto: QuadroItemInternoListarDto = {
            tipoItem: TipoQuadroItemEnum.PAGINA,
            itemId: dto.paginaId,
        };

        const lugares = this.quadroRepository.listarLugaresDoItem(quadroItemInternoListarDto);

        return lugares;
    }

    private async listarLugaresDosJogadores(
        dto: QuadroDocumentoLugaresListarDto,
    ): Promise<QuadroLugarInternoRecuperadoDto[]> {
        const quadroItemInternoListarDto: QuadroItemInternoListarDto = {
            tipoItem: TipoQuadroItemEnum.DOCUMENTO,
            itemId: dto.documentoId,
        };

        const todos = await this.quadroRepository.listarLugaresDoItem(quadroItemInternoListarDto);
        const lugares: QuadroLugarInternoRecuperadoDto[] = [];

        for (const lugar of todos) {
            if (lugar.quadro === TipoQuadroEnum.JOGADOR) {
                lugares.push(lugar);
            }
        }

        return lugares;
    }
}
