/**
 * Conta, no site da 5.0.0, o que é feito à mão onde há componente de `shared/ui/`, e não deixa subir:
 *
 * - **cru:** `button`, `input`, `select` ou `textarea` sem componente;
 * - **redesenhado:** `app-botao`/`app-botao-icone`/`app-linha`/`app-opcao` cuja classe local redefine fundo, borda, letra ou recorte.
 *
 * A base (`componentes-a-mao.base.json`) guarda a conta por arquivo. A conta é por texto: não vê `div` com
 * `(click)`, regra que chega por seletor descendente (`.barra .botao`) nem estilo de `@use` de outro arquivo.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const BASE = "scripts/componentes-a-mao.base.json";
const CONTADOR = "scripts/componentes-a-mao.mjs";

const FONTE = /^frontend-v5\/src\/app\/(?!.*(?:shared\/(?:ui|icone)\/|\/testing\/|\.spec\.ts$)).*\.(?:html|ts|scss)$/;
const MEDIDAS = { crus: "controle sem componente", redesenhados: "componente redesenhado por classe local" };
const ATRIBUTOS = `((?:"[^"]*"|'[^']*'|[^>"'])*)`;
const SEM_COMPONENTE_PROPRIO = /\stype="(?:checkbox|radio|file|range|hidden|color)"/;
const VISUAL = /^\s*(?:background|border|font|letter-spacing|text-transform|box-shadow|clip-path)[\w-]*\s*:/;

/** Nomes de classe que alguma regra do SCSS redesenha, com o `&` resolvido. */
function classesRedesenhadas(scss) {
    const limpo = scss.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1").replace(/#\{[^}]*\}/g, "x");
    const classes = new Set();
    const pilha = [[""]];
    let trecho = "";

    const declarar = () => {
        if (VISUAL.test(trecho)) {
            for (const seletor of pilha.at(-1)) {
                const alvo = seletor.replace(/:not\([^)]*\)/g, "").trim().split(/[\s>+~]+/).at(-1);
                for (const classe of alvo.matchAll(/\.([\w-]+)/g)) classes.add(classe[1]);
            }
        }
        trecho = "";
    };

    for (const caractere of limpo) {
        if (caractere === "{") {
            const seletor = trecho.trim();
            const pais = pilha.at(-1);
            pilha.push(seletor.startsWith("@") ? pais : seletor.split(",").flatMap(parte => pais.map(pai =>
                parte.includes("&") ? parte.trim().replaceAll("&", pai) : `${pai} ${parte.trim()}`)));
            trecho = "";
        } else if (caractere === ";") {
            declarar();
        } else if (caractere === "}") {
            declarar();
            if (pilha.length > 1) pilha.pop();
        } else {
            trecho += caractere;
        }
    }
    return classes;
}

/** Os casos de um template, cada um como "linha N: <tag>". */
function casosDoTemplate(template, redesenhadas) {
    const html = template.replace(/<!--[\s\S]*?-->/g, comentario => comentario.replace(/[^\n]/g, " "));
    // O campo e o valor editável recebem o controle digitado do consumidor: é o uso deles.
    const embrulhados = [...html.matchAll(
        new RegExp(`<(app-campo|app-valor-editavel|label)\\b${ATRIBUTOS}>[\\s\\S]*?</\\1\\s*>`, "g"))]
        .filter(bloco => bloco[1] !== "label" || /\sapp-campo\b/.test(bloco[2]))
        .map(bloco => [bloco.index, bloco.index + bloco[0].length]);
    const casos = { crus: [], redesenhados: [] };

    for (const elemento of html.matchAll(new RegExp(`<(button|a|span|input|select|textarea)\\b${ATRIBUTOS}>`, "g"))) {
        const [, tag, atributos] = elemento;
        const nomes = atributos.replace(/"[^"]*"|'[^']*'/g, '""');
        const caso = `linha ${html.slice(0, elemento.index).split("\n").length}: <${tag}>`;
        if (/\sapp-(?:botao(?:-icone)?|linha|opcao)(?=[\s=/]|$)/.test(nomes)) {
            const estaticas = /\sclass="([^"]*)"/.exec(atributos)?.[1].split(/\s+/) ?? [];
            const ligadas = [...atributos.matchAll(/\[class\.([\w-]+)\]/g)].map(ligada => ligada[1]);
            const classe = [...estaticas, ...ligadas].find(nome => redesenhadas.has(nome));
            if (classe) casos.redesenhados.push(`${caso} .${classe}`);
        } else if (tag !== "a" && tag !== "span" && !/\sapp-[a-z]/.test(nomes) && !SEM_COMPONENTE_PROPRIO.test(atributos)
            && !(tag !== "button" && embrulhados.some(([inicio, fim]) => elemento.index > inicio && elemento.index < fim))) {
            casos.crus.push(caso);
        }
    }
    return casos;
}

const literais = (texto, chave) =>
    [...texto.matchAll(new RegExp(`\\b${chave}:\\s*\\[?\\s*(\`|'|")([\\s\\S]*?)\\1`, "g"))].map(achado => achado[2]);

