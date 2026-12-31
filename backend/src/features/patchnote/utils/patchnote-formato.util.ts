import type { PatchnoteRecuperadoDto, PatchnoteResumoDto } from "@contratados-rpg/shared/dtos/patchnote";
import {
    PATCHNOTE_CONTEUDO_MAXIMO,
    PATCHNOTE_DATA_PADRAO,
    PATCHNOTE_TITULO_MAXIMO,
    compararVersoesPatchnote,
    ehVersaoPatchnoteValida,
} from "@contratados-rpg/shared/validators";
import { MalformedFileException } from "../../../core/exceptions";

/**
 * Formato dos arquivos de patchnote no armazenamento (pn-03) — compartilhado pelo service, que lê,
 * e pelo script de publicação (pn-05), que grava. Cada nota é `patchnotes/<versao>.md` com front
 * matter simples:
 *
 * ```
 * ---
 * versao: 1.1.0
 * data: 2026-09-29
 * titulo: Cenas e Biblioteca de documentos
 * commit: 641a8529…   (opcional: o commit em que a versão foi fechada — o workflow de versão cria a tag)
 * ---
 *
 * ## Novidades
 * ...
 * ```
 *
 * O índice é `patchnotes/indice.json`, um array de `PatchnoteResumoDto`.
 */

export type ResultadoLeituraPatchnote =
    | { readonly patchnote: PatchnoteRecuperadoDto }
    | { readonly erros: readonly string[] };

/** BOM (U+FEFF): editores no Windows costumam gravá-lo no início do arquivo. */
const CODIGO_MARCA_DE_ORDEM = 0xfeff;

// Os campos do front matter.
const CAMPO_VERSAO = "versao";
const CAMPO_DATA = "data";
const CAMPO_TITULO = "titulo";
const CAMPO_COMMIT = "commit";

function dataExiste(data: string): boolean {
    // Primeiro o formato.
    if (!PATCHNOTE_DATA_PADRAO.test(data)) return false;

    // Depois o calendário: uma data que não existe não volta igual.
    const instante = new Date(`${data}T00:00:00Z`);
    const existe = !Number.isNaN(instante.getTime()) && instante.toISOString().startsWith(data);

    return existe;
}

