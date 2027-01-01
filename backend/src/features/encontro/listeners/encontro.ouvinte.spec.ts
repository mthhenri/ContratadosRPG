import { describe, expect, it, vi } from "vitest";
import { AvisosInternos } from "../../../core/gateway/avisos-internos";
import { EncontroOuvinte } from "./encontro.ouvinte";

describe("EncontroOuvinte", () => {
    it("atualiza a Iniciativa quando a ficha muda, e a falha não chega a quem gravou", async () => {
        const avisos = new AvisosInternos();
        const sincronizarFichaAlterada = vi.fn().mockRejectedValue(new Error("combate apagado"));
        new EncontroOuvinte({ sincronizarFichaAlterada } as never, avisos).onModuleInit();

        await expect(avisos.avisar("fichaMudou", { id: 5, campanhaId: 3 })).resolves.toBeUndefined();
        expect(sincronizarFichaAlterada).toHaveBeenCalledExactlyOnceWith({ fichaId: 5, campanhaId: 3 });
    });
});
