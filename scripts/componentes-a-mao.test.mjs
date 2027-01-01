import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { BASE, comparar, contar, novaBase, verificarComponentes } from "./componentes-a-mao.mjs";
import { verificarRepositorio } from "./verificar-organizacao.mjs";

const PASTA = "frontend-v5/src/app/modules/x";

function contarArquivos(arquivos) {
    const conteudo = new Map(Object.entries(arquivos).map(([nome, texto]) => [`${PASTA}/${nome}`, texto]));
    const { crus, redesenhados } = contar([...conteudo.keys()], caminho => Buffer.from(conteudo.get(caminho)));
    const curto = mapa => Object.fromEntries(Object.entries(mapa).map(([caminho, casos]) =>
        [caminho.slice(PASTA.length + 1), casos.length]));
    return { crus: curto(crus), redesenhados: curto(redesenhados) };
}

test("conta o controle nativo sem componente, e não o que leva um", () => {
    const html = `
        <button type="button">a</button>
        <select></select>
        <textarea></textarea>
        <button app-botao type="button">b</button>
        <app-campo rotulo="c"><input /></app-campo>
        <label app-campo><span>d</span><input /></label>
        <input type="checkbox" /><input type="file" />
        <!-- <button>comentado</button> -->`;
    assert.deepEqual(contarArquivos({ "a.html": html }).crus, { "a.html": 3 });
});

test("o campo e o valor editável embrulham o controle digitado, nunca um botão", () => {
    const html = `
        <app-valor-editavel><input /></app-valor-editavel>
        <app-campo rotulo="a"><input /><button>solto</button></app-campo>`;
    const caminho = `${PASTA}/a.html`;
    assert.deepEqual(contar([caminho], () => Buffer.from(html)).crus, { [caminho]: ["linha 3: <button>"] });
});

test("fechamento quebrado pelo formatador não estende o campo até o próximo", () => {
    const html = `
        <app-campo rotulo="a"><input /></app-campo
        >
        <input />
        <app-campo rotulo="b"><input /></app-campo>`;
    assert.deepEqual(contarArquivos({ "a.html": html }).crus, { "a.html": 1 });
});

test("diretiva de comportamento ou texto de atributo não vale como componente", () => {
    const html = `
        <button [appTooltip]="'x'">a</button>
        <button appConfirmarClique="x">b</button>
        <button aria-label="usa app-botao">c</button>`;
    assert.deepEqual(contarArquivos({ "a.html": html }).crus, { "a.html": 3 });
});

test("conta o componente cuja classe local redefine fundo, borda ou letra", () => {
    const html = `
        <button app-botao class="tela__cheio">a</button>
        <a app-botao-icone class="tela__posto">b</a>
        <button app-botao [class.tela__ativo]="true">c</button>
        <button app-botao class="tela__pai">d</button>`;
    const scss = `
        // .tela__posto { background: red; }
        .tela {
            &__cheio { &:hover { border-color: red; } }
            &__posto { margin: 0; grid-column: 2; }
            &__ativo { font-weight: 700; }
            &__pai span { background: red; }
        }`;
    assert.deepEqual(contarArquivos({ "a.html": html, "a.scss": scss }).redesenhados, { "a.html": 2 });
});

test("a linha clicável também não pode ser redesenhada por fora", () => {
    const html = `<button app-linha class="item">a</button><span app-linha class="solto">b</span>`;
    const scss = `.item { background: red; } .solto { --linha-fundo: red; display: grid; }`;
    assert.deepEqual(contarArquivos({ "a.html": html, "a.scss": scss }).redesenhados, { "a.html": 1 });
});

test("a opção de escolher também não pode ser redesenhada por fora", () => {
    const html = `<button app-opcao class="cor">a</button><button app-opcao class="larga">b</button>`;
    const scss = `.cor { border-color: red; } .larga { width: 100%; }`;
    assert.deepEqual(contarArquivos({ "a.html": html, "a.scss": scss }), { crus: {}, redesenhados: { "a.html": 1 } });
});

test("lê o template e o estilo escritos dentro do .ts", () => {
    const ts = `@Component({
        template: \`<button>a</button><button app-botao class="b">b</button>\`,
        styles: \`.b { background: red; }\`,
    })`;
    assert.deepEqual(contarArquivos({ "a.ts": ts }), { crus: { "a.ts": 1 }, redesenhados: { "a.ts": 1 } });
});

test("ignora os primitivos, os testes e o site da 4.1.4", () => {
    const caminhos = [
        "frontend-v5/src/app/shared/ui/botao/botao.component.html",
        "frontend-v5/src/app/modules/x/a.spec.ts",
        "frontend/src/app/modules/x/a.html"
    ];
    assert.deepEqual(contar(caminhos, () => Buffer.from("template: `<button>`<button>")),
        { crus: {}, redesenhados: {} });
});

test("reprova a conta que sobe e a que cai sem gravar a base", () => {
    const base = { crus: { "a.html": 1 }, redesenhados: {} };
    assert.deepEqual(comparar({ crus: { "a.html": 1 }, redesenhados: {} }, base), []);
    assert.match(comparar({ crus: { "a.html": 2 }, redesenhados: {} }, base)[0], /a\.html.*de 1 para 2/);
    assert.match(comparar({ crus: {}, redesenhados: {} }, base)[0], /a\.html.*de 1 para 0.*--gravar/);
    assert.equal(comparar({ crus: { "b.html": 1 }, redesenhados: {} }, base).length, 2);
});

test("a base só é regravada quando o total não sobe", () => {
    const antiga = { crus: { "a.html": 2 }, redesenhados: {} };
    assert.deepEqual(novaBase({ crus: { "b.html": 2 }, redesenhados: {} }, antiga).erros, []);
    assert.match(novaBase({ crus: { "a.html": 3 }, redesenhados: {} }, antiga).erros[0], /de 2 para 3/);
    assert.deepEqual(novaBase({ crus: { "a.html": 3 }, redesenhados: {} }, null).erros, []);
});

test("sem a linha de base, reprova só onde o contador já está versionado", () => {
    const ler = () => Buffer.from("");
    const contador = "scripts/componentes-a-mao.mjs";
    assert.deepEqual(verificarComponentes([`${PASTA}/a.html`], ler), []);
    assert.match(verificarComponentes([contador, `${PASTA}/a.html`], ler)[0], /linha de base/);
});

test("o verificador do repositório acusa o controle novo, na árvore e no índice", () => {
    const raiz = mkdtempSync(join(tmpdir(), "contratados-componentes-"));
    const git = argumentos => execFileSync("git", argumentos, { cwd: raiz, stdio: "pipe" });
    const escrever = (caminho, conteudo) => {
        mkdirSync(dirname(join(raiz, caminho)), { recursive: true });
        writeFileSync(join(raiz, caminho), conteudo);
    };
    try {
        git(["init"]);
        escrever("AGENTS.md", "igual\n");
        escrever("CLAUDE.md", "igual\n");
        escrever(`${PASTA}/a.html`, "<button app-botao>a</button>\n");
        escrever(BASE, JSON.stringify({ crus: {}, redesenhados: {} }));
        git(["add", "."]);
        assert.deepEqual(verificarRepositorio(raiz, true), []);

        escrever(`${PASTA}/a.html`, "<button>a</button>\n");
        assert.equal(verificarRepositorio(raiz).length, 1);
        assert.deepEqual(verificarRepositorio(raiz, true), []);

        git(["add", "."]);
        assert.equal(verificarRepositorio(raiz, true).length, 1);
    } finally {
        rmSync(raiz, { recursive: true, force: true });
    }
});
