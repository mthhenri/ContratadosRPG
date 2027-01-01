import { TipoLivroVersaoSituacaoEnum } from "@contratados-rpg/shared/enums";
import type {
    LivroCodigoRecuperarDto,
    LivroImportadoDto,
    LivroInternoCriarDto,
    LivroInternoImportarDto,
    LivroPecaDto,
    LivroVersaoInternoCriarDto,
    LivroVersoesInternoRemoverDto,
    RegraPecaArvoreListarDto,
    RegraPecaInternoCriarDto,
    RegraPecaRemoverDto,
} from "@contratados-rpg/shared/dtos/livro";
import { validarArvoreLivro } from "@contratados-rpg/shared/livro";
import { BookToolException } from "../exceptions/book-tool.exception";
import type { LivroRepository } from "../repositories/livro.repository";
import type { LivroVersaoRepository } from "../repositories/livro-versao.repository";
import type { RegraPecaRepository } from "../repositories/regra-peca.repository";

export interface DependenciasImportacao {
    readonly livros: LivroRepository;
    readonly pecas: RegraPecaRepository;
    readonly versoes: LivroVersaoRepository;
    readonly executarEmTransacao: <TResultado>(operacao: () => Promise<TResultado>) => Promise<TResultado>;
}

const NOTA_DA_IMPORTACAO = "Importação inicial dos documentos de regras (m11-03).";

type Gravacao = () => Promise<LivroImportadoDto[]>;

function contarPecas(pecas: readonly LivroPecaDto[]): number {
    let total = 0;

    for (const peca of pecas) {
        total += 1 + contarPecas(peca.filhos);
    }

    return total;
}

function conferirArvore(dto: LivroInternoImportarDto): void {
    const conteudo = dto.conteudo;

    // A árvore nos dois modos.
    const arvoreDeTrabalho: Parameters<typeof validarArvoreLivro>[0] = {
        pecas: conteudo.pecas,
        modo: "trabalho",
    };

    const arvoreFotografada: Parameters<typeof validarArvoreLivro>[0] = {
        pecas: conteudo.pecas,
        modo: "fotografia",
    };

    const pendencias = validarArvoreLivro(arvoreDeTrabalho).concat(validarArvoreLivro(arvoreFotografada));

    // Qualquer pendência impede a importação.
    if (pendencias.length) {
        const linhas: string[] = [];

        for (const pendencia of pendencias.slice(0, 10)) {
            linhas.push(`${pendencia.caminho.join(" > ")}: ${pendencia.mensagem}`);
        }

        throw new BookToolException(
            `A árvore de ${conteudo.codigo} tem ${pendencias.length} pendência(s):\n - ${linhas.join("\n - ")}`,
        );
    }
}

/** Grava a peça e, abaixo dela, as filhas. */
async function gravarPeca(
    dependencias: DependenciasImportacao,
    livroId: number,
    peca: LivroPecaDto,
    pecaPaiId: number | null,
): Promise<void> {
    // A peça.
    const regraPecaCriarDto: RegraPecaInternoCriarDto = {
        livroId: livroId,
        pecaPaiId: pecaPaiId,
        tipo: peca.tipo,
        identificador: peca.identificador,
        ancora: peca.ancora,
        ordem: peca.ordem,
        dados: peca.dados,
    };

    const criada = await dependencias.pecas.criarPeca(regraPecaCriarDto);

    if (!criada) {
        throw new BookToolException(`Não foi possível gravar a peça ${peca.identificador}.`);
    }

    // E as filhas, abaixo dela.
    for (const filha of peca.filhos) {
        await gravarPeca(dependencias, livroId, filha, criada.id);
    }
}

