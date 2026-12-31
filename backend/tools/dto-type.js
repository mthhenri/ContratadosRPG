const ts = require("typescript");

/*
 * O TypeScript apaga o que está entre < > ao compilar, e a genérica precisa saber qual é o DTO.
 * Este arquivo escreve o nome dele na chamada, na hora de compilar:
 *
 *   criar<UsuarioCriarDto>(dto, usuarioAtivo)   vira   criar(dto, usuarioAtivo, "UsuarioCriarDto")
 *
 * O Nest usa pelo nest-cli.json, e os testes pelo vitest.config.ts. No código, só existe o tipo.
 */

const METODOS = new Set([
    "listar", "recuperar", "criar", "alterar", "excluir", "reativar", // as duas genéricas
    "dto", "validarEstrutura", "ReadQuery",
]);

/** Os nomes dos DTOs de uma chamada, ou `null` se ela não for da genérica. */
function lerDtos(no, arquivo) {
    if (!ts.isCallExpression(no) && !ts.isNewExpression(no)) return null;

    const { expression: alvo, typeArguments: tipos } = no;
    const metodo = ts.isPropertyAccessExpression(alvo) ? alvo.name.text : alvo.text;
    if (!tipos || !METODOS.has(metodo)) return null;

    return tipos.map((tipo) => {
        const nome = tipo.getText(arquivo);
        if (/^\w+Dto$/.test(nome)) return nome;

        const { line } = arquivo.getLineAndCharacterOfPosition(tipo.getStart(arquivo));
        throw new Error(`${arquivo.fileName}:${line + 1}: ${metodo}<${nome}> pede um DTO pelo nome`);
    });
}

/** Para o Nest e o ts-node. */
function before() {
    return (contexto) => (arquivo) => {
        const visitar = (no) => {
            const nomes = lerDtos(no, arquivo);
            const novo = ts.visitEachChild(no, visitar, contexto);
            if (!nomes) return novo;

            const valores = [...novo.arguments, ...nomes.map((nome) => ts.factory.createStringLiteral(nome))];
            const atualizar = ts.isNewExpression(novo) ? "updateNewExpression" : "updateCallExpression";
            return ts.factory[atualizar](novo, novo.expression, novo.typeArguments, valores);
        };
        return ts.visitNode(arquivo, visitar);
    };
}

/** Para o Vitest. Escreve no próprio texto, sem mudar o número das linhas. */
function transform(codigo, caminho) {
    if (!caminho.endsWith(".ts") || !codigo.includes("Dto>")) return null;

    const arquivo = ts.createSourceFile(caminho, codigo, ts.ScriptTarget.Latest, true);
    const trocas = [];
    const visitar = (no) => {
        const nomes = lerDtos(no, arquivo);
        if (nomes) {
            const valores = nomes.map((nome) => JSON.stringify(nome)).join(", ");
            const { end, length, hasTrailingComma } = no.arguments;
            trocas.push([end, length === 0 || hasTrailingComma ? ` ${valores}` : `, ${valores}`]);
        }
        ts.forEachChild(no, visitar);
    };
    visitar(arquivo);

    return trocas.sort(([a], [b]) => b - a).reduce(
        (texto, [fim, valor]) => texto.slice(0, fim) + valor + texto.slice(fim), codigo,
    );
}

module.exports = { before, vite: { name: "dto-tipo", enforce: "pre", transform } };
