import knex, { type Knex } from "knex";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
    ArquetipoEnum, ClasseEnum, TipoCampanhaMembroPapelEnum, TipoFichaEnum, TipoMotorEnum,
    TipoUsuarioEnum,
} from "@contratados-rpg/shared/enums";
import configuracao from "../../../knexfile";
import {
    BusinessException, ResourceConflictException, ResourceNotFoundException,
    UnauthorizedAccessException,
} from "../../core/exceptions";
import { contextoMotor } from "../../core/motor";
import { TransactionService } from "../../database/transaction.service";
import type { JwtPayload } from "../../core/session/jwt-payload.interface";
import { CampanhaService } from "../campanha/services/campanha.service";
import { CampanhaRepository } from "../campanha/repositories/campanha.repository";
import { FichaRepository } from "../ficha/repositories/ficha.repository";
import { FichaService } from "../ficha/services/ficha.service";
import { UsuarioRepository } from "../usuario/repositories/usuario.repository";
import { FichaAgenteService } from "./services/ficha-agente.service";
import { FichaCopiaService } from "./services/ficha-copia.service";
import { FichaMudancaRepository } from "./repositories/ficha-mudanca.repository";

const { MESTRE, JOGADOR } = TipoCampanhaMembroPapelEnum;

/**
 * Trazer uma ficha da 4.1.4 no PostgreSQL local (m14-02): a original intacta, uma cópia por vez e
 * quem a alcança. Exige um banco migrado e populado. Rodar com `TESTAR_POSTGRES_FICHA=1`.
 */
