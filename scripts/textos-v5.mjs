/**
 * Grava em `shared/src/motores/v5/textos/` os textos do livro da 5.0.0 que a ficha mostra. Rode
 * depois de copiar um livro novo: `npm run regras:textos-v5`. O teste `textos.spec.ts` acusa um
 * texto velho.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const RAIZ = new URL("../", import.meta.url);
const requerer = createRequire(import.meta.url);
const motor = (area) =>
    requerer(fileURLToPath(new URL(`shared/dist/motores/v5/${area}/index.js`, RAIZ)));

const LARGURA = 100;
const linhas = readFileSync(new URL("docs/core/sistema-v5.0.0.md", RAIZ), "utf8").split("\n");

const limpar = (texto) => texto.replace(/[*`]/g, "").replace(/\\\|/g, "|").trim();

/** O parágrafo que começa numa linha, com as linhas seguintes até a linha em branco. */
function lerParagrafo(inicio) {
    const fim = linhas.findIndex((linha, indice) => indice > inicio && linha.trim() === "");
    return linhas.slice(inicio, fim);
}

function lerHabilidade(nome, inicial) {
    const marca = `**◆ ${nome}${inicial ? " (inicial)" : ""}** [`;
    const inicio = linhas.findIndex((linha) => linha.startsWith(marca));
    if (inicio < 0) throw new Error(`O livro não tem a habilidade "${nome}".`);
    const [primeira, ...resto] = lerParagrafo(inicio);
    return [primeira.slice(primeira.indexOf("]") + 1), ...resto].map(limpar).join("\n");
}

function lerMaestria(nome) {
    const comeco = linhas.indexOf("### Maestrias");
    const inicio = linhas.indexOf(`**${nome}**`, comeco);
    if (inicio < 0) throw new Error(`O livro não tem a Maestria "${nome}".`);
    return lerParagrafo(inicio + 2).map(limpar).join("\n");
}

/** Um literal de texto em pedaços que cabem na largura do repositório. */
function escreverTexto(texto) {
    const pedacos = [];
    let atual = "";
    for (const palavra of texto.split(/(?<=[ \n])/)) {
        if (JSON.stringify(atual + palavra).length > LARGURA - 12) {
            pedacos.push(atual);
            atual = "";
        }
        atual += palavra;
    }
    return [...pedacos, atual].map((pedaco) => JSON.stringify(pedaco)).join("\n        + ");
}

function gravar(arquivo, nomeConstante, tipo, fonte, textos) {
    const corpo = Object.entries(textos)
        .map(([chave, texto]) => `    [${tipo}.${chave}]:\n        ${escreverTexto(texto)},\n`)
        .join("");
    const destino = new URL(`shared/src/motores/v5/textos/${arquivo}.dados.ts`, RAIZ);
    writeFileSync(destino, `import { ${tipo} } from "../enums";

/**
 * Gerado por \`npm run regras:textos-v5\`. Não edite: mude o livro e gere de novo.
 *
 * Fonte: docs/core/sistema-v5.0.0.md —
 * ${fonte}.
 */
export const ${nomeConstante}: Readonly<Record<${tipo}, string>> = {
${corpo}};
`);
}

const mapear = (dados, ler) =>
    Object.fromEntries(Object.entries(dados).map(([chave, dado]) => [chave, ler(dado)]));

gravar(
    "habilidades", "TEXTOS_HABILIDADES", "HabilidadeEnum",
    "\"Classes e Arquétipos\", \"Subclasse: Experimentos\" e \"Habilidades Gerais\"",
    mapear(motor("habilidades").HABILIDADES, ({ nome, inicial }) => lerHabilidade(nome, inicial)),
);
gravar(
    "maestrias", "TEXTOS_MAESTRIAS", "MaestriaEnum", "\"Maestrias\"",
    mapear(motor("maestrias").MAESTRIAS, ({ nome }) => lerMaestria(nome)),
);
