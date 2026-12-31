import { TipoUsuarioEnum } from "@contratados-rpg/shared/enums";
import { describe, expect, it, vi } from "vitest";
import { TIPOS_PERMITIDOS_KEY } from "../../../core/decorators";
import type { ImpersonacaoService } from "../services/impersonacao.service";
import { ImpersonacaoController } from "./impersonacao.controller";

describe("ImpersonacaoController", () => {
    it("repassa alvo e origem, e só o ADMIN chega", async () => {
        const impersonar = vi.fn().mockResolvedValue({ token: "alvo" });
        const controller = new ImpersonacaoController({ impersonar } as unknown as ImpersonacaoService);
        const adminAtivo = {
            sub: 1, login: "administrador", tipo: TipoUsuarioEnum.ADMIN, tokenVersao: 1,
        };

        await controller.impersonar({ id: 8 }, adminAtivo);

        expect(impersonar).toHaveBeenCalledWith({ id: 8 }, adminAtivo);
        expect(Reflect.getMetadata(TIPOS_PERMITIDOS_KEY, ImpersonacaoController))
            .toEqual([TipoUsuarioEnum.ADMIN]);
    });
});
