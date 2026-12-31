import { describe, expect, it, vi } from "vitest";
import { AvisosInternos } from "../../../core/gateway/avisos-internos";
import { RolagemOuvinte } from "./rolagem.ouvinte";

describe("RolagemOuvinte", () => {
    it("refaz o feed quando muda quem vê a ficha, e a falha chega a quem avisou", async () => {
        const avisos = new AvisosInternos();
        const invalidarFichaRecortes = vi.fn().mockResolvedValue(undefined);
        new RolagemOuvinte({ invalidarFichaRecortes } as never, avisos).onModuleInit();
        const dto = { fichaId: 5, campanhaId: 3 } as never;

        await avisos.avisar("fichaMudouDeRecorte", dto);
        expect(invalidarFichaRecortes).toHaveBeenCalledExactlyOnceWith(dto);

        invalidarFichaRecortes.mockRejectedValue(new Error("falhou"));
        await expect(avisos.avisar("fichaMudouDeRecorte", dto)).rejects.toThrow("falhou");
    });
});
