#!/usr/bin/env node
// Lista os consumidores de um item compartilhado antes de alterá-lo (skill
// `gerenciamento-de-impacto`). Busca textual orientada — o resultado é ponto de partida,
// não prova: confira cada consumidor e procure usos dinâmicos que a busca não vê.
//
//   npm run impacto -- <arquivo>            importadores, seletor do componente, @use SCSS
//   npm run impacto -- --icone <nome>       uso no componente de ícone de cada site e literais
//   npm run impacto -- --simbolo <Nome>     ocorrências do identificador
//   acrescente --json para saída legível por máquina (usada pelo hook)
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

// ── CONFIGURAÇÃO ─────────────────────────────────────────────────────────────────────────
// adoção: única parte que muda entre projetos; o resto do arquivo é cópia do repositório-fonte.
export const CONFIG = {
    /** Pastas varridas (relativas à raiz). */
    areas: ["shared/src", "backend/src", "backend/test", "frontend/src", "frontend-v5/src"],
    extensoes: [".ts", ".html", ".scss"],
    ignorados: ["node_modules", "dist", ".angular", "coverage"],
    /** Pacote compartilhado importado por nome: consumidores achados pelos nomes exportados. */
    pacoteCompartilhado: { pasta: "shared/src/", nome: "@contratados-rpg/shared", manifesto: "shared/package.json", compilado: "./dist/" },
    /**
     * Sites que não se enxergam: seletor, `@use` e `var(--x)` casam por nome, e o de um site não é o
     * do outro. A primeira pasta de cada lista é a do site.
     */
    sites: [["frontend/", "docs/design/tema/"], ["frontend-v5/"]],
    /** Componente de ícone por nome (`<app-icone nome="x">`), um por site; lista vazia se não houver. */
    icones: [
        { pasta: "frontend/src/app/shared/icone/", consumidores: "frontend/", atributo: "nome" },
        { pasta: "frontend-v5/src/app/shared/icone/", consumidores: "frontend-v5/", atributo: "nome" },
    ],
    /** Zonas compartilhadas por definição: o hook lembra mesmo com poucos importadores diretos. */
    zonas: [
        "shared/src/",
        "frontend/src/app/shared/",
        "frontend/src/app/core/",
        "frontend/src/styles/",
        "frontend-v5/src/app/shared/",
        "frontend-v5/src/app/core/",
        "frontend-v5/src/styles/",
        "docs/design/tema/",
        "backend/src/core/",
    ],
    /** Fora das zonas, o hook lembra a partir deste número de consumidores diretos. */
    minimoConsumidores: 3,
};
// ─────────────────────────────────────────────────────────────────────────────────────────

const RAIZ_PADRAO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const EXTENSOES = new Set(CONFIG.extensoes);
const IGNORADOS = new Set(CONFIG.ignorados);

const normalizar = (caminho) => caminho.split(sep).join("/");

export function listarArquivos(raiz = RAIZ_PADRAO) {
    const arquivos = [];
    const visitar = (pasta) => {
        for (const entrada of readdirSync(pasta, { withFileTypes: true })) {
            if (IGNORADOS.has(entrada.name)) continue;
            const caminho = join(pasta, entrada.name);
            if (entrada.isDirectory()) visitar(caminho);
            else if (EXTENSOES.has(extname(entrada.name))) arquivos.push(normalizar(relative(raiz, caminho)));
        }
    };
    for (const area of CONFIG.areas) if (existsSync(join(raiz, area))) visitar(join(raiz, area));
    return arquivos;
}

function linhasQue(conteudo, teste) {
    const linhas = [];
    conteudo.split(/\r?\n/).forEach((linha, indice) => { if (teste(linha)) linhas.push(indice + 1); });
    return linhas;
}

const escapar = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const CODIGO = /\.(ts|tsx|js|jsx|mjs)$/;
const ESTILO = /\.s?css$/;
const TESTE = /\.(spec|test)\.[cm]?[jt]sx?$/;
const separarTestes = (consumidores) => ({
    consumidores: consumidores.filter((c) => !TESTE.test(c.arquivo)),
    testes: consumidores.filter((c) => TESTE.test(c.arquivo)),
});

/** Site de um caminho (índice em `CONFIG.sites`), ou -1 para o que serve a todos. */
const siteDe = (caminho) => (CONFIG.sites ?? []).findIndex((pastas) => pastas.some((pasta) => caminho.startsWith(pasta)));
/** Para o que se casa por nome: o item de um site só é consumido dentro dele. */
const mesmoSite = (alvo, consumidor) => siteDe(alvo) === -1 || siteDe(alvo) === siteDe(consumidor);

