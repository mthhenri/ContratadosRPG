import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import type { MakeDirectoryOptions } from "node:fs";
import { join } from "node:path";
import type {
    LivroCodigoRecuperarDto,
    LivroVersaoAtualRecuperarDto,
    LivroVersaoConteudoDto,
} from "@contratados-rpg/shared/dtos/livro";
import { TipoLivroVersaoSituacaoEnum } from "@contratados-rpg/shared/enums";
import { BookToolException } from "../exceptions/book-tool.exception";
import type { LivroRepository } from "../repositories/livro.repository";
import type { LivroVersaoRepository } from "../repositories/livro-versao.repository";
import { type ArquivoGerado, PREFIXO_DO_ARQUIVO, montarArquivoGerado } from "./arquivo-gerado";

/** Livros exportados, na ordem em que aparecem no resumo. */
export const LIVROS_EXPORTADOS = ["sistema", "guia"] as const;

export interface DependenciasExportacao {
    readonly livros: Pick<LivroRepository, "recuperarLivro">;
    readonly versoes: Pick<LivroVersaoRepository, "recuperarVersaoAtual">;
}

export interface ResultadoDaExportacao {
    readonly gravados: readonly string[];
    readonly removidos: readonly string[];
    /** Arquivos que já estavam iguais ao exportado. */
    readonly iguais: readonly string[];
    /** Só no modo `conferir`: o que divergiria e por quê. */
    readonly divergencias: readonly string[];
}

const SEM_CRLF = /\r\n/g;

function normalizar(texto: string): string {
    const normalizado = texto.replace(SEM_CRLF, "\n");

    return normalizado;
}

/** A fotografia PUBLICADA mais recente de cada livro; falta de livro ou de publicação é erro. */
export async function lerPublicadas(dependencias: DependenciasExportacao): Promise<LivroVersaoConteudoDto[]> {
    const conteudos: LivroVersaoConteudoDto[] = [];

    // Cada livro exportado.
    for (const codigo of LIVROS_EXPORTADOS) {
        const livroCodigoRecuperarDto: LivroCodigoRecuperarDto = {
            codigo: codigo,
        };

        const livro = await dependencias.livros.recuperarLivro(livroCodigoRecuperarDto);

        if (!livro) {
            throw new BookToolException(`O livro "${codigo}" não existe no banco; importe-o antes (regras:importar).`);
        }

        const livroVersaoAtualRecuperarDto: LivroVersaoAtualRecuperarDto = {
            livroId: livro.id,
            situacao: TipoLivroVersaoSituacaoEnum.PUBLICADA,
        };

        const versao = await dependencias.versoes.recuperarVersaoAtual(livroVersaoAtualRecuperarDto);

        if (!versao) {
            throw new BookToolException(`O livro "${codigo}" não tem versão publicada para exportar.`);
        }

        conteudos.push(versao.conteudo);
    }

    return conteudos;
}

/** Cópia de um livro que ainda não está no banco (a 5.0.0, até o lançamento): a exportação não a toca. */
const MARCA_DE_COPIA_DA_OFICINA = "<!-- CÓPIA da Oficina do Contratados 5";

/** Os nomes da pasta; pasta que não existe não tem nenhum. */
async function listarNomes(diretorio: string): Promise<string[]> {
    try {
        const nomes = await readdir(diretorio);

        return nomes;
    } catch {
        const nenhum: string[] = [];

        return nenhum;
    }
}

/** O texto do arquivo, ou `null` quando ele não pode ser lido. */
async function lerSeExistir(caminho: string): Promise<string | null> {
    try {
        const texto = await readFile(caminho, "utf8");

        return texto;
    } catch {
        return null;
    }
}

function ehArquivoDeLivro(nome: string): boolean {
    let doLivro = false;

    for (const prefixo of Object.values(PREFIXO_DO_ARQUIVO)) {
        if (nome.startsWith(`${prefixo}-v`) && nome.endsWith(".md")) {
            doLivro = true;
        }
    }

    return doLivro;
}

async function arquivosGeradosEm(diretorio: string): Promise<string[]> {
    const existentes = await listarNomes(diretorio);

    const doLivro = existentes.filter(ehArquivoDeLivro);

    const leituras: Promise<string>[] = [];

    for (const nome of doLivro) {
        const leitura = readFile(join(diretorio, nome), "utf8");

        leituras.push(leitura);
    }

    const textos = await Promise.all(leituras);

    const gerados: string[] = [];

    for (const [indice, nome] of doLivro.entries()) {
        if (!textos[indice].startsWith(MARCA_DE_COPIA_DA_OFICINA)) {
            gerados.push(nome);
        }
    }

    return gerados;
}

/**
 * Grava (ou, com `conferir`, só compara) os arquivos gerados em `diretorio`. Idempotente: arquivo já
 * igual não é regravado. Arquivos antigos dos mesmos livros (outra versão) saem; nada mais é tocado.
 */
export async function aplicarArquivosGerados(
    arquivos: readonly ArquivoGerado[],
    diretorio: string,
    opcoes: { readonly conferir?: boolean } = {},
): Promise<ResultadoDaExportacao> {
    const gravados: string[] = [];
    const removidos: string[] = [];
    const iguais: string[] = [];
    const divergencias: string[] = [];
    const conferir = opcoes.conferir === true;

    // A pasta só é criada quando se vai gravar.
    if (!conferir) {
        const opcoesDaPasta: MakeDirectoryOptions = {
            recursive: true,
        };

        await mkdir(diretorio, opcoesDaPasta);
    }

    // Grava, ou acusa, o que difere.
    for (const arquivo of arquivos) {
        const atual = await lerSeExistir(join(diretorio, arquivo.nome));
        if (atual !== null && normalizar(atual) === arquivo.texto) {
            iguais.push(arquivo.nome);
            continue;
        }
        if (conferir) {
            divergencias.push(`${arquivo.nome}: ${atual === null ? "ausente" : "difere do publicado no banco"}`);
        } else {
            await writeFile(join(diretorio, arquivo.nome), arquivo.texto, "utf8");
            gravados.push(arquivo.nome);
        }
    }

    // Os nomes que deveriam existir.
    const esperados = new Set<string>();

    for (const arquivo of arquivos) {
        esperados.add(arquivo.nome);
    }

    // O que sobra de outra versão sai, ou é acusado.
    for (const nome of await arquivosGeradosEm(diretorio)) {
        if (esperados.has(nome)) continue;
        if (conferir) divergencias.push(`${nome}: sobra (não é a versão publicada)`);
        else {
            await rm(join(diretorio, nome));
            removidos.push(nome);
        }
    }

    // O resumo.
    const resultado: ResultadoDaExportacao = {
        gravados: gravados,
        removidos: removidos,
        iguais: iguais,
        divergencias: divergencias,
    };

    return resultado;
}

/** Lê o publicado no banco e aplica em `diretorio`. */
export async function exportarLivros(
    dependencias: DependenciasExportacao,
    diretorio: string,
    opcoes: { readonly conferir?: boolean } = {},
): Promise<ResultadoDaExportacao> {
    // Os livros publicados, em Markdown, aplicados na pasta.
    const conteudos = await lerPublicadas(dependencias);

    const arquivos = conteudos.map(montarArquivoGerado);

    const resultado = await aplicarArquivosGerados(arquivos, diretorio, opcoes);

    return resultado;
}
