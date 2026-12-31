import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, posix } from "node:path";
import test from "node:test";
import { avaliarEdicao } from "./agentes/hook-impacto.mjs";
import { CONFIG, consumidoresDoArquivo, consumidoresDoIcone, consumidoresDoSimbolo } from "./impacto.mjs";

// Fixtures montadas a partir do CONFIG: o mesmo teste vale para qualquer configuração.
const [area] = CONFIG.areas;
const pacote = CONFIG.pacoteCompartilhado;

function montarArvore(arquivos) {
    const raiz = mkdtempSync(join(tmpdir(), "impacto-"));
    for (const [caminho, conteudo] of Object.entries(arquivos)) {
        mkdirSync(dirname(join(raiz, caminho)), { recursive: true });
        writeFileSync(join(raiz, caminho), conteudo);
    }
    return raiz;
}

function comArvore(arquivos, verificar) {
    const raiz = montarArvore(arquivos);
    try { verificar(raiz); } finally { rmSync(raiz, { recursive: true, force: true }); }
}

const nomes = (resultado) => resultado.consumidores.map((c) => c.arquivo).sort();

test("arquivo: acha importadores relativos e usos do seletor, separando testes", () => {
    comArvore({
        [`${area}/ui/botao/botao.component.ts`]: "@Component({ selector: 'button[app-botao], a[app-botao]' })\nexport class Botao {}",
        [`${area}/modulos/a/a.page.ts`]: "import { Botao } from '../../ui/botao/botao.component';",
        [`${area}/modulos/b/b.page.html`]: "<button app-botao variante=\"primario\">Ok</button>",
        [`${area}/modulos/c/c.page.html`]: "<button app-botao-icone>x</button>",
        [`${area}/ui/botao/botao.component.spec.ts`]: "import { Botao } from './botao.component';",
    }, (raiz) => {
        const resultado = consumidoresDoArquivo(`${area}/ui/botao/botao.component.ts`, { raiz });
        assert.deepEqual(nomes(resultado), [`${area}/modulos/a/a.page.ts`, `${area}/modulos/b/b.page.html`]);
        assert.deepEqual(resultado.testes.map((t) => t.arquivo), [`${area}/ui/botao/botao.component.spec.ts`]);
    });
});

test("pacote compartilhado: acha consumidores pelos nomes exportados", { skip: !pacote && "sem pacote compartilhado" }, () => {
    const fora = CONFIG.areas.find((candidata) => !`${candidata}/`.startsWith(pacote.pasta));
    comArvore({
        [`${pacote.pasta}index.ts`]: "export * from './regras/vida';\nexport * from './regras/outra';",
        [`${pacote.pasta}regras/outra.ts`]: "export const outraCoisa = 1;",
        [`${pacote.pasta}regras/vida.ts`]: "export function calcularVida() {}\nexport const VIDA_BASE = 1;",
        [`${fora}/servico.ts`]: `import { calcularVida } from '${pacote.nome}';`,
        [`${fora}/outro.ts`]: `import { outraCoisa } from '${pacote.nome}';`,
    }, (raiz) => {
        const resultado = consumidoresDoArquivo(`${pacote.pasta}regras/vida.ts`, { raiz });
        assert.deepEqual(nomes(resultado), [`${fora}/servico.ts`, `${pacote.pasta}index.ts`].sort());
        assert.match(resultado.consumidores.find((c) => c.arquivo === `${fora}/servico.ts`).motivo, /calcularVida/);
    });
});

// Um pacote com dois assuntos homônimos, publicados por subcaminho e reunidos por um index.ts.
const manifestoDeTeste = () => JSON.stringify({ exports: {
    ".": { types: "./dist/index.d.ts" },
    "./regras/dado": { types: "./dist/v4/dado/index.d.ts" },
    "./v5/*": { types: "./dist/v5/*/index.d.ts" },
} });