// Lido só quando há import para resolver; quem não instalou as dependências vê o erro na hora.
let typescript;
const carregarTypescript = () => (typescript ??= createRequire(import.meta.url)("typescript"));

/**
 * Os imports e os nomes exportados de um arquivo, lidos pelo parser do TypeScript.
 * `lista` são os pares [nome na origem, nome exposto]; nula quer dizer "pode usar qualquer nome".
 */
function lerModulo(arquivo, texto) {
    const ts = carregarTypescript();
    const fonte = ts.createSourceFile(arquivo, texto, ts.ScriptTarget.Latest, false);
    const imports = [];
    const nomes = new Set();
    const ligados = new Map(); // nome local de um import → de onde veio
    const linha = (no) => fonte.getLineAndCharacterOfPosition(no.getStart(fonte)).line + 1;
    const anotar = (tipo, no, lista = null, apelido) => imports.push({ tipo, especificador: no.text, linha: linha(no), lista, apelido });
    const par = (e) => [(e.propertyName ?? e.name).text, e.name.text];
    const declarados = (nome) => ts.isIdentifier(nome) ? nomes.add(nome.text)
        : nome.elements.forEach((e) => e.name && declarados(e.name));
    const locais = [];

    for (const no of fonte.statements) {
        if (ts.isImportDeclaration(no)) {
            const { name: padrao, namedBindings: ligacoes } = no.importClause ?? {};
            const lista = !padrao && ligacoes && ts.isNamedImports(ligacoes) ? ligacoes.elements.map(par) : null;
            anotar("import", no.moduleSpecifier, lista);
            const especificador = no.moduleSpecifier.text;
            if (padrao) ligados.set(padrao.text, { especificador, origem: "default" });
            if (ligacoes && ts.isNamespaceImport(ligacoes)) ligados.set(ligacoes.name.text, { especificador, origem: "*" });
            for (const [origem, local] of lista ?? []) ligados.set(local, { especificador, origem });
        } else if (ts.isExportDeclaration(no)) {
            const clausula = no.exportClause;
            if (!no.moduleSpecifier) locais.push(...clausula.elements.map((e) => [...par(e), linha(e.name)]));
            else if (!clausula) anotar("export", no.moduleSpecifier);
            else if (ts.isNamedExports(clausula)) anotar("export", no.moduleSpecifier, clausula.elements.map(par));
            else anotar("export", no.moduleSpecifier, null, clausula.name.text);
        } else if (ts.isExportAssignment(no)) {
            nomes.add("default");
        } else if (ts.getModifiers(no)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) {
            if (ts.getModifiers(no).some((m) => m.kind === ts.SyntaxKind.DefaultKeyword)) nomes.add("default");
            else if (ts.isVariableStatement(no)) no.declarationList.declarations.forEach((d) => declarados(d.name));
            else if (no.name) nomes.add(no.name.text);
        }
    }
    // `export { a as b }` sem origem: repasse, se `a` veio de um import; nome próprio, se não.
    for (const [local, exposto, na] of locais) {
        const ligado = ligados.get(local);
        if (!ligado) nomes.add(exposto);
        else if (ligado.origem === "*") imports.push({ tipo: "export", especificador: ligado.especificador, linha: na, lista: null, apelido: exposto });
        else imports.push({ tipo: "export", especificador: ligado.especificador, linha: na, lista: [[ligado.origem, exposto]] });
    }
    // `import("x")`, no código ou num tipo, em qualquer profundidade.
    if (texto.includes("import(")) {
        const visitar = (no) => {
            if (ts.isCallExpression(no) && no.expression.kind === ts.SyntaxKind.ImportKeyword && ts.isStringLiteralLike(no.arguments[0] ?? no)) anotar("import", no.arguments[0]);
            else if (ts.isImportTypeNode(no) && ts.isLiteralTypeNode(no.argument)) anotar("import", no.argument.literal);
            ts.forEachChild(no, visitar);
        };
        ts.forEachChild(fonte, visitar);
    }
    return { imports, nomes };
}

/** Subcaminhos publicados pelo pacote compartilhado, apontados para a fonte. */
function lerSubcaminhos(pacote, ler) {
    if (!pacote?.manifesto) return [];
    let exportados;
    try { exportados = JSON.parse(ler(pacote.manifesto)).exports ?? {}; } catch { return []; }
    return Object.entries(exportados).flatMap(([chave, destino]) => {
        const caminho = typeof destino === "string" ? destino : destino?.types ?? destino?.default;
        return caminho ? [[chave, caminho.replace(pacote.compilado, pacote.pasta).replace(/(\.d\.ts|\.js)$/, "")]] : [];
    });
}

