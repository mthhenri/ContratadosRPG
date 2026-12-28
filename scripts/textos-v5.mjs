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

/** As linhas de um título até o próximo do mesmo tamanho ou maior. */
function lerSecao(titulo) {
    const inicio = linhas.findIndex((linha) => /^#+ (.*)$/.exec(linha)?.[1] === titulo);
    if (inicio < 0) throw new Error(`O livro não tem a seção "${titulo}".`);
    const tamanho = linhas[inicio].indexOf(" ");
    const fim = linhas.findIndex((linha, indice) =>
        indice > inicio && /^#+ /.test(linha) && linha.indexOf(" ") <= tamanho);
    return linhas.slice(inicio + 1, fim);
}

const COLUNAS_ITEM = ["Efeito", "Propriedade", "Espaços e efeito"];

/** O que cada linha das tabelas de equipamento diz do item, pelo nome dele. */
function lerItens(titulos) {
    const textos = new Map();
    for (const titulo of titulos) {
        let coluna = -1;
        for (const linha of lerSecao(titulo)) {
            if (!linha.startsWith("|")) {
                coluna = -1;
                continue;
            }
            const celulas = linha.slice(1, -1).split(/(?<!\\)\|/).map(limpar);
            if (coluna < 0) coluna = celulas.findIndex((celula) => COLUNAS_ITEM.includes(celula));
            else if (celulas[coluna] !== "—") textos.set(celulas[0], celulas[coluna]);
        }
    }
    return textos;
}

/**
 * O texto de cada modificação de uma categoria. As que dividem um título dividem o texto, que as
 * cita na ordem do título: por isso ele vai na frente.
 */
function lerModificacoes(categoria) {
    const secao = lerSecao(categoria);
    const textos = new Map();
    secao.forEach((linha, indice) => {
        if (!/^■[■□]*$/.test(linha.trim())) return;
        const fim = secao.findIndex((outra, onde) =>
            onde > indice && outra.startsWith("*Bloqueia:*"));
        const corpo = secao.slice(indice + 1, fim).filter((outra) => outra.trim() !== "")
            .map(limpar).join("\n");
        const titulo = limpar(secao[indice - 2]);
        const nomes = titulo.split(" · ");
        const texto = nomes.length > 1 ? `${titulo}: ${corpo}` : corpo;
        for (const nome of nomes) textos.set(nome, texto);
    });
    return textos;
}

/** O texto de um molde de Dom, sem as tabelas, até o começo do próximo. */
function lerMolde(nome, nomes) {
    const secao = lerSecao("Dom");
    const inicio = secao.findIndex((linha) => linha.startsWith(`**${nome}.** `));
    if (inicio < 0) throw new Error(`O livro não tem o molde "${nome}".`);
    const fim = secao.findIndex((linha, indice) => indice > inicio
        && ["Módulo Zero", ...nomes].some((outro) => linha.startsWith(`**${outro}.** `)));
    return secao.slice(inicio, fim)
        .filter((linha) => linha.trim() !== "" && !linha.startsWith("|"))
        .map((linha) => limpar(linha).replace(/^- /, ""))
        .join("\n").slice(`${nome}. `.length);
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

const escreverLinhas = (tipo, textos, recuo = "") => Object.entries(textos)
    .map(([chave, texto]) => `    [${tipo}.${chave}]:\n        ${escreverTexto(texto)},\n`)
    .join("").replace(/^(?=.)/gm, recuo);

function gravar(arquivo, nomeConstante, tipo, fonte, textos, parcial = false) {
    const corpo = escreverLinhas(tipo, textos);
    const registro = `Record<${tipo}, string>`;
    const destino = new URL(`shared/src/motores/v5/textos/${arquivo}.dados.ts`, RAIZ);
    writeFileSync(destino, `import { ${tipo} } from "../enums";

/**
 * Gerado por \`npm run regras:textos-v5\`. Não edite: mude o livro e gere de novo.
 *
 * Fonte: docs/core/sistema-v5.0.0.md —
 * ${fonte}.
 */
export const ${nomeConstante}: Readonly<${parcial ? `Partial<${registro}>` : registro}> = {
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


const { NOME_MOLDE_DOM } = motor("fragmentos");
gravar(
    "moldes", "TEXTOS_MOLDES", "MoldeDomEnum", "\"Dom\", sem as tabelas",
    mapear(NOME_MOLDE_DOM, (nome) => lerMolde(nome, Object.values(NOME_MOLDE_DOM))),
);
const textosAmplificadores = lerItens(["Lista de Amplificadores"]);
gravar(
    "amplificadores", "TEXTOS_AMPLIFICADORES", "AmplificadorEnum", "\"Lista de Amplificadores\"",
    mapear(motor("amplificadores").AMPLIFICADORES, ({ nome }) => textosAmplificadores.get(nome)),
);

const { ITENS, MODIFICACOES, NOME_CATEGORIA_ITEM, NOME_MODIFICACAO } = motor("equipamento");
const textosItens = lerItens(Object.values(NOME_CATEGORIA_ITEM));
gravar(
    "itens", "TEXTOS_ITENS", "ItemEnum",
    "tabelas de \"Equipamentos\". Fica fora quem não tem texto na tabela, como as armas",
    Object.fromEntries(Object.entries(ITENS).flatMap(([item, { nome }]) =>
        (textosItens.has(nome) ? [[item, textosItens.get(nome)]] : []))),
    true,
);

const corpoModificacoes = Object.entries(MODIFICACOES)
    .filter(([, lista]) => Object.keys(lista).length > 0)
    .map(([categoria, lista]) => {
        const textos = lerModificacoes(NOME_CATEGORIA_ITEM[categoria]);
        const linhasModificacao = escreverLinhas(
            "ModificacaoEnum",
            Object.fromEntries(Object.keys(lista).map((modificacao) => {
                const texto = textos.get(NOME_MODIFICACAO[modificacao]);
                if (!texto) throw new Error(`O livro não tem ${modificacao} em ${categoria}.`);
                return [modificacao, texto];
            })),
            "    ",
        );
        return `    [CategoriaItemEnum.${categoria}]: {\n${linhasModificacao}    },\n`;
    }).join("");
writeFileSync(
    new URL("shared/src/motores/v5/textos/modificacoes.dados.ts", RAIZ),
    `import { CategoriaItemEnum, ModificacaoEnum } from "../enums";

/**
 * Gerado por \`npm run regras:textos-v5\`. Não edite: mude o livro e gere de novo.
 *
 * A mesma modificação pode dizer outra coisa em outra categoria.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — as listas de cada categoria de "Equipamentos".
 */
export const TEXTOS_MODIFICACOES: Readonly<Partial<Record<
    CategoriaItemEnum, Readonly<Partial<Record<ModificacaoEnum, string>>>
>>> = {
${corpoModificacoes}};
`,
);
