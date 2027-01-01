import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { verificarComponentes } from "./componentes-a-mao.mjs";

/** Confere destinos de documentação e artefatos na lista candidata ao versionamento. */
export function verificarCaminhos(caminhos) {
    const arquivos = new Set(caminhos);
    const erros = [];
    for (const caminho of arquivos) {
        if (/^(?:(?:docs\/)?(?:reviews|auditorias|superpowers|plans|propostas)\/|docs\/design\/propostas\/|\.artifacts\/|\.planning\/)/i
            .test(caminho) || caminho === "cenario.json") {
            erros.push(`${caminho}: material de tarefa deve viver junto da spec; saída bruta em .artifacts/.`);
        }
        if (/(?:^|\/)(?:capturas|screenshots|test-results|playwright-report)\//i.test(caminho)
            || /^docs\/design\/(?:auditoria|review)[^/]*\.md$/i.test(caminho)
            || /(?:^|\/)(?:captura|screenshot|prancha-\d)[^/]*\.(?:png|jpe?g|webp)$/i.test(caminho)) {
            erros.push(`${caminho}: evidência de execução deve ficar em .artifacts/.`);
        }
        if (/\.(?:png|jpe?g|webp|gif|avif|bmp|mp4|webm)$/i.test(caminho)
            && !/^(?:frontend(?:-v5)?\/(?:public|src\/assets)\/|backend\/tools\/database\/assets\/|docs\/(?:core|design\/(?:examples|assets))\/)/.test(caminho)
            && !/(?:^|\/)(?:fixtures|__fixtures__)\//.test(caminho)) {
            erros.push(`${caminho}: mídia fora de fonte/asset/fixture canônicos; evidência vai em .artifacts/.`);
        }
        if (/\.spec\.md$/i.test(caminho)
            && !/^docs\/specs\/(?:backlog|active|done|discarded)\/[^/]+\.spec\.md$/.test(caminho)
            && caminho !== "docs/specs/TEMPLATE.spec.md"
            && caminho !== "docs/SYSTEM.SPEC.md") {
            erros.push(`${caminho}: spec fora do fluxo backlog → active → done.`);
        }
        if (!caminho.startsWith("docs/specs/")) continue;
        if (/\.(?:png|jpe?g|webp|gif|avif|bmp|mp4|webm|zip|pdf|log)$/i.test(caminho)) {
            erros.push(`${caminho}: captura/binário/log de execução não pode ser versionado em specs.`);
        }
        const partes = caminho.split("/");
        if (partes.length === 3) {
            if (!["README.md", "TEMPLATE.spec.md"].includes(partes[2])) {
                erros.push(`${caminho}: arquivo solto na raiz de specs.`);
            }
            continue;
        }
        if (!["backlog", "active", "done", "discarded"].includes(partes[2])) {
            erros.push(`${caminho}: pasta paralela ao ciclo de specs.`);
        } else if (partes.length === 4) {
            if (!partes[3].endsWith(".spec.md") && !partes[3].startsWith("INDEX-")
                && partes[3] !== ".gitkeep") {
                erros.push(`${caminho}: anexo deve ficar na pasta da tarefa.`);
            }
        } else if (!arquivos.has(`docs/specs/${partes[2]}/${partes[3]}.spec.md`)) {
            erros.push(`${caminho}: anexo órfão; falta spec proprietária no mesmo estado.`);
        }
    }
    return erros;
}

/** Confere cópias integrais das instruções e de todos os auxiliares das skills. */
export function verificarEspelhos(caminhos, lerArquivo) {
    const arquivos = new Set(caminhos);
    const pares = [["AGENTS.md", "CLAUDE.md"]];
    const nomes = new Set(caminhos.flatMap(caminho => {
        const correspondencia = caminho.match(/^\.(?:agents|claude)\/skills\/(.+)$/);
        return correspondencia ? [correspondencia[1]] : [];
    }));
    for (const nome of nomes) pares.push([`.agents/skills/${nome}`, `.claude/skills/${nome}`]);
    return pares.flatMap(([primeiro, segundo]) => {
        if (!arquivos.has(primeiro) || !arquivos.has(segundo)) {
            return [`Espelho ausente: ${primeiro} ↔ ${segundo}.`];
        }
        return lerArquivo(primeiro).equals(lerArquivo(segundo))
            ? [] : [`Espelhos diferentes: ${primeiro} ↔ ${segundo}.`];
    });
}