/** Grafo de imports resolvido até o arquivo, seguindo os reexports dos `index.ts`. */
function grafoDeImports(arquivos, ler) {
    const pacote = CONFIG.pacoteCompartilhado;
    const conjunto = new Set(arquivos);
    const subcaminhos = lerSubcaminhos(pacote, ler);
    const achar = (base) => {
        const limpo = base.replace(/\/$/, "").replace(/\.js$/, "");
        return [limpo, `${limpo}.ts`, `${limpo}/index.ts`].find((candidato) => conjunto.has(candidato));
    };

    const resolver = (origem, especificador) => {
        if (especificador.startsWith(".")) return achar(normalizar(join(dirname(origem), especificador)));
        if (!pacote || (especificador !== pacote.nome && !especificador.startsWith(`${pacote.nome}/`))) return undefined;
        const sub = `.${especificador.slice(pacote.nome.length)}`;
        for (const [chave, destino] of subcaminhos) {
            const [antes, depois] = chave.split("*");
            if (depois === undefined) {
                if (chave === sub) return achar(destino);
            } else if (sub.startsWith(antes) && sub.endsWith(depois)) {
                return achar(destino.replace("*", sub.slice(antes.length, sub.length - depois.length)));
            }
        }
        return achar(normalizar(join(pacote.pasta, sub)));
    };

    const lidos = new Map();
    const modulo = (arquivo) => {
        if (!lidos.has(arquivo)) {
            const lido = lerModulo(arquivo, ler(arquivo));
            for (const item of lido.imports) item.modulo = resolver(arquivo, item.especificador);
            lidos.set(arquivo, lido);
        }
        return lidos.get(arquivo);
    };

    const expostos = new Map();
    /** Os nomes que um módulo exporta: os dele e os que chegam por `export *`, mesmo em ciclo. */
    const nomesDe = (raiz) => {
        if (!expostos.has(raiz)) {
            const nomes = new Set();
            const fila = new Set([raiz]);
            for (const arquivo of fila) {
                const { imports, nomes: proprios } = modulo(arquivo);
                proprios.forEach((nome) => nomes.add(nome));
                for (const item of imports.filter((i) => i.tipo === "export" && i.modulo)) {
                    if (item.lista) item.lista.forEach(([, exposto]) => nomes.add(exposto));
                    else if (item.apelido) nomes.add(item.apelido);
                    else fila.add(item.modulo);
                }
            }
            expostos.set(raiz, nomes);
        }
        return expostos.get(raiz);
    };

    return { modulo, nomesDe };
}

/** Para cada módulo, os nomes que ele exporta e que nascem no alvo. Repete até nada mudar. */
function nomesVindosDoAlvo(alvo, codigos, { modulo, nomesDe }) {
    const vindos = new Map([[alvo, nomesDe(alvo)]]);
    const repasses = codigos.filter((a) => a !== alvo)
        .map((a) => [a, modulo(a).imports.filter((i) => i.tipo === "export" && i.modulo)])
        .filter(([, itens]) => itens.length);
    for (let mudou = true; mudou;) {
        mudou = false;
        for (const [arquivo, itens] of repasses) {
            const nomes = vindos.get(arquivo) ?? new Set();
            const antes = nomes.size;
            for (const item of itens) {
                const deles = vindos.get(item.modulo);
                if (!deles?.size) continue;
                if (item.lista) item.lista.forEach(([nome, exposto]) => deles.has(nome) && nomes.add(exposto));
                else if (item.apelido) nomes.add(item.apelido);
                else deles.forEach((nome) => nomes.add(nome));
            }
            if (nomes.size > antes) {
                vindos.set(arquivo, nomes);
                mudou = true;
            }
        }
    }
    return vindos;
}