async function gravarLivro(
    dependencias: DependenciasImportacao,
    dto: LivroInternoImportarDto,
): Promise<LivroImportadoDto | null> {
    const conteudo = dto.conteudo;
    const { livros, pecas, versoes } = dependencias;

    // O livro, criado se ainda não existe.
    const livroCodigoRecuperarDto: LivroCodigoRecuperarDto = {
        codigo: conteudo.codigo,
    };

    let livro = await livros.recuperarLivro(livroCodigoRecuperarDto);

    if (!livro) {
        const livroCriarDto: LivroInternoCriarDto = {
            codigo: conteudo.codigo,
            titulo: conteudo.titulo,
            ordem: dto.ordemDoLivro,
        };

        livro = await livros.criarLivro(livroCriarDto);
    }

    // O que ele já tem.
    const regraPecaArvoreListarDto: RegraPecaArvoreListarDto = {
        livroId: livro.id,
    };

    const existentes = await pecas.listarArvore(regraPecaArvoreListarDto);

    if (existentes.length > 0) {
        if (!dto.refazer && dto.pularSeJaImportado) {
            return null;
        }

        if (!dto.refazer) {
            throw new BookToolException(
                `O livro "${conteudo.codigo}" já tem ${existentes.length} peça(s); nada foi alterado. ` +
                    "Para refazer em desenvolvimento, use --refazer.",
            );
        }

        for (const raiz of existentes) {
            if (raiz.pecaPaiId === null) {
                const regraPecaRemoverDto: RegraPecaRemoverDto = {
                    id: raiz.id,
                    revisao: raiz.revisao,
                };

                await pecas.removerPeca(regraPecaRemoverDto);
            }
        }

        // Sem isto o livro ficaria com duas fotografias de identificadores disjuntos.
        const livroVersoesRemoverDto: LivroVersoesInternoRemoverDto = {
            livroId: livro.id,
        };

        await versoes.removerVersoes(livroVersoesRemoverDto);
    }

    // A árvore nova.
    for (const raiz of conteudo.pecas) {
        await gravarPeca(dependencias, livro.id, raiz, null);
    }

    // E a publicação dela.
    const livroVersaoCriarDto: LivroVersaoInternoCriarDto = {
        livroId: livro.id,
        situacao: TipoLivroVersaoSituacaoEnum.PUBLICADA,
        numero: conteudo.numero,
        formato: conteudo.formato,
        conteudo: conteudo,
        usuarioId: dto.usuarioId,
        nota: NOTA_DA_IMPORTACAO,
    };

    const versao = await versoes.criarVersao(livroVersaoCriarDto);

    // O resumo do que entrou.
    const livroImportadoDto: LivroImportadoDto = {
        livroId: livro.id,
        codigo: conteudo.codigo,
        numero: conteudo.numero,
        pecas: contarPecas(conteudo.pecas),
        versaoId: versao.id,
    };

    return livroImportadoDto;
}

async function gravarLivros(
    dependencias: DependenciasImportacao,
    dtos: readonly LivroInternoImportarDto[],
): Promise<LivroImportadoDto[]> {
    const importados: LivroImportadoDto[] = [];

    for (const dto of dtos) {
        const importado = await gravarLivro(dependencias, dto);

        if (importado) {
            importados.push(importado);
        }
    }

    return importados;
}

/**
 * Importa os livros convertidos. Valida a árvore de TODOS, nos dois modos, antes de tocar o banco, e
 * grava todos numa única transação: ou entram todos ou nenhum, então uma falha no segundo livro
 * nunca deixa o primeiro importado sem o outro. Não repetível por engano: se um livro já tem
 * peças, aborta sem alterar nada, salvo `refazer`.
 */
export async function importarLivros(
    dependencias: DependenciasImportacao,
    dtos: readonly LivroInternoImportarDto[],
): Promise<LivroImportadoDto[]> {
    // Confere todas antes de tocar o banco.
    dtos.forEach(conferirArvore);

    // Grava todas numa transação só.
    const gravacao = gravarLivros.bind(null, dependencias, dtos) as Gravacao;

    const importados = await dependencias.executarEmTransacao(gravacao);

    return importados;
}

export async function importarLivro(
    dependencias: DependenciasImportacao,
    dto: LivroInternoImportarDto,
): Promise<LivroImportadoDto> {
    const [importado] = await importarLivros(dependencias, [dto]);

    if (!importado) {
        throw new BookToolException(`O livro "${dto.conteudo.codigo}" já estava importado; nada foi alterado.`);
    }

    return importado;
}