// Mesma marca que backend/src/features/livro/exportador/arquivo-gerado.ts grava (`npm run regras:exportar`).
const MARCA_GERADA = /^<!-- GERADO por "npm run regras:exportar" .*? livro: ([\w-]+); versão: ([\w.-]+); sha256 do corpo: ([0-9a-f]{64}) -->\n\n/;
// Até o lançamento da 5.0.0 (m12-01), o livro dela é editado na Oficina do Contratados 5, fora do banco, e
// copiado de lá já com a versão da página de origem.
const MARCA_COPIADA = /^<!-- CÓPIA da Oficina do Contratados 5, .*? livro: ([\w-]+); versão: ([\w.-]+); página: [\w-]+; sha256 do corpo: ([0-9a-f]{64}) -->\n\n/;
const COPIA_GERADA = /^docs\/core\/(?:sistema|guia_de_mestre)-v[\w.-]+\.md$/;

/**
 * `docs/core/*.md` são cópias geradas do banco (m11-10) ou, na 5.0.0, da Oficina do Contratados 5: o
 * cabeçalho "não edite" e o hash do corpo têm de estar íntegros, senão alguém editou à mão. Só confere a coerência do arquivo; comparar com o
 * banco é `npm run regras:exportar -- --conferir`.
 */
export function verificarCopiasGeradas(caminhos, lerArquivo) {
    return caminhos.filter(caminho => /^docs\/core\/[^/]+\.md$/.test(caminho)).flatMap(caminho => {
        if (!COPIA_GERADA.test(caminho)) {
            return [`${caminho}: docs/core só guarda cópias geradas (sistema-vX.md e guia_de_mestre-vX.md).`];
        }
        const texto = lerArquivo(caminho).toString("utf8").replace(/\r\n/g, "\n");
        const copiada = MARCA_COPIADA.exec(texto);
        const marca = copiada ?? MARCA_GERADA.exec(texto);
        if (!marca) return [`${caminho}: falta o cabeçalho de arquivo gerado; regenere com npm run regras:exportar.`];
        const hash = createHash("sha256").update(texto.slice(marca[0].length), "utf8").digest("hex");
        if (hash === marca[3]) return [];
        return [copiada
            ? `${caminho}: corpo diferente do copiado (editado à mão?); altere na Oficina do Contratados 5 e copie de novo.`
            : `${caminho}: corpo diferente do exportado (editado à mão?); altere pela Oficina e rode npm run regras:exportar.`];
    });
}

/** Valida a árvore de trabalho ou o conteúdo efetivamente preparado no índice. */
export function verificarRepositorio(raiz, preparado = false) {
    const git = argumentos => execFileSync("git", argumentos, { cwd: raiz });
    const argumentos = preparado
        ? ["ls-files", "--cached", "-z"]
        : ["ls-files", "--cached", "--others", "--exclude-standard", "-z"];
    const caminhos = [...new Set(git(argumentos).toString("utf8").split("\0").filter(Boolean))]
        .filter(caminho => preparado || existsSync(resolve(raiz, caminho)));
    const lerArquivo = caminho => preparado
        ? git(["show", `:${caminho}`]) : readFileSync(resolve(raiz, caminho));
    // São centenas de fontes: no índice, o que não mudou na árvore é lido do disco, sem um `git show` por arquivo.
    const diferencas = ["-c", "core.safecrlf=false", "diff", "--name-only", "-z"];
    const mudados = preparado && new Set(git(diferencas).toString("utf8").split("\0"));
    const lerFonte = caminho => preparado && !mudados.has(caminho)
        ? readFileSync(resolve(raiz, caminho)) : lerArquivo(caminho);
    return [
        ...verificarCaminhos(caminhos), ...verificarEspelhos(caminhos, lerArquivo),
        ...verificarCopiasGeradas(caminhos, lerArquivo), ...verificarComponentes(caminhos, lerFonte)
    ];
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const argumentos = process.argv.slice(2);
    if (argumentos.some(argumento => argumento !== "--staged")) {
        console.error("Uso: node scripts/verificar-organizacao.mjs [--staged]");
        process.exitCode = 2;
    } else {
        const preparado = argumentos.includes("--staged");
        const raiz = execFileSync("git", ["rev-parse", "--show-toplevel"], {
            encoding: "utf8"
        }).trim();
        const erros = verificarRepositorio(raiz, preparado);
        if (erros.length) {
            console.error(erros.join("\n"));
            process.exitCode = 1;
        } else {
            console.log(`Organização, espelhos e componentes aprovados (${preparado ? "índice" : "árvore local"}).`);
        }
    }
}