/** Importadores, por caminho relativo ou pelo pacote compartilhado, direto ou através de um `index.ts`. */
function importadoresTs(alvo, arquivos, ler) {
    const grafo = grafoDeImports(arquivos, ler);
    const pacote = CONFIG.pacoteCompartilhado;
    const codigos = arquivos.filter((a) => CODIGO.test(a));
    const vindos = nomesVindosDoAlvo(alvo, codigos, grafo);

    const consumidores = [];
    for (const arquivo of codigos) {
        if (arquivo === alvo) continue;
        const casados = [];
        const usados = new Set();
        for (const item of grafo.modulo(arquivo).imports) {
            if (!item.modulo) continue;
            const deles = item.modulo === alvo ? null : vindos.get(item.modulo);
            if (item.modulo !== alvo && !deles?.size) continue;
            const pedidos = (item.lista ?? []).map(([nome]) => nome).filter((nome) => !deles || deles.has(nome));
            if (deles && item.lista && !pedidos.length) continue;
            casados.push(item);
            pedidos.forEach((nome) => usados.add(nome));
        }
        if (!casados.length) continue;
        const doPacote = casados.find((item) => pacote && item.especificador.startsWith(pacote.nome));
        consumidores.push({
            arquivo,
            motivo: doPacote ? `${doPacote.especificador}: ${[...usados].join(", ") || "tudo"}` : "import",
            linhas: [...new Set(casados.map((item) => item.linha))].sort((a, b) => a - b),
        });
    }
    return consumidores;
}

