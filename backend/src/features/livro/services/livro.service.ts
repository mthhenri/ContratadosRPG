import { Injectable } from "@nestjs/common";
import type {
    LivroCodigoRecuperarDto,
    LivroFotografiaMontarDto,
    LivroFotografiaVisivelRecuperarDto,
    LivroLeituraDto,
    LivroLeituraRecuperarDto,
    LivroListarDto,
    LivroMudancaPublicadaDto,
    LivroMudancasPublicadasDto,
    LivroMudancasPublicadasRecuperarDto,
    LivroPecaDto,
    LivroPendenciaDto,
    LivroPublicacaoDoLivroRecuperarDto,
    LivroPublicacaoResumoDto,
    LivroPublicadoDto,
    LivroPublicarDto,
    LivroResumoDto,
    LivroVersaoAtualRecuperarDto,
    LivroVersaoConteudoDto,
    LivroVersaoInternoCriarDto,
    LivroVersaoPorCodigoRecuperarDto,
    LivroVersaoRecuperadaDto,
    LivroVersaoRecuperarDto,
    LivroVersaoResumoDto,
    LivroVersoesListarDto,
    RegraPecaAncorasAntigasListarDto,
    RegraPecaArvoreItemDto,
    RegraPecaArvoreListarDto,
} from "@contratados-rpg/shared/dtos/livro";
import { LIVRO_FORMATO_ATUAL } from "@contratados-rpg/shared/dtos/livro";
import {
    LivroPendenciaCodigoEnum,
    LivroPendenciaGravidadeEnum,
    TipoLivroVersaoSituacaoEnum,
    TipoUsuarioEnum,
} from "@contratados-rpg/shared/enums";
import { validarArvoreLivro } from "@contratados-rpg/shared/livro";
import {
    BusinessException,
    ResourceNotFoundException,
    UnauthorizedAccessException,
} from "../../../core/exceptions";
import { TransactionService } from "../../../database/transaction.service";
import { Transactional } from "../../../database/transactional.decorator";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { LivroRepository } from "../repositories/livro.repository";
import { LivroVersaoRepository } from "../repositories/livro-versao.repository";
import { RegraPecaRepository } from "../repositories/regra-peca.repository";
import { montarMudancasPublicadas } from "../utils/livro-mudancas-publicadas.util";

const PAPEIS_QUE_VEEM_RASCUNHO: readonly (TipoUsuarioEnum | null)[] = [TipoUsuarioEnum.TESTER, TipoUsuarioEnum.ADMIN];

const LIVRO = "Livro";
const VERSAO_DO_LIVRO = "Versão do livro";
const VERSAO_PUBLICADA_DO_LIVRO = "Versão publicada do livro";
const PUBLICACAO_DO_LIVRO = "Publicação do livro";
const PUBLICACAO_DE_ORIGEM = "Publicação de origem";
const TIPO_LINK_INTERNO = "link-interno";

type Registro = Record<string, unknown>;

/** Acrescenta a `ancora` atual do destino a cada link interno (resolvido por `identificador`). */
function resolverLinks(valor: unknown, ancoraPorIdentificador: ReadonlyMap<string, string | null>): unknown {
    if (Array.isArray(valor)) {
        const itens: unknown[] = [];

        for (const item of valor) {
            const resolvido = resolverLinks(item, ancoraPorIdentificador);

            itens.push(resolvido);
        }

        return itens;
    }

    if (typeof valor !== "object" || valor === null) {
        return valor;
    }

    const registro = valor as Registro;

    if (registro["tipo"] === TIPO_LINK_INTERNO && typeof registro["identificador"] === "string") {
        const ancora = ancoraPorIdentificador.get(registro["identificador"]);

        const link: Registro = {};

        Object.assign(link, registro);

        // Destino sem âncora (ou inexistente) fica sem âncora: o validador acusa o link.
        link["ancora"] = ancora ?? "";

        return link;
    }

    const entradas: [string, unknown][] = [];

    for (const [chave, conteudo] of Object.entries(registro)) {
        const resolvido = resolverLinks(conteudo, ancoraPorIdentificador);

        entradas.push([chave, resolvido]);
    }

    const resultado: Registro = Object.fromEntries(entradas);

    return resultado;
}

