import { separarPalavrasBusca } from "./search-term.util";

const CONFIGURACAO = "'public.contratados_portugues'::regconfig";

/**
 * As CTEs da busca textual do Caderno e da Biblioteca, para abrir um `WITH`. `consulta.exata` é o que
 * a pessoa escreveu; `consulta.valor` aceita também o outro número de cada palavra e as que começam
 * por ela. Palavra que o banco ignora ("de", "um") continua ignorada.
 *
 * Só `formas` e `comeco` chegam a `to_tsquery`, que dá erro com sinais: os dois só têm letras e
 * números. Pede os parâmetros de `parametrosBusca`.
 */
export function consultaBusca(): string {
    return `palavra AS (
      SELECT phraseto_tsquery(${CONFIGURACAO}, palavras.texto) AS escrita,
             to_tsquery(${CONFIGURACAO}, palavras.formas) AS formas,
             to_tsquery('simple', COALESCE(palavras.comeco || ':*', '')) AS comeco
      FROM jsonb_to_recordset(:palavras::jsonb) AS palavras(texto text, formas text, comeco text)
    ), consulta AS (
      SELECT exata.valor AS exata,
             exata.valor || COALESCE((
               SELECT string_agg('(' || (escrita || formas || comeco)::text || ')', ' & ')::tsquery
               FROM palavra
               WHERE numnode(escrita) > 0
             ), ''::tsquery) AS valor
      FROM (SELECT websearch_to_tsquery(${CONFIGURACAO}, :termo) AS valor) AS exata
    )`;
}

/** A relevância de um vetor na busca: quem tem a palavra como foi escrita vem antes. */
export function relevanciaBusca(vetor: string): string {
    return `ts_rank(${vetor}, consulta.valor) + (${vetor} @@ consulta.exata)::int AS relevancia`;
}

export function parametrosBusca(termo: string): { termo: string; palavras: string } {
    return { termo, palavras: JSON.stringify(separarPalavrasBusca(termo)) };
}
