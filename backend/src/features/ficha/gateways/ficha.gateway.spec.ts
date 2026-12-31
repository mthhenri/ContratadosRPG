import type { Socket } from "socket.io";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UnauthorizedAccessException } from "../../../core/exceptions";
import { FichaGateway } from "./ficha.gateway";

describe("FichaGateway", () => {
    const usuario = { sub: 42 };
    const fichaService = { recuperarFicha: vi.fn() };
    const gateway = new FichaGateway(fichaService as never);
    const join = vi.fn();
    const leave = vi.fn();
    const criarSocket = (data: object) => ({ data, join, leave }) as unknown as Socket;

    beforeEach(() => {
        vi.clearAllMocks();
        fichaService.recuperarFicha.mockResolvedValue({ id: 5 });
    });

    it("quem pode ver a ficha entra na sala (§14)", async () => {
        expect(await gateway.entrar(criarSocket({ usuario }), { id: 5 })).toEqual({ sucesso: true });
        expect(fichaService.recuperarFicha).toHaveBeenCalledWith({ id: 5 }, usuario);
        expect(join).toHaveBeenCalledExactlyOnceWith("ficha:5");
    });

    it("quem não pode ver a ficha não entra (§14)", async () => {
        fichaService.recuperarFicha.mockRejectedValue(new UnauthorizedAccessException());

        expect(await gateway.entrar(criarSocket({ usuario }), { id: 5 })).toEqual({ sucesso: false });
        expect(join).not.toHaveBeenCalled();
    });

    it("conexão sem usuário não entra nem consulta a ficha", async () => {
        expect(await gateway.entrar(criarSocket({}), { id: 5 })).toEqual({ sucesso: false });
        expect(fichaService.recuperarFicha).not.toHaveBeenCalled();
        expect(join).not.toHaveBeenCalled();
    });

    it("sai somente da sala da ficha, sem consultar permissão", async () => {
        await gateway.sair(criarSocket({ usuario }), { id: 5 });

        expect(leave).toHaveBeenCalledExactlyOnceWith("ficha:5");
        expect(fichaService.recuperarFicha).not.toHaveBeenCalled();
    });
});