/** Os filhos de um pai montados como peças da fotografia, com os links resolvidos. */
function montarPecas(
    pecaPaiId: number | null,
    filhasPorPai: ReadonlyMap<number | null, readonly RegraPecaArvoreItemDto[]>,
    ancoraPorIdentificador: ReadonlyMap<string, string | null>,
): LivroPecaDto[] {
    const pecas: LivroPecaDto[] = [];

    for (const peca of filhasPorPai.get(pecaPaiId) ?? []) {
        const dados = resolverLinks(peca.dados, ancoraPorIdentificador) as LivroPecaDto["dados"];

        const filhos = montarPecas(peca.id, filhasPorPai, ancoraPorIdentificador);

        const livroPecaDto: LivroPecaDto = {
            identificador: peca.identificador,
            ancora: peca.ancora,
            tipo: peca.tipo,
            ordem: peca.ordem,
            dados: dados,
            filhos: filhos,
        };

        pecas.push(livroPecaDto);
    }

    return pecas;
}

/** A mais recente primeiro; no mesmo instante, a de maior id. */
function compararPublicacoes(primeira: LivroVersaoResumoDto, segunda: LivroVersaoResumoDto): number {
    const ordem = segunda.publicacaoData.localeCompare(primeira.publicacaoData) || segunda.id - primeira.id;

    return ordem;
}

function identificadorDaVersao(versao: LivroVersaoResumoDto): number {
    const id = versao.id;

    return id;
}

function resumirPublicacao(versao: LivroVersaoResumoDto): LivroPublicacaoResumoDto {
    const livroPublicacaoResumoDto: LivroPublicacaoResumoDto = {
        id: versao.id,
        numero: versao.numero,
        publicacaoData: versao.publicacaoData,
        nota: versao.nota,
    };

    return livroPublicacaoResumoDto;
}

/** O mesmo link quebrado é acusado nos dois modos; a chave é a peça mais o texto do link. */
function chaveDoLink(pendencia: LivroPendenciaDto): string {
    const texto = /"(.*?)"/.exec(pendencia.mensagem)?.[1] ?? pendencia.mensagem;

    const chave = `${pendencia.identificador}|${texto}`;

    return chave;
}

/** Pendências da árvore como cópia de trabalho e como fotografia (link sem âncora). */
function conferirPendencias(conteudo: LivroVersaoConteudoDto): LivroPendenciaDto[] {
    const arvoreDeTrabalho: Parameters<typeof validarArvoreLivro>[0] = {
        pecas: conteudo.pecas,
        modo: "trabalho",
    };

    const pendencias = validarArvoreLivro(arvoreDeTrabalho);

    const jaAcusados = new Set<string>();

    for (const pendencia of pendencias) {
        if (pendencia.codigo === LivroPendenciaCodigoEnum.LINK_INEXISTENTE) {
            const chave = chaveDoLink(pendencia);

            jaAcusados.add(chave);
        }
    }

    const arvoreFotografada: Parameters<typeof validarArvoreLivro>[0] = {
        pecas: conteudo.pecas,
        modo: "fotografia",
    };

    for (const pendencia of validarArvoreLivro(arvoreFotografada)) {
        const chave = chaveDoLink(pendencia);

        if (pendencia.codigo === LivroPendenciaCodigoEnum.LINK_INEXISTENTE && !jaAcusados.has(chave)) {
            pendencias.push(pendencia);
        }
    }

    return pendencias;
}

/**
 * Livros de regras (m11-04): monta a fotografia da cópia de trabalho, publica rascunho ou versão
 * (só `ADMIN`) e entrega ao leitor a fotografia que o papel pode ver — visitante e `NORMAL` leem a
 * publicada; `TESTER` e `ADMIN` leem a mais recente entre rascunho e publicada. A permissão vive
 * aqui, nunca na controller.
 */
@Injectable()
export class LivroService {
    constructor(
        private readonly livroRepository: LivroRepository,
        private readonly regraPecaRepository: RegraPecaRepository,
        private readonly livroVersaoRepository: LivroVersaoRepository,
        private readonly transactionService: TransactionService,
    ) {}