/** Casos por arquivo de template (`.html`, ou o `.ts` que o escreve), nas duas medidas. */
export function contar(caminhos, lerArquivo) {
    const fontes = new Set(caminhos.filter(caminho => FONTE.test(caminho)));
    const ler = caminho => fontes.has(caminho) ? lerArquivo(caminho).toString("utf8").replace(/\r\n/g, "\n") : "";
    const resultado = { crus: {}, redesenhados: {} };

    for (const caminho of [...fontes].sort()) {
        if (caminho.endsWith(".scss")) continue;
        const semExtensao = caminho.replace(/\.(?:html|ts)$/, "");
        const ts = ler(`${semExtensao}.ts`);
        const templates = caminho.endsWith(".html") ? [ler(caminho)] : literais(ts, "template");
        if (!templates.length) continue;
        const redesenhadas = classesRedesenhadas([ler(`${semExtensao}.scss`), ...literais(ts, "styles")].join("\n"));
        for (const casos of templates.map(template => casosDoTemplate(template, redesenhadas))) {
            for (const medida of Object.keys(MEDIDAS)) {
                if (casos[medida].length) (resultado[medida][caminho] ??= []).push(...casos[medida]);
            }
        }
    }
    return resultado;
}

const quantidades = casos => Object.fromEntries(Object.keys(MEDIDAS).map(medida => [medida,
    Object.fromEntries(Object.entries(casos[medida]).map(([caminho, lista]) => [caminho, lista.length]))]));

const total = contagem => Object.values(contagem ?? {}).reduce((soma, quantidade) => soma + quantidade, 0);

/** Um erro por arquivo cuja conta difere da base, para cima ou para baixo. */
export function comparar(atual, base) {
    return Object.entries(MEDIDAS).flatMap(([medida, rotulo]) => {
        const arquivos = new Set([...Object.keys(atual[medida]), ...Object.keys(base[medida] ?? {})]);
        return [...arquivos].sort().flatMap(arquivo => {
            const agora = atual[medida][arquivo] ?? 0;
            const antes = base[medida]?.[arquivo] ?? 0;
            if (agora === antes) return [];
            const mudanca = `${arquivo}: ${rotulo} foi de ${antes} para ${agora}.`;
            return [agora > antes
                ? `${mudanca} Use o componente de shared/ui; onde está: npm run repo:componentes -- --listar.`
                : `${mudanca} Guarde o ganho: npm run repo:componentes -- --gravar.`];
        });
    });
}

/** A base nova, recusada quando o total de uma medida sobe. Mudar um caso de arquivo é aceito. */
export function novaBase(atual, antiga) {
    const erros = antiga ? Object.entries(MEDIDAS).flatMap(([medida, rotulo]) => {
        const antes = total(antiga[medida]);
        const agora = total(atual[medida]);
        return agora > antes ? [`O total de ${rotulo} subiu de ${antes} para ${agora}: a base não foi regravada. `
            + `Se o caso novo não é um botão comum, some-o à mão em ${BASE} e diga o motivo no commit.`] : [];
    }) : [];
    return { erros, base: atual };
}

export function verificarComponentes(caminhos, lerArquivo) {
    // Enquanto o contador não está no índice, o commit de quem ainda não o tem não é barrado.
    if (!caminhos.includes(BASE)) {
        return caminhos.includes(CONTADOR)
            ? [`${BASE}: falta a linha de base dos controles feitos à mão; npm run repo:componentes -- --gravar.`] : [];
    }
    return comparar(quantidades(contar(caminhos, lerArquivo)), JSON.parse(lerArquivo(BASE).toString("utf8")));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const argumentos = process.argv.slice(2);
    if (argumentos.some(argumento => !["--listar", "--gravar"].includes(argumento))) {
        console.error("Uso: node scripts/componentes-a-mao.mjs [--listar] [--gravar]");
        process.exitCode = 2;
    } else {
        const git = comando => execFileSync("git", comando, { encoding: "utf8" });
        const raiz = git(["rev-parse", "--show-toplevel"]).trim();
        const caminhos = git(["-C", raiz, "ls-files", "--cached", "--others", "--exclude-standard", "-z"])
            .split("\0").filter(caminho => caminho && existsSync(resolve(raiz, caminho)));
        const casos = contar(caminhos, caminho => readFileSync(resolve(raiz, caminho)));
        const atual = quantidades(casos);

        if (argumentos.includes("--listar")) {
            for (const [medida, rotulo] of Object.entries(MEDIDAS)) {
                console.log(`\n== ${rotulo}: ${total(atual[medida])}`);
                for (const [arquivo, lista] of Object.entries(casos[medida])) {
                    console.log(arquivo);
                    for (const caso of lista) console.log(`  ${caso}`);
                }
            }
        }
        if (argumentos.includes("--gravar")) {
            const destino = resolve(raiz, BASE);
            const antiga = existsSync(destino) ? JSON.parse(readFileSync(destino, "utf8")) : null;
            const { erros, base } = novaBase(atual, antiga);
            if (erros.length) {
                console.error(erros.join("\n"));
                process.exitCode = 1;
            } else {
                writeFileSync(destino, `${JSON.stringify(base, null, 4)}\n`);
            }
        }
        console.log(Object.entries(MEDIDAS).map(([medida, rotulo]) => `${rotulo}: ${total(atual[medida])}`).join(" | "));
    }
}
