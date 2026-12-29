/** Uma palavra do que a pessoa escreveu, pronta para `consultaBusca`. */
export interface PalavraBusca {
    readonly texto: string;
    /** As formas de singular e plural, separadas por ` | `; vazia quando há sinal no meio. */
    readonly formas: string;
    /** O começo a procurar, sem acento; `null` quando a palavra é curta demais. */
    readonly comeco: string | null;
}

const COMECO_MINIMO = 3;

/** As outras formas da palavra, pela terminação. O banco não junta estas sozinho. */
const TERMINACOES: readonly (readonly [RegExp, readonly string[]])[] = [
    [/(oes|aes)$/, ["ao"]],
    [/ao$/, ["oes", "aes", "aos"]],
    [/ais$/, ["al"]],
    [/eis$/, ["el", "il"]],
    [/ois$/, ["ol"]],
    [/uis$/, ["ul"]],
    [/is$/, ["il", "i"]],
    [/ns$/, ["m"]],
    [/([aeou])s$/, ["$1"]],
    [/([aeou])l$/, ["$1is"]],
    [/il$/, ["is", "eis"]],
    [/m$/, ["ns"]],
    [/([aeiou])$/, ["$1s"]],
    // Quase nenhuma palavra acaba assim: foi cortada no fim, onde o banco já não guarda as letras.
    [/([bcdfghjknpqtvx])$/, ["$1s", "$1o", "$1a", "$1e"]],
];

/** Aspas, `-palavra` e `or` são sintaxe da busca exata: quem as usa quer só o que escreveu. */
const SINTAXE_EXATA = /"|(^|\s)-\S|(^|\s)or(\s|$)/i;

function listarFormas(palavra: string): string[] {
    const regra = TERMINACOES.find(([terminacao]) => terminacao.test(palavra));
    if (!regra) return [palavra];
    const [terminacao, trocas] = regra;
    return [palavra, ...trocas.map((troca) => palavra.replace(terminacao, troca))];
}

/** Separa o termo em palavras. Devolve vazio quando ele usa a sintaxe da busca exata. */
export function separarPalavrasBusca(termo: string): PalavraBusca[] {
    if (SINTAXE_EXATA.test(termo)) return [];
    return termo
        .split(/\s+/)
        .map((texto) => texto.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""))
        .filter(Boolean)
        .map((texto) => {
            const palavra = texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
            if (!/^[\p{L}\p{N}]+$/u.test(palavra)) return { texto, formas: "", comeco: null };
            return {
                texto,
                formas: listarFormas(palavra).join(" | "),
                comeco: palavra.length >= COMECO_MINIMO ? palavra : null,
            };
        });
}