    /** Livros com fotografia visível ao papel. */
    async listarLivros(dto: LivroListarDto): Promise<LivroResumoDto[]> {
        // Todos os livros.
        const livros = await this.livroRepository.listarLivros();

        // Ficam os que têm fotografia visível ao papel.
        const visiveis: LivroResumoDto[] = [];

        for (const livro of livros) {
            const livroFotografiaVisivelRecuperarDto: LivroFotografiaVisivelRecuperarDto = {
                livroId: livro.id,
                tipoUsuario: dto.tipoUsuario,
            };

            const leitura = await this.recuperarFotografiaVisivel(livroFotografiaVisivelRecuperarDto);

            if (leitura) {
                visiveis.push(livro);
            }
        }

        return visiveis;
    }

    /** A fotografia que o papel vê do livro; 404 quando nada foi publicado para ele. */
    async recuperarLivro(dto: LivroLeituraRecuperarDto): Promise<LivroLeituraDto> {
        // O livro, que tem de existir.
        const livroCodigoRecuperarDto: LivroCodigoRecuperarDto = {
            codigo: dto.codigo,
        };

        const livro = await this.recuperarLivroExistente(livroCodigoRecuperarDto);

        // A fotografia que o papel pode ver.
        const livroFotografiaVisivelRecuperarDto: LivroFotografiaVisivelRecuperarDto = {
            livroId: livro.id,
            tipoUsuario: dto.tipoUsuario,
        };

        const versao = await this.recuperarFotografiaVisivel(livroFotografiaVisivelRecuperarDto);

        if (!versao) {
            throw new ResourceNotFoundException(VERSAO_PUBLICADA_DO_LIVRO);
        }

        // A leitura montada.
        const livroLeituraDto: LivroLeituraDto = {
            codigo: livro.codigo,
            titulo: livro.titulo,
            situacao: versao.situacao,
            numero: versao.numero,
            publicacaoData: versao.publicacaoData,
            conteudo: versao.conteudo,
        };

        return livroLeituraDto;
    }

    /** Leitura vigente explícita para destinos da comparação, inclusive ADMIN/TESTER. */
    async recuperarPublicada(dto: LivroCodigoRecuperarDto): Promise<LivroLeituraDto> {
        // Sem papel, a leitura é sempre a publicada.
        const livroLeituraRecuperarDto: LivroLeituraRecuperarDto = {
            codigo: dto.codigo,
            tipoUsuario: null,
        };

        const leitura = await this.recuperarLivro(livroLeituraRecuperarDto);

        return leitura;
    }

    async listarVersoes(dto: LivroCodigoRecuperarDto, usuarioAtivo: JwtPayload): Promise<LivroVersaoResumoDto[]> {
        // Só o administrador lista as versões.
        this.exigirAdmin(usuarioAtivo);

        // O livro, que tem de existir, e as versões dele.
        const livro = await this.recuperarLivroExistente(dto);

        const livroVersoesListarDto: LivroVersoesListarDto = {
            livroId: livro.id,
        };

        const versoes = await this.livroVersaoRepository.listarVersoes(livroVersoesListarDto);

        return versoes;
    }