function arvoreDoPacote(fora) {
    return {
        [pacote.manifesto]: manifestoDeTeste(),
        [`${pacote.pasta}v4/dado/rolar.ts`]: "export function rolar() {}",
        [`${pacote.pasta}v4/dado/index.ts`]: "export * from './rolar';",
        [`${pacote.pasta}v5/dado/rolar.ts`]: "export function rolar() {}",
        [`${pacote.pasta}v5/dado/index.ts`]: "export * from './rolar';",
        [`${pacote.pasta}fachada.ts`]: "import { rolar } from './v4/dado';\nexport const motor = { rolar };",
        [`${fora}/pelo-pacote.ts`]: `import {\n    rolar as jogar,\n} from '${pacote.nome}/regras/dado';`,
        [`${fora}/homonimo.ts`]: `import { rolar } from '${pacote.nome}/v5/dado';`,
    };
}

test("index.ts: acha quem importa pelo subcaminho do pacote e pela fachada", { skip: !pacote && "sem pacote compartilhado" }, () => {
    const fora = CONFIG.areas.find((candidata) => !`${candidata}/`.startsWith(pacote.pasta));
    comArvore(arvoreDoPacote(fora), (raiz) => {
        const resultado = consumidoresDoArquivo(`${pacote.pasta}v4/dado/index.ts`, { raiz });
        assert.deepEqual(nomes(resultado), [`${fora}/pelo-pacote.ts`, `${pacote.pasta}fachada.ts`].sort());
    });
});

test("arquivo atrás de um index.ts: conta quem pede o nome dele, não o homônimo de outro assunto", { skip: !pacote && "sem pacote compartilhado" }, () => {
    const fora = CONFIG.areas.find((candidata) => !`${candidata}/`.startsWith(pacote.pasta));
    comArvore(arvoreDoPacote(fora), (raiz) => {
        const resultado = consumidoresDoArquivo(`${pacote.pasta}v4/dado/rolar.ts`, { raiz });
        assert.deepEqual(nomes(resultado),
            [`${fora}/pelo-pacote.ts`, `${pacote.pasta}fachada.ts`, `${pacote.pasta}v4/dado/index.ts`].sort());
    });
});

test("sites: seletor, @use e var(--x) não atravessam de um site para o outro", { skip: !(CONFIG.sites?.length > 1) && "um site só" }, () => {
    const [[um], [outro]] = CONFIG.sites;
    comArvore({
        [`${um}src/app/botao.component.ts`]: "@Component({ selector: 'button[app-botao]' })\nexport class Botao {}",
        [`${um}src/app/a.page.html`]: "<button app-botao>Ok</button>",
        [`${outro}src/app/b.page.html`]: "<button app-botao>Ok</button>",
        [`${um}src/styles/tema/_tokens.scss`]: ":root {\n  --accent: #fff;\n}",
        [`${um}src/a.scss`]: ".x { color: var(--accent); }",
        [`${outro}src/b.scss`]: "@use \"tema/tokens\";\n.x { color: var(--accent); }",
    }, (raiz) => {
        assert.deepEqual(nomes(consumidoresDoArquivo(`${um}src/app/botao.component.ts`, { raiz })), [`${um}src/app/a.page.html`]);
        assert.deepEqual(nomes(consumidoresDoArquivo(`${um}src/styles/tema/_tokens.scss`, { raiz })), [`${um}src/a.scss`]);
    });
});

// Alvo `d/a.ts`, atrás de `d/index.ts`; cada consumidor pede um nome de um jeito diferente.
function comAlvo(extras, verificar) {
    const d = `${pacote.pasta}d/`;
    const fora = CONFIG.areas.find((candidata) => !`${candidata}/`.startsWith(pacote.pasta));
    comArvore({
        [pacote.manifesto]: JSON.stringify({ exports: {
            "./d": { types: "./dist/d/index.d.ts" },
            "./apelido/*": { types: "./dist/guardado/*/index.d.ts" },
        } }),
        [`${d}a.ts`]: [
            "export const x = 1, y = 2;",
            "export const { z } = { z: 3 };",
            "export namespace Espaco {}",
            "export default class Padrao {}",
        ].join("\n"),
        [`${d}index.ts`]: "export * from './a';\nexport { default as Renomeado } from './a';",
        ...extras(d, fora),
    }, (raiz) => verificar(nomes(consumidoresDoArquivo(`${d}a.ts`, { raiz })), d, fora));
}

const semPacote = { skip: !pacote && "sem pacote compartilhado" };
const pedir = (nome) => `import { ${nome} } from '${pacote.nome}/d';`;

