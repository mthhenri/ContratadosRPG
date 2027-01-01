import knex, { type Knex } from "knex";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { TipoFichaEnum, TipoMotorEnum, TipoUsuarioEnum } from "@contratados-rpg/shared/enums";
import { AtributoEnum, NumeroAgenteEnum } from "@contratados-rpg/shared/motores/v5/enums";
import {
    criarFichaVazia, type AgenteAjusteDto, type AgenteFichaDto, type FichaAgenteRevisoesDto,
    type MudancaDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import configuracao from "../../../knexfile";
import { UnauthorizedAccessException } from "../../core/exceptions";
import { contextoMotor } from "../../core/motor";
import { TransactionService } from "../../database/transaction.service";
import type { JwtPayload } from "../../core/session/jwt-payload.interface";
import { CampanhaRepository } from "../campanha/repositories/campanha.repository";
import { FichaRepository } from "../ficha/repositories/ficha.repository";
import { FichaService } from "../ficha/services/ficha.service";
import { UsuarioRepository } from "../usuario/repositories/usuario.repository";
import { FichaAgenteService } from "./services/ficha-agente.service";
import { FichaMudancaRepository } from "./repositories/ficha-mudanca.repository";

/**
 * A ficha 5.0.0 no PostgreSQL local (m13-05): duas gravações de verdade ao mesmo tempo, o que os
 * repositórios dublados não alcançam. Exige um banco migrado e populado (`db:seed:dev`). Cria os
 * próprios usuários e fichas e apaga tudo no fim. Rodar com `TESTAR_POSTGRES_FICHA=1`.
 */
describe.runIf(process.env.TESTAR_POSTGRES_FICHA === "1")("ficha 5.0.0 no PostgreSQL local", () => {
    const marca = `teste.m13-05.${Date.now()}`;
    let conexao: Knex;
    let service: FichaAgenteService;
    let fichas: FichaRepository;
    let dono: JwtPayload;
    let leitor: JwtPayload;
    let comum: JwtPayload;
    let id: number;
    let envio = 0;

    async function criarUsuario(nome: string, tipo: TipoUsuarioEnum): Promise<JwtPayload> {
        const login = `${marca}.${nome}`;
        const { id: sub } = await new UsuarioRepository(conexao)
            .criar({ tokenVersao: 1, login, nome, senha: "-", tipo });
        return { sub, login, tipo, tokenVersao: 1 };
    }

    /** Vida máxima 97: um Combatente Guerreiro de Nível 7, sem equipamento. */
    function criarModelo(): AgenteFichaDto {
        const vazia = criarFichaVazia("Agente de teste");
        return {
            ...vazia,
            escolhas: {
                ...vazia.escolhas, nivel: 7,
                atributos: { ...vazia.escolhas.atributos, [AtributoEnum.VIGOR]: 4 },
            },
            estado: { ...vazia.estado, vidaAtual: 60, energiaAtual: 20 },
        };
    }

    function noSite<TValor>(operacao: () => Promise<TValor>): Promise<TValor> {
        return contextoMotor.run(TipoMotorEnum.V5, operacao);
    }

    function mudar(
        revisao: number, mudancas: readonly MudancaDto[], codigo = `envio-${++envio}`,
    ): Promise<FichaAgenteRevisoesDto> {
        return noSite(() => service.alterarFicha({ id, codigo, revisao, mudancas }, dono));
    }

    const tirarVida = (quanto: number): MudancaDto =>
        ({ tipo: "SOMAR", parte: "estado.vidaAtual", diferenca: -quanto });
    const abrir = (quem = dono) => noSite(() => service.recuperarFicha({ id }, quem));

    beforeAll(async () => {
        const parametros = configuracao.connection as Knex.PgConnectionConfig;
        expect(["localhost", "127.0.0.1", "::1"]).toContain(parametros.host);
        conexao = knex(configuracao);
        fichas = new FichaRepository(conexao);
        const fichaService = new FichaService(
            fichas, new CampanhaRepository(conexao), {} as never, {} as never, {} as never, new TransactionService(conexao),
        );
        service = new FichaAgenteService(
            fichaService, fichas, new FichaMudancaRepository(conexao),
            new UsuarioRepository(conexao), new TransactionService(conexao),
            { emitirMudanca: () => undefined } as never,
        );
        dono = await criarUsuario("Dono", TipoUsuarioEnum.TESTER);
        leitor = await criarUsuario("Leitor", TipoUsuarioEnum.TESTER);
        comum = await criarUsuario("Comum", TipoUsuarioEnum.NORMAL);
    });

    beforeEach(async () => {
        ({ id } = await noSite(() => service.criarFicha({ ficha: criarModelo() }, dono)));
    });

    afterAll(async () => {
        const usuarios = conexao("usuario").select("id").whereLike("login", `${marca}%`);
        const criadas = conexao("ficha").select("id").whereIn("usuario_id", usuarios);
        await conexao("ficha_mudanca").whereIn("ficha_id", criadas).delete();
        await conexao("usuario_ficha_acesso").whereIn("ficha_id", criadas).delete();
        await conexao("ficha").whereIn("usuario_id", usuarios).delete();
        await conexao("usuario").whereLike("login", `${marca}%`).delete();
        await conexao.destroy();
    });

    it("cria solta, na versão certa, e abre igual", async () => {
        const aberta = await abrir();
        expect(aberta).toMatchObject({
            id, campanhaId: null, podeEditar: true, revisao: 0, ficha: criarModelo(),
        });
        expect((await fichas.recuperarPorId({ id }))?.motor).toBe(TipoMotorEnum.V5);
    });

    it("dois golpes ao mesmo tempo descontam os dois", async () => {
        const respostas = await Promise.all([mudar(0, [tirarVida(12)]), mudar(0, [tirarVida(7)])]);
        const aberta = await abrir();
        expect(aberta.ficha.estado.vidaAtual).toBe(41);
        expect(aberta.revisao).toBe(2);
        // Quem gravou por último recebe também a mudança que não tinha.
        expect(respostas.map(({ revisoes }) => revisoes?.length).sort()).toEqual([1, 2]);
    });

    it("vinte mudanças ao mesmo tempo, em partes diferentes, ficam todas", async () => {
        const mudancas = Array.from({ length: 20 }, (_, posicao): MudancaDto => (posicao % 2 === 0
            ? tirarVida(1)
            : { tipo: "SOMAR", parte: "estado.energiaAtual", diferenca: -1 }));
        await Promise.all(mudancas.map((mudanca) => mudar(0, [mudanca])));
        const { ficha, revisao } = await abrir();
        expect([ficha.estado.vidaAtual, ficha.estado.energiaAtual, revisao]).toEqual([50, 10, 20]);
    });

    it("o mesmo envio repetido, até ao mesmo tempo, vale uma vez", async () => {
        const repetir = () => mudar(0, [tirarVida(12)], "o-mesmo");
        const respostas = await Promise.all([repetir(), repetir(), repetir()]);
        await repetir();
        const { ficha, revisao } = await abrir();
        expect([ficha.estado.vidaAtual, revisao]).toEqual([48, 1]);
        expect(respostas.map((resposta) => resposta.revisoes?.map(({ codigo }) => codigo)))
            .toEqual([["o-mesmo"], ["o-mesmo"], ["o-mesmo"]]);
    });

    it("volta a um ponto anterior, e a volta também se desfaz", async () => {
        await mudar(0, [tirarVida(10)]);
        const noPonto = (await abrir()).ficha;
        await mudar(1, [
            { tipo: "DEFINIR", parte: "escolhas.nivel", valor: 9 },
            { tipo: "DEFINIR", parte: "textos.historia", valor: "Outra história" },
        ]);
        const ajuste: AgenteAjusteDto = {
            id: "DEFESA", numero: NumeroAgenteEnum.DEFESA, diferenca: -2,
        };
        await mudar(2, [{ tipo: "POR", parte: "ajustes", elemento: ajuste }]);
        const antesDaVolta = (await abrir()).ficha;
        const volta = await noSite(() =>
            service.restaurarFicha({ id, codigo: "volta", revisao: 1 }, dono));
        expect(volta.revisao).toBe(4);
        expect(volta.revisoes?.at(-1)).toMatchObject({ revisao: 4, revisaoRestaurada: 1 });
        expect((await abrir()).ficha).toEqual(noPonto);
        await noSite(() => service.restaurarFicha({ id, codigo: "desvolta", revisao: 3 }, dono));
        expect((await abrir()).ficha).toEqual(antesDaVolta);
        const historico = await noSite(() => service.listarHistorico({ id }, dono));
        expect(historico.map(({ revisao }) => revisao)).toEqual([5, 4, 3, 2, 1]);
        expect(historico[0].autorNome).toBe("Dono");
    });

    it("mudar a Vida manda e recebe menos de 1 KB", async () => {
        const pedido = { codigo: "0b7c1b1e-8f0e-4f0c-9b1a-1f2e3d4c5b6a", revisao: 0,
            mudancas: [tirarVida(12)] };
        const resposta = await mudar(0, pedido.mudancas, pedido.codigo);
        expect(JSON.stringify(pedido).length).toBeLessThan(1024);
        expect(JSON.stringify(resposta).length).toBeLessThan(1024);
    });

    it("quem só visualiza não vê o que é privado, nem muda, nem lê o histórico", async () => {
        await mudar(0, [{ tipo: "DEFINIR", parte: "textos.anotacoes", valor: "Segredo" }]);
        await expect(abrir(leitor)).rejects.toThrow(UnauthorizedAccessException);
        await fichas.concederAcesso({ fichaId: id, usuarioId: leitor.sub });
        const vista = await abrir(leitor);
        const revisoes = await noSite(() => service.listarRevisoes({ id, depoisDe: 0 }, leitor));
        expect(vista.podeEditar).toBe(false);
        expect(JSON.stringify([vista, revisoes])).not.toContain("Segredo");
        expect(revisoes.revisoes).toHaveLength(1);
        const proibidas: (() => Promise<unknown>)[] = [
            () => service.alterarFicha(
                { id, codigo: "x", revisao: 1, mudancas: [tirarVida(1)] }, leitor),
            () => service.restaurarFicha({ id, codigo: "y", revisao: 0 }, leitor),
            () => service.listarHistorico({ id }, leitor),
        ];
        for (const operar of proibidas) {
            await expect(noSite(operar)).rejects.toThrow(UnauthorizedAccessException);
        }
        expect((await abrir()).revisao).toBe(1);
    });

    it("jogador comum não abre nem com concessão", async () => {
        await fichas.concederAcesso({ fichaId: id, usuarioId: comum.sub });
        await expect(abrir(comum)).rejects.toThrow(UnauthorizedAccessException);
    });

    it("a lista mostra a ficha com os números de agora", async () => {
        await mudar(0, [tirarVida(12)]);
        const lista = await fichas.listarPorUsuario({
            usuarioId: dono.sub, motor: TipoMotorEnum.V5,
        });
        expect(lista.find((ficha) => ficha.id === id)).toMatchObject({
            tipo: TipoFichaEnum.JOGADOR,
            dadosMotor: { estado: { vidaAtual: 48 } },
        });
    });
});