function removerAspas(valor: string): string {
    const aspas = valor.match(/^(["'])(.*)\1$/);
    const semAspas = aspas ? aspas[2] : valor;

    return semAspas;
}

/** Tira o BOM e uniformiza as quebras de linha para `\n` — a forma em que a nota é guardada. */
export function normalizarTextoPatchnote(texto: string): string {
    // Sem a marca de ordem.
    const semMarcaDeOrdem = texto.charCodeAt(0) === CODIGO_MARCA_DE_ORDEM ? texto.slice(1) : texto;

    // Uma quebra de linha só.
    const normalizado = semMarcaDeOrdem.replace(/\r\n?/g, "\n");

    return normalizado;
}

/** Interpreta o texto de uma nota, validando front matter e corpo; nunca lança. */
export function interpretarPatchnote(texto: string): ResultadoLeituraPatchnote {
    // O cabeçalho e o corpo.
    const normalizado = normalizarTextoPatchnote(texto);
    const correspondencia = normalizado.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
    if (!correspondencia) {
        const semCabecalho: ResultadoLeituraPatchnote = {
            erros: ['O arquivo deve começar com um front matter entre linhas "---".'],
        };
        return semCabecalho;
    }

    // Os campos do cabeçalho.
    const campos = new Map<string, string>();
    for (const linha of correspondencia[1].split("\n")) {
        const par = linha.match(/^([a-z]+):\s*(.*)$/);
        if (!par) continue;

        const valor = removerAspas(par[2].trim());
        campos.set(par[1], valor);
    }

    const versao = campos.get(CAMPO_VERSAO) ?? "";
    const data = campos.get(CAMPO_DATA) ?? "";
    const titulo = campos.get(CAMPO_TITULO) ?? "";
    const commit = campos.get(CAMPO_COMMIT);
    const conteudoMarkdown = correspondencia[2].trim();

    // Todos os problemas de uma vez.
    const erros: string[] = [];
    if (!ehVersaoPatchnoteValida(versao)) {
        erros.push(`"versao" deve ser X.Y.Z (recebido: "${versao}").`);
    }
    if (!dataExiste(data)) {
        erros.push(`"data" deve ser uma data AAAA-MM-DD existente (recebido: "${data}").`);
    }
    if (titulo.length === 0 || titulo.length > PATCHNOTE_TITULO_MAXIMO) {
        erros.push(`"titulo" deve ter de 1 a ${PATCHNOTE_TITULO_MAXIMO} caracteres.`);
    }
    if (commit !== undefined && !/^[0-9a-f]{7,40}$/.test(commit)) {
        erros.push(`"commit" deve ser um hash git de 7 a 40 caracteres hexadecimais (recebido: "${commit}").`);
    }
    if (conteudoMarkdown.length === 0 || conteudoMarkdown.length > PATCHNOTE_CONTEUDO_MAXIMO) {
        erros.push(`O texto da nota deve ter de 1 a ${PATCHNOTE_CONTEUDO_MAXIMO} caracteres.`);
    }
    if (erros.length > 0) {
        const recusada: ResultadoLeituraPatchnote = {
            erros: erros,
        };
        return recusada;
    }

    // A nota pronta.
    const patchnote: PatchnoteRecuperadoDto = {
        versao: versao,
        data: data,
        titulo: titulo,
        conteudoMarkdown: conteudoMarkdown,
    };

    const aceita: ResultadoLeituraPatchnote = {
        patchnote: patchnote,
    };

    return aceita;
}

/** Uma entrada do índice, ou a recusa dela. */
function interpretarEntradaIndice(item: unknown): PatchnoteResumoDto {
    // Os campos como vieram.
    const campos = (item ?? {}) as Record<string, unknown>;
    const versao = campos[CAMPO_VERSAO];
    const data = campos[CAMPO_DATA];
    const titulo = campos[CAMPO_TITULO];

    // Os três têm de vir, e no formato.
    if (
        typeof versao !== "string" ||
        !ehVersaoPatchnoteValida(versao) ||
        typeof data !== "string" ||
        !dataExiste(data) ||
        typeof titulo !== "string" ||
        titulo.length === 0
    ) {
        throw new MalformedFileException("Entrada inválida no índice de patchnotes.");
    }

    const patchnoteResumoDto: PatchnoteResumoDto = {
        versao: versao,
        data: data,
        titulo: titulo,
    };

    return patchnoteResumoDto;
}

/**
 * Interpreta o `indice.json`; `null` (arquivo ausente) é um índice vazio. JSON inválido ou fora do
 * formato lança — um índice corrompido não deve passar por "sem versões".
 */
export function interpretarIndicePatchnotes(texto: string | null): PatchnoteResumoDto[] {
    // Sem arquivo, não há versões.
    const itens: PatchnoteResumoDto[] = [];
    if (texto === null) return itens;

    // O índice é uma lista.
    const bruto: unknown = JSON.parse(texto);
    if (!Array.isArray(bruto)) throw new MalformedFileException("O índice de patchnotes deve ser um array.");

    // Cada entrada é conferida.
    for (const item of bruto as unknown[]) {
        const entrada = interpretarEntradaIndice(item);
        itens.push(entrada);
    }

    return itens;
}

function compararPatchnotes(a: PatchnoteResumoDto, b: PatchnoteResumoDto): number {
    const ordem = compararVersoesPatchnote(b.versao, a.versao);

    return ordem;
}

/** Ordena do mais novo para o mais antigo, sem mutar a entrada. */
export function ordenarPatchnotes(itens: readonly PatchnoteResumoDto[]): PatchnoteResumoDto[] {
    const ordenados = itens.slice();
    ordenados.sort(compararPatchnotes);

    return ordenados;
}
