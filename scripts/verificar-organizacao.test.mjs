import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { verificarCaminhos, verificarCopiasGeradas, verificarEspelhos, verificarRepositorio } from "./verificar-organizacao.mjs";

test("aceita anexos, fonte SVG, corpus e documentos canônicos", () => {
    assert.deepEqual(verificarCaminhos([
        "docs/specs/active/m10-04.spec.md", "docs/specs/active/m10-04/prancha.html",
        "docs/specs/active/m10-04/fonte.svg", "docs/specs/active/m10-04/corpus.json",
        "docs/core/livro.pdf", "frontend/public/logo.png", "docs/design/tema/_tokens.scss",
        "docs/specs/TEMPLATE.spec.md", "docs/generic_base/specs/TEMPLATE.spec.md"
    ]), []);
});

test("recusa os quatro depósitos paralelos e artefatos locais forçados", () => {
    for (const caminho of ["docs/reviews/relatorio.md", "docs/auditorias/relatorio.md",
        "docs/superpowers/plans/plano.md", "docs/design/propostas/poc.html",
        ".artifacts/tarefa/captura.png", "cenario.json"]) {
        assert.ok(verificarCaminhos([caminho]).length, caminho);
    }
});

test("recusa spec externa e anexo com proprietário em outro estado", () => {
    assert.ok(verificarCaminhos(["docs/design/novo.spec.md"]).length);
    assert.ok(verificarCaminhos([
        "docs/specs/done/tarefa.spec.md", "docs/specs/active/tarefa/plano.md"
    ]).some(erro => erro.includes("órfão")));
});

test("recusa captura e auditoria dispersas mesmo fora das antigas pastas", () => {
    for (const caminho of ["docs/capturas/verificacao.png", "captura-1920x1080.png",
        "docs/design/auditoria-2026-10-08.md", "frontend/playwright-report/index.html",
        "docs/verificacao.png", "resultado.png"]) {
        assert.ok(verificarCaminhos([caminho]).length, caminho);
    }
});

test("recusa capturas e novas pastas de fluxo mesmo com proprietário", () => {
    assert.ok(verificarCaminhos([
        "docs/specs/done/tarefa.spec.md", "docs/specs/done/tarefa/captura.PNG"
    ]).some(erro => erro.includes("captura/binário")));
    assert.ok(verificarCaminhos(["docs/specs/plans/plano.md"]).length);
});

test("confere auxiliares e espelhos ausentes, não somente SKILL.md", () => {
    const caminhos = ["AGENTS.md", "CLAUDE.md", ".agents/skills/task/references/exemplo.md"];
    const lerArquivo = () => Buffer.from("igual");
    assert.equal(verificarEspelhos(caminhos, lerArquivo).length, 1);
    caminhos.push(".claude/skills/task/references/exemplo.md");
    assert.deepEqual(verificarEspelhos(caminhos, lerArquivo), []);
    assert.equal(verificarEspelhos(caminhos, caminho => Buffer.from(caminho)).length, 2);
});

test("índice detecta captura forçada e espelho divergente escondidos na árvore local", () => {
    const raiz = mkdtempSync(join(tmpdir(), "contratados-organizacao-"));
    const git = argumentos => execFileSync("git", argumentos, { cwd: raiz, stdio: "pipe" });
    const escrever = (caminho, conteudo) => {
        mkdirSync(dirname(join(raiz, caminho)), { recursive: true });
        writeFileSync(join(raiz, caminho), conteudo);
    };
    try {
        git(["init"]);
        escrever("AGENTS.md", "igual\n");
        escrever("CLAUDE.md", "igual\n");
        escrever(".gitignore", ".artifacts/\n");
        git(["add", "."]);
        assert.deepEqual(verificarRepositorio(raiz, true), []);
        escrever(".artifacts/tarefa/captura.png", "imagem");
        assert.deepEqual(verificarRepositorio(raiz), []);
        git(["add", "-f", ".artifacts/tarefa/captura.png"]);
        rmSync(join(raiz, ".artifacts/tarefa/captura.png"));
        escrever("CLAUDE.md", "diferente\n");
        git(["add", "CLAUDE.md"]);
        escrever("CLAUDE.md", "igual\n");
        assert.deepEqual(verificarRepositorio(raiz), []);
        const erros = verificarRepositorio(raiz, true);
        assert.ok(erros.length >= 2);
        assert.ok(erros.some(erro => erro.includes("captura.png")));
        assert.ok(erros.some(erro => erro.includes("Espelhos diferentes")));
        git(["add", "-u"]);
        assert.deepEqual(verificarRepositorio(raiz, true), []);
    } finally {
        rmSync(raiz, { recursive: true, force: true });
    }
});

test("docs/core só aceita cópias geradas íntegras (cabeçalho e hash do corpo)", () => {
    const corpo = "# Livro\n\nTexto.\n";
    const hash = createHash("sha256").update(corpo, "utf8").digest("hex");
    const gerado = `<!-- GERADO por "npm run regras:exportar" a partir do banco. NÃO EDITE À MÃO. livro: sistema; versão: 4.1.4; sha256 do corpo: ${hash} -->\n\n${corpo}`;
    const arquivos = { "docs/core/sistema-v4.1.4.md": gerado };
    const ler = caminho => Buffer.from(arquivos[caminho]);
    const caminhos = Object.keys(arquivos);
    assert.deepEqual(verificarCopiasGeradas(caminhos, ler), []);
    arquivos["docs/core/sistema-v4.1.4.md"] = gerado.replace(/\n/g, "\r\n");
    assert.deepEqual(verificarCopiasGeradas(caminhos, ler), [], "CRLF do Git no Windows não conta como edição");
    arquivos["docs/core/sistema-v4.1.4.md"] = gerado.replace("Texto.", "Texto editado.");
    assert.ok(verificarCopiasGeradas(caminhos, ler)[0].includes("editado à mão"));
    arquivos["docs/core/sistema-v4.1.4.md"] = corpo;
    assert.ok(verificarCopiasGeradas(caminhos, ler)[0].includes("falta o cabeçalho"));
    assert.ok(verificarCopiasGeradas(["docs/core/regras-soltas.md"], ler)[0].includes("só guarda cópias geradas"));
    assert.deepEqual(verificarCopiasGeradas(["docs/core/livro.pdf", "docs/guia.md"], ler), []);
});

test("docs/core aceita a cópia íntegra da Oficina do Contratados 5", () => {
    const corpo = "# Sistema\n\nTexto.\n";
    const hash = createHash("sha256").update(corpo, "utf8").digest("hex");
    const copia = `<!-- CÓPIA da Oficina do Contratados 5, feita por copiar_oficina.py. NÃO EDITE À MÃO: o texto muda na Oficina e é copiado de novo. livro: sistema; versão: 5.0.0; página: 1798414908-26b5; sha256 do corpo: ${hash} -->\n\n${corpo}`;
    const conferir = texto => verificarCopiasGeradas(["docs/core/sistema-v5.0.0.md"], () => Buffer.from(texto));
    assert.deepEqual(conferir(copia), []);
    assert.ok(conferir(copia.replace("Texto.", "Texto editado."))[0].includes("Oficina do Contratados 5"));
    assert.ok(conferir(copia.replace(" página: 1798414908-26b5;", ""))[0].includes("falta o cabeçalho"));
});
