import { describe, expect, it } from "vitest";

import { PATENTES } from "../carreira";
import { escreverFormula } from "../comum";
import { CategoriaItemEnum, ItemEnum, ModificacaoEnum, PorteEnum } from "../enums";
import { lerSecao, lerTabelas } from "../_livro/livro";
import {
    ARMAS, CENAS_MUNICAO, ESCUDOS, EXPLOSIVOS, INVENTARIO_MOCHILA, PROTECOES,
} from "./armas.dados";
import { ITENS } from "./itens.dados";
import { MODIFICACOES, NOME_MODIFICACAO } from "./modificacoes.dados";

const SECAO: Readonly<Record<CategoriaItemEnum, string>> = {
    [CategoriaItemEnum.CORPO_A_CORPO]: "Corpo a Corpo",
    [CategoriaItemEnum.EXPLOSIVO]: "Explosivos",
    [CategoriaItemEnum.ARMA_DE_FOGO]: "Armas de Fogo",
    [CategoriaItemEnum.MUNICAO]: "Munições",
    [CategoriaItemEnum.PROTECAO]: "Proteções",
    [CategoriaItemEnum.ESCUDO]: "Escudos",
    [CategoriaItemEnum.EXOTICO]: "Exóticos",
    [CategoriaItemEnum.ARMAZENAMENTO]: "Armazenamento",
    [CategoriaItemEnum.OPERACIONAL]: "Itens Operacionais",
    [CategoriaItemEnum.MEDICINAL]: "Itens Medicinais",
};
const CATEGORIAS = Object.values(CategoriaItemEnum);
const itens = Object.values(ItemEnum);

type Linha = Readonly<Record<string, string>>;

/** Linhas das tabelas de loja de uma categoria: as que têm preço e peso. */
function lerLoja(categoria: CategoriaItemEnum): readonly Linha[] {
    return lerTabelas(lerSecao(SECAO[categoria])).flatMap(([cabecalho, ...linhas]) =>
        linhas.map((celulas): Linha =>
            Object.fromEntries(cabecalho.map((titulo, indice) => [titulo, celulas[indice]]))))
        .filter((linha) => /^D\$/.test(linha.Custo ?? "") && Boolean(linha.Peso));
}

function lerItem(item: ItemEnum): Linha {
    const { nome, categoria } = ITENS[item];
    const linha = lerLoja(categoria).find((achada) => Object.values(achada)[0] === nome);
    if (!linha) throw new Error(`${nome} não está na loja do livro.`);
    return linha;
}

describe("ITENS — livro, tabelas de Equipamento", () => {
    it("tem os mesmos itens do livro, sem faltar nem sobrar", () => {
        const doLivro = CATEGORIAS.flatMap(lerLoja).map((linha) => Object.values(linha)[0]);
        expect(itens.map((item) => ITENS[item].nome).sort()).toEqual([...new Set(doLivro)].sort());
    });

    it.each(CATEGORIAS)("tem nome, preço, peso e porte iguais aos do livro em %s", (categoria) => {
        const PORTE: Readonly<Record<string, PorteEnum>> = {
            "uma mão": PorteEnum.UMA_MAO, "duas mãos": PorteEnum.DUAS_MAOS,
            "uma ou duas mãos": PorteEnum.UMA_OU_DUAS_MAOS, corpo: PorteEnum.CORPO,
        };
        for (const item of itens.filter((codigo) => ITENS[codigo].categoria === categoria)) {
            /** O Míssil é explosivo para as modificações, mas a loja o lista em Munições. */
            const linha = item === ItemEnum.MISSIL
                ? lerLoja(CategoriaItemEnum.MUNICAO).find((achada) => achada.Munição === "Míssil")!
                : lerItem(item);
            const { nome, custo, peso, porte } = ITENS[item];
            expect(Number(linha.Custo.replace(/\D/g, "")), nome).toBe(custo);
            expect(Number(linha.Peso.replace(/[()]/g, "").replace(",", ".")), nome).toBe(peso);
            const doLivro = linha.Porte ?? /^(Uma|Duas) mãos?/.exec(linha.Especificações ?? "")?.[0];
            expect(porte, nome).toBe(PORTE[doLivro?.toLowerCase() ?? ""] ?? null);
        }
    });
});

