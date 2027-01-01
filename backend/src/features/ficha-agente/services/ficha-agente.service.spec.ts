import { beforeEach, describe, expect, it, vi } from "vitest";
import { TipoFichaEnum, TipoMotorEnum, TipoUsuarioEnum } from "@contratados-rpg/shared/enums";
import { CondicaoEnum, MomentoTurnoEnum, NumeroAgenteEnum } from "@contratados-rpg/shared/motores/v5/enums";
import {
    criarFichaVazia, separarDados, type AgenteFichaDto, type FichaMudancaInternoResumoDto,
    type MudancaDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";
import {
    BusinessException, ResourceConflictException, UnauthorizedAccessException,
} from "../../../core/exceptions";
import { contextoMotor } from "../../../core/motor";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { FichaAgenteService } from "./ficha-agente.service";

const { V4, V5 } = TipoMotorEnum;
const id = 7;
const usuario: JwtPayload = {
    sub: 10, login: "dono", tipo: TipoUsuarioEnum.TESTER, tokenVersao: 1,
};
const semOrigem = { fichaOrigemId: null, criadaEm: new Date("2026-12-28T12:00:00Z") };
const tirarVida: MudancaDto = { tipo: "SOMAR", parte: "estado.vidaAtual", diferenca: -3 };

describe("FichaAgenteService", () => {
    const vazia = criarFichaVazia("Agente");
    const ficha: AgenteFichaDto = { ...vazia, estado: { ...vazia.estado, vidaAtual: 20 } };
    const registro = {
        id, campanhaId: null, usuarioId: 10, nome: "Agente", cor: null, imagemUrl: null,
        tipo: TipoFichaEnum.JOGADOR, motor: V5,
    };
    const fichaService = {
        recuperarFichaComPermissao: vi.fn(), emitirRecortesAlterados: vi.fn(),
        sincronizarCombate: vi.fn(),
    };
    const fichas = {
        criarFicha: vi.fn(), recuperarAgente: vi.fn(), recuperarAgenteParaAlterar: vi.fn(),
        alterarAgente: vi.fn(), recuperarPorId: vi.fn(),
    };
    const mudancas = {
        criarMudanca: vi.fn(), avaliarCodigoGravado: vi.fn(), listarMudancas: vi.fn(),
        listarHistorico: vi.fn(), listarMudancasDesfazer: vi.fn(),
    };
    const usuarios = { recuperar: vi.fn() };
    const transacao = {
        execute: vi.fn((operacao: () => Promise<unknown>) => operacao()),
        afterCommit: vi.fn((avisar: () => void) => avisar()),
    };
    const gateway = { emitirMudanca: vi.fn() };
    const service = new FichaAgenteService(
        fichaService as never, fichas as never, mudancas as never, usuarios as never,
        transacao as never, gateway as never,
    );

    function noSite<TValor>(operacao: () => Promise<TValor>, site = V5): Promise<TValor> {
        return contextoMotor.run(site, operacao);
    }

    async function avisoDe(operacao: Promise<unknown>): Promise<string> {
        const erro: unknown = await operacao.then(() => null, (motivo: unknown) => motivo);
        expect(erro).toBeInstanceOf(BusinessException);
        return ((erro as BusinessException).getResponse() as { mensagem: string }).mensagem;
    }

    function alterar(pedido: object = {}): Promise<unknown> {
        const dto = { id, codigo: "a", revisao: 4, mudancas: [tirarVida], ...pedido };
        return noSite(() => service.alterarFicha(dto, usuario));
    }

    beforeEach(() => {
        vi.clearAllMocks();
        fichaService.recuperarFichaComPermissao.mockResolvedValue({
            ficha: registro, podeEditar: true,
        });
        const gravada = {
            campanhaId: 3, nome: "Agente", cor: null, dados: separarDados(ficha), revisao: 4,
            ...semOrigem,
        };
        fichas.recuperarAgente.mockResolvedValue(gravada);
        fichas.recuperarAgenteParaAlterar.mockResolvedValue(gravada);
        fichas.criarFicha.mockResolvedValue(registro);
        mudancas.avaliarCodigoGravado.mockResolvedValue(false);
        mudancas.listarMudancas.mockResolvedValue([]);
        usuarios.recuperar.mockResolvedValue({ id: 10, nome: "Dono" });
    });

    it("grava a ficha e o registro na mesma transação, com a revisão seguinte", async () => {
        await alterar();
        expect(transacao.execute).toHaveBeenCalledTimes(1);
        expect(fichas.alterarAgente).toHaveBeenCalledWith(expect.objectContaining({
            id, revisao: 5, dados: separarDados({
                ...ficha, estado: { ...ficha.estado, vidaAtual: 17 },
            }),
        }));
        expect(mudancas.criarMudanca).toHaveBeenCalledWith({
            fichaId: id, usuarioId: 10, codigo: "a", revisao: 5, revisaoBase: 4,
            revisaoRestaurada: null, mudancas: [tirarVida],
            mudancasDesfazer: [{ tipo: "DEFINIR", parte: "estado.vidaAtual", valor: 20 }],
        });
        expect(gateway.emitirMudanca).toHaveBeenCalledTimes(1);
    });

    it("o autor e a data do ajuste são da API", async () => {
        await alterar({
            mudancas: [{
                tipo: "POR", parte: "ajustes",
                elemento: {
                    id: "DEFESA", numero: NumeroAgenteEnum.DEFESA, diferenca: 1,
                    autorId: 99, autorNome: "Outro", data: "2000-01-01",
                },
            }],
        });
        const [{ dados }] = fichas.alterarAgente.mock.calls[0] as [{ dados: AgenteFichaDto }];
        expect(dados.ajustes).toMatchObject([{ autorId: 10, autorNome: "Dono" }]);
        expect(dados.ajustes[0].data).not.toContain("2000");
    });

    it.each([
        ["nada para mudar", { mudancas: [] }, "de 1 a 100 mudanças"],
        ["mudanças demais", { mudancas: Array(101).fill(tirarVida) }, "de 1 a 100 mudanças"],
        ["mudanças que não são lista", { mudancas: "x" }, "de 1 a 100 mudanças"],
        ["código estranho", { codigo: "a b" }, "envio.codigo"],
        ["revisão quebrada", { revisao: 1.5 }, "envio.revisao"],
        ["parte que não existe", { mudancas: [{ ...tirarVida, parte: "x" }] }, "não tem a parte"],
        ["mudança vazia", { mudancas: [null] }, "não tem a parte"],
        ["operação que não existe", { mudancas: [{ ...tirarVida, tipo: "X" }] }, ""],
        ["valor fora do formato",
            { mudancas: [{ tipo: "DEFINIR", parte: "escolhas.nivel", valor: 99 }] }, "nivel"],
    ])("recusa %s sem gravar", async (_nome, pedido, aviso) => {
        expect(await avisoDe(alterar(pedido))).toContain(aviso);
        expect(fichas.alterarAgente).not.toHaveBeenCalled();
        expect(mudancas.criarMudanca).not.toHaveBeenCalled();
    });

    it("avisa a campanha em que a ficha estava ao gravar (m15-01)", async () => {
        await alterar();
        expect(fichaService.emitirRecortesAlterados).toHaveBeenCalledOnce();
        const [{ anterior: antes, posterior: depois }] = fichaService.emitirRecortesAlterados.mock.calls[0] as [
            Record<"anterior" | "posterior", typeof registro & { dados: AgenteFichaDto }>,
        ];
        expect([antes.campanhaId, depois.campanhaId]).toEqual([3, 3]);
        expect(antes.dados.estado.vidaAtual).toBe(20);
        expect(depois.dados.estado.vidaAtual).toBeLessThan(20);
    });

    it("não cria revisão para o que não muda nada, nem para o elemento que já saiu", async () => {
        await alterar({ mudancas: [{ tipo: "DEFINIR", parte: "escolhas.nivel", valor: 0 }] });
        await alterar({ mudancas: [{ tipo: "TIRAR", parte: "escolhas.itens", id: "sumiu" }] });
        expect(fichas.alterarAgente).not.toHaveBeenCalled();
        expect(gateway.emitirMudanca).not.toHaveBeenCalled();
        expect(fichaService.emitirRecortesAlterados).not.toHaveBeenCalled();
    });

    it("não avisa ninguém do que o banco desfez", async () => {
        transacao.execute.mockImplementationOnce(async (operacao) => {
            await operacao();
            throw new Error("sem banco");
        });
        await expect(alterar()).rejects.toThrow("sem banco");
        expect(gateway.emitirMudanca).not.toHaveBeenCalled();
        expect(fichaService.emitirRecortesAlterados).not.toHaveBeenCalled();
    });

    it("pede para abrir de novo a tela que está à frente da ficha", async () => {
        await expect(alterar({ revisao: 5 })).rejects.toThrow(ResourceConflictException);
    });

    it("manda abrir a ficha de novo quando faltam revisões demais", async () => {
        const gravada = { nome: "A", cor: null, dados: separarDados(ficha), revisao: 500, ...semOrigem };
        fichas.recuperarAgente.mockResolvedValue(gravada);
        const listar = (depoisDe: number) =>
            noSite(() => service.listarRevisoes({ id, depoisDe }, usuario));
        await expect(listar(299)).resolves.toMatchObject({ revisao: 500, revisoes: null });
        await expect(listar(501)).resolves.toMatchObject({ revisoes: null });
        await expect(listar(300)).resolves.toMatchObject({ revisoes: [] });
    });

    it("tira o privado da revisão de quem só visualiza", async () => {
        fichaService.recuperarFichaComPermissao.mockResolvedValue({
            ficha: registro, podeEditar: false,
        });
        const revisao: FichaMudancaInternoResumoDto = {
            revisao: 4, revisaoBase: 3, revisaoRestaurada: null, codigo: "z", autorId: 10,
            autorNome: "Dono", data: new Date(0),
            mudancas: [tirarVida, { tipo: "DEFINIR", parte: "textos.historia", valor: "Segredo" }],
        };
        mudancas.listarMudancas.mockResolvedValue([revisao]);
        const { revisoes } = await noSite(() =>
            service.listarRevisoes({ id, depoisDe: 3 }, usuario));
        expect(revisoes?.[0].mudancas).toEqual([tirarVida]);
        await expect(alterar()).rejects.toThrow(UnauthorizedAccessException);
        await expect(noSite(() => service.listarHistorico({ id }, usuario)))
            .rejects.toThrow(UnauthorizedAccessException);
    });

    it("avisa o combate só do que ele mostra", async () => {
        await alterar();
        expect(fichaService.sincronizarCombate).toHaveBeenCalledWith({ id, campanhaId: 3 });
        fichaService.sincronizarCombate.mockClear();
        await alterar({
            codigo: "b", mudancas: [{ tipo: "DEFINIR", parte: "textos.historia", valor: "Nada" }],
        });
        expect(gateway.emitirMudanca).toHaveBeenCalledTimes(2);
        expect(fichaService.sincronizarCombate).not.toHaveBeenCalled();
    });

    describe("o turno que o combate passa", () => {
        const comEstado = (estado: Partial<AgenteFichaDto["estado"]>) => {
            const gravada = {
                campanhaId: 3, nome: "Agente", cor: null, revisao: 4, ...semOrigem,
                dados: separarDados({ ...ficha, estado: { ...ficha.estado, ...estado } }),
            };
            fichas.recuperarAgente.mockResolvedValue(gravada);
            fichas.recuperarAgenteParaAlterar.mockResolvedValue(gravada);
            fichas.recuperarPorId.mockResolvedValue({ ...registro, campanhaId: 3 });
        };
        const passar = (momento: MomentoTurnoEnum) =>
            service.passarTurno({ id, momento, codigo: "combate:1:1:1:X" }, usuario);
        const gravado = () => (fichas.alterarAgente.mock.calls.at(-1)?.[0] as
            { dados: AgenteFichaDto } | undefined)?.dados.estado;

        it("no começo renova o limite, e no fim a condição que acaba é devolvida", async () => {
            comEstado({ gastoTurno: 5 });
            await passar(MomentoTurnoEnum.COMECO);
            expect(gravado()).toMatchObject({ emTurno: true, gastoTurno: 0 });
            comEstado({ emTurno: true, condicoes: [
                { id: "a", condicao: CondicaoEnum.LENTO, turnos: 1 },
                { id: "b", condicao: CondicaoEnum.CANSADO, turnos: 2 },
            ] });
            expect(await passar(MomentoTurnoEnum.FIM)).toMatchObject([{ condicao: CondicaoEnum.LENTO }]);
            expect(gravado()).toMatchObject({ emTurno: false, condicoes: [{ id: "b", turnos: 1 }] });
            expect(fichaService.sincronizarCombate).not.toHaveBeenCalled();
        });

        it("quem já marcou o turno na ficha não conta duas vezes", async () => {
            comEstado({ emTurno: true, gastoTurno: 5 });
            await passar(MomentoTurnoEnum.COMECO);
            comEstado({ condicoes: [{ id: "a", condicao: CondicaoEnum.LENTO, turnos: 1 }] });
            expect(await passar(MomentoTurnoEnum.FIM)).toEqual([]);
            expect(fichas.alterarAgente).not.toHaveBeenCalled();
        });

        it("passar de novo pelo mesmo turno só mexe na marca", async () => {
            mudancas.avaliarCodigoGravado.mockImplementation(({ codigo }: { codigo: string }) =>
                Promise.resolve(codigo === "combate:1:1:1:X"));
            comEstado({
                emTurno: true, condicoes: [{ id: "a", condicao: CondicaoEnum.LENTO, turnos: 2 }],
            });
            expect(await passar(MomentoTurnoEnum.FIM)).toEqual([]);
            expect(gravado()).toMatchObject({ emTurno: false, condicoes: [{ turnos: 2 }] });
        });

        it("limpar o turno não passa o tempo", async () => {
            comEstado({
                emTurno: true, condicoes: [{ id: "a", condicao: CondicaoEnum.LENTO, turnos: 1 }],
            });
            await service.limparTurno({ id }, usuario);
            expect(gravado()).toMatchObject({ emTurno: false, condicoes: [{ turnos: 1 }] });
        });
    });

    it("não volta para o ponto de agora nem para a frente", async () => {
        for (const revisao of [4, 9]) {
            expect(await avisoDe(noSite(() =>
                service.restaurarFicha({ id, codigo: "v", revisao }, usuario))))
                .toBe("Escolha um ponto anterior ao de agora.");
        }
    });

    it("só cria e abre pelo site da 5.0.0, e só ficha dela", async () => {
        const criar = (site: TipoMotorEnum, nova: unknown = vazia) =>
            noSite(() => service.criarFicha({ ficha: nova as AgenteFichaDto }, usuario), site);
        expect(await avisoDe(criar(V4))).toContain("regras 5.0.0");
        expect(await avisoDe(criar(V5, { ...vazia, extra: 1 }))).toContain("extra");
        expect(await avisoDe(criar(V5, null))).toContain("ficha");
        expect(fichas.criarFicha).not.toHaveBeenCalled();
        const abrir = (site: TipoMotorEnum) =>
            noSite(() => service.recuperarFicha({ id }, usuario), site);
        expect(await avisoDe(abrir(V4))).toContain("Abra o site dessa versão");
        fichaService.recuperarFichaComPermissao.mockResolvedValue({
            ficha: { ...registro, motor: V4 }, podeEditar: true,
        });
        expect(await avisoDe(abrir(V5))).toBe("Esta ficha não é de um agente das regras 5.0.0.");
    });
});
