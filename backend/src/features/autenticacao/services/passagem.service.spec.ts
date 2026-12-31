import { beforeEach, describe, expect, it, vi } from "vitest";
import type { UsuarioIdentidadeSessaoDto } from "@contratados-rpg/shared/dtos/usuario";
import { TipoUsuarioEnum } from "@contratados-rpg/shared/enums";
import { BusinessException, UnauthorizedAccessException } from "../../../core/exceptions";
import type { PassagemRepository } from "../repositories/passagem.repository";
import { PassagemService } from "./passagem.service";
import type { SessionTokenService } from "../../../core/session/session-token.service";

describe("PassagemService", () => {
    const repositorio = { criarPassagem: vi.fn(), consumirPassagem: vi.fn() };
    const sessaoToken = { emitirSessao: vi.fn() };
    const service = new PassagemService(
        repositorio as unknown as PassagemRepository,
        sessaoToken as unknown as SessionTokenService,
    );
    const conta = (tipo: TipoUsuarioEnum): UsuarioIdentidadeSessaoDto =>
        ({ id: 7, login: "agente", nome: "Agente", tipo, tokenVersao: 3 });
    const payload = (tipo: TipoUsuarioEnum) =>
        ({ sub: 7, login: "agente", tipo, tokenVersao: 3 });

    beforeEach(() => vi.resetAllMocks());

    it.each([TipoUsuarioEnum.TESTER, TipoUsuarioEnum.ADMIN])(
        "emite para %s um código novo por pedido e guarda só o resumo dele",
        async (tipo) => {
            const primeiro = await service.criarPassagem(payload(tipo));
            const segundo = await service.criarPassagem(payload(tipo));

            expect(primeiro.codigo).toMatch(/^[\w-]{43}$/);
            expect(segundo.codigo).not.toBe(primeiro.codigo);
            const [gravado] = repositorio.criarPassagem.mock.calls[0] as [Record<string, unknown>];
            expect(gravado).toMatchObject({ usuarioId: 7, tokenVersao: 3 });
            expect(gravado["codigoHash"]).toMatch(/^[0-9a-f]{64}$/);
            expect(JSON.stringify(gravado)).not.toContain(primeiro.codigo);
        },
    );

    it("recusa jogador comum sem gravar nada", async () => {
        await expect(service.criarPassagem(payload(TipoUsuarioEnum.NORMAL)))
            .rejects.toBeInstanceOf(UnauthorizedAccessException);
        expect(repositorio.criarPassagem).not.toHaveBeenCalled();
    });

    it("troca o código pela sessão, procurando pelo mesmo resumo que gravou", async () => {
        const tester = conta(TipoUsuarioEnum.TESTER);
        repositorio.consumirPassagem.mockResolvedValue(tester);
        sessaoToken.emitirSessao.mockReturnValue({ token: "sessao" });
        const { codigo } = await service.criarPassagem(payload(TipoUsuarioEnum.TESTER));

        await expect(service.trocarPassagem({ codigo })).resolves.toEqual({ token: "sessao" });

        const [{ codigoHash }] = repositorio.criarPassagem.mock.calls[0] as [{ codigoHash: string }];
        expect(repositorio.consumirPassagem).toHaveBeenCalledWith({ codigoHash });
        expect(sessaoToken.emitirSessao).toHaveBeenCalledWith(tester);
    });

    it("recusa código que o banco não aceita", async () => {
        repositorio.consumirPassagem.mockResolvedValue(null);
        await expect(service.trocarPassagem({ codigo: "a".repeat(43) }))
            .rejects.toThrow(new BusinessException("Este link de entrada venceu ou já foi usado"));
        expect(sessaoToken.emitirSessao).not.toHaveBeenCalled();
    });

    it.each([undefined, "", "curto", ["a".repeat(43)], `${"a".repeat(42)}!`])(
        "recusa %j com a mesma resposta, sem ir ao banco",
        async (codigo) => {
            await expect(service.trocarPassagem({ codigo: codigo as string }))
                .rejects.toBeInstanceOf(BusinessException);
            expect(repositorio.consumirPassagem).not.toHaveBeenCalled();
        },
    );

    it("recusa pedido sem corpo", async () => {
        await expect(service.trocarPassagem()).rejects.toBeInstanceOf(BusinessException);
    });

    it("não abre sessão para quem deixou de alcançar a 5.0.0", async () => {
        repositorio.consumirPassagem.mockResolvedValue(conta(TipoUsuarioEnum.NORMAL));
        await expect(service.trocarPassagem({ codigo: "a".repeat(43) }))
            .rejects.toBeInstanceOf(UnauthorizedAccessException);
        expect(sessaoToken.emitirSessao).not.toHaveBeenCalled();
    });
});
