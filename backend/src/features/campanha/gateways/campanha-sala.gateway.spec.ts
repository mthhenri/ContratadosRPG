import { TipoCampanhaMembroPapelEnum } from "@contratados-rpg/shared/enums";
import type { Socket } from "socket.io";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UnauthorizedAccessException } from "../../../core/exceptions";
import { CampanhaSalaGateway } from "./campanha-sala.gateway";

const { ESPECTADOR, JOGADOR, MESTRE } = TipoCampanhaMembroPapelEnum;

describe("CampanhaSalaGateway", () => {
    const usuario = { sub: 42 };
    const campanhaService = { validarAcessoSalaCampanha: vi.fn() };
    const campanhaGateway = { anunciarSaidaDoQuadro: vi.fn() };
    const avisos = { avisar: vi.fn() };
    const gateway = new CampanhaSalaGateway(
        campanhaService as never, campanhaGateway as never, avisos as never,
    );
    const join = vi.fn();
    const leave = vi.fn();
    const emit = vi.fn();
    const to = vi.fn(() => ({ emit }));

    function criarSocket(data: object, salas: readonly string[] = []): Socket {
        return { id: "socket-1", data, rooms: new Set(salas), join, leave, to } as unknown as Socket;
    }

    /** As salas pedidas a `join` ou `leave`, em ordem alfabética. */
    function listarSalas(espiao: typeof join): string[] {
        return espiao.mock.calls.map(([sala]) => sala as string).sort();
    }

    beforeEach(() => vi.clearAllMocks());

    describe("campanha:entrar (§14)", () => {
        it.each([
            [JOGADOR, ["campanha:3", "campanha:3:usuario:42"]],
            [MESTRE, ["campanha:3", "campanha:3:mestre", "campanha:3:usuario:42"]],
            [ESPECTADOR, ["campanha:3:espectador"]],
        ])("%s entra só nas salas do papel dele", async (papel, salas) => {
            campanhaService.validarAcessoSalaCampanha.mockResolvedValue({ papel });

            expect(await gateway.entrar(criarSocket({ usuario }), { id: 3 })).toEqual({ sucesso: true });
            expect(campanhaService.validarAcessoSalaCampanha).toHaveBeenCalledWith({ id: 3 }, usuario);
            expect(listarSalas(join)).toEqual(salas);
        });

        it("quem não é membro não entra", async () => {
            campanhaService.validarAcessoSalaCampanha.mockRejectedValue(new UnauthorizedAccessException());

            expect(await gateway.entrar(criarSocket({ usuario }), { id: 3 })).toEqual({ sucesso: false });
            expect(join).not.toHaveBeenCalled();
        });

        it("conexão sem usuário não entra nem consulta a campanha", async () => {
            expect(await gateway.entrar(criarSocket({}), { id: 3 })).toEqual({ sucesso: false });
            expect(campanhaService.validarAcessoSalaCampanha).not.toHaveBeenCalled();
            expect(join).not.toHaveBeenCalled();
        });
    });

    it("campanha:sair deixa todas as salas, tira a mão do quadro e avisa a leitura (m9-09)", async () => {
        const cliente = criarSocket({ usuario });
        await gateway.sair(cliente, { id: 3 });

        expect(listarSalas(leave)).toEqual([
            "campanha:3", "campanha:3:espectador", "campanha:3:mestre", "campanha:3:usuario:42",
        ]);
        expect(campanhaService.validarAcessoSalaCampanha).not.toHaveBeenCalled();
        expect(campanhaGateway.anunciarSaidaDoQuadro).toHaveBeenCalledExactlyOnceWith(cliente, 3);
        expect(avisos.avisar).toHaveBeenCalledExactlyOnceWith(
            "conexaoSaiu", { conexaoId: "socket-1", campanhaId: 3 },
        );
    });

    describe("caderno-esquadrao:presenca (P-039)", () => {
        const evento = { campanhaId: 3, paginaId: 9, atualizacao: "AQI=" };

        it("quem já está na sala repassa direto, sem nova conferência", async () => {
            await gateway.retransmitirPresencaEsquadrao(criarSocket({ usuario }, ["campanha:3"]), evento);

            expect(campanhaService.validarAcessoSalaCampanha).not.toHaveBeenCalled();
            expect(join).not.toHaveBeenCalled();
            expect(to).toHaveBeenCalledExactlyOnceWith("campanha:3");
            expect(emit).toHaveBeenCalledExactlyOnceWith("caderno-esquadrao:presenca", evento);
        });

        it.each([[JOGADOR, "campanha:3"], [ESPECTADOR, "campanha:3:espectador"]])(
            "%s que chega antes de campanha:entrar é conferido e entra em %s", async (papel, sala) => {
                campanhaService.validarAcessoSalaCampanha.mockResolvedValue({ papel });

                await gateway.retransmitirPresencaEsquadrao(criarSocket({ usuario }), evento);

                expect(campanhaService.validarAcessoSalaCampanha).toHaveBeenCalledWith({ id: 3 }, usuario);
                expect(join).toHaveBeenCalledExactlyOnceWith(sala);
                expect(to).toHaveBeenCalledExactlyOnceWith(sala);
                expect(emit).toHaveBeenCalledExactlyOnceWith("caderno-esquadrao:presenca", evento);
            },
        );

        it("quem não é membro não repassa nada (§14)", async () => {
            campanhaService.validarAcessoSalaCampanha.mockRejectedValue(new UnauthorizedAccessException());

            await gateway.retransmitirPresencaEsquadrao(criarSocket({ usuario }), evento);

            expect(join).not.toHaveBeenCalled();
            expect(to).not.toHaveBeenCalled();
        });

        it("conexão sem usuário não repassa nada", async () => {
            await gateway.retransmitirPresencaEsquadrao(criarSocket({}), evento);

            expect(campanhaService.validarAcessoSalaCampanha).not.toHaveBeenCalled();
            expect(to).not.toHaveBeenCalled();
        });
    });
});