describe.runIf(process.env.TESTAR_POSTGRES_FICHA === "1")("cópia de ficha no PostgreSQL", () => {
    const marca = `teste.m14-02.${Date.now()}`;
    let conexao: Knex;
    let fichas: FichaRepository;
    let campanhas: CampanhaRepository;
    let fichaService: FichaService;
    let agentes: FichaAgenteService;
    let copias: FichaCopiaService;
    let dono: JwtPayload;
    let mestre: JwtPayload;
    let colega: JwtPayload;
    let campanhaId: number;
    let originalId: number;

    async function criarUsuario(nome: string): Promise<JwtPayload> {
        const login = `${marca}.${nome}`;
        const tipo = TipoUsuarioEnum.TESTER;
        const { id: sub } = await new UsuarioRepository(conexao)
            .criar({ tokenVersao: 1, login, nome, senha: "-", tipo });
        return { sub, login, tipo, tokenVersao: 1 };
    }

    const noSite = <TValor>(operacao: () => Promise<TValor>): Promise<TValor> =>
        contextoMotor.run(TipoMotorEnum.V5, operacao);
    const trazer = (quem = dono) =>
        noSite(() => copias.trazerFicha({ fichaId: originalId }, quem));
    const abrir = (id: number, quem: JwtPayload) =>
        noSite(() => agentes.recuperarFicha({ id }, quem));
    const apagar = (id: number, quem = dono) =>
        noSite(() => fichaService.excluirFicha({ id }, quem));
    const lerLinha = (id: number): Promise<unknown> =>
        conexao("ficha").where({ id }).first() as Promise<unknown>;

    beforeAll(async () => {
        const parametros = configuracao.connection as Knex.PgConnectionConfig;
        expect(["localhost", "127.0.0.1", "::1"]).toContain(parametros.host);
        conexao = knex(configuracao);
        fichas = new FichaRepository(conexao);
        campanhas = new CampanhaRepository(conexao);
        const armazenamento = {
            copyImage: () => Promise.resolve({ caminho: "/uploads/agentes/copia.png" }),
            deleteImage: () => Promise.resolve(),
        };
        fichaService = new FichaService(
            fichas, campanhas, { ehEspectador: () => false } as never,
            {
                avisarFichaMudouDeRecorte: () => Promise.resolve(),
                emitirFichaCriada: () => undefined,
            } as never,
            armazenamento as never, new TransactionService(conexao),
        );
        agentes = new FichaAgenteService(
            fichaService, fichas, new FichaMudancaRepository(conexao),
            new UsuarioRepository(conexao), new TransactionService(conexao),
            { emitirMudanca: () => undefined } as never,
        );
        copias = new FichaCopiaService(fichaService, fichas, agentes, armazenamento as never);
        dono = await criarUsuario("Dono");
        mestre = await criarUsuario("Mestre");
        colega = await criarUsuario("Colega");
        const criarCampanha = async (nome: string) => (await campanhas.criarCampanha({
            nome: `${marca}.${nome}`, descricao: "", codigoConvite: `${marca}.${nome}`,
            codigoConviteEspectador: `${marca}.${nome}.e`, motor: TipoMotorEnum.V4,
        })).id;
        campanhaId = await criarCampanha("a");
        await campanhas.criarMembro({ campanhaId, usuarioId: mestre.sub, papel: MESTRE });
        await campanhas.criarMembro({ campanhaId, usuarioId: dono.sub, papel: JOGADOR });
        await campanhas.criarMembro({ campanhaId, usuarioId: colega.sub, papel: JOGADOR });
    });

    beforeEach(async () => {
        ({ id: originalId } = await fichas.criarFicha({
            campanhaId, usuarioId: dono.sub, tipo: TipoFichaEnum.JOGADOR, motor: TipoMotorEnum.V4,
            nome: "Agente de Prova", cor: "#aabbcc", imagemUrl: "/uploads/agentes/original.png",
            dados: {
                classe: ClasseEnum.ESPECIALISTA, arquetipo: ArquetipoEnum.ACADEMICO, nivel: 4,
                prestigio: 12, dinheiro: 900, historia: "História", anotacoes: "Anotação",
                maestria: null, habilidades: [], inventario: { itens: [], amplificadores: [] },
                atributos: {
                    destreza: 2, forca: 1, luta: 1, pontaria: 1, vigor: 2, intelecto: 5,
                    medicina: 1, sentidos: 2, social: 1, vontade: 2,
                },
                estado: { vidaAtual: 3, energiaAtual: 1, sequelas: [], traumas: [], lesoes: [] },
            },
        }));
    });

    afterAll(async () => {
        const usuarios = conexao("usuario").select("id").whereLike("login", `${marca}%`);
        const criadas = conexao("ficha").select("id").whereIn("usuario_id", usuarios);
        const doTeste = conexao("campanha").select("id").whereLike("nome", `${marca}%`);
        await conexao("ficha_mudanca").whereIn("ficha_id", criadas).delete();
        await conexao("ficha").whereIn("usuario_id", usuarios).whereNotNull("ficha_origem_id")
            .delete();
        await conexao("ficha").whereIn("usuario_id", usuarios).delete();
        await conexao("campanha_membro").whereIn("campanha_id", doTeste).delete();
        await conexao("campanha").whereLike("nome", `${marca}%`).delete();
        await conexao("usuario").whereLike("login", `${marca}%`).delete();
        await conexao.destroy();
    });

    it("trazer, editar e apagar a cópia não mexe na original", async () => {
        const antes = await lerLinha(originalId);
        const { id, copiaDe, campanhaId: solta, ficha } = await trazer();
        expect(copiaDe).toEqual({
            fichaId: originalId, data: expect.stringMatching(/^\d{4}-\d\d-\d\dT/) as string,
        });
        expect(solta).toBeNull();
        expect(ficha.escolhas).toMatchObject({
            formacao: { arquetipo: "ANALISTA" }, nivel: 4, habilidades: [], itens: [],
        });
        await noSite(() => agentes.alterarFicha({
            id, codigo: "a", revisao: 0,
            mudancas: [{ tipo: "SOMAR", parte: "estado.vidaAtual", diferenca: -5 }],
        }, dono));
        await apagar(id);
        await expect(abrir(id, dono)).rejects.toThrow(ResourceNotFoundException);
        expect(await lerLinha(originalId)).toEqual(antes);
    });

    it("a cópia fica fora do site atual e da campanha", async () => {
        const { id } = await trazer();
        const idsDe = (lista: readonly { readonly id: number }[]) => lista.map((ficha) => ficha.id);
        const usuarioId = dono.sub;
        expect(idsDe(await fichas.listarPorUsuario({ usuarioId, motor: TipoMotorEnum.V4 })))
            .not.toContain(id);
        expect(idsDe(await fichas.listarPorUsuario({ usuarioId, motor: TipoMotorEnum.V5 })))
            .toContain(id);
        expect(idsDe(await fichas.listarPorCampanha({ campanhaId }))).not.toContain(id);
    });

    it("dois cliques fazem uma cópia só, e apagada ela volta com a original de agora", async () => {
        const [uma, outra] = await Promise.allSettled([trazer(), trazer()]);
        const feita = [uma, outra].find((pedido) => pedido.status === "fulfilled");
        const barrada = [uma, outra].find((pedido) => pedido.status === "rejected");
        expect(barrada?.reason).toBeInstanceOf(ResourceConflictException);
        await apagar(feita!.value.id);
        await conexao("ficha").where({ id: originalId }).update({ nome: "Outro nome" });
        expect((await trazer()).ficha.nome).toBe("Outro nome");
    });

    it("o Mestre da campanha da original vê e edita; o colega, não", async () => {
        const { id } = await trazer();
        expect((await abrir(id, mestre)).podeEditar).toBe(true);
        await noSite(() => agentes.alterarFicha({
            id, codigo: "m", revisao: 0,
            mudancas: [{ tipo: "DEFINIR", parte: "estado.dinheiro", valor: 5 }],
        }, mestre));
        expect((await abrir(id, dono)).ficha.estado.dinheiro).toBe(5);
        await expect(abrir(id, colega)).rejects.toThrow(UnauthorizedAccessException);
        await expect(apagar(id, colega)).rejects.toThrow(UnauthorizedAccessException);
        const listar = async (quem: JwtPayload) =>
            (await copias.listarCopiasParaMestre(quem)).map((ficha) => ficha.id);
        expect(await listar(mestre)).toContain(id);
        expect(await listar(colega)).toEqual([]);
        expect(await listar(dono)).toEqual([]);
    });

    it("quem edita a cópia lê a original, e ler não muda nada (m14-03)", async () => {
        const { id } = await trazer();
        const antes = [await lerLinha(originalId), await lerLinha(id)];
        const ler = (quem: JwtPayload) => noSite(() => copias.lerOriginal({ id }, quem));
        const { nome, partes } = await ler(dono);
        expect(nome).toBe("Agente de Prova");
        expect(JSON.stringify(partes)).toContain("Acadêmico");
        expect(await ler(mestre)).toEqual({ id: originalId, nome, partes });
        await expect(ler(colega)).rejects.toThrow(UnauthorizedAccessException);
        expect([await lerLinha(originalId), await lerLinha(id)]).toEqual(antes);
        await contextoMotor.run(TipoMotorEnum.V4, () =>
            fichaService.excluirFicha({ id: originalId }, dono));
        await expect(ler(dono)).rejects.toThrow(ResourceNotFoundException);
        expect((await abrir(id, dono)).podeEditar).toBe(true);
    });

    it("quando a original sai da campanha, o Mestre perde a cópia", async () => {
        const { id } = await trazer();
        await conexao("ficha").where({ id: originalId }).update({ campanha_id: null });
        await expect(abrir(id, mestre)).rejects.toThrow(UnauthorizedAccessException);
        expect((await copias.listarCopiasParaMestre(mestre)).map((ficha) => ficha.id))
            .not.toContain(id);
        expect((await abrir(id, dono)).podeEditar).toBe(true);
    });

    it("na campanha 5.0.0, só o dono põe a cópia, e quem a edita passa a ser o Mestre dela (m15-01)", async () => {
        const { id } = await trazer();
        const { id: nova } = await campanhas.criarCampanha({
            nome: `${marca}.cinco`, descricao: "", codigoConvite: `${marca}.5`,
            codigoConviteEspectador: `${marca}.5e`, motor: TipoMotorEnum.V5,
        });
        await campanhas.criarMembro({ campanhaId: nova, usuarioId: colega.sub, papel: MESTRE });
        await campanhas.criarMembro({ campanhaId: nova, usuarioId: dono.sub, papel: JOGADOR });
        const ligar = (alvo: number, quem: JwtPayload) =>
            noSite(() => fichaService.atribuirCampanha({ id, campanhaId: alvo }, quem));
        await expect(ligar(nova, mestre)).rejects.toThrow(UnauthorizedAccessException);
        await expect(ligar(campanhaId, dono)).rejects.toThrow(BusinessException);
        await ligar(nova, dono);

        await expect(abrir(id, mestre)).rejects.toThrow(UnauthorizedAccessException);
        expect((await abrir(id, colega)).podeEditar).toBe(true);
        expect((await noSite(() => copias.lerOriginal({ id }, colega))).id).toBe(originalId);

        const service = new CampanhaService(campanhas, {} as never, {} as never);
        const membros = await noSite(() => service.listarMembros({ campanhaId: nova }, colega));
        const [ficha] = membros.flatMap((membro) => membro.fichas);
        expect(ficha).toMatchObject({
            id, classe: ClasseEnum.ESPECIALISTA, arquetipo: "ANALISTA", acessoCompleto: true,
            morrendo: false,
        });
        expect(ficha).not.toHaveProperty("dadosMotor");
        const resumo = (await abrir(id, dono)).resumo;
        const [campanha] = await noSite(() => service.listarCampanhas({ usuarioId: dono.sub }));
        expect(campanha).toMatchObject({
            id: nova, totalMembros: 2, totalFichas: 1, temFichaCritica: false,
            minhaFichaResumo: { nome: "Agente de Prova", vidaMaxima: resumo.vidaMaxima },
        });
    });

    it("só o dono traz: nem o Mestre da campanha", async () => {
        await expect(trazer(mestre)).rejects.toThrow(UnauthorizedAccessException);
    });

    it("a lista de originais mostra a cópia, e ela some ao ser apagada", async () => {
        const copiaNaLista = async () => (await copias.listarOriginais(dono))
            .find((ficha) => ficha.id === originalId)?.copia;
        expect(await copiaNaLista()).toBeNull();
        const { id } = await trazer();
        expect(await copiaNaLista()).toMatchObject({ id });
        await apagar(id);
        expect(await copiaNaLista()).toBeNull();
    });
});
