import { createHash } from "node:crypto";
import type { LivroVersaoConteudoDto } from "@contratados-rpg/shared/dtos/livro";
import { PREFIXO_DO_ARQUIVO_DO_LIVRO, exportarLivroEmMarkdown } from "@contratados-rpg/shared/livro";
import { BookToolException } from "../exceptions/book-tool.exception";

/** Prefixo do arquivo de cada livro em `docs/core/` (o mesmo que o importador procura). */
export const PREFIXO_DO_ARQUIVO: Readonly<Record<string, string>> = PREFIXO_DO_ARQUIVO_DO_LIVRO;

export interface ArquivoGerado {
    /** Ex.: `sistema-v4.1.4.md`. */
    readonly nome: string;
    readonly texto: string;
}

const ABERTURA_DA_MARCA = /^<!-- GERADO por "npm run regras:exportar" .*? livro: ([\w-]+); /;
const FIM_DA_MARCA = /versão: ([\w.-]+); sha256 do corpo: ([0-9a-f]{64}) -->\n\n/;
const MARCA = new RegExp(ABERTURA_DA_MARCA.source + FIM_DA_MARCA.source);
const QUEBRA_CRLF = /\r\n/g;

function calcularHash(texto: string): string {
    const hash = createHash("sha256").update(texto, "utf8").digest("hex");

    return hash;
}

/**
 * Monta a cópia gerada de um livro publicado: o cabeçalho "não edite" (com o hash do corpo, para a
 * verificação acusar edição à mão sem consultar o banco) e o Markdown do livro. Determinística:
 * nada no arquivo depende de data, id de banco ou máquina.
 */
export function montarArquivoGerado(conteudo: LivroVersaoConteudoDto): ArquivoGerado {
    // O arquivo é o do livro.
    const prefixo = PREFIXO_DO_ARQUIVO[conteudo.codigo];

    if (!prefixo) {
        throw new BookToolException(`Livro "${conteudo.codigo}" sem arquivo definido em docs/core/.`);
    }

    // O corpo, o cabeçalho com o hash dele, e o nome com a versão.
    const corpo = exportarLivroEmMarkdown(conteudo);
    const cabecalho =
        "<!-- GERADO por \"npm run regras:exportar\" a partir do banco (Oficina das Regras). " +
        "NÃO EDITE À MÃO: altere o livro pela Oficina, publique e exporte de novo. " +
        `livro: ${conteudo.codigo}; versão: ${conteudo.numero}; sha256 do corpo: ${calcularHash(corpo)} -->`;

    const arquivoGerado: ArquivoGerado = {
        nome: `${prefixo}-v${conteudo.numero}.md`,
        texto: `${cabecalho}\n\n${corpo}`,
    };

    return arquivoGerado;
}

export type ConferenciaDoArquivo =
    | { readonly ok: true; readonly livro: string; readonly versao: string }
    | { readonly ok: false; readonly motivo: string };

/** Confere o cabeçalho e o hash de um arquivo gerado: falha se faltar a marca ou se o corpo mudou. */
export function conferirArquivoGerado(textoLido: string): ConferenciaDoArquivo {
    // O Git no Windows pode trazer CRLF; o hash é do texto com quebras LF.
    const texto = textoLido.replace(QUEBRA_CRLF, "\n");

    // A marca tem de estar no começo.
    const encontrada = MARCA.exec(texto);

    if (!encontrada) {
        const semMarca: ConferenciaDoArquivo = {
            ok: false,
            motivo: "cabeçalho de arquivo gerado ausente ou alterado",
        };

        return semMarca;
    }

    // E o corpo tem de bater com o hash.
    const [cabecalho, livro, versao, hash] = encontrada;

    if (calcularHash(texto.slice(cabecalho.length)) !== hash) {
        const editado: ConferenciaDoArquivo = {
            ok: false,
            motivo: "o corpo difere do exportado (editado à mão?)",
        };

        return editado;
    }

    const conferido: ConferenciaDoArquivo = {
        ok: true,
        livro: livro,
        versao: versao,
    };

    return conferido;
}