    /** Consulta pública independente do papel: nunca mistura rascunhos e trabalho. */
    async recuperarMudancasPublicadas(dto: LivroMudancasPublicadasRecuperarDto): Promise<LivroMudancasPublicadasDto> {
        // O livro, que tem de existir.
        const livroCodigoRecuperarDto: LivroCodigoRecuperarDto = {
            codigo: dto.codigo,
        };

        const livro = await this.recuperarLivroExistente(livroCodigoRecuperarDto);

        // A origem, quando informada, é um id válido.
        if (dto.origemId !== undefined && (!Number.isSafeInteger(dto.origemId) || dto.origemId <= 0)) {
            throw new BusinessException("Publicação de origem inválida.");
        }

        // Só as publicações do livro, a mais recente primeiro.
        const livroVersoesListarDto: LivroVersoesListarDto = {
            livroId: livro.id,
        };

        const versoes: LivroVersaoResumoDto[] = [];

        for (const versao of await this.livroVersaoRepository.listarVersoes(livroVersoesListarDto)) {
            if (versao.livroId === livro.id && versao.situacao === TipoLivroVersaoSituacaoEnum.PUBLICADA) {
                versoes.push(versao);
            }
        }

        versoes.sort(compararPublicacoes);

        if (!versoes.length) {
            throw new ResourceNotFoundException(VERSAO_PUBLICADA_DO_LIVRO);
        }

        // Sem origem informada, compara com a publicação anterior.
        let indiceOrigem = versoes.length > 1 ? 1 : -1;

        if (dto.origemId !== undefined) {
            indiceOrigem = versoes.map(identificadorDaVersao).indexOf(dto.origemId);
        }

        if (dto.origemId !== undefined && indiceOrigem <= 0) {
            throw new ResourceNotFoundException(PUBLICACAO_DE_ORIGEM);
        }

        // A atual e a origem, completas.
        const origem = indiceOrigem > 0 ? versoes[indiceOrigem] : null;

        const publicacaoAtualDto: LivroPublicacaoDoLivroRecuperarDto = {
            id: versoes[0].id,
            livroId: livro.id,
        };

        const consultas = [this.recuperarPublicacao(publicacaoAtualDto)];

        if (origem) {
            const publicacaoDeOrigemDto: LivroPublicacaoDoLivroRecuperarDto = {
                id: origem.id,
                livroId: livro.id,
            };

            consultas.push(this.recuperarPublicacao(publicacaoDeOrigemDto));
        }

        const [atualCompleta, origemCompleta] = await Promise.all(consultas);

        // O histórico e as duas pontas da comparação.
        const publicacoes = versoes.map(resumirPublicacao);

        const atual = resumirPublicacao(versoes[0]);

        const origemResumida = origem ? resumirPublicacao(origem) : null;

        // As notas do que veio depois da origem, na ordem em que saíram.
        const notas = versoes
            .slice(0, indiceOrigem > 0 ? indiceOrigem : 1)
            .reverse()
            .map(resumirPublicacao);

        // Sem origem, não há mudança a mostrar.
        const mudancas: LivroMudancaPublicadaDto[] = origemCompleta
            ? montarMudancasPublicadas(origemCompleta.conteudo, atualCompleta.conteudo)
            : [];

        // A resposta montada.
        const livroMudancasPublicadasDto: LivroMudancasPublicadasDto = {
            codigo: livro.codigo,
            titulo: livro.titulo,
            publicacoes: publicacoes,
            atual: atual,
            origem: origemResumida,
            notas: notas,
            mudancas: mudancas,
        };

        return livroMudancasPublicadasDto;
    }

    async recuperarVersao(
        dto: LivroVersaoPorCodigoRecuperarDto,
        usuarioAtivo: JwtPayload,
    ): Promise<LivroVersaoRecuperadaDto> {
        // Só o administrador lê uma versão qualquer.
        this.exigirAdmin(usuarioAtivo);

        // O livro, que tem de existir.
        const livroCodigoRecuperarDto: LivroCodigoRecuperarDto = {
            codigo: dto.codigo,
        };

        const livro = await this.recuperarLivroExistente(livroCodigoRecuperarDto);

        // A versão pedida, que tem de ser deste livro.
        const livroVersaoRecuperarDto: LivroVersaoRecuperarDto = {
            id: dto.id,
        };

        const versao = await this.livroVersaoRepository.recuperarVersao(livroVersaoRecuperarDto);

        if (!versao || versao.livroId !== livro.id) {
            throw new ResourceNotFoundException(VERSAO_DO_LIVRO);
        }

        return versao;
    }