describe("MODIFICACOES — livro, listas de cada categoria", () => {
    const TROCAS = /Plasma|Explosiva|Ácida|Criogênica|Galvânica|Estilhaços/;

    it.each(CATEGORIAS)("tem os empilhamentos e os bloqueios do livro em %s", (categoria) => {
        const texto = lerSecao(SECAO[categoria]).join("\n");
        const blocos = [...texto.matchAll(
            /(?:^|\n)\*\*([^*\n]+)\*\*\n+(■[■□]*)\n([\s\S]*?)(?=\n\*\*[^*\n]+\*\*\n|$)/g,
        )];
        const doLivro = blocos.flatMap(([, nomes, marca, corpo]) => nomes.split(" · ").map((nome) => ({
            nome, inicial: marca.split("■").length - 1, maximo: marca.length,
            bloqueia: /\*Bloqueia:\* (.*)/.exec(corpo)?.[1] ?? "",
        })));
        const doMotor = Object.entries(MODIFICACOES[categoria]);
        expect(doMotor.map(([codigo]) => NOME_MODIFICACAO[codigo as ModificacaoEnum]).sort())
            .toEqual(doLivro.map(({ nome }) => nome).sort());

        for (const [codigo, { inicial, maximo, bloqueia }] of doMotor) {
            const nome = NOME_MODIFICACAO[codigo as ModificacaoEnum];
            const linha = doLivro.find((achada) => achada.nome === nome)!;
            expect([inicial, maximo], nome).toEqual([linha.inicial, linha.maximo]);
            const troca = linha.bloqueia.startsWith("uma troca de tipo");
            const nomes = bloqueia.map((bloqueada) => NOME_MODIFICACAO[bloqueada]);
            const esperado = doLivro.map((outra) => outra.nome).filter((outra) => {
                if (outra === nome) return false;
                if (!troca) return new RegExp(`(^|[ ,])${outra}($|[ ,])`).test(linha.bloqueia);
                if (TROCAS.test(outra)) return true;
                return /Plasma|Explosiva/.test(nome)
                    && linha.bloqueia.split("também bloqueiam")[1].includes(outra);
            });
            expect(nomes.sort(), nome).toEqual(esperado.sort());
        }
    });

    it("todo bloqueio vale nos dois lados", () => {
        for (const categoria of CATEGORIAS) {
            for (const [codigo, { bloqueia }] of Object.entries(MODIFICACOES[categoria])) {
                for (const outra of bloqueia) {
                    expect(MODIFICACOES[categoria][outra]?.bloqueia, `${categoria} ${codigo}`)
                        .toContain(codigo);
                }
            }
        }
    });
});