test("leitura: nomes declarados e reexportados de todas as formas", semPacote, () => {
    const pedidos = ["y", "z", "Espaco", "Renomeado"];
    comAlvo((d, fora) => Object.fromEntries(pedidos.map((nome) => [`${fora}/${nome}.ts`, pedir(nome)])),
        (achados, d, fora) => assert.deepEqual(achados, [...pedidos.map((nome) => `${fora}/${nome}.ts`), `${d}index.ts`].sort()));
});

test("leitura: comentário dentro da lista não esconde, e import comentado não conta", semPacote, () => {
    comAlvo((d, fora) => ({
        [`${fora}/linha.ts`]: `import {\n    x // o valor d'agua\n} from '${pacote.nome}/d';`,
        [`${fora}/bloco.ts`]: `import { /* (v5); */ x } from '${pacote.nome}/d';`,
        [`${fora}/comentado.ts`]: `const s = 1; // import('${pacote.nome}/d') e ${pedir("x")}`,
    }), (achados, d, fora) => assert.deepEqual(achados, [`${d}index.ts`, `${fora}/bloco.ts`, `${fora}/linha.ts`].sort()));
});

test("leitura: import seguido de export, import dinâmico, efeito colateral e caminhos curtos", semPacote, () => {
    comAlvo((d, fora) => ({
        [`${d}repasse.ts`]: "import { x as interno, y } from './a';\nexport { interno as doRepasse };\nexport type { y };",
        [`${d}b.ts`]: "export * as tudo from './a';",
        [`${fora}/pelo-repasse.ts`]: "import { doRepasse } from '../../" + `${d}repasse';`,
        [`${fora}/pelo-espaco.ts`]: "import { tudo } from '../../" + `${d}b';`,
        [`${fora}/dinamico.ts`]: `export const carregar = () => import('${pacote.nome}/d');`,
        [`${fora}/efeito.ts`]: `import '${pacote.nome}/d';`,
        [`${d}curto.ts`]: "import { x } from './';\nimport { y } from './a.js';",
    }), (achados, d, fora) => {
        for (const arquivo of [`${d}repasse.ts`, `${d}b.ts`, `${d}curto.ts`, `${fora}/pelo-repasse.ts`, `${fora}/pelo-espaco.ts`, `${fora}/dinamico.ts`, `${fora}/efeito.ts`]) {
            assert.ok(achados.includes(arquivo), `faltou ${arquivo} em ${achados.join(", ")}`);
        }
    });
});

test("leitura: ciclo de index.ts não corta a cadeia, e as linhas apontam o import", semPacote, () => {
    const d = `${pacote.pasta}c/`;
    comArvore({
        [`${d}index.ts`]: "export * from './b';\nexport * from './a';",
        [`${d}b.ts`]: "export * from './index';",
        [`${d}a.ts`]: "export const x = 1;",
        [`${d}q.ts`]: "// cabeçalho\nimport { x } from './b';",
    }, (raiz) => {
        const q = consumidoresDoArquivo(`${d}a.ts`, { raiz }).consumidores.find((c) => c.arquivo === `${d}q.ts`);
        assert.deepEqual(q?.linhas, [2]);
    });
});

test("pacote: o subcaminho com coringa aponta para onde o manifesto diz", semPacote, () => {
    const fora = CONFIG.areas.find((candidata) => !`${candidata}/`.startsWith(pacote.pasta));
    comArvore({
        [pacote.manifesto]: JSON.stringify({ exports: { "./apelido/*": { types: "./dist/guardado/*/index.d.ts" }, "./ruim": {} } }),
        [`${pacote.pasta}guardado/um/index.ts`]: "export const u = 1;",
        [`${fora}/usa.ts`]: `import { u } from '${pacote.nome}/apelido/um';`,
    }, (raiz) => {
        assert.deepEqual(nomes(consumidoresDoArquivo(`${pacote.pasta}guardado/um/index.ts`, { raiz })), [`${fora}/usa.ts`]);
    });
});

