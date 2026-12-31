import knex, { type Knex } from "knex";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BuscaCampanhaFonteEnum } from "@contratados-rpg/shared/enums";
import configuracao from "../../../knexfile";
import { transactionContext } from "../../database/transaction.service";
import { DocumentoRepository } from "../../features/documento/repositories/documento.repository";
import { PaginaCadernoRepository } from "../../features/pagina-caderno/repositories/pagina-caderno.repository";

/**
 * As buscas do Caderno e da Biblioteca no PostgreSQL local, que os repositórios dublados não
 * alcançam. Exige só um banco migrado: cria o que usa numa transação e desfaz tudo no fim. Rodar com
 * `TESTAR_POSTGRES_BUSCA=1`.
 */
describe.runIf(process.env.TESTAR_POSTGRES_BUSCA === "1")("busca no PostgreSQL local", () => {
    const PAGINAS = [
        "Uma missão no porto", "Missões antigas", "Munições no depósito", "Protocolo de quarentena",
        "Três homens de guarda", "Um homem de guarda", "Quatro fuzis novos", "Relatório do SCP-610",
        "Castelo abandonado", "Casa de apoio", "Identidade falsa",
    ];
    let conexao: Knex;
    let transacao: Knex.Transaction;
    let campanhaId: number;
    let dono: number;
    let outro: number;

    async function inserir(tabela: string, valores: Record<string, unknown>): Promise<number> {
        const agora = new Date();
        const [{ id }] = await transacao(tabela)
            .insert({ created_date: agora, updated_date: agora, is_deleted: false, ...valores })
            .returning<{ id: number }[]>("id");
        return id;
    }

    async function idDoTipo(tabela: string, codigo: string): Promise<number> {
        const { id } = await transacao(tabela).where({ codigo }).first<{ id: number }>("id");
        return id;
    }

    async function criarUsuario(nome: string): Promise<number> {
        return inserir("usuario", {
            login: `teste.busca.${nome}.${Date.now()}`, senha: "-", nome, token_versao: 1,
            tipo_usuario_id: await idDoTipo("tipo_usuario", "NORMAL"),
        });
    }

    async function criarFicha(nome: string, usuarioId: number, dados: object): Promise<number> {
        return inserir("ficha", {
            nome, usuario_id: usuarioId, campanha_id: campanhaId, dados: JSON.stringify(dados),
            tipo_ficha_id: await idDoTipo("tipo_ficha", "JOGADOR"),
        });
    }

    const buscar = (termo: string, fontes: BuscaCampanhaFonteEnum[], usuarioAtivoId = dono) =>
        transactionContext.run(transacao, () => new PaginaCadernoRepository(conexao).buscarCampanha({
            campanhaId, usuarioAtivoId, termo, fontes, pagina: 1, limite: 50,
        }));
    const noCaderno = async (termo: string): Promise<string[]> =>
        (await buscar(termo, [BuscaCampanhaFonteEnum.MEU_CADERNO])).itens.map(({ titulo }) => titulo);
    const naBiblioteca = async (termo: string, apenasRevelados = false): Promise<string[]> =>
        (await transactionContext.run(transacao, () => new DocumentoRepository(conexao).buscarDocumentos({
            campanhaId, termo, apenasRevelados, pagina: 1, limite: 50,
        }))).itens.map(({ titulo }) => titulo);

    beforeAll(async () => {
        const parametros = configuracao.connection as Knex.PgConnectionConfig;
        expect(["localhost", "127.0.0.1", "::1"]).toContain(parametros.host);
        conexao = knex(configuracao);
        transacao = await conexao.transaction();
        dono = await criarUsuario("dono");
        outro = await criarUsuario("outro");
        campanhaId = await inserir("campanha", {
            nome: "Teste", codigo_convite: `b${Date.now() % 1e6}`, codigo_convite_espectador: `e${Date.now() % 1e6}`,
        });
        for (const usuario of [dono, outro]) {
            await inserir("campanha_membro", {
                campanha_id: campanhaId, usuario_id: usuario,
                tipo_campanha_membro_papel_id: await idDoTipo("tipo_campanha_membro_papel", "JOGADOR"),
            });
        }
        for (const titulo of PAGINAS) {
            await inserir("pagina_caderno", {
                campanha_id: campanhaId, usuario_autor_id: dono, titulo, conteudo_markdown: "texto", busca: "",
                tipo_pagina_caderno_id: await idDoTipo("tipo_pagina_caderno", "PRIVADA"),
            });
        }
        for (const [ordem, titulo] of ["Missões reveladas", "Missão oculta"].entries()) {
            await inserir("documento", {
                campanha_id: campanhaId, titulo, revelado: ordem === 0, ordem, busca: "",
                conteudo_markdown: "texto", tipo_documento_id: await idDoTipo("tipo_documento", "TEXTO"),
            });
        }
        await criarFicha("Antiga", dono, { anotacoes: "O cofre fica no porão" });
        await criarFicha("Nova", dono, { textos: { historia: "", anotacoes: "O cofre fica no telhado" } });
        await criarFicha("Alheia", outro, { textos: { historia: "", anotacoes: "Eu abri o cofre" } });
        await criarFicha("Cofre", dono, { textos: { historia: "cofre", anotacoes: "" } });
    });

    afterAll(async () => {
        await transacao.rollback();
        await conexao.destroy();
    });

    it.each([
        ["missão", ["Uma missão no porto", "Missões antigas"]],
        ["missoes", ["Missões antigas", "Uma missão no porto"]],
        ["munição", ["Munições no depósito"]],
        ["homem", ["Um homem de guarda", "Três homens de guarda"]],
        ["fuzil", ["Quatro fuzis novos"]],
        ["quaren", ["Protocolo de quarentena"]],
        ["identidad", ["Identidade falsa"]],
        ["casa", ["Casa de apoio"]],
        ["proto quaren", ["Protocolo de quarentena"]],
        ["a missão do porto", ["Uma missão no porto"]],
        ["SCP-610", ["Relatório do SCP-610"]],
        ['"missões antigas"', ["Missões antigas"]],
        ["missões -antigas", []],
        ["de um", []],
    ])("no Caderno, %s acha primeiro a palavra escrita e depois as outras formas", async (termo, esperado) => {
        expect(await noCaderno(termo)).toEqual(esperado);
    });

    it("marca no trecho a palavra achada pelo começo", async () => {
        const { itens } = await buscar("quaren", [BuscaCampanhaFonteEnum.MEU_CADERNO]);
        expect(itens[0].trecho).toContain("⟦quarentena⟧");
    });

    it("na Biblioteca acha o plural sem mostrar o oculto a quem só vê os revelados", async () => {
        expect(await naBiblioteca("missão")).toEqual(["Missão oculta", "Missões reveladas"]);
        expect(await naBiblioteca("missão", true)).toEqual(["Missões reveladas"]);
    });

    it("acha as anotações da ficha das duas versões, só as da própria pessoa", async () => {
        const { itens, totalItens } = await buscar("cofre", [BuscaCampanhaFonteEnum.MINHAS_FICHAS]);
        expect(itens.map(({ titulo }) => titulo).sort()).toEqual(["Antiga", "Nova"]);
        expect(totalItens).toBe(2);
        expect(itens.find(({ titulo }) => titulo === "Nova")?.trecho).toContain("⟦cofre⟧ fica no telhado");
    });

    it("o mestre acha as anotações de todas as fichas da campanha", async () => {
        const { itens } = await buscar("cofre", [BuscaCampanhaFonteEnum.FICHAS_CAMPANHA], outro);
        expect(itens.map(({ titulo }) => titulo).sort()).toEqual(["Alheia", "Antiga", "Nova"]);
    });

    it.each(["'", "\\", "a & b", "(((", "x:*", "!!", "<->", "| &", "ª º", "名前 🎲", "%_", "-", '"', "a\tb\nc", "É'x:B*"])(
        "não dá erro com %j",
        async (termo) => {
            await expect(noCaderno(termo)).resolves.toBeInstanceOf(Array);
            await expect(naBiblioteca(termo)).resolves.toBeInstanceOf(Array);
        },
    );
});