/** Templates que usam o seletor de um componente/diretiva Angular. */
function usuariosDoSeletor(alvoTs, arquivos, ler) {
    const seletor = ler(alvoTs).match(/selector:\s*["'`]([^"'`]+)["'`]/)?.[1];
    if (!seletor) return { seletor: null, consumidores: [] };
    const padroes = [];
    for (const parte of seletor.split(",").map((p) => p.trim())) {
        const elemento = parte.match(/^([a-z][\w-]*)/)?.[1];
        const atributos = [...parte.matchAll(/\[([\w-]+)/g)].map((m) => m[1]);
        if (atributos.length) atributos.forEach((a) => padroes.push(new RegExp(`[\\s<]${escapar(a)}(?=[\\s=>/])`)));
        else if (elemento) padroes.push(new RegExp(`<${escapar(elemento)}(?=[\\s>/])`));
    }
    const proprio = alvoTs.replace(CODIGO, "");
    const consumidores = [];
    for (const arquivo of arquivos) {
        if (arquivo.startsWith(proprio) || ESTILO.test(arquivo) || !mesmoSite(alvoTs, arquivo)) continue;
        const linhas = linhasQue(ler(arquivo), (l) => padroes.some((p) => p.test(l)));
        if (linhas.length) consumidores.push({ arquivo, motivo: `seletor ${seletor}`, linhas });
    }
    return { seletor, consumidores };
}

/** `@use`/`@forward`/`@import` que resolvem para o parcial SCSS e usos das custom properties. */
function usuariosScss(alvo, arquivos, ler) {
    const nome = basename(alvo).replace(/^_/, "").replace(ESTILO, "");
    const pasta = basename(dirname(alvo));
    const consumidores = [];
    for (const arquivo of arquivos) {
        if (arquivo === alvo || !ESTILO.test(arquivo) || !mesmoSite(alvo, arquivo)) continue;
        const linhas = linhasQue(ler(arquivo), (l) => {
            const especificador = l.match(/@(?:use|forward|import)\s+["']([^"']+)["']/)?.[1];
            if (!especificador) return false;
            const partes = especificador.split("/");
            const ultimo = partes.at(-1).replace(/^_/, "").replace(ESTILO, "");
            return ultimo === nome && (partes.length === 1 || partes.at(-2) === pasta || partes.at(-2) === "..");
        });
        if (linhas.length) consumidores.push({ arquivo, motivo: "@use", linhas });
    }
    const propriedades = [...new Set([...ler(alvo).matchAll(/^\s*(--[\w-]+)\s*:/gm)].map((m) => m[1]))];
    if (propriedades.length) {
        const padrao = new RegExp(`var\\((${propriedades.map(escapar).join("|")})[,)]`);
        for (const arquivo of arquivos) {
            if (arquivo === alvo || !mesmoSite(alvo, arquivo) || consumidores.some((c) => c.arquivo === arquivo)) continue;
            const linhas = linhasQue(ler(arquivo), (l) => padrao.test(l));
            if (linhas.length) consumidores.push({ arquivo, motivo: "custom property", linhas });
        }
    }
    return consumidores;
}

export function consumidoresDoArquivo(alvoInformado, { raiz = RAIZ_PADRAO, arquivos = listarArquivos(raiz), ler } = {}) {
    const lerArquivo = ler ?? ((caminho) => readFileSync(join(raiz, caminho), "utf8"));
    let alvo = normalizar(relative(raiz, resolve(raiz, alvoInformado)));
    const notas = [];
    const componente = alvo.replace(/\.(html|s?css)$/, ".ts");
    if (componente !== alvo && arquivos.includes(componente)) {
        notas.push(`Template/estilo de ${componente}: consumidores do componente.`);
        alvo = componente;
    }
    let consumidores = [];
    if (ESTILO.test(alvo)) consumidores = usuariosScss(alvo, arquivos, lerArquivo);
    else if (CODIGO.test(alvo)) {
        consumidores = importadoresTs(alvo, arquivos, lerArquivo);
        const { seletor, consumidores: doSeletor } = usuariosDoSeletor(alvo, arquivos, lerArquivo);
        if (seletor) {
            notas.push(`Seletor: ${seletor}`);
            for (const consumidor of doSeletor) if (!consumidores.some((c) => c.arquivo === consumidor.arquivo)) consumidores.push(consumidor);
        }
    }
    if (CONFIG.icones?.some(({ pasta }) => alvo.startsWith(pasta))) notas.push("Ícone: o impacto real é por glifo — rode também `npm run impacto -- --icone <nome>`.");
    return { alvo, notas, ...separarTestes(consumidores) };
}

export function consumidoresDoIcone(nome, { raiz = RAIZ_PADRAO, arquivos = listarArquivos(raiz), ler } = {}) {
    const lerArquivo = ler ?? ((caminho) => readFileSync(join(raiz, caminho), "utf8"));
    if (!CONFIG.icones?.length) throw new Error("CONFIG.icones não configurado neste projeto.");
    const consumidores = [];
    for (const { pasta, consumidores: prefixo, atributo } of CONFIG.icones) {
        const direto = new RegExp(`\\b${atributo}=["']${escapar(nome)}["']`);
        const literal = new RegExp(`["']${escapar(nome)}["']`);
        for (const arquivo of arquivos.filter((a) => a.startsWith(prefixo) && !a.startsWith(pasta) && !ESTILO.test(a))) {
            const conteudo = lerArquivo(arquivo);
            const diretas = linhasQue(conteudo, (l) => direto.test(l));
            const literais = linhasQue(conteudo, (l) => !direto.test(l) && literal.test(l));
            if (diretas.length) consumidores.push({ arquivo, motivo: "uso direto", linhas: diretas });
            if (literais.length) consumidores.push({ arquivo, motivo: "literal (conferir se é ícone)", linhas: literais });
        }
    }
    return { alvo: `ícone ${nome}`, notas: [], ...separarTestes(consumidores) };
}

export function consumidoresDoSimbolo(nome, { raiz = RAIZ_PADRAO, arquivos = listarArquivos(raiz), ler } = {}) {
    const lerArquivo = ler ?? ((caminho) => readFileSync(join(raiz, caminho), "utf8"));
    const padrao = new RegExp(`(?<![\\w$-])${escapar(nome)}(?![\\w$-])`);
    const consumidores = [];
    for (const arquivo of arquivos) {
        const linhas = linhasQue(lerArquivo(arquivo), (l) => padrao.test(l));
        if (linhas.length) consumidores.push({ arquivo, motivo: "ocorrência", linhas });
    }
    return { alvo: `símbolo ${nome}`, notas: [], ...separarTestes(consumidores) };
}

function imprimir({ alvo, notas, consumidores, testes }) {
    console.log(`Impacto de ${alvo}: ${consumidores.length} consumidor(es), ${testes.length} teste(s).`);
    for (const nota of notas) console.log(`  · ${nota}`);
    const porArea = Map.groupBy(consumidores, (c) => c.arquivo.split("/")[0]);
    for (const [area, itens] of porArea) {
        console.log(`\n${area} (${itens.length})`);
        for (const { arquivo, motivo, linhas } of itens) console.log(`  ${arquivo}${linhas.length ? `:${linhas.join(",")}` : ""}  — ${motivo}`);
    }
    if (testes.length) console.log(`\ntestes (${testes.length})\n${testes.map((t) => `  ${t.arquivo}`).join("\n")}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const argumentos = process.argv.slice(2);
    const json = argumentos.includes("--json");
    const resto = argumentos.filter((a) => a !== "--json");
    let resultado;
    if (resto[0] === "--icone" && resto[1]) resultado = consumidoresDoIcone(resto[1]);
    else if (resto[0] === "--simbolo" && resto[1]) resultado = consumidoresDoSimbolo(resto[1]);
    else if (resto[0] && !resto[0].startsWith("--") && existsSync(resolve(RAIZ_PADRAO, resto[0])) && statSync(resolve(RAIZ_PADRAO, resto[0])).isFile()) resultado = consumidoresDoArquivo(resto[0]);
    else {
        console.error("Uso: npm run impacto -- <arquivo> | --icone <nome> | --simbolo <Nome> [--json]");
        process.exit(1);
    }
    if (json) console.log(JSON.stringify(resultado));
    else imprimir(resultado);
}
