import { TipoUsuarioEnum } from "@contratados-rpg/shared/enums";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BusinessException, ResourceNotFoundException } from "../../../core/exceptions";
import type { JwtPayload } from "../../../core/session/jwt-payload.interface";
import { ImpersonacaoService } from "./impersonacao.service";

const ADMIN: JwtPayload = { sub: 1, login: "logado", tipo: TipoUsuarioEnum.ADMIN, tokenVersao: 1 };
const CONTA = {
    id: 7, login: "agente.zero", senha: "hash atual", nome: "Agente Zero",
    tipo: TipoUsuarioEnum.NORMAL, tokenVersao: 4,
};

describe("ImpersonacaoService", () => {
    const impersonacaoRepository = { registrar: vi.fn() };
    const usuarioService = {
        recuperar: vi.fn(({ id }: { id: number }) => {
            const conta = [CONTA, { ...CONTA, id: 1 }].find((achada) => achada.id === id);
            return conta
                ? Promise.resolve(conta)
                : Promise.reject(new ResourceNotFoundException("Usuário"));
        }),
    };
    const sessionTokenService = { emitirSessao: vi.fn() };
    const impersonacaoService = new ImpersonacaoService(
        impersonacaoRepository as never, usuarioService as never, sessionTokenService as never,
    );

    beforeEach(() => vi.clearAllMocks());

    it("entra com a conta e registra só os ids", async () => {
        sessionTokenService.emitirSessao.mockReturnValue({ token: "token da conta" });

        const sessao = await impersonacaoService.impersonar({ id: 7 }, ADMIN);

        expect(sessao).toEqual({ token: "token da conta" });
        expect(sessionTokenService.emitirSessao).toHaveBeenCalledWith(CONTA);
        expect(impersonacaoRepository.registrar).toHaveBeenCalledWith({
            adminOrigemId: 1, usuarioAlvoId: 7,
        });
    });

    it("recusa a conta que não existe e a própria, sem token e sem registro", async () => {
        const inexistente = impersonacaoService.impersonar({ id: 99 }, ADMIN);
        await expect(inexistente).rejects.toThrow(ResourceNotFoundException);
        const propria = impersonacaoService.impersonar({ id: 1 }, ADMIN);
        await expect(propria).rejects.toThrow(BusinessException);
        expect(sessionTokenService.emitirSessao).not.toHaveBeenCalled();
        expect(impersonacaoRepository.registrar).not.toHaveBeenCalled();
    });
});
