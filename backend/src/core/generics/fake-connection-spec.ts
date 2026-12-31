import knex, { type Knex } from "knex";

type Pedido = { readonly text: string; readonly values?: unknown[] } | string;
type Terminar = (erro: null, resposta: unknown) => void;

/**
 * Um Knex que anota o SQL e não fala com banco nenhum, para os testes dos repositórios.
 * Cada consulta recebe a próxima resposta da lista. Quando acaba, vale um registro com o id 1.
 */
export function criarConexaoFalsa(respostas: unknown[][] = []) {
    const consultas: string[] = [];
    const conexao: Knex = knex({ client: "pg" });

    const query = (pedido: Pedido, terminar: Terminar) => {
        const { text, values = [] } = typeof pedido === "string" ? { text: pedido } : pedido;
        consultas.push(text.replace(/\$(\d+)/g, (_, n: string) => mostrar(values[Number(n) - 1])));

        const rows = respostas.shift() ?? [{ id: 1, total: "1" }];
        terminar(null, { rows, rowCount: rows.length, fields: [], command: "SELECT" });
    };
    Object.assign(conexao.client as object, {
        acquireConnection: () => Promise.resolve({ query }),
        releaseConnection: () => Promise.resolve(),
    });
    return { conexao, consultas };
}

/** O SQL numa linha só, para dois textos iguais ficarem iguais. */
export function arrumarSql(sql: string): string {
    return sql.replace(/\s+/g, " ").replace(/\( /g, "(").replace(/ \)/g, ")").trim();
}

function mostrar(valor: unknown): string {
    return typeof valor === "string" ? `'${valor}'` : String(valor);
}