    /**
     * Fotografa a cópia de trabalho. Rascunho aceita pendência de conteúdo (devolvida na resposta);
     * versão exige zero pendência; pendência estrutural recusa qualquer publicação.
     */
    @Transactional()
    async publicar(dto: LivroPublicarDto, usuarioAtivo: JwtPayload): Promise<LivroPublicadoDto> {
        // Só o administrador publica.
        this.exigirAdmin(usuarioAtivo);

        // O número, a nota e a situação informados.
        const numero = typeof dto.numero === "string" ? dto.numero.trim() : "";

        if (!numero) {
            throw new BusinessException("Informe o número da versão.");
        }

        if (dto.nota !== undefined && dto.nota !== null && typeof dto.nota !== "string") {
            throw new BusinessException("A nota da publicação precisa ser um texto.");
        }

        if (!Object.values(TipoLivroVersaoSituacaoEnum).includes(dto.situacao)) {
            throw new BusinessException("Situação de publicação inválida.");
        }

        // O livro, que tem de existir.
        const livroCodigoRecuperarDto: LivroCodigoRecuperarDto = {
            codigo: dto.codigo,
        };

        const livro = await this.recuperarLivroExistente(livroCodigoRecuperarDto);

        // A fotografia da cópia de trabalho.
        const livroFotografiaMontarDto: LivroFotografiaMontarDto = {
            livroId: livro.id,
            codigo: livro.codigo,
            titulo: livro.titulo,
            numero: numero,
        };

        const conteudo = await this.montarFotografia(livroFotografiaMontarDto);

        if (conteudo.pecas.length === 0) {
            throw new BusinessException("O livro não tem nenhuma peça para publicar.");
        }

        // Publicar exige zero pendência; rascunho só trava nas estruturais.
        const pendencias = conferirPendencias(conteudo);

        let bloqueantes = pendencias;

        if (dto.situacao !== TipoLivroVersaoSituacaoEnum.PUBLICADA) {
            bloqueantes = [];

            for (const pendencia of pendencias) {
                if (pendencia.gravidade === LivroPendenciaGravidadeEnum.ESTRUTURAL) {
                    bloqueantes.push(pendencia);
                }
            }
        }

        if (bloqueantes.length > 0) {
            const detalhes: string[] = [];

            for (const pendencia of bloqueantes.slice(0, 20)) {
                detalhes.push(`${pendencia.caminho.join(" > ")}: ${pendencia.mensagem}`);
            }

            throw new BusinessException(
                `O livro tem ${bloqueantes.length} pendência(s) que impedem esta publicação.`,
                detalhes,
            );
        }

        // A gravação da versão.
        const livroVersaoCriarDto: LivroVersaoInternoCriarDto = {
            livroId: livro.id,
            situacao: dto.situacao,
            numero: numero,
            formato: LIVRO_FORMATO_ATUAL,
            conteudo: conteudo,
            usuarioId: usuarioAtivo.sub,
            nota: dto.nota?.trim() || null,
        };

        const criada = await this.livroVersaoRepository.criarVersao(livroVersaoCriarDto);

        // A versão gravada, sem o conteúdo, e o que ficou pendente.
        const versao: LivroVersaoResumoDto = {
            id: criada.id,
            livroId: criada.livroId,
            situacao: criada.situacao,
            numero: criada.numero,
            formato: criada.formato,
            publicacaoData: criada.publicacaoData,
            usuarioId: criada.usuarioId,
            nota: criada.nota,
        };

        const livroPublicadoDto: LivroPublicadoDto = {
            versao: versao,
            pendencias: pendencias,
        };

        return livroPublicadoDto;
    }

    /** Uma publicação que precisa existir, ser deste livro e estar publicada. */
    private async recuperarPublicacao(dto: LivroPublicacaoDoLivroRecuperarDto): Promise<LivroVersaoRecuperadaDto> {
        // A versão pedida.
        const livroVersaoRecuperarDto: LivroVersaoRecuperarDto = {
            id: dto.id,
        };

        const fotografia = await this.livroVersaoRepository.recuperarVersao(livroVersaoRecuperarDto);

        // Tem de ser publicação deste livro.
        if (
            !fotografia ||
            fotografia.livroId !== dto.livroId ||
            fotografia.situacao !== TipoLivroVersaoSituacaoEnum.PUBLICADA
        ) {
            throw new ResourceNotFoundException(PUBLICACAO_DO_LIVRO);
        }

        return fotografia;
    }

