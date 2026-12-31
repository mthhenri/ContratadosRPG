import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = __dirname;

/** A pasta de `core/` ou `features/` onde o arquivo está. `null` para o que fica fora das duas. */
function acharPasta(arquivo: string): string | null {
    const [grupo, nome, ...resto] = relative(RAIZ, arquivo).split(sep);
    if (grupo !== "core" && grupo !== "features") return null;
    return resto.length ? `${grupo}/${nome}` : grupo;
}

/** Os arquivos da API, com o caminho a partir de `src`. Testes não contam. */
function listarArquivos(): string[] {
    return readdirSync(RAIZ, { recursive: true, encoding: "utf8" })
        .filter((nome) => nome.endsWith(".ts") && !nome.endsWith("spec.ts"));
}

/** Para cada pasta, as outras pastas que o código dela importa. */
function montarDependencias(): Map<string, Set<string>> {
    const dependencias = new Map<string, Set<string>>();

    for (const nome of listarArquivos()) {
        const arquivo = join(RAIZ, nome);
        const pasta = acharPasta(arquivo);
        if (!pasta) continue;
        const destinos = dependencias.get(pasta) ?? new Set<string>();
        dependencias.set(pasta, destinos);

        // Pega `import … from "./x"`, `export … from "./x"`, `import "./x"` e `import("./x")`.
        const importados = readFileSync(arquivo, "utf8")
            .matchAll(/(?:from\s+|import\s+|import\(\s*)["'](\.[^"']*)["']/g);
        for (const [, caminho] of importados) {
            const destino = acharPasta(resolve(dirname(arquivo), caminho, "_"));
            if (destino && destino !== pasta) destinos.add(destino);
        }
    }
    return dependencias;
}

/** Todas as pastas a que se chega partindo de uma. */
function listarAlcance(inicio: string, dependencias: Map<string, Set<string>>): Set<string> {
    const alcance = new Set<string>();
    const fila = [inicio];
    while (fila.length) {
        for (const destino of dependencias.get(fila.pop()!) ?? []) {
            if (alcance.has(destino)) continue;
            alcance.add(destino);
            fila.push(destino);
        }
    }
    return alcance;
}

/**
 * Trava da organização da API (SYSTEM.SPEC §7). Se falhar, o caminho é mudar de lugar o que os dois
 * módulos usam, ou avisar pelo `AvisosInternos`. Nunca `forwardRef`.
 */
describe("dependência circular", () => {
    const dependencias = montarDependencias();

    it("acha as pastas e as ligações entre elas", () => {
        expect(dependencias.size).toBeGreaterThan(20);
        expect(dependencias.get("features/ficha")).toContain("core/gateway");
    });

    it("nenhuma pasta depende de outra que dependa dela", () => {
        const noCirculo = [...dependencias.keys()]
            .filter((pasta) => listarAlcance(pasta, dependencias).has(pasta));
        expect(noCirculo).toEqual([]);
    });

    it("core não conhece módulo nenhum", () => {
        const ligacoes = [...dependencias].flatMap(([pasta, destinos]) =>
            pasta.startsWith("core")
                ? [...destinos].filter((destino) => destino.startsWith("features")).map((destino) => `${pasta} usa ${destino}`)
                : []);
        expect(ligacoes).toEqual([]);
    });

    it("nenhum forwardRef, que esconderia o círculo", () => {
        const comForwardRef = listarArquivos()
            .filter((nome) => readFileSync(join(RAIZ, nome), "utf8").includes("forwardRef("));
        expect(comForwardRef).toEqual([]);
    });
});
