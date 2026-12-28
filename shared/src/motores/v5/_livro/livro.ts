import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Leitura do livro da 5.0.0 e das fichas de prova. Só os testes usam esta pasta, que fica fora do
 * build: o motor nunca lê o livro em tempo de execução.
 */
const DOCUMENTOS = resolve(__dirname, "../../../../../docs");

const LINHAS: readonly string[] = readFileSync(
    resolve(DOCUMENTOS, "core/sistema-v5.0.0.md"), "utf8",
).split("\n");

/** Tira a marcação do Markdown e os espaços das pontas. */
export function limparTexto(texto: string): string {
    return texto
        .replace(/<br\s*\/?>/g, " ")
        .replace(/[*`]/g, "")
        .replace(/\\\|/g, "|")
        .replace(/\s+/g, " ")
        .trim();
}

/** Linhas de um título do livro até o próximo título do mesmo tamanho ou maior. */
export function lerSecao(titulo: string, ocorrencia = 1): readonly string[] {
    let vistas = 0;
    const inicio = LINHAS.findIndex((linha) => {
        const achado = /^#+ (.*)$/.exec(linha);
        return achado !== null && limparTexto(achado[1]) === titulo && ++vistas === ocorrencia;
    });
    if (inicio < 0) throw new Error(`O livro não tem a seção "${titulo}".`);
    const tamanho = /^#+/.exec(LINHAS[inicio])![0].length;
    const fim = LINHAS.findIndex((linha, indice) => {
        const achado = /^(#+) /.exec(linha);
        return indice > inicio && achado !== null && achado[1].length <= tamanho;
    });
    return LINHAS.slice(inicio + 1, fim < 0 ? undefined : fim);
}

/** Texto corrido de uma seção, sem marcação. */
export function lerTexto(titulo: string, ocorrencia = 1): string {
    return limparTexto(lerSecao(titulo, ocorrencia).join(" "));
}

/** Tabelas de um trecho do livro, em linhas de células limpas, com o cabeçalho na frente. */
export function lerTabelas(linhas: readonly string[]): readonly (readonly (readonly string[])[])[] {
    const tabelas: string[][][] = [];
    let atual: string[][] | null = null;
    for (const linha of linhas) {
        if (!linha.startsWith("|")) {
            atual = null;
            continue;
        }
        if (/^\|[\s:|-]+\|$/.test(linha)) continue;
        if (!atual) tabelas.push(atual = []);
        atual.push(linha.slice(1, linha.lastIndexOf("|")).split(/(?<!\\)\|/).map(limparTexto));
    }
    return tabelas;
}

/** O livro inteiro, sem marcação, para procurar uma frase. */
export function lerLivro(): readonly string[] {
    return LINHAS;
}
