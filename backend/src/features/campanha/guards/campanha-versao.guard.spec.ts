import type { ExecutionContext } from "@nestjs/common";
import { TipoMotorEnum } from "@contratados-rpg/shared/enums";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ResourceConflictException, ResourceNotFoundException } from "../../../core/exceptions";
import { contextoMotor } from "../../../core/motor";
import { CampanhaVersaoGuard } from "./campanha-versao.guard";
import type { CampanhaRepository } from "../repositories/campanha.repository";

const { V4, V5 } = TipoMotorEnum;

describe("CampanhaVersaoGuard", () => {
    const recuperarVersao = vi.fn();
    const guard = new CampanhaVersaoGuard({ recuperarVersao } as unknown as CampanhaRepository);

    function pedir(
        site: TipoMotorEnum,
        path = "/campanha/:id",
        params: Record<string, string> = { id: "10" },
        user: unknown = { sub: 7 },
    ): Promise<boolean> {
        const contexto = {
            switchToHttp: () => ({ getRequest: () => ({ route: { path }, params, user }) }),
        } as unknown as ExecutionContext;
        return contextoMotor.run(site, () => guard.canActivate(contexto));
    }

    beforeEach(() => recuperarVersao.mockReset());

    it.each([V4, V5])("deixa passar a campanha da mesma versão do site (%s)", async (motor) => {
        recuperarVersao.mockResolvedValue({ motor, ehMembro: true });
        await expect(pedir(motor)).resolves.toBe(true);
        expect(recuperarVersao).toHaveBeenCalledWith({ campanhaId: 10, usuarioId: 7 });
    });

    it.each([true, false])(
        "no site da 4.1.4, uma campanha 5.0.0 não existe (membro: %s)", async (ehMembro) => {
            recuperarVersao.mockResolvedValue({ motor: V5, ehMembro });
            await expect(pedir(V4)).rejects.toThrow(ResourceNotFoundException);
        },
    );

    it("no site da 5.0.0, o membro ouve de qual versão é a campanha", async () => {
        recuperarVersao.mockResolvedValue({ motor: V4, ehMembro: true });
        const recusa = pedir(V5);
        await expect(recusa).rejects.toThrow(ResourceConflictException);
        await expect(recusa).rejects.toMatchObject({
            response: {
                mensagem:
                    "Esta campanha é das regras 4.1.4. Abra o site dessa versão para vê-la.",
            },
        });
    });

    it("não conta a versão a quem não é membro: a service responde como em qualquer outra", async () => {
        recuperarVersao.mockResolvedValue({ motor: V4, ehMembro: false });
        await expect(pedir(V5)).resolves.toBe(true);
    });

    it("campanha que não existe fica com a resposta da própria rota", async () => {
        recuperarVersao.mockResolvedValue(null);
        await expect(pedir(V4)).resolves.toBe(true);
    });

    it("vale nas rotas de campanha dos outros módulos", async () => {
        recuperarVersao.mockResolvedValue({ motor: V5, ehMembro: true });
        await expect(pedir(V4, "/campanha/:campanhaId/quadro", { campanhaId: "10" }))
            .rejects.toThrow(ResourceNotFoundException);
        await expect(pedir(V4, "/campanha/:id/encontro")).rejects.toThrow(ResourceNotFoundException);
    });

    it.each([
        ["rota de outra coisa", "/ficha/:id/campanha", { id: "10" }, { sub: 7 }],
        ["a lista", "/campanha", {}, { sub: 7 }],
        ["entrar por código", "/campanha/entrar", {}, { sub: 7 }],
        ["id que não é número", "/campanha/:id", { id: "abc" }, { sub: 7 }],
        ["sem login", "/campanha/:id", { id: "10" }, undefined],
    ])("não consulta o banco: %s", async (_caso, path, params, user) => {
        await expect(pedir(V4, path, params as Record<string, string>, user ?? null)).resolves.toBe(true);
        expect(recuperarVersao).not.toHaveBeenCalled();
    });
});