test("sites: a pasta de desenho do tema conta como do seu site", { skip: !(CONFIG.sites?.[0]?.length > 1) && "sem pasta extra" }, () => {
    const [[um, extra], [outro]] = CONFIG.sites;
    comArvore({
        [`${extra}_tokens.scss`]: ":root {\n  --accent: #fff;\n}",
        [`${um}src/a.scss`]: ".x { color: var(--accent); }",
        [`${outro}src/b.scss`]: ".x { color: var(--accent); }",
    }, (raiz) => {
        const arquivos = [`${extra}_tokens.scss`, `${um}src/a.scss`, `${outro}src/b.scss`];
        assert.deepEqual(nomes(consumidoresDoArquivo(`${extra}_tokens.scss`, { raiz, arquivos })), [`${um}src/a.scss`]);
    });
});

test("scss: acha @use pelo nome do parcial e usos das custom properties", { skip: !CONFIG.extensoes.includes(".scss") && "sem SCSS" }, () => {
    comArvore({
        [`${area}/styles/tema/_tokens.scss`]: ":root {\n  --surface: #000;\n  --accent: #fff;\n}",
        [`${area}/a.scss`]: "@use \"tema/tokens\";",
        [`${area}/b.scss`]: ".x { color: var(--accent); }",
        [`${area}/c.scss`]: "@use \"tema/breakpoints\" as bp;",
    }, (raiz) => {
        assert.deepEqual(nomes(consumidoresDoArquivo(`${area}/styles/tema/_tokens.scss`, { raiz })), [`${area}/a.scss`, `${area}/b.scss`]);
    });
});

test("ícone: distingue uso direto de literal, em todos os sites, fora da pasta do próprio ícone", { skip: !CONFIG.icones?.length && "sem componente de ícone" }, () => {
    const arvore = {};
    const esperado = [];
    for (const { pasta, atributo } of CONFIG.icones) {
        const perfil = posix.join(pasta, "../../perfil.page.html");
        const shell = posix.join(pasta, "../../shell.ts");
        arvore[`${pasta}icone.component.html`] = "@case (\"patente\") {}";
        arvore[perfil] = `<app-icone ${atributo}="patente" />`;
        arvore[shell] = "{ caminho: 'x', icone: 'patente' }";
        arvore[posix.join(pasta, "../../outro.html")] = `<app-icone ${atributo}="patentes" />`;
        esperado.push([perfil, "uso direto"], [shell, "literal (conferir se é ícone)"]);
    }
    comArvore(arvore, (raiz) => {
        assert.deepEqual(consumidoresDoIcone("patente", { raiz }).consumidores.map((c) => [c.arquivo, c.motivo]), esperado);
    });
});

test("símbolo: casa o identificador inteiro, não prefixos", () => {
    comArvore({ [`${area}/a.ts`]: "const x = FichaDto;", [`${area}/b.ts`]: "const y = FichaDtoResumo;" }, (raiz) => {
        assert.deepEqual(nomes(consumidoresDoSimbolo("FichaDto", { raiz })), [`${area}/a.ts`]);
    });
});

test("hook: lembra em zona compartilhada e em arquivo muito usado; cala no resto", () => {
    const raiz = "/repo";
    const entrada = (caminho) => ({ tool_input: { file_path: `/repo/${caminho}` } });
    const minimo = CONFIG.minimoConsumidores;
    assert.match(avaliarEdicao(entrada(`${CONFIG.zonas[0]}servico.ts`), { raiz, contar: () => 0 }), /zona compartilhada/);
    for (const { pasta } of CONFIG.icones ?? []) {
        assert.match(avaliarEdicao(entrada(`${pasta}icone.component.ts`), { raiz, contar: () => 0 }), /--icone/);
    }
    assert.match(avaliarEdicao(entrada("fora-das-zonas/servico.ts"), { raiz, contar: () => minimo }), new RegExp(`${minimo} consumidor`));
    assert.equal(avaliarEdicao(entrada("fora-das-zonas/pagina.ts"), { raiz, contar: () => minimo - 1 }), null);
    assert.equal(avaliarEdicao(entrada(`${CONFIG.zonas[0]}servico.spec.ts`), { raiz, contar: () => 9 }), null);
    assert.equal(avaliarEdicao(entrada("docs/context/CONTEXT.md"), { raiz, contar: () => 9 }), null);
    assert.equal(avaliarEdicao(entrada(`${CONFIG.zonas[0]}servico.ts`),
        { raiz, contar: () => 9, jaAvisados: new Set([`${CONFIG.zonas[0]}servico.ts`]) }), null);
});