    /** Árvore da cópia de trabalho como fotografia: links resolvidos para a âncora atual. */
    private async montarFotografia(dto: LivroFotografiaMontarDto): Promise<LivroVersaoConteudoDto> {
        // A árvore e as âncoras antigas do livro.
        const regraPecaArvoreListarDto: RegraPecaArvoreListarDto = {
            livroId: dto.livroId,
        };

        const regraPecaAncorasAntigasListarDto: RegraPecaAncorasAntigasListarDto = {
            livroId: dto.livroId,
        };

        const [arvore, antigas] = await Promise.all([
            this.regraPecaRepository.listarArvore(regraPecaArvoreListarDto),
            this.regraPecaRepository.listarAncorasAntigas(regraPecaAncorasAntigasListarDto),
        ]);

        // A árvore indexada por identificador e por pai.
        const ancoraPorIdentificador = new Map<string, string | null>();
        const filhasPorPai = new Map<number | null, RegraPecaArvoreItemDto[]>();
        const ancorasAtuais = new Set<string>();

        for (const peca of arvore) {
            ancoraPorIdentificador.set(peca.identificador, peca.ancora);

            const irmas = filhasPorPai.get(peca.pecaPaiId) ?? [];

            irmas.push(peca);
            filhasPorPai.set(peca.pecaPaiId, irmas);

            if (peca.ancora) {
                ancorasAtuais.add(peca.ancora);
            }
        }

        // Âncora antiga só vale se não virou a atual de alguma peça.
        const ancorasAntigas: Record<string, string> = {};

        for (const antiga of antigas) {
            const atual = ancoraPorIdentificador.get(antiga.identificador);

            if (atual && atual !== antiga.ancora && !ancorasAtuais.has(antiga.ancora)) {
                ancorasAntigas[antiga.ancora] = atual;
            }
        }

        // A fotografia, com os links resolvidos.
        const pecas = montarPecas(null, filhasPorPai, ancoraPorIdentificador);

        const fotografia: LivroVersaoConteudoDto = {
            formato: LIVRO_FORMATO_ATUAL,
            codigo: dto.codigo,
            titulo: dto.titulo,
            // Os livros não têm subtítulo (decisão do autor, 25/11/2026); as versões antigas guardam o seu.
            subtitulo: "",
            numero: dto.numero,
            pecas: pecas,
        };

        // As âncoras antigas só entram quando há alguma.
        if (Object.keys(ancorasAntigas).length > 0) {
            const comAncorasAntigas: Pick<LivroVersaoConteudoDto, "ancorasAntigas"> = {
                ancorasAntigas: ancorasAntigas,
            };

            Object.assign(fotografia, comAncorasAntigas);
        }

        return fotografia;
    }

    /** A mais recente entre rascunho e publicada para quem vê rascunho; só a publicada para os demais. */
    private async recuperarFotografiaVisivel(
        dto: LivroFotografiaVisivelRecuperarDto,
    ): Promise<LivroVersaoRecuperadaDto | null> {
        // A publicada mais recente.
        const publicadaRecuperarDto: LivroVersaoAtualRecuperarDto = {
            livroId: dto.livroId,
            situacao: TipoLivroVersaoSituacaoEnum.PUBLICADA,
        };

        const publicada = await this.livroVersaoRepository.recuperarVersaoAtual(publicadaRecuperarDto);

        // Quem não vê rascunho fica nela.
        if (!PAPEIS_QUE_VEEM_RASCUNHO.includes(dto.tipoUsuario)) {
            return publicada;
        }

        // O rascunho mais recente, se houver.
        const rascunhoRecuperarDto: LivroVersaoAtualRecuperarDto = {
            livroId: dto.livroId,
            situacao: TipoLivroVersaoSituacaoEnum.RASCUNHO,
        };

        const rascunho = await this.livroVersaoRepository.recuperarVersaoAtual(rascunhoRecuperarDto);

        if (!rascunho) {
            return publicada;
        }

        // Vale o mais novo dos dois.
        const maisRecente = !publicada || rascunho.id > publicada.id ? rascunho : publicada;

        return maisRecente;
    }

    private async recuperarLivroExistente(dto: LivroCodigoRecuperarDto): Promise<LivroResumoDto> {
        const livro = await this.livroRepository.recuperarLivro(dto);

        if (!livro) {
            throw new ResourceNotFoundException(LIVRO);
        }

        return livro;
    }

    private exigirAdmin(usuarioAtivo: JwtPayload): void {
        if (usuarioAtivo.tipo !== TipoUsuarioEnum.ADMIN) {
            throw new UnauthorizedAccessException();
        }
    }
}