describe("dano e resistência de fábrica — livro", () => {
    it("armas: base, tipo, alcance e munição", () => {
        const ALCANCE = { CORPO_A_CORPO: "", CURTO: "curto", MEDIO: "médio", LONGO: "longo" };
        for (const [codigo, arma] of Object.entries(ARMAS)) {
            const item = codigo as ItemEnum;
            const linha = lerItem(item);
            const texto = Object.values(linha).join(" ");
            const { nome } = ITENS[item];
            expect(linha.Dano, nome).toContain(escreverFormula({ dados: [arma.base], fixo: 0 }));
            if (item === ItemEnum.TORRETA) continue;
            const alcance = ALCANCE[arma.alcance as keyof typeof ALCANCE];
            expect(texto, nome).toContain(alcance);
        }
        const municoes = lerLoja(CategoriaItemEnum.MUNICAO);
        for (const [codigo, { municao }] of Object.entries(ARMAS)) {
            if (!municao) continue;
            const linha = municoes.find((achada) => achada.Munição === ITENS[municao].nome)!;
            expect(linha["Usada em"]).toContain(ITENS[codigo as ItemEnum].nome);
        }
    });

    it("munições: cenas", () => {
        for (const [codigo, cenas] of Object.entries(CENAS_MUNICAO)) {
            expect(lerItem(codigo as ItemEnum).Duração).toBe(`${cenas} cenas`);
        }
        expect(Object.keys(CENAS_MUNICAO)).toHaveLength(10);
    });

    it("explosivos: base, alcance, raio e DT de montagem", () => {
        const ALCANCE = { CURTO: "Curto", MEDIO: "Médio" };
        const montagem = lerTabelas(lerSecao("Montar Explosivo"))[0].slice(1);
        for (const [codigo, explosivo] of Object.entries(EXPLOSIVOS)) {
            const { nome } = ITENS[codigo as ItemEnum];
            const dts = montagem.find(([nomes]) => nomes.split(" e ").includes(nome));
            expect(explosivo.dtMontagem, nome).toBe(dts && Number(dts[1]));
            if (codigo === "MISSIL") continue;
            const linha = lerItem(codigo as ItemEnum);
            expect(linha.Raio, nome).toBe(`${explosivo.raio} m`);
            expect(linha.Alcance, nome).toBe(ALCANCE[explosivo.alcance as keyof typeof ALCANCE]);
            const base = explosivo.base
                ? escreverFormula({ dados: [explosivo.base], fixo: 0 }) : "—";
            expect(linha.Dano.startsWith(base), nome).toBe(true);
        }
    });

    it("escudos, proteções e mochilas", () => {
        for (const [codigo, { resistencia, golpe, base }] of Object.entries(ESCUDOS)) {
            const linha = lerItem(codigo as ItemEnum);
            expect(linha.Resistência).toBe(`${resistencia} Físico e Balístico`);
            expect(linha["Golpe sem Combativo"]).toBe(escreverFormula({ dados: [golpe], fixo: 0 }));
            expect(linha["Com Combativo ou Arremesso"])
                .toBe(`${escreverFormula({ dados: [base], fixo: 0 })} + FOR`);
        }
        const TIPO = { FISICO: "Físico", BALISTICO: "Balístico", QUIMICO: "Químico" };
        for (const [codigo, resistencias] of Object.entries(PROTECOES)) {
            const texto = Object.entries(resistencias)
                .map(([tipo, valor]) => `${valor} ${TIPO[tipo as keyof typeof TIPO]}`).join(" e ");
            expect(lerItem(codigo as ItemEnum).Resistência).toBe(texto);
        }
        for (const [codigo, valor] of Object.entries(INVENTARIO_MOCHILA)) {
            expect(lerItem(codigo as ItemEnum)["Espaços e efeito"]).toBe(`+${valor} de inventário`);
        }
    });
});

describe("PATENTES — livro, Patentes e Salário", () => {
    it("tem Prestígio, empilhamentos, vagas, salário e crédito do livro", () => {
        const [limites] = lerTabelas(lerSecao("Patentes e Limite de Modificações"));
        const [salarios, creditos] = lerTabelas(lerSecao("Salário e Limite de Crédito"));
        PATENTES.forEach((patente, indice) => {
            const [nome, prestigio, , empilhamentos, vagas] = limites[indice + 1];
            expect(nome).toBe(`${indice + 1}º ${patente.nome}`);
            expect(Number(/^\d+/.exec(prestigio)![0])).toBe(patente.prestigioMinimo);
            expect([Number(empilhamentos), Number(vagas)])
                .toEqual([patente.empilhamentos, patente.vagas]);
            expect(Number(salarios[indice + 1][2].replace(/\D/g, ""))).toBe(patente.salario);
            const credito = creditos[indice + 1];
            expect(credito[1]).toBe(patente.nome);
            expect(credito[0].normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase())
                .toBe(patente.limiteCredito);
        });
        expect(limites).toHaveLength(PATENTES.length + 1);
    });
});
